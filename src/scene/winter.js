import { seed, clamp } from './model.js'
const canvas = document.querySelector('#snow'),
  c = canvas.getContext('2d'),
  rand = seed(87)
let flakes = [],
  stars = [],
  w,
  h,
  mouse = [-999, -999],
  last = 0
export function resizeSnow() {
  w = innerWidth
  h = innerHeight
  let d = Math.min(devicePixelRatio, 2)
  canvas.width = w * d
  canvas.height = h * d
  c.setTransform(d, 0, 0, d, 0, 0)
  flakes = Array.from({ length: Math.min(800, Math.round((w * h) / 2100) + 80) }, () => {
    let z = rand() ** 3
    return {
      x: rand() * w,
      y: rand() * h,
      r: 0.7 + 3.1 * z,
      v: 16 + 37 * z + rand() * 12,
      alpha: 0.25 + rand() * 0.63,
      phase: rand() * 6.28,
      dx: 0,
      dy: 0,
    }
  })
}
addEventListener('pointermove', (e) => {
  mouse = [e.clientX, e.clientY]
  last = performance.now()
})
export function shower(x = w / 2, y = h * 0.46, count = 85) {
  for (let i = 0; i < count; i++) {
    let a = rand() * 6.283,
      s = 45 + rand() * Math.min(w, h) * 0.54
    stars.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 95,
      life: 1,
      decay: 0.6 + rand() * 0.63,
      r: 1 + 4 * rand(),
    })
  }
}
export function snow(dt, time, open) {
  c.clearRect(0, 0, w, h)
  c.fillStyle = '#fffded'
  if (document.body.classList.contains('machine'))
    for (let f of flakes) {
      let a = f.x - mouse[0],
        b = f.y - mouse[1],
        d = Math.hypot(a, b) || 1
      if (d < 100 && performance.now() - last < 650) {
        let v = 950 * dt * (1 - d / 100)
        f.dx += (a / d) * v
        f.dy += (b / d) * v
      }
      f.dx *= Math.exp(-dt * 5)
      f.dy *= Math.exp(-dt * 5)
      f.x = (f.x + dt * (Math.sin(time * 0.7 + f.phase) * 12 - 7 + f.dx) + w + 10) % (w + 10)
      f.y = (f.y + dt * (f.v + f.dy) + h + 10) % (h + 10)
      let r = f.r,
        alpha = f.alpha * (1 - 0.82 * open)
      c.globalAlpha = alpha
      c.beginPath()
      c.arc(f.x - 5, f.y - 5, r, 0, 6.29)
      c.fill()
      if (r > 2.8) {
        c.globalAlpha = 0.16 * alpha
        c.beginPath()
        c.arc(f.x - 5, f.y - 5, r * 1.65, 0, 6.29)
        c.fill()
      }
    }
  c.fillStyle = '#ffe193'
  c.shadowColor = '#ffbf4a'
  c.shadowBlur = 10
  for (let f of stars) {
    f.life -= dt * f.decay
    f.x += f.vx * dt
    f.y += f.vy * dt
    f.vy += 175 * dt
    f.vx *= Math.exp(-dt * 1.55)
    c.globalAlpha = clamp(f.life * 2)
    c.save()
    c.translate(f.x, f.y)
    c.rotate(time * 3 + f.vx)
    c.beginPath()
    for (let i = 0; i < 8; i++) {
      let r = f.r * (i % 2 ? 0.28 : 1.55)
      c.lineTo(r * Math.cos(i * 0.7854), r * Math.sin(i * 0.7854))
    }
    c.closePath()
    c.fill()
    c.restore()
  }
  stars = stars.filter((f) => f.life > 0)
  c.shadowBlur = 0
  c.globalAlpha = 1
}
let ctx,
  timer,
  index = 0
export function ping(notes = [660], level = 0.085) {
  if (!ctx || ctx.state !== 'running') return
  notes.forEach((f, i) => {
    for (let [n, v] of [
      [1, 1],
      [2, 0.18],
      [3.02, 0.06],
    ]) {
      let o = ctx.createOscillator(),
        gain = ctx.createGain(),
        a = ctx.currentTime + i * 0.13
      o.frequency.value = f * n
      gain.gain.setValueAtTime(0, a)
      gain.gain.linearRampToValueAtTime(v * level, a + 0.014)
      gain.gain.exponentialRampToValueAtTime(0.0001, a + 1.8 / n)
      o.connect(gain)
      gain.connect(ctx.destination)
      o.start(a)
      o.stop(a + 2)
    }
  })
}
let sound = document.querySelector('#sound')
sound.onclick = async () => {
  ctx ??= new AudioContext()
  const on = !timer
  if (on) {
    await ctx.resume()
    ping([659, 784, 988])
    let melody = [
      523, 659, 784, 0, 988, 880, 784, 0, 659, 587, 523, 0, 392, 440, 494, 0, 523, 0, 784, 659, 880, 0, 784,
      0, 659, 587, 494, 392, 523, 0, 0, 0,
    ]
    timer = setInterval(() => {
      let n = melody[index++ % melody.length]
      if (n && !document.hidden) ping([n], 0.029)
    }, 470)
  } else {
    clearInterval(timer)
    timer = null
    await ctx.suspend()
  }
  sound.setAttribute('aria-pressed', String(on))
  window.frameElement?.dispatchEvent(new Event('sound-change'))
  sound.title = 'Turn sound ' + (on ? 'off' : 'on')
  sound.setAttribute('aria-label', sound.title)
  document
    .querySelector('#waves')
    .setAttribute('d', on ? 'M16 8Q20 12 16 16M19 5Q26 12 19 19' : 'm16 10 5 5m0-5-5 5')
}

// Short pitched clicks for the reel ratchets, using the existing sound switch.
export function clickStop(pitch = 750, level = 0.035) {
  if (ctx?.state !== 'running') return
  const voice = ctx.createOscillator(),
    gain = ctx.createGain(),
    now = ctx.currentTime
  voice.type = 'triangle'
  voice.frequency.setValueAtTime(pitch, now)
  voice.frequency.exponentialRampToValueAtTime(pitch * 0.29, now + 0.037)
  gain.gain.setValueAtTime(level, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.047)
  voice.connect(gain)
  gain.connect(ctx.destination)
  voice.start(now)
  voice.stop(now + 0.05)
}
