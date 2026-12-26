import { Vector3 } from 'three'

import { AU_KM, KM_PER_UNIT } from './bodies.js'

const DEG = Math.PI / 180
const OBLIQUITY = 23.4392911 * DEG

export function centuriesSinceJ2000 (milliseconds) {
  const julianDate = milliseconds / 86400000 + 2440587.5
  return (julianDate - 2451545) / 36525
}

// Ecliptic coordinates (z towards north) to scene coordinates (y up)
const eclipticToScene = (x, y, z, target) => target.set(x, z, -y)

// Heliocentric position in scene units
export function heliocentricPosition (orbit, centuries, target = new Vector3()) {
  const [a, e, inclination, longitude, perihelion, node] = orbit.map(([value, rate]) => value + rate * centuries)

  const argument = (perihelion - node) * DEG
  const meanAnomaly = (((longitude - perihelion) % 360 + 540) % 360 - 180) * DEG

  // Kepler's equation M = E - e sin E, solved by Newton's method
  let E = meanAnomaly
  for (let i = 0; i < 8; i++) {
    E -= (E - e * Math.sin(E) - meanAnomaly) / (1 - e * Math.cos(E))
  }

  const scale = a * AU_KM / KM_PER_UNIT
  const u = scale * (Math.cos(E) - e)
  const v = scale * Math.sqrt(1 - e * e) * Math.sin(E)

  const cosW = Math.cos(argument)
  const sinW = Math.sin(argument)
  const cosN = Math.cos(node * DEG)
  const sinN = Math.sin(node * DEG)
  const cosI = Math.cos(inclination * DEG)
  const sinI = Math.sin(inclination * DEG)

  return eclipticToScene(
    (cosW * cosN - sinW * sinN * cosI) * u + (-sinW * cosN - cosW * sinN * cosI) * v,
    (cosW * sinN + sinW * cosN * cosI) * u + (-sinW * sinN + cosW * cosN * cosI) * v,
    sinW * sinI * u + cosW * sinI * v,
    target
  )
}

// Unit vector of a rotation axis given in equatorial coordinates
export function poleDirection ([rightAscension, declination]) {
  const x = Math.cos(declination * DEG) * Math.cos(rightAscension * DEG)
  const y = Math.cos(declination * DEG) * Math.sin(rightAscension * DEG)
  const z = Math.sin(declination * DEG)

  return eclipticToScene(
    x,
    y * Math.cos(OBLIQUITY) + z * Math.sin(OBLIQUITY),
    z * Math.cos(OBLIQUITY) - y * Math.sin(OBLIQUITY),
    new Vector3()
  )
}
