import { Group } from 'three'

import { box, cylinder, paint } from './parts.js'
import { photoMaterial } from './photo.js'

export function createBarn () {
  const barn = new Group()
  const red = photoMaterial('weathered_planks', { color: [3.6, 1, 0.8] })
  const white = paint(0xe8e2d4)
  const roof = photoMaterial('roof_slates_03', { repeat: 0.5 })

  box(barn, [9, 5, 12], [0, 0, 0], red)
  for (const side of [-1, 1]) {
    const lower = box(barn, [3.4, 0.2, 12.8], [side * 3.6, 5.6, 0], roof)
    lower.rotation.z = -side * 0.75
    const upper = box(barn, [3.4, 0.2, 12.8], [side * 1.45, 7.15, 0], roof)
    upper.rotation.z = -side * 0.3
  }
  box(barn, [5.8, 2.4, 11.9], [0, 5, 0], red)
  box(barn, [3.4, 3.6, 0.1], [0, 0, -6.05], white)
  box(barn, [3, 3.4, 0.14], [0, 0, -6.06], red)
  for (const angle of [-0.72, 0.72]) {
    const brace = box(barn, [0.2, 4.4, 0.18], [0, -0.5, -6.08], white)
    brace.rotation.z = angle
  }
  // Hayloft door, corner boards and a ridge vent
  box(barn, [1.6, 1.5, 0.1], [0, 5.2, -6.0], white)
  box(barn, [1.35, 1.3, 0.14], [0, 5.3, -6.01], red)
  box(barn, [1.45, 0.1, 0.18], [0, 5.9, -6.02], white)
  for (const x of [-4.5, 4.5]) {
    for (const z of [-6, 6]) box(barn, [0.22, 5, 0.22], [x, 0, z], white)
  }
  box(barn, [1.2, 0.8, 1.8], [0, 7.55, 0], white)
  box(barn, [1.6, 0.14, 2.2], [0, 8.35, 0], roof)
  for (let y = 1.5; y < 9; y += 1.5) cylinder(barn, [2.23, 2.23, 0.08], [7.5, y, 2], white, 24)

  cylinder(barn, [2.2, 2.2, 9], [7.5, 0, 2], paint(0x9aa0a4, { metalness: 0.6, roughness: 0.45 }), 20)
  cylinder(barn, [0.1, 2.3, 1.6], [7.5, 9, 2], paint(0x80868a, { metalness: 0.6 }), 20)

  return { group: barn, walls: [[-4.5, 4.5, -6, 6], [5.3, 9.7, -0.2, 4.2]] }
}

export function createWindmill () {
  const mill = new Group()
  const steel = paint(0x8d9296, { metalness: 0.7, roughness: 0.4 })

  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const leg = cylinder(mill, [0.06, 0.08, 11.2], [x * 0.75, 0, z * 0.75], steel, 6)
      leg.rotation.set(-z * 0.11, 0, x * 0.11)
    }
  }
  // Cross braces, a service platform and a ladder
  for (const y of [2.5, 5.5, 8.5]) {
    const half = 0.75 + (5.6 - y) * 0.11
    for (const side of [-1, 1]) {
      box(mill, [half * 2, 0.05, 0.05], [0, y, side * half], steel)
      box(mill, [0.05, 0.05, half * 2], [side * half, y, 0], steel)
    }
  }
  box(mill, [1.3, 0.07, 1.3], [0, 9.9, 0], steel)
  for (let y = 0.3; y < 9.9; y += 0.32) box(mill, [0.42, 0.03, 0.03], [0, y, -(0.78 + (5.6 - y) * 0.11)], steel)
  const rotor = new Group()
  rotor.position.set(0, 11.2, -0.6)
  for (let i = 0; i < 16; i++) {
    const blade = new Group()
    box(blade, [0.34, 1.5, 0.03], [0, 0.55, 0], steel).rotation.y = 0.4
    blade.rotation.z = i / 16 * Math.PI * 2
    rotor.add(blade)
  }
  mill.add(rotor)
  box(mill, [0.05, 0.9, 1.8], [0, 10.8, 0.9], paint(0x9a2f22))

  return { group: mill, rotor, walls: [[-1.4, 1.4, -1.4, 1.4]] }
}

// Post and rail fence around the yard, open at the front for a gate
export function createFence () {
  const fence = new Group()
  const wood = photoMaterial('weathered_planks', { color: [2.4, 2.2, 2] })
  const walls = []

  const run = (x0, z0, x1, z1) => {
    const along = x0 === x1 ? 'z' : 'x'
    const length = Math.abs(along === 'x' ? x1 - x0 : z1 - z0)
    const posts = Math.ceil(length / 2.2)
    for (let i = 0; i <= posts; i++) {
      box(fence, [0.16, 1.15, 0.16], [x0 + (x1 - x0) * i / posts, 0, z0 + (z1 - z0) * i / posts], wood)
    }
    for (const y of [0.45, 0.85]) {
      const size = along === 'x' ? [length, 0.11, 0.09] : [0.09, 0.11, length]
      box(fence, size, [(x0 + x1) / 2, y, (z0 + z1) / 2], wood)
    }
    walls.push([Math.min(x0, x1) - 0.08, Math.max(x0, x1) + 0.08, Math.min(z0, z1) - 0.08, Math.max(z0, z1) + 0.08])
  }
  run(-12, -16, -1.5, -16)
  run(4.5, -16, 9, -16)
  run(-12, 9, 9, 9)
  run(-12, -16, -12, 9)
  run(9, -16, 9, 9)

  return { group: fence, walls }
}

export function createMailbox () {
  const mailbox = new Group()
  const tin = paint(0x2f3b42, { metalness: 0.7, roughness: 0.4 })
  box(mailbox, [0.11, 1.05, 0.11], [0, 0, 0], paint(0x6a5236))
  box(mailbox, [0.24, 0.16, 0.46], [0, 1.05, 0], tin)
  cylinder(mailbox, [0.12, 0.12, 0.46], [0, 0.98, 0], tin, 20).rotation.x = Math.PI / 2
  box(mailbox, [0.02, 0.22, 0.03], [0.14, 1.16, 0.12], paint(0xa02a1c))
  box(mailbox, [0.02, 0.09, 0.13], [0.14, 1.3, 0.17], paint(0xa02a1c))
  return { group: mailbox, walls: [[-0.2, 0.2, -0.25, 0.25, 0, 1.4]] }
}
