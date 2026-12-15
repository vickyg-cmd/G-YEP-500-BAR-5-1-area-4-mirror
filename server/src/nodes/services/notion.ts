import type { NodeContext, Occurrence, Service } from '../node-type.js';

const API = 'https://api.notion.com/v1';
// The same version as the token request (oauth-providers.ts).
const API_VERSION = '2022-06-28';
const TIMEOUT_IN_MILLISECONDS = 10_000;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
/**
 * How far back each check looks. Reading the whole database every time would
 * be slow, and a date of creation never changes, so an old row cannot come
 * back as a new one. After a longer stop of the server, older rows are missed.
 */
const DAYS_TO_LOOK_BACK = 7;
/** The limit of Notion for one piece of text. */
const MAX_TITLE_LENGTH = 2000;

interface Property {
  type: string;
  title?: { plain_text: string }[];
}

interface Row {
  id: string;
  url: string;
  created_time: string;
  properties: Record<string, Property>;
}

interface RowsPage {
  results: Row[];
  has_more: boolean;
  next_cursor: string | null;
}

async function callNotion<T>(
  path: string,
  context: NodeContext,
  body: object,
): Promise<T> {
  if (!context.getToken) {
    throw new Error('Notion is not connected');
  }
  const token = await context.getToken('notion');
  let response: Response;
  let answer: unknown;
  try {
    response = await fetch(`${API}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Notion-Version': API_VERSION,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_IN_MILLISECONDS),
    });
    answer = await response.json().catch(() => undefined);
  } catch (error) {
    throw new Error(
      error instanceof Error && error.name === 'TimeoutError'
        ? `Notion did not answer within ${TIMEOUT_IN_MILLISECONDS / 1000} seconds`
        : 'Notion cannot be reached',
    );
  }
  if (!response.ok) {
    throw new Error(describeRefusal(response.status, answer));
  }
  if (typeof answer !== 'object' || answer === null) {
    throw new Error('Notion sent an answer that cannot be read');
  }
  return answer as T;
}

function describeRefusal(status: number, answer: unknown): string {
  if (status === 401) {
    return 'Notion refused the access: connect it again';
  }
  if (status === 403) {
    return 'Notion: the AREA app needs the "read" and "insert content" capabilities';
  }
  if (status === 404) {
    // Notion gives the same answer for both.
    return 'Notion: this database does not exist, or it is not shared with AREA';
  }
  const code = (answer as { code?: unknown } | undefined)?.code;
  // Codes only: never free text from the service.
  return typeof code === 'string' && /^[a-z_]{1,80}$/.test(code)
    ? `Notion answered ${status}: ${code}`
    : `Notion answered ${status}`;
}

/**
 * The id in what the user pasted: the id itself, with or without dashes, or
 * the link of the database, where it ends the path. The "v" after the "?" is
 * the id of a view, not of the database.
 */
function findDatabaseId(text: string): string | undefined {
  const path = text.trim().split(/[?#]/)[0]!;
  const isLink = /^https:\/\/([a-z0-9-]+\.)*notion\.(so|site|com)\//i.test(
    path,
  );
  const candidate = isLink ? path.slice(-32) : path.replaceAll('-', '');
  return /^[0-9a-f]{32}$/i.test(candidate)
    ? candidate.toLowerCase()
    : undefined;
}

const DATABASE_RULE = 'must be the link or the id of a Notion database';

const DATABASE_PARAMETER = {
  description:
    'Link of the database, or its id. Share it with AREA when you connect Notion',
  required: true,
};

/** Again when it runs: the value may come from {{ ... }}. */
function requireDatabaseId(text: string): string {
  const id = findDatabaseId(text);
  if (!id) {
    throw new Error(`database_id ${DATABASE_RULE}`);
  }
  return id;
}

function checkDatabaseId(text: string | undefined) {
  return text !== undefined && !findDatabaseId(text)
    ? [{ parameter: 'database_id', message: DATABASE_RULE }]
    : [];
}

/** Each database has one title column, whatever its name. */
function titleOf(row: Row): string {
  const property = Object.values(row.properties).find(
    ({ type }) => type === 'title',
  );
  return (property?.title ?? [])
    .map((part) => part.plain_text)
    .join('')
    .trim();
}

async function listRecentRows(
  databaseId: string,
  context: NodeContext,
): Promise<Row[]> {
  const oldest = new Date(
    context.now.getTime() - DAYS_TO_LOOK_BACK * DAY_IN_MILLISECONDS,
  );
  const rows: Row[] = [];
  let cursor: string | null = null;
  do {
    const page: RowsPage = await callNotion<RowsPage>(
      `/databases/${databaseId}/query`,
      context,
      {
        filter: {
          timestamp: 'created_time',
          created_time: { on_or_after: oldest.toISOString() },
        },
        page_size: 100,
        ...(cursor ? { start_cursor: cursor } : {}),
      },
    );
    rows.push(...page.results);
    cursor = page.has_more ? page.next_cursor : null;
  } while (cursor);
  return rows;
}

export const notionService: Service = {
  id: 'notion',
  name: 'Notion',
  description: 'Notes and databases.',
  nodeTypes: [
    {
      id: 'notion.new_row',
      kind: 'trigger',
      description: 'A new row appears in a database',
      skipsOlderEvents: true,
      parameters: { database_id: DATABASE_PARAMETER },
      publishes: ['row_id', 'title'],
      validateParameters: ({ database_id }) => checkDatabaseId(database_id),
      execute: async ({ database_id }, context) => {
        const rows = await listRecentRows(
          requireDatabaseId(database_id!),
          context,
        );
        return (
          rows
            .map((row) => ({ row, title: titleOf(row) }))
            // A row added by hand is empty at first: it waits for its title.
            .filter(({ title }) => title !== '')
            .map(({ row, title }): Occurrence => ({
              // The id and not the date, which Notion rounds to the minute.
              id: `notion:new_row:${row.id}`,
              happenedAt: new Date(row.created_time),
              values: { row_id: row.id, title },
            }))
        );
      },
    },
    {
      id: 'notion.add_row',
      kind: 'reaction',
      description: 'Add a row to a database',
      parameters: {
        database_id: DATABASE_PARAMETER,
        title: { description: 'Title of the row', required: true },
      },
      publishes: ['row_id', 'url'],
      validateParameters: ({ database_id }) => checkDatabaseId(database_id),
      execute: async ({ database_id, title }, context) => {
        const databaseId = requireDatabaseId(database_id!);
        if (title!.length > MAX_TITLE_LENGTH) {
          throw new Error(
            `title must have at most ${MAX_TITLE_LENGTH} characters`,
          );
        }
        const row = await callNotion<Row>('/pages', context, {
          parent: { database_id: databaseId },
          // "title" is the id of the title column in every database, so its
          // name does not matter.
          properties: { title: { title: [{ text: { content: title } }] } },
        });
        return { row_id: row.id, url: row.url };
      },
    },
  ],
};
