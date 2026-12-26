// Flight inside a spinning cylinder. Seen from outside, a thrown ball goes in a
// straight line: there is no gravity, only the floor moving round under it.
// Turning that line back into the rotating frame gives the curve people see
import { RADIUS } from './layout.js'

export const SPIN = Math.sqrt(9.81 / RADIUS) // rad/s, for one g on the floor

// Map coordinates of the ball at time t, released at (x, y) with the velocity it
// has for an outside observer: towards the axis (up) and round it (along)
export function flight (x, y, up, along, t) {
  const r0 = RADIUS - y
  // Radial and tangential components of the straight line
  const radial = r0 - up * t
  const tangent = along * t
  const r = Math.hypot(radial, tangent)
  const angle = x / RADIUS + Math.atan2(tangent, radial) - SPIN * t
  return { x: angle * RADIUS, y: RADIUS - r }
}

// The same for a throw as the thrower sees it: the floor adds its own speed
export const thrown = (x, y, up, along, t) => flight(x, y, up, along + SPIN * (RADIUS - y), t)

// Seconds until a ball leaving the floor comes down again
export function airTime (y, up, along) {
  const r0 = RADIUS - y
  // |line(t)| = RADIUS
  const a = up * up + along * along
  const b = -2 * r0 * up
  const c = r0 * r0 - RADIUS * RADIUS
  return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a)
}
