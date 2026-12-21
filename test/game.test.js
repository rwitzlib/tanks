import test from 'node:test'
import assert from 'node:assert/strict'
import { create, tick, maps, CELL } from '../public/game.js'

function run(g, n, inputs = []) {
  for (let i = 0; i < n; i++) tick(g, inputs)
}
function duel() {
  const g = create('duel')
  g.phase = 'play'
  g.blocks = []
  return g
}
test('shots bounce and can knock out the shooter', () => {
  const g = duel()
  tick(g, [{ a: Math.PI, fire: true }])
  run(g, 30)
  assert.ok(g.events.some((e) => e.type === 'bounce'))
  assert.deepEqual(g.score, [0, 1])
})
test('opposing shells cancel each other', () => {
  const g = duel()
  g.tanks[1].y = g.tanks[0].y
  tick(g, [
    { fire: true, a: 0 },
    { fire: true, a: Math.PI },
  ])
  run(g, 90)
  assert.equal(g.shots.length, 0)
  assert.ok(g.events.some((e) => e.type === 'spark'))
  assert.equal(g.phase, 'play')
})
test('mines detonate from proximity and destroy crates, leaving wood intact', () => {
  const g = duel()
  g.blocks = [
    { k: 'crate', x: 120, y: 240 },
    { k: 'wood', x: 120, y: 300 },
  ]
  tick(g, [{ mine: true }])
  run(g, 95)
  assert.equal(g.mines.length, 0)
  assert.deepEqual(g.blocks, [{ k: 'wood', x: 120, y: 300 }])
  assert.equal(g.phase, 'Red scores')
})
test('pits stop tanks and let shells through', () => {
  const g = duel()
  g.blocks = [{ k: 'pit', x: 180, y: 240 }]
  tick(g, [{ fire: true }])
  run(g, 40, [{ x: 1 }])
  assert.ok(g.tanks[0].x <= 159)
  assert.ok(g.shots[0].x > 240)
})
test('every co-op arena starts clear and a surviving teammate advances both players', () => {
  const g = create('coop')
  for (let i = 0; i < maps.length; i++) {
    assert.equal(g.level, i)
    run(g, 100)
    for (const t of g.tanks) {
      assert.ok(t.alive)
      assert.ok(
        !g.blocks.some(
          (b) =>
            Math.floor(t.x / CELL) === b.x / CELL &&
            Math.floor(t.y / CELL) === b.y / CELL,
        ),
      )
    }
    for (const t of g.tanks) t.alive = t.id === 1
    run(g, 123)
  }
  assert.equal(g.phase, 'over')
  assert.equal(g.lives, 6)
})
test('duel ends after the fifth score and can rotate through all maps after draws', () => {
  const g = duel()
  for (let i = 0; i < maps.length + 5; i++) {
    if (i < maps.length) g.tanks[0].alive = false
    g.tanks[1].alive = false
    run(g, 225)
  }
  assert.equal(g.phase, 'over')
  assert.deepEqual(g.score, [5, 0])
})
test('a five-way match scores only the last survivor and ends at five', () => {
  const g = create('duel', { playerCount: 5 })
  for (let round = 0; round < 5; round++) {
    run(g, 100)
    for (const t of g.tanks.slice(0, 3)) t.alive = false
    tick(g, [])
    assert.equal(g.phase, 'play')
    g.tanks[3].alive = false
    tick(g, [])
    assert.equal(g.phase, 'Indigo scores')
    assert.deepEqual(g.score, [0, 0, 0, 0, round + 1])
    run(g, 121)
  }
  assert.equal(g.phase, 'over')
})
test('co-op revives only connected players and charges one life for a team wipe', () => {
  const g = create('coop', { playerCount: 5 })
  g.departed.push(1)
  run(g, 100)
  for (const t of g.tanks) t.alive = t.id === 4
  tick(g, [])
  assert.equal(g.phase, 'Mission clear')
  run(g, 222)
  assert.deepEqual(
    g.tanks.slice(0, 5).map((t) => t.alive),
    [true, false, true, true, true],
  )
  for (const t of g.tanks.slice(0, 5)) t.alive = false
  tick(g, [])
  assert.equal(g.lives, 2)
  assert.equal(g.phase, 'Team down')
})
test('solo defeat spends one life per attempt', () => {
  const g = create()
  for (let i = 0; i < 3; i++) {
    run(g, 100)
    g.tanks[0].alive = false
    run(g, 123)
    assert.equal(g.lives, 2 - i)
  }
  assert.equal(g.phase, 'over')
})
