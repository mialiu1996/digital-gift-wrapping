import { ribbons } from '../gifts.js'
import * as T from 'three'
import {
  pi,
  TAU,
  V,
  ease,
  mat,
  group,
  mesh,
  box,
  ball,
  ring,
  tube,
  texture,
  face,
  seed,
  brass,
} from './model.js'

// A little tooth in the painted paper catches the light on the lid and side panels.
function paper() {
  return texture((c, w) => {
    const rand = seed(521)
    c.fillStyle = '#faf8f3'
    c.fillRect(0, 0, w, w)
    for (let i = 0; i < 4600; i++) {
      c.fillStyle = rand() > 0.5 ? '#ffffff1c' : '#62231309'
      c.fillRect(rand() * w, rand() * w, 1 + rand() * 2, 5 + rand() * 45)
    }
    const pixels = c.getImageData(0, 0, w, w)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const offset = (rand() - 0.6) * 22
      for (let j = 0; j < 3; j++) pixels.data[i + j] += offset
    }
    c.putImageData(pixels, 0, 0)
  })
}
const bands = mat(0xfff1d8, 0.45, 0.04, { side: T.DoubleSide })
const velvet = new T.MeshPhysicalMaterial({
  color: 0xc4252b,
  metalness: 0.08,
  roughness: 0.44,
  sheen: 0.64,
  sheenRoughness: 0.44,
  sheenColor: 0xf74335,
  side: T.DoubleSide,
})
const hem = mat(0xf19b62, 0.36, 0.48),
  seam = mat(0x870519, 0.54, 0.12)
