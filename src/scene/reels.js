import * as T from 'three'
import { clamp, ease, pi } from './model.js'
import { ribbons, cleanGift } from '../gifts.js'
import { makeSurprise, smallPresent } from './surprise.js'
import { resizeSnow, snow, ping, clickStop, shower } from './winter.js'
import { roamingCat } from './roamingCat.js'
import { paintWall } from './reelArt.js'
import { makeSlot } from './slotCabinet.js'
import { initialLine, spinLine, maxSpins, stopAngle, wheelAngle } from './reelRules.js'

export function playReels({ renderer, scene, camera, canvas, initial }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  document.title = 'Lucky Reels · A gift for you'
  const $ = (id) => document.getElementById(id)
  const controls = $('reel-controls'),
    status = $('reel-status'),
    spin = $('spin'),
    replay = $('replay')
  document.body.classList.add('reels')
  $('open').hidden = true
  controls.hidden = false
  canvas.tabIndex = 0
  canvas.setAttribute(
    'aria-label',
    'Lucky Reels. Pull the lever or press Space to spin. Match three gifts in up to four spins.',
  )
  const { root, drums, keys, arm, go, bulbs, personalize } = makeSlot(scene)
  const cat = roamingCat(scene, reduced)
  const key = new T.DirectionalLight(0xfff3dd, 1.47)
  key.position.set(-4, 7, 6)
  const edge = new T.DirectionalLight(0xffdddf, 2.1)
  edge.position.set(6, 5, -4)
  scene.add(key, edge, new T.HemisphereLight(0xfffbf4, 0xffcbcc, 0.64))
  scene.environmentIntensity = 0.56
  renderer.shadowMap.enabled = false
  const present = smallPresent(root)
  const { parcel } = present
  const surprise = makeSurprise({ present }, camera, scene.environment, reduced, initial)
  let editing = false,
    stageX = 0.5,
    span = 4,
    lastColor,
    turn,
    line,
    round,
    won,
    drag,
    time = 0,
    prev = performance.now()
  function apply(gift) {
    const data = cleanGift(gift)
    surprise.personalize(data)
    if (data.ribbon !== lastColor) {
      const color = ribbons[data.ribbon].color
      personalize(color)
      present.red.color.set(color)
      present.foil.color.set(data.ribbon === 4 ? 0xfff4ce : 0xffcb54)
      lastColor = data.ribbon
    }
    $('player').textContent = data.to ? 'For ' + data.to : data.from ? 'From ' + data.from : ''
  }
  function hint() {
    const locked = turn ? line.filter((i) => i === 0).length : 0
    status.textContent = won
      ? 'Three gifts! Your card is ready.'
      : round
        ? 'Spinning…'
        : turn === maxSpins - 1
          ? 'Last spin! Your gift is guaranteed.'
          : locked === 2
            ? 'Two gifts locked! One more to go.'
            : locked === 1
              ? 'One gift locked! Spin for two more.'
              : turn
                ? 'No match yet. Give it another spin!'
                : 'Pull the lever or spin to match three gifts.'
    spin.textContent = won ? 'Read gift' : 'Spin ' + (round ? turn : turn + 1) + ' of ' + maxSpins
    spin.disabled = !!round
    replay.hidden = !won
  }
  function reset() {
    if (surprise.active()) surprise.dismiss()
    parcel.visible = false
    turn = 0
    line = initialLine
    round = drag = null
    won = false
    arm.rotation.x = 0
    go.position.y = 0.078
    keys.forEach((k) => (k.position.y = 0.158))
    drums.forEach((d, i) => (d.rotation.x = stopAngle(line[i])))
    hint()
  }
  function pull() {
    if (editing || round || drag || surprise.active()) return
    if (won) {
      surprise.show()
      return
    }
    const result = spinLine(line, ++turn)
    let order = 0
    const wheels = drums.map((drum, i) => {
      if (turn > 1 && line[i] === 0) return null
      const n = order++
      return { from: drum.rotation.x, end: reduced ? 0.18 : 0.99 + n * 0.405, turns: 2 + n, done: false }
    })
    round = { time: 0, wheels, result, start: arm.rotation.x, tick: 0 }
    clickStop(440, 0.13)
    hint()
    canvas.focus({ preventScroll: true })
  }
  spin.onclick = pull
  replay.onclick = () => {
    reset()
    canvas.focus({ preventScroll: true })
  }
  const ray = new T.Raycaster(),
    ndc = new T.Vector2()
  function hit(e) {
    ndc.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight)
    ray.setFromCamera(ndc, camera)
    if (ray.intersectObject(arm, true).length) return 'arm'
    if (ray.intersectObject(root, true).length) return 'cabinet'
  }
  canvas.onpointerdown = (e) => {
    if (round || drag || surprise.active() || e.button !== 0) return
    const target = hit(e)
    if (!target) return
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lever: target === 'arm' && !editing && !won }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!drag) {
      canvas.style.cursor = !round && hit(e) ? 'pointer' : 'default'
      return
    }
    if (drag.id === e.pointerId && drag.lever) {
      const fraction = clamp((e.clientY - drag.y) / (camera.zoom * 3.45))
      arm.rotation.x = Math.acos(1 - fraction)
      canvas.style.cursor = 'grabbing'
    }
  }
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    if (drag?.id !== e.pointerId) return
    drag = null
    arm.rotation.x = 0
  }
  canvas.onpointerup = (e) => {
    if (e.pointerId !== drag?.id) return
    const { x, y, lever } = drag
    drag = null
    if (!lever && Math.hypot(e.clientX - x, e.clientY - y) > 15) return
    if (editing) window.dispatchEvent(new Event('preview-request'))
    else pull()
  }
  addEventListener('keydown', (e) => {
    if (
      editing ||
      surprise.active() ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.closest('button,a,input') ||
      !['Enter', ' '].includes(e.key)
    )
      return
    e.preventDefault()
    if (!e.repeat && !drag) pull()
  })
  function layout() {
    const w = innerWidth,
      h = innerHeight,
      compact = w <= 780
    const top = editing
      ? compact
        ? 12
        : 29
      : w < 720 || document.body.classList.contains('preview')
        ? 72
        : 22
    const bottom = editing
      ? compact
        ? 49
        : Math.max(85, h * 0.158)
      : h - controls.getBoundingClientRect().top + 13
    const width = editing ? 2 * w * stageX : w,
      height = Math.max(132, h - top - bottom)
    camera.zoom = Math.min(width / 6.62, height / 8.71)
    const center = 0.395
    camera.position.set(-1.32, 6.83, 24)
    camera.lookAt(center, 4, 0)
    camera.translateX(((0.5 - stageX) * w) / camera.zoom)
    camera.translateY((top - bottom) / 2 / camera.zoom)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    span = clamp((width / camera.zoom) * 0.47 - 1.42, 1.65, 5.25)
    const base = height / 2 + top + 4.18 * camera.zoom
    paintWall($('weather'), stageX * w, clamp((base - 0.67 * camera.zoom) / h, 0.5, 0.87))
  }
  function resize() {
    const w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, 2200 / Math.max(w, h)))
    renderer.setSize(w, h, false)
    Object.assign(camera, { top: h / 2, bottom: -h / 2, left: -w / 2, right: w / 2 })
    resizeSnow()
    layout()
  }
  window.winterScene = {
    letter() {
      surprise.show(true)
    },
    configure(gift, mode, x) {
      const was = editing
      editing = mode === 'edit'
      const nextX = editing ? x : 0.5
      const moved = stageX !== nextX
      stageX = nextX
      document.body.classList.toggle('editing', editing)
      document.body.classList.toggle('preview', mode === 'preview')
      apply(gift)
      if (was !== editing) {
        reset()
        if (!editing) canvas.focus({ preventScroll: true })
      }
      if (was !== editing || moved) layout()
    },
    unwrap() {
      canvas.focus({ preventScroll: true })
    },
  }
  function advance(dt) {
    bulbs.forEach((b, i) => {
      b.material.emissiveIntensity = reduced
        ? 0.7
        : 0.74 + 0.65 * Math.sin(time * (round ? 15 : 3) - i * 0.93)
    })
    if (!round) return
    const r = round
    const t = (r.time += dt)
    const rotation = r.start + (1.65 - r.start) * ease(0, 0.154, t)
    arm.rotation.x = reduced
      ? 0
      : rotation * (1 - ease(0.18, 0.537, t)) - 0.059 * Math.sin(pi * ease(0.537, 0.735, t))
    go.position.y = 0.078 - (reduced ? 0 : 0.092 * (1 - ease(0.105, 0.32, t)))
    keys[turn - 1].position.y = 0.158 - (reduced ? 0 : 0.085 * (1 - ease(0.2, 0.48, t)))
    const elapsed = t - (reduced ? 0 : 0.145)
    let moving = false
    r.wheels.forEach((wheel, i) => {
      if (!wheel || wheel.done) return
      const progress = clamp(elapsed / wheel.end)
      if (!reduced || progress === 1)
        drums[i].rotation.x = wheelAngle(wheel.from, r.result[i], wheel.turns, progress)
      if (progress === 1) {
        wheel.done = true
        clickStop(388 + i * 70, 0.127)
        if (r.result[i] === 0) ping([659 + i * 165], 0.038)
      } else moving = true
    })

    if (moving) {
      if (elapsed > r.tick) {
        r.tick = elapsed + 0.072
        clickStop(927, 0.023)
      }
      return
    }
    if (!r.finish) {
      line = r.result
      if (!line.every((i) => i === 0)) {
        round = null
        hint()
        return
      }
      r.finish = t
      status.textContent = 'Three gifts! Here comes your surprise…'
      ping([659, 831, 988, 1319], 0.049)
      if (!reduced) shower(innerWidth * 0.5, innerHeight * 0.42, 68)
    }
    const p = reduced ? 1 : clamp((t - r.finish) / 1.04)
    const out = ease(0.135, 0.802, p)
    parcel.visible = p > 0.13
    parcel.scale.setScalar(0.23 + out * 1.25)
    parcel.position.set(0, 1.787 - out * 0.6 + Math.sin(pi * out) * 0.48, 1.88 + 1.16 * out)
    parcel.rotation.y = 0.19 + Math.sin(pi * out) * 0.6
    if (p === 1) {
      round = null
      won = true
      hint()
      surprise.show()
    }
  }
  function frame(now) {
    const dt = Math.min(0.1, (now - prev) / 1000)
    prev = now
    if (!surprise.active()) {
      if (!reduced) time += dt
      cat(dt, camera, span)
      advance(dt)
    }
    renderer.render(scene, camera)
    surprise.draw(renderer, dt, time)
    snow(reduced ? 0 : dt, time, 1)
    requestAnimationFrame(frame)
  }
  apply(initial)
  reset()
  resize()
  new ResizeObserver(layout).observe(controls)
  addEventListener('resize', resize)
  window.dispatchEvent(new Event('scene-ready'))
  if (!editing) canvas.focus({ preventScroll: true })
  requestAnimationFrame(frame)
}
