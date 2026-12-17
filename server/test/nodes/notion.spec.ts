import type { NodeContext } from '../../src/nodes/node-type.js';
import { notionService } from '../../src/nodes/services/notion.js';

// No real Notion: fetch is replaced, so these tests only check our side.

const CONTEXT: NodeContext = {
  userId: 'ana',
  now: new Date('2026-12-15T12:00:00Z'),
  getToken: (service) => Promise.resolve(`token-for-${service}`),
};
const ID = '0123456789abcdef0123456789abcdef';

const newRow = notionService.nodeTypes.find(
  (node) => node.id === 'notion.new_row',
)!;
const addRow = notionService.nodeTypes.find(
  (node) => node.id === 'notion.add_row',
)!;

const row = (id: string, ...title: string[]) => ({
  id,
  url: `https://www.notion.so/${id}`,
  created_time: '2026-12-15T10:00:00.000Z',
  properties: {
    Tags: { type: 'multi_select', multi_select: [] },
    Nombre: {
      type: 'title',
      title: title.map((plain_text) => ({ plain_text })),
    },
  },
});

function answer(status: number, body: unknown) {
  vi.mocked(fetch).mockResolvedValueOnce(
    new Response(typeof body === 'string' ? body : JSON.stringify(body), {
      status,
    }),
  );
}

function answerRows(...results: object[]) {
  answer(200, { results, has_more: false, next_cursor: null });
}

function sent(call = 0) {
  const [url, options] = vi.mocked(fetch).mock.calls[call]!;
  return {
    url,
    body: JSON.parse(options!.body as string) as Record<string, unknown>,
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

describe('notion.new_row', () => {
  const execute = () => newRow.execute({ database_id: ID }, CONTEXT);

  it('gives the rows, with the title column whatever its name', async () => {
    answerRows(row('row-1', 'Weekly ', 'meeting'));

    await expect(execute()).resolves.toEqual([
      {
        id: 'notion:new_row:row-1',
        happenedAt: new Date('2026-12-15T10:00:00Z'),
        values: { row_id: 'row-1', title: 'Weekly meeting' },
      },
    ]);
    expect(sent()).toMatchObject({
      url: `https://api.notion.com/v1/databases/${ID}/query`,
      headers: {
        Authorization: 'Bearer token-for-notion',
        'Notion-Version': '2022-06-28',
      },
    });
  });

  it('only asks for the rows of the last seven days', async () => {
    answerRows();

    await execute();

    expect(sent().body.filter).toEqual({
      timestamp: 'created_time',
      created_time: { on_or_after: '2026-12-08T12:00:00.000Z' },
    });
  });

  it('gives two rows of the same minute two ids', async () => {
    answerRows(row('row-1', 'A'), row('row-2', 'A'));

    const ids = ((await execute()) as { id: string }[]).map(({ id }) => id);

    expect(new Set(ids).size).toBe(2);
  });

  it('waits until a row has a title', async () => {
    answerRows(row('row-1'), row('row-2', ' '));
    await expect(execute()).resolves.toEqual([]);

    answerRows(row('row-1', 'Now written'));
    await expect(execute()).resolves.toHaveLength(1);
  });

  it('reads every page', async () => {
    answer(200, { results: [row('1', 'a')], has_more: true, next_cursor: 'c' });
    answerRows(row('2', 'b'));

    await expect(execute()).resolves.toHaveLength(2);
    expect(sent(0).body).not.toHaveProperty('start_cursor');
    expect(sent(1).body).toMatchObject({ start_cursor: 'c' });
  });

  it('stops when Notion announces more pages but gives no cursor', async () => {
    answer(200, { results: [row('1', 'a')], has_more: true, next_cursor: null });

    await expect(execute()).resolves.toHaveLength(1);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe('notion.add_row', () => {
  const execute = (title = 'Bug 42') =>
    addRow.execute({ database_id: ID, title }, CONTEXT);

  it('adds the row and gives its id and link', async () => {
    answer(200, row('row-1', 'Bug 42'));

    await expect(execute()).resolves.toEqual({
      row_id: 'row-1',
      url: 'https://www.notion.so/row-1',
    });
    expect(sent()).toMatchObject({
      url: 'https://api.notion.com/v1/pages',
      body: {
        parent: { database_id: ID },
        properties: { title: { title: [{ text: { content: 'Bug 42' } }] } },
      },
    });
  });

  it('refuses a title Notion would refuse', async () => {
    await expect(execute('x'.repeat(2001))).rejects.toThrow('at most 2000');
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('database_id', () => {
  it.each([
    ID,
    ` ${ID.toUpperCase()} `,
    '01234567-89ab-cdef-0123-456789abcdef',
    `https://www.notion.so/team/${ID}?v=ffffffffffffffffffffffffffffffff`,
    `https://www.notion.so/team/Bug-log-${ID}`,
    `https://team.notion.site/Bug-log-${ID}#x`,
  ])('is found in %j', async (database_id) => {
    expect(newRow.validateParameters({ database_id })).toEqual([]);
    answerRows();

    await newRow.execute({ database_id }, CONTEXT);

    expect(sent().url).toContain(`/databases/${ID}/query`);
  });

  it.each([
    '',
    'Bug log',
    `${ID}/../../users`,
    `https://example.com/${ID}`,
    `https://notion.so.example.com/${ID}`,
    'https://www.notion.so/team/Bug-log',
  ])('is refused in %j, when saving and when running', async (database_id) => {
    for (const node of [newRow, addRow]) {
      expect(node.validateParameters({ database_id })).toEqual([
        {
          parameter: 'database_id',
          message: 'must be the link or the id of a Notion database',
        },
      ]);
      await expect(
        node.execute({ database_id, title: 'x' }, CONTEXT),
      ).rejects.toThrow('database_id must be');
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('is not checked when saving if it is not known yet', () => {
    expect(newRow.validateParameters({})).toEqual([]);
    expect(addRow.validateParameters({})).toEqual([]);
  });
});

describe('when Notion fails', () => {
  const list = () => newRow.execute({ database_id: ID }, CONTEXT);

  it.each([
    [401, { code: 'unauthorized' }, 'connect it again'],
    [403, { code: 'restricted_resource' }, 'insert content'],
    [404, { code: 'object_not_found' }, 'not shared with AREA'],
    [429, { code: 'rate_limited' }, '429: rate_limited'],
    [400, { code: 'token-for-notion' }, /^Notion answered 400$/],
    [502, 'Bad gateway', /^Notion answered 502$/],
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
    vi.mocked(fetch).mockRejectedValue(new Error('token-for-notion'));

    await expect(list()).rejects.toThrow('Notion cannot be reached');
  });

  it('says so when the user has not connected Notion', async () => {
    const context = {
      ...CONTEXT,
      getToken: () => Promise.reject(new Error('notion is not connected')),
    };

    await expect(newRow.execute({ database_id: ID }, context)).rejects.toThrow(
      'not connected',
    );
    expect(fetch).not.toHaveBeenCalled();
  });
});
