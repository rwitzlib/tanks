import { create, tick, STEP, W, H, maps, seats } from './game.js'
import {
  gameSound,
  menuClick,
  musicOn,
  toggleMusic,
  soundtrack,
  soundOn,
  stopTreads,
  toggleSound,
} from './sound.js'
import { render, effects, reset } from './render.js'

const $ = (sel) => document.querySelector(sel)
const dialog = $('dialog'),
  panel = $('#panel'),
  canvas = $('canvas')
const icon = (id) => '<svg><use href="#' + id + '"/></svg>'
const touch = matchMedia('(pointer:coarse)').matches
let socket,
  room,
  game,
  me = 0,
  paused = false,
  mode = 'coop',
  lastFrame,
  bounces = [],
  received = 0
document.addEventListener('click', (e) => {
  if (e.target.closest('button')) menuClick()
})
function tool(id, image, title) {
  const el = $(id)
  el.innerHTML = icon(image)
  el.title = title
  el.setAttribute('aria-label', title)
}
function soundIcon() {
  const sound = soundOn()
  tool(
    '#sound',
    sound ? 'audio' : 'mute',
    sound ? 'Mute all audio' : 'Unmute all audio',
  )
  tool(
    '#music',
    musicOn() ? 'notes' : 'quiet',
    musicOn() ? 'Mute music' : 'Enable music',
  )
  $('#music').disabled = !sound
}
soundIcon()
$('#music').onclick = () => {
  toggleMusic()
  soundIcon()
}
$('#sound').onclick = () => {
  toggleSound()
  soundIcon()
}
if (!document.fullscreenEnabled) $('#full').hidden = true
$('#full').onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
document.onfullscreenchange = () =>
  document.fullscreenElement
    ? tool('#full', 'collapse', 'Exit fullscreen')
    : tool('#full', 'expand', 'Fullscreen')

const keys = new Set()
let pointer = null,
  held = false,
  tap = false,
  mine = false,
  stick = { x: 0, y: 0 },
  aim = null,
  pending = 0,
  previous = 0