// Sweep a slightly cupped satin strip. The width vector twists along the spine.
function ribbon(p, coords, width, tail = false, satin = velvet, edging = hem) {
  let path = new T.CatmullRomCurve3(coords.map((a) => V(...a))),
    v = [],
    ix = [],
    N = 70,
    M = satin === velvet ? 20 : 12
  let edges = [[], []],
    cream = []
  for (let i = 0; i <= N; i++) {
    let t = i / N,
      tan = path.getTangent(t),
      side = tail ? V(1, 0, -0.15) : V(0, 0, 1)
    side
      .addScaledVector(tan, -side.dot(tan))
      .normalize()
      .applyAxisAngle(
        tan,
        tail ? 0.25 * Math.sin(t * 7) : (satin === velvet ? 0.76 : 0.47) * Math.sin(t * TAU + 0.6) - 0.2,
      )
    let normal = V().crossVectors(side, tan),
      w = width * (0.58 + 0.42 * Math.pow(Math.sin(t * pi), 0.5))
    if (tail) w = width * (0.65 + 0.35 * t)
    for (let j = 0; j <= M; j++) {
      let u = (j / M) * 2 - 1,
        q = path.getPoint(t - (tail ? 0.062 * (1 - Math.abs(u)) * Math.pow(t, 12) : 0))
      q.addScaledVector(side, u * w * 0.5).addScaledVector(
        normal,
        (0.052 * u * u + 0.035 * Math.cos(2 * pi * u) * Math.pow(Math.cos(t * pi), 8)) * w,
      )
      v.push(...q.toArray())
      if (j === 1 || j === M - 1) edges[j === 1 ? 0 : 1].push(q.toArray())
      let a = i * (M + 1) + j
      if (i * j)
        (satin === velvet && Math.floor((j - 1) / 4) % 2 ? cream : ix).push(
          a - M - 2,
          a - M - 1,
          a,
          a - M - 2,
          a,
          a - 1,
        )
    }
  }
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setIndex([...ix, ...cream])
  if (cream.length) {
    geo.addGroup(0, ix.length, 0)
    geo.addGroup(ix.length, cream.length, 1)
  }
  geo.computeVertexNormals()
  mesh(p, geo, cream.length ? [satin, bands] : satin)
  if (!cream.length) for (let e of edges) tube(p, edging, e, 0.009, 72)
}
function tag(lid, name) {
  let p = group(lid, 1.58, -0.32, 3.26)
  p.rotation.z = 0.31
  p.rotation.y = 0.18
  const t = texture(
    (c, w, h) => {
      c.fillStyle = '#fff0cc'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#9f1d29'
      c.textAlign = 'center'
      c.font = '600 152px Caveat'
      if (!name) c.fillText('For you', w / 2, 375)
      else {
        c.font = '600 104px Caveat'
        c.fillText('For', w / 2, 258)
        c.font = '600 138px Caveat'
        c.fillText(name, w / 2, 389, 437)
      }
      c.translate(253, 482)
      c.rotate(-0.16)
      c.beginPath()
      c.moveTo(0, 32)
      c.bezierCurveTo(-105, -28, -32, -79, 0, -34)
      c.bezierCurveTo(41, -84, 90, -19, 0, 32)
      c.fill()
    },
    512,
    626,
  )
  const pts = [
    [-0.42, 0],
    [0.42, 0],
    [0.73, -0.32],
    [0.73, -1.78],
    [-0.73, -1.78],
    [-0.73, -0.32],
  ]
  let shape = new T.Shape(pts.map((a) => new T.Vector2(...a)))
  let geo = new T.ExtrudeGeometry(shape, {
    depth: 0.052,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 3,
  })
  let uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.46 + 0.5, 1 + uv.getY(i) / 1.78)
  mesh(p, geo, [mat(0xffffff, 0.75, 0, { map: t }), mat(0xcf9e61)])
  let border = pts.map(([x, y]) => [x * 0.913, y * 0.923 - 0.07, 0.072])
  for (let i = 0; i < 6; i++) tube(p, brass, [border[i], border[(i + 1) % 6]], 0.01, 2)
  ball(p, 0x714021, 0, -0.2, 0.073, 0.077, 0.077, 0.01)
  ring(p, brass, 0, -0.2, 0.082, 0.08, 0.019, 0)
  for (let i of [-1, 1])
    tube(
      lid,
      brass,
      [
        [0, 0.17, 0],
        [0.87 + i * 0.09, 0.087, 1.28],
        [1.49 + i * 0.035, 0.085, 2.94],
        [1.56 + i * 0.03, 0, 3.22],
        [1.65 + i * 0.026, -0.51, 3.34],
      ],
      0.019,
    )
  return p
}
export function makeGift(scene) {
  const gift = group(scene),
    lid = group(gift, 0, 5.25, 0),
    panels = []
  let print = paper(),
    wrap = mat(0xf6ede5, 0.63, 0, { map: print }),
    edge = mat(0xf6e2bf, 0.65)
  let strip = print.clone()
  strip.repeat.y = 0.15
  strip.offset.y = 0.41
  let lidwrap = mat(0xf6ede5, 0.63, 0, { map: strip })
  for (let i = 0; i < 4; i++) {
    let root = group(gift)
    root.rotation.y = (i * pi) / 2
    let flap = group(root, 0, 0, 2.93)
    panels.push(flap)
    const f = box(flap, wrap, 0, 2.33, 0, 6, 4.66, 0.14, 0.055)
    face(flap, edge, 0, 2.33, -0.073, 5.94, 4.63).rotation.y = pi
    let rim = group(lid)
    rim.rotation.y = (i * pi) / 2
    box(rim, lidwrap, 0, -0.43, 3.1, 6.34, 0.86, 0.16, 0.069)
    for (let [p, y, z, h] of [
      [flap, 2.3, 0.092, 4.58],
      [rim, -0.418, 3.194, 0.855],
    ]) {
      box(p, seam, 0, y, z, 1.31, h, 0.043, 0.018)
      box(p, velvet, 0, y, z + 0.024, 1.28, h, 0.06, 0.02)
      for (let side of [-1, 1]) box(p, bands, 0.256 * side, y, z + 0.056, 0.256, h, 0.009, 0.003)
    }
    box(rim, velvet, 0, 0.03, 1.58, 1.28, 0.091, 3.21, 0.028)
    for (let side of [-1, 1]) box(rim, bands, 0.256 * side, 0.078, 1.58, 0.256, 0.01, 3.18)
  }
  box(lid, wrap, 0, -0.08, 0, 6.36, 0.16, 6.36, 0.069)
  box(gift, edge, 0, 0.045, 0, 5.98, 0.09, 5.98, 0.04)
  const bow = makeBow(lid)
  bow.position.y = 0.08
  bow.rotation.y = 0.5
  let name = '',
    label = tag(lid, name)
  function personalize(data) {
    if (name !== data.to) {
      lid.remove(label)
      label.traverse((o) => {
        if (Array.isArray(o.material)) {
          o.material[0].map.dispose()
          o.material.forEach((m) => m.dispose())
          o.geometry.dispose()
        } else if (o.geometry?.type === 'TubeGeometry') o.geometry.dispose()
      })
      name = data.to
      label = tag(lid, name)
    }
    const selected = ribbons[data.ribbon]
    const [paperColor, ribbonColor, stripeColor] = [
      [0xbf101a, 0xb20d17, 0xffefd7],
      [0x186449, 0x12523d, 0xffecbd],
      [0x2a559e, 0x193e87, 0xfff2d6],
      [0xf08ca3, 0xbf1636, 0xffafbf],
      [0xe8a324, 0xb51421, 0xffb5c5],
    ][data.ribbon]
    wrap.color.set(paperColor)
    lidwrap.color.copy(wrap.color).multiplyScalar(1.09)
    velvet.color.set(ribbonColor)
    bands.color.set(stripeColor)
    velvet.sheenColor.set(selected.shine)
    seam.color.copy(velvet.color).multiplyScalar(0.48)
  }
  function update(t, time, hover) {
    const u = ease(0.03, 0.44, t),
      fall = ease(0.2, 0.62, t)
    lid.position.y = 5.25 + u * 5.4 + hover * 0.18
    lid.position.x = -u * 1.6
    lid.rotation.z = u * 0.36 + 0.018 * hover
    lid.rotation.x = -0.25 * u
    lid.scale.setScalar(1 - ease(0.25, 0.455, t))
    lid.visible = t < 0.455
    label.rotation.z = 0.31 + Math.sin(time * 1.6) * 0.024 + u * 0.44
    panels.forEach((g, i) => {
      g.rotation.x = (i < 2 ? 1.67 : 1.55) * ease(0.16 + i * 0.023, 0.59 + i * 0.023, t)
      g.scale.y = 1 - ease(0.46, 0.69, t)
      g.visible = t < 0.69
    })
    gift.visible = t < 0.7
    gift.scale.y = 1 - 0.98 * ease(0.62, 0.705, t)
  }
  return { gift, update, personalize }
}

