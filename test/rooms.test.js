import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { WebSocket } from 'ws'

test(
  'five-player lobby, host transfer, full room, stable input slots and disconnects',
  { timeout: 10000 },
  async (t) => {
    const app = spawn(process.execPath, ['server.js'], {
      env: { ...process.env, PORT: '0' },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    t.after(() => app.kill())
    const [line] = await once(app.stdout, 'data')
    const address =
      'ws://127.0.0.1:' + line.toString().trim().split(' ').at(-1) + '/play'

    async function client() {
      const socket = new WebSocket(address)
      t.after(() => socket.terminate())
      await once(socket, 'open')
      const messages = []
      const pending = []
      socket.on('message', (data) => {
        const msg = JSON.parse(data)
        if (pending.length) pending.shift()(msg)
        else messages.push(msg)
      })
      return {
        send: (type, fields = {}) =>
          socket.send(JSON.stringify({ type, ...fields })),
        async next(type) {
          while (true) {
            const msg =
              messages.shift() ||
              (await new Promise((resolve) => pending.push(resolve)))
            if (!type || msg.type === type) return msg
          }
        },
        close: () => socket.close(),
      }
    }
    const [host, guest, third, fourth, fifth, extra] = await Promise.all(
      Array.from({ length: 6 }, client),
    )
    host.send('host', { mode: 'coop' })
    const { code } = await host.next('lobby')
    assert.match(code, /^[A-Z2-9]{5}$/)
    guest.send('join', { code })
    assert.equal((await guest.next()).me, 1)
    assert.equal((await host.next()).count, 2)
    guest.send('start')
    guest.send('leave')
    assert.equal((await host.next()).count, 1)
    for (const [i, p] of [guest, third, fourth, fifth].entries()) {
      p.send('join', { code })
      assert.equal((await p.next()).me, i + 1)
      assert.equal((await host.next()).count, i + 2)
    }
    extra.send('join', { code })
    assert.match((await extra.next()).message, /full/)
    host.send('leave')
    for (let count = 3; count <= 5; count++)
      assert.equal((await guest.next()).count, count)
    assert.equal((await guest.next()).me, 0)
    host.send('join', { code })
    assert.equal((await host.next()).me, 4)
    guest.send('start')
    assert.equal((await guest.next('start')).count, 5)
    assert.equal((await host.next('start')).me, 4)
    const initial = await host.next('frame')
    assert.equal(initial.g.tanks.filter((t) => t.k === 'player').length, 5)
    third.send('pause')
    assert.equal((await host.next('pause')).paused, true)
    guest.close()
    assert.equal((await host.next('departure')).host, 1)
    extra.send('join', { code })
    assert.match((await extra.next()).message, /already started/)
    third.send('pause')
    assert.equal((await host.next('pause')).paused, false)
    let g
    do {
      g = (await host.next('frame')).g
    } while (g.phase !== 'play')
    assert.equal(g.tanks[0].alive, false)
    host.send('input', { x: 0, y: 0, a: 0, mine: true })
    do {
      g = (await host.next('frame')).g
    } while (!g.mines.length)
    assert.equal(g.mines[0].owner, 4)
    third.close()
    fourth.close()
    fifth.close()
    assert.match((await host.next('error')).message, /left/)
    extra.send('join', { code })
    assert.match((await extra.next()).message, /not found/)
  },
)
