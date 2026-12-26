// An old farm pickup. Its front faces -z
import {
  ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, Shape, TorusGeometry, LatheGeometry, Vector2
} from 'three'

import { box, cylinder, paint } from './parts.js'

const AXLES = [-1.65, 1.55]
const WHEEL = 0.44

// Extrudes a side view, given as [z, y] points, across the width of the truck
function slab (parent, shape, width, material, x = 0, bevel = 0.06) {
  const geometry = new ExtrudeGeometry(shape, {
    depth: width - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel,
    bevelSegments: 3, curveSegments: 20
  })
  geometry.translate(0, 0, -(width - bevel * 2) / 2)
  geometry.rotateY(-Math.PI / 2)
  const mesh = new Mesh(geometry, material)
  mesh.position.x = x
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

const outline = points => {
  const shape = new Shape()
  shape.moveTo(...points[0])
  for (const point of points.slice(1)) {
    if (point.length === 4) shape.quadraticCurveTo(...point)
    else shape.lineTo(...point)
  }
  return shape
}

// The lower edge with a round arch over a wheel, drawn from the rear forwards
const arch = z => {
  const points = [[z + 0.58, 0.48]]
  for (let i = 0; i <= 10; i++) {
    const angle = i / 10 * Math.PI
    points.push([z + Math.cos(angle) * 0.55, 0.45 + Math.sin(angle) * 0.55])
  }
  points.push([z - 0.58, 0.48])
  return points
}

function wheel (parent, x, z) {
  const rubber = paint(0x17171a, { roughness: 0.95 })
  const rim = paint(0xaeb2b4, { metalness: 0.9, roughness: 0.35 })
  const group = new Group()

  const profile = [[0.25, -0.15], [0.38, -0.16], [0.43, -0.12], [0.44, 0], [0.43, 0.12], [0.38, 0.16], [0.25, 0.15]]
  const tyre = new Mesh(new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 36), rubber)
  tyre.castShadow = true
  group.add(tyre)
  for (let i = 0; i < 36; i++) {
    const angle = i / 36 * Math.PI * 2
    const tread = box(group, [0.035, 0.2, 0.025], [Math.cos(angle) * 0.443, -0.1, Math.sin(angle) * 0.443], rubber)
    tread.rotation.y = -angle
  }
  cylinder(group, [0.27, 0.27, 0.2], [0, -0.1, 0], rim, 28)
  cylinder(group, [0.09, 0.12, 0.34], [0, -0.17, 0], rim, 16)
  for (let i = 0; i < 6; i++) {
    const angle = i / 6 * Math.PI * 2
    cylinder(group, [0.045, 0.045, 0.22], [Math.cos(angle) * 0.18, -0.11, Math.sin(angle) * 0.18], rubber, 10)
  }
  group.rotation.z = Math.PI / 2
  group.position.set(x, WHEEL, z)
  parent.add(group)
}

