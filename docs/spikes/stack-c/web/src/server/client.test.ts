import { describe, expect, it } from 'vitest'
import { askServer } from './client'

const answer = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }))

describe('askServer', () => {
  it('reads the status and the AREAs', async () => {
    const fake = ((url: string) =>
      url.endsWith('/ping')
        ? answer({ status: 'ok' })
        : answer([{ id: 'a1', everySeconds: 2, message: 'drink water' }])) as typeof fetch
    expect(await askServer('http://server', fake)).toEqual({
      kind: 'ok',
      areas: [{ id: 'a1', everySeconds: 2, message: 'drink water' }],
    })
  })

  it('reports unreachable instead of crashing', async () => {
    const down = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
    const broken = (() => answer({ error: 'boom' }, 500)) as typeof fetch
    expect(await askServer('http://server', down)).toEqual({ kind: 'unreachable' })
    expect(await askServer('http://server', broken)).toEqual({ kind: 'unreachable' })
  })
})
