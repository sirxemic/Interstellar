// People out for a walk, the robot on the porch and the ball game
import {
  BufferGeometry, CapsuleGeometry, Group, Line, LineBasicMaterial, Mesh, SphereGeometry, Vector3
} from 'three'

import { airTime, flight } from './ballistics.js'
import { box, paint } from './parts.js'
import { CROSS_ROADS, RADIUS, bend, random, wrap } from './layout.js'

const skins = [0xd9a67e, 0x8d5a3c, 0xc98f66, 0x5e3b28]
const shirts = [0x8a3b32, 0x33526e, 0x6d7a45, 0xb08a3e, 0x5d4a6e, 0xd8d0c0]

export function createPerson (next) {
  const pick = list => paint(list[Math.floor(next() * list.length)])
  const skin = pick(skins)
  const shirt = pick(shirts)
  const trousers = pick([0x2c3440, 0x5a4a36, 0x34383a])
  const person = new Group()
  const limb = (radius, length, material, x, y) => {
    // Hangs from a pivot so that it can swing
    const pivot = new Group()
    pivot.position.set(x, y, 0)
    const mesh = new Mesh(new CapsuleGeometry(radius, length, 3, 8), material)
    mesh.position.y = -length / 2 - radius / 2
    mesh.castShadow = true
    pivot.add(mesh)
    person.add(pivot)
    return pivot
  }
  const torso = new Mesh(new CapsuleGeometry(0.19, 0.42, 4, 12), shirt)
  torso.position.y = 1.18
  torso.scale.z = 0.65
  const head = new Mesh(new SphereGeometry(0.13, 16, 12), skin)
  head.position.y = 1.67
  const hair = new Mesh(new SphereGeometry(0.14, 16, 8, 0, 7, 0, 1.6), pick([0x2a1c12, 0x6b4a28, 0x9a9690]))
  hair.position.y = 1.69
  torso.castShadow = head.castShadow = true
  person.add(torso, head, hair)

  const limbs = [
    limb(0.085, 0.72, trousers, -0.11, 0.9),
    limb(0.085, 0.72, trousers, 0.11, 0.9),
    limb(0.055, 0.52, shirt, -0.27, 1.45),
    limb(0.055, 0.52, shirt, 0.27, 1.45)
  ]
  return { person, limbs }
}

export class People {

  constructor (scene) {
    const next = random(404)
    this.walkers = []
    for (let i = 0; i < 26; i++) {
      // Most keep to the roads near the farm, where they can be met
      const near = i < 16
      const road = near ? -18 : CROSS_ROADS[Math.floor(next() * CROSS_ROADS.length)]
      const walker = {
        ...createPerson(next),
        x: (next() - 0.5) * (near ? 180 : 1400),
        z: road + 1 + next() * 3,
        direction: next() > 0.5 ? 1 : -1,
        speed: 0.8 + next() * 0.7,
        step: next() * 6
      }
      scene.add(walker.person)
      this.walkers.push(walker)
    }
  }

  update (delta, eye) {
    for (const walker of this.walkers) {
      walker.x = wrap(walker.x + walker.direction * walker.speed * delta)
      walker.step += delta * walker.speed * 4.5
      const { person } = walker
      bend(walker.x, 0, walker.z, person.position)
      person.visible = person.position.distanceToSquared(eye) < 140 * 140
      if (!person.visible) continue

      person.rotation.set(0, walker.direction * Math.PI / 2, walker.x / RADIUS, 'ZYX')
      const swing = Math.sin(walker.step) * 0.55
      walker.limbs[0].rotation.x = swing
      walker.limbs[1].rotation.x = -swing
      walker.limbs[2].rotation.x = -swing * 0.7
      walker.limbs[3].rotation.x = swing * 0.7
    }
  }

}

// The blocky robot: four slabs that walk as two pairs
export function createRobot () {
  const robot = new Group()
  const steel = paint(0x8d9398, { metalness: 0.85, roughness: 0.38 })
  const dark = paint(0x2b2f33, { metalness: 0.6 })
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.2
    box(robot, [0.19, 1.55, 0.22], [x, 0.02, 0], steel)
    for (const y of [0.5, 1.05]) box(robot, [0.195, 0.015, 0.225], [x, y, 0], dark)
  }
  box(robot, [0.34, 0.2, 0.02], [0, 1.2, -0.12], paint(0x0d2430, { emissive: 0x1c6f86, emissiveIntensity: 1.2 }))
  return { group: robot, walls: [[-0.45, 0.45, -0.2, 0.2, 0, 2]] }
}

// A batted ball that follows its true curved path
export class BallGame {

  // house is the map position of the window a perfect hit goes through
  constructor (scene, home) {
    this.home = home
    this.ball = new Mesh(new SphereGeometry(0.22, 16, 12), paint(0xfffbf0, { emissive: 0x777060 }))
    this.trail = new Line(new BufferGeometry(), new LineBasicMaterial({ color: 0xfff2c0, fog: false }))
    this.trail.frustumCulled = false
    scene.add(this.ball, this.trail)
    // Hit straight "up" for an outside observer, fast enough to cross the sky
    this.up = 60
    this.duration = airTime(1, this.up, 0)
    this.time = null
    this.rest()
  }

  // Where the ball comes down, in map coordinates
  get target () {
    const end = flight(this.home[0], 1, this.up, 0, this.duration)
    return [wrap(end.x), this.home[1]]
  }

  rest () {
    bend(this.home[0], 1, this.home[1], this.ball.position)
  }

  near (x, z) {
    return Math.hypot(wrap(x - this.home[0]), z - this.home[1]) < 6
  }

  hit () {
    if (this.time !== null) return false
    this.time = 0
    this.points = []
    return true
  }

  // Returns true at the moment the ball arrives
  update (delta) {
    if (this.time === null) return false
    this.time = Math.min(this.time + delta, this.duration)
    const { x, y } = flight(this.home[0], 1, this.up, 0, this.time)
    bend(x, Math.max(0, y), this.home[1], this.ball.position)
    this.points.push(new Vector3().copy(this.ball.position))
    this.trail.geometry.dispose()
    this.trail.geometry = new BufferGeometry().setFromPoints(this.points)

    if (this.time < this.duration) return false
    this.time = null
    return true
  }

}
