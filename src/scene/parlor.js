import { seed, clamp } from './model.js'

const tau = Math.PI * 2
const sin = Math.sin
function ellipse(c, x, y, rx, ry, col, angle = 0) {
  c.fillStyle = col
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, tau)
  c.fill()
}
function line(c, path, col, width) {
  c.lineWidth = width
  c.strokeStyle = col
  c.stroke(new Path2D(path))
}
function light(c, x, y, r, color, a) {
  const glow = c.createRadialGradient(x, y, 0, x, y, r)
  glow.addColorStop(0, color)
  glow.addColorStop(1, color + '00')
  c.save()
  c.globalAlpha = a
  ellipse(c, x, y, r, r, glow)
  c.restore()
}
// Draw thousands of short pencil strokes once. Each joint can then move independently.
function fur(outline, x0, y0, spread, key) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 540
  const c = canvas.getContext('2d'),
    random = seed(key),
    shape = new Path2D(outline)
  const fill = c.createRadialGradient(x0 - 46, y0 - 40, 0, x0, y0, spread)
  fill.addColorStop(0, '#2c1d24')
  fill.addColorStop(0.7, '#161119')
  fill.addColorStop(1, '#0e0a12')
  c.fillStyle = fill
  c.fill(shape)
  c.lineCap = 'round'
  const mask = c.getImageData(0, 0, 540, 540).data
  for (let i = 0; i < 69000; i++) {
    const x = random() * 540,
      y = random() * 540
    if (!mask[(Math.floor(y) * 540 + Math.floor(x)) * 4 + 3]) continue
    const dx = (x - x0) / spread,
      dy = (y - y0) / spread
    const l = 4 + random() * 15,
      angle = Math.atan2(dy + 0.17, dx) + random() * 0.64 - 0.32
    const sx = l * Math.cos(angle),
      sy = l * Math.sin(angle)
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + sx * 0.7, y + sy * 0.4, x + sx, y + sy)
    c.lineWidth = random() * 2.2 + 0.65
    c.strokeStyle = random() > 0.75 ? (dx < -0.58 ? '#ad705343' : '#79545430') : '#07070e66'
    c.stroke()
  }
  return canvas
}
function kitten(reduced) {
  const button = document.getElementById('cat'),
    audio = document.getElementById('meow')
  const c = button.querySelector('canvas').getContext('2d')
  c.lineCap = c.lineJoin = 'round'
  const body = fur(
    'M112 459Q85 366 134 272Q168 190 259 199Q366 185 397 376Q451 493 321 493Q118 508 112 459Z',
    251,
    339,
    164,
    45,
  )
  const head = fur(
    'M134 201Q137 105 247 113Q341 99 359 197Q363 248 304 262Q233 292 160 251Q126 242 134 201Z',
    245,
    196,
    109,
    66,
  )
  let pet = -5000,
    hover = false,
    focusX = 0,
    focusY = 0,
    lastPaint = -1
  audio.volume = 0.55
  button.onclick = () => {
    pet = performance.now()
    audio.currentTime = 0
    audio.play().catch(() => synthMeow())
  }
  button.onpointerenter = () => (hover = true)
  button.onpointerleave = () => (hover = false)
  window.addEventListener('pointermove', (e) => {
    const rect = button.getBoundingClientRect()
    focusX = clamp(((e.clientX - rect.x - rect.width * 0.5) / innerWidth) * 3, -1, 1)
    focusY = clamp(((e.clientY - rect.y - rect.height * 0.33) / innerHeight) * 3, -1, 1)
  })
  const lights = [
    [139, 290, -0.65],
    [193, 275, 0.8],
    [237, 283, 0.37],
    [305, 277, -0.51],
    [347, 259, -0.78],
    [377, 306, 0.6],
    [360, 351, -0.55],
    [335, 400, 0.92],
    [350, 450, -0.7],
    [399, 466, 0.86],
    [161, 356, 0.55],
    [125, 328, 0.95],
    [167, 467, -0.62],
  ]
  const bulbs = [
    '#ffbe26',
    '#fff356',
    '#8be33f',
    '#ff4326',
    '#458fff',
    '#ff5731',
    '#fff15e',
    '#ff632f',
    '#7dea45',
    '#ff395b',
    '#4cafff',
    '#a6f232',
    '#228aff',
  ]
  return (t) => {
    const now = performance.now()
    if (now - lastPaint < 33 || (reduced && lastPaint >= 0 && lastPaint - pet > 1200)) return
    lastPaint = now
    const beat = clamp((now - pet) / 890),
      call = sin(beat * Math.PI),
      joy = reduced ? 0 : call
    const breathe = 3 * sin(t * 2.7),
      twist = sin(t * 1.35)
    c.clearRect(0, 0, 540, 540)
    light(c, 252, 486, 65, '#100307', 0.6)
    c.save()
    c.shadowColor = '#220709'
    c.shadowBlur = 23
    ellipse(c, 266, 487, 190, 20, '#1705079e')
    c.restore()
    // The tail curves from the haunch, with the tip lagging the base.
    const tip = 428 + 34 * sin(2 * t) - joy * 66
    line(c, 'M355 443 Q416 498 480 ' + tip, '#130e15', 38)
    line(c, 'M367 432 Q420 482 480 ' + (tip - 10), '#3e2d2b', 3)
    c.drawImage(body, 0, breathe)
    for (const x of [165, 237]) {
      ellipse(c, x, 459, 35, 48, '#130e15', 0.12)
      ellipse(c, x - 7, 486, 37, 21, '#100c12')
      for (let j = 0; j < 2; j++) line(c, 'M' + (x - 18 + j * 16) + ' 500q-2 -8 3 -12', '#422e2f', 2)
    }
    c.save()
    c.translate(246, 239 + breathe - joy * 20)
    c.rotate(0.044 * twist + joy * 0.19 + (reduced ? 0 : focusX * 0.049 + (hover ? 0.045 : 0)))
    c.translate(-246, -239)
    for (const d of [-1, 1]) {
      c.save()
      c.translate(245 + 78 * d, 157)
      c.scale(d, 1)
      c.rotate(-0.08 * sin(t * 3) - joy * 0.26)
      c.fillStyle = '#160f17'
      c.fill(new Path2D('M-54 0Q-25 -45 15 -83Q31 -100 30 -73L24 25Z'))
      c.fillStyle = '#59302f'
      c.fill(new Path2D('M-22 -8L18 -65L16 -4Z'))
      line(c, 'M-40 -5Q-11 -54 23 -81', '#82543f', 3)
      c.restore()
    }
    c.drawImage(head, 0, 0)
    const blink = Math.max(0.035, 1 - Math.pow(Math.max(0, Math.cos(t * 1.55 + 2)), 175))
    for (const d of [-1, 1]) {
      const x = 245 + 42 * d,
        y = 184
      c.save()
      c.translate(x, y)
      c.scale(1, blink)
      ellipse(c, 0, 0, 23, 24, '#05050b')
      ellipse(c, 0, 0, 20, 21, '#ffcb61')
      ellipse(c, reduced ? 0 : 4 * focusX, reduced ? 0 : 4 * focusY, 13.6, 15.2, '#0d0911')
      ellipse(c, -6, -8, 4.7, 5.1, '#fff9df')
      ellipse(c, 5, 6, 2, 2, '#fff9df')
      c.restore()
      for (let i = 0; i < 3; i++)
        line(
          c,
          'M' +
            (245 + 34 * d) +
            ' ' +
            (221 + i * 5) +
            ' q' +
            d * 59 +
            ' ' +
            (i * 10 - 18) +
            ' ' +
            d * 99 +
            ' ' +
            (i * 20 - 14),
          '#ffe7ce93',
          1.45,
        )
    }
    c.fillStyle = '#915156'
    c.fill(new Path2D('M234 211Q245 206 256 211Q245 230 234 211'))
    if (call > 0.04) {
      ellipse(c, 245, 236, 14, 19 * call, '#060408')
      ellipse(c, 245, 236 + 11 * call, 10, 6 * call, '#ec9092')
    }
    line(c, 'M224 227q10 8 21 -5q12 13 22 5', '#9d7267', 2.4)
    // A star on a spring above the ears.
    c.translate(247, 115)
    c.rotate(0.12 * sin(t * 2.1) + joy * sin(beat * 16) * 0.52)
    line(c, 'M0 0q25 -5 0 -11t0 -11t0 -11t0 -11', '#ffefd7', 3.3)
    c.translate(0, -57)
    light(c, 0, 0, 58, '#ffcf49', 0.58)
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      let a = (tau * i) / 10 - Math.PI / 2,
        r = i % 2 ? 17 : 31
      c.lineTo(Math.cos(a) * r, sin(a) * r)
    }
    c.closePath()
    c.fillStyle = '#ffde57'
    c.fill()
    c.strokeStyle = '#fff6ab'
    c.lineWidth = 3
    c.stroke()
    c.restore()
    c.save()
    c.translate(0, breathe)
    line(
      c,
      'M130 288Q236 255 360 255Q399 300 335 400Q324 452 408 474M130 288Q98 371 174 348M171 351Q204 420 166 468',
      '#302727',
      5,
    )
    for (let i = 0; i < lights.length; i++) {
      const [x, y, a] = lights[i],
        color = bulbs[i]
      light(c, x, y, 35, color, 0.5 + 0.28 * sin(3 * t + i * 4) + 0.19 * joy)
      ellipse(c, x, y, 9.3, 16, color, a)
      ellipse(c, x - 1, y - 1, 4, 10, '#fff9c9b8', a)
    }
    c.restore()
    if (beat < 1) {
      c.save()
      c.translate(405, 155 - 64 * beat)
      c.globalAlpha = call
      c.rotate(0.17)
      c.fillStyle = '#ffe2db'
      c.strokeStyle = '#9f1625'
      c.lineWidth = 4
      const heart = new Path2D('M0 26C-65 -20 -10 -40 0 -14C19 -45 62 -9 0 26')
      c.fill(heart)
      c.stroke(heart)
      c.restore()
    }
  }
}
// A rising and falling vowel for older browsers without Ogg support.
let voice
export function synthMeow() {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return
  voice ??= new Audio()
  voice.resume()
  const t = voice.currentTime,
    source = voice.createOscillator(),
    gain = voice.createGain()
  source.type = 'sawtooth'
  for (const [x, f] of [
    [0, 395],
    [0.09, 580],
    [0.22, 750],
    [0.33, 710],
    [0.52, 514],
    [0.78, 336],
  ])
    source.frequency.linearRampToValueAtTime(f, t + x)
  for (const [x, v] of [
    [0, 0],
    [0.08, 0.044],
    [0.21, 0.087],
    [0.54, 0.064],
    [0.79, 0],
  ])
    gain.gain.linearRampToValueAtTime(v, t + x)
  for (const [start, end] of [
    [900, 630],
    [2640, 1250],
  ]) {
    const filter = voice.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 3
    filter.frequency.setValueAtTime(start, t)
    filter.frequency.linearRampToValueAtTime(end, t + 0.64)
    source.connect(filter).connect(gain)
  }
  gain.connect(voice.destination)
  source.start()
  source.stop(t + 0.8)
}

