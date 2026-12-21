import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { randomInt } from 'node:crypto'
import { WebSocketServer } from 'ws'
import { create, tick, STEP, W, H, seats } from './public/game.js'

const files = new Map()
function asset(url, path, mime) {
  files.set(url, { data: readFileSync(new URL(path, import.meta.url)), mime })
}
asset('/', 'public/index.html', 'text/html; charset=utf-8')
asset('/style.css', 'public/style.css', 'text/css')
asset('/audio/patrol.mp3', 'public/audio/patrol.mp3', 'audio/mpeg')
asset('/table.png', 'public/table.png', 'image/png')
for (const name of ['client', 'game', 'missions', 'render', 'sound'])
  asset('/' + name + '.js', 'public/' + name + '.js', 'text/javascript')
for (const name of ['cannon', 'bounce', 'place', 'blast', 'treads'])
  asset('/audio/' + name + '.wav', 'public/audio/' + name + '.wav', 'audio/wav')
for (const [font, w] of [
  ['fredoka', 600],
  ['lilita-one', 400],
])
  asset(
    '/' + font + '.woff2',
    'node_modules/@fontsource/' +
      font +
      '/files/' +
      font +
      '-latin-' +
      w +
      '-normal.woff2',
    'font/woff2',
  )

const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  if (path === '/health') return res.end('ok')
  const file = files.get(path)
  if (!file) {
    res.writeHead(404)
    return res.end()
  }
  res.writeHead(200, {
    'Content-Type': file.mime,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  })
  res.end(file.data)
})
const rooms = new Map()
const sockets = new WebSocketServer({ server, path: '/play', maxPayload: 512 })
const send = (s, msg) => {
  if (s.readyState === 1 && s.bufferedAmount < 65536)
    s.send(JSON.stringify(msg))
}
function broadcast(room, msg) {
  const data = JSON.stringify(msg)
  for (const s of room.peers)
    if (s.readyState === 1 && s.bufferedAmount < 65536) s.send(data)
}
function leave(s) {
  const r = s.room
  if (!r) return
  s.room = null
  s.input = {}
  r.peers = r.peers.filter((p) => p !== s)
  if (!r.peers.length) return rooms.delete(r.code)
  if (!r.game) return lobby(r)
  if (r.peers.length === 1) {
    rooms.delete(r.code)
    const [last] = r.peers
    last.room = null
    last.input = {}
    return send(last, {
      type: 'error',
      message: 'Everyone else left the room.',
    })
  }
  // Tank ids stay stable until the rematch, including owners of live shells.
  r.game.departed.push(s.seat)
  r.game.tanks[s.seat].alive = false
  broadcast(r, { type: 'departure', seat: s.seat, host: r.peers[0].seat })
}
function roomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code
  do
    code = Array.from({ length: 5 }, () => chars[randomInt(chars.length)]).join(
      '',
    )
  while (rooms.has(code))
  return code
}
function lobby(r) {
  for (const [me, p] of r.peers.entries())
    send(p, {
      type: 'lobby',
      me,
      code: r.code,
      mode: r.mode,
      count: r.peers.length,
    })
}
function handle(s, m) {
  const r = s.room
  const error = (message) => send(s, { type: 'error', message })
  if (m.type === 'leave') return leave(s)
  if (!r) {
    if (m.type === 'host') {
      if (rooms.size >= 200) return error('Rooms are full. Try again later.')
      s.room = {
        code: roomCode(),
        mode: m.mode === 'duel' ? 'duel' : 'coop',
        peers: [s],
      }
      rooms.set(s.room.code, s.room)
      lobby(s.room)
    } else if (m.type === 'join') {
      const room = rooms.get(m.code)
      if (!room) return error('Room not found. Check the code.')
      if (room.peers.length >= seats.length) return error('This room is full.')
      if (room.game) return error('This match has already started.')
      s.room = room
      room.peers.push(s)
      lobby(room)
    }
    return
  }
  if (
    m.type === 'start' &&
    r.peers[0] === s &&
    r.peers.length >= 2 &&
    (!r.game || r.game.phase === 'over')
  ) {
    const count = r.peers.length
    r.game = create(r.mode, { playerCount: count })
    r.paused = false
    for (const [me, p] of r.peers.entries()) {
      p.seat = me
      p.input = {}
      send(p, { type: 'start', me, count })
    }
  }
  if (!r.game || r.game.phase === 'over') return
  if (m.type === 'pause') {
    r.paused = !r.paused
    for (const p of r.peers) p.input = {}
    broadcast(r, { type: 'pause', paused: r.paused })
  }
  if (
    m.type === 'input' &&
    !r.paused &&
    [m.x, m.y, m.a].every(Number.isFinite)
  ) {
    s.input = {
      x: Math.max(-1, Math.min(1, m.x)),
      y: Math.max(-1, Math.min(1, m.y)),
      target:
        Number.isFinite(m.target?.x) && Number.isFinite(m.target?.y)
          ? {
              x: Math.max(0, Math.min(W, m.target.x)),
              y: Math.max(0, Math.min(H, m.target.y)),
            }
          : undefined,
      a: m.a % (2 * Math.PI),
      held: !!m.held,
      fire: !!m.fire || s.input.fire,
      mine: !!m.mine || s.input.mine,
    }
    s.updated = Date.now()
  }
}
sockets.on('connection', (s, req) => {
  const origin = req.headers.origin
  if (
    sockets.clients.size > 480 ||
    (origin &&
      (!URL.canParse(origin) || new URL(origin).host !== req.headers.host))
  )
    return s.close()
  s.alive = true
  s.input = {}
  s.budget = 120
  s.on('error', () => s.terminate())
  s.on('pong', () => (s.alive = true))
  s.on('close', () => leave(s))
  s.on('message', (raw) => {
    if (--s.budget < 0) return s.close()
    try {
      const m = JSON.parse(raw)
      if (m && typeof m === 'object') handle(s, m)
    } catch {
      s.close()
    }
  })
})
setInterval(() => {
  for (const s of sockets.clients) {
    if (!s.alive) s.terminate()
    else {
      s.alive = false
      s.ping()
    }
  }
}, 15000)
let last = performance.now(),
  acc = 0,
  frame = 0
setInterval(() => {
  const now = performance.now()
  acc = Math.min(0.12, acc + (now - last) / 1000)
  last = now
  while (acc >= STEP) {
    acc -= STEP
    frame++
    if (frame % 60 === 0) for (const s of sockets.clients) s.budget = 120
    for (const r of rooms.values()) {
      const g = r.game
      if (!g || r.paused || g.phase === 'over') continue
      const inputs = []
      for (const s of r.peers)
        if (Date.now() - s.updated <= 400) inputs[s.seat] = s.input
      tick(g, inputs)
      for (const p of r.peers) {
        p.input.fire = false
        p.input.mine = false
      }
      if (frame % 2 === 0 || g.phase === 'over') {
        broadcast(r, { type: 'frame', g })
        g.events = []
      }
    }
  }
}, 8)
server.listen(Number(process.env.PORT || 3000), '0.0.0.0', () =>
  console.log('Listening on ' + server.address().port),
)