export function createTruck () {
  const truck = new Group()
  // Faded farm paint with a clear coat
  const body = new MeshPhysicalMaterial({ color: 0x4f6e7e, roughness: 0.5, metalness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.35 })
  const chrome = paint(0xd2d5d6, { metalness: 1, roughness: 0.22 })
  const black = paint(0x141416, { roughness: 0.7 })
  const glass = paint(0x9fc0cc, { roughness: 0.03, metalness: 0.5, transparent: true, opacity: 0.35 })
  const seat = paint(0x6b4a30, { roughness: 0.9 })

  // Nose and engine bay, with the front wheel arch
  slab(truck, outline([
    [-2.55, 0.55], [-2.6, 0.85, -2.55, 1.08], [-2.5, 1.2, -2.3, 1.22], [-1, 1.34], [-0.95, 1.36],
    [-0.95, 0.48], ...arch(AXLES[0]), [-2.45, 0.48]
  ]), 2.02, body)
  // Doors
  slab(truck, outline([[-0.97, 0.48], [-0.97, 1.36], [0.62, 1.36], [0.62, 0.48]]), 2.02, body)
  for (const x of [-1.012, 1.012]) {
    for (const z of [-0.93, 0.56]) box(truck, [0.012, 0.82, 0.015], [x, 0.52, z], black)
    box(truck, [0.04, 0.045, 0.18], [x, 1.18, 0.34], chrome)
  }
  // Open load bed: floor, two sides with arches, front and tailgate
  box(truck, [1.9, 0.08, 1.9], [0, 0.72, 1.62], black)
  for (const x of [-0.95, 0.95]) {
    slab(truck, outline([[0.66, 0.48], [0.66, 1.26], [2.55, 1.26], [2.55, 0.55], ...arch(AXLES[1])]), 0.13, body, x, 0.04)
    box(truck, [0.16, 0.05, 1.9], [x, 1.26, 1.6], black)
  }
  for (const z of [0.7, 2.52]) box(truck, [1.8, 0.52, 0.08], [0, 0.73, z], body)
  for (let x = -0.7; x <= 0.7; x += 0.2) box(truck, [0.07, 0.03, 1.8], [x, 0.8, 1.62], body)

  // Cab: pillars and a rounded roof around the windows
  slab(truck, outline([[-0.62, 2], [-0.55, 2.12, -0.3, 2.14], [0.42, 2.12], [0.6, 2.08, 0.6, 1.95], [0.6, 1.94], [-0.66, 1.94]]), 1.82, body, 0, 0.09)
  for (const x of [-0.86, 0.86]) {
    const front = box(truck, [0.08, 0.72, 0.08], [x, 1.33, -0.8], body)
    front.rotation.x = 0.5
    box(truck, [0.07, 0.62, 0.07], [x, 1.34, -0.08], body)
    box(truck, [0.08, 0.62, 0.14], [x, 1.34, 0.54], body)
    box(truck, [0.015, 0.56, 1.3], [x, 1.37, -0.12], glass).castShadow = false
  }
  const windscreen = box(truck, [1.68, 0.72, 0.015], [0, 1.33, -0.81], glass)
  windscreen.rotation.x = 0.5
  windscreen.castShadow = false
  box(truck, [1.68, 0.55, 0.015], [0, 1.38, 0.56], glass).castShadow = false

  // Inside: bench seat, dashboard and steering wheel
  box(truck, [1.7, 0.2, 0.55], [0, 0.98, 0.2], seat)
  box(truck, [1.7, 0.62, 0.16], [0, 1.1, 0.46], seat)
  box(truck, [1.8, 0.14, 0.3], [0, 1.28, -0.8], black)
  const steering = new Mesh(new TorusGeometry(0.19, 0.022, 10, 32), black)
  steering.position.set(-0.45, 1.45, -0.5)
  steering.rotation.x = -0.45
  truck.add(steering)

  // Grille, lamps, bumpers, mirrors, plate, exhaust
  box(truck, [1.15, 0.42, 0.04], [0, 0.66, -2.57], black)
  for (let y = 0.7; y < 1.05; y += 0.07) box(truck, [1.1, 0.025, 0.04], [0, y, -2.6], chrome)
  for (const x of [-0.78, 0.78]) {
    cylinder(truck, [0.15, 0.15, 0.07], [x, 0.84, -2.57], chrome, 24).rotation.x = Math.PI / 2
    cylinder(truck, [0.11, 0.11, 0.08], [x, 0.84, -2.585], paint(0xfff3cf, { emissive: 0xfff0c0, emissiveIntensity: 0.35, roughness: 0.1 }), 24).rotation.x = Math.PI / 2
    box(truck, [0.14, 0.3, 0.04], [x * 1.12, 0.84, 2.56], paint(0x8f1a12, { emissive: 0x500800, roughness: 0.2 }))
    box(truck, [0.3, 0.03, 0.03], [x * 1.42, 1.4, -0.82], black)
    box(truck, [0.06, 0.26, 0.17], [x * 1.62, 1.33, -0.82], chrome)
  }
  for (const z of [-2.66, 2.64]) box(truck, [2.08, 0.17, 0.16], [0, 0.45, z], chrome)
  box(truck, [0.5, 0.17, 0.02], [0, 0.62, 2.62], paint(0xe8e0c8))
  cylinder(truck, [0.045, 0.045, 0.7], [0.55, 0.01, 2.4], black, 10).rotation.x = Math.PI / 2
  box(truck, [1.5, 0.12, 4.6], [0, 0.38, 0], black)

  for (const x of [-0.93, 0.93]) {
    for (const z of AXLES) wheel(truck, x, z)
  }

  return { group: truck, walls: [[-1.15, 1.15, -2.75, 2.75, 0, 2.2]] }
}
