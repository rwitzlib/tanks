export const W = 1080,
  H = 600,
  CELL = 60,
  STEP = 1 / 60
const R = 21
const { sin, cos, hypot, atan2, abs, min, max } = Math
const dist = (a, b) => hypot(a.x - b.x, a.y - b.y)
const clamp = (x, l, h) => max(l, min(h, x))
const delta = (a, b) => atan2(sin(b - a), cos(b - a))
const point = (x, y) => ({ x: (x + 0.5) * CELL, y: (y + 0.5) * CELL })

// Each barrier is [column, row, width, height, material]. Crates break, pits pass shots.
export const maps = [
  [
    'First volley',
    [
      [4, 2, 1, 3],
      [8, 4, 2, 2, 'crate'],
      [13, 5, 1, 3],
    ],
    [
      [15, 2, 'sentry'],
      [15, 7, 'scout'],
    ],
  ],
  [
    'Crossfire',
    [
      [3, 4, 3, 1],
      [8, 1, 2, 2],
      [8, 3, 2, 4, 'pit'],
      [8, 7, 2, 2],
      [12, 5, 3, 1],
    ],
    [
      [11, 1, 'scout'],
      [16, 5, 'sentry'],
      [12, 8, 'scout'],
    ],
  ],
  [
    'Split timber',
    [
      [4, 0, 1, 4],
      [4, 4, 1, 2, 'crate'],
      [7, 7, 4, 1],
      [7, 2, 4, 1],
      [13, 6, 1, 4],
      [13, 4, 1, 2, 'crate'],
    ],
    [
      [8, 4, 'scout'],
      [16, 2, 'rocket'],
      [15, 8, 'scout'],
    ],
  ],
  [
    'Pit crossings',
    [
      [7, 0, 1, 11, 'pit'],
      [7, 13, 1, 3, 'pit'],
      [14, 0, 1, 4, 'pit'],
      [14, 7, 1, 9, 'pit'],
      [0, 5, 6, 1, 'pit'],
      [9, 5, 13, 1, 'pit'],
      [0, 11, 13, 1, 'pit'],
      [16, 11, 6, 1, 'pit'],
    ],
    [
      [9, 0.9, 'sentry'],
      [12.6, 1.85, 'scout'],
      [10.5, 5.1, 'scout'],
      [14.8, 4.7, 'sentry'],
    ],
    [
      [5, 7.55],
      [3, 7.55],
    ],
    { pitColumns: 22, pitRows: 16 },
  ],
  [
    'Switchback',
    [
      [4, 2, 1, 6],
      [8, 0, 1, 3],
      [8, 3, 1, 1, 'crate'],
      [9, 6, 1, 1, 'crate'],
      [9, 7, 1, 3],
      [13, 2, 1, 6],
    ],
    [
      [6, 5, 'sapper'],
      [11, 1, 'rocket'],
      [11, 8, 'rocket'],
      [16, 3, 'scout'],
    ],
  ],
  [
    'The bridge',
    [
      [3, 3, 4, 1, 'pit'],
      [3, 6, 4, 1, 'pit'],
      [11, 3, 4, 1, 'pit'],
      [11, 6, 4, 1, 'pit'],
      [8, 1, 2, 2, 'crate'],
      [8, 7, 2, 2, 'crate'],
      [8, 4, 2, 2],
    ],
    [
      [15, 1, 'rocket'],
      [15, 8, 'rocket'],
      [12, 5, 'ace'],
    ],
  ],
  [
    'Toy fort',
    [
      [4, 1, 2, 2],
      [4, 7, 2, 2],
      [6, 2, 6, 1, 'crate'],
      [6, 7, 6, 1, 'crate'],
      [12, 1, 2, 2],
      [12, 7, 2, 2],
      [12, 4, 1, 2],
      [5, 4, 1, 2],
    ],
    [
      [8, 5, 'sapper'],
      [10, 4, 'scout'],
      [16, 5, 'ace'],
      [9, 0, 'rocket'],
      [9, 9, 'sentry'],
    ],
  ],
  [
    'Demolition yard',
    [
      [2, 2, 1, 1, 'crate'],
      [2, 3, 1, 1],
      [3, 3, 1, 3],
      [2, 6, 2, 1, 'crate'],
      [2, 7, 1, 1],
      [6, 1, 5, 1, 'crate'],
      [6, 7, 5, 1],
      [14, 2, 1, 1, 'crate'],
      [14, 3, 1, 1],
      [13, 4, 1, 1],
      [13, 5, 1, 1, 'crate'],
      [13, 6, 1, 1],
      [14, 6, 1, 2, 'crate'],
    ],
    [
      [16, 0, 'sapper'],
      [16, 2, 'rocket'],
      [10, 4, 'sapper'],
      [5, 6, 'sapper'],
    ],
    [
      [0, 7],
      [0, 4],
    ],
  ],
  [
    'Deep end',
    [
      [3, 2, 1, 6, 'pit'],
      [6, 0, 1, 4],
      [6, 6, 1, 4],
      [8, 4, 2, 2, 'crate'],
      [11, 2, 1, 6],
      [14, 2, 1, 6, 'pit'],
    ],
    [
      [5, 5, 'sapper'],
      [8, 1, 'rocket'],
      [9, 8, 'rocket'],
      [12, 5, 'scout'],
      [16, 3, 'ace'],
    ],
  ],
  [
    'Last stand',
    [
      [4, 1, 2, 2],
      [4, 7, 2, 2],
      [8, 2, 2, 1, 'pit'],
      [8, 7, 2, 1, 'pit'],
      [12, 1, 2, 2],
      [12, 7, 2, 2],
      [5, 4, 2, 2, 'crate'],
      [11, 4, 2, 2, 'crate'],
      [8, 4, 2, 2],
    ],
    [
      [7, 1, 'ace'],
      [7, 8, 'sapper'],
      [10, 5, 'ace'],
      [16, 1, 'rocket'],
      [16, 8, 'rocket'],
      [15, 5, 'scout'],
    ],
  ],
]
// World units per second, with weapon intervals in simulation ticks.
export const MINE_RADIUS = 114
export const types = {
  player: {
    drive: 138,
    shell: 280,
    bounces: 1,
    interval: 10,
    limit: 5,
    mines: 2,
  },
  sentry: {
    drive: 0,
    shell: 280,
    bounces: 1,
    interval: 128,
    limit: 1,
    mines: 0,
  },
  scout: {
    drive: 72,
    shell: 280,
    bounces: 1,
    interval: 98,
    limit: 1,
    mines: 0,
  },
  rocket: {
    drive: 72,
    shell: 490,
    bounces: 0,
    interval: 112,
    limit: 1,
    mines: 0,
    missile: true,
  },
  sapper: {
    drive: 168,
    shell: 280,
    bounces: 1,
    interval: 100,
    limit: 1,
    mines: 4,
  },
  pink: {
    drive: 138,
    shell: 280,
    bounces: 1,
    interval: 37,
    limit: 3,
    mines: 0,
  },
  green: {
    drive: 0,
    shell: 490,
    bounces: 2,
    interval: 49,
    limit: 2,
    mines: 0,
    missile: true,
  },
  ace: { drive: 168, shell: 280, bounces: 1, interval: 27, limit: 5, mines: 2 },
  white: {
    drive: 138,
    shell: 280,
    bounces: 1,
    interval: 36,
    limit: 5,
    mines: 2,
  },
  black: {
    drive: 199,
    shell: 490,
    bounces: 0,
    interval: 34,
    limit: 2,
    mines: 2,
    missile: true,
  },
}
export function create(mode = 'solo', { mission = 1, practice } = {}) {
  const g = {
    mode,
    level:
      !practice &&
      Number.isInteger(mission) &&
      mission >= 1 &&
      mission <= maps.length
        ? mission - 1
        : 0,
    practice:
      mode === 'solo' && practice !== 'player' && Object.hasOwn(types, practice)
        ? practice
        : null,
    lives: 3,
    score: [0, 0],
    events: [],
    serial: 0,
    round: 0,
  }
  setup(g)
  return g
}
function setup(g) {
  const duel = g.mode === 'duel'
  const [name, walls, bots, starts, grid] = maps[g.level % maps.length]
  Object.assign(g, {
    name,
    blocks: [],
    tanks: [],
    shots: [],
    mines: [],
    phase: 'ready',
    timer: 1.65,
    round: g.round + 1,
  })
  for (const [x, y, w, h, k = 'wood'] of walls)
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++) {
        if (k === 'pit' && grid) {
          // Closely spaced round pits use a finer grid than wooden blocks.
          g.blocks.push({
            x: ((x + i + 0.5) * W) / grid.pitColumns - CELL / 2,
            y: ((y + j + 0.5) * H) / grid.pitRows - CELL / 2,
            k,
            radius: 15,
          })
        } else g.blocks.push({ x: (x + i) * CELL, y: (y + j) * CELL, k })
      }
  function spawn(x, y, k = 'player') {
    const id = g.tanks.length,
      a = x > 8 ? Math.PI : 0
    g.tanks.push({
      ...point(x, y),
      id,
      k,
      a,
      b: a,
      alive: true,
      cd: k === 'player' ? 0 : 55 + Math.floor(Math.random() * 55),
      speed: 0,
      vx: 0,
      vy: 0,
      mineCd: 0,
      think: 0,
    })
  }
  if (duel) {
    spawn(1, 4)
    spawn(16, 5)
  } else {
    spawn(...(starts?.[0] ?? [1, 6]))
    if (g.mode === 'coop') spawn(...(starts?.[1] ?? [1, 3]))
  }
  if (g.practice) {
    g.name = 'Target practice'
    g.blocks = g.blocks.filter((b) => b.x !== 13 * CELL)
    spawn(15, 6, g.practice)
  } else if (!duel) for (const bot of bots) spawn(...bot)
}
function blocked(g, x, y, r) {
  return (
    x < r ||
    y < r ||
    x > W - r ||
    y > H - r ||
    g.blocks.some((b) =>
      b.radius
        ? hypot(x - b.x - CELL / 2, y - b.y - CELL / 2) < r + b.radius
        : x > b.x - r &&
          x < b.x + CELL + r &&
          y > b.y - r &&
          y < b.y + CELL + r,
    )
  )
}
const shellRadius = 5
const eps = 1e-8

