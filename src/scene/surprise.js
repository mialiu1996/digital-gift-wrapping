import * as T from 'three'
import { pi, TAU, V, ease, clamp, group, mat, box, ball, shade, face, texture, seed } from './model.js'
import { makeBow } from './gift.js'
import { shower, ping } from './winter.js'

function linesFor(ctx, text, maxWidth) {
  const lines = []
  let current = ''
  for (const word of text.split(' ')) {
    const next = current ? current + ' ' + word : word
    if (ctx.measureText(next).width <= maxWidth) {
      current = next
      continue
    }
    if (current) lines.push(current)
    current = ''
    for (const letter of word) {
      if (ctx.measureText(current + letter).width > maxWidth) {
        lines.push(current)
        current = ''
      }
      current += letter
    }
  }
  if (current) lines.push(current)
  return lines
}

// A hollow box and a separate, pivoting lid. Keep the bow in the same family
// as the large present, but reverse the paper and ribbon colors.
export function smallPresent(bar) {
  const parcel = group(bar, 0.028, 1.713, 1.077)
  parcel.rotation.y = 0.135
  const red = mat(0xc11026, 0.32, 0.11),
    foil = mat(0xffbf35, 0.225, 0.49, { side: T.DoubleSide, emissive: 0x391600 })
  const lining = mat(0x78142a),
    trim = mat(0xffdf8d, 0.3, 0.38)
  shade(parcel, 0, 0.001, 0, 1.14, 1.14, 0.66)
  box(parcel, lining, 0, 0.04, 0, 0.676, 0.078, 0.676, 0.026)
  const hinge = group(parcel, 0, 0.471, -0.337)
  const top = group(hinge, 0, 0, 0.337)
  for (let i = 0; i < 4; i++) {
    const wall = group(parcel)
    wall.rotation.y = (i * pi) / 2
    box(wall, red, 0, 0.241, 0.311, 0.68, 0.478, 0.058, 0.02)
    box(wall, foil, 0, 0.241, 0.344, 0.133, 0.478, 0.015, 0.006)
    box(wall, trim, 0, 0.468, 0.312, 0.654, 0.015, 0.058, 0.007)
    const rim = group(top)
    rim.rotation.y = (i * pi) / 2
    box(rim, foil, 0, 0.062, 0.374, 0.149, 0.153, 0.015, 0.006)
    box(rim, foil, 0, 0.139, 0.184, 0.146, 0.019, 0.376, 0.007)
    for (let d of [-1, 1])
      for (let n = 0; n < 3; n++) {
        const stud = box(
          wall,
          trim,
          (n % 2 ? 0.162 : 0.245) * d,
          0.083 + 0.136 * n,
          0.342,
          0.035,
          0.035,
          0.008,
          0.003,
        )
        stud.rotation.z = pi / 4
      }
  }
  box(top, red, 0, 0.059, 0, 0.744, 0.149, 0.744, 0.03)
  const bow = makeBow(top, foil, trim)
  bow.position.y = 0.148
  bow.scale.setScalar(0.119)
  bow.rotation.y = 0.57
  const origin = group(parcel, 0, 0.51, 0)
  return { parcel, hinge, origin, foil, red }
}

