export const DEFAULT_MISSION_TIMEOUT_MS = 5 * 60 * 1000

type TimerHandle = ReturnType<typeof globalThis.setTimeout>

/** Starts a run-scoped deadline; stale timers cannot affect a newer mission. */
export function startMissionDeadline(
  runId: string,
  currentRunId: () => string | null,
  onTimeout: () => void,
  timeoutMs = DEFAULT_MISSION_TIMEOUT_MS,
  schedule: (callback: () => void, delay: number) => TimerHandle = globalThis.setTimeout,
  cancel: (handle: TimerHandle) => void = globalThis.clearTimeout,
): () => void {
  let handle: TimerHandle | null = null
  let active = true
  handle = schedule(() => {
    if (!active) return
    active = false
    handle = null
    if (currentRunId() !== runId) return
    onTimeout()
  }, timeoutMs)
  return () => {
    if (!active) return
    active = false
    if (handle !== null) cancel(handle)
    handle = null
  }
}
