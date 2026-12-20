import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { WebSocket } from 'ws'

test(
  'private room lifecycle across three clients',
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
    const [host, guest, extra] = await Promise.all([
      client(),
      client(),
      client(),
    ])
    host.send('host', { mode: 'coop' })
    const { code } = await host.next('lobby')
    assert.match(code, /^[A-Z2-9]{5}$/)
    guest.send('join', { code })
    assert.equal((await guest.next()).me, 1)
    assert.equal((await host.next()).count, 2)
    extra.send('join', { code })
    assert.match((await extra.next()).message, /full/)
    // Leaving acts as a barrier on this socket. A guest cannot start the game.
    guest.send('start')
    guest.send('leave')
    assert.equal((await host.next()).type, 'error')
    host.send('host', { mode: 'coop' })
    const second = await host.next('lobby')
    guest.send('join', { code: second.code })
    assert.equal((await guest.next()).type, 'lobby')
    assert.equal((await host.next()).count, 2)
    host.send('start')
    assert.equal((await guest.next()).type, 'start')
    const initial = await host.next('frame')
    assert.equal(initial.g.mode, 'coop')
    assert.equal(initial.g.tanks.filter((o) => o.k === 'player').length, 2)
    guest.send('pause')
    assert.equal((await host.next('pause')).paused, true)
    host.send('pause')
    assert.equal((await host.next('pause')).paused, false)
    guest.close()
    assert.match((await host.next('error')).message, /left/)
    extra.send('join', { code: second.code })
    assert.match((await extra.next()).message, /not found/)
  },
)
