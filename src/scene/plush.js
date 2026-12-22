import * as T from 'three'
import { ball, group, mat, seed, texture, tube, TAU, pi, V } from './model.js'

// Velour pile catches the light along each silhouette. All fibers of one toy
// share a point cloud, so lifting the toy also lifts the nap of the fabric.
const random = seed(489)
let fibers
function plush(g, color, x, y, z, a, b = a, c = a, angle = 0) {
  const part = ball(g, color, x, y, z, a, b, c)
  part.rotation.z = angle
  const p = V()
  for (let i = 0; i < 1800 * (a * b + a * c + b * c); i++) {
    const t = random() * TAU,
      h = random() * 2 - 1,
      r = Math.sqrt(1 - h * h)
    p.set(r * Math.cos(t) * (a + 0.012), h * (b + 0.012), r * Math.sin(t) * (c + 0.012))
    p.applyAxisAngle(axis, angle).add(part.position)
    fibers.positions.push(...p.toArray())
    const shade = 0.71 + 0.58 * random() + h * 0.18
    fibers.colors.push(...color.color.clone().multiplyScalar(shade).toArray())
  }
  return part
}
const axis = V(0, 0, 1)
const fuzz = texture((ctx, w) => {
  const pixels = ctx.createImageData(w, w)
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = 185 + random() * 70
    pixels.data[i + 3] = 255
  }
  ctx.putImageData(pixels, 0, 0)
}, 256)
const fabric = (color) =>
  new T.MeshPhysicalMaterial({
    color,
    map: fuzz,
    bumpMap: fuzz,
    bumpScale: 0.018,
    roughness: 0.94,
    sheen: 0.58,
    sheenRoughness: 0.78,
    sheenColor: new T.Color(color).lerp(new T.Color(0xffffff), 0.25),
  })
const black = mat(0x311a2c, 0.27),
  blush = fabric(0xff889c),
  cream = fabric(0xfff4dc),
  pink = fabric(0xff92bd),
  rose = fabric(0xf55c94),
  sky = fabric(0x68bbff),
  green = fabric(0x9ad950),
  yellow = fabric(0xffda49),
  orange = fabric(0xff9333),
  lilac = fabric(0xc29aff),
  teal = fabric(0x40b8a2)
