import * as T from 'three'
import { clamp, ease, pi, shade, V } from './model.js'
import { makeCat } from './catModel.js'
import { synthMeow } from './parlor.js'

const mix = T.MathUtils.lerp
const raised = [-0.13, -0.45, -0.48, -0.25, 0.04, 0.47, 0.681]
const resting = [0.27, 0.14, -0.17, -0.17, -0.09, 0.01, -0.153]
export function roamingCat(scene, reduced, { claw = false } = {}) {
  const button = document.getElementById('cat'),
    audio = document.getElementById('meow')
  const { root, body, head, animateFace, hips, chest, legs, bulbs, tail, curl, heart } = makeCat(scene)
  const shadow = shade(root, 0, 0.007, 0, 2.77, 1.98, 0.83, claw ? 0x30345a : 0x31011c)
  const point = V()
  let pet = 10,
    time = 0,
    step = 0,
    position = 1,
    dir = -1,
    pause = 2.1,
    speed = 0,
    heading = 0
  audio.volume = 0.55
  button.onpointerdown = (e) => button.setPointerCapture(e.pointerId)
  button.onclick = () => {
    pet = 0
    audio.currentTime = 0
    audio.play().catch(() => synthMeow())
  }
  // Work in camera-relative floor units so a change of viewing angle or screen
  // width keeps the paws grounded and both turning points inside the preview.
  return (dt, camera, stageX, delivery = false) => {
    const half = (stageX * innerWidth) / camera.zoom
    const scale = clamp(half * 0.24, claw ? 0.815 : 0.9, claw ? 1.06 : 1.18)
    const span = Math.min(5.18, half - scale * 1.153)
    const z = 3.38 + 0.23 * (1 - position * position)
    point.set(0, 0, z).project(camera)
    const offset = ((stageX - (point.x + 1) * 0.5) * innerWidth) / camera.zoom
    const pace = 1.36 * scale
    pet += dt
    if (!reduced) time += dt
    const call = Math.sin(pi * clamp(pet / 0.85))
    const joy = reduced ? 0 : call
    // Give the prize a clear path to the chute. A cat near the left end of a
    // wide cabinet stays there. On a phone it walks to the right of the chute.
    let x = position * span
    const safeSide = claw ? (x < -3.1 ? -1 : 1) : x < 0 ? -1 : 1
    if (delivery && !reduced) {
      dir = safeSide
      pause = 0
    }
    const target = dir * span
    const distance = Math.abs(target - x)
    if (pause > 0 && pet > 0.85) pause = Math.max(0, pause - dt)
    const walking = !reduced && !pause && (pet > 0.85 || delivery)
    const stride = walking ? ease(0, 0.39, distance) : 0
    speed = mix(speed, stride, 1 - Math.exp(-dt * 10))
    if (walking) {
      const move = Math.min(distance, dt * pace * (delivery ? 2.16 : 1) * (0.33 + 0.67 * speed))
      x += dir * move
      position = clamp(x / span, -1, 1)
      step += (move * 6.37) / scale
      if (move >= distance && !delivery) {
        dir = -dir
        pause = 2.5
      }
    }
    heading = mix(heading, dir * speed, 1 - Math.exp(-dt * 8))
    const sit = 1 - Math.abs(heading)
    const bounce = 0.235 * joy + 0.026 * speed * Math.sin(step * 2)
    root.scale.setScalar(scale)
    root.position.set((x + offset) / camera.matrixWorld.elements[0], 0, z)
    body.rotation.y = pi * 0.5 * (heading - 1)
    body.position.y = bounce
    shadow.material.opacity = 0.8 - joy * 0.36
    hips.position.y = 0.596 - 0.164 * sit
    hips.scale.set(1 + 0.13 * sit, 1 - 0.136 * sit, 1 + 0.155 * sit)
    chest.position.y = 0.678 + 0.049 * sit + 0.012 * Math.sin(2.94 * time)
    chest.scale.set(1, 1 + 0.187 * sit, 1 + 0.071 * sit)
    const gaze = 0.53 * heading + 0.08 * Math.sin(time * 1.53)
    head.position.set(0.416 - 0.109 * sit, 1.043 + 0.246 * sit + 0.016 * Math.sin(time * 2.94), 0)
    head.rotation.order = 'YXZ'
    head.rotation.y = gaze - body.rotation.y
    head.rotation.x = -0.105 - 0.207 * joy
    head.rotation.z = 0.049 * Math.sin(time * 2.9) + 0.22 * Math.sin(2 * pi * clamp(pet / 0.85)) * joy
    animateFace(time, call, gaze)
    heart.visible = joy > 0.01
    if (heart.visible) {
      heart.position.set(-Math.sign(position) * 0.63, 1.43 + 0.649 * pet, 0.376)
      heart.rotation.z = 0.188 * Math.sin(pet * 7)
      heart.scale.setScalar(0.68 + 0.56 * joy)
      heart.material.opacity = joy
    }
    for (const { thigh, shin, paw, end, phase } of legs) {
      const swing = step + phase
      const lift = Math.max(0, Math.cos(swing)) * speed
      thigh.rotation.z = Math.sin(swing) * 0.47 * speed
      shin.rotation.z = -0.42 * lift
      paw.rotation.z = -thigh.rotation.z - shin.rotation.z
      thigh.position.x = end * 0.424 + sit * (end === 1 ? 0.06 : 0.18)
      thigh.position.y = 0.525 + 0.044 * lift - 0.024 * speed * Math.sin(step * 2)
    }
    // Sweep the plume down to the floor while sitting, with a delayed tip.
    tail.position.y = 0.48 - 0.18 * sit
    tail.rotation.y = 1.085 * sit * clamp(position * 1.78, -1, 1) + 0.155 * Math.sin(time * 2.2)
    curl.forEach((joint, i) => {
      joint.rotation.z =
        mix(raised[i], resting[i], sit) + (0.083 - 0.058 * sit) * Math.sin(2.45 * time - 0.48 * i)
      joint.rotation.y = 0.097 * Math.sin(time * 2.85 - i * 0.39)
    })
    bulbs.forEach(
      (bulb, i) => (bulb.material.opacity = 0.58 + 0.27 * Math.sin(time * 3.1 + i * 3.68) + joy * 0.14),
    )
    // Keep the native keyboard/touch target on the moving chest, below the controls.
    point.set(0.1, 0.83, 0)
    body.localToWorld(point).project(camera)
    button.style.left = ((point.x + 1) * innerWidth) / 2 + 'px'
    button.style.top = ((1 - point.y) * innerHeight) / 2 + 'px'
    button.style.width = Math.max(44, camera.zoom * scale * 1.72) + 'px'
  }
}
