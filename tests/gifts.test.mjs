import test from 'node:test'
import assert from 'node:assert/strict'
import {
  publicGiftUrl,
  normalizeUrl,
  cleanGift,
  encodeGift,
  decodeGift,
  giftPage,
  ribbons,
  yarns,
  motifs,
  giftError,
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
test('Every yarn and patch combination survives all three scenes and offline export', () => {
  for (const format of ['kitchen', 'claw', 'reels'])
    for (const yarn of yarns.keys())
      for (const motif of motifs.keys()) {
        const draft = { ...original, format, yarn, motif, from: 'Mika' }
        const sent = encodeGift(draft)
        const received = decodeGift(sent)
        assert.equal(received.format || 'kitchen', format)
        assert.equal(received.yarn || 0, yarn)
        assert.equal(received.motif || 0, motif)
        assert.equal(received.url, original.url)
        assert.equal(giftPage('<meta content="GIFT_DATA">', draft), '<meta content="' + sent + '">')
      }
})
test('Personalized gifts carry only details for the selected type', () => {
  const draft = {
    ...original,
    code: '  Mock-A 21-ß  ',
    voucher: 'one café date ☕',
    yarn: 3,
    motif: 2,
    format: 'claw',
  }
  for (const format of ['claw', 'reels'])
    for (const kind of ['note', 'music', 'file', 'video', 'voucher', 'code', 'link']) {
      const sent = encodeGift({ ...draft, kind, format })
      const data = decodeGift(sent)
      assert.equal(data.kind || 'link', kind)
      assert.equal(data.code, kind === 'code' ? 'Mock-A 21-ß' : undefined)
      assert.equal(data.voucher, kind === 'voucher' ? draft.voucher : undefined)
      assert.equal(data.url, ['voucher', 'note'].includes(kind) ? '' : original.url)
      assert.equal(data.yarn, 3)
      assert.equal(data.motif, 2)
      assert.equal(data.format, format)
      assert.equal(encodeGift(data), sent)
    }
  assert.equal(decodeGift(encodeGift({ ...empty, kind: 'code', code: '000-X' })).code, '000-X')
})
test('An incomplete code, voucher or media link cannot be shared', () => {
  for (const kind of ['music', 'file', 'video', 'code', 'voucher']) {
    const data = { ...empty, kind, code: '   ', voucher: ' ' }
    assert.ok(giftError(data))
    assert.throws(() => encodeGift(data))
  }
  for (const extra of [
    { kind: 'code', code: 'X'.repeat(81) },
    { kind: 'voucher', voucher: 'Y'.repeat(91) },
    { kind: 'code', code: 'x\u202ey' },
    { kind: 'code', code: 'Q', url: 'javascript:alert(1)' },
  ])
    assert.throws(() => encodeGift({ ...empty, ...extra }))
})
test('Malformed version 3 payloads are rejected before rendering', () => {
  const raw = [3, '', '', '', '', 0, 1, 1, 2, 'code', 'DEMO']
  for (const [index, value] of [
    [6, 4],
    [7, yarns.length],
    [7, -1],
    [8, motifs.length],
    [8, 0.5],
    [9, 'constructor'],
    [9, '__proto__'],
    [9, null],
    [10, ''],
    [10, 12],
    [4, 'data:text/html,bad'],
  ]) {
    const gift = raw.slice()
    gift[index] = value
    assert.throws(() => decodeGift(Buffer.from(JSON.stringify(gift)).toString('base64url')))
  }
})
test('Previously shared claw-machine links keep the default design and prize', () => {
  const legacy = Buffer.from(JSON.stringify([2, 'Mika', 'Noa', 'Hi', original.url, 3])).toString('base64url')
  assert.deepEqual(decodeGift(legacy), {
    ...original,
    format: 'claw',
    to: 'Mika',
    from: 'Noa',
    message: 'Hi',
    ribbon: 3,
  })
  assert.equal(encodeGift(decodeGift(legacy)), legacy)
})

test('Recipients share the complete public wrapping, never the retailer or local file URL', () => {
  for (const format of ['kitchen', 'claw', 'reels']) {
    const gift = {
      ...original,
      format,
      to: 'Noël',
      from: 'J',
      message: 'A secret 🎁',
      ribbon: 2,
      yarn: 3,
      motif: 4,
      kind: 'code',
      code: 'GIFT-TEST',
    }
    const url = new URL(publicGiftUrl(gift))
    assert.equal(url.origin, 'https://snowpost-winter-gifts.vercel.app')
    assert.equal(url.pathname, '/')
    assert.equal(url.search, '')
    assert.equal(url.hash, '#gift=' + encodeGift(gift))
    const received = decodeGift(url.hash.slice(6))
    assert.deepEqual(received, cleanGift(gift))
    assert.equal(publicGiftUrl(received), url.href)
  }
})
