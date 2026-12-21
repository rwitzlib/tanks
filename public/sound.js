import { W, types } from './game.js'

const clips = new Map()
let context, master, mixer, engine
let enabled = localStorage.sound !== 'off'
let previousHeading
const names = ['cannon', 'bounce', 'place', 'blast', 'treads']

// Fetch the small mono samples during the menu. Browsers require a gesture
// before the playback context can start, including on direct mission links.
const samples = names.map(async (name) => {
  try {
    const response = await fetch('/audio/' + name + '.wav')
    if (!response.ok) throw new Error(response.statusText)
    return await response.arrayBuffer()
  } catch (error) {
    console.warn('Audio unavailable', name, error)
  }
})

function unlock() {
  if (!enabled || !window.AudioContext) return
  if (!context) {
    context = new AudioContext({ latencyHint: 'interactive' })
    master = context.createGain()
    master.connect(context.destination)
    mixer = context.createDynamicsCompressor()
    mixer.threshold.value = -12
    mixer.knee.value = 9
    mixer.ratio.value = 5
    mixer.attack.value = 0.003
    mixer.release.value = 0.16
    mixer.connect(master)
    samples.forEach(async (sample, i) => {
      const bytes = await sample
      if (!bytes) return
      try {
        clips.set(names[i], await context.decodeAudioData(bytes))
      } catch (error) {
        console.warn('Audio decode failed', names[i], error)
      }
    })
  }
  if (context.state === 'suspended') context.resume()
  syncMusic()
}
document.addEventListener('pointerdown', unlock)
document.addEventListener('keydown', unlock)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopTreads()
  syncMusic()
})

let musicEnabled = localStorage.music !== 'off'
let playing = false,
  loading = false,
  song,
  music,
  offset = 0
export function musicOn() {
  return musicEnabled
}
export function toggleMusic() {
  musicEnabled = !musicEnabled
  localStorage.music = musicEnabled ? 'on' : 'off'
  syncMusic()
}
export function soundtrack(active) {
  playing = active
  syncMusic()
}
// Keep one musical timeline through round changes. Resume from the same
// phrase after a pause, even if the audio finished loading while paused.
function syncMusic() {
  const audible =
    context && playing && enabled && musicEnabled && !document.hidden
  if (!audible) {
    if (!music) return
    const now = context.currentTime
    offset = (now - music.started) % song.duration
    music.gain.gain.setTargetAtTime(0, now, 0.025)
    music.source.stop(now + 0.14)
    music = null
    return
  }
  if (music || loading) return
  if (!song) {
    loading = true
    fetch('/audio/patrol.mp3')
      .then((response) => {
        if (!response.ok) throw new Error(response.statusText)
        return response.arrayBuffer()
      })
      .then((bytes) => context.decodeAudioData(bytes))
      .then((buffer) => {
        song = buffer
        loading = false
        syncMusic()
      })
      .catch((error) => {
        console.warn('Music unavailable', error)
        // Avoid repeated requests from the gesture handler on a poor connection.
        setTimeout(() => {
          loading = false
          syncMusic()
        }, 30000)
      })
    return
  }
  const source = context.createBufferSource(),
    gain = context.createGain(),
    now = context.currentTime
  source.buffer = song
  source.loop = true
  source.connect(gain).connect(master)
  gain.gain.value = 0
  gain.gain.setTargetAtTime(0.245, now, 0.08)
  source.start(now, offset)
  music = { source, gain, started: now - offset }
}

export function soundOn() {
  return enabled
}
export function toggleSound() {
  enabled = !enabled
  localStorage.sound = enabled ? 'on' : 'off'
  if (enabled) unlock()
  else {
    stopTreads()
    syncMusic()
  }
  if (master)
    master.gain.setTargetAtTime(enabled ? 1 : 0, context.currentTime, 0.006)
}

export function menuClick() {
  if (!enabled || !context) return
  const f = context.createOscillator(),
    gain = context.createGain(),
    now = context.currentTime
  f.frequency.setValueAtTime(540, now)
  f.frequency.exponentialRampToValueAtTime(860, now + 0.1)
  gain.gain.setValueAtTime(0.055, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
  f.connect(gain).connect(mixer)
  f.start()
  f.stop(now + 0.1)
}

function play(name, volume, rate, x) {
  const buffer = clips.get(name)
  if (!buffer) return
  const source = context.createBufferSource(),
    gain = context.createGain()
  source.buffer = buffer
  source.playbackRate.value = rate * (0.968 + Math.random() * 0.064)
  gain.gain.value = volume
  const pan = context.createStereoPanner()
  pan.pan.value = (x / W - 0.5) * 0.9
  source.connect(gain).connect(pan).connect(mixer)
  source.start()
}

export function stopTreads() {
  previousHeading = undefined
  if (!engine) return
  engine.gain.gain.setTargetAtTime(0, context.currentTime, 0.017)
  engine.source.stop(context.currentTime + 0.09)
  engine = null
}
function drive(t) {
  const speed = Math.hypot(t.vx, t.vy) / types.player.drive
  const turning =
    previousHeading !== undefined && Math.abs(t.b - previousHeading) > 0.001
  previousHeading = t.b
  const power = Math.min(1, Math.max(speed, turning ? 0.38 : 0))
  if (power < 0.015) {
    if (engine) stopTreads()
    previousHeading = t.b
    return
  }
  const buffer = clips.get('treads')
  if (!buffer) return
  if (!engine) {
    const source = context.createBufferSource(),
      gain = context.createGain()
    source.buffer = buffer
    source.loop = true
    source.connect(gain).connect(mixer)
    gain.gain.value = 0
    source.playbackRate.value = 0.65 + 0.35 * power
    source.start()
    engine = { source, gain }
  }
  const now = context.currentTime
  engine.source.playbackRate.setTargetAtTime(0.65 + 0.35 * power, now, 0.05)
  engine.gain.gain.setTargetAtTime(0.045 + 0.1 * power, now, 0.03)
}
export function gameSound(game, me) {
  if (!enabled || !context || document.hidden) return
  const player = game.tanks[me]
  if (game.phase === 'play' && player.alive) drive(player)
  else stopTreads()
  for (const e of game.events) {
    const own = e.id === me
    switch (e.type) {
      case 'fire':
        play(
          'cannon',
          own ? 0.54 : 0.32,
          types[game.tanks[e.id].k].missile ? 1.34 : own ? 1 : 0.91,
          e.x,
        )
        break
      case 'bounce':
        play('bounce', 0.18, 1, e.x)
        break
      case 'spark':
        play('bounce', 0.11, 1.62, e.x)
        break
      case 'place':
        play('place', own ? 0.64 : 0.36, 1, e.x)
        break
      case 'mine':
        play('blast', 0.86, 0.81, e.x)
        break
      case 'blast':
        play('blast', 0.69, 1.1, e.x)
        break
      case 'contact':
        play('cannon', 0.38, 1.08, e.x)
        play('blast', 0.32, 2.25, e.x)
        break
    }
  }
}
