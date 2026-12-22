import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export const pi = Math.PI,
  TAU = pi * 2,
  V = (...a) => new T.Vector3(...a),
  clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n)),
  ease = (a, b, n) => {
    let x = clamp((n - a) / (b - a))
    return x * x * (3 - 2 * x)
  }
const mats = new Map(),
  geos = new Map()
export function mat(color, roughness = 0.54, metalness = 0, extra = {}) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })
}
export function paint(m) {
  if (Array.isArray(m) || m.isMaterial) return m
  if (!mats.has(m)) mats.set(m, mat(m))
  return mats.get(m)
}
export function group(p, x = 0, y = 0, z = 0) {
  let g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  return g
}
export function mesh(p, geo, m, x = 0, y = 0, z = 0) {
  let a = new T.Mesh(geo, paint(m))
  a.position.set(x, y, z)
  a.castShadow = a.receiveShadow = true
  p.add(a)
  return a
}
function cached(key, f) {
  if (!geos.has(key)) geos.set(key, f())
  return geos.get(key)
}
export const box = (p, m, x, y, z, w, h, d, r = 0, s = 2) =>
  mesh(
    p,
    cached([w, h, d, r, s].join(','), () =>
      r ? new RoundedBoxGeometry(w, h, d, s, r) : new T.BoxGeometry(w, h, d),
    ),
    m,
    x,
    y,
    z,
  )
export function ball(p, m, x, y, z, a, b = a, c = a) {
  let o = mesh(
    p,
    cached('ball', () => new T.SphereGeometry(1, 20, 14)),
    m,
    x,
    y,
    z,
  )
  o.scale.set(a, b, c)
  return o
}
export const cyl = (p, m, x, y, z, r, h, b = r, n = 32) =>
  mesh(
    p,
    cached('c' + [r, h, b, n].join(','), () => new T.CylinderGeometry(r, b, h, n)),
    m,
    x,
    y,
    z,
  )
export const ring = (p, m, x, y, z, r, t, rot = pi / 2) => {
  let o = mesh(
    p,
    cached('t' + [r, t], () => new T.TorusGeometry(r, t, 8, 36)),
    m,
    x,
    y,
    z,
  )
  o.rotation.x = rot
  return o
}
export function tube(p, m, points, r = 0.02, n = 20) {
  let path = new T.CatmullRomCurve3(points.map((a) => V(...a)))
  return mesh(p, new T.TubeGeometry(path, n, r, 8, false), m)
}
export function texture(draw, w = 512, h = w) {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  let t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
export function face(p, m, x, y, z, w, h) {
  let o = mesh(p, new T.PlaneGeometry(w, h), m, x, y, z)
  o.castShadow = false
  return o
}
export const soft = texture((c, w) => {
  let g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
  for (let [x, v] of [
    [0, 1],
    [0.28, 0.8],
    [0.62, 0.24],
    [1, 0],
  ])
    g.addColorStop(x, 'rgba(255,255,255,' + v + ')')
  c.fillStyle = g
  c.fillRect(0, 0, w, w)
}, 128)
export function shade(p, x, y, z, w, d, a = 0.42, color = 0x5a2c15) {
  let s = face(
    p,
    new T.MeshBasicMaterial({ color, map: soft, transparent: true, opacity: a, depthWrite: false }),
    x,
    y,
    z,
    w,
    d,
  )
  s.rotation.x = -pi / 2
  s.receiveShadow = false
  s.raycast = () => {}
  return s
}
export function seed(k = 1) {
  return () => (k = (Math.imul(1664525, k) + 1013904223) >>> 0) / 4294967296
}
export const brass = mat(0xe8a947, 0.29, 0.63),
  silver = mat(0xd9d8ce, 0.22, 0.78),
  dark = 0x43312b,
  ivory = 0xffefc9,
  red = mat(0xe6391c, 0.24, 0.14),
  oak = 0xd89050,
  olive = 0x95ac33,
  leaf = 0x579238
