// The habitat is designed on a flat map (x around, y up, z along the axis)
// and then rolled into a cylinder. All sizes are in metres
export const RADIUS = 250
export const LENGTH = 2000
export const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export const HOUSE = { x: 0, z: 0 }
export const BARN = { x: 26, z: 14 }

// Rectangles [x, z, width, depth] on the map
export const CORN_FIELDS = [
  [-75, 25, 55, 90],
  [48, -5, 50, 75],
  [-40, 55, 80, 60],
  [-70, -90, 50, 70]
]

export const CROSS_ROADS = [-768, -518, -268, -18, 232, 482, 732]
export const LANES = [-600, -180, 180, 600]
export const ROADS = [
  [-2, -900, 4, 891],
  ...CROSS_ROADS.map(z => [-CIRCUMFERENCE / 2, z, CIRCUMFERENCE, 5]),
  ...LANES.map(x => [x, -LENGTH / 2, 4, LENGTH])
]

// Two canals run the whole length, crossed by bridges at the roads
export const CANALS = [-390, 390]
export const CANAL_WIDTH = 16

export const BASEBALL = [55, -150, 95, 95]
export const HOSPITAL = [-150, 95, 70, 40]
export const HANGAR = [-45, -975, 90, 70]

export const inside = (x, z, [rx, rz, width, depth], margin = 0) =>
  x > rx - margin && x < rx + width + margin && z > rz - margin && z < rz + depth + margin

export const wrap = x => ((x + CIRCUMFERENCE / 2) % CIRCUMFERENCE + CIRCUMFERENCE) % CIRCUMFERENCE - CIRCUMFERENCE / 2

// Repeatable pseudo-random numbers, so the world looks the same every visit
export function random (seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6D2B79F5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Map coordinates to a point inside the cylinder
export function bend (x, y, z, target) {
  const angle = x / RADIUS
  return target.set(Math.sin(angle) * (RADIUS - y), -Math.cos(angle) * (RADIUS - y), z)
}
