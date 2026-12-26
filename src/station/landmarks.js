// The hospital, the ball ground, the Ranger hangar and the canals
import {
  CanvasTexture, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry,
  SRGBColorSpace
} from 'three'

import { box, cylinder, paint } from './parts.js'
import {
  BASEBALL, CANALS, CANAL_WIDTH, CROSS_ROADS, HANGAR, HOSPITAL, LENGTH, RADIUS, bend
} from './layout.js'
import { createSwift } from '../journey/models.js'

function signTexture (lines) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 160
  const context = canvas.getContext('2d')
  context.fillStyle = '#26332c'
  context.fillRect(0, 0, 512, 160)
  context.fillStyle = '#f0e7cf'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  lines.forEach((line, i) => {
    context.font = i ? '30px sans-serif' : 'bold 46px sans-serif'
    context.fillText(line, 256, lines.length > 1 ? 55 + i * 58 : 80)
  })
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

// A board on two posts, readable from the -z side
export function createSign (lines, width = 2.4) {
  const group = new Group()
  const height = width * 0.3125
  for (const x of [-width / 2 + 0.1, width / 2 - 0.1]) box(group, [0.1, 1.1, 0.1], [x, 0, 0], paint(0x6a5236))
  box(group, [width + 0.08, height + 0.08, 0.06], [0, 1.06, 0.01], paint(0x4a3a28))
  const face = new Mesh(new PlaneGeometry(width, height), new MeshStandardMaterial({ map: signTexture(lines), roughness: 0.8 }))
  face.position.set(0, 1.1 + height / 2, -0.03)
  face.rotation.y = Math.PI
  group.add(face)
  return { group, walls: [[-width / 2, width / 2, -0.1, 0.1, 0, 2]] }
}

export function createHospital () {
  const group = new Group()
  const [, , width, depth] = HOSPITAL
  const w = width - 14
  const d = depth - 16
  const white = paint(0xe6e2d6)
  const glass = paint(0x35505e, { roughness: 0.1, metalness: 0.6 })
  const trim = paint(0x8d9296, { metalness: 0.5 })

  box(group, [w, 10.5, d], [0, 0, 0], white)
  for (let floor = 0; floor < 3; floor++) {
    const y = 0.9 + floor * 3.4
    for (let x = -w / 2 + 2.5; x <= w / 2 - 2.5; x += 3.6) {
      for (const side of [-1, 1]) {
        if (floor === 0 && Math.abs(x) < 4) continue
        box(group, [2, 1.9, 0.1], [x, y, side * d / 2], glass)
        box(group, [2.3, 0.12, 0.3], [x, y - 0.12, side * d / 2], trim)
      }
    }
    box(group, [w + 0.6, 0.25, d + 0.6], [0, floor * 3.4 + 3.2, 0], trim)
  }
  // Entrance with a canopy and the cross above it
  box(group, [6, 2.9, 0.12], [0, 0, -d / 2], glass)
  box(group, [9, 0.3, 4], [0, 3.1, -d / 2 - 2], trim)
  for (const x of [-4.2, 4.2]) cylinder(group, [0.14, 0.14, 3.1], [x, 0, -d / 2 - 3.7], trim)
  const red = paint(0xb8261c, { emissive: 0x400400 })
  box(group, [0.9, 2.8, 0.14], [0, 7.3, -d / 2 - 0.1], red)
  box(group, [2.8, 0.9, 0.16], [0, 8.25, -d / 2 - 0.1], red)

  return { group, walls: [[-w / 2, w / 2, -d / 2, d / 2, 0, 11]] }
}

// Home plate is at the -x, -z corner; the field opens towards +x, +z
export function createBallField () {
  const group = new Group()
  const [, , size] = BASEBALL
  const half = size / 2
  const home = [-half + 16, -half + 16]
  const clay = paint(0xa8714a, { roughness: 1 })
  const chalk = paint(0xf0ece0)
  const wire = paint(0x8a9095, { metalness: 0.7 })
  const wood = paint(0x7a5c3a)

  const diamond = box(group, [26, 0.03, 26], [home[0] + 13, 0, home[1] + 13], clay)
  diamond.receiveShadow = true
  box(group, [17, 0.035, 17], [home[0] + 13, 0.002, home[1] + 13], paint(0x5f8a36, { roughness: 1 }))
  cylinder(group, [2.4, 2.7, 0.25], [home[0] + 11, 0, home[1] + 11], clay, 28)
  for (const [x, z] of [[0, 0], [22, 0], [22, 22], [0, 22]]) {
    box(group, [0.55, 0.1, 0.55], [home[0] + x + (x ? 0 : 1.5), 0, home[1] + z + (z ? 0 : 1.5)], chalk)
  }
  box(group, [60, 0.012, 0.12], [home[0] + 31, 0.035, home[1] + 1.5], chalk)
  box(group, [0.12, 0.012, 60], [home[0] + 1.5, 0.035, home[1] + 31], chalk)

  // Backstop, stands and a lamp
  for (let i = 0; i <= 10; i++) {
    box(group, [0.1, 4, 0.1], [home[0] - 6 + i * 1.6, 0, home[1] - 4], wire)
    box(group, [0.1, 4, 0.1], [home[0] - 6, 0, home[1] - 4 + i * 1.6], wire)
  }
  for (let y = 0.5; y <= 4; y += 0.5) {
    box(group, [16, 0.04, 0.04], [home[0] + 2, y, home[1] - 4], wire)
    box(group, [0.04, 0.04, 16], [home[0] - 6, y, home[1] + 4], wire)
  }
  for (let row = 0; row < 4; row++) {
    box(group, [14, 0.4, 0.9], [home[0] + 16, row * 0.45, -half + 6 - row * 0.9], wood)
  }
  cylinder(group, [0.18, 0.25, 12], [half - 6, 0, half - 6], wire, 8)
  box(group, [3, 1, 0.4], [half - 6, 12, half - 6], paint(0xfff3cf, { emissive: 0xfff0c0, emissiveIntensity: 0.8 }))

  return {
    group,
    // Where the batter stands, relative to the middle of the field
    home: [home[0] + 1.5, home[1] + 1.5],
    walls: [
      [home[0] - 6, home[0] + 10, home[1] - 4.1, home[1] - 3.9, 0, 4],
      [home[0] - 6.1, home[0] - 5.9, home[1] - 4, home[1] + 12, 0, 4]
    ]
  }
}

