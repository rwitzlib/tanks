import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, STEP } from '../public/game.js'

function arena() {
  const g = create('duel')
  g.phase = 'play'
  g.blocks = []
  return g
}
function run(g, n, input = {}) {
  for (let i = 0; i < n; i++) tick(g, [input])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 1e-6, value + ' should be ' + expected)
}

test('tracks pivot, brake, and reverse without swinging the turret', () => {
  const g = arena(),
    t = g.tanks[0]
  const up = { y: -1, a: 0.4 }
  run(g, 1, up)
  near(t.y, 270)
  assert.ok(t.b < 0 && t.b > -Math.PI / 2)
  run(g, 20, up)
  near(t.b, -Math.PI / 2)
  near(t.vy, -138)
  near(t.vx, 0)
  run(g, 4)
  near(t.vy, 0)
  run(g, 10, { y: 1 })
  near(t.vy, 138)
  near(t.b, -Math.PI / 2)
  near(t.a, 0.4)
})
test('analog throttle and normalized diagonals stay within track speed', () => {
  const g = arena(),
    t = g.tanks[0]
  run(g, 8, { x: 0.5 })
  near(t.vx, 69)
  run(g, 14, { x: 1, y: 1 })
  near(Math.hypot(t.vx, t.vy), 138)
})
test('aim stays on the cursor when firing from a moving tank', () => {
  const g = arena(),
    t = g.tanks[0]
  const target = { x: 491, y: 102 }
  run(g, 18, { y: -1, target })
  run(g, 1, { y: -1, target, fire: true })
  const s = g.shots[0]
  near((target.x - t.x) * s.vy, (target.y - t.y + 4) * s.vx)
})
test('held fire is spaced by ten ticks and capped at five shells', () => {
  const g = arena(),
    fired = []
  for (let i = 0; i < 72; i++) {
    run(g, 1, { held: true })
    if (g.events.some((e) => e.type === 'fire')) fired.push(i)
    g.events = []
  }
  assert.deepEqual(fired, [0, 10, 20, 30, 40])
  assert.equal(g.shots.length, 5)
  near(g.shots[0].x, 90 + 36 + 72 * 280 * STEP)
})
test('off-axis impact reflects the contacted face, consuming the remaining tick', () => {
  const g = arena()
  g.blocks.push({ x: 300, y: 240, k: 'wood' })
  const s = { x: 294, y: 234.8, vx: 180, vy: 60, left: 1, owner: 0 }
  g.shots.push(s)
  run(g, 1)
  near(s.x, 293)
  near(s.y, 235.8)
  near(s.vx, -180)
  near(s.vy, 60)
  assert.equal(s.left, 0)
  const bounce = g.events.find((e) => e.type === 'bounce')
  near(bounce.x, 295)
  near(bounce.y, 235 + 2 / 15)
  run(g, 100)
  assert.equal(g.shots.length, 0)
  assert.equal(g.events.filter((e) => e.type === 'bounce').length, 1)
})
test('simultaneous corner impact spends one bounce on both axes', () => {
  const g = arena()
  const s = { x: 6, y: 6, vx: -180, vy: -180, left: 1, owner: 0 }
  g.shots.push(s)
  run(g, 1)
  near(s.x, 7)
  near(s.y, 7)
  assert.equal(s.left, 0)
  assert.equal(g.events.length, 1)
})
test('a barrel touching a wall cannot fire through it', () => {
  const g = arena()
  g.blocks = [{ x: 120, y: 240, k: 'crate' }]
  run(g, 1, { fire: true })
  assert.equal(g.shots.length, 0)
  assert.equal(g.tanks[0].alive, false)
  near(g.events.find((e) => e.type === 'bounce').x, 115)
})
test('stationary sentry scans while a rocket tank moves away from an incoming shot', () => {
  const g = create()
  g.phase = 'play'
  g.blocks = []
  const [, sentry] = g.tanks
  const rocket = { ...sentry, id: 2, k: 'rocket', y: 450 }
  g.tanks.push(rocket)
  g.shots.push({
    x: rocket.x - 82,
    y: rocket.y - 2,
    vx: 280,
    vy: 0,
    left: 1,
    owner: 0,
  })
  run(g, 5)
  near(sentry.x, 930)
  near(sentry.y, 150)
  assert.notEqual(sentry.a, Math.PI)
  assert.ok(rocket.plan.y > 0.99)
})
test('ace finds a bank around cover instead of shooting straight into it', () => {
  const g = create()
  g.phase = 'play'
  g.blocks = [{ x: 480, y: 240, k: 'wood' }]
  const [player, ace] = g.tanks
  g.tanks = [player, ace]
  ace.k = 'ace'
  ace.y = player.y = 270
  ace.cd = 0
  run(g, 1)
  assert.ok(ace.plan.fire)
  assert.ok(Math.abs(Math.sin(ace.plan.targetAngle)) > 0.4)
})
