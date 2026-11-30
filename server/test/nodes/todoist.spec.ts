import { todoistService } from '../../src/nodes/services/todoist.js';

const CONTEXT = { userId: 'ana', now: new Date() };

const createTask = todoistService.nodeTypes.find(
  (n) => n.id === 'todoist.create_task',
)!;
const closeTask = todoistService.nodeTypes.find(
  (n) => n.id === 'todoist.close_task',
)!;

beforeEach(() => {
  vi.stubEnv('TODOIST_API_TOKEN', 'test-token');
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function mockFetch(status: number, body: unknown) {
  vi.mocked(fetch).mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : 'Bad Request',
    json: () => Promise.resolve(body),
  } as Response);
}

describe('todoist.create_task', () => {
  it('calls POST /tasks and returns task_id and url', async () => {
    mockFetch(200, { id: 'task-123', url: 'https://todoist.com/t/task-123' });

    const result = await createTask.execute({ content: 'Buy milk' }, CONTEXT);

    expect(result).toEqual({ task_id: 'task-123', url: 'https://todoist.com/t/task-123' });
    expect(fetch).toHaveBeenCalledWith(
      'https://api.todoist.com/api/v1/tasks',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
      }),
    );
  });

  it('includes due_string when due is provided', async () => {
    mockFetch(200, { id: 'task-456', url: 'https://todoist.com/t/task-456' });

    await createTask.execute({ content: 'Call Ana', due: 'tomorrow' }, CONTEXT);

    const body = JSON.parse(
      vi.mocked(fetch).mock.calls[0]![1]!.body as string,
    );
    expect(body).toEqual({ content: 'Call Ana', due_string: 'tomorrow' });
  });

  it('builds the url from the id when Todoist does not send a url field', async () => {
    mockFetch(200, { id: 'task-123' });

    const result = await createTask.execute({ content: 'Buy milk' }, CONTEXT);

    expect(result.url).toBe('https://app.todoist.com/app/task/task-123');
  });

  it('throws a readable error when Todoist answers with an error status', async () => {
    mockFetch(400, {});

    await expect(
      createTask.execute({ content: 'Buy milk' }, CONTEXT),
    ).rejects.toThrow('Todoist answered 400');
  });

  it('throws a readable error when the token is missing', async () => {
    vi.unstubAllEnvs();

    await expect(
      createTask.execute({ content: 'Buy milk' }, CONTEXT),
    ).rejects.toThrow('TODOIST_API_TOKEN');
  });

  it('throws a readable error on timeout', async () => {
    vi.mocked(fetch).mockImplementation(() => {
      const error = new Error('The operation was aborted');
      error.name = 'AbortError';
      return Promise.reject(error);
    });

    await expect(
      createTask.execute({ content: 'Buy milk' }, CONTEXT),
    ).rejects.toThrow('did not answer within');
  });
});

describe('todoist.close_task', () => {
  it('calls POST /tasks/:id/close', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      status: 204,
      statusText: 'No Content',
      json: () => Promise.resolve({}),
    } as Response);

    const result = await closeTask.execute({ task_id: 'task-123' }, CONTEXT);

    expect(result).toEqual({});
    expect(fetch).toHaveBeenCalledWith(
      'https://api.todoist.com/api/v1/tasks/task-123/close',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('encodes the task_id in the path', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      status: 204,
      statusText: 'No Content',
      json: () => Promise.resolve({}),
    } as Response);

    await closeTask.execute({ task_id: 'task/123' }, CONTEXT);

    expect(vi.mocked(fetch).mock.calls[0]![0]).toContain('task%2F123');
  });

  it('throws a readable error when Todoist answers with an error status', async () => {
    mockFetch(404, {});

    await expect(
      closeTask.execute({ task_id: 'task-123' }, CONTEXT),
    ).rejects.toThrow('Todoist answered 404');
  });
});

describe('chaining create_task into close_task', () => {
  it('the task_id published by create_task can be passed to close_task', async () => {
    mockFetch(200, { id: 'task-789', url: 'https://todoist.com/t/task-789' });
    const { task_id } = await createTask.execute({ content: 'Test' }, CONTEXT);

    vi.mocked(fetch).mockResolvedValue({
      ok: true, status: 204, statusText: 'No Content',
      json: () => Promise.resolve({}),
    } as Response);
    await closeTask.execute({ task_id }, CONTEXT);

    expect(vi.mocked(fetch).mock.calls[1]![0]).toContain('/tasks/task-789/close');
  });
});
