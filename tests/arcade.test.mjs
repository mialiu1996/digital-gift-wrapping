import test from 'node:test'
import assert from 'node:assert/strict'
import { nearestPrize, planGrab, travel } from '../src/scene/grip.js'
import { initialLine, symbols, spinLine, stopAngle, wheelAngle } from '../src/scene/reelRules.js'

const gift = { rest: { x: 0, z: 1 } }
const plush = { rest: { x: 1.35, z: 1 } }
const prizes = [gift, plush]
const grab = (x, speed = 0, misses = 0) => planGrab(prizes, gift, { x, z: 1 }, speed, misses)

test('Centering and settling the claw matters. Accuracy improves after misses.', () => {
  assert.equal(grab(0.68).outcome, 'miss')
  assert.equal(grab(0.37).outcome, 'slip')
  assert.equal(grab(0.08, 1.8).outcome, 'slip')
  assert.equal(grab(0.08).outcome, 'catch')
  assert.equal(grab(0.21).outcome, 'slip')
  assert.equal(grab(0.21, 0, 1).outcome, 'catch')
  assert.equal(grab(0.19).toy, gift)
  assert.ok(grab(0.44).slipAt < grab(0.24).slipAt)
})
test('Plush toys can be won only once and a fourth grab always picks up the gift', () => {
  assert.equal(grab(1.35).toy, plush)
  assert.equal(nearestPrize([gift, { ...plush, won: true }], 1.35, 1).toy, gift)
  for (const x of [-1.46, 0, 0.68, 1.35]) {
    const result = grab(x, 8, 3)
    assert.equal(result.toy, gift)
    assert.equal(result.outcome, 'catch')
    assert.equal(result.assisted, true)
    assert.equal(result.x, gift.rest.x)
    assert.equal(result.z, gift.rest.z)
  }
})
test('Trolley movement is independent of frame rate', () => {
  const move = (fps) => {
    let state = [-1.3, 1.8]
    for (let i = 0; i < fps / 2; i++) state = travel(...state, 1.25, 1 / fps)
    return state
  }
  const fast = move(120)
  move(30).forEach((value, i) => assert.ok(Math.abs(value - fast[i]) < 1e-10))
})
test('Reels can win immediately, lock earned gifts, and force a match by the fourth spin', () => {
  assert.deepEqual(
    spinLine(initialLine, 1, () => 0),
    [0, 0, 0],
  )
  let line = initialLine
  for (let turn = 1; turn <= 4; turn++) {
    let i = 0
    const values = [0.99, 0.1, 0.99, 0.3, 0.99, 0.7, 0.95, 0.8, 0.9]
    const next = spinLine(line, turn, () => values[i++])
    assert.equal(next.filter((x) => x === 0).length, turn - 1)
    if (turn > 1)
      line.forEach((v, j) => {
        if (v === 0) assert.equal(next[j], 0)
      })
    line = next
  }
  assert.deepEqual(line, [0, 0, 0])
  assert.throws(() => spinLine(line, 5))
})
test('Every possible partial line locks existing gifts and pays out at the limit', () => {
  for (let mask = 0; mask < 8; mask++) {
    const line = [1, 2, 3].map((n, i) => (mask & (1 << i) ? 0 : n))
    for (let turn = 2; turn <= 4; turn++) {
      const after = spinLine(line, turn, () => 0.83)
      line.forEach((n, i) => {
        if (n === 0) assert.equal(after[i], 0)
      })
      assert.ok(after.filter((n) => n === 0).length >= turn - 1)
    }
  }
})
test('Each drum starts and finishes exactly on the requested emblem', () => {
  for (let from of symbols.keys())
    for (let to of symbols.keys()) {
      assert.equal(wheelAngle(stopAngle(from), to, 2, 0), stopAngle(from))
      assert.equal(wheelAngle(stopAngle(from), to, 3, 1), stopAngle(to))
      assert.ok(wheelAngle(stopAngle(from), to, 3, 0.6) > stopAngle(from) + 2 * Math.PI)
    }
})
