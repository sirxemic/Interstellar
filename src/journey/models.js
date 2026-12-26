// The ship, the helper robot and the camp: all of our own design
import {
  CylinderGeometry, DoubleSide, Group, Mesh, SphereGeometry, TorusGeometry
} from 'three'

import { box, cylinder, paint } from '../station/parts.js'

// "Стриж": a swift-shaped shuttle with a round cabin, swept wings and a ring drive.
// The nose points to -z
export function createSwift () {
  const ship = new Group()
  const white = paint(0xe6e8ea, { metalness: 0.45, roughness: 0.35 })
  const teal = paint(0x1f6f78, { metalness: 0.5, roughness: 0.4 })
  const dark = paint(0x22262b, { metalness: 0.6, roughness: 0.3 })
  const glow = paint(0x6fe8ff, { emissive: 0x3fc8ff, emissiveIntensity: 2 })

  const cabin = new Mesh(new SphereGeometry(1.7, 32, 20), white)
  cabin.scale.set(1, 0.8, 1.9)
  cabin.position.set(0, 2.1, -1.2)
  const glass = new Mesh(new SphereGeometry(1.25, 24, 14, 0, Math.PI * 2, 0, 1.25), dark)
  glass.scale.set(0.95, 0.85, 1.5)
  glass.position.set(0, 2.55, -2.4)
  cylinder(ship, [0.5, 1.1, 4], [0, 2.1, 3], teal, 20).rotation.x = Math.PI / 2
  const ring = new Mesh(new TorusGeometry(1.35, 0.22, 12, 32), teal)
  ring.position.set(0, 2.1, 5)
  const core = new Mesh(new CylinderGeometry(0.55, 0.55, 0.25, 24), glow)
  core.rotation.x = Math.PI / 2
  core.position.set(0, 2.1, 5.15)
  ship.add(cabin, glass, ring, core)

  for (const side of [-1, 1]) {
    const inner = box(ship, [2.6, 0.18, 2.2], [side * 2.5, 2, 0.6], white)
    inner.rotation.y = -side * 0.45
    const tip = box(ship, [2.8, 0.12, 1.2], [side * 4.6, 2.25, 2.3], teal)
    tip.rotation.set(0, -side * 0.75, side * 0.18)
    // Landing legs
    const leg = cylinder(ship, [0.1, 0.1, 1.7], [side * 1.6, 0.8, 0.8], dark, 8)
    leg.rotation.z = side * 0.3
    cylinder(ship, [0.45, 0.5, 0.12], [side * 1.85, 0.06, 0.8], dark, 14)
  }
  cylinder(ship, [0.1, 0.1, 1.7], [0, 0.8, -2.8], dark, 8)
  cylinder(ship, [0.4, 0.45, 0.12], [0, 0.06, -2.8], dark, 14)
  ship.traverse(part => { part.castShadow = part.receiveShadow = true })
  return ship
}

// "Жук": a round survey robot on six jointed legs with a single lamp eye
export function createBeetle () {
  const robot = new Group()
  const shell = paint(0xd98a2b, { metalness: 0.5, roughness: 0.45 })
  const dark = paint(0x25282c, { metalness: 0.7 })
  const body = new Mesh(new SphereGeometry(0.42, 24, 16), shell)
  body.scale.y = 0.65
  body.position.y = 0.6
  const eye = new Mesh(new SphereGeometry(0.11, 16, 10), paint(0xbfffe0, { emissive: 0x52ffb0, emissiveIntensity: 1.6 }))
  eye.position.set(0, 0.64, -0.4)
  robot.add(body, eye)
  for (const side of [-1, 1]) {
    for (const z of [-0.28, 0, 0.28]) {
      cylinder(robot, [0.035, 0.035, 0.42], [side * 0.5, 0.56, z], dark, 8).rotation.z = side * 1.15
      cylinder(robot, [0.028, 0.02, 0.56], [side * 0.72, 0.27, z], dark, 8).rotation.z = -side * 0.12
    }
  }
  robot.traverse(part => { part.castShadow = true })
  return robot
}

// A pressure tent of the camp, with its round door towards -z
export function createDome (radius, color) {
  const dome = new Group()
  const skin = paint(color, { roughness: 0.75, side: DoubleSide })
  const rib = paint(0x50565a, { metalness: 0.6 })
  dome.add(new Mesh(new SphereGeometry(radius, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), skin))
  for (let i = 0; i < 4; i++) {
    const hoop = new Mesh(new TorusGeometry(radius * 1.005, 0.05, 6, 40, Math.PI), rib)
    hoop.rotation.y = i / 4 * Math.PI
    dome.add(hoop)
  }
  box(dome, [1.1, 1.7, 0.6], [0, 0.85, -radius + 0.1], rib)
  box(dome, [0.8, 1.4, 0.1], [0, 0.8, -radius - 0.22], paint(0xffd9a0, { emissive: 0xffa94d, emissiveIntensity: 0.8 }))
  dome.traverse(part => { part.castShadow = part.receiveShadow = true })
  return dome
}
