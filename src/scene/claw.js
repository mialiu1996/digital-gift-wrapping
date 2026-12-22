import * as T from 'three'
import { clamp, ease, group, pi, TAU, V, mesh } from './model.js'
import { makeSurprise, smallPresent } from './surprise.js'
import { bedHeight, bounds, missLimit, nearestPrize, planGrab, travel } from './grip.js'
import { roamingCat } from './roamingCat.js'
import { names, makeToy } from './plush.js'
import { machine, buildClaw } from './cabinet.js'
import { resizeSnow, snow, ping, shower } from './winter.js'
import { ribbons, cleanGift } from '../gifts.js'

const directions = { Left: [-1, 0], Right: [1, 0], Up: [0, -1], Down: [0, 1] }
const mix = T.MathUtils.lerp
const $ = (id) => document.getElementById(id)
export function playClaw({ renderer, scene, camera, canvas, initial }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  document.title = 'Lucky Claw · A gift for you'
  const body = document.body
  body.classList.add('machine')
  $('open').hidden = true
  $('arcade-controls').hidden = false
  canvas.setAttribute('aria-label', 'Claw machine. Use the arrow keys to aim and Space to grab the gift box.')
  const status = $('aim-status'),
    grab = $('drop'),
    restart = $('restart')
  const cabinet = machine(scene)
  const { root, stick, lever, button, cap, coin, chute, lamps, counter } = cabinet
  const claw = buildClaw(root)
  const cat = roamingCat(scene, reduced, { claw: true })
  const key = new T.DirectionalLight(0xfffaff, 1.63)
  key.position.set(-4, 9, 7)
  key.castShadow = true
  key.target.position.set(0, 4, 0)
  Object.assign(key.shadow.camera, { left: -5, right: 5, bottom: -5, top: 5, near: 0.1, far: 23 })
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.bias = -0.00032
  key.shadow.normalBias = 0.014
  const edge = new T.DirectionalLight(0xbde2ff, 1.43)
  edge.position.set(6, 5, -4)
  const inside = new T.PointLight(0xfff4e3, 3.8, 6)
  inside.position.set(0, 6.92, 1.25)
  scene.add(key, key.target, edge, inside, new T.HemisphereLight(0xfffaff, 0xded6ff, 0.82))
  scene.environmentIntensity = 0.57
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const present = smallPresent(root)
  present.parcel.position.set(0, -0.402, 0)
  present.parcel.rotation.y = 0.132
  present.parcel.scale.setScalar(1.37)
  const surprise = makeSurprise({ present }, camera, scene.environment, reduced, initial)
  const toys = names.map((name, i) => {
    const row = Math.floor(i / 3),
      col = i % 3
    const z = (row - 1) * 1.036
    const rest = V(
      (col - 1) * 1.366,
      bedHeight(z) + [0.038, -0.048, -0.018, 0.044, 0.002, -0.054, -0.02, 0, 0.053][i],
      z,
    )
    const holder = group(root)
    const model = name === 'Gift box' ? present.parcel : makeToy(holder, name)
    if (model === present.parcel) holder.add(model)
    if (model !== present.parcel)
      model.rotation.z = [0.134, -0.156, -0.216, -0.165, 0.098, -0.103, 0.127, 0, -0.096][i]
    holder.position.copy(rest)
    return { holder, rest, name, won: false }
  })
  const gift = toys.find((toy) => toy.holder === present.parcel.parent)
  const idle = 6.298
  // Project the cable and reticle through the glass, including over tall plush toys.
  const marker = group(root)
  function guide(geometry, color, order) {
    const material = new T.MeshBasicMaterial({
      color,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: T.DoubleSide,
    })
    const part = mesh(marker, geometry, material)
    part.castShadow = part.receiveShadow = false
    part.renderOrder = order
    return part
  }
  const outline = guide(new T.RingGeometry(0.196, 0.286, 48), 0x212850, 8)
  outline.material.opacity = 0.66
  const halo = guide(new T.RingGeometry(0.218, 0.265, 48), 0xffffff, 9)
  const bullseye = guide(new T.CircleGeometry(0.051, 24), 0xfb2774, 10)
  const line = guide(new T.PlaneGeometry(0.018, 1), 0xfff8ec, 7)
  line.material.opacity = 0.72
  const ticks = []
  for (let i = 0; i < 4; i++) {
    const tick = guide(new T.PlaneGeometry(0.04, 0.137), 0xff4692, 10)
    tick.rotation.z = (i * pi) / 2
    tick.position.set(-Math.sin(tick.rotation.z) * 0.283, Math.cos(tick.rotation.z) * 0.283, 0)
    ticks.push(tick)
  }
  let editing = false,
    stageX = 0.5,
    attempt = 1,
    round = null,
    lastPrize = null,
    gameOver = false,
    prev = performance.now(),
    time = 0,
    dx = 0,
    dz = 0,
    dragging = null,
    held = null,
    lastAim = '',
    feedback = '',
    sway = 0
  const pos = V(0, idle, 0),
    goal = V(),
    velocity = V(),
    ray = new T.Raycaster(),
    ndc = new T.Vector2()
  const controls = [...document.querySelectorAll('#arcade-controls button')]
  const assisted = () => attempt > missLimit && !gameOver
  const canAim = () => !editing && !round && !gameOver && !assisted() && !surprise.active()
  function apply(gift) {
    const data = cleanGift(gift)
    surprise.personalize(data)
    present.red.color.set(ribbons[data.ribbon].color).lerp(new T.Color(ribbons[data.ribbon].shine), 0.35)
    present.foil.color.set(data.ribbon === 4 ? 0xfff3dc : 0xffca4c)
    $('player').textContent = data.to ? 'For ' + data.to : data.from ? 'From ' + data.from : ''
  }
  function hint(text = '') {
    feedback = text
    status.textContent =
      text ||
      (gameOver
        ? 'Gift won! Open the prize door to read it again.'
        : assisted()
          ? 'Gift locked in! Press Grab to win.'
          : 'Drag to aim or use the arrows. Center on the gift!')
    $('play-count').textContent = gameOver
      ? 'Won'
      : assisted()
        ? 'Bonus'
        : 'Try ' + attempt + ' / ' + (missLimit + 1)
    $('arcade-controls').classList.toggle('bonus', assisted() || gameOver)
    const label = gameOver ? 'Read gift' : 'Grab'
    grab.setAttribute('aria-label', label)
    $('drop-label').textContent = label
    for (const b of controls) b.disabled = !!round || ((gameOver || assisted()) && !!b.dataset.move)
    restart.hidden = !gameOver
  }
  function reset() {
    round = null
    dragging = held = lastPrize = null
    gameOver = false
    attempt = 1
    counter(attempt)
    for (const toy of toys) {
      toy.won = false
      toy.holder.visible = true
      toy.holder.position.copy(toy.rest)
      toy.holder.scale.setScalar(1)
      toy.holder.rotation.set(0, 0, 0)
    }
    pos.set(editing ? 0 : -0.74, idle, editing ? 0 : -0.24)
    goal.copy(pos)
    velocity.set(0, 0, 0)
    sway = dx = dz = 0
    lastAim = ''
    cap.position.y = 0.085
    if (surprise.active()) surprise.dismiss()
    renderer.shadowMap.needsUpdate = true
    hint()
  }
  function aim(x, z) {
    if (!canAim()) return
    goal.x = clamp(x, -bounds.x, bounds.x)
    goal.z = clamp(z, -bounds.z, bounds.z)
    if (feedback) hint()
  }
  function nudge(dir, amount = 0.19) {
    const [x, z] = directions[dir]
    aim(goal.x + x * amount, goal.z + z * amount)
  }
  function drop() {
    if (round || editing || surprise.active()) return
    if (gameOver) {
      surprise.show()
      return
    }
    const speed = Math.hypot(velocity.x, velocity.z)
    const grabPlan = planGrab(toys, gift, pos, speed, attempt - 1)
    round = { ...grabPlan, time: 0, from: pos.clone(), speed, initialSway: sway }
    dragging = held = null
    velocity.set(0, 0, 0)
    $('aimed').textContent = ''
    lastAim = ''
    hint(grabPlan.assisted ? 'Lining up the gift…' : 'Claw descending…')
    ping([494], 0.035)
  }
  function nextPlay(text) {
    round = null
    counter(++attempt)
    if (assisted()) {
      goal.copy(gift.rest)
      hint()
      ping([659, 831, 988], 0.038)
    } else {
      goal.set(-1.28, idle, 1.04)
      hint(text)
    }
  }
  function collect(toy) {
    if (lastPrize) lastPrize.holder.visible = false
    lastPrize = toy
    toy.won = true
    if (toy === gift) {
      round = null
      gameOver = true
      goal.copy(pos)
      hint()
      surprise.show()
    } else {
      ping([659, 784, 1047, 1319])
      const point = toy.holder.getWorldPosition(V()).project(camera)
      if (!reduced) shower(((point.x + 1) * innerWidth) / 2, ((1 - point.y) * innerHeight) / 2, 53)
      nextPlay(toy.name + ' caught! Aim for the wrapped gift.')
    }
  }

  function resize() {
    let w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, 2100 / Math.max(w, h)))
    renderer.setSize(w, h, false)
    Object.assign(camera, { top: h / 2, bottom: -h / 2, left: -w / 2, right: w / 2 })
    resizeSnow()
  }
  function layout() {
    const w = innerWidth,
      h = innerHeight,
      compact = w <= 780
    const top = editing ? (compact ? 38 : 45) : w < 670 ? 69 : 12
    const bottom = editing
      ? compact
        ? 46
        : Math.max(64, h * 0.164)
      : Math.min(21, h * 0.028) +
        $('arcade-controls').offsetHeight +
        Math.max(18, innerHeight - $('arcade-controls').getBoundingClientRect().bottom)
    const height = Math.max(150, h - top - bottom)
    camera.zoom = Math.min(height / 9.39, (editing ? w * stageX * 2 : w) / 5.52)
    const yaw = editing ? -0.209 + Math.sin(time * 0.49) * 0.082 : -0.093
    const angle = 0.119
    camera.position.set(Math.sin(yaw) * 26, 4.38 + 26 * Math.tan(angle), 26 * Math.cos(yaw))
    camera.lookAt(0, 4.38, 0)
    camera.translateX(((0.5 - stageX) * w) / camera.zoom)
    camera.translateY((top - bottom) / 2 / camera.zoom)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  // Match a touch to an actual x/z position on the sloping prize bed. Tapping the
  // side of a prize can miss. No object selection or wrapping at the travel stops.
  const bed = new T.Plane(V(0, 1, 0.811 / 1.036), -bedHeight(0)).normalize()
  const touch = V()
  function project(e) {
    ndc.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight)
    ray.setFromCamera(ndc, camera)
    return ray.ray.intersectPlane(bed, touch)
  }
  function pick(e) {
    const point = project(e)
    if (editing) return ray.intersectObject(root, true).length ? 'preview' : null
    if (!gameOver && !assisted() && ray.intersectObject(stick, true).length) return 'stick'
    if (ray.intersectObject(button, true).length) return 'drop'
    if (ray.intersectObject(coin, true).length) return 'coin'
    if (gameOver && ray.intersectObject(chute, true).length) return 'door'
    if (!gameOver && point && Math.abs(point.x) < 2.06 && Math.abs(point.z) < 1.76) return 'glass'
    return null
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || round || dragging) return
    const target = pick(e)
    if (!target) return
    canvas.setPointerCapture(e.pointerId)
    dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, target, stickX: 0, stickZ: 0 }
    if (target === 'glass') aim(touch.x, touch.z)
  }
  canvas.onpointermove = (e) => {
    if (!dragging) {
      if (e.pointerType !== 'touch') {
        const target = pick(e)
        canvas.style.cursor = round
          ? 'wait'
          : target === 'stick'
            ? 'grab'
            : target === 'glass' && !assisted()
              ? 'crosshair'
              : target
                ? 'pointer'
                : 'default'
      }
      return
    }
    if (dragging.id !== e.pointerId) return
    if (dragging.target === 'glass' && project(e)) aim(touch.x, touch.z)
    if (dragging.target === 'stick') {
      const x = e.clientX - dragging.x,
        z = e.clientY - dragging.y
      const scale = Math.max(26, camera.zoom * 0.51, Math.hypot(x, z))
      dragging.stickX = x / scale
      dragging.stickZ = z / scale
      canvas.style.cursor = 'grabbing'
    }
  }
  canvas.onpointercancel = canvas.onlostpointercapture = () => {
    dragging = null
  }
  canvas.onpointerup = (e) => {
    if (!dragging || e.pointerId !== dragging.id) return
    const { target, x, y } = dragging
    dragging = null
    if (Math.hypot(e.clientX - x, e.clientY - y) > 12) return
    canvas.focus({ preventScroll: true })
    if (target === 'preview') return window.dispatchEvent(new Event('preview-request'))
    if (target === 'drop' || target === 'door' || (target === 'glass' && assisted())) return drop()
    if (target === 'coin' && !gameOver) {
      ping([988, 1319, 1568])
      if (!assisted()) hint('Free play · Win the gift within four grabs.')
    }
    if (target === 'stick' && canAim()) hint('Hold and drag the joystick to steer.')
  }
  addEventListener('keydown', (e) => {
    if (editing || surprise.active() || e.altKey || e.ctrlKey || e.metaKey) return
    const dir = e.key.replace(/^Arrow/, '')
    if (Object.hasOwn(directions, dir)) {
      e.preventDefault()
      canvas.focus({ preventScroll: true })
      if (!e.repeat && canAim()) {
        nudge(dir)
        held = { dir, key: e.key, elapsed: 0 }
      }
    }
    if ((e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'BUTTON') {
      e.preventDefault()
      if (!e.repeat) drop()
    }
  })
  addEventListener('keyup', (e) => {
    if (held?.key === e.key) held = null
  })
  addEventListener('blur', () => {
    held = dragging = null
  })
  canvas.tabIndex = 0
  for (const b of controls) {
    const dir = b.dataset.move
    if (!dir) continue
    b.onpointerdown = (e) => {
      if (!canAim() || e.button !== 0) return
      b.setPointerCapture(e.pointerId)
      held = { dir, id: e.pointerId, elapsed: 0 }
      nudge(dir)
    }
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        (e) => {
          if (held?.id === e.pointerId) held = null
        }
    b.onclick = (e) => {
      if (e.detail === 0) nudge(dir)
      canvas.focus({ preventScroll: true })
    }
  }
  grab.onclick = () => {
    canvas.focus({ preventScroll: true })
    drop()
  }
  restart.onclick = () => {
    reset()
    canvas.focus({ preventScroll: true })
  }

  window.winterScene = {
    letter() {
      surprise.show(true)
    },
    configure(gift, mode, x) {
      const was = editing
      editing = mode === 'edit'
      stageX = editing ? x : 0.5
      body.classList.toggle('editing', editing)
      body.classList.toggle('preview', mode === 'preview')
      apply(gift)
      if (editing && !was) reset()
      if (!editing && was) {
        reset()
        canvas.focus({ preventScroll: true })
      }
    },
    unwrap() {
      canvas.focus({ preventScroll: true })
    },
  }
  function steer(dt) {
    if (held && canAim()) {
      held.elapsed += dt
      if (held.elapsed > 0.23) nudge(held.dir, dt * 1.72)
    }
    const stick = dragging?.target === 'stick' ? dragging : null
    if (stick) aim(goal.x + stick.stickX * dt * 1.94, goal.z + stick.stickZ * dt * 1.94)
    for (const axis of ['x', 'z']) {
      ;[pos[axis], velocity[axis]] = travel(pos[axis], velocity[axis], goal[axis], dt)
    }
    pos.y = idle
    const speed = Math.hypot(velocity.x, velocity.z)
    const damp = 1 - Math.exp(-dt * 12)
    dx += ((stick ? stick.stickX : clamp(velocity.x / 1.45, -1, 1)) * 0.51 - dx) * damp
    dz += ((stick ? stick.stickZ : clamp(velocity.z / 1.45, -1, 1)) * 0.51 - dz) * damp
    sway += ((reduced ? 0 : clamp(-velocity.x * 0.074, -0.2, 0.2)) - sway) * (1 - Math.exp(-dt * 6))
    if (speed > 0.005 || Math.abs(sway) > 0.002) renderer.shadowMap.needsUpdate = true
    if (editing || gameOver) return
    const near = nearestPrize(toys, pos.x, pos.z)
    const locked = assisted() && near.toy === gift && near.distance < 0.05
    const label = near.distance > 0.5 ? 'Between prizes' : near.toy.name + (speed > 0.5 ? ' · moving' : '')
    if (label !== lastAim) {
      lastAim = label
      $('aimed').textContent = label
    }
    // A sight and a fine vertical thread show the actual drop axis, not a snapped target.
    const y = bedHeight(pos.z)
    marker.position.set(pos.x, y, pos.z)
    const gap = Math.max(0.1, idle - 0.86 - y - 0.31)
    line.scale.y = gap
    line.position.y = 0.31 + gap / 2
    const color = locked ? 0x58ffdc : 0xff3983
    for (const part of [...ticks, bullseye]) part.material.color.setHex(color)
    halo.material.opacity = 0.93 + 0.07 * Math.sin(time * 5)
  }
  function advance(dt) {
    let closed = 0,
      tilt = 0
    if (!round) {
      steer(dt)
      tilt = sway
    } else {
      const r = round,
        { toy, from, outcome } = r
      const t = (r.time += dt * (reduced ? 4 : 1))
      const slipping = outcome === 'slip',
        miss = outcome === 'miss',
        caught = outcome === 'catch'
      const align = ease(0, r.assisted ? 0.46 : 0.19, t)
      const down = ease(0.46, 1.08, t),
        up = ease(1.34, 2.1, t)
      const carry = caught ? ease(2.12, 2.99, t) : 0
      const release = caught
        ? ease(2.99, 3.21, t)
        : slipping
          ? ease(r.slipAt - 0.07, r.slipAt + 0.16, t)
          : ease(1.71, 2.09, t)
      const low = miss ? bedHeight(r.z) + 0.49 : toy.rest.y + 0.56
      pos.set(
        mix(mix(from.x, r.x, align), -1.28, carry),
        mix(idle, low, down * (1 - up)),
        mix(mix(from.z, r.z, align), 1.3, carry),
      )
      cap.position.y = 0.085 - 0.077 * (1 - ease(0.08, 0.38, t))
      closed = ease(1.02, 1.35, t) * (1 - release) * (miss ? 1.12 : slipping ? 0.7 : 0.91)
      if (t >= 1.12 && !r.pinched) {
        ping([miss ? 294 : 784], 0.032)
        r.pinched = true
        status.textContent = miss ? 'Nothing in the claw…' : 'Lifting the ' + toy.name.toLowerCase() + '…'
      }
      tilt = reduced ? 0 : r.initialSway * Math.exp(-t * 3) * Math.cos(t * 9) + Math.sin(carry * TAU) * 0.129
      if (!miss && t >= 1.34) {
        const hold = toy.holder,
          rest = toy.rest
        const pinch = ease(1.34, 1.74, t)
        const angle = clamp((r.x - rest.x) * 0.84, -0.32, 0.32)
        hold.rotation.z = reduced ? 0 : tilt * 1.52 + angle * pinch * (1 - carry)
        hold.position.set(mix(rest.x, pos.x, pinch) + tilt * 0.46, pos.y - 0.56, mix(rest.z, pos.z, pinch))
        if (slipping && t >= r.slipAt) {
          // Release at a fixed point in the lift so a slow frame can't skip the fall.
          const h = (idle - low) * ease(1.34, 2.1, r.slipAt)
          const elapsed = t - r.slipAt,
            duration = Math.sqrt((2 * h) / 17)
          const fall = clamp(elapsed / duration),
            bounce = clamp((elapsed - duration) / 0.23)
          const grip = ease(1.34, 1.74, r.slipAt) * (1 - fall)
          const kick = reduced ? 0 : Math.sin(bounce * pi)
          hold.position.set(
            mix(rest.x, r.x, grip),
            rest.y + h * (1 - fall * fall) + kick * 0.082,
            mix(rest.z, r.z, grip),
          )
          hold.rotation.z = reduced ? 0 : (angle + 0.13) * (1 - fall) - kick * 0.09
          if (!r.slipped) {
            status.textContent = 'It slipped!'
            ping([523, 349], 0.033)
            r.slipped = true
          }
          if (bounce === 1) r.landed = true
        } else if (caught) {
          const fall = clamp((t - 3.1) / 0.56) ** 2
          const bounce = clamp((t - 3.66) / 0.38)
          const targetY = 1.031 + (reduced ? 0 : Math.sin(bounce * pi) * 0.155)
          hold.position.y = mix(pos.y - 0.56, targetY, fall)
          hold.position.z = mix(pos.z, 2.35, ease(3.43, 3.699, t))
          hold.scale.setScalar(1 - 0.245 * ease(3.245, 3.656, t))
          if (t > 3.32 && lastPrize) lastPrize.holder.visible = false
          if (t >= 4.04) collect(toy)
        }
      }
      if ((miss && t > 2.12) || (slipping && r.landed && t > 2.12)) {
        if (toy) {
          toy.holder.position.copy(toy.rest)
          toy.holder.rotation.z = 0
        }
        sway = 0
        ping([392, 294], 0.028)
        nextPlay(
          miss
            ? 'Missed! Center the ring on the box.'
            : r.speed > 0.7
              ? 'It slipped! Let the claw settle first.'
              : 'It slipped! Aim closer to the center.',
        )
      }
      dx *= Math.exp(-dt * 10)
      dz *= Math.exp(-dt * 10)
      renderer.shadowMap.needsUpdate = true
    }
    claw(pos.x, pos.z, pos.y, closed, tilt)
    marker.visible = !editing && !round && !gameOver
    lever.rotation.z = -dx
    lever.rotation.x = dz
    lamps.forEach((lamp, i) => (lamp.scale.y = 0.043 + 0.014 * Math.sin(time * (round ? 12 : 3) + i * 0.68)))
  }

  function frame(now) {
    const dt = Math.min(0.11, (now - prev) / 1000)
    prev = now
    if (!reduced) time += dt
    layout()
    if (!surprise.active()) {
      cat(dt, camera, stageX, round?.outcome === 'catch' || gameOver)
      advance(dt)
    }
    renderer.render(scene, camera)
    surprise.draw(renderer, dt, time)
    snow(reduced ? 0 : dt, time, 1)
    requestAnimationFrame(frame)
  }
  resize()
  addEventListener('resize', resize)
  apply(initial)
  reset()
  window.dispatchEvent(new Event('scene-ready'))
  if (!editing) canvas.focus({ preventScroll: true })
  requestAnimationFrame(frame)
}
