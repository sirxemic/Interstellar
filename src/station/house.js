import { BufferGeometry, Float32BufferAttribute, Group, Mesh } from 'three'

import { box, cylinder, paint } from './parts.js'
import { photoMaterial } from './photo.js'
import { furnish } from './interior.js'

export const FLOOR = 0.4
export const UPSTAIRS = FLOOR + 3
const EAVES = FLOOR + 5.4
const RIDGE = EAVES + 2.6
// The stairs climb along the back wall, towards +x
export const STAIRS = { x0: -1.9, x1: 1.9, z0: 3.1, z1: 4.25 }

export function houseMaterials () {
  return {
    // The boards of the photograph stand upright, clapboards lie flat
    siding: photoMaterial('white_planks_clean', { rotation: Math.PI / 2, color: [1.3, 1.36, 1.36] }),
    panelling: photoMaterial('white_planks_clean', { color: [0.85, 1, 0.9] }),
    shingles: photoMaterial('roof_slates_03', { side: 2, repeat: 0.5, offset: -0.3, color: [0.7, 0.5, 0.42] }),
    planks: photoMaterial('old_wood_floor', { color: [1.2, 1.15, 1.1] }),
    brick: photoMaterial('red_brick'),
    trim: paint(0xeee9dc, { roughness: 0.6 }),
    dark: paint(0x3b2a1c),
    shutter: paint(0x2f4a3c, { roughness: 0.6 }),
    zinc: paint(0x8f969a, { metalness: 0.8, roughness: 0.45 }),
    glass: paint(0x6f8894, { roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.28 })
  }
}

