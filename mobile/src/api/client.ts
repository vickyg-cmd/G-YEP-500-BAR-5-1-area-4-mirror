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
  return res.json() as Promise<T>;
}

export type LoginResponse = { token: string; expiresAt: string };
export type Workflow = { id: string; name: string; enabled: boolean };

export const api = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  workflows: () => request<Workflow[]>('/workflows'),
};
