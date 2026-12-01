import { useEffect, useState } from 'react'
import { serverAddress } from '../server-address.ts'

type Area = { id: number; everySeconds: number; message: string }

async function fetchSavedAreas(): Promise<Area[]> {
  const response = await fetch(`${serverAddress}/areas`)
  return response.json()
}

export function AreaList() {
  const [areas, setAreas] = useState<Area[]>([])
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    fetchSavedAreas()
      .then(setAreas)
      .catch(() => setLoadFailed(true))
  }, [])

  if (loadFailed) {
    return <p role="alert">Could not load the AREAs.</p>
  }
  return (
    <ul>
      {areas.map((area) => (
        <li key={area.id}>
          Every {area.everySeconds} s: {area.message}
        </li>
      ))}
    </ul>
  )
}
