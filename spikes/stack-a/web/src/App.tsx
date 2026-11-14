import { AreaList } from './areas/AreaList.tsx'
import { ServerStatus } from './server-status/ServerStatus.tsx'

export function App() {
  return (
    <main>
      <h1>AREA</h1>
      <ServerStatus />
      <h2>Saved AREAs</h2>
      <AreaList />
    </main>
  )
}
