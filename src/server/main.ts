import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocketServer } from 'ws'
import { MAX_MESSAGE } from '../shared/protocol.ts'
import { parseMessage } from './messages.ts'
import { placeOf } from './place.ts'
import { Rooms, type Line } from './rooms.ts'

const PORT = Number(process.env.PORT ?? 7490)
const MAX_LOBBIES = Number(process.env.MAX_LOBBIES ?? 200)
const DIST = fileURLToPath(new URL('../../dist', import.meta.url))
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.webp': 'image/webp', '.png': 'image/png',
}

const http = createServer(async (request, response) => {
  const path = decodePath(request.url ?? '/')
  if (path === '/healthz') { response.end('ok'); return }
  if (path === '/nearby') {
    response.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' })
    response.end(JSON.stringify(rooms.nearby(placeOf(request.headers, request.socket.remoteAddress))))
    return
  }
  const file = path && normalize(join(DIST, path === '/' ? 'index.html' : path))
  if (!file || !file.startsWith(DIST + sep) || (request.method !== 'GET' && request.method !== 'HEAD')) { response.writeHead(404).end(); return }
  const info = await stat(file).catch(() => null)
  if (!info?.isFile()) { response.writeHead(404).end('Not found'); return }
  response.writeHead(200, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'content-length': info.size,
    'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    'x-content-type-options': 'nosniff',
  })
  if (request.method === 'HEAD') { response.end(); return }
  createReadStream(file).on('error', () => response.destroy()).pipe(response)
})

function decodePath(url: string): string | null {
  try { return decodeURIComponent(url.split('?')[0]!) } catch { return null }
}

const rooms = new Rooms(MAX_LOBBIES)
setInterval(() => rooms.sweep(), 60_000).unref()
const sockets = new WebSocketServer({ server: http, path: '/ws', maxPayload: MAX_MESSAGE })

sockets.on('connection', (socket, request) => {
  let alive = true
  // Messages allowed right now, topped up every second. A host relaying to everyone takes about 20 a second.
  let budget = 400
  let misses = 0
  const line: Line = { send: (message) => socket.send(JSON.stringify(message)), place: placeOf(request.headers, request.socket.remoteAddress) }
  const refill = setInterval(() => { budget = Math.min(400, budget + 80) }, 1000)
  const heartbeat = setInterval(() => {
    if (!alive) { socket.terminate(); return }
    alive = false
    socket.ping()
  }, 15000)

  socket.on('pong', () => { alive = true })
  socket.on('error', () => socket.terminate())
  socket.on('close', () => { clearInterval(refill); clearInterval(heartbeat); rooms.leave(line) })
  socket.on('message', (data, binary) => {
    if (binary || --budget < 0) return
    const message = parseMessage(data.toString())
    if (!message) return
    if (message.t === 'host') rooms.host(line, message.code, message.secret)
    else if (message.t === 'near') rooms.near(line, message.name, message.players)
    else if (message.t === 'to') rooms.pass(line, message.to, message.data)
    // Slows down anyone trying codes until one works
    else if (!rooms.join(line, message.code) && ++misses > 20) socket.close()
  })
})

http.listen(PORT, () => console.log(`Thick as Thieves is on http://localhost:${PORT}`))
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => {
  for (const client of sockets.clients) client.close(1012)
  http.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 1000).unref()
})