// Extra paper height keeps the note readable on small screens.
function paperHeight(data) {
  if (!data.message) return 840
  const portrait = innerWidth < 580 && innerHeight > innerWidth
  const extra = portrait ? 280 : 30
  return 840 + extra + Math.ceil(Math.max(0, data.message.length - 64) * (portrait ? 4.8 : 2.6))
}
function printedPaper(data, height) {
  return texture(
    (c, w, h) => {
      const random = seed(831)
      c.fillStyle = '#ffefd2'
      c.fillRect(0, 0, w, h)
      // Fine paper fibers and a double rule printed in antique gold.
      for (let i = 0; i < 125000; i++) {
        c.fillStyle = random() > 0.5 ? '#894a1310' : '#fffdf9b0'
        c.fillRect(random() * w, random() * h, random() * 3, 1.7)
      }
      for (const [inset, width] of [
        [34, 6],
        [51, 2.4],
      ]) {
        c.strokeStyle = '#c59743'
        c.lineWidth = width
        c.beginPath()
        c.roundRect(inset, inset, w - 2 * inset, h - 2 * inset, 24)
        c.stroke()
      }
      function berry(x, y, r) {
        c.fillStyle = '#af1e29'
        c.beginPath()
        c.arc(x, y, r, 0, TAU)
        c.fill()
        c.fillStyle = '#fa8a6e'
        c.beginPath()
        c.arc(x - 4, y - 5, r * 0.26, 0, TAU)
        c.fill()
      }
      function sprig(a, length) {
        c.save()
        c.rotate(a)
        c.lineCap = 'round'
        c.lineWidth = 5
        c.strokeStyle = '#456141'
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(length, 0)
        c.stroke()
        for (let j = 0; j < 7; j++)
          for (let d of [-1, 1]) {
            c.fillStyle = ['#124a38', '#28705a', '#527451'][(j + (d + 1)) % 3]
            c.beginPath()
            c.ellipse(20 + (j * length) / 7, d * (14 - j), 31 - j * 2, 9 - j * 0.42, d * 0.53, 0, TAU)
            c.fill()
          }
        c.restore()
      }
      for (let x of [-1, 1])
        for (let y of [-1, 1]) {
          c.save()
          c.translate(x === 1 ? 80 : w - 80, y === 1 ? 80 : h - 80)
          c.scale(x, y)
          sprig(0.105, 190)
          sprig(1.48, 133)
          sprig(0.72, 88)
          berry(-8, 14, 16)
          berry(25, 19, 17)
          berry(9, -10, 17)
          c.restore()
        }
      for (let i = 0; i < 30; i++) {
        let x = (i % 2 ? 1 : -1) * random() * w * 0.385 + w / 2,
          y = random() * h * 0.76 + h * 0.12
        if (Math.abs(x - w / 2) < w * 0.33 && y > h * 0.25) continue
        c.fillStyle = '#c09340'
        c.beginPath()
        c.arc(x, y, 2 + random() * 3, 0, TAU)
        c.fill()
      }
      c.textAlign = 'center'
      const title = data.to ? 'For ' + data.to : 'A gift for you'
      const label = data.url ? new URL(data.url).hostname : ''
      const personalized = Boolean(data.message || data.from || data.to)
      c.fillStyle = '#16483b'
      c.font = personalized ? '600 112px Caveat' : '600 184px Caveat'
      c.fillText(title, w / 2, personalized ? 300 : 444, w * 0.75)
      const bottom = (data.from ? (label ? 520 : 588) : label ? 585 : 661) + h - 840
      if (data.message) {
        let font = height > 1050 ? 72 : 62,
          lines
        do {
          c.font = '500 ' + font + 'px "Trebuchet MS",sans-serif'
          lines = linesFor(c, data.message, 1150)
          if (lines.length * font * 1.14 <= bottom - 327 || font <= 24) break
          font -= 2
        } while (true)
        let y = (327 + bottom) / 2 - (lines.length - 1) * font * 0.57 + font * 0.31
        c.fillStyle = '#383d39'
        for (let l of lines) {
          c.fillText(l, w / 2, y, 1150)
          y += font * 1.14
        }
      }
      if (data.from) {
        c.fillStyle = '#16483b'
        c.font = '600 72px Caveat'
        c.fillText('From ' + data.from, w / 2, data.message ? bottom + 61 : 451, 1070)
      }
      if (label) {
        c.fillStyle = '#af2332'
        c.font = 'bold 59px "Trebuchet MS",sans-serif'
        const y = personalized && data.message ? h - 178 : 601
        c.fillText(label, w / 2, y, w * 0.72)
        const length = Math.min(w * 0.72, c.measureText(label).width)
        c.fillRect((w - length) / 2, y + 14, length, 3)
      }
      c.save()
      c.translate(w / 2, h - 90)
      c.rotate(-0.11)
      c.beginPath()
      c.moveTo(0, 22)
      c.bezierCurveTo(-75, -28, -18, -46, 0, -12)
      c.bezierCurveTo(25, -50, 64, -20, 0, 22)
      c.fill()
      c.restore()
    },
    1440,
    height,
  )
}
function makeCard(scene, data) {
  const card = group(scene)
  const page = group(card)
  const foil = mat(0xd79c43, 0.27, 0.54)
  box(page, 0x972034, 0, 0, -0.076, 6.014, 3.519, 0.081, 0.04)
  box(page, foil, 0, 0, -0.019, 6.013, 3.515, 0.056, 0.027)
  box(page, 0xffedcd, 0, 0, 0.022, 6, 3.5, 0.071, 0.034)
  const print = face(page, new T.MeshBasicMaterial(), 0, 0, 0.06, 5.975, 3.476)
  const bow = makeBow(card)
  bow.scale.setScalar(0.354)
  bow.rotation.x = 0.83
  bow.position.set(0, 1.54, 0.095)
  return { card, print, bow, page }
}

