import { storage } from '../storage';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const base = await storage.getServerAddress();
  if (!base) throw new Error('No server address');

  const token = await storage.getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${base}${path}`, { ...options, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw Object.assign(new Error(body.message ?? res.statusText), { status: res.status });
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export type LoginResponse = { token: string; expiresAt: string };
export type Workflow = { id: string; name: string; enabled: boolean };

export type DefinitionNode = { id: string; type: string };
export type WorkflowDetails = Workflow & {
  definition?: {
    trigger: DefinitionNode;
    steps: DefinitionNode[];
    condition?: { then: DefinitionNode[]; else: DefinitionNode[] };
  };
};

export type RunNode = {
  nodeId: string;
  input: Record<string, string>;
  output: Record<string, string>;
  error?: string;
};

export type Run = {
  id: string;
  startedAt: string;
  outcome: 'running' | 'succeeded' | 'failed';
  nodes: RunNode[];
  condition?: { result?: boolean; error?: string };
};

export const api = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),
  workflows: () => request<Workflow[]>('/workflows'),
  workflow: (id: string) => request<WorkflowDetails>(`/workflows/${id}`),
  setEnabled: (id: string, enabled: boolean) =>
    request<Workflow>(`/workflows/${id}`, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
  runs: (id: string) => request<Run[]>(`/workflows/${id}/runs`),
};

export const statusOf = (error: unknown) => (error as { status?: number }).status;
