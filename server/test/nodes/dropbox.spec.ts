import type { NodeContext } from '../../src/nodes/node-type.js';
import { dropboxService } from '../../src/nodes/services/dropbox.js';

// No real Dropbox: fetch is replaced, so these tests only check our side.

const CONTEXT: NodeContext = {
  userId: 'ana',
  now: new Date(),
  getToken: (service) => Promise.resolve(`token-for-${service}`),
};

const newFile = dropboxService.nodeTypes.find(
  (node) => node.id === 'dropbox.new_file',
)!;
const uploadText = dropboxService.nodeTypes.find(
  (node) => node.id === 'dropbox.upload_text',
)!;

const file = (id: string, name: string) => ({
  '.tag': 'file',
  id,
  name,
  path_display: `/photos/${name}`,
  server_modified: '2026-12-11T10:00:00Z',
});

function answer(status: number, body: unknown) {
  vi.mocked(fetch).mockResolvedValueOnce(
    new Response(typeof body === 'string' ? body : JSON.stringify(body), {
      status,
    }),
  );
}

function sent(call = 0) {
  const [url, options] = vi.mocked(fetch).mock.calls[call]!;
  return {
    url,
    body: options!.body as string,
    headers: options!.headers as Record<string, string>,
    signal: options!.signal,
  };
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('dropbox.new_file', () => {
  const execute = (folder = '/photos') => newFile.execute({ folder }, CONTEXT);

  it('gives the files of the folder, not its folders', async () => {
    answer(200, {
      entries: [
        file('id:1', 'cat.jpg'),
        {
          '.tag': 'folder',
          id: 'id:2',
          name: 'old',
          path_display: '/photos/old',
        },
      ],
      cursor: 'c',
      has_more: false,
    });

    await expect(execute()).resolves.toEqual([
      {
        id: 'dropbox:new_file:id:1',
        happenedAt: new Date('2026-12-11T10:00:00Z'),
        values: { file_id: 'id:1', name: 'cat.jpg', path: '/photos/cat.jpg' },
      },
    ]);
    expect(sent()).toMatchObject({
      url: 'https://api.dropboxapi.com/2/files/list_folder',
      headers: { Authorization: 'Bearer token-for-dropbox' },
    });
    expect(JSON.parse(sent().body)).toEqual({ path: '/photos' });
  });

  it.each([
    ['/', ''],
    ['/photos/', '/photos'],
    [' /a/b ', '/a/b'],
  ])('asks Dropbox for %j as %j', async (folder, path) => {
    answer(200, { entries: [], cursor: 'c', has_more: false });

    await execute(folder);

    expect(JSON.parse(sent().body)).toEqual({ path });
  });

  it('reads every page of a big folder', async () => {
    answer(200, { entries: [file('id:1', 'a')], cursor: 'c1', has_more: true });
    answer(200, {
      entries: [file('id:2', 'b')],
      cursor: 'c2',
      has_more: false,
    });

    await expect(execute()).resolves.toHaveLength(2);
    expect(sent(1).url).toContain('/files/list_folder/continue');
    expect(JSON.parse(sent(1).body)).toEqual({ cursor: 'c1' });
  });

  it('refuses at save time a folder without its slash', () => {
    expect(newFile.validateParameters({ folder: 'photos' })).toEqual([
      { parameter: 'folder', message: 'must start with /' },
    ]);
    expect(newFile.validateParameters({ folder: '/' })).toEqual([]);
    expect(newFile.validateParameters({})).toEqual([]);
  });
});

describe('dropbox.upload_text', () => {
  const execute = (path: string, content = 'Hello') =>
    uploadText.execute({ path, content }, CONTEXT);

  it('creates the file and gives its path', async () => {
    answer(200, { path_display: '/notes/Today.txt' });

    await expect(execute('/notes/today.txt')).resolves.toEqual({
      path: '/notes/Today.txt',
    });
    expect(sent()).toMatchObject({
      url: 'https://content.dropboxapi.com/2/files/upload',
      body: 'Hello',
      headers: {
        Authorization: 'Bearer token-for-dropbox',
        'Content-Type': 'application/octet-stream',
      },
    });
    expect(JSON.parse(sent().headers['Dropbox-API-Arg']!)).toEqual({
      path: '/notes/today.txt',
      mode: 'add',
      autorename: false,
    });
  });

  it('writes accents and emoji of the path in ASCII', async () => {
    answer(200, { path_display: '/x' });

    await execute('/canción 🎉.txt');

    const header = sent().headers['Dropbox-API-Arg']!;
    expect(header).toMatch(/^[\x20-\x7e]+$/);
    expect(JSON.parse(header).path).toBe('/canción 🎉.txt');
  });

  it.each(['notes.txt', '/notes/', ''])('refuses the path %j', async (path) => {
    expect(uploadText.validateParameters({ path })).toHaveLength(1);
    // Also when it runs, as the path may come from another node.
    await expect(execute(path)).rejects.toThrow('must start with /');
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('when Dropbox fails', () => {
  const list = () => newFile.execute({ folder: '/x' }, CONTEXT);

  it.each([
    [409, { error_summary: 'path/not_found/..' }, 'does not exist'],
    [409, { error_summary: 'path/conflict/file/.' }, 'already has this path'],
    [401, { error_summary: 'expired_access_token/' }, 'connect it again'],
    [429, { error_summary: 'too_many_requests/.' }, '429: too_many_requests'],
    [400, 'Error in call: token-for-dropbox', /^Dropbox answered 400$/],
    [200, 'not json', 'cannot be read'],
  ])('says why: %d %j', async (status, body, message) => {
    answer(status, body);

    await expect(list()).rejects.toThrow(message);
  });

  it('stops after ten seconds', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    vi.mocked(fetch).mockRejectedValue(
      new DOMException('too long', 'TimeoutError'),
    );

    await expect(list()).rejects.toThrow('within 10 seconds');
    expect(timeout).toHaveBeenCalledWith(10_000);
    expect(sent().signal).toBeInstanceOf(AbortSignal);
    timeout.mockRestore();
  });

  it('hides the detail of a network error', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('token-for-dropbox'));

    await expect(list()).rejects.toThrow('Dropbox cannot be reached');
  });

  it('says so when the user has not connected Dropbox', async () => {
    const context = {
      ...CONTEXT,
      getToken: () => Promise.reject(new Error('dropbox is not connected')),
    };

    await expect(newFile.execute({ folder: '/x' }, context)).rejects.toThrow(
      'not connected',
    );
    expect(fetch).not.toHaveBeenCalled();
  });
});
