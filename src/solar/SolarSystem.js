import { Vector3 } from 'three'

import { BODIES, KM_PER_UNIT, SATURN } from './bodies.js'
import { centuriesSinceJ2000, heliocentricPosition, poleDirection } from './ephemeris.js'

// Positions of all bodies, relative to Saturn, which stays at the origin
// (and so does the wormhole next to it)
export default class SolarSystem {

  constructor (time = Date.now()) {
    this.time = time
    this.timeScale = 1

    this.bodies = BODIES.map(body => ({
      ...body,
      radius: body.radiusKm / KM_PER_UNIT,
      axis: poleDirection(body.pole),
      position: new Vector3(),
      spin: 0
    }))

    this.update(0)
  }

  update (delta) {
    this.time += delta * 1000 * this.timeScale

    const centuries = centuriesSinceJ2000(this.time)
    const origin = heliocentricPosition(BODIES[SATURN].orbit, centuries)

    this.bodies.forEach(body => {
      if (body.orbit) {
        heliocentricPosition(body.orbit, centuries, body.position).sub(origin)
      }
      else {
        body.position.copy(origin).negate()
      }

      const turns = (this.time / 3600000 / body.day) % 1
      body.spin = turns * 2 * Math.PI
    })
  }

  // Body whose surface is closest to the given point
  nearest (point) {
    let result = null

    for (const body of this.bodies) {
      const altitude = point.distanceTo(body.position) - body.radius
      if (!result || altitude < result.altitude) {
        result = { body, altitude }
      }
    }

    return result
  }

}
