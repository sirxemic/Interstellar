import {
  BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute,
  Group, IcosahedronGeometry, InstancedMesh, MeshStandardMaterial, Object3D, PlaneGeometry, Vector3
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import { photoTexture } from './photo.js'
import { leafTexture } from './textures.js'
import {
  BARN, BASEBALL, CANALS, CANAL_WIDTH, CIRCUMFERENCE, CORN_FIELDS, HANGAR, HOSPITAL, HOUSE, LENGTH, RADIUS, ROADS,
  bend, inside, random, wrap
} from './layout.js'

export const wind = { value: 0 }

export function colored (geometry, color, keepUv) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  if (!keepUv) flat.deleteAttribute('uv')
  const tint = new Color(color)
  const count = flat.getAttribute('position').count
  flat.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => tint.toArray()).flat(), 3))
  flat.computeVertexNormals()
  return flat
}

// Leaves and blades bend in the wind, more the higher they are
function plantMaterial (sway) {
  const material = new MeshStandardMaterial({ vertexColors: true, side: 2, roughness: 0.9 })
  material.customProgramCacheKey = () => `plant-${sway}`
  material.onBeforeCompile = shader => {
    shader.uniforms.wind = wind
    shader.vertexShader = 'uniform float wind;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float phase = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23 + wind * 1.6;
      transformed.x += (sin(phase) + 0.4 * sin(phase * 2.7)) * position.y * position.y * ${sway.toFixed(4)};
    `)
  }
  return material
}

// A curved, tapering blade made of a few segments
function blade ({ length, width, lift, droop, angle, base }, color) {
  const points = []
  const at = t => {
    const out = t * length
    return [Math.cos(angle) * out, base + lift * t - droop * t * t, Math.sin(angle) * out, width * (1 - t * t) / 2 + 0.002]
  }
  for (let i = 0; i < 3; i++) {
    const [x0, y0, z0, w0] = at(i / 3)
    const [x1, y1, z1, w1] = at((i + 1) / 3)
    const sx = -Math.sin(angle)
    const sz = Math.cos(angle)
    const a = [x0 - sx * w0, y0, z0 - sz * w0]
    const b = [x0 + sx * w0, y0, z0 + sz * w0]
    const c = [x1 + sx * w1, y1, z1 + sz * w1]
    const d = [x1 - sx * w1, y1, z1 - sz * w1]
    points.push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  return colored(geometry, color)
}

function cornGeometry () {
  const next = random(41)
  const parts = [colored(new CylinderGeometry(0.018, 0.032, 2.1, 5).translate(0, 1.05, 0), 0x6f8a2c)]
  for (let i = 0; i < 9; i++) {
    parts.push(blade({
      base: 0.25 + i * 0.19, angle: i * 2.4 + next(), length: 0.55 + next() * 0.35,
      width: 0.11, lift: 0.55, droop: 0.6
    }, i < 2 ? 0x9a8a3a : (i % 2 ? 0x477a1e : 0x5d8f26)))
  }
  parts.push(colored(new CylinderGeometry(0.035, 0.05, 0.3, 6).rotateZ(-0.35).translate(0.08, 1.15, 0), 0xc8b04a))
  for (let i = 0; i < 6; i++) {
    parts.push(blade({ base: 2.05, angle: i * 1.05, length: 0.18, width: 0.02, lift: 0.35, droop: 0.15 }, 0xd6bc62))
  }
  return mergeGeometries(parts)
}

function grassGeometry () {
  const next = random(7)
  const colors = [0x5f7d24, 0x789331, 0x4c6b1d, 0xa49a48]
  return mergeGeometries(Array.from({ length: 9 }, (_, i) => blade({
    base: 0, angle: next() * 6.28, length: 0.06 + next() * 0.16, width: 0.018,
    lift: 0.16 + next() * 0.18, droop: 0.1
  }, colors[i % colors.length])))
}

function trunkGeometry () {
  const next = random(13)
  const parts = [colored(new CylinderGeometry(0.13, 0.3, 3.2, 8).translate(0, 1.6, 0), 0xffffff, true)]
  for (let i = 0; i < 7; i++) {
    parts.push(colored(
      new CylinderGeometry(0.025, 0.09, 1.9, 5).translate(0, 0.95, 0)
        .rotateZ(0.5 + next() * 0.6).rotateY(i * 0.9 + next()).translate(0, 2.2 + next() * 0.9, 0),
      0xffffff, true
    ))
  }
  return mergeGeometries(parts)
}

// Cards of painted leaves, lit as if they were the surface of one round crown
function crownGeometry (cards, size) {
  const next = random(29)
  const center = new Vector3(0, 4.1, 0)
  const parts = []
  for (let i = 0; i < cards; i++) {
    const direction = new Vector3(next() - 0.5, next() - 0.5, next() - 0.5).normalize()
    const out = 0.35 + 0.65 * Math.sqrt(next())
    const card = new PlaneGeometry(size, size).toNonIndexed()
      .rotateX((next() - 0.5) * 2.4).rotateZ((next() - 0.5) * 2.4).rotateY(next() * 6.28)
      .translate(
        center.x + direction.x * out * 2.1,
        center.y + direction.y * out * 1.6,
        center.z + direction.z * out * 2.1)

    const positions = card.getAttribute('position')
    const normals = card.getAttribute('normal')
    const shade = []
    for (let k = 0; k < positions.count; k++) {
      const normal = new Vector3().fromBufferAttribute(positions, k).sub(center).normalize()
      normals.setXYZ(k, normal.x, normal.y, normal.z)
      // Darker inside and underneath
      const light = Math.min(1.15, 0.45 + 0.5 * out + 0.3 * direction.y)
      shade.push(light, light, light * 0.9)
    }
    card.setAttribute('color', new Float32BufferAttribute(shade, 3))
    parts.push(card)
  }
  return mergeGeometries(parts)
}

function barkMaterial () {
  const material = plantMaterial(0.0016)
  material.map = photoTexture('bark_brown_02', 'diff', { repeat: 2 })
  material.normalMap = photoTexture('bark_brown_02', 'nor', { repeat: 2 })
  material.color.setScalar(1.6)
  return material
}

function leafMaterial () {
  const material = plantMaterial(0.0016)
  material.map = leafTexture()
  material.alphaTest = 0.45
  material.alphaToCoverage = true
  material.roughness = 0.75
  const sway = material.onBeforeCompile
  material.onBeforeCompile = shader => {
    sway(shader)
    // Both sides of a card keep the normal of the crown
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;')
  }
  material.customProgramCacheKey = () => 'leaves'
  return material
}

const stand = new Object3D()

// Puts an instance upright on the inside of the cylinder
function setInstance (mesh, i, x, z, turn, scale, y = 0) {
  bend(x, y, z, stand.position)
  stand.rotation.set(0, turn, x / RADIUS, 'ZYX')
  stand.scale.setScalar(scale)
  stand.updateMatrix()
  mesh.setMatrixAt(i, stand.matrix)
}

// Instances are grouped into patches of land, so unseen patches are not drawn
export function scatter (geometry, material, places, shadows, patch = 90) {
  const patches = new Map()
  for (const place of places) {
    const key = `${Math.floor(wrap(place[0]) / patch)},${Math.floor(place[1] / patch)}`
    if (!patches.has(key)) patches.set(key, [])
    patches.get(key).push(place)
  }

  const group = new Group()
  for (const patch of patches.values()) {
    const mesh = new InstancedMesh(geometry, material, patch.length)
    patch.forEach(([x, z, turn, scale], i) => setInstance(mesh, i, x, z, turn, scale))
    mesh.castShadow = shadows
    mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    group.add(mesh)
  }
  return group
}

export const occupied = (x, z, margin) =>
  [...CORN_FIELDS, ...ROADS, BASEBALL, HOSPITAL, HANGAR,
    ...CANALS.map(at => [at - CANAL_WIDTH / 2 - 3, -LENGTH / 2, CANAL_WIDTH + 6, LENGTH]),
    [HOUSE.x - 7, HOUSE.z - 9, 14, 15],
    [BARN.x - 6, BARN.z - 8, 18, 16]
  ].some(rect => inside(x, z, rect, margin))

export function createCorn () {
  const next = random(2)
  const places = []
  for (const [x0, z0, width, depth] of CORN_FIELDS) {
    for (let x = x0 + 0.5; x < x0 + width; x += 1.15) {
      for (let z = z0 + 0.5; z < z0 + depth; z += 0.85) {
        places.push([x + next() * 0.2, z + next() * 0.3, next() * 6.28, 0.8 + next() * 0.4])
      }
    }
  }
  return scatter(cornGeometry(), plantMaterial(0.022), places, false)
}

// Fills an instanced mesh with the given places
function fill (mesh, places) {
  const count = Math.min(places.length, mesh.instanceMatrix.count)
  for (let i = 0; i < count; i++) setInstance(mesh, i, ...places[i])
  mesh.count = count
  mesh.instanceMatrix.needsUpdate = true
}

// The distant shape of a tree; it shrinks away where a detailed one takes over
function farTrees (places) {
  const geometry = mergeGeometries([
    colored(new CylinderGeometry(0.2, 0.3, 2.6, 4).translate(0, 1.3, 0), 0x4a3524),
    colored(new IcosahedronGeometry(2.1, 0).scale(1, 0.85, 1).translate(0, 4, 0), 0x4c7030)
  ])
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 origin = (modelMatrix * instanceMatrix[3]).xyz;
      if (distance(origin, cameraPosition) < ${MIDDLE}.0) transformed *= 0.0;
    `)
  }
  return scatter(geometry, material, places, false, 180)
}

