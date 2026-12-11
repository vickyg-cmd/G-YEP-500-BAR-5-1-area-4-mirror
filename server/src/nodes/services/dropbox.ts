import type { NodeContext, Occurrence, Service } from '../node-type.js';

const API = 'https://api.dropboxapi.com/2';
const CONTENT_API = 'https://content.dropboxapi.com/2';
const TIMEOUT_IN_MILLISECONDS = 10_000;

interface Entry {
  '.tag': 'file' | 'folder' | 'deleted';
  id: string;
  name: string;
  path_display: string;
  server_modified?: string;
}

interface FolderPage {
  entries: Entry[];
  cursor: string;
  has_more: boolean;
}

async function callDropbox<T>(
  url: string,
  context: NodeContext,
  headers: Record<string, string>,
  body: string,
): Promise<T> {
  if (!context.getToken) {
    throw new Error('Dropbox is not connected');
  }
  const token = await context.getToken('dropbox');
  let response: Response;
  let answer: unknown;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { ...headers, Authorization: `Bearer ${token}` },
      body,
      signal: AbortSignal.timeout(TIMEOUT_IN_MILLISECONDS),
    });
    // Some errors are plain text.
    answer = await response.json().catch(() => undefined);
  } catch (error) {
    throw new Error(
      error instanceof Error && error.name === 'TimeoutError'
        ? `Dropbox did not answer within ${TIMEOUT_IN_MILLISECONDS / 1000} seconds`
        : 'Dropbox cannot be reached',
    );
  }
  if (!response.ok) {
    throw new Error(describeRefusal(response.status, answer));
  }
  if (typeof answer !== 'object' || answer === null) {
    throw new Error('Dropbox sent an answer that cannot be read');
  }
  return answer as T;
}

// A 409 is about the request, with a code such as "path/not_found/..".
function describeRefusal(status: number, answer: unknown): string {
  const summary = (answer as { error_summary?: unknown } | undefined)
    ?.error_summary;
  const code = typeof summary === 'string' ? summary : '';
  if (code.startsWith('path/not_found')) {
    return 'Dropbox: this folder does not exist';
  }
  if (code.startsWith('path/conflict')) {
    return 'Dropbox: another file already has this path';
  }
  if (status === 401) {
    return 'Dropbox refused the access: connect it again';
  }
  // Codes only: never free text from the service.
  return /^[a-z_/.]{1,80}$/.test(code)
    ? `Dropbox answered ${status}: ${code}`
    : `Dropbox answered ${status}`;
}

/** Dropbox calls the root "" and refuses a slash at the end. */
function folderPath(folder: string): string {
  return folder.trim().replace(/\/+$/, '');
}

async function listFolder(
  folder: string,
  context: NodeContext,
): Promise<Entry[]> {
  const json = { 'Content-Type': 'application/json' };
  let page = await callDropbox<FolderPage>(
    `${API}/files/list_folder`,
    context,
    json,
    JSON.stringify({ path: folderPath(folder) }),
  );
  const entries = [...page.entries];
  while (page.has_more) {
    page = await callDropbox<FolderPage>(
      `${API}/files/list_folder/continue`,
      context,
      json,
      JSON.stringify({ cursor: page.cursor }),
    );
    entries.push(...page.entries);
  }
  return entries;
}

/** A header only holds ASCII, so every other character is written \uXXXX. */
function headerJson(value: object): string {
  return JSON.stringify(value).replace(
    /[\u007f-￿]/g,
    (character) =>
      `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

function isFilePath(path: string): boolean {
  return path.startsWith('/') && !path.endsWith('/');
}

const FILE_PATH_RULE =
  'must start with / and name a file, such as /notes/today.txt';

export const dropboxService: Service = {
  id: 'dropbox',
  name: 'Dropbox',
  description: 'Files in the cloud.',
  nodeTypes: [
    {
      id: 'dropbox.new_file',
      kind: 'trigger',
      description: 'A new file appears in a folder',
      skipsOlderEvents: true,
      parameters: {
        folder: {
          description:
            'Folder to watch, such as /photos, or / for all the top level',
          required: true,
        },
      },
      publishes: ['file_id', 'name', 'path'],
      validateParameters: ({ folder }) =>
        folder !== undefined && !folder.trim().startsWith('/')
          ? [{ parameter: 'folder', message: 'must start with /' }]
          : [],
      execute: async ({ folder }, context) => {
        const entries = await listFolder(folder!, context);
        return entries
          .filter((entry) => entry['.tag'] === 'file')
          .map((file): Occurrence => ({
            id: `dropbox:new_file:${file.id}`,
            happenedAt: file.server_modified
              ? new Date(file.server_modified)
              : undefined,
            values: {
              file_id: file.id,
              name: file.name,
              path: file.path_display,
            },
          }));
      },
    },
    {
      id: 'dropbox.upload_text',
      kind: 'reaction',
      description: 'Create a text file',
      parameters: {
        path: {
          description:
            'Where to create it, such as /notes/today.txt. Never replaces a file',
          required: true,
        },
        content: { description: 'Text of the file', required: true },
      },
      publishes: ['path'],
      validateParameters: ({ path }) =>
        path !== undefined && !isFilePath(path.trim())
          ? [{ parameter: 'path', message: FILE_PATH_RULE }]
          : [],
      execute: async ({ path, content }, context) => {
        const target = path!.trim();
        // Again: the path may come from {{ ... }}.
        if (!isFilePath(target)) {
          throw new Error(`path ${FILE_PATH_RULE}`);
        }
        const file = await callDropbox<Entry>(
          `${CONTENT_API}/files/upload`,
          context,
          {
            'Content-Type': 'application/octet-stream',
            // "add" never replaces a file. Sending the same content twice is
            // not a conflict for Dropbox, so a retry is safe.
            'Dropbox-API-Arg': headerJson({
              path: target,
              mode: 'add',
              autorename: false,
            }),
          },
          content!,
        );
        return { path: file.path_display };
      },
    },
  ],
};
