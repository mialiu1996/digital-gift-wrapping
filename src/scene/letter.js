import * as T from 'three'
import { box, group, mesh, mat, pi, ease, ring, tube, seed, texture } from './model.js'

// All folds have thickness and share the same hinge coordinate system.
// The card travels between the lining and the three overlapping pocket folds.
export function makeLetter(scene) {
  const envelope = group(scene)
  const random = seed(391)
  const grain = texture((c, w, h) => {
    const image = c.createImageData(w, h)
    for (let i = 0; i < image.data.length; i += 4) {
      const shade = 203 + 52 * random()
      image.data.set([shade, shade, shade, 255], i)
    }
    c.putImageData(image, 0, 0)
  }, 256)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  const paper = (color) => mat(color, 0.69, 0.07, { map: grain, side: T.DoubleSide })
  const lining = paper(0x791328)
  const trim = mat(0xffcc79, 0.3, 0.45)
  function fold(parent, coords, z, color) {
    const outline = new T.Shape(coords.map(([x, y]) => new T.Vector2(x, y)))
    const geo = new T.ExtrudeGeometry(outline, {
      depth: 0.014,
      bevelThickness: 0.012,
      bevelSize: 0.014,
      bevelSegments: 2,
    })
    return mesh(parent, geo, paper(color), 0, 0, z)
  }
  box(envelope, lining, 0, 0, -0.17, 6.42, 4.52, 0.107, 0.05)
  for (const d of [-1, 1]) {
    fold(
      envelope,
      [
        [3.2 * d, 2.24],
        [3.2 * d, -2.24],
        [-0.26 * d, -0.41],
      ],
      0.13,
      d === 1 ? 0xc22535 : 0xda3040,
    )
  }
  fold(
    envelope,
    [
      [-3.2, -2.24],
      [0, 0.16],
      [3.2, -2.24],
    ],
    0.17,
    0xe33942,
  )
  tube(
    envelope,
    trim,
    [
      [-3.11, -2.225, 0.204],
      [0, 0.091, 0.204],
      [3.11, -2.225, 0.204],
    ],
    0.015,
    36,
  )
  const flap = group(envelope, 0, 2.24, 0.235)
  fold(
    flap,
    [
      [-3.2, 0],
      [3.2, 0],
      [0.13, -2.636],
      [0, -2.68],
      [-0.13, -2.636],
    ],
    0,
    0xcf2535,
  )
  for (const d of [-1, 1])
    tube(
      flap,
      trim,
      [
        [d * 3.13, -0.014, 0.042],
        [d * 1.67, -1.25, 0.042],
        [0, -2.57, 0.042],
      ],
      0.015,
      8,
    )
  const seal = group(flap, 0, -2.49, 0.103)
  const wax = mat(0x96132b, 0.23, 0.22)
  const disk = mesh(seal, new T.CylinderGeometry(0.501, 0.521, 0.147, 56), wax)
  disk.rotation.x = pi / 2
  ring(seal, wax, 0, 0, 0.074, 0.47, 0.057, 0)
  ring(seal, trim, 0, 0, 0.081, 0.4, 0.013, 0)
  const heart = new T.Shape()
  heart.moveTo(0, -0.245)
  heart.bezierCurveTo(-0.56, 0.116, -0.127, 0.37, 0, 0.139)
  heart.bezierCurveTo(0.127, 0.37, 0.56, 0.116, 0, -0.245)
  mesh(
    seal,
    new T.ExtrudeGeometry(heart, { depth: 0.022, bevelSize: 0.01, bevelThickness: 0.01 }),
    trim,
    0,
    0,
    0.089,
  )
  return function animate(card, phase, at, w, h, width, offset, t, tiltX, tiltY, reduced) {
    const arrive = ease(0.04, 0.31, phase)
    const open = ease(0.31, 0.53, phase)
    const lift = ease(0.485, 0.769, phase)
    const fly = ease(0.68, 0.982, phase)
    const drop = ease(0.58, 0.896, phase)
    const settle = Math.sin(fly * pi)
    const size = Math.min(w * 0.794, h * 0.551, 446)
    const startX = at.x * (1 - arrive)
    const startY = at.y * (1 - arrive) - arrive * h * 0.055
    const scale = size / 6.4
    envelope.visible = !reduced && phase > 0.04 && drop < 1
    envelope.position.set(
      startX + Math.sin(arrive * pi) * size * 0.125,
      startY - h * 0.056 * open - h * 0.76 * drop,
      0,
    )
    envelope.rotation.set(
      -0.58 * (1 - arrive) - 0.5 * drop,
      1.08 * (1 - arrive),
      -0.34 * (1 - arrive) + 0.045 * arrive - 0.33 * drop,
    )
    envelope.scale.setScalar(Math.max(0.001, scale * arrive * (1 - 0.256 * drop)))
    flap.rotation.x = -pi * open
    seal.scale.setScalar(1 - 0.12 * Math.sin(open * pi))
    card.visible = reduced || phase > 0.464
    const resting = width / 6
    if (reduced) {
      card.position.set(0, offset, 0)
      card.scale.setScalar(resting)
      card.rotation.set(0, 0, 0)
      return
    }
    const leaving = 1 - fly
    card.position.set(
      -size * 0.036 * lift * leaving + settle * size * 0.069,
      (startY - h * 0.056 * open + size * 0.378 * lift) * leaving + offset * fly,
      fly * 104,
    )
    card.scale.setScalar(scale * 0.527 * leaving + resting * (fly + 0.068 * settle))
    card.rotation.set(
      -0.17 * settle + tiltX * fly,
      -0.31 * settle + tiltY * fly,
      0.045 * leaving + 0.092 * lift * leaving - 0.068 * settle + 0.012 * Math.sin(t * 1.42) * fly,
    )
  }
}
