// Shared links and offline copies always point back to the public Snowpost app.
export const snowpostHome = 'https://snowpost-winter-gifts.vercel.app/'
export const publicGiftUrl = (data) => snowpostHome + '#gift=' + encodeGift(data)

export const ribbons = [
  { name: 'Cranberry', color: '#b40823', shine: '#f74335' },
  { name: 'Evergreen', color: '#116047', shine: '#48ac7e' },
  { name: 'Midnight', color: '#285297', shine: '#83baff' },
  { name: 'Rose', color: '#ce6680', shine: '#ffc2c1' },
  { name: 'Honey', color: '#c07c18', shine: '#ffe287' },
]
export const yarns = [
  { name: 'Scarlet', color: '#b51429', thread: [255, 237, 196] },
  { name: 'Pine', color: '#175537', thread: [255, 169, 208] },
  { name: 'Blueberry', color: '#243f85', thread: [255, 239, 210] },
  { name: 'Mulberry', color: '#702e61', thread: [255, 218, 156] },
  { name: 'Peony', color: '#ef9eb9', thread: [91, 14, 52] },
  { name: 'Oat', color: '#e9d8b8', thread: [19, 68, 49] },
]
export const motifs = ['Fir tree', 'Wishing star', 'Santa', 'Heart', 'Snowman', 'Present']
export const gifts = {
  link: ['Gift link', 'Open gift'],
  code: ['Redeem code', 'Redeem gift'],
  music: ['Song or playlist', 'Listen now'],
  video: ['Video', 'Watch video'],
  file: ['Digital file', 'Open file'],
  voucher: ['Personal voucher', 'Good for'],
  note: ['Just a note', ''],
}
export const hasURL = (kind) => !['note', 'voucher'].includes(kind)
export const requiresURL = (kind) => ['music', 'video', 'file'].includes(kind)
export function giftError(gift) {
  const kind = gift.kind || 'link'
  if (hasURL(kind) && normalizeUrl(gift.url) === null) return 'Use a web address like https://example.com.'
  if (requiresURL(kind) && !gift.url.trim())
    return 'Add a link for your ' + gifts[kind][0].toLowerCase() + '.'
  if (kind === 'code' && !gift.code?.trim()) return 'Enter the redeem code from your gift card.'
  if (kind === 'voucher' && !gift.voucher?.trim()) return 'Write what your voucher is good for.'
  return ''
}
export const original = { to: '', from: '', message: '', url: 'https://jakobulmestrand.com/', ribbon: 0 }
export const empty = { ...original, url: '' }
export const limits = { to: 26, from: 26, message: 140, url: 600 }
export function normalizeUrl(raw) {
  let value = raw.trim()
  if (!value) return ''
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) value = 'https://' + value
  let parsed
  try {
    parsed = new URL(value)
  } catch {
    return null
  }
  if (
    !['https:', 'http:'].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password ||
    !parsed.hostname.includes('.') ||
    /\s/.test(parsed.hostname) ||
    parsed.hostname.length > 78 ||
    parsed.href.length > limits.url
  )
    return null
  return parsed.href
}
export function cleanGift(data) {
  if (!data || typeof data !== 'object' || !Number.isInteger(data.ribbon) || !ribbons[data.ribbon])
    throw Error('Invalid gift')
  if (data.format !== undefined && !['kitchen', 'claw', 'reels'].includes(data.format))
    throw Error('Invalid format')
  let result = { ribbon: data.ribbon }
  for (const [field, options] of [
    ['yarn', yarns],
    ['motif', motifs],
  ]) {
    const value = data[field] === undefined ? 0 : data[field]
    if (!Number.isInteger(value) || !options[value]) throw Error('Invalid design')
    if (value) result[field] = value
  }
  const kind = data.kind === undefined ? 'link' : data.kind
  if (typeof kind !== 'string' || !Object.hasOwn(gifts, kind)) throw Error('Invalid digital gift')
  if (kind !== 'link') result.kind = kind
  for (const [name, max] of [
    ['code', 80],
    ['voucher', 90],
  ]) {
    if ((name === 'code' && kind !== 'code') || (name === 'voucher' && kind !== 'voucher')) continue
    const raw = data[name] === undefined ? '' : data[name]
    if (
      typeof raw !== 'string' ||
      raw.length > max ||
      /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(raw)
    )
      throw Error('Invalid gift detail')
    if (raw.trim()) result[name] = raw.trim()
  }
  if (data.format && data.format !== 'kitchen') result.format = data.format
  for (let [field, max] of Object.entries(limits)) {
    if (typeof data[field] !== 'string' || data[field].length > max) throw Error('Invalid ' + field)
    result[field] = data[field]
      .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .replace(/\s+/gu, ' ')
      .trim()
  }
  result.url = hasURL(kind) ? normalizeUrl(result.url) : ''
  if (result.url === null) throw Error('Invalid link')
  return result
}
// URL-safe UTF-8 data is portable across devices. This is encoding, not encryption.
export function encodeGift(data) {
  const clean = cleanGift(data)
  if (giftError(clean)) throw Error('Incomplete gift')
  const { to, from, message, url, ribbon, format, yarn, motif, kind, code, voucher } = clean
  const scene = format === 'reels' ? 3 : format === 'claw' ? 2 : 1
  const snapshot =
    scene === 3 || yarn || motif || kind
      ? [
          3,
          to,
          from,
          message,
          url,
          ribbon,
          scene,
          yarn || 0,
          motif || 0,
          kind || 'link',
          code || voucher || '',
        ]
      : [scene, to, from, message, url, ribbon]
  const bytes = new TextEncoder().encode(JSON.stringify(snapshot))
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}
export function decodeGift(encoded) {
  if (!encoded || encoded.length > 5000 || !/^[a-z0-9_-]+$/i.test(encoded)) throw Error('Invalid gift')
  let bytes = Uint8Array.from(atob(encoded.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
  let gift = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  if (!Array.isArray(gift)) throw Error('Invalid version')
  const [v, to, from, message, url, ribbon, scene, yarn, motif, kind, detail] = gift
  if ([1, 2].includes(v) && gift.length === 6)
    return cleanGift({ to, from, message, url, ribbon, format: v === 2 ? 'claw' : 'kitchen' })
  if (v !== 3 || gift.length !== 11 || ![1, 2, 3].includes(scene) || typeof detail !== 'string')
    throw Error('Invalid version')
  const data = cleanGift({
    to,
    from,
    message,
    url,
    ribbon,
    format: scene === 3 ? 'reels' : scene === 2 ? 'claw' : 'kitchen',
    yarn,
    motif,
    kind,
    code: detail,
    voucher: detail,
  })
  if (giftError(data)) throw Error('Incomplete gift')
  return data
}
export function giftPage(template, data) {
  return template.replace('content="GIFT_DATA"', 'content="' + encodeGift(data) + '"')
}