// Sweep a shell center along a segment, clipping against expanded barrier faces.
// A simultaneous hit on perpendicular faces is one corner bounce.
function impact(g, p, dx, dy) {
  let f = Infinity,
    flipX = false,
    flipY = false
  function hit(time, x, y) {
    if (time < -eps || time > 1 + eps || time > f + eps) return
    if (time < f - eps) flipX = flipY = false
    f = clamp(time, 0, 1)
    flipX ||= x
    flipY ||= y
  }
  const r = shellRadius
  if (abs(dx) > eps) hit(((dx > 0 ? W - r : r) - p.x) / dx, true, false)
  if (abs(dy) > eps) hit(((dy > 0 ? H - r : r) - p.y) / dy, false, true)
  for (const b of g.blocks) {
    if (b.k === 'pit') continue
    const l = b.x - r,
      h = b.x + CELL + r,
      u = b.y - r,
      d = b.y + CELL + r
    if (
      max(p.x, p.x + dx) < l ||
      min(p.x, p.x + dx) > h ||
      max(p.y, p.y + dy) < u ||
      min(p.y, p.y + dy) > d
    )
      continue
    let x0 = -Infinity,
      x1 = Infinity,
      y0 = -Infinity,
      y1 = Infinity
    if (abs(dx) > eps) {
      x0 = ((dx > 0 ? l : h) - p.x) / dx
      x1 = ((dx > 0 ? h : l) - p.x) / dx
    } else if (p.x <= l || p.x >= h) continue
    if (abs(dy) > eps) {
      y0 = ((dy > 0 ? u : d) - p.y) / dy
      y1 = ((dy > 0 ? d : u) - p.y) / dy
    } else if (p.y <= u || p.y >= d) continue
    const enter = max(x0, y0)
    if (enter < min(x1, y1) - eps) hit(enter, x0 >= y0 - eps, y0 >= x0 - eps)
  }
  return f === Infinity ? null : { f, flipX, flipY }
}
function event(g, type, p) {
  g.events.push({ type, x: p.x, y: p.y, id: p.id })
}
function kill(g, t) {
  if (!t.alive) return
  t.alive = false
  event(g, 'blast', t)
}
function shoot(g, t) {
  const weapon = types[t.k]
  if (
    t.cd > 0 ||
    g.shots.filter((s) => s.owner === t.id).length >= weapon.limit
  )
    return
  t.cd = weapon.interval
  const x = cos(t.a),
    y = sin(t.a)
  const muzzle = 36 * (impact(g, t, x * 36, y * 36)?.f ?? 1)
  const s = {
    x: t.x + x * muzzle,
    y: t.y + y * muzzle,
    vx: x * weapon.shell,
    vy: y * weapon.shell,
    left: weapon.bounces,
    owner: t.id,
    id: ++g.serial,
    armed: false,
  }
  g.shots.push(s)
  event(g, 'fire', { ...s, id: t.id })
}
function moveTank(g, t, x, y) {
  const top = types[t.k].drive
  const throttle = min(1, hypot(x, y))
  let wanted = 0
  if (throttle && top) {
    // Reverse the tracks for the shorter turn. The turret is independent.
    let turn = delta(t.b, atan2(y, x))
    const reverse = abs(turn) > Math.PI / 2
    if (reverse) turn = delta(t.b, atan2(-y, -x))
    const rate = (t.k === 'player' ? 7.6 : 5.4) * STEP
    t.b += clamp(turn, -rate, rate)
    wanted = (reverse ? -1 : 1) * top * throttle * cos(turn) ** 2
  }
  const accel =
    top * (abs(wanted) < abs(t.speed) || wanted * t.speed < 0 ? 20 : 14) * STEP
  t.speed += clamp(wanted - t.speed, -accel, accel)
  const oldX = t.x,
    oldY = t.y
  const free = (x, y) =>
    !blocked(g, x, y, R) &&
    !g.tanks.some((o) => o !== t && o.alive && dist(o, { x, y }) < 2 * R)
  const nx = t.x + cos(t.b) * t.speed * STEP,
    ny = t.y + sin(t.b) * t.speed * STEP
  if (free(nx, t.y)) t.x = nx
  if (free(t.x, ny)) t.y = ny
  t.vx = (t.x - oldX) / STEP
  t.vy = (t.y - oldY) / STEP
}
function drive(g, t, input) {
  const { x = 0, y = 0, a = t.a, fire, mine, target } = input
  t.cd = max(0, t.cd - 1)
  t.mineCd = max(0, t.mineCd - STEP)
  moveTank(g, t, x, y)
  t.target = target
  t.a = target ? atan2(target.y - t.y + 4, target.x - t.x) : a
  if (fire || input.held) shoot(g, t)
  if (
    mine &&
    t.mineCd <= 0 &&
    g.mines.filter((m) => m.owner === t.id).length < types[t.k].mines
  ) {
    t.mineCd = t.k === 'player' ? 0.55 : t.k === 'sapper' ? 1.6 : 3.6
    g.mines.push({ id: ++g.serial, x: t.x, y: t.y, owner: t.id, time: 7 })
    event(g, 'place', t)
  }
}

