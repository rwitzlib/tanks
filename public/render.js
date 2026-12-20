import { W, H, MINE_RADIUS, types, BARREL_LENGTH } from './game.js'
const canvas = document.querySelector('canvas')
const c = canvas.getContext('2d')
c.scale(2, 2)
const { sin, cos, PI } = Math,
  tau = PI * 2
const colors = {
  blue: ['#8cdcff', '#2387ff', '#1043af', '#102e75'],
  red: ['#ffb496', '#ff5039', '#bd231f', '#732520'],
  sentry: ['#ffd797', '#b67c4c', '#7b462d', '#4a2c24'],
  scout: ['#eef3fd', '#9fa8b4', '#596371', '#343b4a'],
  rocket: ['#b7fffc', '#20c9d2', '#00899b', '#034654'],
  sapper: ['#fff9ac', '#ffd324', '#c28304', '#724506'],
  pink: ['#ffbecf', '#f35386', '#b62257', '#761236'],
  green: ['#83d989', '#238545', '#10522d', '#053019'],
  ace: ['#dfbcff', '#9855d4', '#52219a', '#381964'],
  white: ['#fff', '#fffaf0', '#d3d4d4', '#7c8490'],
  black: ['#838391', '#343440', '#14131b', '#090812'],
}
function box(x, y, w, h, r, fill, ctx = c) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}
function circle(x, y, r, fill) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
function gradient(y, h, ...stops) {
  const g = c.createLinearGradient(0, y, 0, y + h)
  stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), v))
  return g
}
function shadow(blur = 0, x = 0, y = 0, color = '#39180668') {
  c.shadowColor = color
  c.shadowOffsetX = x * 2
  c.shadowOffsetY = y * 2
  c.shadowBlur = blur * 2
}
function star(x, y, r, color) {
  c.beginPath()
  c.fillStyle = color
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5,
      d = i % 2 ? r * 0.47 : r
    c.lineTo(x + d * sin(a), y - d * cos(a))
  }
  c.fill()
}
function layer() {
  const el = document.createElement('canvas')
  el.width = W * 2
  el.height = H * 2
  const ctx = el.getContext('2d')
  ctx.scale(2, 2)
  return ctx
}
const floor = layer(),
  tracks = layer(),
  barriers = layer()
let blockCount = -1
function wood() {
  // Offset plank seams and draw fine, wavy grain once at device resolution.
  for (let row = 0; row < 12; row++) {
    const y = row * 50
    for (let x = -((row * 173) % 410); x < W; x += 410) {
      const light = 72 + Math.random() * 6
      box(x, y, 410, 50, 0, 'hsl(33 78% ' + light + '%)', floor)
      box(x, y, 410, 1, 0, '#fff3cc99', floor)
      box(x, y + 49, 410, 1, 0, '#98542348', floor)
      box(x, y, 1, 50, 0, '#98542333', floor)
      for (let i = 0; i < 165; i++) {
        const a = x + Math.random() * 360,
          b = y + Math.random() * 50
        floor.beginPath()
        floor.moveTo(a, b)
        floor.bezierCurveTo(
          a + 32,
          b + Math.random() * 4 - 2,
          a + 48,
          b - 1,
          a + 50 + Math.random() * 150,
          b,
        )
        floor.strokeStyle = i % 2 ? '#fffce024' : '#9442160f'
        floor.lineWidth = Math.random() * 1.25
        floor.stroke()
      }
    }
  }
  const light = floor.createRadialGradient(410, 180, 85, 450, 250, 680)
  light.addColorStop(0, '#fffbc13b')
  light.addColorStop(0.7, '#e47f1a08')
  light.addColorStop(1, '#6f2d1355')
  floor.fillStyle = light
  floor.fillRect(0, 0, W, H)
  floor.shadowColor = '#4a220a77'
  floor.shadowBlur = 24
  floor.shadowOffsetY = 10
  floor.lineWidth = 14
  floor.strokeStyle = '#6b3619'
  floor.strokeRect(-7, -7, W + 14, H + 14)
}
wood()
function block({ x, y, k, radius }) {
  c.save()
  c.translate(x, y)
  if (k === 'pit') {
    if (radius) {
      c.translate(30, 30)
      c.scale(radius / 26, radius / 26)
      c.translate(-30, -30)
    }
    circle(30, 31, 26, '#ffeba9')
    circle(30, 30, 26, '#a56631')
    circle(30, 30, 24, gradient(6, 48, '#24150e', '#352319', '#765133'))
  } else {
    const crate = k === 'crate'
    shadow(7, 5, 8)
    box(0.2, -6, 59.6, 66, 5, '#85421f')
    shadow()
    box(1, 29, 58, 29, 5, gradient(38, 21, '#824319', '#c17a36'))
    box(0, -11, 60, 60, 5, crate ? '#9d4520' : '#af642e')
    box(1, -11, 58, 58, 5, crate ? '#ffd974' : '#ffefb4')
    box(
      2,
      -9,
      56,
      55,
      4,
      crate
        ? gradient(-9, 55, '#f59c36', '#cc6324')
        : gradient(-9, 55, '#ffe6a3', '#efb968'),
    )
    for (let i = 0; i < 11; i++) {
      const v = sin(i * 18 + x + y)
      box(
        5,
        -5 + i * 4.4,
        31 + 16 * v,
        0.8,
        0,
        i % 2 ? '#fffbc636' : '#ae66221a',
      )
    }
    if (crate) {
      box(7, -4, 46, 46, 3, '#9d4827')
      box(9, -1, 42, 41, 2, '#d6792a')
      c.translate(30, 18)
      for (const dir of [1, -1]) {
        c.save()
        c.rotate((dir * PI) / 4)
        box(-4, -30, 9, 60, 2, '#a65321')
        box(-4, -31, 8, 60, 2, '#ffb548')
        for (const y of [-25, 24]) circle(0, y, 1.7, '#774123')
        c.restore()
      }
    }
  }
  c.restore()
}
const last = new Map(),
  particles = [],
  kicks = new Map()
