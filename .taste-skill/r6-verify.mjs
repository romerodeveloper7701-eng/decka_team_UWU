// Verificación manual automatizada por CDP: node .taste-skill/verify.mjs
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const URL_ = 'http://localhost:4320/'
const OUT = '.taste-skill/inspect/r6'
mkdirSync(OUT, { recursive: true })
const chrome = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync)
const profile = mkdtempSync(join(tmpdir(), 'lp-verify-'))
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'])
const port = await new Promise((resolve) => proc.stderr.on('data', (d) => { const m = /ws:\/\/127\.0\.0\.1:(\d+)/.exec(d); if (m) resolve(m[1]) }))
const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const pending = new Map()
const errors = []
ws.onmessage = ({ data }) => {
  const msg = JSON.parse(data)
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.text)
  if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) errors.push(msg.params.args.map((a) => a.value).join(' '))
  pending.get(msg.id)?.(msg.result)
}
const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
const js = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const shot = async (name) => writeFileSync(`${OUT}/${name}.png`, Buffer.from((await send('Page.captureScreenshot')).data, 'base64'))
const KEYS = { Tab: 9, Enter: 13, ArrowRight: 39, ArrowLeft: 37, End: 35, Home: 36, ' ': 32 }
const key = async (k) => {
  const p = { key: k, windowsVirtualKeyCode: KEYS[k], code: k === ' ' ? 'Space' : k, ...(k === 'Enter' ? { text: '\r' } : {}), ...(k === ' ' ? { text: ' ' } : {}) }
  await send('Input.dispatchKeyEvent', { type: 'keyDown', ...p })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p })
}
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 })
const open = async (url) => { await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url }); await sleep(1500); if (url === URL_) for (let i = 0; i < 100 && !(await js(`!!document.querySelector('.lp-object canvas')`)); i++) await sleep(100) }
await send('Page.enable'); await send('Runtime.enable')
const report = {}
const canvasHash = () => js(`(()=>{const d=document.querySelector('.lp-object canvas').toDataURL();let h=0;for(let i=0;i<d.length;i++)h=(h*31+d.charCodeAt(i))|0;return h})()`)
const scrollTo = async (p) => {
  await js(`(()=>{document.documentElement.style.scrollBehavior='auto';const s=document.querySelector('.lp-hero');scrollTo(0,(s.offsetHeight-innerHeight)*${p})})()`)
  await sleep(350)
}

for (const [w, h, tag] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
  await size(w, h); await open(URL_)
  // contacto en progreso de motor 0.47 => scroll (0.47-0.3)/0.7
  const stops = [0, 0.12, 0.243, 0.45, 0.65, 1]
  const down = [], up = []
  for (const [i, p] of stops.entries()) { await scrollTo(p); down.push(await canvasHash()); await shot(`hero-${tag}-${i}`) }
  for (const p of [...stops].reverse()) { await scrollTo(p); up.unshift(await canvasHash()) }
  report[`scroll_${tag}`] = { down, up, distinctFrames: new Set(down).size, of: stops.length, reversible: down.every((v, i) => v === up[i]) }
}

await size(1440, 900); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true })
await send('Page.navigate', { url: 'about:blank' }); const t0 = Date.now(); await send('Page.navigate', { url: URL_ })
while (!(await js(`!!document.querySelector('.lp-object canvas')`)) && Date.now() - t0 < 8000) await sleep(50)
report.lienzoMs = Date.now() - t0
await open(URL_)
// Teclado: recorrido Tab completo
const order = []
for (let i = 0; i < 60; i++) {
  await key('Tab'); await sleep(700)
  const f = await js(`(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const s=getComputedStyle(e),r=e.getBoundingClientRect();return{n:(e.getAttribute('aria-label')||e.innerText||e.tagName).trim().replace(/\\s+/g,' ').slice(0,40),ring:s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>=2,vis:r.bottom>0&&r.top<innerHeight&&r.width>0}})()`)
  if (!f) break
  if (order.length && f.n === order[0].n) break
  order.push(f)
}
report.tab = { stops: order.length, names: order.map((o) => o.n), sinAnillo: order.filter((o) => !o.ring).map((o) => o.n), fueraDeVista: order.filter((o) => !o.vis).map((o) => o.n) }

