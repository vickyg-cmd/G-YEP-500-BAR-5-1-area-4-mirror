export interface Area {
  id: string
  everySeconds: number
  message: string
}

export type ServerState =
  | { kind: 'ok'; areas: Area[] }
  | { kind: 'unreachable' }

/** Asks the server for its status and its AREAs. Never throws: a server that
 * cannot be reached or answers badly is reported as unreachable. */
export async function askServer(address: string, fetcher: typeof fetch = fetch): Promise<ServerState> {
  try {
    const ping = await fetcher(`${address}/ping`)
    const status = (await ping.json()) as { status?: string }
    if (!ping.ok || status.status !== 'ok') return { kind: 'unreachable' }
    const list = await fetcher(`${address}/areas`)
    if (!list.ok) return { kind: 'unreachable' }
    return { kind: 'ok', areas: (await list.json()) as Area[] }
  } catch {
    return { kind: 'unreachable' }
  }
}
