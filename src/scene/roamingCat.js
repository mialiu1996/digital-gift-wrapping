import * as T from 'three'
import { group, ball, cyl, mat, pi, shade, tube, V, mesh, ease } from './model.js'
import { synthMeow } from './parlor.js'

export function roamingCat(scene, reduced) {
  const button = document.getElementById('cat'),
    audio = document.getElementById('meow')
  const root = group(scene),
    body = group(root),
    head = group(body, 0.46, 0.91, 0)
  const coat = mat(0x171323, 0.83),
    sock = mat(0x211c29, 0.91),
    ink = mat(0x090510, 0.42)
  const amber = mat(0xffbf48, 0.27, 0.15, { emissive: 0x9b4600 })
  const glint = new T.MeshBasicMaterial({ color: 0xfff8dc })
  const shadow = shade(root, 0, 0.002, 0, 2.38, 1.52, 0.82, 0x31011c)
  ball(body, coat, 0, 0.59, 0, 0.695, 0.402, 0.36)
  ball(body, coat, -0.38, 0.55, 0, 0.398, 0.389, 0.361)
  ball(head, coat, 0, 0, 0, 0.494, 0.433, 0.428)
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.316, 0.333, -0.016)
    ear.rotation.z = -s * 0.32
    cyl(ear, coat, 0, 0, 0, 0.025, 0.423, 0.216, 16).scale.z = 0.65
    cyl(ear, 0x8e4d58, 0, 0.015, 0.066, 0.01, 0.264, 0.137, 12).scale.z = 0.594
    ball(head, amber, s * 0.186, 0.023, 0.386, 0.122, 0.136, 0.047)
    ball(head, ink, s * 0.182, 0.027, 0.419, 0.084, 0.106, 0.028)
    ball(head, glint, s * 0.182 - 0.028, 0.081, 0.445, 0.023)
    for (const dy of [-1, 1])
      tube(
        head,
        0x978189,
        [
          [s * 0.21, -0.117, 0.389],
          [s * 0.386, -0.118 + 0.02 * dy, 0.407],
          [s * 0.598, -0.119 + dy * 0.066, 0.421],
        ],
        0.005,
        6,
      )
    tube(
      head,
      sock,
      [
        [0, -0.116, 0.43],
        [s * 0.058, -0.16, 0.41],
        [s * 0.099, -0.145, 0.416],
      ],
      0.011,
      7,
    )
  }
  ball(head, 0xff959f, 0, -0.089, 0.429, 0.043, 0.031, 0.023)
  const legs = []
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const hip = group(body, x * 0.412, 0.525, z * 0.194)
      ball(hip, coat, 0, -0.168, 0, 0.141, 0.28, 0.138)
      const knee = group(hip, 0, -0.244, 0)
      ball(knee, coat, 0, -0.099, 0, 0.107, 0.166, 0.117)
      ball(knee, sock, 0.037, -0.194, 0, 0.157, 0.102, 0.127)
      legs.push({ hip, knee, offset: (x * z > 0 ? pi : 0) + (x < 0 ? 0.65 : 0) })
    }
  const tail = group(body, -0.54, 0.56, 0)
  tube(
    tail,
    coat,
    [
      [0, 0, 0],
      [-0.35, 0.052, 0],
      [-0.548, 0.306, 0],
      [-0.556, 0.616, 0],
      [-0.721, 0.792, 0.02],
      [-0.89, 0.681, 0.039],
    ],
    0.091,
  )
  ball(tail, coat, -0.89, 0.681, 0.039, 0.091)
  const lights = [0xff3049, 0x8eff69, 0xffcf15, 0x43ccff, 0xfd6499].map((color) =>
    mat(color, 0.3, 0, { emissive: color, emissiveIntensity: 1.04 }),
  )
  for (let i = 0; i < 9; i++) {
    const a = (2 * pi * i) / 9
    ball(
      body,
      lights[i % 5],
      0.405 + 0.19 * Math.sin(a),
      0.68 - 0.24 * Math.sin(a),
      0.38 * Math.cos(a),
      0.059,
    )
  }
  const star = group(head, 0, 0.37, 0)
  tube(
    star,
    amber,
    Array.from({ length: 34 }, (_, i) => [Math.cos(i) * 0.041, i * 0.007, Math.sin(i) * 0.033]),
    0.009,
    45,
  )
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = (i * pi) / 5,
      r = i % 2 ? 0.077 : 0.155
    return new T.Vector2(Math.sin(a) * r, Math.cos(a) * r)
  })
  mesh(
    star,
    new T.ExtrudeGeometry(new T.Shape(points), {
      depth: 0.037,
      bevelSize: 0.014,
      bevelThickness: 0.016,
      bevelSegments: 2,
    }),
    lights[2],
    0,
    0.277,
    0,
  )
  let t = 0,
    pet = 10,
    step = 0
  audio.volume = 0.55
  button.onclick = () => {
    pet = 0
    audio.currentTime = 0
    audio.play().catch(() => synthMeow())
  }
  // Distances are in paw strides. Slow down, look up and pivot at each end.
  return (dt, camera, span) => {
    pet += dt
    const walking = !reduced && pet > 0.85
    if (walking) t += dt
    const period = (2 * span) / 1.26 + 2.35
    const phase = t % period,
      dir = Math.floor(t / period) % 2 ? -1 : 1
    const elapsed = Math.max(0, phase - 1.42),
      duration = period - 2.35
    const u = Math.min(1, elapsed / duration)
    const x = (u * 2 - 1) * span * dir
    const stride = walking && u > 0 && u < 1 ? 1 : 0
    step += stride * dt * 9
    root.position.set(x, 0, 2.75 + 0.28 * Math.sin(u * pi))
    const turn = ease(0.03, 1.365, phase)
    body.rotation.y = -pi * (dir === 1 ? 1 - turn : turn)
    const bounce = reduced ? 0 : Math.sin(Math.min(1, pet / 0.53) * pi) * 0.433
    body.position.y = bounce + stride * 0.031 * Math.sin(step * 2)
    head.rotation.y = dir * (2 * turn - 1) * (stride ? 0.77 : 0.12) - body.rotation.y
    head.rotation.x = -0.105 - 0.19 * Math.sin(Math.min(pet / 0.85, 1) * pi)
    head.rotation.z = reduced
      ? 0
      : 0.057 * Math.sin(t * 2.9) + 0.22 * Math.sin(Math.min(pet / 0.88, 1) * pi * 2)
    star.rotation.z = head.rotation.z * 1.77
    tail.rotation.x = 0.44 * Math.cos(t * 2.7)
    tail.rotation.z = 0.2 * Math.sin(t * 3.1)
    for (const { hip, knee, offset } of legs) {
      const swing = step + offset
      hip.rotation.z = Math.sin(swing) * 0.559 * stride
      knee.rotation.z = -0.49 * Math.max(0, Math.cos(swing)) * stride
    }
    shadow.material.opacity = 0.8 - bounce * 0.8
    const at = root.localToWorld(V(0, 0.8, 0)).project(camera)
    button.style.left = ((at.x + 1) * innerWidth) / 2 + 'px'
    button.style.top = ((1 - at.y) * innerHeight) / 2 + 'px'
    button.style.width = Math.max(42, camera.zoom * root.scale.x * 1.89) + 'px'
    button.style.transform = 'translate(-50%,-50%)'
  }
}
