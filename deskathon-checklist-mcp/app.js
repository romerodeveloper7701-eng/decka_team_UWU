const STORAGE_KEY = 'checklist'
const MAX_ITEMS = 100
const $ = (id) => document.getElementById(id)

const itemsList = $('items')
const emptyState = $('empty-state')
const message = $('message')
const addForm = $('add-form')
const itemInput = $('new-item')
const charCount = $('char-count')
const connection = $('connection')
const connectionLabel = $('connection-label')

let deskaApi = window.deska
let items = []
let revision = 0
let writeQueue = Promise.resolve()
let initPromise = Promise.resolve()
let messageTimer

function makeId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function tell(messageText, isError = false) {
  window.clearTimeout(messageTimer)
  message.textContent = messageText
  message.hidden = !messageText
  message.dataset.error = String(isError)
  if (!isError && messageText) messageTimer = window.setTimeout(() => { message.hidden = true }, 2400)
}

function render(nextItems = items) {
  items = nextItems
  const completed = items.filter((item) => item.done).length
  const total = items.length
  $('progress-label').textContent = total === 1 ? '1 tarea' : `${total} tareas`
  $('progress-count').textContent = `${completed} / ${total}`
  $('progress-fill').style.width = total ? `${(completed / total) * 100}%` : '0%'
  $('progress-fill').setAttribute('aria-label', `${completed} de ${total} tareas terminadas`)
  emptyState.hidden = total > 0
  itemsList.replaceChildren(...items.map(createItemElement))
}

function createItemElement(item) {
  const row = document.createElement('li')
  row.className = `item${item.done ? ' is-done' : ''}`
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.className = 'item-toggle'
  toggle.setAttribute('aria-label', item.done ? `Marcar ${item.text} como pendiente` : `Marcar ${item.text} como terminada`)
  toggle.setAttribute('aria-pressed', String(item.done))
  toggle.innerHTML = item.done ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8 3 3 6-6" /></svg>' : ''
  toggle.addEventListener('click', () => setDone(item.id, !item.done))

  const text = document.createElement('span')
  text.className = 'item-text'
  text.textContent = item.text

  const remove = document.createElement('button')
  remove.type = 'button'
  remove.className = 'remove-button'
  remove.textContent = '×'
  remove.setAttribute('aria-label', `Quitar ${item.text}`)
  remove.addEventListener('click', () => removeItem(item.id))

  row.append(toggle, text, remove)
  return row
}

function enqueueWrite(operation) {
  const task = writeQueue.then(operation, operation)
  writeQueue = task.then(() => undefined, () => undefined)
  return task
}

async function persist(nextItems) {
  await deskaApi.storage.set(STORAGE_KEY, nextItems)
  items = nextItems
  revision += 1
  if (deskaApi.place !== 'connector') render(items)
  return { ok: true, revision: `${Date.now().toString(36)}-${revision.toString(36)}` }
}

async function runAction(action, input) {
  if (action === 'read_items') {
    await writeQueue
    return { items: items.slice(0, MAX_ITEMS).map(({ id, text, done }) => ({ id, text, done })) }
  }

  if (action === 'add_item') {
    return enqueueWrite(async () => {
      const text = input.text.trim()
      if (!text || text.length > 200) return { ok: false, error: 'invalid' }
      if (items.length >= MAX_ITEMS) return { ok: false, error: 'failed' }
      return persist([...items, { id: makeId(), text, done: false }])
    })
  }

  if (action === 'set_item_done') {
    return enqueueWrite(async () => {
      const index = items.findIndex((item) => item.id === input.id)
      if (index < 0) return { ok: false, error: 'not_found' }
      const nextItems = items.slice()
      nextItems[index] = { ...nextItems[index], done: input.done }
      return persist(nextItems)
    })
  }

  if (action === 'remove_item') {
    return enqueueWrite(async () => {
      const nextItems = items.filter((item) => item.id !== input.id)
      if (nextItems.length === items.length) return { ok: false, error: 'not_found' }
      return persist(nextItems)
    })
  }

  return { ok: false, error: 'invalid' }
}

async function setDone(id, done) {
  try {
    await runAction('set_item_done', { id, done })
    tell(done ? 'Tarea completada.' : 'Tarea marcada como pendiente.')
  } catch (error) {
    tell(`No se pudo guardar el cambio${error.code ? ` (${error.code})` : ''}.`, true)
  }
}

async function removeItem(id) {
  try {
    await runAction('remove_item', { id })
    tell('Tarea quitada.')
  } catch (error) {
    tell(`No se pudo quitar la tarea${error.code ? ` (${error.code})` : ''}.`, true)
  }
}

function updateConnection(tasks) {
  const enabled = tasks > 0
  connection.classList.toggle('is-on', enabled)
  connectionLabel.textContent = enabled ? 'MCP activo' : 'MCP apagado'
}

itemInput.addEventListener('input', () => {
  charCount.textContent = `${itemInput.value.length}/200`
})

addForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  const text = itemInput.value.trim()
  if (!text) return itemInput.focus()
  if (items.length >= MAX_ITEMS) return tell('La lista llegó al límite de 100 tareas.', true)
  try {
    const result = await runAction('add_item', { text })
    if (!result.ok) return tell('No se pudo agregar la tarea.', true)
    itemInput.value = ''
    charCount.textContent = '0/200'
    itemInput.focus()
    tell('Tarea agregada.')
  } catch (error) {
    tell(`No se pudo guardar la tarea${error.code ? ` (${error.code})` : ''}.`, true)
  }
})

if (!deskaApi) {
  connectionLabel.textContent = 'Abre en Deska'
  tell('Carga esta carpeta desde Build a panel en Deska.', true)
} else {
  // Register before ready() so hidden pages can answer the call that started them.
  deskaApi.on('agent.action', async ({ callId, action, input }) => {
    const result = await initPromise.then((ready) => ready ? runAction(action, input) : ({ ok: false, error: 'failed' })).catch(() => ({ ok: false, error: 'failed' }))
    await deskaApi.agent.respond(callId, result).catch((error) => console.warn(action, error.code))
  })

  deskaApi.on('agent.connected', ({ tasks }) => updateConnection(tasks))
  updateConnection(deskaApi.init?.agent?.tasks ?? 0)

  initPromise = deskaApi.ready().then(async (init) => {
    if (init?.agent?.tasks !== undefined) updateConnection(init.agent.tasks)
    items = (await deskaApi.storage.get(STORAGE_KEY)) ?? []
    if (!Array.isArray(items)) items = []
    items = items.filter((item) => item && typeof item.id === 'string' && typeof item.text === 'string' && typeof item.done === 'boolean').slice(0, MAX_ITEMS)
    itemInput.disabled = false
    addForm.querySelector('button').disabled = false
    if (deskaApi.place !== 'connector') render(items)
    return true
  }).catch((error) => {
    console.warn('Deskathon Checklist could not initialize:', error.code)
    tell('No se pudo iniciar el panel. Vuelve a cargarlo en Deska.', true)
    return false
  })
}

itemInput.disabled = true
addForm.querySelector('button').disabled = true
