// The ground of Pristan: rolling dunes and ridges, flat where the camp stands.
// Pure functions, so that walking and drawing agree
export const SIZE = 700
export const GRAVITY = 8.2

export const PLACES = {
  ship: [0, 40],
  camp: [-6, -55],
  fire: [2, -48],
  grave: [-38, -82],
  rift: [-52, -100]
}

const hash = (x, z) => {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return value - Math.floor(value)
}

export function noise2 (x, z) {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const u = fx * fx * (3 - 2 * fx)
  const v = fz * fz * (3 - 2 * fz)
  const a = hash(ix, iz) + (hash(ix + 1, iz) - hash(ix, iz)) * u
  const b = hash(ix, iz + 1) + (hash(ix + 1, iz + 1) - hash(ix, iz + 1)) * u
  return a + (b - a) * v
}

export function heightAt (x, z) {
  const dunes = noise2(x * 0.018, z * 0.018) * 9 + noise2(x * 0.07, z * 0.07) * 1.6 + noise2(x * 0.3, z * 0.3) * 0.18
  // Mountains rise towards the edge of the walkable land
  const far = Math.max(0, Math.hypot(x, z) - 150)
  const ridge = far * far * 0.0022 * (0.3 + noise2(x * 0.013 + 9, z * 0.013))
  // The valley of the camp is levelled
  const flat = Math.min(1, Math.max(0, (Math.hypot(x + 10, (z + 30) * 0.8) - 75) / 60))
  return 2 + (dunes - 2) * flat + noise2(x * 0.3, z * 0.3) * 0.12 + ridge
}
