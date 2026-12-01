import { serverAddress } from '../config/server-address.ts';
import {
  ApiError,
  SERVER_UNREACHABLE_STATUS,
  type FieldError,
} from './api-error.ts';

interface ServerErrorBody {
  message?: string;
  errors?: FieldError[];
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  sessionToken?: string;
}

export async function callServer<ResponseBody>(
  path: string,
  options: RequestOptions = {},
): Promise<ResponseBody> {
  const response = await sendRequest(path, options);
  if (!response.ok) {
    throw await readServerError(response);
  }
  const hasNoBody = response.status === 204;
  if (hasNoBody) {
    return undefined as ResponseBody;
  }
  return (await response.json()) as ResponseBody;
}

async function sendRequest(
  path: string,
  options: RequestOptions,
): Promise<Response> {
  try {
    return await fetch(`${serverAddress}${path}`, {
      method: options.method ?? 'GET',
      headers: buildHeaders(options),
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(
      SERVER_UNREACHABLE_STATUS,
      `The server at ${serverAddress} cannot be reached`,
      [],
    );
  }
}

function buildHeaders(options: RequestOptions): Record<string, string> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.sessionToken) {
    headers.Authorization = `Bearer ${options.sessionToken}`;
  }
  return headers;
}

async function readServerError(response: Response): Promise<ApiError> {
  const errorBody = (await response.json().catch(() => ({}))) as ServerErrorBody;
  return new ApiError(
    response.status,
    errorBody.message ?? response.statusText,
    errorBody.errors ?? [],
  );
}
