export interface DeskaActionCall {
  callId: string
  action: string
  input: unknown
}

export interface DeskaVisibility { visible: boolean; idle?: boolean }

/** Errors thrown by SDK calls carry one of Deska's documented codes in `code`. */
export interface DeskaError extends Error {
  code?: 'not_ready' | 'unknown_method' | 'permission_denied' | 'invalid_args' | 'rate_limited' | 'too_large'
    | 'storage_full' | 'not_focused' | 'declined' | 'host_error' | 'not_signed_in' | 'timeout' | string
}

export interface DeskaSdk {
  place?: string
  visible?: boolean
  init?: { agent?: { tasks?: number } }
  on(event: 'agent.action', listener: (call: DeskaActionCall) => void): (() => void) | void
  on(event: 'agent.connected', listener: (event: { tasks: number }) => void): (() => void) | void
  on(event: 'visibility', listener: (event: DeskaVisibility) => void): (() => void) | void
  /** Other frames' writes; values over 64 KB arrive as { key, large: true }. */
  on(event: 'storage', listener: (event: { key: string; value?: unknown; large?: boolean }) => void): (() => void) | void
  ready(): Promise<{ agent?: { tasks?: number }; visibility?: DeskaVisibility } | void>
  agent: { respond(callId: string, result: unknown): Promise<unknown> }
  storage: {
    get(key: string): Promise<unknown>
    set(key: string, value: unknown): Promise<unknown>
  }
}

declare global {
  interface Window { deska?: DeskaSdk }
}

export {}
