import * as T from 'three'
import { texture, TAU, face } from './model.js'
import { symbols } from './reelRules.js'

// Hand-painted emblems, arranged bottom-up to follow the drum's angular UVs.
export function strip(color) {
  const cell = 288
  return texture(
    (c, w, h) => {
      const ivory = c.createLinearGradient(0, 0, w, 0)
      for (const [t, col] of [
        [0, '#95664a'],
        [0.04, '#eccba1'],
        [0.13, '#fff1c8'],
        [0.5, '#fff7dd'],
        [0.94, '#ffeabd'],
        [1, '#a47750'],
      ])
        ivory.addColorStop(t, col)
      c.fillStyle = ivory
      c.fillRect(0, 0, w, h)
      symbols.forEach((name, i) => {
        c.save()
        c.translate(w / 2, h - (i + 0.5) * cell)
        c.scale(1.05, 1)
        c.lineCap = c.lineJoin = 'round'
        const red = '#d6132e',
          wine = '#820c25',
          gold = '#ffbb2a',
          dark = '#492039',
          green = '#136853',
          cream = '#fff4c9'
        function shape(d, fill, outline = wine, line = 6) {
          const p = typeof d === 'string' ? new Path2D(d) : d
          if (fill) {
            c.fillStyle = fill
            c.fill(p)
          }
          if (outline) {
            c.strokeStyle = outline
            c.lineWidth = line
            c.stroke(p)
          }
        }
        function dot(x, y, r, fill, line = null) {
          const p = new Path2D()
          p.arc(x, y, r, 0, TAU)
          shape(p, fill, line)
        }
        function sparkle(x, y, size) {
          c.save()
          c.translate(x, y)
          c.scale(size, size)
          shape('M0 -20Q2 -2 14 0Q2 2 0 20Q-2 2 -14 0Q-2 -2 0 -20', '#db8215', null)
          c.restore()
        }
        if (name === 'gift') {
          shape('M0 -39C-90 -144 -108 -12 0 -39C105 -8 91 -146 0 -39Z', gold)
          shape('M-16 -42Q-66 -80 -52 -49Q-48 -41 -16 -42M15 -42Q64 -80 53 -49Q42 -42 15 -42', wine, null)
          shape('M-71 -26H71V79H-71Z', color)
          shape('M-80 -38H80V-4H-80Z', color)
          shape('M-16 -39H16V79H-16Z', gold)
          shape('M-61 7V64M-69 -27H-29M28 -27H54', null, '#ffffffaa', 6)
          dot(0, -45, 17, gold, wine)
          dot(-4, -49, 7, cream)
          sparkle(-89, -70, 0.83)
          sparkle(87, 48, 0.85)
        } else if (name === 'cherries') {
          shape('M-47 20Q-4 -21 19 -87Q45 -33 42 13', null, green, 10)
          shape('M17 -78Q-46 -98 -73 -34Q6 -29 17 -78Z', '#2e9c6e', green)
          for (const x of [-43, 41]) {
            const y = x < 0 ? 37 : 21
            dot(x, y, 43, red, wine)
            dot(x - 13, y - 14, 11, cream)
            dot(x - 24, y + 4, 4, cream)
          }
        } else if (name === 'star') {
          shape('M0 -91L27 -34L90 -27L44 16L55 82L0 51L-55 82L-44 16L-90 -27L-27 -34Z', gold, '#ab5411', 8)
          shape('M0 -69L0 -4L-63 -21L-20 -24Z', cream, null)
          shape('M0 -3L43 62L34 11L67 -19Z', '#ef861f', null)
          sparkle(-78, 52, 0.9)
          sparkle(73, -68, 0.65)
        } else if (name === 'heart') {
          shape('M0 85C-193 -34 -27 -131 0 -48C29 -131 193 -34 0 85Z', red)
          shape('M-61 -17Q-60 -49 -33 -48', null, cream, 12)
          sparkle(84, 39, 1)
        } else if (name === 'cat') {
          shape(
            'M-74 -13L-70 -83L-26 -45Q0 -51 26 -45L70 -83L74 -13C126 110 -126 110 -74 -13Z',
            '#282035',
            dark,
          )
          for (const x of [-33, 33]) {
            dot(x, 5, 20, gold)
            dot(x, 5, 13, '#231829')
            dot(x - 4, 0, 5, cream)
          }
          dot(0, 22, 6, '#ffb0ac')
          sparkle(0, -72, 1.1)
        } else if (name === 'bell') {
          dot(0, -72, 15, gold, wine)
          dot(0, 59, 23, gold, wine)
          shape('M-77 49Q-54 25 -54 -14C-54 -84 54 -84 54 -14Q54 25 77 49Z', gold)
          shape('M-32 -9Q-32 -37 -14 -40', null, cream, 10)
          shape('M-76 42H76Q95 42 76 60H-76Q-95 42 -76 42Z', red)
        } else {
          dot(0, 0, 74, cream, wine)
          for (let j = 0; j < 6; j++) {
            c.rotate(TAU / 6)
            shape('M0 0Q55 -13 69 -17Q68 6 65 21Q34 -9 0 0', red, null)
          }
        }
        c.restore()
      })
    },
    256,
    cell * symbols.length,
  )
}
export function drumGeometry() {
  const coords = [],
    uv = [],
    indices = [],
    n = 112,
    r = 1.38
  for (let i = 0; i <= n; i++) {
    const a = (TAU * i) / n
    for (const side of [0, 1]) {
      coords.push((side - 0.5) * 1.103, r * Math.sin(a), r * Math.cos(a))
      uv.push(side, i / n)
    }
    const j = i * 2
    if (i < n) indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
export function print(p, x, y, z, w, h, draw) {
  const map = texture(draw, 1024, Math.max(32, Math.round((h / w) * 1024)))
  return face(p, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), x, y, z, w, h)
}

export function paintWall(canvas, mid, floor) {
  const w = innerWidth,
    h = innerHeight
  const d = Math.min(devicePixelRatio, 2)
  canvas.width = w * d
  canvas.height = h * d
  const c = canvas.getContext('2d')
  c.scale(d, d)
  const step = Math.max(50, Math.min(w / 8, h * 0.14)),
    level = floor * h
  c.fillStyle = '#ca1529'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ff659d'
  function stripe(x, reverse) {
    const end = mid + (x - mid) * 1.6
    if (!reverse) {
      c.moveTo(x, 0)
      c.lineTo(x, level - h * 0.1)
      c.bezierCurveTo(x, level + h * 0.012, x + (end - x) * 0.12, level, end, h)
    } else {
      c.lineTo(end, h)
      c.bezierCurveTo(x + (end - x) * 0.12, level, x, level + h * 0.012, x, level - h * 0.1)
      c.lineTo(x, 0)
    }
  }
  for (let i = -Math.ceil(w / step); i <= Math.ceil(w / step); i++) {
    const x = mid + step * i
    c.beginPath()
    stripe(x - step / 6, false)
    stripe(x + step / 6, true)
    c.fill()
  }
  const g = c.createLinearGradient(0, 0, 0, h)
  for (const [t, col] of [
    [0, '#82020095'],
    [0.25, '#ff566525'],
    [floor - 0.12, '#8e07003a'],
    [floor, '#83000068'],
    [floor + 0.055, '#fa292031'],
    [1, '#ff73af52'],
  ])
    g.addColorStop(t, col)
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
}
