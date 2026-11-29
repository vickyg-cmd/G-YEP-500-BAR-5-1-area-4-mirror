import { callServer } from './api-client.ts';
import { ApiError, SERVER_UNREACHABLE_STATUS } from './api-error.ts';

const fakeFetch = vi.fn<typeof fetch>();

beforeEach(() => {
  fakeFetch.mockReset();
  vi.stubGlobal('fetch', fakeFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function answerWith(status: number, body: unknown) {
  fakeFetch.mockResolvedValueOnce(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function sentRequest() {
  const [address, request] = fakeFetch.mock.calls[0]!;
  return { address: String(address), request: request! };
}

describe('callServer', () => {
  it('calls the server address and answers the JSON body', async () => {
    answerWith(200, { status: 'ok' });

    const answer = await callServer<{ status: string }>('/ping');

    expect(answer).toEqual({ status: 'ok' });
    expect(sentRequest().request.method).toBe('GET');
  });

  it('keeps the path of the server address, without a double slash', async () => {
    answerWith(200, { status: 'ok' });

    await callServer('/ping');

    expect(sentRequest().address).toBe('http://server.test/api/ping');
  });

  it('turns an unreachable server into an ApiError', async () => {
    fakeFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const failedCall = callServer('/ping');

    await expect(failedCall).rejects.toMatchObject({
      name: 'ApiError',
      statusCode: SERVER_UNREACHABLE_STATUS,
      fieldErrors: [],
    });
  });

  it('sends the body as JSON and the session token as a bearer token', async () => {
    answerWith(201, { id: '1' });

    await callServer('/workflows', {
      method: 'POST',
      body: { name: 'Every 5 minutes' },
      sessionToken: 'secret-token',
    });

    const { request } = sentRequest();
    expect(request.body).toBe('{"name":"Every 5 minutes"}');
    expect(request.headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: 'Bearer secret-token',
    });
  });

  it('turns a 400 into an ApiError with the error of each field', async () => {
    answerWith(400, {
      statusCode: 400,
      error: 'Bad Request',
      message: 'Invalid request body',
      errors: [{ path: 'email', message: 'email must be a valid e-mail address' }],
    });

    const failedCall = callServer('/auth/register', { method: 'POST', body: {} });

    await expect(failedCall).rejects.toEqual(
      new ApiError(400, 'Invalid request body', [
        { path: 'email', message: 'email must be a valid e-mail address' },
      ]),
    );
  });

  it('turns an error that is not JSON into an ApiError without field errors', async () => {
    fakeFetch.mockResolvedValueOnce(
      new Response('<html>Bad Gateway</html>', {
        status: 502,
        statusText: 'Bad Gateway',
      }),
    );

    const failedCall = callServer('/ping');

    await expect(failedCall).rejects.toMatchObject({
      statusCode: 502,
      message: 'Bad Gateway',
      fieldErrors: [],
    });
  });

  it('answers nothing for a 204', async () => {
    fakeFetch.mockResolvedValueOnce(new Response(null, { status: 204 }));

    const answer = await callServer('/auth/logout', { method: 'POST' });

    expect(answer).toBeUndefined();
  });
});