function smile(g, y, z, spacing = 0.17, cheeks = true) {
  for (let d of [-1, 1]) {
    ball(g, black, d * spacing, y, z, 0.037, 0.057, 0.032)
    ball(g, 0xffffff, d * spacing - 0.008, y + 0.022, z + 0.027, 0.009)
    if (cheeks) ball(g, blush, d * (spacing + 0.115), y - 0.085, z - 0.054, 0.078, 0.046, 0.039)
  }
  tube(
    g,
    black,
    [
      [-0.073, y - 0.06, z + 0.042],
      [0, y - 0.113, z + 0.051],
      [0.073, y - 0.06, z + 0.042],
    ],
    0.015,
    10,
  )
}
export const names = ['Sun', 'Pear', 'Star', 'Dinosaur', 'Bunny', 'Piglet', 'Whale', 'Gift box', 'Bear']
export function makeToy(parent, name) {
  const g = group(parent)
  fibers = { positions: [], colors: [] }
  const sides = [-1, 1]
  if (name === 'Sun') {
    for (let i = 0; i < 10; i++) {
      const a = (TAU * i) / 10
      plush(g, yellow, 0.482 * Math.sin(a), 0.482 * Math.cos(a), 0, 0.136, 0.234, 0.118, -a)
    }
    plush(g, orange, 0, 0, 0, 0.457, 0.46, 0.39)
    smile(g, 0.047, 0.365, 0.155)
  } else if (name === 'Pear') {
    plush(g, green, 0, -0.116, 0, 0.535, 0.509, 0.443)
    plush(g, green, 0, 0.182, 0, 0.379, 0.386, 0.333)
    tube(
      g,
      0x775134,
      [
        [0, 0.44, 0],
        [0.04, 0.63, 0],
        [0.13, 0.731, 0],
      ],
      0.045,
    )
    plush(g, teal, -0.123, 0.615, 0, 0.213, 0.094, 0.068, -0.48)
    smile(g, -0.012, 0.41)
  } else if (name === 'Star') {
    for (let i = 0; i < 5; i++) {
      let a = (i * TAU) / 5
      plush(g, yellow, 0.413 * Math.sin(a), 0.413 * Math.cos(a), 0, 0.215, 0.336, 0.17, -a)
      plush(g, orange, 0.714 * Math.sin(a), 0.714 * Math.cos(a), 0, 0.073)
    }
    plush(g, yellow, 0, 0, 0, 0.48, 0.46, 0.37)
    smile(g, 0.033, 0.345, 0.148)
  } else if (name === 'Dinosaur') {
    for (let i = 0; i < 5; i++)
      plush(g, teal, -0.412 + i * 0.078, 0.02 + i * 0.143, -0.06, 0.146, 0.143, 0.126)
    plush(g, green, -0.05, -0.221, 0, 0.447, 0.541, 0.36)
    plush(g, cream, 0.075, -0.348, 0.244, 0.269, 0.382, 0.15, -0.25)
    plush(g, green, -0.034, 0.23, 0, 0.467, 0.416, 0.39)
    plush(g, green, 0.203, 0.096, 0.269, 0.432, 0.232, 0.262)
    for (let d of sides) {
      ball(g, black, 0.023 + d * 0.203, 0.321, 0.344, 0.037, 0.054, 0.033)
      ball(g, teal, 0.277 + d * 0.116, 0.172, 0.51, 0.025, 0.035, 0.02)
      plush(g, green, 0.005 + d * 0.359, -0.218, 0.183, 0.143, 0.206, 0.117, d * 0.6)
    }
    tube(
      g,
      black,
      [
        [-0.052, 0.085, 0.481],
        [0.109, 0.014, 0.512],
        [0.296, 0.035, 0.512],
      ],
      0.016,
    )
  } else if (name === 'Piglet') {
    for (let d of sides) {
      plush(g, rose, d * 0.382, 0.383, 0, 0.195, 0.242, 0.127, d * 0.68)
      plush(g, pink, d * 0.411, -0.316, 0.108, 0.165, 0.199, 0.194, -d * 0.4)
    }
    plush(g, pink, 0, -0.025, 0, 0.591, 0.558, 0.462)
    for (let d of sides) {
      ball(g, black, d * 0.2, 0.04, 0.439, 0.037, 0.058, 0.026)
      ball(g, blush, d * 0.332, -0.06, 0.38, 0.078, 0.05, 0.034)
    }
    plush(g, rose, 0, -0.102, 0.448, 0.195, 0.134, 0.09)
    for (let d of sides) ball(g, 0xae315a, d * 0.071, -0.1, 0.531, 0.023, 0.042, 0.016)
  } else if (name === 'Whale') {
    plush(g, sky, -0.079, -0.04, 0, 0.563, 0.454, 0.43)
    plush(g, cream, -0.084, -0.293, 0.073, 0.474, 0.225, 0.34)
    for (let d of sides) {
      plush(g, sky, 0.503 + d * 0.094, 0.18 + d * 0.053, 0, 0.099, 0.228, 0.138, -d * 0.91)
      plush(g, sky, -0.08 + d * 0.424, -0.212, 0.233, 0.185, 0.092, 0.098, d * 0.58)
      plush(g, sky, -0.17 + d * 0.082, 0.486, 0, 0.062, 0.141, 0.064, -d * 0.59)
    }
    const f = group(g, -0.14, 0, 0)
    smile(f, 0.019, 0.405, 0.18)
  } else {
    const bunny = name === 'Bunny',
      base = bunny ? cream : lilac
    for (let d of sides) {
      const h = bunny ? 0.407 : 0.202
      plush(g, base, d * 0.282, 0.42, 0, 0.185, h, 0.132, -d * 0.22)
      plush(g, bunny ? pink : cream, d * 0.282, 0.446, 0.09, 0.102, h * 0.651, 0.064, -d * 0.22)
      plush(g, base, d * 0.327, -0.36, 0.175, 0.176, 0.18, 0.157, d * 0.261)
    }
    plush(g, base, 0, -0.041, 0, 0.551, 0.52, 0.426)
    if (!bunny) plush(g, cream, 0, -0.13, 0.358, 0.224, 0.183, 0.102)
    smile(g, 0.023, bunny ? 0.403 : 0.419)
    if (!bunny) ball(g, black, 0, -0.036, 0.464, 0.052, 0.036, 0.035)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(fibers.positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(fibers.colors, 3))
  const points = new T.Points(
    geo,
    new T.PointsMaterial({
      vertexColors: true,
      size: 1.55,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  )
  points.raycast = () => {}
  g.add(points)
  fibers = null
  return g
}