// A white two-storey farmhouse with a porch. Its front faces -z
export function createHouse () {
  const house = new Group()
  const m = houseMaterials()
  // Colliders are [x0, x1, z0, z1, bottom, top]; floors are surfaces to stand on
  const walls = []
  const floors = [
    [-6.3, 6.3, -7.3, 4.8, FLOOR],
    [STAIRS.x0, STAIRS.x1, STAIRS.z0, STAIRS.z1, x => FLOOR + (x - STAIRS.x0) / (STAIRS.x1 - STAIRS.x0) * 3],
    // Upstairs, leaving out the stairwell
    [-5.75, 5.75, -4.25, STAIRS.z0, UPSTAIRS],
    [-5.75, STAIRS.x0, STAIRS.z0, 4.25, UPSTAIRS],
    [STAIRS.x1 - 0.05, 5.75, STAIRS.z0, 4.25, UPSTAIRS]
  ]

  // A wall with openings cut out of it, along x or along z
  const wall = (axis, at, from, to, holes, material, bottom, height, thickness = 0.25) => {
    const piece = (a, b, y0, y1) => {
      if (b - a < 0.01 || y1 - y0 < 0.01) return
      const size = axis === 'x' ? [b - a, y1 - y0, thickness] : [thickness, y1 - y0, b - a]
      const spot = axis === 'x' ? [(a + b) / 2, y0, at] : [at, y0, (a + b) / 2]
      box(house, size, spot, material, true)
      const half = thickness / 2
      walls.push(axis === 'x' ? [a, b, at - half, at + half, y0, y1] : [at - half, at + half, a, b, y0, y1])
    }
    let start = from
    for (const [a, b, y0, y1] of [...holes].sort((p, q) => p[0] - q[0])) {
      piece(start, a, bottom, bottom + height)
      piece(a, b, bottom, y0)
      piece(a, b, y1, bottom + height)
      start = b
    }
    piece(start, to, bottom, bottom + height)
  }

  // Frame, sill, muntins, lintel and shutters around a real hole in the wall
  const windowFrame = (axis, at, center, y, outward) => {
    const group = new Group()
    for (const x of [-0.62, 0.62]) box(group, [0.1, 1.45, 0.34], [x, 0, 0], m.trim)
    box(group, [1.34, 0.1, 0.34], [0, 1.4, 0], m.trim)
    box(group, [1.5, 0.08, 0.46], [0, -0.06, 0], m.trim)
    box(group, [1.55, 0.14, 0.32], [0, 1.5, 0.04 * outward], m.trim)
    box(group, [1.16, 1.36, 0.02], [0, 0.03, 0], m.glass).castShadow = false
    box(group, [0.05, 1.36, 0.06], [0, 0.03, 0], m.trim)
    box(group, [1.16, 0.05, 0.06], [0, 0.72, 0], m.trim)
    for (const side of [-1, 1]) {
      box(group, [0.36, 1.45, 0.05], [side * 0.9, 0, 0.16 * outward], m.shutter)
      for (let slat = 0.12; slat < 1.35; slat += 0.11) {
        box(group, [0.3, 0.035, 0.03], [side * 0.9, slat, 0.195 * outward], m.shutter)
      }
    }
    if (axis === 'x') group.position.set(center, y, at)
    else {
      group.position.set(at, y, center)
      group.rotation.y = Math.PI / 2
    }
    house.add(group)
  }

  box(house, [12.6, FLOOR, 9.6], [0, 0, 0], paint(0x6b655c))
  box(house, [12, 0.04, 9], [0, FLOOR - 0.02, 0], m.planks)

  // Exterior walls with their windows, ground floor and upstairs
  const sides = [
    ['x', -4.375, -6, 6, -1, [-4, -2.2, 2.6, 4.4], [-4, -1.6, 1.6, 4]],
    ['x', 4.375, -6, 6, 1, [-4, 4], [-4, 0, 4]],
    ['z', -5.875, -4.25, 4.25, 1, [1.8], [-2, 1.8]],
    ['z', 5.875, -4.25, 4.25, -1, [-2, 2], [-2, 1.6]]
  ]
  for (const [axis, at, from, to, side, lower, upper] of sides) {
    const outward = axis === 'x' ? side : -side
    const holes = [[lower, FLOOR + 0.9], [upper, UPSTAIRS + 0.7]].flatMap(([centers, y]) =>
      centers.map(c => [c - 0.6, c + 0.6, y, y + 1.4]))
    if (axis === 'x' && side < 0) holes.push([-0.8, 0.8, FLOOR, FLOOR + 2.3])

    // The two storeys are separate pieces so their openings do not interfere
    wall(axis, at, from, to, holes.filter(h => h[2] < UPSTAIRS), m.siding, FLOOR, 3)
    wall(axis, at, from, to, holes.filter(h => h[2] >= UPSTAIRS), m.siding, UPSTAIRS, EAVES - UPSTAIRS)
    for (const c of lower) windowFrame(axis, at, c, FLOOR + 0.9, outward)
    for (const c of upper) windowFrame(axis, at, c, UPSTAIRS + 0.7, outward)
    // Belt course between the storeys
    const length = to - from + 0.5
    box(house, axis === 'x' ? [length, 0.16, 0.3] : [0.3, 0.16, length],
      axis === 'x' ? [0, UPSTAIRS - 0.1, at] : [at, UPSTAIRS - 0.1, 0], m.trim)
  }
  for (const x of [-6, 6]) {
    for (const z of [-4.5, 4.5]) box(house, [0.22, EAVES - FLOOR, 0.22], [x, FLOOR, z], m.trim)
  }

  // Door frame and the door, standing open
  for (const x of [-0.86, 0.86]) box(house, [0.12, 2.4, 0.34], [x, FLOOR, -4.375], m.trim)
  box(house, [1.9, 0.16, 0.36], [0, FLOOR + 2.3, -4.375], m.trim)
  const door = new Group()
  box(door, [1.45, 2.25, 0.07], [0.72, 0, 0], m.shutter)
  for (const y of [0.2, 1.25]) box(door, [1.05, 0.8, 0.1], [0.72, y, 0], m.shutter)
  cylinder(door, [0.045, 0.045, 0.14], [1.3, 1.05, 0], paint(0xc8a24a, { metalness: 0.9, roughness: 0.3 })).rotation.x = Math.PI / 2
  door.position.set(-0.78, FLOOR, -4.55)
  door.rotation.y = 2.3
  house.add(door)

  // Upper floor in pieces around the stairwell, and a ceiling under the roof
  for (const [x0, x1, z0, z1] of floors.slice(2)) {
    box(house, [x1 - x0, 0.18, z1 - z0], [(x0 + x1) / 2, UPSTAIRS - 0.18, (z0 + z1) / 2], m.planks)
  }
  box(house, [11.5, 0.12, 8.5], [0, EAVES, 0], m.panelling)

  stairs(house, walls, m)
  roof(house, m)
  porch(house, walls, m)
  furnish(house, walls, m)

  return { group: house, walls, floors }
}

function stairs (house, walls, m) {
  const steps = 16
  const run = (STAIRS.x1 - STAIRS.x0) / steps
  const depth = STAIRS.z1 - STAIRS.z0
  const middle = (STAIRS.z0 + STAIRS.z1) / 2
  for (let i = 0; i < steps; i++) {
    const x = STAIRS.x0 + run * (i + 0.5)
    const top = FLOOR + 3 * (i + 1) / steps
    box(house, [run + 0.05, 0.07, depth], [x, top - 0.07, middle], m.planks)
    box(house, [0.04, 3 / steps, depth], [x - run / 2, top - 3 / steps, middle], m.trim)
    if (i % 2 === 0) box(house, [0.05, 0.95, 0.05], [x, top, STAIRS.z0 + 0.05], m.trim)
  }
  const rail = box(house, [Math.hypot(3.8, 3), 0.08, 0.1], [0, FLOOR + 2.55, STAIRS.z0 + 0.05], m.dark)
  rail.rotation.z = Math.atan2(3, 3.8)
  // Banisters upstairs, round the open side of the stairwell
  for (let x = STAIRS.x0; x < 1.4; x += 0.3) box(house, [0.05, 0.95, 0.05], [x, UPSTAIRS, STAIRS.z0 - 0.02], m.trim)
  box(house, [3.35, 0.08, 0.09], [-0.25, UPSTAIRS + 0.95, STAIRS.z0 - 0.02], m.dark)
  box(house, [0.09, 1, 1.15], [STAIRS.x0 - 0.04, UPSTAIRS, middle], m.trim)

  walls.push(
    [-1.1, STAIRS.x1 - 0.5, STAIRS.z0 - 0.05, STAIRS.z0 + 0.03],
    [STAIRS.x0, -1.1, STAIRS.z0 - 0.05, STAIRS.z0 + 0.03, UPSTAIRS - 0.3],
    [STAIRS.x0 - 0.1, STAIRS.x0, STAIRS.z0, STAIRS.z1, UPSTAIRS - 0.3]
  )
}

