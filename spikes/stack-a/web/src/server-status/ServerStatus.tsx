import { useEffect, useState } from 'react'
import { serverAddress } from '../server-address.ts'

type Status = 'checking' | 'ok' | 'unreachable'

async function askServerStatus(): Promise<Status> {
  const response = await fetch(`${serverAddress}/ping`)
  const body = await response.json()
  return body.status === 'ok' ? 'ok' : 'unreachable'
}

export function ServerStatus() {
  const [status, setStatus] = useState<Status>('checking')

  useEffect(() => {
    askServerStatus()
      .then(setStatus)
      .catch(() => setStatus('unreachable'))
  }, [])

  return <p role="status">Server: {status}</p>
}
