export interface DeskaActionCall {
  callId: string
  action: string
  input: unknown
}

export interface DeskaSdk {
  place?: string
  init?: { agent?: { tasks?: number } }
  on(event: 'agent.action', listener: (call: DeskaActionCall) => void): void
  on(event: 'agent.connected', listener: (event: { tasks: number }) => void): void
  ready(): Promise<{ agent?: { tasks?: number } } | void>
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
