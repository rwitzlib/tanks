import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, types, MINE_RADIUS, maps, CELL } from '../public/game.js'

test('enemy weapons have distinct limits, bounces and mine capacities', () => {
  const spec = {
    sentry: [false, 1, 1, 0],
    scout: [false, 1, 1, 0],
    rocket: [true, 1, 0, 0],
    sapper: [false, 1, 1, 4],
    pink: [false, 3, 1, 0],
    green: [true, 2, 2, 0],
    ace: [false, 5, 1, 2],
    white: [false, 5, 1, 2],
    black: [true, 2, 0, 2],
  }
  for (const [kind, expected] of Object.entries(spec)) {
    const t = types[kind]
    assert.deepEqual([!!t.missile, t.limit, t.bounces, t.mines], expected, kind)
    assert.equal(t.shell > types.player.shell, !!t.missile)
  }
})
test('green launcher holds its position and can keep two fast rockets in flight', () => {
  const g = create('solo', { practice: 'green' })
  g.phase = 'play'
  const enemy = g.tanks[1]
  enemy.cd = 0
  const x = enemy.x,
    y = enemy.y
  for (let i = 0; i < 55; i++) tick(g, [])
  assert.deepEqual([enemy.x, enemy.y], [x, y])
  assert.equal(g.shots.length, 2)
  for (const shot of g.shots) {
    assert.equal(shot.left, 2)
    assert.equal(shot.owner, enemy.id)
    assert.ok(Math.hypot(shot.vx, shot.vy) > types.player.shell)
  }
})
test('green missiles bounce twice and expire at the next wall', () => {
  const g = create('duel')
  g.blocks = []
  g.phase = 'play'
  g.shots.push({
    id: 1,
    x: 350,
    y: 300,
    vx: 0,
    vy: types.green.shell,
    left: types.green.bounces,
    owner: 1,
  })
  for (let i = 0; i < 200; i++) tick(g, [])
  assert.deepEqual(
    g.events.map((e) => e.type),
    ['bounce', 'bounce', 'spark'],
  )
  assert.equal(g.shots.length, 0)
})
test('mine boundary matches the radius used by the blast ring', () => {
  const g = create('duel')
  g.phase = 'play'
  g.blocks = []
  const [p, q] = g.tanks
  p.x = 540 - MINE_RADIUS + 1
  q.x = 540 + MINE_RADIUS + 1
  p.y = q.y = 300
  g.mines.push({ id: 1, time: 0, x: 540, y: 300 })
  tick(g, [])
  assert.equal(p.alive, false)
  assert.equal(q.alive, true)
})
test('solo, co-op and duel starts are clear in every arena', () => {
  for (let mission = 1; mission <= maps.length; mission++)
    for (const mode of ['solo', 'coop', 'duel']) {
      const g = create(mode, { mission })
      const occupied = new Set()
      for (const { x, y } of g.tanks) {
        assert.ok(
          !g.blocks.some(
            (b) =>
              Math.abs(b.x + CELL / 2 - x) < CELL / 2 &&
              Math.abs(b.y + CELL / 2 - y) < CELL / 2,
          ),
          mode + ' mission ' + mission,
        )
        assert.ok(!occupied.has(x + ',' + y))
        occupied.add(x + ',' + y)
      }
    }
})
