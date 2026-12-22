// Positions are in cabinet units. The back row sits on the highest riser.
export const missLimit = 3
export const bedHeight = (z) => 3.817 - z * (0.811 / 1.036)
export const bounds = { x: 1.48, z: 1.13 }
export function nearestPrize(prizes, x, z) {
  let toy = null,
    distance = Infinity
  for (const prize of prizes) {
    if (prize.won) continue
    const d = Math.hypot(prize.rest.x - x, prize.rest.z - z)
    if (d < distance) {
      toy = prize
      distance = d
    }
  }
  return { toy, distance }
}

// The claw has to straddle the prize to lift it, then support its center of mass.
// The smooth-sided parcel is harder to hold than the plush toys. A moving trolley
// loads the outer finger. Allow a little more error with each unsuccessful play.
export function planGrab(prizes, gift, position, speed, misses) {
  if (misses >= missLimit)
    return { outcome: 'catch', toy: gift, x: gift.rest.x, z: gift.rest.z, assisted: true }
  const { x, z } = position
  const { toy, distance } = nearestPrize(prizes, x, z)
  const reach = toy === gift ? 0.49 : 0.54
  if (distance > reach) return { outcome: 'miss', toy: null, x, z }
  const tolerance = (toy === gift ? 0.14 : 0.27) + misses * 0.08
  const error = distance + Math.min(0.23, speed * 0.085)
  if (error <= tolerance) return { outcome: 'catch', toy, x, z }
  // A poor grip gives way sooner. A near win can almost reach the top.
  const weakness = Math.min(1, (error - tolerance) / (reach - tolerance))
  return { outcome: 'slip', toy, x, z, slipAt: 1.88 - 0.43 * weakness }
}

// Critically damped trolley, integrated analytically so motion is frame-rate independent.
export function travel(current, velocity, goal, dt) {
  const rate = 11,
    offset = current - goal,
    slope = velocity + rate * offset,
    decay = Math.exp(-rate * dt)
  return [goal + (offset + slope * dt) * decay, (velocity - rate * slope * dt) * decay]
}
