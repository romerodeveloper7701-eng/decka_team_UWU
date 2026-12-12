import { Suspense, lazy, useEffect, useState } from 'react'
import type { DeskaBridge } from './contracts'
import Landing from './landing/Landing'

const App = lazy(() => import('./App'))

/** '#/realm' es la herramienta; cualquier otro hash (incluidas las anclas) es la landing. */
const isRealm = (hash: string) => /^#\/realm(?:[/?]|$)/.test(hash)

export default function Root({ bridge }: { bridge: DeskaBridge }) {
  const connector = bridge.place === 'connector'
  const [realm, setRealm] = useState(() => isRealm(window.location.hash))

  useEffect(() => {
    let current = isRealm(window.location.hash)
    const onHash = () => {
      const next = isRealm(window.location.hash)
      if (next === current) return
      current = next
      setRealm(next)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // The hidden connector page only answers MCP calls; the bridge does that without any UI.
  if (connector) return null
  // Leaving the realm unmounts App, but the mission lives in deska.storage and rehydrates on return.
  if (!realm) return <Landing bridge={bridge} />
  return (
    <Suspense fallback={<p role="status" style={{ padding: 24 }}>Invocando el reino…</p>}>
      <App bridge={bridge} />
    </Suspense>
  )
}
