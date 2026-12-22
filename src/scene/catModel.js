import * as T from 'three'
import { ball, cyl, group, mat, mesh, pi, seed, soft, TAU, tube, V } from './model.js'

// Grow short, tapered locks from an ellipsoid. Each patch is one static mesh,
// so the strands follow their joint without a hair simulation on every frame.
function fur(parent, x, y, z, rx, ry, rz, length, count, face = false) {
  const part = group(parent, x, y, z)
  ball(part, velvet, 0, 0, 0, rx, ry, rz)
  const random = seed(count),
    points = [],
    colors = [],
    indices = []
  const color = new T.Color()
  for (let i = 0; i < count; i++) {
    const v = 2 * random() - 1,
      a = TAU * random(),
      r = Math.sqrt(1 - v * v)
    const u = r * Math.sin(a),
      w = r * Math.cos(a)
    const normal = V(u, v, w)
    const base = V(rx * u, ry * v, rz * w)
    const muzzle = face && w > 0.49
    const l = length * (0.37 + 0.72 * random()) * (muzzle ? 0.2 : 1)
    const sweep = V(u * 0.64 + 0.28 * (random() - 0.5), v * 0.35 - 0.64 + 0.2 * random(), w * 0.65)
    const tip = normal.clone().multiplyScalar(0.49).add(sweep).multiplyScalar(l)
    const side = V(Math.cos(a), 0.31 * (random() - 0.5), -Math.sin(a)).multiplyScalar(
      l * (0.055 + 0.132 * random()),
    )
    const mid = base
      .clone()
      .addScaledVector(tip, 0.52)
      .addScaledVector(normal, l * 0.123)
    const end = base.clone().add(tip)
    const j = points.length / 3
    const tone = (0.28 + 0.54 * random() ** 3 + (random() > 0.967 ? 0.56 : 0)) * (1 + 0.34 * v)
    color.setHex(u < -0.32 ? 0x38252b : 0x2a2029).multiplyScalar(tone)
    for (const [pos, width, fade] of [
      [base, -1, 0.54],
      [base, 1, 0.54],
      [mid, -0.56, 0.91],
      [mid, 0.56, 0.91],
      [end, 0, 1.26],
    ]) {
      points.push(pos.x + width * side.x, pos.y + width * side.y, pos.z + width * side.z)
      colors.push(color.r * fade, color.g * fade, color.b * fade)
    }
    indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2, j + 2, j + 3, j + 4)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  mesh(part, geo, strands)
  return part
}
const velvet = mat(0x140e18, 0.99),
  ink = new T.MeshBasicMaterial({ color: 0x09060c })
const strands = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
const gold = new T.MeshBasicMaterial({ color: 0xffc457 }),
  white = new T.MeshBasicMaterial({ color: 0xfffae4 })
const wire = mat(0x30222b, 0.78)
const palette = [0xffcf21, 0x88fa29, 0xff3d1c, 0x2698ff, 0xfb3e66]
function glow(parent, color, size) {
  const halo = new T.Sprite(
    new T.SpriteMaterial({ map: soft, color, depthWrite: false, blending: T.AdditiveBlending }),
  )
  halo.scale.setScalar(size)
  halo.renderOrder = 5
  parent.add(halo)
  return halo
}

function face(head) {
  fur(head, 0, 0, 0, 0.49, 0.406, 0.432, 0.126, 3400, true)
  const eyes = [],
    ears = []
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.305, 0.324, -0.046)
    ears.push(ear)
    ear.rotation.z = -s * 0.365
    ear.rotation.y = s * 0.15
    cyl(ear, velvet, 0, 0, 0, 0.02, 0.489, 0.226, 16).scale.z = 0.63
    cyl(ear, 0x41232b, 0, 0.04, 0.055, 0.006, 0.325, 0.157, 16).scale.z = 0.512
    tube(
      ear,
      0x38252b,
      [
        [-s * 0.18, -0.103, 0.067],
        [-s * 0.05, 0.163, 0.028],
        [0, 0.237, 0],
      ],
      0.01,
      8,
    )
    const eye = group(head, s * 0.177, 0.028, 0.408)
    const pupil = group(eye, 0, 0, 0.023)
    eye.rotation.y = s * 0.26
    ball(eye, ink, 0, 0, 0, 0.109, 0.115, 0.043)
    ball(eye, gold, 0, 0, 0.014, 0.098, 0.101, 0.041)
    ball(pupil, ink, 0, 0, 0.014, 0.068, 0.075, 0.028)
    ball(pupil, white, -0.028, 0.051, 0.041, 0.018)
    ball(pupil, white, 0.026, -0.036, 0.041, 0.007)
    eyes.push({ eye, pupil })
    for (let i = 0; i < 3; i++)
      tube(
        head,
        0x997b72,
        [
          [s * 0.144, -0.109 - i * 0.018, 0.426],
          [s * 0.36, -0.09 - i * 0.036, 0.447],
          [s * (0.595 - i * 0.027), -0.099 - i * 0.071, 0.427],
        ],
        0.004,
        8,
      )
    tube(
      head,
      0x614148,
      [
        [0, -0.139, 0.452],
        [s * 0.046, -0.168, 0.449],
        [s * 0.087, -0.146, 0.44],
      ],
      0.007,
      7,
    )
  }
  ball(head, 0x8c4d58, 0, -0.102, 0.448, 0.047, 0.03, 0.021)
  const mouth = group(head, 0, -0.172, 0.444)
  ball(mouth, ink, 0, 0, 0, 0.053, 0.069, 0.021)
  ball(mouth, 0xff8090, 0, -0.037, 0.018, 0.036, 0.023, 0.009)
  const star = group(head, 0, 0.39, 0.042)
  tube(
    star,
    white,
    Array.from({ length: 34 }, (_, i) => [Math.cos(i) * 0.041, i * 0.0065, Math.sin(i) * 0.033]),
    0.008,
    53,
  )
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = (i * pi) / 5,
      r = i % 2 ? 0.077 : 0.134
    return new T.Vector2(Math.sin(a) * r, Math.cos(a) * r)
  })
  mesh(
    star,
    new T.ExtrudeGeometry(new T.Shape(points), {
      depth: 0.035,
      bevelSize: 0.014,
      bevelThickness: 0.014,
      bevelSegments: 2,
    }),
    gold,
    0,
    0.27,
    0,
  )
  glow(star, 0xffd435, 0.58).position.set(0, 0.27, 0.078)
  return (time, call, look) => {
    const blink = Math.max(0.035, 1 - Math.max(0, Math.cos(time * 1.53 + 2)) ** 174)
    for (const { eye, pupil } of eyes) {
      eye.scale.y = blink
      pupil.position.x = look * 0.012
    }
    mouth.scale.y = Math.max(0.001, call)
    mouth.visible = call > 0.03
    ears[0].rotation.x = 0.075 * Math.sin(time * 2.68) + call * 0.43
    ears[1].rotation.x = 0.058 * Math.sin(time * 2.3 + 0.6) - call * 0.28
    star.rotation.z = 0.116 * Math.sin(time * 2.5) + call * 0.4 * Math.sin(time * 17)
  }
}

