import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, blocked, W, H, maps } from '../public/game.js'

test('20 unique missions introduce each enemy specialty in stages', () => {
  assert.equal(maps.length, 20)
  assert.equal(new Set(maps.map((m) => m[0])).size, 20)
  assert.equal(new Set(maps.map((m) => JSON.stringify(m[1]))).size, 20)
  const first = {}
  for (let mission = 1; mission <= maps.length; mission++) {
    const g = create('solo', { mission })
    for (const enemy of g.tanks.slice(1)) first[enemy.k] ??= mission
  }
  assert.deepEqual(first, {
    sentry: 1,
    scout: 2,
    rocket: 5,
    sapper: 8,
    pink: 10,
    green: 12,
    ace: 15,
    white: 20,
  })
})

test('all multiplayer spawns are clear and reachable after breaking crates', () => {
  // Flood fill using the same tank clearance as the simulation. The fine
  // grid also checks passages between the round pits on mission four.
  const step = 10,
    cols = W / step,
    rows = H / step
  const cell = (t) => Math.round(t.x / step) + Math.round(t.y / step) * cols
  for (let mission = 1; mission <= maps.length; mission++) {
    for (const mode of ['coop', 'duel'])
      for (let playerCount = 2; playerCount <= 5; playerCount++) {
        const g = create(mode, { mission, playerCount })
        assert.equal(
          g.tanks.filter((t) => t.k === 'player').length,
          playerCount,
        )
        for (const t of g.tanks) {
          assert.ok(!blocked(g, t.x, t.y), g.name + ' obstructed spawn ' + t.id)
          for (const o of g.tanks)
            if (o !== t)
              assert.ok(Math.hypot(t.x - o.x, t.y - o.y) >= 42, g.name)
        }
        g.blocks = g.blocks.filter((b) => b.k !== 'crate')
        const seen = new Set([cell(g.tanks[0])])
        for (const i of seen) {
          for (const j of [i - 1, i + 1, i - cols, i + cols]) {
            if (j < 0 || j >= cols * rows || seen.has(j)) continue
            if (!blocked(g, (j % cols) * step, Math.floor(j / cols) * step))
              seen.add(j)
          }
        }
        for (const t of g.tanks)
          assert.ok(
            seen.has(cell(t)),
            [g.name, mode, playerCount, 'unreachable', t.id, t.x, t.y].join(
              ' ',
            ),
          )
      }
  }
})

test('solo advances, awards bonus lives on 5, 10 and 15 and stops after 20', () => {
  const g = create()
  for (let mission = 1; mission <= 20; mission++) {
    assert.equal(g.phase, 'ready')
    assert.equal(g.level + 1, mission)
    while (g.phase === 'ready') tick(g, [])
    for (const enemy of g.tanks.slice(1)) enemy.alive = false
    tick(g, [])
    assert.equal(g.phase, 'Mission clear')
    assert.equal(g.lives, 3 + Math.min(3, Math.floor(mission / 5)))
    while (g.phase === 'Mission clear') tick(g, [])
  }
  assert.equal(g.phase, 'over')
})
test('the opening sentry can be destroyed with a clean direct shot', () => {
  const g = create()
  g.phase = 'play'
  const [, sentry] = g.tanks
  tick(g, [{ fire: true, target: { x: sentry.x, y: sentry.y - 4 } }])
  for (let i = 0; i < 190 && g.phase === 'play'; i++) tick(g, [])
  assert.equal(g.phase, 'Mission clear')
})
