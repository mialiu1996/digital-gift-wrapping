export const maxSpins = 4
export const symbols = ['gift', 'cherries', 'star', 'heart', 'cat', 'bell', 'candy']
export const initialLine = [1, 0, 2]

// Zero is a gift. Only symbols earned in a spin latch, never the demo line.
// The minimum number of latches increases on every turn after the first.
export function spinLine(previous, turn, random = Math.random) {
  if (!Number.isInteger(turn) || turn < 1 || turn > maxSpins) throw Error('Invalid spin')
  const result = previous.map((symbol) =>
    (turn > 1 && symbol === 0) || random() < 0.39 ? 0 : 1 + Math.floor(random() * (symbols.length - 1)),
  )
  const open = result.map((_, i) => i).filter((i) => result[i] !== 0)
  while (open.length > maxSpins - turn) {
    const [index] = open.splice(Math.floor(random() * open.length), 1)
    result[index] = 0
  }
  // Three identical pictures should always be a win.
  if (result[0] === result[1] && result[1] === result[2]) return [0, 0, 0]
  return result
}

export const stopAngle = (symbol) => ((symbol + 0.5) * 2 * Math.PI) / symbols.length - 0.115
// Accelerate, coast, then brake into the detent with a slight spring recoil.
export function wheelAngle(from, symbol, turns, progress) {
  const tau = 2 * Math.PI
  const to = stopAngle(symbol)
  const distance = turns * tau + ((((to - from) % tau) + tau) % tau)
  if (progress >= 1) return to
  const p = Math.max(0, progress) / 0.88
  if (p >= 1) return to + 0.052 * Math.sin(((progress - 0.88) * Math.PI) / 0.12)
  const a = 0.15,
    b = 0.33
  const path = p < a ? (0.5 * p * p) / a : p < 1 - b ? p - a / 2 : 1 - (a + b) / 2 - (0.5 * (1 - p) ** 2) / b
  return from + (distance * path) / (1 - (a + b) / 2)
}
