import * as T from 'three'
import { seed, clamp } from './model.js'

const textile = new Image()
textile.src = KNIT_IMAGE
export const yarnReady = Promise.all([textile.decode(), document.fonts.load('900 64px Nunito')])

function surface(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d', { willReadFrequently: true })
}
function wrap(c, value, width) {
  const parts =
    typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null
  const lines = []
  let line = ''
  for (const word of value.split(' ')) {
    const next = line ? line + ' ' + word : word
    if (c.measureText(next).width <= width) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = ''
    if (c.measureText(word).width <= width) {
      line = word
      continue
    }
    const letters = parts ? Array.from(parts.segment(word), (s) => s.segment) : Array.from(word)
    for (const letter of letters) {
      if (c.measureText(line + letter).width > width && line) {
        lines.push(line)
        line = ''
      }
      line += letter
    }
  }
  if (line) lines.push(line)
  return lines
}
function lettering(c, gift, wide) {
  const { to, from, message, url } = gift
  const title = to ? 'For ' + to : 'A gift for you'
  const sender = from ? 'From ' + from : ''
  const host = url ? new URL(url).hostname : ''
  const x = wide ? 1300 : 600,
    limit = wide ? 1040 : 1050
  c.fillStyle = c.strokeStyle = '#fff'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = c.lineCap = 'round'
  function block(value, center, height, size, serif = false, underline = false) {
    if (!value) return
    let lines
    do {
      c.font = serif ? 'bold ' + size + 'px Georgia, serif' : '900 ' + size + 'px Nunito, sans-serif'
      lines = wrap(c, value, limit)
      if (lines.length * size * 1.155 <= height || size <= 24) break
      size -= 2
    } while (true)
    c.lineWidth = serif ? size * 0.034 : Math.max(0.7, size * 0.012)
    lines.forEach((text, i) => {
      const y = center + (i - (lines.length - 1) / 2) * size * 1.155
      c.strokeText(text, x, y, limit)
      c.fillText(text, x, y, limit)
      if (underline) {
        const length = Math.min(limit, c.measureText(text).width)
        c.lineWidth = Math.max(3, size * 0.074)
        c.setLineDash([11, 6])
        c.beginPath()
        c.moveTo(x - length / 2, y + size * 0.6)
        c.lineTo(x + length / 2, y + size * 0.6)
        c.stroke()
        c.setLineDash([])
      }
    })
  }
  const titleY = wide ? (sender ? 198 : 233) : sender ? 211 : 259
  block(title, titleY, sender ? 174 : 255, wide ? 111 : 128, true)
  if (sender) block(sender, wide ? 343 : 345, 110, 62)
  const areaTop = wide ? 401 : 967,
    areaBottom = wide ? 978 : 1360
  if (message)
    block(
      message,
      (areaTop + areaBottom - (host ? 106 : 0)) / 2,
      areaBottom - areaTop - (host ? 106 : 0),
      wide ? 67 : 72,
    )
  if (host) block(host, message ? areaBottom - 43 : (areaTop + areaBottom) / 2, 105, 63, false, true)
  if (!message && !host) block('♥', (areaTop + areaBottom) / 2, 147, 114)
}

// A two-pass distance field models a padded satin stitch inside each glyph.
// The rounded rim follows the outline, even for custom names and non-Latin text.
function embroider(mask) {
  const { width: w, height: h } = mask.canvas
  const image = mask.getImageData(0, 0, w, h),
    a = image.data
  const d = new Float32Array(w * h)
  for (let i = 0; i < d.length; i++) d[i] = a[4 * i + 3] > 90 ? 64 : 0
  for (let i = w + 1; i < d.length - w; i++)
    if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + 1.414, d[i - w + 1] + 1.414)
  for (let i = d.length - w - 2; i > w; i--)
    if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + 1.414, d[i + w - 1] + 1.414)
  const random = seed(131)
  for (let i = w; i < d.length - w; i++) {
    const j = i * 4
    if (!a[j + 3]) continue
    const x = i % w,
      y = Math.floor(i / w)
    const dx = d[i + 1] - d[i - 1],
      dy = d[i + w] - d[i - w]
    const side = Math.abs(dx) / (Math.abs(dx) + Math.abs(dy) + 0.001)
    const stitches = side * Math.cos(y * 0.772 + x * 0.088) + (1 - side) * Math.cos(x * 0.772 - y * 0.092)
    const rim = clamp(1 - d[i] / 6)
    const l = 0.979 + stitches * 0.184 + rim * (0.103 * (dx + dy) - 0.121) + (random() - 0.5) * 0.155
    // Keep colored emoji recognizable while giving them the same raised thread.
    if (Math.min(a[j], a[j + 1], a[j + 2]) < 240) {
      for (let channel = 0; channel < 3; channel++) a[j + channel] *= l
      continue
    }
    a[j] = 255 * l
    a[j + 1] = 237 * l
    a[j + 2] = 196 * l
    if (d[i] < 1.5) a[j + 3] *= 0.68 + random() * 0.32
  }
  mask.putImageData(image, 0, 0)
}
export function knitCard(gift, wide) {
  const w = wide ? 1920 : 1200,
    h = wide ? 1100 : 1500
  const c = surface(w, h)
  c.beginPath()
  c.roundRect(0, 0, w, h, 39)
  c.clip()
  if (!wide) c.drawImage(textile, 0, 0, w, h)
  else {
    // Continue the knit across landscape cards with a reflected repeat of the
    // plain outer stitches, leaving the full tree on the left panel.
    c.drawImage(textile, 0, 0, 880, 1100)
    for (let i = 0; i < 5; i++) {
      c.save()
      c.translate(880 + i * 208 + (i % 2 ? 0 : 208), 0)
      if (i % 2 === 0) c.scale(-1, 1)
      c.drawImage(textile, 0, 0, 256, textile.height, 0, 0, 208, 1100)
      c.restore()
    }
  }
  const mask = surface(w, h)
  lettering(mask, gift, wide)
  embroider(mask)
  c.shadowColor = '#250008dc'
  c.shadowBlur = 6
  c.shadowOffsetX = 2
  c.shadowOffsetY = 6
  c.drawImage(mask.canvas, 0, 0)
  c.shadowBlur = 2
  c.shadowOffsetY = 2
  c.drawImage(mask.canvas, 0, 0)
  const map = new T.CanvasTexture(c.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}
