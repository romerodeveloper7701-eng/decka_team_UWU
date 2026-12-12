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
const report = { errors }
const overlap = () => js(`(()=>{const c=document.querySelector('.lp-object').getBoundingClientRect();const st=document.querySelector('.lp-stage').getBoundingClientRect();const k=[...document.querySelectorAll('.lp-stage>:not(.lp-object)')].map(e=>({c:e.className,r:e.getBoundingClientRect()}));const cv=document.querySelector('.lp-object canvas').getBoundingClientRect();return{canvas:[cv.width|0,cv.height|0],box:[c.width|0,c.height|0],top:c.top|0,solapa:k.filter(e=>e.r.top<c.bottom-0.5).map(e=>e.c),corta:k.filter(e=>e.r.bottom>Math.min(innerHeight,st.bottom)+0.5).map(e=>e.c),overflowX:document.documentElement.scrollWidth-innerWidth}})()`)
const goto = async (p) => { await js(`(()=>{document.documentElement.style.scrollBehavior='auto';const s=document.querySelector('.lp-hero');scrollTo(0,(s.offsetHeight-innerHeight)*${p})})()`); await sleep(500) }
for (const [w, h] of [[1440, 900], [1280, 720], [768, 1024], [390, 844]]) {
  await size(w, h); await open(URL_); await sleep(800)
  report[w] = await overlap()
  const stops = w === 1440 || w === 390 ? [0, 0.243, 0.5, 1] : [0, 1]
  for (const [i, p] of stops.entries()) { await goto(p); await shot(`hero-${w}-${i}`) }
}
for (const [w, h] of [[1440, 900], [390, 844]]) {
  await size(w, h); await open(URL_); await js(`document.documentElement.style.scrollBehavior='auto'`)
  const to = async (sel, off = 0) => { await js(`document.querySelector('${sel}').scrollIntoView();scrollBy(0,${off})`); await sleep(1200) }
  await to('#como-se-juega')
  for (const i of [0, 1, 3]) { await js(`document.querySelectorAll('.lp-panel h3 button')[${i}].click()`); await sleep(900); await shot(`how-${w}-${i}`) }
  await to('#corte', w < 600 ? 0 : 60)
  if (w < 600) await to('.lp-scroll', -40)
  await js(`document.querySelector('.lp-portrait').click()`); await sleep(1200); await shot(`court-${w}`)
  report[`portrait${w}`] = await js(`(()=>{const b=document.querySelector('.lp-portrait').getBoundingClientRect(),c=document.querySelector('.lp-portrait canvas').getBoundingClientRect();return{box:[b.width,b.height],canvas:[c.width,c.height]}})()`)
  await to('.lp-board', -20); await shot(`board-${w}`)
}
console.log(JSON.stringify(report))
ws.close(); proc.kill(); process.exit(0)
