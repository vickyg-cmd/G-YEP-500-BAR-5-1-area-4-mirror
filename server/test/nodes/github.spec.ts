import type { NodeContext } from '../../src/nodes/node-type.js';
import { githubService } from '../../src/nodes/services/github.js';

// No real GitHub: fetch is replaced, so these tests only check our side.

const CONTEXT: NodeContext = {
  userId: 'ana',
  now: new Date(),
  getToken: (service) => Promise.resolve(`token-for-${service}`),
};

const commentIssue = githubService.nodeTypes.find(
  (n) => n.id === 'github.comment_issue',
)!;
const createIssue = githubService.nodeTypes.find(
  (n) => n.id === 'github.create_issue',
)!;

function answer(status: number, body: unknown) {
  vi.mocked(fetch).mockResolvedValueOnce(
    new Response(JSON.stringify(body), { status }),
  );
}

function sent(call = 0) {
  const [url, options] = vi.mocked(fetch).mock.calls[call]!;
  return {
    url,
    body: JSON.parse(options!.body as string) as unknown,
    headers: options!.headers as Record<string, string>,
  };
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('github.comment_issue', () => {
  const execute = (params = {}) =>
    commentIssue.execute(
      { repo: 'owner/repo', number: '42', body: 'Hello', ...params },
      CONTEXT,
    );

  it('posts the comment and returns its URL', async () => {
    answer(201, { html_url: 'https://github.com/owner/repo/issues/42#issuecomment-1' });

    await expect(execute()).resolves.toEqual({
      comment_url: 'https://github.com/owner/repo/issues/42#issuecomment-1',
    });
    expect(sent()).toMatchObject({
      url: 'https://api.github.com/repos/owner/repo/issues/42/comments',
      body: { body: 'Hello' },
      headers: { Authorization: 'Bearer token-for-github' },
    });
  });

  it('sends the GitHub version header', async () => {
    answer(201, { html_url: 'https://github.com/x' });

    await execute();

    expect(sent().headers['X-GitHub-Api-Version']).toBe('2022-11-28');
  });

  it('refuses owner/repo format at save time', () => {
    expect(commentIssue.validateParameters({ repo: 'noslash' })).toEqual([
      { parameter: 'repo', message: expect.stringContaining('owner/repo') },
    ]);
    expect(commentIssue.validateParameters({ repo: 'owner/repo' })).toEqual([]);
    expect(commentIssue.validateParameters({})).toEqual([]);
  });

  it('also refuses a bad repo when it runs', async () => {
    await expect(
      commentIssue.execute({ repo: 'noslash', number: '1', body: 'x' }, CONTEXT),
    ).rejects.toThrow('owner/repo');
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('github.create_issue', () => {
  const execute = (params = {}) =>
    createIssue.execute(
      { repo: 'owner/repo', title: 'Bug found', ...params },
      CONTEXT,
    );

  it('creates the issue and returns its number and URL', async () => {
    answer(201, { number: 7, html_url: 'https://github.com/owner/repo/issues/7' });

    await expect(execute()).resolves.toEqual({
      number: '7',
      url: 'https://github.com/owner/repo/issues/7',
    });
    expect(sent()).toMatchObject({
      url: 'https://api.github.com/repos/owner/repo/issues',
      body: { title: 'Bug found' },
      headers: { Authorization: 'Bearer token-for-github' },
    });
  });

  it('includes the body when provided', async () => {
    answer(201, { number: 8, html_url: 'https://github.com/x' });

    await execute({ body: 'Steps to reproduce…' });

    expect(sent().body).toEqual({ title: 'Bug found', body: 'Steps to reproduce…' });
  });

  it('omits the body when not provided', async () => {
    answer(201, { number: 9, html_url: 'https://github.com/x' });

    await execute();

    expect(sent().body).not.toHaveProperty('body');
  });

  it('refuses owner/repo format at save time', () => {
    expect(createIssue.validateParameters({ repo: 'noslash' })).toHaveLength(1);
    expect(createIssue.validateParameters({ repo: 'owner/repo' })).toHaveLength(0);
  });
});

describe('when GitHub fails', () => {
  const run = () =>
    commentIssue.execute({ repo: 'owner/repo', number: '1', body: 'x' }, CONTEXT);

  it.each([
    [401, { message: 'Bad credentials' }, 'connect it again'],
    [404, { message: 'Not Found' }, 'not found'],
    [422, { message: 'Validation Failed' }, 'Validation Failed'],
    [500, { message: 'token-for-github' }, /^GitHub answered 500$/],
  ])('says why: %d', async (status, body, message) => {
    answer(status, body);

    await expect(run()).rejects.toThrow(message);
  });

  it('never leaks the token in an error', async () => {
    answer(500, { message: 'token-for-github leaked' });

    await expect(run()).rejects.toThrow(expect.not.stringContaining('token-for-github'));
  });

  it('stops after ten seconds', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    vi.mocked(fetch).mockRejectedValue(new DOMException('too long', 'TimeoutError'));

    await expect(run()).rejects.toThrow('within 10 seconds');
    expect(timeout).toHaveBeenCalledWith(10_000);
    timeout.mockRestore();
  });

  it('says so when GitHub cannot be reached', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('network down'));

    await expect(run()).rejects.toThrow('GitHub cannot be reached');
  });

  it('says so when the user has not connected GitHub', async () => {
    const context = {
      ...CONTEXT,
      getToken: () => Promise.reject(new Error('github is not connected')),
    };

    await expect(
      commentIssue.execute({ repo: 'owner/repo', number: '1', body: 'x' }, context),
    ).rejects.toThrow('not connected');
    expect(fetch).not.toHaveBeenCalled();
  });
});
