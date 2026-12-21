// "Pocket Patrol" — 32 bars in D minor. Run with node tools/score.mjs (requires ffmpeg).
import { spawnSync } from 'node:child_process'
const rate = 44100
const frames = rate * 64
const mix = new Float32Array(frames * 2)
const { sin, exp, PI, sqrt } = Math
let seed = 32
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}

// Swing the eighths slightly. Tails cross the loop seam.
function note(voice, beat, midi, level, length = 0.4, pan = 0) {
  const start = Math.round(
    rate * (beat * 0.5 + (beat % 1 === 0.5 ? 0.035 : 0) + random() * 0.008),
  )
  const freq = 440 * 2 ** ((midi - 69) / 12)
  const gain = level * (0.91 + 0.15 * random())
  const l = gain * sqrt(1 - pan),
    r = gain * sqrt(1 + pan)
  let noise = 0
  for (let j = 0; j < length * rate; j++) {
    const t = j / rate,
      p = t * freq * PI * 2
    const a = Math.min(1, t * 800, (length - t) * 90)
    const white = random() * 2 - 1
    noise = 0.67 * noise + 0.33 * white
    let v
    switch (voice) {
      case 'pluck':
        v =
          (sin(p) +
            0.48 * sin(2 * p) * exp(-7 * t) +
            0.28 * sin(3 * p) * exp(-9 * t) +
            0.2 * sin(4 * p) * exp(-19 * t) +
            noise * exp(-65 * t)) *
          exp(-5.2 * t)
        break
      case 'wood':
        v =
          (sin(p) +
            0.32 * sin(3.996 * p) * exp(-18 * t) +
            0.15 * sin(9.5 * p) * exp(-43 * t) +
            noise * 0.4 * exp(-82 * t)) *
          exp(-7 * t)
        break
      case 'reed': {
        const q = p + 0.042 * sin(32 * t) - 0.53 * (1 - exp(-90 * t))
        const body = Math.min(1, t * 62, (length - t) * 22) * exp(-2.6 * t)
        v =
          (sin(q) +
            0.27 * sin(2 * q) +
            0.41 * sin(3 * q) +
            0.13 * sin(5 * q) +
            0.03 * noise) *
          body
        break
      }
      case 'tick':
        v = (white - noise) * exp(-92 * t)
        break
      case 'snare':
        v = (noise + 0.38 * white) * exp(-24 * t) + 0.62 * sin(p) * exp(-35 * t)
        break
      case 'kick':
        v = sin(p + 6 * (1 - exp(-58 * t))) * exp(-14 * t)
        break
    }
    const i = ((start + j) % frames) * 2
    mix[i] += v * a * l
    mix[i + 1] += v * a * r
  }
}
// Bass and offbeat chord voicings
const chords = {
  d: [38, 57, 62, 65],
  g: [43, 58, 62, 67],
  a: [33, 55, 61, 64],
  b: [34, 57, 62, 65],
  e: [40, 55, 58, 62],
  f: [41, 57, 60, 65],
  c: [36, 55, 58, 64],
  h: [35, 57, 62, 65],
}
const form =
  'ddga' + 'bdea' + 'dhga' + 'bdad' + 'ggcf' + 'bdea' + 'dhga' + 'bdea'
// Each character is an eighth note. Dots are rests, dashes hold.
const pitches = {
  a: 57,
  b: 58,
  c: 60,
  s: 61,
  d: 62,
  e: 64,
  f: 65,
  g: 67,
  h: 69,
  i: 70,
  j: 72,
  k: 73,
  l: 74,
  m: 76,
  n: 77,
}
const theme = [
  '..a.df.a',
  '..ed..a.',
  'b-.dg..f',
  'e-s.aa..',
  '.d.f.h.f',
  '..de.f.d',
  'g-.f.e.b',
  'a..s.e..',
  'd.fa..d.',
  '..f.h.df',
  'gb.g.d.f',
  'e-.s..a.',
  'b.d.f..h',
  '..fd.a..',
  's.e.ge.s',
  'd---....',
  '..d.g.i.',
  'h.g..fd.',
  'e.g.j..i',
  'h--.f...',
  'i.h.f..d',
  '..a.df.h',
  'g.f.e..d',
  's-.a..a.',
  'd..f.h.a',
  '..d.f.h.',
  'i..g.d.b',
  'a.e.s.a.',
  '.b.d.f.b',
  'a..f.d..',
  'e..g.b.d',
  's---.a.s',
]
for (let bar = 0; bar < 32; bar++) {
  const beat = bar * 4,
    part = bar >> 3,
    line = theme[bar]
  const [root, ...chord] = chords[form[bar]]
  const next = chords[form[(bar + 1) % 32]][0]
  const fill = bar % 8 === 7
  const bass = [
    root,
    root + 12,
    root + (root > 38 ? -5 : 7),
    next + (next > root ? -1 : 1),
  ]
  for (let i = 0; i < 4; i++) {
    const b = beat + i
    if (i !== 1 || part === 2)
      note('pluck', b, bass[i], i === 0 ? 0.32 : 0.23, 0.43)
    if (i === 0 || i === 2) note('kick', b, 35, 0.17, 0.29)
    if (i % 2) note('snare', b, 55, part === 2 ? 0.052 : 0.088, 0.19, -0.25)
    if (bar >= 4 && part !== 2) note('tick', b + 0.5, 0, 0.048, 0.065, 0.38)
    if (i % 2 && !(i === 3 && fill)) {
      for (const n of chord)
        note('pluck', b + (part === 1 ? 0.5 : 0), n, 0.061, 0.18, -0.38)
    }
  }
  if (fill || bar % 8 === 3) {
    for (let k = 0; k < 4; k++)
      note('snare', beat + 3 + k / 4, 54, 0.04 + k * 0.016, 0.15, -0.27)
  }
  for (let i = 0; i < line.length; i++) {
    const n = pitches[line[i]]
    if (!n) continue
    const time = beat + i / 2
    let hold = 1
    while (line[i + hold] === '-') hold++
    if (part !== 0 || bar >= 4)
      note(
        'reed',
        time,
        n + 12,
        part === 2 ? 0.115 : 0.089,
        0.166 + (hold - 1) * 0.24,
        0.18,
      )
    if (part !== 2)
      note('wood', time, n + 12, part === 0 ? 0.16 : 0.1, 0.55, -0.16)
    if (part === 2 || (part === 3 && i % 4 === 0))
      note('wood', time + 0.5, n + 12, 0.056, 0.52, -0.4)
  }
}
// Short stereo room, with reflections wrapped into the opening downbeat.
const dry = mix.slice()
for (let tap = 0; tap < 26; tap++) {
  const lag = 2 * Math.floor(rate * (0.024 + tap * 0.012 + random() * 0.009))
  for (let ch = 0; ch < 2; ch++) {
    const level = 0.084 * (random() - 0.5) * 2 * exp(-tap / 12)
    for (let i = ch; i < mix.length; i += 2)
      mix[i] += level * dry[(i + mix.length - lag) % mix.length]
  }
}
const output = spawnSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    '-f',
    'f32le',
    '-ar',
    String(rate),
    '-ac',
    '2',
    '-i',
    'pipe:0',
    '-codec:a',
    'libmp3lame',
    '-b:a',
    '128k',
    '-metadata',
    'title=Pocket Patrol',
    'public/audio/patrol.mp3',
  ],
  { input: mix },
)
if (output.status !== 0)
  throw output.error ?? new Error(output.stderr.toString())