export function makeSurprise(room, camera, environment, reduced, initial) {
  const { parcel, hinge, origin } = room.present || smallPresent(room.bar)
  const dialog = document.querySelector('#surprise'),
    link = document.querySelector('#gift-link'),
    back = document.querySelector('#put-back')
  let details = initial,
    rendered = null,
    sheetHeight = 0
  function personalize(data) {
    details = data
    const text = [
      data.to ? 'For ' + data.to : 'A gift for you',
      data.message,
      data.from ? 'From ' + data.from : '',
    ]
      .filter(Boolean)
      .join('. ')
    dialog.setAttribute('aria-label', text)
    if (data.url) {
      link.href = data.url
      link.setAttribute('aria-label', 'Open ' + new URL(data.url).hostname + ' in a new tab')
    } else {
      link.removeAttribute('href')
      link.removeAttribute('aria-label')
    }
  }
  personalize(initial)
  const foreground = new T.Scene()
  foreground.environment = environment
  foreground.environmentIntensity = 0.58
  const key = new T.DirectionalLight(0xfff1de, 2.14)
  key.position.set(-3, 6, 8)
  foreground.add(key, new T.HemisphereLight(0xfffbf4, 0xffcc9a, 1.09))
  const { card, print, bow, page } = makeCard(foreground, initial)
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 3000)
  lens.position.z = 1300
  const veil = face(
    foreground,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, color: 0x081b30 }),
    0,
    0,
    -610,
    1,
    1,
  )
  veil.renderOrder = -5
  const at = V()
  let phase = 0,
    closing = false,
    burst = false,
    tiltX = 0,
    tiltY = 0,
    lastWidth = 0,
    lastHeight = 0
  function location() {
    origin.getWorldPosition(at).project(camera)
    at.set((at.x * innerWidth) / 2, (at.y * innerHeight) / 2, 0)
  }
  function show() {
    if (dialog.open) return
    phase = 0
    closing = burst = false
    tiltX = tiltY = 0
    document.body.classList.add('reading')
    dialog.showModal()
    ;(details.url ? link : back).focus({ preventScroll: true })
    location()
    if (!reduced) shower(innerWidth / 2 + at.x, innerHeight / 2 - at.y, 105)
    ping([1047, 1319, 1568, 2093], 0.057)
  }
  function hide() {
    if (!dialog.open || closing) return
    closing = true
    ping([988, 659], 0.045)
  }
  parcel.userData = { name: 'Open the little gift', action: show, note: 784 }
  if (room.present) back.lastChild.textContent = 'Back to game'
  else room.items.unshift(parcel)
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault()
    hide()
  })
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) hide()
  })
  link.addEventListener('click', (e) => {
    if (phase < 0.92 || closing) e.preventDefault()
  })
  back.onclick = hide
  dialog.onpointermove = (e) => {
    if (reduced || e.pointerType === 'touch') return
    tiltX = clamp((e.clientY / innerHeight - 0.5) * 0.24, -0.115, 0.115)
    tiltY = clamp((e.clientX / innerWidth - 0.5) * 0.38, -0.16, 0.16)
  }
  function draw(renderer, dt, t) {
    if (!dialog.open) return
    const w = innerWidth,
      h = innerHeight
    const nextHeight = paperHeight(details)
    if (rendered !== details || sheetHeight !== nextHeight) {
      sheetHeight = nextHeight
      print.material.map?.dispose()
      print.material.map = printedPaper(details, sheetHeight)
      print.material.needsUpdate = true
      page.scale.y = sheetHeight / 840
      bow.position.y = 1.75 * page.scale.y - 0.21
      rendered = details
      lastWidth = 0
    }
    const ratio = sheetHeight / 1440
    const width = Math.min(570, w * 0.89, Math.max(145, h - 152) / (ratio + 0.035))
    if (w !== lastWidth || h !== lastHeight) {
      lastWidth = w
      lastHeight = h
      Object.assign(lens, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
      lens.updateProjectionMatrix()
      veil.scale.set(w, h, 1)
      link.style.width = width + 'px'
      link.style.height = width * ratio + 'px'
      back.style.marginTop = (width * ratio) / 2 + 26 + 'px'
    }
    phase = clamp(phase + ((closing ? -1 : 1) * dt) / (reduced ? 0.085 : closing ? 0.54 : 1.04))
    hinge.rotation.x = -1.95 * ease(0, 0.29, phase)
    if (closing && phase === 0) {
      document.body.classList.remove('reading')
      dialog.close()
      return
    }
    location()
    if (phase > 0.22 && !burst && !closing) {
      if (!reduced) shower(w / 2 + at.x, h / 2 - at.y, 85)
      burst = true
    }
    const u = ease(0.17, 1, phase),
      one = 1 - u
    const fade = ease(0.12, 0.83, phase)
    veil.material.opacity = fade * 0.72
    card.visible = u > 0
    const flying = reduced ? 0 : one
    card.position.set(
      at.x * flying,
      at.y * flying + Math.sin(u * pi) * Math.min(96, h * 0.12) * (reduced ? 0 : 1),
      0,
    )
    card.scale.setScalar(Math.max(0.001, (width / 6) * (reduced ? 1 : u)))
    card.rotation.set(
      -1.1 * flying + tiltX * u,
      1.45 * flying + tiltY * u,
      -0.27 * flying + (reduced ? 0 : 0.013 * Math.sin(t * 1.35) * u),
    )
    link.style.visibility = back.style.visibility = phase >= 0.92 && !closing ? 'visible' : 'hidden'
    if (phase === 1 && document.activeElement === dialog)
      (details.url ? link : back).focus({ preventScroll: true })
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(foreground, lens)
    renderer.autoClear = true
  }
  function dismiss() {
    closing = false
    phase = 0
    hinge.rotation.x = 0
    document.body.classList.remove('reading')
    dialog.close()
  }
  return { draw, personalize, dismiss, show, active: () => dialog.open }
}
