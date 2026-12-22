import * as T from 'three'
import {
  pi,
  TAU,
  V,
  clamp,
  ease,
  mat,
  group,
  mesh,
  box,
  ball,
  cyl,
  ring,
  tube,
  texture,
  face,
  seed,
  shade,
  brass,
  silver,
  dark,
  ivory,
  red,
  oak,
  olive,
  leaf,
  soft,
} from './model.js'

const pine = 0x346637,
  amber = 0xffb52c,
  cream = 0xfff0d7,
  cocoa = 0x804632,
  mint = 0xb3ce60,
  flame = 0xf05423,
  teal = 0x519d91
const enamel = mat(0xe43415, 0.23, 0.14),
  lemon = mat(0xffc526, 0.27, 0.15),
  wood = mat(0xe6a765, 0.6)
function grain() {
  return texture((c, w) => {
    let r = seed(22)
    for (let i = 0; i < 12; i++) {
      let x = (w / 12) * i
      c.fillStyle = ['#eabe85', '#edc184', '#f0c992', '#e8b87d'][i % 4]
      c.fillRect(x, 0, w / 12 + 1, w)
      c.strokeStyle = '#b78458'
      c.lineWidth = 2
      c.strokeRect(x, 0, w / 12, w)
      for (let j = 0; j < 90; j++) {
        let u = x + 6 + r() * (w / 12 - 12),
          y = r() * w
        c.beginPath()
        c.moveTo(u, y)
        c.bezierCurveTo(u + 3, y + 75, u - 6, y + 150, u, y + 270)
        c.lineWidth = r() * 2
        c.strokeStyle = r() < 0.5 ? '#ffebc534' : '#99502b1a'
        c.stroke()
      }
      for (let y = (i % 3) * 111 + 120; y < w; y += 456) {
        c.fillStyle = '#b98046'
        c.fillRect(x, y, w / 12, 2)
      }
    }
  }, 1024)
}
function checks(a, b, n) {
  return texture((c, w) => {
    c.fillStyle = a
    c.fillRect(0, 0, w, w)
    c.fillStyle = b
    c.globalAlpha = 0.52
    for (let i = 0; i < n; i += 2) {
      c.fillRect((i * w) / n, 0, w / n, w)
      c.fillRect(0, (i * w) / n, w, w / n)
    }
  })
}
function tiles() {
  return texture(
    (c, w, h) => {
      c.fillStyle = '#fff0c2'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 14; i++)
        for (let j = 0; j < 5; j++) {
          let x = i * 100,
            y = j * 100
          c.fillStyle = '#808320'
          c.beginPath()
          c.roundRect(x + 2, y + 2, 97, 97, 19)
          c.fill()
          c.fillStyle = ['#bcc950', '#a6bb42', '#c2ca60'][(i + j * 2) % 3]
          c.beginPath()
          c.roundRect(x + 3, y + 3, 94, 91, 18)
          c.fill()
          c.strokeStyle = '#efeb9e'
          c.lineWidth = 2
          c.stroke()
          c.save()
          c.translate(x + 50, y + 50)
          c.rotate(-0.53)
          c.strokeStyle = '#92a03f'
          for (let d of [-1, 1]) {
            c.beginPath()
            c.moveTo(0, -29)
            c.quadraticCurveTo(d * 33, 0, 0, 29)
            c.stroke()
          }
          c.beginPath()
          c.moveTo(0, -29)
          c.lineTo(0, 29)
          c.stroke()
          c.restore()
        }
      for (let i = 0; i <= 14; i++)
        for (let j = 0; j <= 5; j++) {
          c.save()
          c.translate(i * 100, j * 100)
          c.rotate(0.7854)
          c.fillStyle = '#bf3719'
          c.fillRect(-12, -12, 24, 24)
          c.restore()
        }
    },
    1400,
    500,
  )
}
export function makeRoom(scene) {
  const root = group(scene, 0, 0.24),
    items = [],
    moves = [],
    layers = [],
    rand = seed(56)
  const api = { root, items, light: 1, update }
  function action(g, name, fn, note = 659) {
    g.userData = { name, action: fn, note }
    items.push(g)
    return g
  }
  function toggle(g, name, fn, note, initial = 0) {
    let to = initial,
      v = to
    action(g, name, () => (to = 1 - to), note)
    moves.push((dt, t) => {
      v += (to - v) * (1 - Math.exp(-dt * 8))
      if (Math.abs(to - v) < 0.001) v = to
      fn(v, t, to)
    })
    return g
  }
  function play(g, name, fn, note, duration = 1.2) {
    let v = 1
    action(g, name, () => (v = 0), note)
    moves.push((dt, t) => {
      if (v === 1) return
      v = clamp(v + dt / duration)
      fn(v, Math.sin(v * pi), t)
    })
    return g
  }
  function bob(g, name, note = 784, height = 0.18) {
    const y = g.position.y,
      r = g.rotation.z
    return play(
      g,
      name,
      (v, s) => {
        g.position.y = y + s * height
        g.rotation.z = r + Math.sin(v * TAU) * 0.15
      },
      note,
      0.62,
    )
  }
  function layer(p, x, y, z, start, axis = 'y') {
    let g = group(p, x, y, z)
    layers.push({ g, start, axis })
    return g
  }
  // The walls share the back corner. Half-angle and floor height are coupled
  // so both triangular halves stay rigid throughout the unfolding.
  const spine = group(root, -3, 0, -3),
    A = group(spine),
    B = group(spine)
  const back = group(A, 3, 0, 0),
    left = group(B, 3, 0, 0)
  left.rotation.y = pi
  const boards = mat(0xffffff, 0.62, 0, { map: grain(), side: T.DoubleSide })
  const geo = new T.BufferGeometry(),
    verts = new T.BufferAttribute(new Float32Array(18), 3)
  geo.setAttribute('position', verts)
  geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1], 2))
  const paper = mesh(spine, geo, boards)
  paper.frustumCulled = false
  const foot = group(root, 0, 0, 0)
  box(foot, 0xeabe7c, 0, -0.139, 0, 6.17, 0.267, 6.17, 0.09)
  box(foot, 0xffdb98, 0, -0.048, 0, 6.12, 0.084, 6.12, 0.03)
  function finish(surface, material, name, tint) {
    const original = material.color.clone(),
      alternate = new T.Color(tint)
    toggle(surface, name, (v) => material.color.lerpColors(original, alternate, v), 554)
  }
  finish(paper, boards, 'Floor finish', 0xc99c86)
  let tileMat = mat(0xffffff, 0.31, 0.06, { map: tiles() })
  const wallpaper = mat(0xffdf9f, 0.73)
  const splash = group(root),
    walls = group(root)
  for (let p of [left, back]) {
    box(p, wallpaper, 0, 2.52, -0.082, 6.04, 5.1, 0.171, 0.045)
    box(p, 0x885030, 0, 5.095, -0.024, 6.22, 0.19, 0.3, 0.055)
    box(p, 0xf1b465, 0, 4.987, 0.06, 6.05, 0.049, 0.09, 0.014)
    face(p, tileMat, 0, 2.52, 0.012, 6, 2.14)
    box(p, oak, 0, 3.602, 0.036, 5.99, 0.052, 0.075, 0.015)
    box(p, cocoa, 0, 0.122, 0.03, 6, 0.22, 0.13, 0.022)
  }
  finish(splash, tileMat, 'Tile glaze', 0x76ceff)
  finish(walls, wallpaper, 'Wall color', 0xffb29c)
  Object.assign(left.userData, walls.userData)
  Object.assign(back.userData, walls.userData)
  for (let p of [left, back])
    for (let o of p.children) if (o.material === tileMat) Object.assign(o.userData, splash.userData)
  // The diagonal is 6√2. Its horizontal projection equals 6 / cos(θ/2).
  function unfold(t) {
    const f = ease(0.275, 0.704, t),
      theta = (pi / 2) * (1 - (1 - f) ** 2),
      alpha = (pi / 2 - theta) / 2
    A.rotation.y = -alpha
    B.rotation.y = alpha - pi / 2
    const side = 6 * Math.cos(alpha),
      depth = 6 * Math.sin(alpha),
      q = 6 / Math.cos(theta / 2),
      x = q / Math.SQRT2,
      y = Math.sqrt(Math.max(0, 72 - q * q))
    verts.array.set([0, 0, 0, x, y, x, side, 0, depth, 0, 0, 0, depth, 0, side, x, y, x])
    verts.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    foot.scale.y = Math.max(0.001, ease(0.635, 0.736, t))
    foot.visible = t > 0.635
    let scale = 0.42 + 0.58 * ease(0.24, 0.79, t)
    root.scale.setScalar(scale)
    root.position.set(1.3 * (1 - scale), 0.24, 1.3 * (1 - scale))
    for (let { g, start, axis } of layers) {
      let v = ease(start, start + 0.18, t)
      g.visible = v > 0.001
      g.scale[axis] = Math.max(0.001, v)
    }
  }
  function update(progress, t, dt) {
    root.visible = progress > 0.24
    if (!root.visible) return
    if (progress !== 1 || !root.userData.deployed) unfold(progress)
    root.userData.deployed = progress === 1
    for (let fn of moves) fn(dt, t)
  }
  function jar(p, x, y, z, col, size = 1, name = 'Spice jar') {
    let g = group(p, x, y, z)
    g.scale.setScalar(size)
    shade(g, 0, 0.012, 0, 0.53, 0.53, 0.59)
    cyl(g, col, 0, 0.165, 0, 0.15, 0.3)
    ball(g, col, 0, 0.314, 0, 0.15, 0.055, 0.15)
    cyl(g, brass, 0, 0.373, 0, 0.132, 0.065)
    cyl(g, cream, 0, 0.17, 0, 0.151, 0.117)
    ball(g, cocoa, 0, 0.17, 0.153, 0.043, 0.043, 0.009)
    return bob(g, name, 880)
  }
  function cup(p, x, y, z, col, s = 1) {
    let g = group(p, x, y, z)
    g.scale.setScalar(s)
    cyl(g, col, 0, 0.14, 0, 0.171, 0.25, 0.125)
    ring(g, ivory, 0, 0.267, 0, 0.161, 0.015)
    cyl(g, 0x653422, 0, 0.259, 0, 0.15, 0.01)
    ring(g, col, 0.165, 0.15, 0, 0.088, 0.027, 0)
    shade(g, 0, 0.007, 0, 0.51, 0.51)
    return bob(g, 'Cup', 1175)
  }
  function plant(p, x, y, z, s = 1, col = amber) {
    let g = group(p, x, y, z)
    g.scale.setScalar(s)
    cyl(g, col, 0, 0.235, 0, 0.32, 0.46, 0.227)
    ring(g, col, 0, 0.46, 0, 0.309, 0.034)
    cyl(g, dark, 0, 0.465, 0, 0.288, 0.017)
    ring(g, ivory, 0, 0.26, 0, 0.277, 0.022)
    ring(g, ivory, 0, 0.18, 0, 0.26, 0.014)
    let leaves = group(g, 0, 0.47, 0)
    for (let i = 0; i < 23; i++) {
      let stem = group(leaves)
      stem.rotation.y = i * 2.4
      let tilt = group(stem)
      tilt.rotation.z = -(0.13 + i * 0.054)
      let len = 0.55 + rand() * 0.45
      let l = ball(
        tilt,
        [leaf, pine, olive, 0x83b52b, 0x9dbc36][i % 5],
        0.06,
        len * 0.55,
        0,
        0.055,
        len * 0.54,
        0.117,
      )
      l.rotation.z = -0.14
      l.rotation.y = 0.36
      tube(
        tilt,
        0xabc74a,
        [
          [0.008, 0, 0],
          [0.083, len * 0.48, 0],
          [0.129, len * 0.94, 0],
        ],
        0.008,
        5,
      )
    }
    shade(g, 0, 0.01, 0, 1.05, 0.91)
    return play(
      g,
      'Rustle the leaves',
      (v, s) => {
        leaves.rotation.z = Math.sin(v * TAU * 3.5) * 0.49 * (1 - v)
        leaves.rotation.y = s * 0.8
        leaves.scale.y = 1 + 0.09 * s
      },
      988,
      1.62,
    )
  }
  const kitchen = layer(root, 0, 0, 0, 0.641),
    side = group(kitchen)
  side.rotation.y = pi / 2
  // Local occlusion around the toe kicks, shelves and small countertop objects.
  for (let p of [kitchen, side]) {
    for (let i = 0; i < 8; i++) shade(p, -1.69 + i * 0.615, 0.012, -1.632, 1.43, 0.68, 0.26)
  }
  const fr = layer(root, -2.14, 0, 2.09, 0.697)
  fr.rotation.y = pi / 2
  shade(fr, 0, 0.013, 0, 2.66, 2.44)
  // Rounded fridge with a separate freezer, deep shelves and hinged lower door.
  box(fr, enamel, 0, 1.586, -0.21, 1.56, 3.16, 1.08, 0.16, 4)
  box(fr, enamel, 0, 2.663, 0.317, 1.56, 1.026, 0.78, 0.18, 5)
  box(fr, ivory, 0, 1.112, 0.339, 1.41, 1.935, 0.1, 0.047)
  for (let s of [-1, 1]) box(fr, enamel, s * 0.722, 1.1, 0.47, 0.115, 1.99, 0.45, 0.05)
  for (let y of [0.12, 2.063]) box(fr, enamel, 0, y, 0.477, 1.52, 0.17, 0.446, 0.065)
  for (let i = 0; i < 3; i++) {
    let y = 0.391 + i * 0.556
    box(fr, 0xe7fbec, 0, y, 0.541, 1.345, 0.052, 0.318, 0.023)
    for (let j = 0; j < 3; j++)
      jar(fr, (j - 1) * 0.392, y + 0.027, 0.54, [red, amber, teal, mint][(i + j) % 4], 0.89, 'Preserves')
  }
  let door = group(fr, -0.756, 0.067, 0.71)
  box(door, enamel, 0.755, 1.016, 0.091, 1.56, 2.035, 0.316, 0.145, 5)
  box(door, ivory, 0.755, 1.016, -0.075, 1.335, 1.83, 0.045, 0.02)
  for (let y of [0.36, 1.04]) box(door, cream, 0.755, y, -0.149, 1.16, 0.193, 0.145, 0.05)
  function handle(p, x, y, z) {
    box(p, silver, x, y, z, 0.55, 0.092, 0.098, 0.045)
    for (let dx of [-0.212, 0.212]) box(p, silver, x + dx, y, z - 0.076, 0.074, 0.082, 0.135, 0.034)
  }
  handle(door, 1.074, 1.71, 0.335)
  handle(fr, 0.317, 2.396, 0.797)
  for (let [x, y, col] of [
    [-0.36, 2.58, amber],
    [0.08, 2.83, ivory],
    [-0.2, 2.94, mint],
  ]) {
    for (let i = 0; i < 5; i++)
      ball(
        fr,
        col,
        x + 0.076 * Math.sin((i * TAU) / 5),
        y + 0.076 * Math.cos((i * TAU) / 5),
        0.72,
        0.051,
        0.056,
        0.025,
      )
    ball(fr, amber, x, y, 0.75, 0.054)
  }
  let note = group(door, 0.391, 1.465, 0.26)
  note.rotation.z = 0.16
  box(note, 0xffefb5, 0, 0, 0, 0.4, 0.51, 0.017, 0.007)
  for (let i = 0; i < 4; i++)
    box(note, 0xbf8f6e, -0.02, 0.049 - i * 0.063, 0.011, 0.24 - rand() * 0.082, 0.011, 0.005)
  ball(note, 0x4c9477, 0, 0.208, 0.04, 0.063)
  play(
    note,
    'Fridge note',
    (v, s) => {
      note.rotation.z = 0.16 + 0.18 * s * Math.sin(11 * v)
      note.position.z = 0.26 + 0.092 * s
    },
    784,
  )
  const fridgeLight = new T.PointLight(0xfff1cc, 0, 1.94)
  fr.add(fridgeLight)
  fridgeLight.position.set(0, 1.51, 0.872)
  toggle(
    fr,
    'Fridge',
    (v) => {
      door.rotation.y = -v * 2.83
      fridgeLight.intensity = 0.46 * v
    },
    392,
  )
  let check = mat(0xffffff, 0.76, 0, { map: checks('#fffadf', '#a6be33', 16) })
  box(fr, check, 0, 3.161, -0.011, 1.46, 0.079, 1.161, 0.039)
  box(fr, check, -0.759, 2.994, -0.011, 0.053, 0.359, 1.16, 0.026)
  // Base cupboards, countertop, sink and stove.
  const marble = mat(cream, 0.28, 0.05)
  const surfaces = group(kitchen)
  finish(surfaces, marble, 'Countertop', 0x9fcac3)
  function cabinets(p, x, w, n) {
    box(p, cocoa, x, 0.766, -2.3, w, 1.496, 1.289, 0.046)
    box(p, wood, x, 0.079, -2.304, w - 0.12, 0.135, 1.194, 0.036)
    for (let i = 0; i < n; i++) {
      let a = x - w / 2 + (w / n) * (i + 0.5),
        b = w / n
      let drawer = group(p, a, 0.828, -1.653)
      box(drawer, 0xdf9c55, 0, 0, 0, b - 0.03, 1.305, 0.098, 0.034)
      box(drawer, 0xf0b973, 0, 0, 0.048, b - 0.14, 1.178, 0.054, 0.022)
      box(drawer, 0xd18d4e, 0, 0.014, 0.078, b - 0.227, 1.041, 0.023, 0.01)
      ball(drawer, brass, b * 0.282, 0.354, 0.133, 0.066)
      box(drawer, oak, 0, 0, -0.38, b - 0.08, 1.12, 0.685, 0.04)
      toggle(drawer, 'Cupboard', (v) => (drawer.position.z = -1.653 + v * 0.49), 440)
    }
    const counter = box(p, marble, x, 1.58, -2.253, w + 0.095, 0.183, 1.46, 0.079)
    Object.assign(counter.userData, surfaces.userData)
  }
  cabinets(kitchen, 0.74, 4.41, 5)
  cabinets(side, 0.855, 4.19, 4)
  let stove = group(side, 0.22, 0, -2.18)
  box(stove, 0x687421, 0, 0.797, 0.666, 1.533, 1.483, 0.174, 0.078)
  box(stove, 0x97a832, 0, 1.353, 0.77, 1.528, 0.308, 0.085, 0.037)
  for (let i = 0; i < 4; i++) {
    let x = i * 0.346 - 0.519
    ball(stove, dark, x, 1.351, 0.841, 0.105, 0.105, 0.078)
    ring(stove, brass, x, 1.351, 0.897, 0.088, 0.014, 0)
  }
  let oven = group(stove, 0, 0.168, 0.811)
  box(oven, olive, 0, 0.503, 0, 1.458, 1.03, 0.12, 0.052)
  box(oven, dark, 0, 0.479, 0.07, 1.152, 0.623, 0.041, 0.02)
  box(oven, 0x382a26, 0, 0.479, 0.094, 0.971, 0.464, 0.018)
  box(oven, 0x906e47, -0.183, 0.604, 0.105, 0.38, 0.012, 0.007)
  box(oven, silver, 0, 0.914, 0.161, 1.09, 0.061, 0.092, 0.029)
  box(stove, 0x42261c, 0, 0.655, 0.779, 1.278, 0.918, 0.05)
  for (let i = 0; i < 3; i++) ball(stove, 0xd88938, 0.33 * (i - 1), 0.573, 0.786, 0.166, 0.117, 0.04)
  toggle(oven, 'Oven door', (v) => (oven.rotation.x = v * 1.36), 294)
  box(stove, 0x343331, 0, 1.715, -0.015, 1.54, 0.085, 1.106, 0.037)
  for (let i of [-1, 1]) for (let j of [-1, 1]) ring(stove, silver, 0.392 * i, 1.772, 0.259 * j, 0.201, 0.026)
  let burner = mat(0x584d40, 0.46)
  ring(stove, burner, 0.329, 1.811, 0.098, 0.283, 0.034)
  let heat = 0
  toggle(
    stove,
    'Stove',
    (v) => {
      heat = v
    },
    330,
  )
  const kettle = group(stove, 0.322, 1.837, 0.072)
  ball(kettle, lemon, 0, 0.176, 0, 0.302, 0.238, 0.302)
  cyl(kettle, lemon, 0, 0.34, 0, 0.179, 0.124, 0.23)
  ring(kettle, brass, 0, 0.413, 0, 0.189, 0.021)
  ball(kettle, dark, 0, 0.466, 0, 0.069, 0.056, 0.069)
  tube(
    kettle,
    dark,
    [
      [-0.229, 0.234, 0],
      [-0.295, 0.554, 0],
      [0, 0.712, 0],
      [0.283, 0.561, 0],
      [0.24, 0.249, 0],
    ],
    0.036,
  )
  tube(
    kettle,
    lemon,
    [
      [-0.183, 0.154, 0],
      [-0.333, 0.21, 0],
      [-0.463, 0.408, 0],
    ],
    0.078,
  )
  let steam = group(kettle, -0.461, 0.413, 0)
  for (let i = 0; i < 6; i++) {
    let s = ball(
      steam,
      new T.MeshBasicMaterial({ transparent: true, opacity: 0.35, color: 0xfff9ee, depthWrite: false }),
      0,
      0,
      0,
      0.088,
    )
    s.castShadow = false
  }
  toggle(
    kettle,
    'Kettle',
    (v, t) => {
      steam.visible = v > 0.01
      steam.children.forEach((s, i) => {
        let a = (t * 0.55 + i / 6) % 1
        s.position.set(Math.sin(a * 8 + t) * 0.093, a * 0.87, 0)
        s.scale.setScalar(0.039 + 0.096 * a)
        s.material.opacity = 0.61 * (1 - a) * v
      })
      let b = Math.max(heat, v)
      burner.emissive.setRGB(0.19 * b, 0.72 * b, 3 * b)
    },
    1047,
  )
  let pan = group(stove, -0.346, 1.818, 0.235)
  cyl(pan, dark, 0, 0.061, 0, 0.3, 0.12, 0.233)
  box(pan, oak, -0.42, 0.09, 0.083, 0.423, 0.059, 0.089, 0.028)
  let egg = group(pan)
  ball(egg, cream, 0, 0.128, 0, 0.207, 0.03, 0.184)
  ball(egg, amber, 0.028, 0.164, 0.03, 0.102, 0.059, 0.103)
  play(
    pan,
    'Flip the egg',
    (v, s) => {
      egg.rotation.x = v * TAU
      egg.position.y = s * 0.52
    },
    880,
    0.79,
  )
  let hood = layer(left, 0.22, 3.215, 0.06, 0.653, 'z')
  box(hood, olive, 0, 0.985, 0.273, 0.726, 1.431, 0.563, 0.107)
  let canopy = cyl(hood, olive, 0, 0.475, 0.47, 0.558, 0.804, 1.197, 4)
  canopy.rotation.y = pi / 4
  canopy.scale.z = 0.622
  box(hood, silver, 0, 0.067, 0.47, 1.809, 0.12, 1.145, 0.052)
  let hoodLight = new T.PointLight(0xffc567, 0, 2.7)
  hoodLight.position.set(0, -0.061, 0.769)
  hood.add(hoodLight)
  toggle(hood, 'Range light', (v) => (hoodLight.intensity = v * 2.21), 523)

  // Window looks onto the same forest as the gift.
  let windowG = layer(back, 0.157, 3.54, 0.022, 0.603, 'z')
  let view = new T.TextureLoader().load(
    getComputedStyle(document.getElementById('forest')).backgroundImage.slice(5, -2),
  )
  view.colorSpace = T.SRGBColorSpace
  view.repeat.set(0.38, 0.93)
  view.offset.set(0.618, 0.055)
  face(windowG, new T.MeshBasicMaterial({ map: view }), 0, 0, 0.033, 2.32, 2.25)
  for (let x of [-1.17, 0, 1.17])
    box(windowG, cocoa, x, 0, 0.104, x === 0 ? 0.077 : 0.132, 2.38, 0.162, 0.024)
  for (let y of [-1.119, 0.05, 1.125])
    box(windowG, cocoa, 0, y, 0.102, 2.36, y === 0.05 ? 0.078 : 0.145, 0.158, 0.021)
  box(windowG, wood, 0, -1.203, 0.19, 2.704, 0.125, 0.51, 0.041)
  cyl(windowG, brass, 0, 1.257, 0.345, 0.036, 2.93).rotation.z = pi / 2
  let curtains = []
  for (let i = 0; i < 16; i++) {
    let x = (i - 7.5) * 0.167,
      h = 1.16 + 0.059 * Math.cos(i * 1.6)
    let g = group(windowG, x, 1.226, 0.347)
    ring(g, brass, 0, 0, 0, 0.07, 0.015, 0).rotation.y = pi / 2
    box(g, cream, 0, -h / 2 - 0.043, (i % 2) * 0.059, 0.204, h, 0.126, 0.06)
    box(g, 0xffbb60, 0, -h + 0.055, (i % 2) * 0.059 + 0.065, 0.195, 0.026, 0.008)
    curtains.push([g, x])
  }
  toggle(
    windowG,
    'Curtains',
    (v) => {
      for (let [g, x] of curtains) {
        g.position.x = x + v * (Math.sign(x) * 1.018 - 0.66 * x)
        g.scale.x = 1 - v * 0.57
      }
    },
    784,
  )
  plant(windowG, -0.68, -1.131, 0.217, 0.553, ivory)
  jar(windowG, 0.842, -1.131, 0.247, red, 0.815, 'Jam')
  let sink = group(kitchen, 0.085, 1.666, -2.14)
  box(sink, silver, 0, 0.019, 0, 1.499, 0.065, 0.885, 0.03)
  box(sink, 0x59716c, 0, 0.054, 0, 1.318, 0.025, 0.703, 0.012)
  box(sink, 0x91b7ac, 0, 0.07, 0, 1.215, 0.018, 0.611, 0.008)
  tube(
    sink,
    dark,
    [
      [0, 0, -0.488],
      [0, 0.628, -0.488],
      [0, 0.805, -0.296],
      [0, 0.753, -0.074],
      [0, 0.576, -0.055],
    ],
    0.042,
  )
  cyl(sink, brass, 0, 0.135, -0.48, 0.073, 0.27)
  box(sink, brass, 0.135, 0.195, -0.48, 0.238, 0.052, 0.059, 0.022)
  let water = group(sink, 0, 0.565, -0.055)
  cyl(water, 0x90dff1, 0, -0.246, 0, 0.022, 0.502, 0.041)
  let ripple = ring(water, 0xd4fcff, 0, -0.482, 0, 0.15, 0.014)
  ripple.scale.y = 0.67
  toggle(
    sink,
    'Tap',
    (v, t) => {
      water.visible = v > 0.02
      water.scale.y = v
      ripple.scale.x = 0.92 + 0.38 * Math.sin(t * 7)
    },
    740,
  )
  let towel = group(kitchen, -0.371, 1.679, -1.492)
  let gingham = mat(0xffffff, 0.75, 0, { map: checks('#fffedf', '#fec21f', 12) })
  box(towel, gingham, 0, -0.346, 0, 0.596, 0.765, 0.068, 0.032)
  box(towel, gingham, 0, 0.018, -0.133, 0.594, 0.056, 0.283, 0.026)
  play(towel, 'Tea towel', (v, s) => (towel.rotation.x = -s * 0.91), 494)
  // Open shelves with cookware, plates, spices and hanging cups.
  function shelf(p, x, y, w) {
    let g = layer(p, x, y, 0.048, 0.665, 'z')
    box(g, wood, 0, 0.001, 0.293, w, 0.11, 0.587, 0.037)
    for (let d of [-1, 1]) box(g, cocoa, d * w * 0.354, -0.147, 0.14, 0.079, 0.26, 0.267, 0.029)
    let occlusion = shade(g, 0, -0.074, 0.006, w * 1.38, 0.66, 0.47)
    occlusion.rotation.x = 0
    play(g, 'Rattle the shelf', (v, s) => (g.rotation.z = 0.037 * s * Math.sin(16 * v)), 880, 0.71)
    return g
  }
  let pots = shelf(left, -2.03, 3.63, 1.783),
    top = shelf(left, -2.03, 4.36, 1.783),
    china = shelf(left, 2.066, 4.129, 1.675)
  function pot(p, x, col) {
    let g = group(p, x, 0.056, 0.315)
    cyl(g, col, 0, 0.174, 0, 0.255, 0.318, 0.223)
    ring(g, brass, 0, 0.343, 0, 0.266, 0.019)
    for (let d of [-1, 1]) ring(g, brass, d * 0.274, 0.243, 0, 0.077, 0.022, 0)
    let lid = group(g, 0, 0.343, 0)
    ball(lid, col, 0, 0, 0, 0.258, 0.081, 0.258)
    ball(lid, dark, 0, 0.097, 0, 0.065, 0.046, 0.065)
    play(
      g,
      'Pot lid',
      (v, s) => {
        lid.position.y = 0.342 + s * 0.139
        lid.rotation.z = s * 0.3
      },
      988,
      0.71,
    )
  }
  pot(pots, -0.421, 0xbc622e)
  pot(pots, 0.405, teal)
  let roll = group(top, 0, 0.216, 0.281)
  cyl(roll, oak, 0, 0, 0, 0.139, 0.811).rotation.z = pi / 2
  cyl(roll, cocoa, 0, 0, 0, 0.051, 1.28).rotation.z = pi / 2
  play(
    roll,
    'Rolling pin',
    (v, s) => {
      roll.position.z = 0.281 + s * 0.158
      roll.rotation.x = v * TAU
    },
    349,
  )
  for (let i = 0; i < 2; i++) {
    let stack = group(china, i * 0.702 - 0.357, 0.079, 0.32)
    for (let j = 0; j < 5; j++) {
      cyl(stack, cream, 0, j * 0.061, 0, 0.279, 0.073, 0.183)
      ring(stack, i ? teal : 0x465577, 0, j * 0.061 + 0.031, 0, 0.264, 0.014)
    }
    bob(stack, 'Plates', 1175, 0.084)
  }
  let dry = shelf(left, 2.082, 2.57, 1.58)
  for (let i = 0; i < 3; i++) jar(dry, (i - 1) * 0.477, 0.059, 0.298, [amber, 0xd6817c, mint][i], 1.13)
  let rack = layer(back, 2.223, 3.849, 0.042, 0.667, 'z')
  for (let x of [-0.657, 0, 0.657]) box(rack, wood, x, 0, 0.281, 0.077, 1.804, 0.552, 0.024)
  for (let j = 0; j < 4; j++) box(rack, wood, 0, -0.874 + j * 0.58, 0.283, 1.399, 0.077, 0.57, 0.026)
  for (let i = 0; i < 6; i++)
    cup(
      rack,
      ((i % 2) - 0.5) * 0.65,
      -0.835 + Math.floor(i / 2) * 0.581,
      0.32,
      [amber, teal, cream, red, 0xf5ab99, mint][i],
      1.115,
    )
  cyl(rack, brass, 0, -1.015, 0.399, 0.025, 1.315).rotation.z = pi / 2
  for (let i = 0; i < 3; i++) {
    let mug = cup(rack, (i - 1) * 0.404, -1.449, 0.382, [red, amber, lemon][i], 0.929)
    mug.rotation.z = 0.21
    ring(mug, brass, 0, 0.397, 0, 0.081, 0.016, 0)
  }
  play(rack, 'Cup rack', (v, s) => (rack.rotation.z = 0.034 * s * Math.sin(16 * v)), 1175, 0.72)
  let vine = group(rack, 0.399, 0.919, 0.287)
  cyl(vine, ivory, 0, 0.13, 0, 0.207, 0.26, 0.149)
  for (let j = 0; j < 4; j++) {
    let path = []
    for (let i = 0; i < 13; i++) {
      let a = i / 12,
        u = 0.201 + Math.sin(j * 1.3 + a * 8) * 0.127 + 0.19 * a,
        v = 0.353 - a * (j * 0.26 + 0.79),
        w = 0.153 + 0.245 * Math.sqrt(a) + 0.082 * Math.cos(j)
      path.push([u, v, w])
      let l = ball(
        vine,
        [leaf, pine, olive, mint][(i + j) % 4],
        u + (i % 2) * 0.102,
        v,
        w,
        0.086,
        0.129,
        0.033,
      )
      l.rotation.z = i % 2 ? 0.54 : -0.61
      l.rotation.y = 0.187 * i
    }
    tube(vine, leaf, path, 0.012)
  }
  play(vine, 'Trailing ivy', (v, s) => (vine.rotation.z = Math.sin(v * TAU * 2) * s * 0.338), 880)
  // Espresso machine, bread, tomatoes, utensils, and a checked runner.
  let coffee = group(kitchen, 1.43, 1.677, -2.188)
  shade(coffee, 0, 0.009, 0, 1.64, 1.08, 0.57)
  let sage = mat(0xb7c94c, 0.28, 0.085)
  box(coffee, sage, 0, 0.067, 0, 0.918, 0.134, 0.744, 0.065)
  box(coffee, sage, 0, 0.43, -0.244, 0.881, 0.807, 0.258, 0.088)
  box(coffee, sage, 0, 0.685, 0.061, 0.935, 0.338, 0.682, 0.079)
  for (let i = -1; i < 2; i++) ball(coffee, i === 1 ? red : brass, i * 0.239, 0.687, 0.406, 0.048)
  cyl(coffee, silver, 0, 0.478, 0.144, 0.134, 0.113)
  box(coffee, dark, 0.228, 0.475, 0.142, 0.327, 0.053, 0.063, 0.029)
  cup(coffee, 0.008, 0.141, 0.15, ivory, 0.809)
  let stream = cyl(coffee, cocoa, 0, 0.39, 0.148, 0.019, 0.136)
  stream.visible = false
  play(
    coffee,
    'Brew coffee',
    (v, s) => {
      stream.visible = v > 0.08 && v < 0.87
      stream.scale.y = Math.min(s * 3, 1)
    },
    587,
    2.4,
  )
  let toaster = group(kitchen, 2.446, 1.674, -2.12)
  shade(toaster, 0, 0.009, 0, 1.14, 0.91, 0.61)
  box(toaster, lemon, 0, 0.234, 0, 0.71, 0.467, 0.502, 0.093)
  let toast = group(toaster, 0, 0.391, 0)
  for (let i of [-1, 1]) {
    box(toaster, dark, 0, 0.462, i * 0.102, 0.549, 0.021, 0.111, 0.008)
    box(toast, 0xc9792d, 0, 0, i * 0.102, 0.432, 0.362, 0.084, 0.039)
    box(toast, 0xffd385, 0, 0, i * 0.102 + 0.043, 0.35, 0.29, 0.012, 0.005)
  }
  ball(toaster, silver, 0.249, 0.223, 0.275, 0.066)
  play(
    toaster,
    'Pop the toast',
    (v, s) => {
      toast.position.y =
        0.391 - 0.11 * Math.sin(pi * clamp(v * 2)) + 0.442 * Math.sin(pi * clamp((v - 0.5) * 2))
    },
    1175,
    1.16,
  )
  let board = group(kitchen, -1.03, 1.675, -2.092)
  box(board, wood, 0, 0.041, 0, 0.755, 0.073, 0.668, 0.036)
  for (let i = 0; i < 3; i++) {
    let tomato = group(board, Math.cos(i * 2.091) * 0.193, 0.192, Math.sin(i * 2.091) * 0.18)
    ball(tomato, red, 0, 0, 0, 0.139, 0.126, 0.14)
    for (let j = 0; j < 4; j++) {
      let l = ball(tomato, leaf, 0, 0.123, 0, 0.082, 0.022, 0.033)
      l.rotation.y = j * 0.877
    }
    bob(tomato, 'Tomato', 760 + i * 100)
  }
  bob(board, 'Chopping board', 392, 0.076)
  let tools = group(side, 1.514, 1.671, -2.299)
  cyl(tools, lemon, 0, 0.206, 0, 0.198, 0.397, 0.151)
  for (let i = 0; i < 4; i++) {
    let g = group(tools, 0, 0.279, 0)
    g.rotation.z = (i - 1.5) * 0.279
    cyl(g, i % 2 ? silver : oak, 0, 0.233, 0, 0.022, 0.546)
    ball(g, i % 2 ? silver : oak, 0, 0.526, 0, 0.093, 0.132, 0.029)
  }
  play(tools, 'Utensils', (v, s) => (tools.rotation.z = s * Math.sin(v * 20) * 0.163), 1047)
  let rug = layer(root, -0.167, 0.013, 0.895, 0.692)
  let rugTex = texture(
    (c, w, h) => {
      c.fillStyle = '#ffefc9'
      c.fillRect(0, 0, w, h)
      c.lineWidth = 34
      c.strokeStyle = '#edaa24'
      for (let j = -1; j < 6; j++) {
        c.beginPath()
        for (let x = 0; x <= w; x++) c.lineTo(x, j * 89 + 42 + 26 * Math.sin(x * 0.019 + j * 0.82))
        c.stroke()
      }
      c.strokeStyle = '#ffe0a2'
      c.lineWidth = 15
      c.strokeRect(0, 0, w, h)
    },
    768,
    410,
  )
  box(rug, mat(0xffffff, 0.9, 0, { map: rugTex }), 0, 0.015, 0, 2.282, 0.031, 1.353, 0.015)
  for (let i of [-1, 1])
    for (let j = 0; j < 24; j++) box(rug, ivory, (j - 11.5) * 0.091, 0.011, i * 0.689, 0.045, 0.02, 0.111)
  play(
    rug,
    'Shake the rug',
    (v, s) => {
      rug.rotation.z = 0.092 * s * Math.sin(16 * v)
      rug.position.y = 0.013 + 0.118 * s
    },
    440,
  )
  // A breakfast peninsula with turned legs and two pull-out stools.
  const bar = layer(root, 1.469, 0.01, -0.065, 0.747)
  box(bar, cream, 0, 1.608, 0, 1.27, 0.197, 3.098, 0.097, 4)
  for (let d of [-1, 1]) {
    let leg = group(bar, 0, 0, d * 1.192)
    cyl(leg, cocoa, 0, 0.764, 0, 0.129, 1.528)
    for (let i = 0; i < 3; i++) ball(leg, cocoa, 0, 0.254 + i * 0.49, 0, 0.244, 0.248, 0.244)
    ring(leg, brass, 0, 0.762, 0, 0.245, 0.016)
    shade(leg, 0, 0.014, 0, 0.895, 0.83)
  }
  play(bar, 'Breakfast bar', (v, s) => (bar.position.y = 0.01 + 0.059 * s), 330, 0.52)
  for (let i = 0; i < 2; i++) {
    let stool = layer(root, 2.569, 0.012, 0.984 - i * 1.527, 0.789 + i * 0.026)
    let chair = group(stool)
    chair.rotation.y = i ? -0.141 : 0.11
    for (let d of [-1, 1])
      for (let b of [-1, 1]) cyl(chair, wood, d * 0.274, 0.53, b * 0.307, 0.047, 1.063, 0.055)
    for (let d of [-1, 1]) {
      cyl(chair, wood, 0.291, 1.282, d * 0.312, 0.046, 0.816)
      cyl(chair, wood, 0, 0.386, d * 0.305, 0.036, 0.592).rotation.z = pi / 2
    }
    box(chair, lemon, 0, 1.08, 0, 0.792, 0.174, 0.854, 0.079)
    box(chair, lemon, 0.308, 1.693, 0, 0.177, 0.223, 0.891, 0.081)
    shade(chair, 0, 0.012, 0, 1.24, 1.25)
    toggle(
      chair,
      'Pull up a chair',
      (v) => {
        chair.position.x = 0.473 * v
        chair.rotation.y = (i ? -0.141 : 0.11) + v * (i ? -0.49 : 0.49)
      },
      440 + i * 83,
    )
  }
  cup(bar, 0.131, 1.763, -0.526, 0xe56468, 1.02)
  cyl(bar, 0xf28a82, 0.131, 1.732, -0.526, 0.287, 0.046)
  let plate = group(bar, -0.02, 1.727, 0.265)
  shade(plate, 0, -0.017, 0, 1.16, 1.16, 0.43)
  cyl(plate, cream, 0, 0.013, 0, 0.401, 0.062, 0.328)
  ring(plate, teal, 0, 0.048, 0, 0.369, 0.013)
  for (let i = 0; i < 3; i++) {
    cyl(plate, 0xc77826, 0, 0.089 + i * 0.063, 0, 0.267, 0.067)
    cyl(plate, 0xf6be5f, 0, 0.116 + i * 0.063, 0, 0.266, 0.022)
  }
  box(plate, 0xffdf6c, 0.02, 0.286, 0.018, 0.17, 0.051, 0.157, 0.021).rotation.y = 0.31
  for (let i = 0; i < 4; i++) ball(plate, 0x3c426a, Math.sin(i) * 0.304, 0.105, Math.cos(i) * 0.291, 0.05)
  bob(plate, 'Pancakes', 659)
  let carton = group(kitchen, -1.213, 1.676, -2.691)
  box(carton, ivory, 0, 0.229, 0, 0.304, 0.458, 0.304, 0.016)
  box(carton, teal, 0, 0.203, 0, 0.31, 0.142, 0.31, 0.011)
  for (let i of [-1, 1]) box(carton, cream, i * 0.076, 0.528, 0, 0.232, 0.021, 0.303).rotation.z = -i * 0.795
  box(carton, teal, 0, 0.63, 0, 0.031, 0.072, 0.301)
  bob(carton, 'Milk', 740)
  let bowl = group(bar, 0, 1.709, -1.151)
  cyl(bowl, teal, 0, 0.116, 0, 0.316, 0.231, 0.16)
  for (let i = 0; i < 5; i++)
    ball(bowl, i % 2 ? amber : red, Math.cos(i * 1.26) * 0.151, 0.249, Math.sin(i * 1.26) * 0.157, 0.119)
  bob(bowl, 'Fruit bowl', 988)
  const fern = layer(root, 0.997, 0.012, 2.486, 0.813)
  plant(fern, 0, 0, 0, 1.18, lemon)
  api.bar = bar
  // Pendant and a string of warm bulbs.
  let lamp = layer(root, 0.667, 0, -0.478, 0.722)
  tube(
    lamp,
    dark,
    [
      [0.667, 5.132, -2.485],
      [0.667, 5.132, 0],
      [0.667, 4.159, 0],
    ],
    0.022,
  )
  cyl(lamp, brass, 0.667, 4.243, 0, 0.119, 0.195)
  let shadeMat = mat(0xffaf1d, 0.275, 0.125, { side: T.DoubleSide })
  mesh(lamp, new T.CylinderGeometry(0.147, 0.501, 0.412, 48, 1, true), shadeMat, 0.667, 3.974, 0)
  ring(lamp, brass, 0.667, 3.768, 0, 0.505, 0.027)
  let bulbMat = mat(0xffebad, 0.29)
  ball(lamp, bulbMat, 0.667, 3.746, 0, 0.181, 0.166, 0.181)
  let light = new T.PointLight(0xffba57, 4, 5.41)
  light.position.set(0.667, 3.547, 0.05)
  lamp.add(light)
  let halo = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      color: 0xffb632,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  halo.position.copy(light.position)
  halo.scale.set(1.81, 1.81, 1)
  lamp.add(halo)
  toggle(
    lamp,
    'Pendant light',
    (v) => {
      api.light = v
      bulbMat.emissive.setRGB(3 * v, 1.79 * v, 0.62 * v)
      shadeMat.emissive.setRGB(0.28 * v, 0.079 * v, 0)
      light.intensity = 3.88 * v
      halo.material.opacity = 0.32 * v
    },
    784,
    1,
  )
  let lights = group(back, 0, 0, 0.245)
  let glow = mat(0xffdd85, 0.3)
  let path = []
  for (let i = 0; i <= 26; i++) {
    let x = (i / 26) * 5.87 - 2.95,
      y = 4.987 - 0.14 * Math.abs(Math.sin((i * pi) / 13))
    path.push([x, y, 0])
    if (i % 2 === 1) ball(lights, glow, x, y - 0.038, 0, 0.051, 0.071, 0.051)
  }
  tube(lights, cocoa, path, 0.012, 40)
  toggle(lights, 'Fairy lights', (v) => glow.emissive.setRGB(3 * v, 1.38 * v, 0.24 * v), 1318, 1)
  return api
}