// Breadth-first route through open cells, recomputed only on bot decisions.
function waypoint(g, t, p) {
  const index = (o) => Math.floor(o.x / CELL) + 18 * Math.floor(o.y / CELL)
  const start = index(t),
    end = index(p)
  const seen = new Set(g.blocks.map(index)).add(start)
  const queue = [[start, null]]
  for (const [i, first] of queue) {
    if (i === end) return first || p
    for (const n of [i + 1, i - 1, i + 18, i - 18]) {
      if (n < 0 || n >= 180 || seen.has(n) || abs((i % 18) - (n % 18)) > 1)
        continue
      seen.add(n)
      queue.push([n, first || point(n % 18, Math.floor(n / 18))])
    }
  }
  return p
}
function visible(g, t, p) {
  const hit = impact(g, t, p.x - t.x, p.y - t.y)
  return !hit || hit.f > 1 - eps
}
// Test reflected targets against the same surfaces that live shots use.
// Only keep solutions whose first impact is actually on the intended face.
function bankShot(g, t, p) {
  let best = null,
    range = Infinity
  function tryFace(axis, edge) {
    if ((t[axis] - edge) * (p[axis] - edge) <= 0) return
    const mirror = { x: p.x, y: p.y, [axis]: 2 * edge - p[axis] }
    const length = dist(t, mirror)
    if (length >= range) return
    const dx = mirror.x - t.x,
      dy = mirror.y - t.y
    const hit = impact(g, t, dx, dy)
    if (!hit || hit.f * length < 52 || hit.flipX === hit.flipY) return
    const bounce = { x: t.x + hit.f * dx, y: t.y + hit.f * dy }
    if (abs(bounce[axis] - edge) > eps || !visible(g, bounce, p)) return
    best = mirror
    range = length
  }
  const r = shellRadius
  tryFace('x', r)
  tryFace('x', W - r)
  tryFace('y', r)
  tryFace('y', H - r)
  for (const b of g.blocks)
    if (b.k !== 'pit') {
      if (t.x < b.x) tryFace('x', b.x - r)
      if (t.x > b.x + CELL) tryFace('x', b.x + CELL + r)
      if (t.y < b.y) tryFace('y', b.y - r)
      if (t.y > b.y + CELL) tryFace('y', b.y + CELL + r)
    }
  return best
}
// Unfold two reflections, then trace the candidate through real walls.
// Only the stationary green launchers get this second search.
function doubleBank(g, t, p) {
  const r = shellRadius
  const planes = { x: new Set([r, W - r]), y: new Set([r, H - r]) }
  for (const b of g.blocks)
    if (b.k !== 'pit') {
      for (const axis of ['x', 'y']) {
        planes[axis].add(b[axis] - r)
        planes[axis].add(b[axis] + CELL + r)
      }
    }
  let best = null,
    shortest = Infinity
  for (const first of ['x', 'y'])
    for (const a of planes[first]) {
      if (abs(t[first] - a) < 20) continue
      for (const second of ['x', 'y'])
        for (const b of planes[second]) {
          if (first === second && a === b) continue
          const mirror = { x: p.x, y: p.y }
          mirror[second] = 2 * b - mirror[second]
          mirror[first] = 2 * a - mirror[first]
          const length = dist(t, mirror)
          if (length >= shortest) continue
          let dx = mirror.x - t.x,
            dy = mirror.y - t.y
          if ((a - t[first]) * (mirror[first] - a) <= 0) continue
          const one = impact(g, t, dx, dy)
          if (
            !one ||
            one.flipX !== (first === 'x') ||
            one.flipY !== (first === 'y')
          )
            continue
          const u = { x: t.x + one.f * dx, y: t.y + one.f * dy }
          if (abs(u[first] - a) > eps) continue
          dx *= (1 - one.f) * (one.flipX ? -1 : 1)
          dy *= (1 - one.f) * (one.flipY ? -1 : 1)
          const two = impact(g, u, dx, dy)
          if (
            !two ||
            two.flipX !== (second === 'x') ||
            two.flipY !== (second === 'y')
          )
            continue
          const v = { x: u.x + two.f * dx, y: u.y + two.f * dy }
          if (abs(v[second] - b) > eps || !visible(g, v, p)) continue
          shortest = length
          best = mirror
        }
    }
  return best
}
function heading(t, p) {
  return atan2(p.y - t.y, p.x - t.x)
}
function freePath(g, t, a, d) {
  const x = t.x + d * cos(a),
    y = t.y + d * sin(a)
  return (
    !blocked(g, x, y, R) &&
    !g.tanks.some((o) => o !== t && o.alive && dist(o, { x, y }) < R * 2)
  )
}
function evasiveAngle(g, t) {
  // Consider time to closest approach, ignoring rounds behind cover.
  let soon = t.k === 'ace' ? 0.49 : 0.36,
    dodge = null
  for (const s of g.shots) {
    const dx = t.x - s.x,
      dy = t.y - s.y
    const time = (dx * s.vx + dy * s.vy) / (s.vx ** 2 + s.vy ** 2)
    if (
      time <= 0 ||
      time >= soon ||
      hypot(dx - time * s.vx, dy - time * s.vy) > 34
    )
      continue
    if (impact(g, s, s.vx * time, s.vy * time)) continue
    soon = time
    const away =
      atan2(s.vy, s.vx) + ((s.vx * dy - s.vy * dx >= 0 ? 1 : -1) * Math.PI) / 2
    dodge = freePath(g, t, away, 32) ? away : away + Math.PI
  }
  return dodge
}
function chooseMove(g, t, p, clear) {
  const mine = g.mines.find((m) => dist(m, t) < 146)
  if (mine) return dist(mine, t) < 5 ? (t.escape ?? t.b) : heading(mine, t)
  if (t.k === 'ace' || t.k === 'rocket' || t.k === 'black') {
    const dodge = evasiveAngle(g, t)
    if (dodge !== null) return dodge
  }
  const range = dist(t, p)
  if (
    t.k === 'scout' ||
    t.k === 'rocket' ||
    t.k === 'sapper' ||
    t.k === 'white'
  ) {
    if (t.k === 'rocket' && clear && range < 300) return heading(p, t)
    // Patrol on a steady bearing; scanning and movement are independent.
    if (t.patrol == null || t.roam <= 0 || !freePath(g, t, t.patrol, 26)) {
      t.roam = 1.1 + Math.random() * 1.5
      const a = Math.random() * Math.PI * 2
      for (let i = 0; i < 8; i++) {
        t.patrol = a + (i * Math.PI) / 4
        if (freePath(g, t, t.patrol, 46)) break
      }
    }
    return t.patrol
  }
  if (!clear || blocked(g, (t.x + p.x) / 2, (t.y + p.y) / 2, R))
    return heading(t, waypoint(g, t, p))
  if (t.k === 'ace' && range < 370) {
    if (!t.side || !freePath(g, t, heading(t, p) + t.side * 1.65, 40))
      t.side = -(t.side || 1)
    return heading(t, p) + t.side * 1.65
  }
  return heading(t, p)
}
function botInput(g, t, players) {
  t.roam = (t.roam ?? 0) - STEP
  if ((t.think -= STEP) <= 0) {
    const ace = t.k === 'ace',
      green = t.k === 'green',
      rocket = types[t.k].missile,
      sentry = t.k === 'sentry'
    t.think = (ace ? 0.09 : rocket ? 0.14 : 0.23) + Math.random() * 0.06
    const clearPlayers = players.filter((p) => visible(g, t, p))
    const clear = clearPlayers.length > 0
    const p = (clear ? clearPlayers : players).reduce((a, b) =>
      dist(a, t) < dist(b, t) ? a : b,
    )
    const move = sentry || green ? 0 : chooseMove(g, t, p, clear)
    const mine =
      types[t.k].mines > 0 &&
      t.mineCd <= 0 &&
      !g.mines.some((m) => dist(t, m) < 150) &&
      (t.k === 'sapper' ||
        dist(t, p) < 240 ||
        g.blocks.some(
          (b) => b.k === 'crate' && hypot(t.x - b.x - 30, t.y - b.y - 30) < 104,
        ))
    if (mine) {
      t.escape = move + Math.PI
      for (let i = 0; i < 8; i++) {
        const a = move + Math.PI + (i * Math.PI) / 4
        if ([32, 64, 96, 128].every((d) => freePath(g, t, a, d))) {
          t.escape = a
          break
        }
      }
    }
    let aim = clear ? p : null
    if (clear && (ace || rocket)) {
      const lead = min(
        ace ? 0.48 : 0.24,
        (dist(t, p) / types[t.k].shell) * 0.65,
      )
      const future = { x: p.x + p.vx * lead, y: p.y + p.vy * lead }
      if (visible(g, t, future)) aim = future
    } else if (!clear && (ace || green) && t.cd < 18) {
      aim = bankShot(g, t, p)
      if (!aim && green) aim = doubleBank(g, t, p)
    }
    const error = ace ? 0.022 : rocket ? 0.045 : t.k === 'scout' ? 0.11 : 0.075
    const target = heading(t, aim || p)
    // The stationary sentry sweeps through its firing arc, exposing a dodge window.
    if (sentry) t.scan = (t.scan ?? 0) + 0.38
    const angle = sentry
      ? (t.x > W / 2 ? Math.PI : 0) + sin(t.scan) * 1.5
      : green
        ? target
        : target + (Math.random() - 0.5) * error
    const steering = mine ? t.escape : move
    t.plan = {
      x: cos(steering),
      y: sin(steering),
      a: angle,
      targetAngle: target,
      fire: !!aim,
      mine,
    }
  }
  const rate =
    (t.k === 'ace'
      ? 4.3
      : t.k === 'sentry'
        ? 1.1
        : t.k === 'scout'
          ? 1.55
          : 2.8) * STEP
  const a = t.a + clamp(delta(t.a, t.plan.a), -rate, rate)
  return {
    ...t.plan,
    a,
    fire:
      t.plan.fire &&
      abs(delta(a, t.plan.targetAngle)) <
        (t.k === 'green' ? 0.005 : t.k === 'ace' ? 0.029 : 0.061),
  }
}
function advance(g, s, dt) {
  while (dt > eps) {
    const dx = s.vx * dt,
      dy = s.vy * dt
    const hit = impact(g, s, dx, dy)
    s.x += dx * (hit?.f ?? 1)
    s.y += dy * (hit?.f ?? 1)
    if (!hit) return
    if (!s.left) {
      s.dead = true
      event(g, 'spark', s)
      return
    }
    s.left--
    s.armed = true
    if (hit.flipX) s.vx *= -1
    if (hit.flipY) s.vy *= -1
    event(g, 'bounce', s)
    dt *= 1 - hit.f
  }
}
function projectiles(g) {
  // Advance all shots together so the iteration order cannot favor one side.
  for (let step = 0; step < 2; step++) {
    for (const s of g.shots) if (!s.dead) advance(g, s, STEP / 2)
    for (const [i, s] of g.shots.entries()) {
      if (s.dead) continue
      for (let j = i + 1; j < g.shots.length; j++) {
        const o = g.shots[j]
        if (!o.dead && dist(o, s) < 12) {
          o.dead = s.dead = true
          event(g, 'spark', s)
          break
        }
      }
      if (s.dead) continue
      for (const m of g.mines)
        if (dist(m, s) < 19) {
          m.time = 0
          s.dead = true
          break
        }
      if (s.dead) continue
      for (const t of g.tanks)
        if (t.alive && (t.id !== s.owner || s.armed) && dist(s, t) < R + 4) {
          kill(g, t)
          s.dead = true
          break
        }
    }
  }
  g.shots = g.shots.filter((s) => !s.dead)
  for (const m of g.mines) {
    m.time -= STEP
    if (m.time < 6 && g.tanks.some((t) => t.alive && dist(t, m) < 72))
      m.time = min(0.45, m.time)
    if (m.time > 0) continue
    event(g, 'mine', m)
    for (const t of g.tanks) if (dist(m, t) < MINE_RADIUS) kill(g, t)
    for (const n of g.mines)
      if (dist(m, n) < MINE_RADIUS) n.time = min(0.09, n.time)
    g.blocks = g.blocks.filter(
      (b) => b.k !== 'crate' || hypot(m.x - b.x - 30, m.y - b.y - 30) > 130,
    )
    g.shots = g.shots.filter((s) => dist(m, s) > 108)
  }
  g.mines = g.mines.filter((m) => m.time > 0)
}
export function tick(g, inputs) {
  if (g.phase === 'over') return
  if (g.phase !== 'play') {
    if ((g.timer -= STEP) > 0) return
    if (g.phase === 'ready') {
      g.phase = 'play'
      return
    }
    if (
      g.practice ||
      g.lives <= 0 ||
      g.score.includes(5) ||
      (g.level >= maps.length && g.mode !== 'duel')
    ) {
      g.phase = 'over'
      return
    }
    setup(g)
    return
  }
  const players = g.tanks.filter((t) => t.k === 'player' && t.alive)
  if (players.length)
    for (const t of g.tanks)
      if (t.alive)
        drive(
          g,
          t,
          t.k === 'player' ? inputs[t.id] || {} : botInput(g, t, players),
        )
  projectiles(g)
  const alive = players.filter((t) => t.alive)
  if (g.mode === 'duel') {
    if (alive.length === 2) return
    if (alive.length) g.score[alive[0].id]++
    g.phase = alive.length
      ? alive[0].id
        ? 'Red scores'
        : 'Blue scores'
      : 'Draw'
    g.level++
  } else if (!alive.length) {
    g.lives--
    g.phase = 'Team down'
  } else if (!g.tanks.some((t) => t.k !== 'player' && t.alive)) {
    g.phase = 'Mission clear'
    g.level++
    if (g.level % 5 === 0 && g.level < maps.length) g.lives++
  } else return
  g.timer = 2
}
