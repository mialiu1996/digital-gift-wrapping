import * as T from 'three'
import { clamp, ease, group, pi, TAU, V, mesh, box } from './model.js'
import { makeSurprise, smallPresent } from './surprise.js'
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
    const rest = V(
      (col - 1) * 1.366,
      4.628 - 0.811 * row + [0.038, -0.048, -0.018, 0.044, 0.002, -0.054, -0.02, 0, 0.053][i],
      (row - 1) * 1.036,
    )
    const holder = group(root)
    const model = name === 'Gift box' ? present.parcel : makeToy(holder, name)
    if (model === present.parcel) holder.add(model)
    if (model !== present.parcel)
      model.rotation.z = [0.134, -0.156, -0.216, -0.165, 0.098, -0.103, 0.127, 0, -0.096][i]
    holder.position.copy(rest)
    return { holder, rest, name, won: false }
  })
  const marker = group(root)
  const pointer = mesh(
    marker,
    new T.ConeGeometry(0.124, 0.18, 4),
    new T.MeshBasicMaterial({ color: 0xfb3578 }),
  )
  pointer.rotation.z = pi
  pointer.rotation.y = pi / 4
  const border = mesh(
    marker,
    new T.ConeGeometry(0.166, 0.23, 4),
    new T.MeshBasicMaterial({ color: 0xfffaff }),
    0,
    -0.002,
    -0.043,
  )
  border.rotation.copy(pointer.rotation)
  const line = box(
    marker,
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.66 }),
    0,
    0.18,
    0,
    0.014,
    1,
    0.014,
  )
  marker.traverse((m) => {
    m.castShadow = false
    m.receiveShadow = false
  })
  const start = 4
  let selected = start,
    editing = false,
    stageX = 0.5,
    attempt = 1,
    round = null,
    lastPrize = null,
    gameOver = false,
    prev = performance.now(),
    time = 0,
    dx = 0,
    dz = 0
  const pos = V(0, 6.298, 0),
    ray = new T.Raycaster(),
    ndc = new T.Vector2()

  const controls = [...document.querySelectorAll('#arcade-controls button')]
  function apply(gift) {
    const data = cleanGift(gift)
    surprise.personalize(data)
    present.red.color.set(ribbons[data.ribbon].color).lerp(new T.Color(ribbons[data.ribbon].shine), 0.35)
    present.foil.color.set(data.ribbon === 4 ? 0xfff3dc : 0xffca4c)
    $('player').textContent = data.to ? 'For ' + data.to : data.from ? 'From ' + data.from : ''
  }
  function hint(text) {
    status.textContent =
      text ||
      (gameOver ? 'Gift won! Tap the prize door to read it again.' : 'Tap a prize to aim, then press Grab.')
    $('aimed').textContent = toys[selected].name
    grab.setAttribute('aria-label', gameOver ? 'Read gift' : 'Grab ' + toys[selected].name)
    $('drop-label').textContent = gameOver ? 'Read gift' : 'Grab'
    for (let b of controls) b.disabled = !!round || (gameOver && b.dataset.move !== undefined)
    restart.hidden = !(lastPrize || gameOver)
  }
  function reset() {
    round = null
    gameOver = false
    attempt = 1
    selected = start
    lastPrize = null
    counter(attempt)
    for (let toy of toys) {
      toy.won = false
      toy.holder.visible = true
      toy.holder.position.copy(toy.rest)
      toy.holder.scale.setScalar(1)
      toy.holder.rotation.set(0, 0, 0)
    }
    pos.set(0, 6.298, 0)
    dx = dz = 0
    cap.position.y = 0.085
    if (surprise.active()) surprise.dismiss()
    renderer.shadowMap.needsUpdate = true
    hint()
  }
  function aim(i) {
    if (round || gameOver || toys[i].won) return
    dx = Math.sign((i % 3) - (selected % 3)) * 0.51
    dz = Math.sign(Math.floor(i / 3) - Math.floor(selected / 3)) * 0.51
    selected = i
    ping([392 + i * 26], 0.039)
    hint(toys[i].name + ' selected. Press Grab!')
  }
  function move(dir) {
    if (round || gameOver) return
    const [x, z] = directions[dir]
    let col = selected % 3,
      row = Math.floor(selected / 3)
    // Continue along the same axis, skipping prizes already collected.
    for (let k = 1; k <= 2; k++) {
      const next = ((row + z * k + 3) % 3) * 3 + ((col + x * k + 3) % 3)
      if (!toys[next].won) return aim(next)
    }
    const step = x || z
    for (let k = 1; k <= 9; k++) {
      const next = (selected + step * k + 9) % 9
      if (!toys[next].won) return aim(next)
    }
  }
  function drop() {
    if (round || editing || surprise.active()) return
    if (gameOver) {
      surprise.show()
      return
    }
    const toy = toys[selected]
    round = { time: 0, from: pos.clone(), toy }
    hint('Catching ' + toy.name.toLowerCase() + '…')
    ping([494, 659], 0.05)
  }
  function collect(toy) {
    if (lastPrize) lastPrize.holder.visible = false
    lastPrize = toy
    toy.won = true
    round = null
    gameOver = toy.holder === present.parcel.parent
    if (gameOver) {
      hint()
      surprise.show()
    } else {
      selected = toys.findIndex((t, i) => !t.won && i > selected)
      if (selected < 0) selected = toys.findIndex((t) => !t.won)
      counter(++attempt)
      hint(toy.name + ' caught! Now try the gift box.')
      ping([659, 784, 1047, 1319])
      const point = toy.holder.getWorldPosition(V()).project(camera)
      if (!reduced) shower(((point.x + 1) * innerWidth) / 2, ((1 - point.y) * innerHeight) / 2, 53)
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
      : $('arcade-controls').offsetHeight +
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
  let dragging = null
  function pick(e) {
    ndc.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight)
    ray.setFromCamera(ndc, camera)
    if (editing) return ray.intersectObject(root, true).length ? 'preview' : null
    for (let [o, id] of [
      [stick, 'stick'],
      [button, 'drop'],
      [coin, 'coin'],
      [chute, 'door'],
    ]) {
      if (ray.intersectObject(o, true).length) return id
    }
    const hits = ray.intersectObjects(
      toys.filter((o) => !o.won).map((o) => o.holder),
      true,
    )
    if (!hits.length) return null
    let item = hits[0].object
    while (item && item.parent !== root) item = item.parent
    return toys.findIndex((t) => t.holder === item)
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || round || dragging) return
    const target = pick(e)
    if (target === null) return
    canvas.setPointerCapture(e.pointerId)
    dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, target }
  }
  canvas.onpointermove = (e) => {
    if (!dragging) {
      if (e.pointerType !== 'touch')
        canvas.style.cursor = round ? 'wait' : pick(e) !== null ? 'pointer' : 'default'
      return
    }
    if (dragging.id !== e.pointerId || dragging.target !== 'stick') return
    const x = e.clientX - dragging.x,
      y = e.clientY - dragging.y
    if (Math.hypot(x, y) > Math.max(16, camera.zoom * 0.37)) {
      move(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'Left' : 'Right') : y < 0 ? 'Up' : 'Down')
      dragging.x = e.clientX
      dragging.y = e.clientY
      dragging.moved = true
    }
  }
  canvas.onpointercancel = () => {
    dragging = null
  }
  canvas.onpointerup = (e) => {
    if (!dragging || e.pointerId !== dragging.id) return
    const { target, moved, x, y } = dragging
    dragging = null
    if (moved || Math.hypot(e.clientX - x, e.clientY - y) > 12) return
    canvas.focus({ preventScroll: true })
    if (target === 'preview') return window.dispatchEvent(new Event('preview-request'))
    if (target === 'drop' || (target === 'door' && gameOver)) return drop()
    if (!gameOver && target === 'coin') {
      ping([988, 1319, 1568])
      hint('Free play · Unlimited tries')
      return
    }
    if (target === 'stick') return move('Right')
    if (!gameOver && typeof target === 'number' && target >= 0) {
      if (selected === target) drop()
      else aim(target)
    }
  }
  addEventListener('keydown', (e) => {
    if (editing || surprise.active() || e.altKey || e.metaKey || e.ctrlKey) return
    const direction = e.key.replace(/^Arrow/, '')
    if (Object.hasOwn(directions, direction)) {
      e.preventDefault()
      canvas.focus()
      move(direction)
    }
    if ((e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'BUTTON') {
      e.preventDefault()
      if (!e.repeat) drop()
    }
  })
  canvas.tabIndex = 0
  for (const button of controls)
    if (button.dataset.move)
      button.onclick = () => {
        move(button.dataset.move)
        canvas.focus({ preventScroll: true })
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
      if (!editing && was) canvas.focus({ preventScroll: true })
    },
    unwrap() {
      canvas.focus({ preventScroll: true })
    },
  }
  function advance(dt) {
    const idle = 6.298
    let closed = 0,
      tilt = 0
    const { rest } = toys[selected]
    if (!round) {
      const damping = 1 - Math.exp(-dt * 9)
      const vx = rest.x - pos.x
      pos.x += vx * damping
      pos.z += (rest.z - pos.z) * damping
      pos.y = mix(pos.y, idle, damping)
      tilt = clamp(vx * 0.09, -0.17, 0.17)
      if (Math.abs(vx) + Math.abs(pos.z - rest.z) > 0.003) renderer.shadowMap.needsUpdate = true
    } else {
      // Align, lower and pinch before lifting. The trolley moves only after
      // the prize clears the pile. Gravity takes over at the open jaws.
      const r = round,
        { toy, from } = r
      const t = (r.time += dt * (reduced ? 4 : 1))
      const align = ease(0, 0.37, t),
        down = ease(0.37, 1.1, t),
        up = ease(1.38, 2.1, t)
      const carry = ease(2.12, 2.97, t),
        release = ease(2.97, 3.2, t)
      const low = rest.y + 0.56
      pos.set(
        mix(mix(from.x, rest.x, align), -1.28, carry),
        mix(idle, low, down * (1 - up)),
        mix(mix(from.z, rest.z, align), 1.3, carry),
      )
      cap.position.y = 0.085 - 0.077 * (1 - ease(0.08, 0.38, t))
      closed = ease(1.04, 1.39, t) * (1 - release)
      if (t >= 1.15 && !r.caught) {
        ping([784, 988])
        r.caught = true
      }
      tilt = reduced ? 0 : Math.sin(carry * TAU) * 0.129
      const hold = toy.holder
      hold.rotation.z = tilt * 1.52
      const fall = clamp((t - 3.1) / 0.56) ** 2
      const bounce = clamp((t - 3.66) / 0.38)
      const targetY = 1.031 + (reduced ? 0 : Math.sin(bounce * pi) * 0.155)
      hold.position.set(
        pos.x + tilt * 0.46,
        mix(pos.y - 0.56, targetY, fall),
        mix(pos.z, 2.35, ease(3.43, 3.699, t)),
      )
      if (t < 1.38) hold.position.copy(rest)
      hold.scale.setScalar(1 - 0.245 * ease(3.245, 3.656, t))
      if (t > 3.32 && lastPrize) lastPrize.holder.visible = false
      if (t >= 4.03) collect(toy)
      renderer.shadowMap.needsUpdate = true
    }
    claw(pos.x, pos.z, pos.y, closed, tilt)
    marker.visible = !editing && !round && !gameOver
    const gap = pos.y - 0.96 - (rest.y + 0.745)
    marker.position.set(rest.x, rest.y + 0.735 + 0.03 * Math.sin(time * 4), rest.z + 0.59)
    line.scale.y = Math.max(0.001, gap - 0.16)
    line.position.y = 0.116 + line.scale.y / 2
    line.visible = gap > 0.23
    if (gap < 0.15) marker.position.y = rest.y + 0.48
    dx *= Math.exp(-dt * 5)
    dz *= Math.exp(-dt * 5)
    lever.rotation.z = -dx
    lever.rotation.x = dz
    lamps.forEach((lamp, i) => (lamp.scale.y = 0.043 + 0.014 * Math.sin(time * (round ? 12 : 3) + i * 0.68)))
  }
  function frame(now) {
    const dt = Math.min(0.11, (now - prev) / 1000)
    prev = now
    if (!reduced) time += dt
    layout()
    if (!surprise.active()) advance(dt)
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
