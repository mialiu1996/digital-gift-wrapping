import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeUrl,
  cleanGift,
  encodeGift,
  decodeGift,
  giftPage,
  ribbons,
  empty,
  original,
} from '../src/gifts.js'

test('A link round-trips names, emojis, punctuation, and every ribbon', () => {
  for (const ribbon of ribbons.keys()) {
    const data = {
      to: 'Søren & 李',
      from: 'Júlia',
      message: 'Snö! 🎁 好久不见 ❤️',
      url: 'https://example.com/song?a=1&b=2#listen',
      ribbon,
    }
    const code = encodeGift(data)
    assert.match(code, /^[\w-]+$/)
    assert.deepEqual(decodeGift(code), data)
  }
})
test('The original URL and gifts without a URL both survive sharing', () => {
  for (const gift of [empty, original]) assert.deepEqual(decodeGift(encodeGift(gift)), gift)
})
test('Human-readable domain input becomes HTTPS', () => {
  assert.equal(normalizeUrl(' jakobulmestrand.com '), 'https://jakobulmestrand.com/')
  assert.equal(normalizeUrl('https://example.com/a b'), 'https://example.com/a%20b')
})
test('Invalid and non-web links fail validation in drafts and incoming gifts', () => {
  for (const url of [
    'javascript:alert(1)',
    'mailto:name@example.com',
    'file:///tmp/',
    'https://sender:password@example.com',
    'data:text/html,hi',
    'not a domain',
  ]) {
    assert.equal(normalizeUrl(url), null)
    assert.throws(() => cleanGift({ ...original, url }))
    assert.throws(() => decodeGift(btoa(JSON.stringify([1, 'A', 'B', '', url, 0])).replace(/=+$/, '')))
  }
})
test('An invalid or incomplete gift is never mistaken for a draft', () => {
  for (const bad of [
    '',
    'not-a-gift',
    encodeGift(original).slice(0, -7),
    'A'.repeat(5001),
    btoa('[5,1,2,3,4,5]'),
  ])
    assert.throws(() => decodeGift(bad))
  for (const bad of [
    { to: 'a'.repeat(27) },
    { message: 'a'.repeat(141) },
    { url: 1 },
    { ribbon: 9 },
    { ribbon: -1 },
    { from: null },
  ])
    assert.throws(() => cleanGift({ ...empty, ...bad }))
})
test('A downloaded page only receives validated encoded data', () => {
  const gift = { ...original, message: 'A <script> & "quotes" </script> 🎵' }
  const result = giftPage('<meta name="gift" content="GIFT_DATA">', gift)
  assert.doesNotMatch(result, /<script>|GIFT_DATA/)
  assert.deepEqual(decodeGift(result.split('"')[3]), gift)
})
test('Sharing takes a snapshot that can be opened after the draft changes', () => {
  const draft = { ...original, message: 'First version' }
  const url = encodeGift(draft)
  draft.message = 'Later version'
  assert.equal(decodeGift(url).message, 'First version')
  assert.notEqual(url, encodeGift(draft))
})
test('Claw gifts carry the format and card through links and offline files', () => {
  const message = {
    ...original,
    format: 'claw',
    to: 'Robin',
    from: 'Alex',
    message: 'A prize! 🎉',
    ribbon: 2,
  }
  const encoded = encodeGift(message)
  assert.deepEqual(decodeGift(encoded), message)
  assert.equal(giftPage('<meta content="GIFT_DATA">', message), '<meta content="' + encoded + '">')
  assert.throws(() => encodeGift({ ...message, format: 'unknown' }))
})
test('Legacy kitchen links still open and keep their original URL', () => {
  const old = btoa(JSON.stringify([1, 'A', 'B', 'Hi', '', 0])).replace(/=+$/, '')
  assert.deepEqual(decodeGift(old), { ...empty, to: 'A', from: 'B', message: 'Hi' })
  assert.equal(encodeGift({ ...decodeGift(old), format: 'kitchen' }), old)
})
