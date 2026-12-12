import type { BusMessage, WorldSnapshot } from '../contracts'

/** Orchestrator-owned in-memory pub/sub shared by adapters, Deska bridge and UI. */
type Listener = (m: BusMessage) => void
const listeners = new Set<Listener>()
let snapshotProvider: (() => WorldSnapshot) | null = null

export const bus = {
  emit(m: BusMessage): void {
    for (const l of [...listeners]) {
      try { l(m) } catch (err) { console.error('[bus] listener failed', err) }
    }
  },
  on(l: Listener): () => void {
    listeners.add(l)
    return () => { listeners.delete(l) }
  },
  /** The UI (App) registers the provider; the Deska bridge reads it for read_world_state. */
  setSnapshotProvider(p: (() => WorldSnapshot) | null): void { snapshotProvider = p },
  getSnapshot(): WorldSnapshot | null { return snapshotProvider ? snapshotProvider() : null },
}