export function makeBow(parent, satin = velvet, edging = hem) {
  let bow = group(parent)

  for (let d of [-1, 1]) {
    let half = group(bow)
    half.scale.x = d
    half.rotation.x = satin === velvet ? 0 : d * 0.075
    ribbon(
      half,
      [
        [0, 0.22, 0],
        [0.88, 1.21, 0.08],
        [1.88, 1.68, -0.08],
        [2.27, 1.27, -0.06],
        [2.32, 0.68, 0.07],
        [1.81, 0.32, 0.13],
        [0.93, 0.31, 0.16],
        [0, 0.36, 0],
      ],
      satin === velvet ? 1.52 : 1.15,
      false,
      satin,
      edging,
    )
    ribbon(
      half,
      satin === velvet
        ? [
            [0, 0.38, 0.15],
            [0.65, 0.27, 0.68],
            [1.27, 0.2, 1.48],
            [1.83, 0.24, d < 0 ? 2.16 : 2.52],
            [2.05, 0.19, d < 0 ? 2.79 : 3.22],
            [2.12, -0.33, d < 0 ? 2.92 : 3.35],
            [2.24, -1.34, d < 0 ? 2.84 : 3.31],
            [2.46, d < 0 ? -2.02 : -2.76, d < 0 ? 2.84 : 3.3],
            [2.76, d < 0 ? -2.52 : -3.29, d < 0 ? 3.11 : 3.58],
          ]
        : [
            [0, 0.38, 0.08],
            [0.68, 0.22, 0.46],
            [1.34, 0.16, 0.9],
            [1.71, 0.12, 1.5],
            [1.92, 0.17, 2.18],
            [2.36, 0.11, 2.65],
          ],
      satin === velvet ? 1.1 : 0.81,
      true,
      satin,
      edging,
    )
  }
  const knot = group(bow, 0, 0.46, 0.04)
  knot.rotation.z = 0.14
  if (satin === velvet) {
    for (let i = -2; i <= 2; i++) {
      const radius = (x) => 0.51 + 0.05 * x * x
      const roll = new T.CylinderGeometry(
        radius((i + 0.5) * 0.4),
        radius((i - 0.5) * 0.4),
        0.202,
        48,
        1,
        false,
      )
      mesh(knot, roll, i % 2 ? bands : satin, -0.2 * i, 0, 0).rotation.z = pi / 2
    }
  } else box(knot, satin, 0, 0, 0, 0.89, 0.87, 1.04, 0.31, 5)
  return bow
}