// Acordeón con flechas
await js(`document.querySelector('#lp-tab-mision').focus()`)
const acc = []
for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'Home', 'End']) {
  await key(k); await sleep(120)
  acc.push(await js(`document.activeElement.id.replace('lp-tab-','')+':'+document.activeElement.getAttribute('aria-expanded')`))
}
report.accordion = acc
await sleep(900); await js(`document.querySelector('.lp-how').scrollIntoView()`); await sleep(900); await shot('howto-decreto')
for (let i = 0; i < 4; i++) { await js(`document.querySelectorAll('.lp-panel h3 button')[${i}].click()`); await sleep(900); await shot(`howto-${i}`) }

report.semantics = await js(`({h1:document.querySelectorAll('h1').length,main:document.querySelectorAll('main').length,header:document.querySelectorAll('header.lp-header').length,footer:document.querySelectorAll('.lp>footer').length,imgSinDims:[...document.images].filter(i=>!i.getAttribute('width')).length})`)

// Cosa viva
await js(`document.querySelector('#corte').scrollIntoView()`); await sleep(600)
await js(`document.querySelector('#lp-mission-input').focus()`)
await send('Input.insertText', { text: 'Una app de reservas con pagos' })
await js(`document.querySelector('.lp-mission button[type=submit]').focus()`)
await key('Enter')
const lengths = []
for (let i = 0; i < 6; i++) { await sleep(350); lengths.push(await js(`document.querySelector('.lp-output')?.textContent.length ?? 0`)) }
await shot('court-streaming')
for (let i = 0; i < 60; i++) { if (await js(`!document.querySelector('.lp-mission-actions button:nth-child(2)')`)) break; await sleep(500) }
const personas = []
for (let i = 0; i < 6; i++) {
  await js(`document.querySelectorAll('.lp-names button')[${i}].click()`); await sleep(300)
  personas.push(await js(`({quien:document.querySelector('.lp-scroll h3').textContent,chars:document.querySelector('.lp-output').textContent.length,estado:document.querySelector('.lp-names button[aria-pressed=true] small')?.textContent,inicio:document.querySelector('.lp-output').textContent.slice(0,50),img:document.querySelector('.lp-portrait img').alt,ok:document.querySelector('.lp-portrait img').naturalWidth>0})`))
}
report.stream = { lengths, personas }
await js(`document.querySelectorAll('.lp-names button')[0].click()`); await sleep(200)
await js(`document.querySelector('.lp-portrait').click()`); await sleep(900); await shot('court-ascii')

// Rutas
const tool = () => js(`({hash:location.hash,landing:!!document.querySelector('.lp'),prompt:[...document.querySelectorAll('textarea,input')].map(e=>e.value).find(v=>v.includes('reservas'))??null,dialog:!!document.querySelector('[role=dialog],dialog[open]')})`)
await js(`document.querySelector('.lp-link').click()`); await sleep(2000)
report.seguir = await tool(); await shot('route-seguir')
for (const [name, sel] of [['entrar', '.lp-row a'], ['jugarNav', '.lp-header nav a[href="#/realm"]'], ['jugarBanda', '.lp-play a']]) {
  await open(URL_); await js(`document.querySelector('${sel}').click()`); await sleep(1500); report[name] = await tool()
}

// Reduced motion
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
await open(URL_)
const a = await canvasHash(); await shot('reduced-fold')
await js(`scrollTo(0,400)`); await sleep(400)
report.reduced = {
  frameEstable: a === (await canvasHash()),
  ...(await js(`({heroAlto:document.querySelector('.lp-hero').offsetHeight,viewport:innerHeight,ocultos:[...document.querySelectorAll('.lp main *, .lp footer *')].filter(e=>getComputedStyle(e).opacity==='0'&&!e.closest('.lp-spark')&&!e.matches('.lp-spark, .lp-tile img + img')).map(e=>e.className.toString()||e.tagName),animando:document.getAnimations().length})`)),
}
report.errors = errors
console.log(JSON.stringify(report, null, 1))
ws.close(); proc.kill()
process.exit(0)