function clearControls() {
  keys.clear()
  held = tap = mine = false
  stick = { x: 0, y: 0 }
  aim = null
  document
    .querySelectorAll('.touch i')
    .forEach((el) => (el.style.transform = ''))
}
function movePointer(e) {
  if (e.pointerType === 'touch') return
  const b = canvas.getBoundingClientRect()
  pointer = {
    x: ((e.clientX - b.left) * W) / b.width,
    y: ((e.clientY - b.top) * H) / b.height,
  }
}
canvas.onpointermove = movePointer
canvas.onpointerdown = (e) => {
  if (e.pointerType === 'touch') return
  movePointer(e)
  if (e.button === 0) held = tap = true
  if (e.button === 2) mine = true
}
canvas.oncontextmenu = (e) => e.preventDefault()
window.addEventListener('pointerup', (e) => {
  if (e.button === 0) held = false
})
window.addEventListener('pointercancel', () => (held = false))
function joystick(id, set) {
  const el = $(id)
  let active = null
  el.onpointerdown = (e) => {
    active = e.pointerId
    el.setPointerCapture(active)
    el.onpointermove(e)
  }
  el.onpointermove = (e) => {
    if (e.pointerId !== active) return
    const b = el.getBoundingClientRect(),
      r = b.width * 0.3
    const x = e.clientX - b.x - b.width / 2,
      y = e.clientY - b.y - b.height / 2,
      d = Math.max(1, Math.hypot(x, y) / r)
    el.firstChild.style.transform = 'translate(' + x / d + 'px,' + y / d + 'px)'
    set(Math.hypot(x, y) > r * 0.25 ? { x: x / d / r, y: y / d / r } : null)
  }
  el.onlostpointercapture = (e) => {
    if (e.pointerId !== active) return
    active = null
    el.firstChild.style.transform = ''
    set(null)
  }
}
joystick('#move', (v) => (stick = v || { x: 0, y: 0 }))
joystick('#aim', (v) => {
  if (v) pointer = null
  aim = v
})
$('#mine').onpointerdown = () => (mine = true)
document.onkeydown = (e) => {
  if (!game || e.repeat) return
  if (e.code === 'Escape') {
    e.preventDefault()
    pause()
    return
  }
  if (dialog.open) return
  if (e.code === 'Space') {
    e.preventDefault()
    mine = true
  }
  keys.add(e.code)
}
document.onkeyup = (e) => keys.delete(e.code)
window.onblur = () => {
  clearControls()
  if (game?.mode === 'solo' && !paused && game.phase !== 'over') pause()
}
function control() {
  const t = game.tanks[me]
  const key = (a, b) => Number(keys.has(a) || keys.has(b))
  const x = stick.x || key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft')
  const y = stick.y || key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp')
  const a = aim
    ? Math.atan2(aim.y, aim.x)
    : pointer
      ? Math.atan2(pointer.y - t.y + 4, pointer.x - t.x)
      : t.a
  const input = {
    type: 'input',
    x,
    y,
    a,
    target: aim ? null : pointer,
    fire: tap,
    held: held || !!aim,
    mine,
  }
  tap = mine = false
  return input
}
function modal(title, body, close = home) {
  panel.innerHTML =
    (close
      ? '<button class="close" aria-label="Back">' + icon('close') + '</button>'
      : '') +
    '<h2>' +
    title +
    '</h2>' +
    body +
    '<div id="notice" role="alert"></div>'
  if (close) $('.close').onclick = close
  dialog.oncancel = (e) => {
    e.preventDefault()
    if (close) close()
  }
  if (!dialog.open) dialog.showModal()
}
function home() {
  soundtrack(false)
  stopTreads()
  if (socket) {
    const s = socket
    socket = null
    s.close()
  }
  room = game = lastFrame = null
  me = 0
  paused = false
  clearControls()
  dialog.close()
  $('#home').hidden = false
  $('#game').hidden = $('#pauseGame').hidden = true
  if (location.search) history.replaceState({}, '', '/')
}
$('#help').onclick = () =>
  modal(
    'How to play',
    '<p>Clear all ' +
      maps.length +
      ' missions solo or together. In Versus, the last tank standing earns a point. First to five wins.</p>' +
      (touch
        ? '<p>Drag the left stick to move. Drag the right stick to aim and fire. Tap Mine to drop one.</p>'
        : '<div class="guide"><span>Move</span><b>WASD / Arrows</b><span>Aim</span><b>Mouse</b><span>Fire</span><b>Left click</b><span>Drop mine</span><b>Space / Right click</b><span>Pause</span><b>Esc</b></div>') +
      '<p>Your shells bounce once. One hit destroys any tank, including you or your teammates. Shoot incoming shells to stop them.</p><p>Fire across pits. Blow up crates with mines. You can have five shells and two mines in play.</p>',
  )
