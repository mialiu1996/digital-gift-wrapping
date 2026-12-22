export const ribbons = [
  { name: 'Cranberry', color: '#b40823', shine: '#f74335' },
  { name: 'Evergreen', color: '#116047', shine: '#48ac7e' },
  { name: 'Midnight', color: '#285297', shine: '#83baff' },
  { name: 'Rose', color: '#ce6680', shine: '#ffc2c1' },
  { name: 'Honey', color: '#c07c18', shine: '#ffe287' },
]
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
  if (data.format !== undefined && data.format !== 'claw' && data.format !== 'kitchen')
    throw Error('Invalid format')
  let result = { ribbon: data.ribbon }
  if (data.format === 'claw') result.format = 'claw'
  for (let [field, max] of Object.entries(limits)) {
    if (typeof data[field] !== 'string' || data[field].length > max) throw Error('Invalid ' + field)
    result[field] = data[field]
      .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .replace(/\s+/gu, ' ')
      .trim()
  }
  result.url = normalizeUrl(result.url)
  if (result.url === null) throw Error('Invalid link')
  return result
}
// URL-safe UTF-8 data is portable across devices. This is encoding, not encryption.
export function encodeGift(data) {
  let { to, from, message, url, ribbon, format } = cleanGift(data)
  let bytes = new TextEncoder().encode(
    JSON.stringify([format === 'claw' ? 2 : 1, to, from, message, url, ribbon]),
  )
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}
export function decodeGift(encoded) {
  if (!encoded || encoded.length > 5000 || !/^[a-z0-9_-]+$/i.test(encoded)) throw Error('Invalid gift')
  let bytes = Uint8Array.from(atob(encoded.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
  let gift = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  if (!Array.isArray(gift) || ![1, 2].includes(gift[0]) || gift.length !== 6) throw Error('Invalid version')
  const [, to, from, message, url, ribbon] = gift
  return cleanGift({ to, from, message, url, ribbon, format: gift[0] === 2 ? 'claw' : 'kitchen' })
}
export function giftPage(template, data) {
  return template.replace('content="GIFT_DATA"', 'content="' + encodeGift(data) + '"')
}