function garland(parent, points, bulbs, offset) {
  tube(parent, wire, points, 0.012, points.length * 5)
  points.forEach(([x, y, z], i) => {
    const color = palette[(offset + i) % palette.length]
    const holder = group(parent, x, y, z)
    const bulb = new T.Sprite(
      new T.SpriteMaterial({ color, map: soft, transparent: true, opacity: 0.97, depthWrite: false }),
    )
    const core = ball(holder, new T.MeshBasicMaterial({ color }), 0, 0, 0, 0.047, 0.084, 0.046)
    core.rotation.z = i % 2 ? 0.71 : -0.49
    core.rotation.x = 0.4 * Math.cos(i)
    bulb.scale.set(0.078, 0.132, 1)
    bulb.material.color.setHex(0xfffcd3)
    bulb.material.rotation = core.rotation.z
    bulb.position.set(0.03, 0, Math.sign(z) * 0.043)
    holder.add(bulb)
    const halo = glow(holder, color, 0.362)
    halo.position.copy(bulb.position)
    bulbs.push(halo)
  })
}

export function makeCat(scene) {
  const root = group(scene),
    body = group(root),
    head = group(body)
  const hips = fur(body, -0.309, 0.596, 0, 0.474, 0.475, 0.428, 0.121, 1550)
  const chest = fur(body, 0.285, 0.678, 0, 0.45, 0.487, 0.466, 0.145, 2200)
  const animateFace = face(head)
  const legs = [],
    bulbs = []
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const thigh = group(body, end * 0.424, 0.525, side * 0.226)
      ball(thigh, velvet, 0, -0.149, 0, 0.166, 0.273, 0.156)
      const shin = group(thigh, 0, -0.232, 0)
      ball(shin, velvet, 0, -0.096, 0, 0.132, 0.179, 0.132)
      const paw = ball(shin, velvet, 0.047, -0.2, 0, 0.177, 0.104, 0.138)
      legs.push({ thigh, shin, paw, end, phase: (end * side > 0 ? pi : 0) + (end < 0 ? 0.69 : 0) })
    }
    garland(
      chest,
      [
        [0.524, 0.093, 0.128 * side],
        [0.42, 0.112, 0.346 * side],
        [0.185, 0.127, 0.507 * side],
        [-0.07, 0.123, 0.53 * side],
      ],
      bulbs,
      side === 1 ? 0 : 2,
    )
    garland(
      hips,
      [
        [0.225, 0.033, 0.46 * side],
        [-0.034, -0.063, 0.503 * side],
        [-0.307, -0.118, 0.38 * side],
        [-0.493, -0.147, 0.092 * side],
      ],
      bulbs,
      side === 1 ? 3 : 1,
    )
  }
  garland(
    chest,
    [
      [0.13, -0.195, 0.503],
      [0.288, -0.331, 0.32],
    ],
    bulbs,
    2,
  )
  garland(
    chest,
    [
      [0.196, -0.174, -0.485],
      [0.22, -0.323, -0.387],
    ],
    bulbs,
    0,
  )
  const tail = group(body, -0.54, 0.48, 0)
  let joint = tail
  const curl = []
  for (let i = 0; i < 7; i++) {
    const r = 0.117 + 0.043 * Math.sin((i * pi) / 7)
    joint = group(joint, i ? -0.156 : 0, 0, 0)
    fur(joint, -0.078, 0, 0, 0.174, r, r, 0.093, 292)
    curl.push(joint)
  }
  const heartShape = new T.Shape()
  heartShape.moveTo(0, -0.116)
  heartShape.bezierCurveTo(-0.31, 0.087, -0.055, 0.186, 0, 0.068)
  heartShape.bezierCurveTo(0.055, 0.186, 0.31, 0.087, 0, -0.116)
  const heart = mesh(
    root,
    new T.ShapeGeometry(heartShape),
    new T.MeshBasicMaterial({ color: 0xff91a9, transparent: true, depthWrite: false }),
  )
  // The claw cabinet caches its shadow map. Keep the moving cat out of that pass.
  root.traverse((o) => {
    o.castShadow = o.receiveShadow = false
  })
  return { root, body, head, animateFace, hips, chest, legs, bulbs, tail, curl, heart }
}