function host() {
  modal(
    'Host game',
    '<div class="row"><button id="coop">Co-op</button><button id="duel">Versus</button></div><p id="description"></p><button class="primary" id="create">Create room</button>',
  )
  function select(m) {
    mode = m
    for (const id of ['coop', 'duel'])
      $('#' + id).classList.toggle('selected', id === mode)
    $('#description').textContent =
      m === 'duel'
        ? '2–5 players. Last tank standing scores. First to five wins.'
        : '2–5 players. Clear ' +
          maps.length +
          ' missions with three shared lives.'
  }
  $('#coop').onclick = () => select('coop')
  $('#duel').onclick = () => select('duel')
  select(mode)
  $('#create').onclick = () => connect({ type: 'host', mode })
}
$('#host').onclick = host
function join(code = '') {
  modal(
    'Join game',
    '<p>Enter your friend’s room code.</p><input id="code" aria-label="Room code" maxlength="5" placeholder="ABCDE" autocomplete="off" spellcheck="false"><button class="primary" id="join">Join room</button>',
  )
  const input = $('#code')
  input.value = code
  input.focus()
  $('#join').onclick = () => {
    const code = input.value.trim().toUpperCase()
    if (!/^[A-Z2-9]{5}$/.test(code))
      return ($('#notice').textContent = 'Enter a five-character code.')
    connect({ type: 'join', code })
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter') $('#join').click()
  }
}
$('#joinRoom').onclick = () => join()
function lobby(m) {
  room = m
  me = m.me
  const ready = m.count >= 2
  const lineup = seats
    .map(({ name, paint }, i) => {
      const present = i < m.count
      const role = !present
        ? 'Open'
        : i === me
          ? 'You'
          : i === 0
            ? 'Host'
            : 'P' + (i + 1)
      return (
        '<span class="' +
        (present ? 'seated' : 'empty') +
        '" title="' +
        name +
        '" style="--paint:' +
        paint[2] +
        '">' +
        icon('tank') +
        role +
        '</span>'
      )
    })
    .join('')
  modal(
    m.mode === 'duel' ? 'Versus room' : 'Co-op room',
    '<p>Room code</p><div class="code">' +
      m.code +
      '</div>' +
      '<button id="copy">' +
      icon('link') +
      'Copy invite link</button><div class="lineup">' +
      lineup +
      '</div>' +
      (me
        ? '<p>Waiting for host to start…</p>'
        : '<button id="start" class="primary" ' +
          (ready ? '' : 'disabled') +
          '>' +
          (ready
            ? 'Start game (' + m.count + '/' + seats.length + ')'
            : 'Waiting for players…') +
          '</button>'),
  )
  $('#copy').onclick = async () => {
    const link = location.origin + '/?room=' + m.code
    try {
      await navigator.clipboard.writeText(link)
      $('#copy').textContent = 'Link copied!'
    } catch {
      $('#notice').textContent = link
      $('#notice').style.userSelect = 'text'
    }
  }
  if (!me) $('#start').onclick = () => send({ type: 'start' })
}
function send(m) {
  if (socket?.readyState === 1) socket.send(JSON.stringify(m))
}
function connect(request) {
  if (socket) return
  $('#notice').textContent = 'Connecting…'
  const s = (socket = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') +
      location.host +
      '/play',
  ))
  const timeout = setTimeout(() => {
    if (socket === s && !room) s.close()
  }, 10000)
  s.onopen = () => {
    if (socket === s) send(request)
  }
  s.onmessage = (e) => {
    if (socket !== s) return
    clearTimeout(timeout)
    const m = JSON.parse(e.data)
    if (m.type === 'lobby') lobby(m)
    if (m.type === 'start') {
      game = lastFrame = null
      me = m.me
      room.host = 0
      start(create(room.mode, { playerCount: m.count }))
    }
    if (m.type === 'departure') {
      room.host = m.host
      if (game.phase === 'over') update()
    }
    if (m.type === 'frame') {
      if (m.g.round !== game.round) {
        reset()
        lastFrame = null
      } else lastFrame = game
      received = performance.now()
      game = m.g
      bounces = game.events.filter((e) => e.type === 'bounce')
      update()
    }
    if (m.type === 'pause') showPause(m.paused)
    if (m.type === 'error') {
      if (room) disconnected(m.message)
      else {
        socket = null
        s.close()
        $('#notice').textContent = m.message
      }
    }
  }
  s.onclose = () => {
    clearTimeout(timeout)
    if (socket === s)
      disconnected('Connection lost. Create or join a new room to play.')
  }
}
function disconnected(message) {
  home()
  modal(
    'Room closed',
    '<p>' + message + '</p><button id="back">Main menu</button>',
  )
  $('#back').onclick = home
}
function start(g) {
  clearControls()
  reset()
  dialog.close()
  game = g
  soundtrack(true)
  paused = false
  pointer = null
  pending = 0
  $('#home').hidden = true
  $('#game').hidden = $('#pauseGame').hidden = false
  update()
}
$('#solo').onclick = () => start(create())
function pause() {
  if (!game || game.phase === 'over') return
  if (room) send({ type: 'pause' })
  else showPause(!paused)
}
$('#pauseGame').onclick = pause
function showPause(value) {
  paused = value
  soundtrack(!value)
  if (value) stopTreads()
  clearControls()
  if (!value) return dialog.close()
  modal(
    'Paused',
    '<p>' +
      (touch
        ? 'Left stick to drive, right stick to fire.'
        : 'WASD to move • Click to fire<br>Space to drop a mine') +
      '</p><button class="primary" id="resume">Resume</button><button id="exit">Leave game</button>',
    pause,
  )
  $('#resume').onclick = pause
  $('#exit').onclick = home
}
function update() {
  effects(game.events)
  gameSound(game, me)
  game.events = []
  const duel = game.mode === 'duel',
    t = game.tanks[me]
  const stage = game.practice
    ? 'Practice'
    : duel
      ? (game.score.length === 2 ? 'Duel' : 'Versus') + ' • First to 5'
      : 'Mission ' +
        (game.phase === 'Mission clear' ? game.level : game.level + 1) +
        ' / ' +
        maps.length
  const progress = game.practice
    ? 'One on one'
    : duel
      ? game.score
          .map((score, i) =>
            game.departed.includes(i)
              ? ''
              : '<span class="score' +
                (me === i ? ' self' : '') +
                '" aria-label="' +
                seats[i].name +
                ' ' +
                score +
                '" style="--paint:' +
                seats[i].paint[1] +
                '">' +
                icon('tank') +
                score +
                '</span>',
          )
          .join('')
      : 'Lives × ' +
        game.lives +
        '    •    Enemies × ' +
        game.tanks.filter((o) => o.alive && o.k !== 'player').length
  const stats = t.alive
    ? 'Shots ' +
      (5 - game.shots.filter((s) => s.owner === me).length) +
      ' • Mines ' +
      (2 - game.mines.filter((m) => m.owner === me).length)
    : ''
  if ($('#progress').dataset.value !== progress) {
    $('#progress').dataset.value = progress
    $('#progress').innerHTML = progress
  }
  for (const [id, v] of Object.entries({ stage, stats }))
    if ($('#' + id).textContent !== v) $('#' + id).textContent = v
  if (game.phase === 'over') {
    soundtrack(false)
    const host = !room || me === room.host
    const won = game.practice
      ? t.alive
      : duel
        ? game.score[me] === 5
        : game.lives > 0
    modal(
      won ? 'Victory!' : 'Game over',
      '<p>' +
        (duel || game.practice
          ? progress
          : game.level + ' of ' + maps.length + ' missions cleared') +
        '</p>' +
        (!host
          ? '<p>Waiting for a rematch…</p>'
          : '<button class="primary" id="again">Play again</button>') +
        '<button id="exit">Main menu</button>',
      null,
    )
    if (host)
      $('#again').onclick = () =>
        room
          ? send({ type: 'start' })
          : start(create('solo', { practice: game.practice }))
    $('#exit').onclick = home
  }
}
function smooth(now) {
  if (!lastFrame) return game
  const f = Math.max(0, Math.min(1, (now - received) / 33))
  function blend(p, prev, fraction = f) {
    if (!prev) return p
    return {
      ...p,
      x: prev.x + (p.x - prev.x) * fraction,
      y: prev.y + (p.y - prev.y) * fraction,
    }
  }
  const tanks = game.tanks.map((t, i) => {
    const prev = lastFrame.tanks[i]
    const target =
      t.target && prev.target ? blend(t.target, prev.target) : t.target
    const turn = Math.atan2(Math.sin(t.a - prev.a), Math.cos(t.a - prev.a))
    return {
      ...blend(t, prev),
      target,
      a: prev.a + turn * f,
      b: prev.b + (t.b - prev.b) * f,
    }
  })
  return {
    ...game,
    tanks,
    shots: game.shots.map((s) => {
      const prev = lastFrame.shots.find((p) => p.id === s.id)
      const hit = bounces.find((e) => e.id === s.id)
      if (!prev || !hit) return blend(s, prev)
      // Interpolate via the impact so a shot turns at the wall on both clients.
      const before = Math.hypot(hit.x - prev.x, hit.y - prev.y)
      const after = Math.hypot(s.x - hit.x, s.y - hit.y)
      const split = before / (before + after || 1)
      if (f < split)
        return blend({ ...prev, x: hit.x, y: hit.y }, prev, f / split)
      return split === 1 ? s : blend(s, hit, (f - split) / (1 - split))
    }),
  }
}
function frame(now) {
  const dt = Math.min(0.1, (now - previous) / 1000)
  previous = now
  if (game && !paused && game.phase !== 'over') {
    pending += dt
    if (room) {
      if (pending >= STEP || tap || mine) {
        send(control())
        pending = Math.max(0, Math.min(STEP, pending - STEP))
      }
    } else
      while (pending >= STEP && game.phase !== 'over') {
        const round = game.round
        tick(game, [control()])
        pending -= STEP
        if (round !== game.round) reset()
        update()
      }
    const view = smooth(now)
    const t = view.tanks[me]
    const a = aim
      ? Math.atan2(aim.y, aim.x)
      : pointer
        ? Math.atan2(pointer.y - t.y + 4, pointer.x - t.x)
        : t.a
    const tanks = view.tanks.slice()
    tanks[me] = { ...t, a, target: aim ? null : pointer }
    render({ ...view, tanks }, me, dt)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
const params = new URLSearchParams(location.search)
const invite = params.get('room')
if (invite) join(invite)
else if (params.has('practice') || params.has('mission'))
  start(
    create('solo', {
      practice: params.get('practice'),
      mission: Number(params.get('mission')),
    }),
  )