let shake = 0
function tank(t, hidden) {
  const [hi, mid, low, dark] =
    colors[t.k === 'player' ? (t.id ? 'red' : 'blue') : t.k]
  c.save()
  c.translate(t.x, t.y)
  const prev = last.get(t.id)
  if (!prev || Math.hypot(prev.x - t.x, prev.y - t.y) > 6) {
    last.set(t.id, { x: t.x, y: t.y })
    tracks.save()
    tracks.translate(t.x, t.y)
    tracks.rotate(t.b)
    for (const i of [-1, 1])
      box(-2, i * 16 - 4, 4, 8, 1, hidden ? '#59351766' : '#59351724', tracks)
    tracks.restore()
  }
  if (hidden) {
    c.restore()
    return
  }
  c.save()
  c.rotate(t.b)
  shadow(6, 4, 6)
  box(-22, -20, 44, 40, 8, '#43281e')
  shadow()
  for (const i of [-1, 1]) {
    const y = i * 16
    box(-24, y - 6, 48, 12, 4, '#241e20')
    for (let j = -22; j < 22; j += 6)
      box(
        j,
        y - 5,
        4,
        10,
        1,
        gradient(y - 5, 10, '#71675c', '#423a36', '#272426'),
      )
  }
  box(-22, -14, 44, 28, 5, dark)
  box(-22, -15, 44, 27, 5, gradient(-15, 27, hi, mid, low))
  for (const y of [-17, 10]) box(-19, y, 37, 6, 2, gradient(y, 6, hi, mid, low))
  for (const y of [-6, 2]) box(-22, y, 44, 3, 1, '#fff7de')
  c.restore()
  c.translate(0, -4)
  c.rotate(t.a)
  const recoil =
    Math.max(0, 1 - (performance.now() - (kicks.get(t.id) || -999)) / 140) * 5
  c.translate(-recoil, 0)
  shadow(4, 2, 4)
  box(-15, -14, 31, 29, 10, dark)
  box(8, -5, 28, 11, 2, dark)
  shadow()
  box(10, -5, 26, 10, 2, gradient(-5, 10, mid, hi, mid, low, dark))
  box(30, -7, 8, 14, 2, gradient(-7, 14, mid, hi, mid, low, dark))
  box(36, -5, BARREL_LENGTH - 36, 10, 1, dark)
  box(-16, -15, 31, 29, 9, gradient(-15, 29, hi, mid, low))
  box(-14, -13, 26, 24, 7, gradient(-13, 24, hi, mid, mid))
  circle(-2, 0, 10, low)
  circle(-2, -1, 9.5, gradient(-11, 19, hi, mid, low))
  star(-2, -1, 7.7, '#fffae8')
  c.restore()
}
export function effects(events) {
  for (const e of events) {
    const big = e.type === 'mine' || e.type === 'blast'
    if (big) shake = e.type === 'mine' ? 7 : 4
    if (e.type === 'mine') blasts.push({ x: e.x, y: e.y, age: 0 })
    const contact = e.type === 'contact'
    if (e.type === 'fire' || contact) kicks.set(e.id, performance.now())
    if (contact)
      particles.push({
        x: e.x,
        y: e.y - 4,
        vx: 0,
        vy: 0,
        r: 20,
        color: '#fff5ac',
        life: 1,
        duration: 0.16,
      })
    if (e.type === 'place') continue
    const n = big ? 40 : contact ? 16 : 7
    for (let i = 0; i < n; i++) {
      const a = Math.random() * tau,
        v = (big ? 235 : contact ? 165 : 115) * Math.random()
      particles.push({
        x: e.x,
        y: e.y,
        vx: v * cos(a),
        vy: v * sin(a),
        r: (big ? 16 : contact ? 10 : 6) * Math.random() + 2,
        color: ['#ff7022', '#ffbf25', '#fff6be', '#fff', '#736051'][i % 5],
        life: 1,
        duration: (big ? 0.38 : 0.16) + Math.random() * 0.2,
      })
    }
    if (big) {
      const burn = tracks.createRadialGradient(e.x, e.y, 0, e.x, e.y, 42)
      burn.addColorStop(0, '#582a0ca6')
      burn.addColorStop(1, '#582a0c00')
      tracks.fillStyle = burn
      tracks.fillRect(e.x - 42, e.y - 42, 84, 84)
    }
  }
}
export function reset() {
  tracks.clearRect(0, 0, W, H)
  last.clear()
  kicks.clear()
  particles.length = 0
  exhaust.clear()
  smoke.length = 0
  blasts.length = 0
  shake = 0
  blockCount = -1
}
function label(str, x, y, size, color = '#fff8db') {
  c.textAlign = 'center'
  c.font = size + 'px Lilita'
  c.lineJoin = 'round'
  c.lineWidth = size * 0.14
  c.strokeStyle = '#512817'
  c.strokeText(str, x, y + 2)
  c.strokeText(str, x, y)
  c.fillStyle = color
  c.fillText(str, x, y)
}
function aimGuide(t, local) {
  const x = t.x,
    y = t.y - 4
  const dx = cos(t.a),
    dy = sin(t.a)
  // Mouse aim runs all the way to the cursor, including over cover.
  // With a stick, project a reticle down the barrel and keep it on the board.
  const range = t.target
    ? Math.hypot(t.target.x - x, t.target.y - y)
    : Math.max(
        0,
        Math.min(
          310,
          dx > 0 ? (W - 18 - x) / dx : dx < 0 ? (18 - x) / dx : Infinity,
          dy > 0 ? (H - 18 - y) / dy : dy < 0 ? (18 - y) / dy : Infinity,
        ),
      )
  const end = t.target ?? { x: x + range * dx, y: y + range * dy }
  const color = t.id ? '#f52f44' : '#068cff',
    edge = t.id ? '#a31532' : '#0659ba'
  c.save()
  const strength = local ? 1 : 0.75
  // Anchor the pattern at the reticle. Only the dot at the muzzle fades in/out.
  for (let d = 34; d < range - 40; d += 34) {
    const px = end.x + ((x - end.x) * d) / range,
      py = end.y + ((y - end.y) * d) / range
    c.globalAlpha = strength * Math.min(1, (range - d - 40) / 14)
    circle(px, py, 4.6, '#fff7dd99')
    circle(px, py, 3.85, edge)
    circle(px, py, 3.1, color)
    circle(px - 0.8, py - 1, 1.35, '#ffffff88')
  }
  c.globalAlpha = strength
  c.translate(end.x, end.y)
  c.rotate(t.id ? 0 : PI / 4)
  shadow(3, 1, 1, '#54200688')
  for (let i = 0; i < 4; i++) {
    c.rotate(PI / 2)
    box(-4.7, 6, 9.4, 15, 4.7, '#fff')
    box(-3, 7.5, 6, 12, 3, edge)
    box(-2, 8, 4, 10, 2, color)
  }
  circle(0, 0, 5, 'white')
  circle(0, 0, 3.4, color)
  c.restore()
}
const smoke = [],
  exhaust = new Map(),
  blasts = []