const CLOSE = 40
const MIDDLE = 150

export function createTrees () {
  const next = random(31)
  const places = []
  // A shelter belt near the house, then groves all over the cylinder
  for (let z = -8; z < 14; z += 5.5) places.push([-16 - next() * 3, z, next() * 6.28, 0.9 + next() * 0.5])
  places.push([11, -9, 1, 1.25], [-10, 12, 2, 1.1])
  const clear = (x, z) => !occupied(x, z, 3) && Math.hypot(x, z) > 28
  while (places.length < 7000) {
    // Groves of a few trees together look more natural than an even sprinkle
    const gx = (next() - 0.5) * CIRCUMFERENCE
    const gz = (next() - 0.5) * (LENGTH - 30)
    const size = 1 + Math.floor(next() * 7)
    for (let i = 0; i < size; i++) {
      const x = wrap(gx + (next() - 0.5) * 22)
      const z = gz + (next() - 0.5) * 22
      if (clear(x, z)) places.push([x, z, next() * 6.28, 0.7 + next() * 0.9])
    }
  }

  const group = new Group()
  const leaves = leafMaterial()
  const trunkShape = trunkGeometry()
  const bark = barkMaterial()
  const instances = (geometry, material, capacity, shadows) => {
    const mesh = new InstancedMesh(geometry, material, capacity)
    mesh.frustumCulled = false
    mesh.castShadow = shadows
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  const trunks = instances(trunkShape, bark, 900, true)
  const near = instances(crownGeometry(170, 0.95), leaves, 160, true)
  const middle = instances(crownGeometry(36, 1.9), leaves, 800, false)
  group.add(farTrees(places))

  // Re-chooses who gets detail once the walker has moved a little
  const chosen = new Vector3(Infinity, 0, 0)
  const spot = new Vector3()
  const update = eye => {
    if (chosen.distanceToSquared(eye) < 25) return
    chosen.copy(eye)
    const close = []
    const further = []
    for (const place of places) {
      const distance = bend(place[0], 0, place[1], spot).distanceTo(eye)
      if (distance < CLOSE) close.push(place)
      else if (distance < MIDDLE) further.push(place)
    }
    fill(near, close)
    fill(middle, further)
    fill(trunks, close.concat(further))
  }

  return { mesh: group, places, update }
}

// Dense grass only around the walker; it is replanted as they move
export class Grass {

  constructor () {
    this.cell = 4
    this.reach = 34
    this.mesh = new InstancedMesh(grassGeometry(), plantMaterial(0.5), 34000)
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.key = ''
  }

  update (x, z) {
    const cx = Math.floor(x / this.cell)
    const cz = Math.floor(z / this.cell)
    if (this.key === `${cx},${cz}`) return
    this.key = `${cx},${cz}`

    const span = Math.ceil(this.reach / this.cell)
    let count = 0
    for (let i = cx - span; i <= cx + span; i++) {
      for (let j = cz - span; j <= cz + span; j++) {
        const distance = Math.hypot(i - cx, j - cz) * this.cell
        if (distance > this.reach) continue

        const next = random(i * 73856093 ^ j * 19349663)
        const tufts = distance < 14 ? 120 : 26
        for (let k = 0; k < tufts && count < this.mesh.instanceMatrix.count; k++) {
          const px = (i + next()) * this.cell
          const pz = (j + next()) * this.cell
          if (Math.abs(pz) < LENGTH / 2 && !occupied(wrap(px), pz, 0)) {
            setInstance(this.mesh, count++, px, pz, next() * 6.28, 0.7 + next() * 0.7)
          }
        }
      }
    }
    this.mesh.count = count
    this.mesh.instanceMatrix.needsUpdate = true
  }

}