function roof (house, m) {
  const triangles = (points, material) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(points.flatMap(([x, y, z]) => [(x + z) / 2, y / 2]), 2))
    geometry.computeVertexNormals()
    const mesh = new Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    house.add(mesh)
  }
  for (const side of [-1, 1]) {
    const edge = side * 5.2
    triangles([
      [-6.5, EAVES - 0.2, edge], [6.5, EAVES - 0.2, edge], [6.5, RIDGE, 0],
      [-6.5, EAVES - 0.2, edge], [6.5, RIDGE, 0], [-6.5, RIDGE, 0]
    ], m.shingles)
    triangles([[side * 6, EAVES, -4.5], [side * 6, EAVES, 4.5], [side * 6, RIDGE - 0.25, 0]], m.siding)

    // Gutter, fascia board and a downpipe at each corner
    cylinder(house, [0.08, 0.08, 13], [0, EAVES - 6.75, edge], m.zinc).rotation.z = Math.PI / 2
    box(house, [13, 0.18, 0.04], [0, EAVES - 0.32, side * 5.14], m.trim)
    for (const x of [-6.2, 6.2]) {
      cylinder(house, [0.05, 0.05, EAVES - 0.4], [x, 0.1, side * 4.62], m.zinc, 8)
    }
  }
  box(house, [13.05, 0.1, 0.22], [0, RIDGE - 0.04, 0], m.zinc)
  box(house, [0.9, 3.6, 0.9], [-3.5, EAVES + 0.6, 1.2], m.brick)
  box(house, [1.05, 0.14, 1.05], [-3.5, EAVES + 4.2, 1.2], m.trim)
}

function porch (house, walls, m) {
  box(house, [12.6, FLOOR - 0.04, 2.8], [0, 0, -5.9], m.planks)
  for (let z = -7.2; z < -4.6; z += 0.2) box(house, [12.6, 0.04, 0.185], [0, FLOOR - 0.04, z], m.planks)
  box(house, [2.4, 0.2, 0.6], [0, 0, -7.6], m.planks)
  for (const x of [-6.1, -3.6, -1.3, 1.3, 3.6, 6.1]) {
    box(house, [0.18, 2.55, 0.18], [x, FLOOR, -7.1], m.trim)
    box(house, [0.28, 0.12, 0.28], [x, FLOOR, -7.1], m.trim)
    box(house, [0.28, 0.1, 0.28], [x, FLOOR + 2.42, -7.1], m.trim)
    walls.push([x - 0.09, x + 0.09, -7.19, -7.01, 0, 3])
  }
  box(house, [12.4, 0.2, 0.16], [0, FLOOR + 2.52, -7.1], m.trim)
  for (const [x0, x1] of [[-6.1, -1.3], [1.3, 6.1]]) {
    box(house, [x1 - x0, 0.09, 0.12], [(x0 + x1) / 2, FLOOR + 0.9, -7.1], m.trim)
    for (let x = x0 + 0.2; x < x1; x += 0.2) cylinder(house, [0.022, 0.03, 0.8], [x, FLOOR + 0.1, -7.1], m.trim, 8)
    walls.push([x0, x1, -7.15, -7.05, 0, 1.5])
  }
  const porchRoof = box(house, [13, 0.12, 3.2], [0, FLOOR + 2.72, -5.9], m.shingles)
  porchRoof.rotation.x = -0.14
  // Bench, and a lantern by the door
  for (const y of [0.45, 0.75, 0.98]) {
    box(house, [1.8, y === 0.45 ? 0.08 : 0.14, y === 0.45 ? 0.55 : 0.05], [-4.2, FLOOR + y, y === 0.45 ? -5.1 : -4.82], m.dark)
  }
  for (const x of [-5, -3.4]) box(house, [0.09, 0.45, 0.5], [x, FLOOR, -5.1], m.dark)
  box(house, [0.16, 0.24, 0.16], [1.15, FLOOR + 1.8, -4.6], paint(0xffd89a, { emissive: 0xffb050, emissiveIntensity: 1.4 }))
}
