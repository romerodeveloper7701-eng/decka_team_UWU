import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { initDeskaBridge } from './deska/bridge'
import Root from './Root'

// The bridge registers deska.on('agent.action') synchronously, before deska.ready().
const bridge = initDeskaBridge()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root bridge={bridge} />
  </StrictMode>,
)
