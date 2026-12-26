// Villages along the roads: neighbouring houses of a few kinds
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import { colored, occupied, scatter } from './nature.js'
import { CIRCUMFERENCE, CROSS_ROADS, LENGTH, random } from './layout.js'

const part = (w, h, d, x, y, z, color) => colored(new BoxGeometry(w, h, d).translate(x, y + h / 2, z), color)

// A pitched roof with its gables, ridge along x
function roofShape (width, depth, eaves, rise, color, wallColor) {
  const triangles = (points, tint) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3))
    return colored(geometry, tint)
  }
  const w = width / 2 + 0.4
  const d = depth / 2 + 0.5
  const top = eaves + rise
  const slopes = [
    [-w, eaves, -d], [w, top, 0], [w, eaves, -d], [-w, eaves, -d], [-w, top, 0], [w, top, 0],
    [-w, eaves, d], [w, eaves, d], [w, top, 0], [-w, eaves, d], [w, top, 0], [-w, top, 0]
  ]
  const x = width / 2
  const gables = [
    [-x, eaves, -depth / 2], [-x, eaves, depth / 2], [-x, top - 0.2, 0],
    [x, eaves, depth / 2], [x, eaves, -depth / 2], [x, top - 0.2, 0]
  ]
  return [triangles(slopes, color), triangles(gables, wallColor)]
}

// Front faces -z
export function cottageGeometry (wall, roof, storeys) {
  const height = storeys * 2.8 + 0.4
  const parts = [
    part(9.4, 0.35, 7.4, 0, 0, 0, 0x6b655c),
    part(9, height, 7, 0, 0, 0, wall),
    ...roofShape(9, 7, height, 2.2, roof, wall),
    part(0.8, 2, 0.8, -2.8, height + 0.9, 1.2, 0x8a4a34),
    part(1.1, 2.2, 0.08, 0, 0.35, -3.53, 0x35503f),
    part(1.4, 0.14, 0.2, 0, 2.55, -3.56, 0xeee9dc),
    part(4, 0.12, 1.8, 0, 2.75, -4.3, roof),
    part(4, 0.3, 1.8, 0, 0, -4.3, 0x8a6c4a)
  ]
  for (const x of [-1.85, 1.85]) parts.push(part(0.14, 2.45, 0.14, x, 0.3, -5.05, 0xeee9dc))
  for (let storey = 0; storey < storeys; storey++) {
    for (const x of [-3.2, -1.9, 1.9, 3.2]) {
      for (const side of [-1, 1]) {
        const y = 1.1 + storey * 2.8
        parts.push(
          part(1.05, 1.35, 0.1, x, y - 0.07, side * 3.52, 0xeee9dc),
          part(0.85, 1.15, 0.1, x, y + 0.03, side * 3.55, 0x2b3d4a),
          part(0.05, 1.15, 0.1, x, y + 0.03, side * 3.58, 0xeee9dc)
        )
      }
    }
  }
  return mergeGeometries(parts)
}

const KINDS = [
  [0xd8d2c2, 0x6e342a, 2],
  [0xc9b79a, 0x4a4744, 1],
  [0xb8c2c4, 0x7a4630, 2],
  [0xe4ddc8, 0x50604a, 1]
]

// Houses on both sides of the cross roads, except near the farm
export function createVillages () {
  const next = random(57)
  const places = KINDS.map(() => [])
  const all = []
  for (const road of CROSS_ROADS) {
    for (let x = -CIRCUMFERENCE / 2 + 10; x < CIRCUMFERENCE / 2 - 10; x += 19) {
      for (const [offset, turn] of [[-11, Math.PI], [16, 0]]) {
        const z = road + offset + (next() - 0.5) * 2
        const skip = next() > 0.62 || Math.abs(z) > LENGTH / 2 - 12 || Math.hypot(x, z) < 110 || occupied(x, z, 6)
        const kind = Math.floor(next() * KINDS.length)
        if (skip) continue
        const place = [x, z, turn, 0.9 + next() * 0.2]
        places[kind].push(place)
        all.push(place)
      }
    }
  }

  const group = new Group()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: 2 })
  KINDS.forEach((kind, i) => group.add(scatter(cottageGeometry(...kind), material, places[i], true, 160)))

  return { mesh: group, places: all }
}
