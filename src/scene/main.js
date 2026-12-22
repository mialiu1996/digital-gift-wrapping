import { setupRecipient } from './recipient.js'
import { decodeGift, cleanGift, original } from '../gifts.js'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { pi, ease, clamp, shade, group, texture, face } from './model.js'
import { makeSurprise } from './surprise.js'
import { makeParlor } from './parlor.js'
import { makeGift } from './gift.js'
import { resizeSnow, snow, ping, shower } from './winter.js'
import { yarnReady } from './knit.js'
import { photoStudio } from './slotCabinet.js'
import { playReels } from './reels.js'
import { playClaw } from './claw.js'
import { makeRoom } from './room.js'
const giftCode = document.querySelector('meta[name=gift]').content
const initial = giftCode === 'GIFT_DATA' ? original : decodeGift(giftCode)
const receiving = window.parent === window || window.frameElement?.dataset.recipient === 'true'
if (receiving) setupRecipient(initial)
let editing = false,
  stageX = 0.5,
  preview = false
async function start() {
  const $ = (id) => document.getElementById(id),
    canvas = $('stage'),
    body = document.body
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 120)
  const env = new T.PMREMGenerator(renderer),
    studio = initial.format === 'reels' ? photoStudio() : new RoomEnvironment()
  scene.environment = env.fromScene(studio, 0.04).texture
  scene.environmentIntensity = 0.58
  env.dispose()
  studio.dispose()
  if (window !== window.parent) {
    // Use the entire React view for fullscreen so the editor and exit controls stay available.
    const owner = window.parent.document
    $('full').hidden = !owner.fullscreenEnabled
    $('full').onclick = () =>
      owner.fullscreenElement ? owner.exitFullscreen() : owner.documentElement.requestFullscreen()
    const updateFull = () => {
      const label = owner.fullscreenElement ? 'Exit full screen' : 'Full screen'
      $('full').title = label
      $('full').setAttribute('aria-label', label)
    }
    owner.addEventListener('fullscreenchange', updateFull)
    addEventListener('pagehide', () => owner.removeEventListener('fullscreenchange', updateFull))
  } else {
    if (!document.fullscreenEnabled) $('full').hidden = true
    $('full').onclick = () =>
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    document.onfullscreenchange = () => {
      let label = document.fullscreenElement ? 'Exit full screen' : 'Full screen'
      $('full').title = label
      $('full').setAttribute('aria-label', label)
    }
  }
  await yarnReady
  if (initial.format === 'claw' || initial.format === 'reels') {
    await document.fonts.load('600 64px Caveat').catch(() => {})
    const play = initial.format === 'claw' ? playClaw : playReels
    return play({ renderer, scene, camera, canvas, initial })
  }
  const hemi = new T.HemisphereLight(0xfffaff, 0xffdbcd, 1.08)
  const sun = new T.DirectionalLight(0xffebcc, 2.13)
  sun.position.set(4, 10, 7)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.1, far: 30 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00022
  sun.shadow.normalBias = 0.016
  const rim = new T.DirectionalLight(0xffecd4, 1.52)
  rim.position.set(-4, 6, -6)
  scene.add(hemi, sun, rim)
  let floor = group(scene, 0, -0.045, 0)
  shade(floor, -0.72, 0, -0.33, 13.2, 11.1, 0.52, 0x173660)
  shade(floor, 0, 0.002, 0, 10.4, 10.4, 0.74, 0x203142)
  // A soft footprint grounds the box on the powder at every camera angle.
  const ao = texture((c) => {
    c.filter = 'blur(18px)'
    c.fillStyle = '#fffbf6'
    c.fillRect(68, 68, 376, 376)
  })
  const contact = face(
    floor,
    new T.MeshBasicMaterial({
      map: ao,
      color: 0x172b4e,
      opacity: 0.62,
      transparent: true,
      depthWrite: false,
    }),
    0,
    0.01,
    0,
    8.52,
    8.52,
  )
  contact.rotation.x = -pi / 2
  contact.receiveShadow = false
  let shadow = new T.Mesh(
    new T.PlaneGeometry(48, 48),
    new T.ShadowMaterial({ opacity: 0.056, color: 0x1e3558 }),
  )
  shadow.rotation.x = -pi / 2
  shadow.receiveShadow = true
  floor.add(shadow)
  await document.fonts.load('600 64px Caveat').catch(() => {})
  const { gift, update, personalize } = makeGift(scene),
    room = makeRoom(scene)
  let progress = 0,
    target = 0,
    yaw = 0,
    pitch = 0,
    zoom = 1,
    tx = 0,
    ty = 0,
    X = 0,
    Y = 0,
    Z = 1,
    hover = 0,
    hit = null,
    prev = performance.now(),
    time = 0,
    drag = null,
    guideTimer,
    keyIndex = -1,
    pX = 0,
    pY = 0
  let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const parlor = makeParlor(reduced)
  const surprise = makeSurprise(room, camera, scene.environment, reduced, initial)
  function apply(data) {
    const safe = cleanGift(data)
    personalize(safe)
    surprise.personalize(safe)
    $('dedication').textContent = safe.to ? 'For ' + safe.to : safe.from ? 'A gift from ' + safe.from : ''
  }
  apply(initial)
  window.winterScene = {
    letter() {
      surprise.show(true)
    },
    configure(data, mode, x) {
      editing = mode === 'edit'
      preview = mode === 'preview'
      stageX = x
      parlor.resize(editing, stageX)
      body.classList.toggle('editing', editing)
      body.classList.toggle('preview', preview)
      apply(data)
      if (editing) {
        if (surprise.active()) surprise.dismiss()
        if (target) toggle(false)
        progress = 0
        X = Y = pX = pY = 0
        Z = 1
      }
    },
    unwrap() {
      toggle(true)
    },
  }
  window.dispatchEvent(new Event('scene-ready'))
  function resize() {
    let w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, 2200 / Math.max(w, h)))
    renderer.setSize(w, h, false)
    Object.assign(camera, { top: h / 2, bottom: -h / 2, left: -w / 2, right: w / 2 })
    resizeSnow()
    parlor.resize(editing, stageX)
  }
  addEventListener('resize', resize)
  resize()
  function reset() {
    yaw = pitch = tx = ty = 0
    zoom = 1
  }
  function toggle(open) {
    if (editing && open) {
      window.dispatchEvent(new Event('preview-request'))
      return
    }
    if (open === !!target) return
    target = +open
    reset()
    canvas.setAttribute(
      'aria-label',
      open
        ? 'Miniature kitchen. Use arrow keys to select objects and Enter to interact.'
        : 'Three-dimensional winter gift',
    )
    hit = null
    keyIndex = -1
    $('tip').hidden = $('keys').hidden = true
    body.classList.toggle('open', open)
    body.classList.remove('ready')
    clearTimeout(guideTimer)
    $('guide').style.opacity = 1
    if (open) {
      ping([523, 659, 784, 1047, 1319, 1568])
      if (!reduced) shower()
    } else ping([988, 784, 659, 523])
  }
  $('open').onclick = () => toggle(true)
  $('close').onclick = () => toggle(false)
  $('reset').onclick = reset
  const zBy = (f) => (zoom = clamp(zoom * f, 0.76, 2.55))
  $('plus').onclick = () => zBy(1.22)
  $('minus').onclick = () => zBy(1 / 1.22)
  // Only update shadow maps while something in the scene is moving.
  renderer.shadowMap.autoUpdate = false
  let redrawUntil = performance.now() + 1200
  let ray = new T.Raycaster(),
    ndc = new T.Vector2()
  function pick(x, y) {
    if (progress !== target) return null
    ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
    ray.setFromCamera(ndc, camera)
    let obj = ray.intersectObject(target ? room.root : gift, true).find((r) => {
      let p = r.object
      while (p) {
        if (!p.visible) return false
        p = p.parent
      }
      return true
    })?.object
    if (!target) return obj ? gift : null
    while (obj && !obj.userData.action) obj = obj.parent
    return obj || null
  }
  function hint(e) {
    hit = pick(e.clientX, e.clientY)
    canvas.style.cursor = hit ? 'pointer' : target ? 'grab' : 'default'
    let tip = $('tip')
    tip.hidden = !hit || !target || e.pointerType === 'touch'
    if (!tip.hidden) {
      tip.textContent = hit.userData.name
      tip.style.left = clamp(e.clientX + 14, 8, innerWidth - tip.offsetWidth - 8) + 'px'
      tip.style.top = Math.max(8, e.clientY - 45) + 'px'
    }
  }
  function use(obj) {
    redrawUntil = performance.now() + 3800
    obj.userData.action()
    ping([obj.userData.note || 660])
    $('guide').style.opacity = 0
  }
  let pts = new Map(),
    dist = () => {
      let [a, b] = pts.values()
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    pts.set(e.pointerId, e)
    if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, a: yaw, b: pitch, tx, ty, moved: false }
    else if (drag) {
      drag.moved = true
      drag.dist = dist()
      drag.z = zoom
    }
  }
  canvas.onpointermove = (e) => {
    if (!drag) {
      hint(e)
      return
    }
    pts.set(e.pointerId, e)
    let dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (Math.hypot(dx, dy) > 6) drag.moved = true
    if (progress !== 1 || !drag.moved) return
    $('tip').hidden = true
    $('guide').style.opacity = 0
    canvas.style.cursor = 'grabbing'
    if (pts.size > 1) zoom = clamp((drag.z * dist()) / Math.max(1, drag.dist), 0.76, 2.55)
    else if (zoom > 1.18 && !e.shiftKey) {
      tx = clamp(drag.tx + dx, -innerWidth * 0.57, innerWidth * 0.57)
      ty = clamp(drag.ty + dy, -innerHeight * 0.57, innerHeight * 0.57)
    } else if (!drag.dist) {
      yaw = clamp(drag.a - dx * 0.006, -0.68, 0.68)
      pitch = clamp(drag.b + dy * 0.004, -0.29, 0.62)
    }
  }
  canvas.onpointerup = (e) => {
    pts.delete(e.pointerId)
    if (!drag || pts.size) return
    if (!drag.moved) {
      let obj = pick(e.clientX, e.clientY)
      if (obj === gift) toggle(true)
      else if (obj) use(obj)
    }
    drag = null
    hint(e)
    $('tip').hidden = true
    $('keys').hidden = true
  }
  canvas.onpointercancel = () => {
    drag = null
    pts.clear()
  }
  canvas.onpointerleave = () => {
    hit = null
    $('tip').hidden = true
  }
  canvas.onwheel = (e) => {
    if (progress === 1) {
      e.preventDefault()
      zBy(Math.exp(-e.deltaY * 0.0015))
    }
  }
  addEventListener('keydown', (e) => {
    if (surprise.active()) return
    if (e.key === 'Escape') toggle(false)
    if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return
    if (!target && (e.key === 'Enter' || e.key === ' ')) toggle(true)
    if (progress !== 1) return
    if (e.key === '+' || e.key === '=') zBy(1.2)
    if (e.key === '-') zBy(1 / 1.2)
    if (e.key === '0') reset()
    if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      let n = room.items.length
      keyIndex = (keyIndex + (['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : n - 1) + n) % n
      $('keys').hidden = false
      $('keys').textContent = room.items[keyIndex].userData.name + ' · Enter'
      canvas.tabIndex = -1
      canvas.focus({ preventScroll: true })
    }
    if ((e.key === 'Enter' || e.key === ' ') && keyIndex >= 0) use(room.items[keyIndex])
  })
  function frame(now) {
    let dt = Math.min(0.13, (now - prev) / 1000)
    prev = now
    if (!reduced) time += dt
    const last = progress
    progress = clamp(progress + Math.sign(target - progress) * dt * (reduced ? 6 : target ? 0.37 : 0.55))
    if (progress === 1 && last !== 1) {
      body.classList.add('ready')
      guideTimer = setTimeout(() => ($('guide').style.opacity = 0), 5600)
    }
    if (progress > 0.51 && last <= 0.51 && !reduced) {
      shower(innerWidth * 0.5, innerHeight * 0.57, 45)
      ping([1047, 1319, 1568])
    }
    let k = ease(0.17, 0.97, progress),
      d = 1 - Math.exp(-dt * 10)
    hover += ((hit === gift && !target && !reduced ? 1 : 0) - hover) * d
    update(progress, time, hover)
    room.update(progress, time, dt)
    if (zoom <= 1.18) tx = ty = 0
    pX += (tx - pX) * d
    pY += (ty - pY) * d
    X += (yaw - X) * d
    Y += (pitch - Y) * d
    Z += (zoom - Z) * d
    let az = 0.5 + (0.785 - 0.5) * k + X + Math.sin(time * 0.57) * 0.032 * (1 - k),
      el = 0.279 + 0.145 * k + Y
    let scale = Math.min(innerHeight / 14.15, innerWidth / 10.95),
      final = Math.min((innerHeight - (innerWidth < 700 ? 108 : 32)) / 8.66, innerWidth / 9.02)
    if (editing) scale = Math.min(innerHeight / 13.75, (innerWidth * stageX * 2) / 13.75)
    camera.zoom = T.MathUtils.lerp(scale, final, k) * Z
    let cy = editing ? 3.01 : 3.18 - 0.43 * k
    camera.position.set(
      24 * Math.cos(el) * Math.sin(az),
      cy + 24 * Math.sin(el),
      24 * Math.cos(el) * Math.cos(az),
    )
    camera.lookAt(0, cy, 0)
    const shift = editing ? 0.5 - stageX * 1.12 : 0
    camera.translateX((shift * innerWidth - pX) / camera.zoom)
    // Keep the near corner on the tabletop across phone, tablet and desktop aspect ratios.
    const bottom = innerHeight * (editing ? (innerWidth <= 780 ? 0.867 : 0.882) : 0.859)
    camera.translateY(
      ((bottom - innerHeight * 0.5 - (cy * Math.cos(el) + 4.06 * Math.sin(el)) * scale) * (1 - k)) /
        camera.zoom,
    )
    camera.translateY(pY / camera.zoom)
    camera.updateProjectionMatrix()
    const light = room.light
    sun.intensity = (1.91 - 0.23 * k) * (1 - 0.89 * k * (1 - light))
    hemi.intensity = (0.84 - 0.19 * k) * (1 - 0.78 * k * (1 - light))
    scene.environmentIntensity = 0.485 * (1 - 0.74 * k * (1 - light))
    rim.intensity = 1.14 - 0.76 * k
    if (progress < 1 || last !== 1 || now < redrawUntil) renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
    surprise.draw(renderer, dt, time)
    parlor.draw(time, progress)
    snow(reduced ? 0 : dt, time, surprise.active() ? 1 : k)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
start().catch((e) => {
  console.error(e)
  document.body.classList.add('unavailable')
  window.dispatchEvent(new Event('scene-error'))
  const fallback = document.createElement('section')
  fallback.style.cssText =
    'position:absolute;inset:12% 6%;max-width:520px;margin:auto;height:fit-content;padding:32px;background:#fff2d6;color:#184134;text-align:center;border-radius:20px;overflow-wrap:anywhere'
  const title = document.createElement('h1')
  title.textContent = initial.to ? 'For ' + initial.to : 'A gift for you'
  const msg = document.createElement('p')
  msg.textContent = initial.message
  const from = document.createElement('p')
  from.textContent = initial.from ? 'From ' + initial.from : ''
  fallback.append(title, msg, from)
  if (initial.code || initial.voucher) {
    const detail = document.createElement('div')
    detail.textContent = initial.code ? 'Redeem code · ' + initial.code : 'Good for ' + initial.voucher
    detail.style.userSelect = 'text'
    fallback.append(detail)
  }
  if (initial.url) {
    const a = document.createElement('a')
    a.href = initial.url
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.textContent = new URL(initial.url).hostname
    fallback.append(a)
  }
  const shareSheet = document.getElementById('share-sheet')
  if (receiving) {
    const tools = document.getElementById('recipient-tools')
    const row = document.createElement('div')
    row.className = 'card-menu'
    row.style.marginTop = '18px'
    row.append(tools)
    fallback.append(row)
  }
  document.body.replaceChildren(fallback, shareSheet)
})
