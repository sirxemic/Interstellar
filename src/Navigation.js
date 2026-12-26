import { Vector3 } from 'three'

import { KM_PER_UNIT } from './solar/bodies.js'

const MIN_SPEED = 0.05 // scene units per second

export function formatDistance (units) {
  const km = units * KM_PER_UNIT
  if (km >= 1e9) return `${(km / 1e9).toFixed(2)} млрд км`
  if (km >= 1e6) return `${(km / 1e6).toFixed(1)} млн км`
  return `${Math.round(km).toLocaleString('ru-RU')} км`
}

// Cruise speed grows with the distance to the closest object, so that both a
// low orbit and a trip to Neptune are comfortable to fly
export function cruiseSpeed (distance) {
  return Math.max(MIN_SPEED, distance * 0.15)
}

export function distanceToNearest (player, config, solarSystem) {
  const position = player.object.position
  const distances = [position.distanceTo(config.wormhole.position)]

  if (player.galaxy === 0) {
    distances.push(solarSystem.nearest(position).altitude)
  }
  else {
    for (const body of [config.blackhole, config.planet]) {
      distances.push(position.distanceTo(body.position) - body.radius)
    }
  }

  return Math.max(0, Math.min(...distances))
}

// A point from which a body is seen nicely lit, a few radii away
export function viewpoint (body, sun) {
  const toSun = body === sun
    ? new Vector3(0.3, 0.2, 1)
    : sun.position.clone().sub(body.position)
  toSun.normalize()

  const up = new Vector3(0, 1, 0)
  const side = new Vector3().crossVectors(toSun, up).normalize()
  const direction = toSun.addScaledVector(side, 0.8).addScaledVector(up, 0.25).normalize()
  const distance = body.radius * (body === sun ? 3.5 : body.name === 'Сатурн' ? 6 : 3.2)

  return body.position.clone().addScaledVector(direction, distance)
}

// Keeps the player outside solid bodies
export function collide (position, bodies) {
  for (const body of bodies) {
    const offset = position.clone().sub(body.position)
    const minimum = body.radius * 1.05
    if (offset.length() < minimum) {
      position.copy(body.position).add(offset.setLength(minimum))
    }
  }
}