export function createHangar () {
  const group = new Group()
  const [, , width, depth] = HANGAR
  const radius = 24
  const steel = paint(0x8b8f92, { metalness: 0.6, roughness: 0.5, side: DoubleSide })
  const frame = paint(0x55595c, { metalness: 0.7 })

  // Half a tube, open towards the road (+z)
  const shell = new Mesh(new CylinderGeometry(radius, radius, 46, 40, 1, true, -Math.PI / 2, Math.PI), steel)
  shell.rotation.x = -Math.PI / 2
  shell.scale.z = 0.6
  shell.castShadow = shell.receiveShadow = true
  group.add(shell)
  for (let z = -23; z <= 23; z += 7.6) {
    for (let i = 0; i <= 12; i++) {
      const angle = i / 12 * Math.PI
      const rib = box(group, [6.4, 0.25, 0.35], [-Math.cos(angle) * radius, Math.sin(angle) * radius * 0.6, z], frame)
      rib.rotation.z = Math.atan2(Math.cos(angle) * 0.6, Math.sin(angle))
    }
    box(group, [0.6, 0.12, 0.3], [0, radius * 0.6 - 0.5, z], paint(0xfff0d0, { emissive: 0xffe9c0, emissiveIntensity: 2 }))
  }
  box(group, [width - 8, 0.06, depth - 8], [0, 0, 6], paint(0x5f5e5a, { roughness: 0.7 }))
  for (const x of [-11, 11]) {
    const ship = createSwift()
    ship.position.set(x, 0.06, 0)
    ship.rotation.y = Math.PI
    group.add(ship)
  }

  return {
    group,
    walls: [
      [-radius - 0.4, -radius + 0.6, -23, 23, 0, 9],
      [radius - 0.6, radius + 0.4, -23, 23, 0, 9],
      [-15, -7, -6, 7, 0, 4], [7, 15, -6, 7, 0, 4]
    ]
  }
}

// Water running the length of the cylinder, with railed bridges at the roads.
// Returns colliders everywhere except on the bridges
export function createCanals () {
  const group = new Group()
  const water = new MeshStandardMaterial({ color: 0x1f5260, roughness: 0.06, metalness: 0.75 })
  const stone = paint(0x8f897b)
  const walls = []
  const half = CANAL_WIDTH / 2

  for (const x of CANALS) {
    const angle = x / RADIUS
    for (const [dx, width, height, material] of [[0, CANAL_WIDTH, 0.06, water], [-half, 0.7, 0.45, stone], [half, 0.7, 0.45, stone]]) {
      const geometry = new PlaneGeometry(width, LENGTH, 8, 1).rotateX(-Math.PI / 2)
      const strip = new Mesh(geometry, material)
      bend(x + dx, height, 0, strip.position)
      strip.rotation.z = angle + dx / RADIUS
      strip.receiveShadow = true
      group.add(strip)
    }

    const bridges = CROSS_ROADS.map(z => z + 2.5)
    for (const z of bridges) {
      const bridge = new Group()
      box(bridge, [CANAL_WIDTH + 3, 0.3, 7], [0, 0, 0], stone)
      for (const side of [-3.4, 3.4]) {
        box(bridge, [CANAL_WIDTH + 3, 0.12, 0.2], [0, 1.1, side], stone)
        for (let px = -half - 1; px <= half + 1; px += 1.5) box(bridge, [0.18, 0.85, 0.18], [px, 0.3, side], stone)
      }
      bend(x, 0, z, bridge.position)
      bridge.rotation.z = angle
      group.add(bridge)
    }

    let start = -LENGTH / 2
    for (const z of [...bridges, LENGTH / 2 + 3.2]) {
      walls.push([x - half, x + half, start, z - 3.2, 0, 1.5])
      start = z + 3.2
    }
  }

  return { group, walls }
}