function drawTrails(g, dt) {
  const live = new Set()
  for (const s of g.shots) {
    live.add(s.id)
    const rocket = types[g.tanks[s.owner].k].missile
    const prev = exhaust.get(s.id)
    const x = s.x,
      y = s.y - 4
    if (!prev) {
      exhaust.set(s.id, { x, y })
      continue
    }
    const dx = x - prev.x,
      dy = y - prev.y,
      len = Math.hypot(dx, dy)
    // Sample by distance so the plume follows the round around a ricochet.
    const spacing = rocket ? 6 : 5
    for (let d = spacing; d <= len; d += spacing) {
      const px = prev.x + (dx * d) / len,
        py = prev.y + (dy * d) / len
      smoke.push({
        x: px,
        y: py,
        age: 0,
        drift: Math.random() * 14 - 7,
        rocket,
      })
      exhaust.set(s.id, { x: px, y: py })
    }
  }
  for (const id of exhaust.keys()) if (!live.has(id)) exhaust.delete(id)
  c.save()
  for (let i = smoke.length - 1; i >= 0; i--) {
    const p = smoke[i]
    p.age += dt
    const f = p.age / (p.rocket ? 0.38 : 0.32)
    if (f >= 1) {
      smoke.splice(i, 1)
      continue
    }
    const r = (p.rocket ? 5.6 : 4) + f * 5
    const x = p.x + p.drift * p.age,
      y = p.y - 6 * f + p.drift * p.age
    c.globalAlpha = (1 - f) ** 1.6 * (p.rocket ? 0.75 : 0.57)
    circle(x, y + 1, r, '#9d938b')
    circle(x, y - 1, r * 0.94, '#fffcf1')
  }
  c.restore()
}
function drawBlasts(dt) {
  for (let i = blasts.length - 1; i >= 0; i--) {
    const b = blasts[i]
    b.age += dt
    const f = b.age / 0.65
    if (f >= 1) {
      blasts.splice(i, 1)
      continue
    }
    c.save()
    c.translate(b.x, b.y)
    const r = MINE_RADIUS
    const wave = r * (1 - (1 - Math.min(1, b.age / 0.16)) ** 3)
    const fire = c.createRadialGradient(0, 0, 0, 0, 0, wave)
    fire.addColorStop(0, '#ffffff')
    fire.addColorStop(0.45, '#fffad8')
    fire.addColorStop(0.78, '#ffcf2e')
    fire.addColorStop(1, '#ff701500')
    c.globalAlpha = (1 - f) ** 2
    circle(0, 0, wave, fire)
    for (let j = 0; j < 14; j++) {
      const a = (tau * j) / 14
      circle(
        cos(a) * wave * 0.61,
        sin(a) * wave * 0.61,
        wave * (0.16 + 0.09 * sin(j * 4 + f * 9)),
        j % 2 ? '#fff8b1' : '#fff',
      )
    }
    c.globalAlpha = 1 - f * f
    shadow(9, 0, 0, '#ff6715')
    for (const [radius, width, color] of [
      [r, 5, '#ff961e'],
      [r, 2, '#fff4a3'],
      [wave, 6 * (1 - f), '#fffde4'],
    ]) {
      c.strokeStyle = color
      c.lineWidth = width
      c.beginPath()
      c.arc(0, 0, radius, 0, tau)
      c.stroke()
    }
    c.restore()
  }
}
function bullet(s, rocket) {
  c.save()
  c.translate(s.x, s.y - 4)
  c.rotate(Math.atan2(s.vy, s.vx))
  if (rocket) c.scale(1.2, 1.08)
  const tail = rocket ? 35 : 19
  const plume = c.createLinearGradient(-tail, 0, -6, 0)
  plume.addColorStop(0, '#ff930000')
  plume.addColorStop(1, rocket ? '#ff5a14' : '#fff5cddb')
  c.fillStyle = plume
  c.beginPath()
  c.moveTo(-tail, 0)
  c.lineTo(-6, -4)
  c.lineTo(-6, 4)
  c.fill()
  // Tapered steel jacket, bright nose and brass driving band.
  shadow(3, 1, 2, '#44200f88')
  c.beginPath()
  c.moveTo(-8, -5)
  c.lineTo(2, -5)
  c.quadraticCurveTo(8, -4.8, 12, 0)
  c.quadraticCurveTo(8, 4.8, 2, 5)
  c.lineTo(-8, 5)
  c.closePath()
  c.fillStyle = gradient(-5, 10, '#404452', '#a0a9b1', '#484758', '#211c28')
  c.fill()
  c.lineWidth = 1.35
  c.strokeStyle = '#342128'
  c.stroke()
  shadow()
  c.clip()
  box(
    3,
    -5,
    10,
    10,
    0,
    gradient(
      -5,
      10,
      '#fffee2',
      rocket ? '#ff6044' : '#ffce52',
      rocket ? '#9a1814' : '#ba5b0b',
    ),
  )
  box(-7, -5, 3.5, 10, 0, gradient(-5, 10, '#fff4af', '#ffb41c', '#99440e'))
  box(-3, -3.3, 9, 1.5, 0.75, '#ffffffc9')
  c.restore()
}
const hints = {
  1: 'Your shots bounce once',
  2: 'Lead the gray patrols',
  4: 'Shoot across the pits',
  5: 'Teal missiles fly straight',
  8: 'Watch for yellow tanks dropping mines',
  10: 'Pink tanks chase you in bursts',
  12: 'Green missiles bounce twice',
  15: 'Purple tanks can bank shots and lay mines',
  20: 'Follow the tracks of invisible tanks',
}
export function render(g, me, dt) {
  // Within a round only mine explosions can change the board.
  if (g.blocks.length !== blockCount) {
    c.clearRect(0, 0, W, H)
    for (const b of g.blocks) block(b)
    barriers.clearRect(0, 0, W, H)
    barriers.drawImage(canvas, 0, 0, W, H)
    blockCount = g.blocks.length
  }
  c.save()
  c.drawImage(floor.canvas, 0, 0, W, H)
  c.translate(shake * (Math.random() - 0.5), shake * (Math.random() - 0.5))
  shake *= 0.84
  c.drawImage(tracks.canvas, 0, 0, W, H)
  c.drawImage(barriers.canvas, 0, 0, W, H)
  for (const m of g.mines) {
    circle(m.x, m.y, 15, '#60371e')
    circle(m.x, m.y - 2, 14, '#ffb721')
    circle(m.x, m.y - 3, 10, '#433732')
    circle(
      m.x,
      m.y - 4,
      6,
      m.time < 1.4 && Math.sin(m.time * 27) > 0 ? 'white' : '#ff3825',
    )
  }
  drawTrails(g, dt)
  for (const t of g.tanks)
    if (t.alive && t.k === 'player' && (t.id === me || g.mode === 'coop'))
      aimGuide(t, t.id === me)
  for (const t of g.tanks)
    if (t.alive) {
      tank(t, t.k === 'white' && g.phase !== 'ready')
      if (t.k === 'player' && (g.phase === 'ready' || t.id === me)) {
        const col = t.id ? '#ff6353' : '#399dff'
        if (g.phase === 'ready')
          label(t.id === me ? 'YOU' : 'P' + (t.id + 1), t.x, t.y - 44, 19)
        c.fillStyle = col
        c.strokeStyle = '#fff'
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(t.x - 7, t.y - 38)
        c.lineTo(t.x + 7, t.y - 38)
        c.lineTo(t.x, t.y - 30)
        c.closePath()
        c.fill()
        c.stroke()
      }
    }
  for (const s of g.shots) bullet(s, types[g.tanks[s.owner].k].missile)
  drawBlasts(dt)
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.life -= dt / p.duration
    if (p.life <= 0) {
      particles.splice(i, 1)
      continue
    }
    p.x += p.vx * dt
    p.y += p.vy * dt
    c.globalAlpha = p.life
    circle(p.x, p.y, p.r * Math.sqrt(p.life), p.color)
  }
  c.restore()
  const t = g.tanks[me]
  if (g.phase === 'ready') {
    label(g.name, W / 2, H / 2, 54)
    const hint = !g.practice && g.mode !== 'duel' && hints[g.level + 1]
    label(hint || 'Get ready', W / 2, H / 2 + 44, 29, '#ffda48')
  } else if (g.phase === 'play' && !t.alive)
    label('Spectating', W / 2, H - 22, 24)
  else if (g.phase !== 'play' && g.phase !== 'over') {
    label(g.phase, W / 2, H / 2, 60, '#ffda48')
    if (g.bonus) label('+1 life', W / 2, H / 2 + 48, 34)
  }
}
