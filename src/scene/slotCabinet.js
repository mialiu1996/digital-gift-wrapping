import * as T from 'three'
import { group, mesh, box, cyl, ring, ball, shade, mat, pi } from './model.js'
import { print, drumGeometry, strip } from './reelArt.js'
import { initialLine, stopAngle } from './reelRules.js'

// Bevelled metal castings with a separate radius for the crown.
function outline(path, w, h, r, b = r) {
  const x = w / 2,
    y = h / 2
  path.moveTo(-x + b, -y)
  path.lineTo(x - b, -y)
  path.quadraticCurveTo(x, -y, x, -y + b)
  path.lineTo(x, y - r)
  path.quadraticCurveTo(x, y, x - r, y)
  path.lineTo(r - x, y)
  path.quadraticCurveTo(-x, y, -x, y - r)
  path.lineTo(-x, b - y)
  path.quadraticCurveTo(-x, -y, b - x, -y)
  return path
}
function cast(p, m, y, z, w, h, d, r, bevel, lip = 0, b = r, window = false) {
  const shape = outline(new T.Shape(), w, h, r, b)
  if (window) {
    const points = outline(new T.Path(), 3.99, 2.77, 0.16).getPoints(16)
    points.forEach((v) => (v.y += 5.32 - y))
    shape.holes.push(new T.Path(points))
  }
  if (lip)
    shape.holes.push(
      outline(new T.Path(), w - lip * 2, h - lip * 2, Math.max(0.04, r - lip), Math.max(0.04, b - lip)),
    )
  const geo = new T.ExtrudeGeometry(shape, {
    depth: d,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 6,
    curveSegments: 18,
  })
  return mesh(p, geo, m, 0, y, z)
}
export function makeSlot(scene) {
  const root = group(scene)
  const lacquer = (color) =>
    new T.MeshPhysicalMaterial({
      color,
      roughness: 0.205,
      metalness: 0.38,
      clearcoat: 1,
      clearcoatRoughness: 0.093,
    })
  const cherry = lacquer(0xd6020b),
    dark = lacquer(0xa5050c),
    rim = lacquer(0xf21a18)
  const chrome = mat(0xfff3dd, 0.138, 0.96),
    nickel = mat(0xfff8ec, 0.208, 0.91)
  const gap = mat(0x170e12, 0.38, 0.38),
    black = mat(0x0e0606, 0.91)
  const gold = mat(0xffb949, 0.21, 0.78, { emissive: 0x61360a })
  const lamp = mat(0xffe6a4, 0.24, 0.17, { emissive: 0xffae51, emissiveIntensity: 0.75 })
  shade(root, 0, 0.002, 0, 9, 6.6, 0.67, 0x510005)
  shade(root, 0, 0.003, 0, 6.55, 3.8, 0.96, 0x3c0004)
  for (const x of [-1.88, 1.88])
    for (const z of [-0.88, 1.1]) {
      cyl(root, gap, x, 0.127, z, 0.32, 0.24, 0.284)
      cyl(root, chrome, x, 0.18, z, 0.309, 0.074)
      shade(root, x, 0.004, z, 1.3, 1.5, 0.9, 0x290109)
    }
  box(root, chrome, 0, 0.36, 0, 4.87, 0.32, 3.19, 0.137, 6)
  box(root, gap, 0, 0.475, 0, 4.81, 0.076, 3.16, 0.038)
  cast(root, dark, 4.24, -1.34, 4.44, 7.27, 2.2, 1.16, 0.185, 0, 0.25, true)
  cast(root, cherry, 4.26, 0.63, 4.33, 7.28, 0.45, 1.14, 0.132, 0, 0.25, true)
  cast(root, rim, 4.26, 1.038, 4.47, 7.42, 0.09, 1.13, 0.061, 0.092, 0.27)
  cast(root, cherry, 4.28, 1.085, 4.27, 7.22, 0.1, 1.03, 0.095, 0.113, 0.2)
  for (const [y, z, w, h] of [
    [7.203, 1.239, 3.83, 0.9],
    [1.82, 1.751, 3.625, 1.91],
  ]) {
    print(root, 0, y, z, w, h, (c, w, h) => {
      c.scale(w, h)
      const g = c.createRadialGradient(0.5, 0.52, 0.11, 0.5, 0.5, 0.622)
      g.addColorStop(0, '#80000000')
      g.addColorStop(0.64, '#3f000023')
      g.addColorStop(1, '#240001b5')
      c.fillStyle = g
      c.beginPath()
      c.roundRect(0, 0, 1, 1, 0.1)
      c.fill()
    })
  }
  print(root, 0, 7.22, 1.278, 3.36, 0.826, (c, w, h) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '600 ' + Math.round(h * 0.91) + 'px Caveat'
    c.fillStyle = '#660010'
    c.fillText('Lucky Reels', w / 2, h * 0.57, w * 0.755)
    c.fillStyle = '#ffeab0'
    c.fillText('Lucky Reels', w / 2, h * 0.535, w * 0.755)
    for (const x of [w * 0.051, w * 0.949]) {
      c.beginPath()
      for (let i = 0; i < 8; i++) {
        const n = i % 2 ? 0.064 : 0.21
        c.lineTo(x + Math.sin((i * pi) / 4) * n * h * 0.74, h * 0.54 + Math.cos((i * pi) / 4) * n * h)
      }
      c.fill()
    }
  })
  const bulbs = []
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.298,
      y = 7.685 - 0.096 * (x / 1.49) ** 4
    ring(root, gold, x, y, 1.265, 0.046, 0.017, 0)
    bulbs.push(ball(root, lamp.clone(), x, y, 1.27, 0.046))
  }
  // Recessed reel housing and chrome trim.
  box(root, black, 0, 5.34, -0.6, 4, 2.91, 0.37, 0.11)
  cast(root, gap, 5.34, 1.13, 4.16, 2.87, 0.32, 0.21, 0.05, 0.22)
  cast(root, chrome, 5.34, 1.25, 4.1, 2.82, 0.21, 0.2, 0.043, 0.144)
  cast(root, nickel, 5.34, 1.34, 3.88, 2.59, 0.138, 0.176, 0.025, 0.054)
  cast(root, gap, 5.34, 1.18, 3.76, 2.47, 0.182, 0.123, 0.036, 0.105)
  cast(root, gold, 5.34, 1.386, 3.634, 2.35, 0.028, 0.11, 0.015, 0.022)
  const paper = mat(0xfff3db, 0.71, 0.005, { map: strip('#ce0b22') })
  const geo = drumGeometry()
  for (const x of [-1.752, -0.586, 0.586, 1.752]) box(root, gap, x, 5.3, 0.52, 0.104, 2.65, 1.697, 0.047)
  const drums = initialLine.map((symbol, i) => {
    const x = (i - 1) * 1.17
    const wheel = mesh(root, geo, paper, x, 5.18, 0.107)
    wheel.rotation.x = stopAngle(symbol)
    for (const s of [-1, 1]) {
      const border = cyl(root, chrome, x + s * 0.56, 5.18, 0.107, 1.383, 0.018, 1.383, 72)
      border.rotation.z = pi / 2
    }
    return wheel
  })
  print(root, 0, 5.34, 1.522, 3.59, 2.32, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    for (const [t, col] of [
      [0, '#110601fb'],
      [0.084, '#260e026a'],
      [0.24, '#38160308'],
      [0.51, '#ffffff00'],
      [0.74, '#44100008'],
      [0.92, '#20090192'],
      [1, '#0b0200fb'],
    ])
      g.addColorStop(t, col)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffffff18'
    c.beginPath()
    c.moveTo(0, h * 0.21)
    c.lineTo(w, h * 0.04)
    c.lineTo(w, 0)
    c.lineTo(0, 0)
    c.fill()
  })
  for (const side of [-1, 1]) {
    const flag = cyl(root, rim, side * 1.874, 5.34, 1.535, 0.001, 0.205, 0.12, 3)
    flag.rotation.z = (side * pi) / 2
  }
  box(root, cherry, 0, 1.984, 0, 4.82, 3.036, 3.24, 0.236, 6)
  const deck = group(root, 0, 3.577, 1.527)
  deck.rotation.x = 0.59
  box(deck, dark, 0, -0.235, 0, 4.51, 0.558, 1.16, 0.14)
  box(deck, cherry, 0, -0.111, 0, 4.57, 0.294, 1.16, 0.122)
  const keys = []
  for (let i = 0; i < 4; i++) {
    const x = -1.674 + i * 0.52
    box(deck, gap, x, 0.079, 0.014, 0.468, 0.131, 0.708, 0.07)
    const key = box(deck, chrome, x, 0.158, 0.014, 0.407, 0.152, 0.625, 0.067, 4)
    keys.push(key)
    box(key, nickel, 0, 0.071, 0, 0.348, 0.03, 0.533, 0.015)
  }
  const go = group(deck, 1.62, 0.078, 0)
  for (const [x, r] of [
    [0.735, 0.234],
    [1.62, 0.405],
  ]) {
    cyl(deck, gap, x, 0.068, 0, r, 0.12)
    ring(deck, chrome, x, 0.135, 0, r * 0.91, r * 0.108)
    if (x < 1) cyl(deck, nickel, x, 0.164, 0, r * 0.73, 0.123)
  }
  cyl(go, chrome, 0, 0.129, 0, 0.331, 0.17)
  ball(go, nickel, 0, 0.2, 0, 0.331, 0.069, 0.331)
  cast(root, gap, 1.823, 1.615, 3.82, 2.087, 0.036, 0.212, 0.04)
  cast(root, dark, 1.823, 1.65, 3.685, 1.96, 0.053, 0.172, 0.037)
  cast(root, rim, 1.823, 1.622, 3.94, 2.22, 0.062, 0.27, 0.042, 0.054)
  cast(root, chrome, 1.88, 1.717, 1.847, 0.535, 0.047, 0.097, 0.046)
  cast(root, gap, 1.88, 1.802, 1.711, 0.409, 0.019, 0.074, 0.022)
  cast(root, black, 1.88, 1.836, 1.56, 0.295, 0.009, 0.05, 0.008)
  print(root, 0, 1.261, 1.76, 1.91, 0.293, (c, w, h) => {
    c.font = 'bold ' + h * 0.68 + 'px Georgia'
    c.fillStyle = '#f9cc88'
    c.textAlign = 'center'
    c.fillText('✦  S N O W P O S T  ✦', w / 2, h * 0.74, w * 0.95)
  })
  for (const x of [-1.635, 1.635])
    for (const y of [1.075, 2.59]) {
      ball(root, chrome, x, y, 1.755, 0.056, 0.056, 0.03)
      box(root, gap, x, y, 1.785, 0.073, 0.012, 0.007).rotation.z = 0.34
    }
  const arm = group(root, 2.675, 3.38, 0.808)
  for (const [x, r, d, m] of [
    [2.455, 0.46, 0.265, gap],
    [2.665, 0.393, 0.45, chrome],
    [2.905, 0.323, 0.078, nickel],
  ]) {
    cyl(root, m, x, 3.38, 0.808, r, d).rotation.z = pi / 2
  }
  const shaft = group(arm)
  shaft.rotation.z = -0.11
  cyl(shaft, chrome, 0, 1.769, 0, 0.086, 3.021, 0.12)
  cyl(shaft, nickel, 0, 3.163, 0, 0.13, 0.278, 0.105)
  ball(shaft, cherry, 0, 3.453, 0, 0.365)
  ring(shaft, gold, 0, 3.115, 0, 0.131, 0.017)
  function personalize(color) {
    paper.map.dispose()
    paper.map = strip(color)
  }
  return { root, drums, keys, arm, go, bulbs, personalize }
}
// Narrow softboxes give the enamel, steel rods and ball handle long glossy highlights.
export function photoStudio() {
  const studio = new T.Scene()
  studio.background = new T.Color(0x1b1017)
  function panel(x, y, z, w, h, power) {
    const m = new T.MeshBasicMaterial({ color: new T.Color(power, power * 0.972, power * 0.93) })
    const light = mesh(studio, new T.PlaneGeometry(w, h), m, x, y, z)
    light.lookAt(0, 0, 0)
  }
  panel(-6, 2, 4, 1.35, 11, 8)
  panel(-5, 2, 5.5, 0.36, 9, 4)
  panel(7, 2, 2, 1.2, 11, 10)
  panel(1, 7, -1, 10, 3.3, 4)
  panel(-1, 4, 6, 8, 0.6, 4)
  panel(0, -4, 5, 11, 2, 0.61)
  panel(0, 1.52, 6, 9, 0.48, 0.48)
  panel(-3, -0.4, -5, 1.25, 8, 7)
  panel(4, 2, -5, 1, 11, 4.5)
  studio.dispose = () =>
    studio.children.forEach((o) => {
      o.geometry.dispose()
      o.material.dispose()
    })
  return studio
}
