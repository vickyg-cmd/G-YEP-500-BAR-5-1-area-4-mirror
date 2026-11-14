export type Status = 'not checked' | 'checking' | 'ok' | 'unreachable';

export async function askServerStatus(serverAddress: string): Promise<Status> {
  try {
    const response = await fetch(`${serverAddress}/ping`);
    const body = await response.json();
    return body.status === 'ok' ? 'ok' : 'unreachable';
  } catch {
    return 'unreachable';
  }
}
