// Where to head so as to reach a target without falling back into the mouth
// that was just left
import { Vector3 } from 'three'

const CLEAR = 6

export function aimPoint (position, target, mouth) {
  // Just out of the mouth: straight away from it first
  if (position.distanceTo(mouth) < CLEAR * 0.6) return position.clone().multiplyScalar(2).sub(mouth)

  const direction = target.clone().sub(position).normalize()
  const along = mouth.clone().sub(position).dot(direction)
  if (along <= 0) return target

  // How far from the mouth the straight path would pass
  const side = position.clone().addScaledVector(direction, along).sub(mouth)
  if (side.length() >= CLEAR * 0.7) return target
  if (side.lengthSq() < 0.01) side.crossVectors(direction, new Vector3(0, 1, 0))
  return mouth.clone().add(side.setLength(CLEAR))
}

// Fast in open space, slow by the mouth, where space is strongly curved
export function autoSpeed (position, target, mouth) {
  const cruise = Math.max(0.8, Math.min(60, position.distanceTo(target) * 0.35))
  return Math.min(cruise, Math.max(0.8, position.distanceTo(mouth) * 1.5))
}