export function makeParlor(reduced) {
  const weather = document.getElementById('weather'),
    c = weather.getContext('2d')
  const paintCat = kitten(reduced),
    cat = document.getElementById('cat')
  const random = seed(121),
    flakes = Array.from({ length: 400 }, () => [random(), random(), random() ** 3, random() * tau])
  let tall,
    panes,
    candles,
    last = -1,
    previousSize
  function resize(editing, center) {
    const w = innerWidth,
      h = innerHeight
    const layout = [w, h, editing, center].join('/')
    if (layout === previousSize) return
    previousSize = layout
    tall = w / h <= 0.8
    const base = tall ? [852, 1846] : [1672, 941]
    weather.width = base[0]
    weather.height = base[1]
    panes = new Path2D()
    for (const [x, r] of tall
      ? [
          [201, 409],
          [451, 699],
        ]
      : [
          [470, 755],
          [804, 1077],
          [1130, 1322],
        ])
      for (const [y, b] of tall
        ? [
            [76, 543],
            [569, 978],
          ]
        : [
            [65, 258],
            [277, 436],
          ])
        panes.rect(x, y, r - x, b - y)
    candles = tall
      ? [
          [23, 487],
          [53, 567],
          [82, 708],
          [108, 810],
          [137, 965],
          [18, 1108],
        ]
      : [
          [41, 57],
          [81, 127],
          [139, 242],
          [181, 366],
          [220, 506],
          [248, 607],
          [287, 717],
        ]
    const area = editing ? center * 2 * w : w
    const size = Math.min(area * (editing ? 0.33 : 0.35), h * 0.4)
    const catX = editing
      ? area * 0.195
      : Math.max(size * 0.54, w * 0.5 - Math.min(h / 14.15, w / 10.95) * 4.8)
    cat.style.setProperty('--cat-width', size + 'px')
    cat.style.setProperty('--cat-x', catX + 'px')
    last = -1
  }
  function draw(time, progress) {
    if (progress > 0.2 || document.body.classList.contains('designing')) return
    paintCat(time)
    if (time - last < 0.035) return
    last = time
    c.clearRect(0, 0, weather.width, weather.height)
    c.save()
    c.clip(panes)
    const width = tall ? 523 : 888,
      height = tall ? 948 : 400
    for (const [x, y, z, offset] of flakes) {
      const u = (tall ? 185 : 450) + x * width + sin(offset + time * 0.85) * 14
      const v = 48 + ((y * height + time * (17 + z * 38)) % height)
      c.globalAlpha = 0.35 + z * 0.52
      ellipse(c, u, v, 0.86 + z * 2.5, 1.1 + z * 2.7, '#fffefa')
    }
    c.restore()
    for (const [i, [x, y]] of candles.entries()) {
      const flicker = 0.54 + 0.12 * sin(time * 6 + i) + 0.09 * sin(time * 13 + i * 5)
      light(c, x, y, i ? 55 : 82, '#ffc035', flicker)
      if (i) ellipse(c, x, y, 3.8, 8 + flicker * 6, '#fff6a3', 0.19 * sin(i + time * 5))
    }
  }
  return { resize, draw }
}
