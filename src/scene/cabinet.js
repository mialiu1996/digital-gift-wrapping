import * as T from 'three'
import { box, ball, cyl, face, group, mat, mesh, pi, shade, texture, tube, seed, TAU, soft } from './model.js'

const shell = mat(0x93caff, 0.315, 0.17),
  trim = mat(0x567fc9, 0.26, 0.25),
  pink = mat(0xff73ac, 0.26, 0.18),
  enamel = mat(0xf53f89, 0.19, 0.12),
  white = mat(0xf0faff, 0.22, 0.21),
  metal = mat(0xe4eaff, 0.18, 0.89),
  blue = mat(0x7488ed, 0.3, 0.22),
  navy = mat(0x344c89, 0.27, 0.39)
const lit = (color) => new T.MeshBasicMaterial({ color })
const shine = lit(0xfffaff)
function panel(parent, x, y, z, w, h, d, r, m) {
  const s = new T.Shape()
  s.moveTo(-w / 2 + r, -h / 2)
  s.lineTo(w / 2 - r, -h / 2)
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r)
  s.lineTo(w / 2, h / 2 - r)
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2)
  s.lineTo(-w / 2 + r, h / 2)
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
  s.lineTo(-w / 2, -h / 2 + r)
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
  return mesh(
    parent,
    new T.ExtrudeGeometry(s, { depth: d, bevelSegments: 3, bevelThickness: 0.023, bevelSize: 0.023 }),
    m,
    x,
    y,
    z,
  )
}
function print(p, map, x, y, z, w, h) {
  const o = face(p, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), x, y, z, w, h)
  o.receiveShadow = false
  return o
}
function glow(p, x, y, z, d, color, opacity = 0.4) {
  const o = face(
    p,
    new T.MeshBasicMaterial({
      color,
      map: soft,
      transparent: true,
      blending: T.AdditiveBlending,
      opacity,
      depthWrite: false,
    }),
    x,
    y,
    z,
    d,
    d,
  )
  o.receiveShadow = false
  return o
}
function sign(c, w, h, score) {
  c.clearRect(0, 0, w, h)
  c.fillStyle = '#fffbec'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.shadowColor = '#99447199'
  c.shadowOffsetY = 6
  c.font = 'bold 124px sans-serif'
  c.fillText('♥', w * 0.103, h * 0.51)
  c.fillText('♥', w * 0.897, h * 0.51)
  c.font = 'bold 128px monospace'
  c.fillText(String(score).padStart(3, '0').split('').join(' '), w * 0.5, h * 0.55, w * 0.55)
}
function controlTag(words) {
  return texture(
    (c, w, h) => {
      c.fillStyle = '#fff9f9'
      c.font = 'bold 88px sans-serif'
      c.textAlign = 'center'
      c.fillText(words, w / 2, h * 0.75)
    },
    512,
    128,
  )
}
export function machine(scene) {
  const root = group(scene)
  shade(root, 0, 0.005, 0, 9, 6.7, 0.49, 0x4571bc)
  shade(root, 0, 0.01, 0, 6.6, 4.7, 0.68, 0x2d437d)
  for (const x of [-1.77, 1.77])
    for (const z of [-1.26, 1.26]) {
      cyl(root, navy, x, 0.123, z, 0.227, 0.221)
      cyl(root, metal, x, 0.179, z, 0.244, 0.145)
      shade(root, x, 0.011, z, 0.91, 0.92, 0.79, 0x415381)
    }
  // Powder-coated plinth and the framed prize door.
  box(root, shell, 0, 1.35, 0, 4.65, 2.38, 3.54, 0.22, 6)
  box(root, trim, 0, 2.476, 0, 4.65, 0.134, 3.57, 0.065)
  const chute = group(root, -1.257, 1.061, 1.767)
  panel(chute, 0, 0, 0, 1.48, 1.495, 0.056, 0.18, trim)
  panel(chute, 0, 0, 0.075, 1.37, 1.39, 0.043, 0.15, white)
  panel(chute, 0, 0, 0.141, 1.291, 1.318, 0.038, 0.134, shine)
  panel(chute, 0, 0, 0.184, 1.217, 1.24, 0.037, 0.13, navy)
  const inset = texture((c, w, h) => {
    const grad = c.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#1b2b66')
    grad.addColorStop(0.71, '#635fc3')
    grad.addColorStop(1, '#c7caff')
    c.fillStyle = grad
    c.beginPath()
    c.roundRect(0, 0, w, h, 52)
    c.fill()
    c.fillStyle = '#c1cfff44'
    c.beginPath()
    c.moveTo(0, h)
    c.lineTo(w * 0.16, h * 0.76)
    c.lineTo(w * 0.84, h * 0.76)
    c.lineTo(w, h)
    c.fill()
  })
  print(chute, inset, 0, 0, 0.25, 1.213, 1.246)
  for (let d of [-1, 1]) glow(chute, d * 0.58, 0, 0.28, 1.16, 0xad98ff, 0.31)
  const front = group(root, 0.818, 1.061, 1.774)
  panel(front, 0, 0, 0, 2.44, 1.483, 0.043, 0.119, trim)
  const stripes = texture(
    (c, w, h) => {
      c.save()
      c.beginPath()
      c.roundRect(0, 0, w, h, 44)
      c.clip()
      const cols = ['#ffdb85', '#ff97b4', '#efa1cd', '#ffdf94', '#91cef9', '#c7b1fa']
      for (let i = 0; i < 9; i++) {
        c.fillStyle = cols[i % 6]
        c.fillRect((w * i) / 9, 0, w / 9 + 1, h)
      }
      c.restore()
      c.textAlign = 'center'
      c.lineJoin = 'round'
      c.font = '600 262px Caveat'
      c.translate(w * 0.5, h * 0.52)
      c.rotate(-0.128)
      for (let i = 0; i < 2; i++) {
        c.strokeStyle = '#fcf9ff'
        c.fillStyle = '#42356f'
        c.lineWidth = 36
        const text = i ? 'Claw' : 'Lucky'
        const y = i ? 165 : -25
        c.strokeText(text, 0, y)
        c.fillText(text, 0, y)
      }
    },
    1024,
    600,
  )
  print(front, stripes, 0, 0, 0.077, 2.369, 1.414)
  // Tilted deck, ball-top stick, lighted drop button and coin acceptor.
  const deck = group(root, 0, 2.078, 1.933)
  deck.rotation.x = 0.335
  box(deck, trim, 0, -0.077, 0, 4.234, 0.306, 1.042, 0.118, 5)
  box(deck, white, 0, 0.021, 0, 4.214, 0.238, 1.047, 0.113, 5)
  box(deck, pink, 0, 0.14, 0, 4.023, 0.113, 0.871, 0.056, 4)
  const stick = group(deck, -0.988, 0.207, 0.023)
  for (const [r, h, m] of [
    [0.33, 0.034, white],
    [0.23, 0.064, metal],
    [0.168, 0.085, navy],
  ])
    cyl(stick, m, 0, h / 2, 0, r, h)
  const lever = group(stick, 0, 0.061, 0)
  cyl(lever, metal, 0, 0.222, 0, 0.053, 0.464)
  ball(lever, enamel, 0, 0.481, 0, 0.212)
  ball(lever, pink, 0, 0.494, 0, 0.21)
  for (let i = 0; i < 4; i++) {
    const arrow = group(stick)
    arrow.rotation.y = (i * pi) / 2
    tube(
      arrow,
      white,
      [
        [-0.079, 0.024, 0.319],
        [0, 0.024, 0.393],
        [0.079, 0.024, 0.319],
      ],
      0.019,
      4,
    )
  }
  const button = group(deck, 0.48, 0.21, 0.023)
  cyl(button, white, 0, 0.022, 0, 0.37, 0.056)
  cyl(button, navy, 0, 0.051, 0, 0.316, 0.044)
  const cap = group(button, 0, 0.085, 0)
  cyl(cap, enamel, 0, 0.02, 0, 0.262, 0.111, 0.285)
  ball(cap, pink, 0, 0.077, 0, 0.262, 0.043, 0.262)
  print(cap, controlTag('GRAB'), 0, 0.122, 0, 0.437, 0.124).rotation.x = -pi / 2
  const coin = group(deck, 1.489, 0.206, 0.01)
  box(coin, metal, 0, 0.031, 0, 0.593, 0.079, 0.314, 0.03)
  box(coin, 0x26264e, 0, 0.07, 0, 0.457, 0.026, 0.097, 0.012)
  box(coin, shine, 0, 0.071, 0.103, 0.347, 0.019, 0.016)
  // Back panel with satin bloom, stepped bed of candy-colored balls.
  box(root, trim, 0, 4.969, -1.66, 4.46, 5.01, 0.161, 0.078)
  const back = texture((c, w, h) => {
    let g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#617cbd')
    g.addColorStop(0.31, '#abd4ff')
    g.addColorStop(0.64, '#c3dfff')
    g.addColorStop(1, '#aa8ace')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let [x, y, a] of [
      [0.19, 0.24, 15],
      [0.77, 0.16, 9],
      [0.87, 0.31, 19],
      [0.3, 0.33, 9],
      [0.65, 0.31, 12],
      [0.1, 0.12, 7],
    ]) {
      c.save()
      c.translate(x * w, y * h)
      c.fillStyle = '#ffffffe0'
      c.beginPath()
      for (let i = 0; i < 8; i++) {
        let b = (i * pi) / 4,
          r = i % 2 ? a * 0.27 : a
        c.lineTo(r * Math.cos(b), r * Math.sin(b) * 1.3)
      }
      c.fill()
      c.restore()
    }
  })
  print(root, back, 0, 4.97, -1.56, 4.404, 4.974)
  const balls = [0xff9ec2, 0x9eafff, 0x91e5f3, 0xffd457, 0xfff3cf, 0xda93e7].map((c) => mat(c, 0.24, 0.14))
  // Risers support the rear rows even after all their toys are removed.
  const riser = mat(0x9ca9ed, 0.42, 0.13)
  box(root, riser, 0, 3.257, -1.036, 4.27, 1.56, 1.024, 0.103)
  box(root, riser, 0, 2.875, 0, 4.27, 0.777, 1.052, 0.101)
  const rand = seed(27)
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 9; i++) {
      const radius = 0.219 + rand() * 0.064
      ball(
        root,
        balls[Math.floor(rand() * 6)],
        -1.855 + 0.46 * i,
        3.755 - row * 0.837 + rand() * 0.082,
        -0.595 + row * 1.044,
        radius,
      )
    }
  }
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 10; i++) {
      const r = 0.208 + rand() * 0.106
      ball(
        root,
        balls[Math.floor(rand() * 6)],
        -1.931 + i * 0.429,
        4.1 - row * 0.823 + rand() * 0.148,
        -1.2 + row * 1.08 + rand() * 0.224,
        r,
      )
    }
  }
  for (let d of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      ball(
        root,
        balls[(j + (d === 1 ? 1 : 0)) % 6],
        d * (1.858 + rand() * 0.07),
        2.71 + j * 0.363,
        1.275 - j * 0.468,
        0.238,
      )
    for (let j = 0; j < 3; j++) ball(root, balls[j * 2], d * 0.71, 2.553 + j * 0.72, 1.398 - j * 0.911, 0.26)
  }
  // Full glazing and polished mullions with alternating bulb colors.
  const glass = mat(0xc5efff, 0.15, 0.25, {
    transparent: true,
    opacity: 0.111,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const reflections = texture((c, w, h) => {
    let gradient = c.createLinearGradient(0, 0, w, 0)
    for (const [f, v] of [
      [0, 0.5],
      [0.016, 0.26],
      [0.04, 0.01],
      [0.81, 0],
      [0.944, 0.03],
      [0.977, 0.24],
      [1, 0.55],
    ])
      gradient.addColorStop(f, 'rgba(255,255,255,' + v + ')')
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
    c.transform(1, 0, -0.53, 1, 0, 0)
    for (let [x, width] of [
      [0.12, 0.06],
      [0.21, 0.02],
      [1.016, 0.092],
      [1.13, 0.017],
    ]) {
      const g = c.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#ffffff3b')
      g.addColorStop(0.7, '#ffffff06')
      g.addColorStop(1, '#ffffff00')
      c.fillStyle = g
      c.fillRect(w * x, 0, w * width, h)
    }
  })
  print(root, reflections, 0, 4.977, 1.748, 4.338, 4.89).renderOrder = 4
  const lamps = []
  const bulb = [0xfff5aa, 0xff8eca, 0x9dffff, 0xc0adff].map(lit)
  for (const d of [-1, 1]) {
    const pane = box(root, glass, d * 2.206, 4.96, 0, 0.052, 4.99, 3.371, 0.023)
    pane.castShadow = false
    for (const z of [-1.594, 1.653]) {
      cyl(root, metal, d * 2.185, 4.98, z, 0.076, 4.954)
      cyl(root, white, d * 2.246, 4.98, z, 0.034, 4.951)
      box(root, shine, d * 2.145, 4.97, z + 0.068, 0.019, 4.847, 0.015)
    }
    for (let i = 0; i < 18; i++) {
      const x = d * 2.181,
        y = 2.69 + i * 0.262
      const m = bulb[i % 4]
      lamps.push(ball(root, m, x, y, 1.737, 0.038, 0.051, 0.035))
      glow(root, x, y, 1.784, 0.274, m.color, 0.37)
    }
  }
  // Marquee, scalloped valance and spotlights.
  box(root, shell, 0, 7.978, 0, 4.687, 1.465, 3.613, 0.402, 8)
  box(root, trim, 0, 7.497, 0, 4.689, 0.26, 3.62, 0.121, 5)
  box(root, white, 0, 7.274, 0, 4.481, 0.145, 3.462, 0.061)
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.416
    panel(root, x, 7.254, 1.713, 0.367, 0.407, 0.115, 0.179, i % 2 ? pink : blue)
    box(root, i % 2 ? pink : blue, x, 7.374, 1.772, 0.413, 0.225, 0.165, 0.025)
  }
  panel(root, 0, 8.005, 1.799, 2.43, 0.59, 0.117, 0.274, pink)
  const display = texture((c, w, h) => sign(c, w, h, 1), 1024, 240)
  print(root, display, 0, 8.005, 1.946, 2.34, 0.551)
  function counter(value) {
    sign(display.image.getContext('2d'), 1024, 240, value)
    display.needsUpdate = true
  }
  for (let x of [-1.59, 1.59])
    for (let z of [-0.985, 0.985]) {
      cyl(root, metal, x, 7.191, z, 0.181, 0.078)
      cyl(root, shine, x, 7.143, z, 0.147, 0.027)
      glow(root, x, 7.085, z, 0.845, 0xffefe3, 0.38)
    }
  return { root, stick, lever, button, cap, coin, chute, lamps, counter }
}
export function buildClaw(root) {
  const rail = group(root, 0, 7.056, 0)
  box(rail, metal, 0, 0, 0, 4.215, 0.096, 0.173, 0.042)
  const dolly = group(rail)
  box(dolly, trim, 0, -0.037, 0, 0.737, 0.233, 0.614, 0.088)
  cyl(dolly, metal, 0, -0.163, 0, 0.302, 0.205)
  const wire = cyl(dolly, navy, 0, 0, 0, 0.027, 1)
  const spring = group(dolly, -0.209, -0.256, 0)
  const turns = []
  for (let i = 0; i <= 124; i++) turns.push([0.05 * Math.cos(i * 0.61), -i / 124, 0.05 * Math.sin(i * 0.61)])
  tube(spring, 0x242441, turns, 0.017, 155)
  const palm = group(dolly)
  cyl(palm, metal, 0, 0.23, 0, 0.098, 0.433)
  for (let i = 0; i < 3; i++) cyl(palm, metal, 0, 0.115 + i * 0.129, 0, 0.149 - i * 0.018, 0.083)
  cyl(palm, navy, 0, 0.067, 0, 0.159, 0.112)
  cyl(palm, metal, 0, 0, 0, 0.184, 0.146, 0.204)
  const claws = []
  for (let i = 0; i < 3; i++) {
    const mount = group(palm)
    mount.rotation.y = (i * TAU) / 3 + pi
    const arm = group(mount, 0, 0, 0.13)
    ball(arm, metal, 0, 0, 0, 0.086)
    tube(
      arm,
      metal,
      [
        [0, 0, 0],
        [0, -0.126, 0.238],
        [0, -0.402, 0.407],
        [0, -0.707, 0.382],
        [0, -0.925, 0.209],
      ],
      0.033,
      24,
    )
    tube(
      arm,
      navy,
      [
        [0, -0.846, 0.29],
        [0, -0.927, 0.206],
        [0, -0.951, 0.162],
      ],
      0.038,
      6,
    )
    claws.push(arm)
  }
  return (x, z, y, closed, sway) => {
    rail.position.z = z
    dolly.position.x = x
    palm.position.y = y - rail.position.y
    let len = Math.max(0.06, -palm.position.y - 0.498)
    wire.position.y = -0.248 - len / 2
    wire.scale.y = len
    spring.scale.y = len + 0.133
    palm.rotation.z = sway
    for (let arm of claws) arm.rotation.x = -0.316 + closed * 0.34
  }
}
