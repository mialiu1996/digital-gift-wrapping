import * as T from 'three'
import { pi, V, ease, clamp, group, mat, box, shade, face } from './model.js'
import { makeBow } from './gift.js'
import { shower, ping } from './winter.js'

import { makeLetter } from './letter.js'
import { yarns, gifts } from '../gifts.js'
import { knitCard } from './knit.js'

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

function makeCard(scene) {
  const card = group(scene)
  const page = group(card)
  const wool = mat(0x87091e, 0.93)
  box(page, wool, 0, 0, -0.076, 6, 7.5, 0.205, 0.102, 5)
  const fabric = mat(0xffffff, 0.965, 0, { alphaTest: 0.45, bumpScale: 0.031 })
  const print = face(page, fabric, 0, 0, 0.03, 6, 7.5)
  return { card, print, page, wool }
}

export function makeSurprise(room, camera, environment, reduced, initial) {
  const { parcel, hinge, origin } = room.present || smallPresent(room.bar)
  const dialog = document.querySelector('#surprise'),
    link = document.querySelector('#gift-link'),
    back = document.querySelector('#put-back')
  const actions = document.querySelector('#prize-actions'),
    codeRow = document.querySelector('#redeem-row'),
    code = document.querySelector('#redeem-value'),
    copy = document.querySelector('#copy-code'),
    destination = document.querySelector('#destination'),
    save = document.querySelector('#save-voucher')
  let direct = false
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.value)
      copy.textContent = 'Copied!'
    } catch {
      code.focus()
      code.select()
      copy.textContent = 'Select & copy'
    }
  }
  // Use a real download link so the image can also be saved from a context menu.
  function setVoucher(canvas) {
    if (save.href) URL.revokeObjectURL(save.href)
    save.removeAttribute('href')
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob || print.material.map?.image !== canvas) return
      save.href = URL.createObjectURL(blob)
    }, 'image/png')
  }
  let details = null,
    rendered = null,
    landscape = false
  function personalize(data) {
    // A resize can reconfigure the camera without changing the card or its download.
    if (details && JSON.stringify(details) === JSON.stringify(data)) return
    details = data
    const text = [
      data.to ? 'For ' + data.to : 'A gift for you',
      data.message,
      data.from ? 'From ' + data.from : '',
    ]
      .filter(Boolean)
      .join('. ')
    dialog.setAttribute('aria-label', [text, data.voucher].filter(Boolean).join('. '))
    codeRow.hidden = !data.code
    code.value = data.code || ''
    save.hidden = data.kind !== 'voucher'
    destination.hidden = !(data.url && data.kind)
    if (data.url && data.kind) {
      destination.href = data.url
      destination.textContent = gifts[data.kind][1] + ' · ' + new URL(data.url).hostname
    } else destination.removeAttribute('href')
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
  foreground.environmentIntensity = 0.375
  const key = new T.DirectionalLight(0xfff8ec, 1.58)
  key.position.set(-3, 6, 8)
  foreground.add(key, new T.HemisphereLight(0xfffbf4, 0xffddbf, 0.68))
  const { card, print, page, wool } = makeCard(foreground)
  const animate = makeLetter(foreground)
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
    lastHeight = 0,
    lastActionsHeight = 0
  function location() {
    if (direct) {
      at.set(0, -innerHeight * 0.28, 0)
      return
    }
    origin.getWorldPosition(at).project(camera)
    at.set((at.x * innerWidth) / 2, (at.y * innerHeight) / 2, 0)
  }
  function show(preview = false) {
    if (dialog.open) return
    direct = preview === true
    copy.textContent = 'Copy code'
    back.lastChild.textContent = direct ? 'Back to design' : room.present ? 'Back to game' : 'Back to kitchen'
    back.setAttribute('aria-label', back.textContent.trim())
    back.title = back.textContent.trim()
    actions.style.visibility = link.style.visibility = 'hidden'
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
    const wide = h < 515 && w > h * 1.28
    const ratio = wide ? 1100 / 1920 : 1.25
    if (rendered !== details || wide !== landscape) {
      wool.color.set(yarns[details.yarn || 0].color)
      landscape = wide
      print.material.map?.dispose()
      const surface = knitCard(details, wide)
      print.material.map = surface
      setVoucher(details.kind === 'voucher' ? surface.image : null)
      print.material.bumpMap = surface
      print.material.needsUpdate = true
      page.scale.y = ratio / 1.25
      rendered = details
      lastWidth = 0
    }
    const actionsHeight = actions.offsetHeight
    const reserve = actionsHeight + 44
    const width = Math.min(wide ? 720 : 528, w * 0.893, Math.max(105, h - reserve) / (ratio + 0.013))
    const offset = actionsHeight / 2 + 6
    if (w !== lastWidth || h !== lastHeight || actionsHeight !== lastActionsHeight) {
      lastActionsHeight = actionsHeight
      lastWidth = w
      lastHeight = h
      Object.assign(lens, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
      lens.updateProjectionMatrix()
      veil.scale.set(w, h, 1)
      link.style.width = width + 'px'
      link.style.height = width * ratio + 'px'
      link.style.marginTop = -offset + 'px'
      actions.style.top = h / 2 + (width * ratio) / 2 + 15 - offset + 'px'
    }
    phase = clamp(phase + ((closing ? -1 : 1) * dt) / (reduced ? 0.085 : closing ? 0.78 : 2.64))
    hinge.rotation.x = -1.95 * ease(0, 0.29, phase)
    if (closing && phase === 0) {
      document.body.classList.remove('reading')
      dialog.close()
      if (direct) window.dispatchEvent(new Event('letter-closed'))
      return
    }
    location()
    if (phase > 0.555 && !burst && !closing) {
      if (!reduced) shower(w / 2, h * 0.46, 85)
      burst = true
    }
    veil.material.opacity = ease(0.08, 0.58, phase) * 0.72
    animate(card, phase, at, w, h, width, offset, t, tiltX, tiltY, reduced)
    link.style.visibility = actions.style.visibility = phase >= 0.98 && !closing ? 'visible' : 'hidden'
    if (phase === 1 && document.activeElement === dialog)
      (details.code ? copy : details.url ? link : back).focus({ preventScroll: true })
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
