import {
  AmbientLight, BufferGeometry, CircleGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group,
  InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, PointLight, Points,
  PointsMaterial, RingGeometry, SRGBColorSpace, SphereGeometry, TextureLoader, TorusGeometry
} from 'three'

import { CIRCUMFERENCE, LENGTH, RADIUS, random } from './layout.js'
import { photoTexture } from './photo.js'
import { groundTexture } from './textures.js'

// The rolled-up land itself
export function createGround () {
  const geometry = new PlaneGeometry(CIRCUMFERENCE, LENGTH, 480, 100)
  const positions = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')

  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const z = positions.getY(i)
    const angle = x / RADIUS
    positions.setXYZ(i, Math.sin(angle) * RADIUS, -Math.cos(angle) * RADIUS, z)
    uv.setXY(i, x / CIRCUMFERENCE + 0.5, 0.5 - z / LENGTH)
  }
  geometry.computeVertexNormals()
  // Make sure the normals face the axis
  const normals = geometry.getAttribute('normal')
  for (let i = 0; i < positions.count; i++) {
    normals.setXYZ(i, -positions.getX(i) / RADIUS, -positions.getY(i) / RADIUS, 0)
  }

  // The painted map gives the fields their colors; photographs of grass and
  // forest floor, repeated every few metres, supply the detail underfoot
  const tile = { repeat: 1 }
  const material = new MeshStandardMaterial({
    map: groundTexture(), normalMap: photoTexture('leafy_grass', 'nor', tile), roughness: 1, side: DoubleSide
  })
  material.normalMap.repeat.set(CIRCUMFERENCE / 3, LENGTH / 3)
  const grass = photoTexture('leafy_grass', 'diff')
  const soil = photoTexture('forest_ground_04', 'diff')
  material.onBeforeCompile = shader => {
    shader.uniforms.grassPhoto = { value: grass }
    shader.uniforms.soilPhoto = { value: soil }
    shader.fragmentShader = 'uniform sampler2D grassPhoto;\nuniform sampler2D soilPhoto;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 green = texture2D(grassPhoto, vNormalMapUv).rgb;
      vec3 brown = texture2D(soilPhoto, vNormalMapUv).rgb;
      vec3 detail = mix(brown, green, smoothstep(-0.01, 0.03, diffuseColor.g - diffuseColor.r));
      diffuseColor.rgb *= 0.3 + 5.0 * dot(detail, vec3(0.3, 0.6, 0.1));`)
  }
  const ground = new Mesh(geometry, material)
  ground.receiveShadow = true
  return ground
}

const metal = (color, roughness = 0.55) =>
  new MeshStandardMaterial({ color, roughness, metalness: 0.55, side: DoubleSide })

// Sunlight: a glowing line along the axis, built of lamp sections held by
// ringed collars, so that "up" is bright everywhere
export function createSun () {
  const group = new Group()
  const glow = new MeshBasicMaterial({ color: 0xfff0cc, fog: false })
  glow.color.multiplyScalar(1.8)
  const dim = new MeshBasicMaterial({ color: 0xffdc9c, fog: false })
  const steel = metal(0x6f6b63)

  const section = 100
  for (let z = -LENGTH / 2 + section / 2; z < LENGTH / 2; z += section) {
    const lamp = new Mesh(new CylinderGeometry(1.4, 1.4, section - 9, 20, 1, true), glow)
    lamp.rotation.x = Math.PI / 2
    lamp.position.z = z
    const core = new Mesh(new CylinderGeometry(0.8, 0.8, 9, 12, 1, true), dim)
    core.rotation.x = Math.PI / 2
    core.position.z = z + section / 2
    group.add(lamp, core)
    for (const offset of [-4.5, 4.5]) {
      const collar = new Mesh(new TorusGeometry(2.6, 0.35, 8, 32), steel)
      collar.position.z = z + section / 2 + offset
      group.add(collar)
    }
  }

  for (let i = -1; i <= 1; i++) {
    const light = new PointLight(0xffe2b0, 0.35, 0, 0)
    light.position.set(0, 0, i * LENGTH / 3)
    group.add(light)
  }
  group.add(new AmbientLight(0xbfd0e0, 0.55))
  return group
}

// The ends rise in terraces towards the hub, lined with lit windows. The far
// end has a great window onto the sun, the near one looks out at Saturn
export function createEnds () {
  const group = new Group()
  const hull = metal(0x9a927f, 0.75)
  const gallery = metal(0x6d675c)
  const green = new MeshStandardMaterial({ color: 0x55702c, roughness: 1, side: DoubleSide })
  const lit = new MeshBasicMaterial({ color: 0xffd9a0 })
  const next = random(91)
  const add = (mesh, z) => {
    mesh.position.z = z
    group.add(mesh)
    return mesh
  }

  for (const [end, hole] of [[1, 62], [-1, 150]]) {
    // Each terrace steps a little further out into space
    const steps = 6
    const width = (RADIUS - hole) / steps
    for (let i = 0; i < steps; i++) {
      const outer = RADIUS - i * width
      const z = end * (LENGTH / 2 + i * 11)
      add(new Mesh(new RingGeometry(outer - width, outer, 128, 1), hull), z)
      const riser = new Mesh(new CylinderGeometry(outer - width, outer - width, 11, 128, 1, true), gallery)
      riser.rotation.x = Math.PI / 2
      add(riser, z + end * 5.5)
      // Planted ledge and rail in front of the windows
      add(new Mesh(new RingGeometry(outer - 5, outer - 0.5, 128, 1), green), z - end * 0.4)
      add(new Mesh(new TorusGeometry(outer - 5, 0.3, 5, 160), gallery), z - end * 1.6)

      const count = Math.floor(outer * 1.1)
      const windows = new InstancedMesh(new PlaneGeometry(2.2, 3), lit, count)
      const stand = new Object3D()
      for (let k = 0; k < count; k++) {
        const angle = k / count * Math.PI * 2
        const r = outer - width * (next() > 0.5 ? 0.45 : 0.72)
        stand.position.set(Math.cos(angle) * r, Math.sin(angle) * r, z - end * 0.3)
        stand.rotation.set(0, 0, angle - Math.PI / 2)
        stand.scale.setScalar(next() > 0.25 ? 1 : 0)
        stand.updateMatrix()
        windows.setMatrixAt(k, stand.matrix)
      }
      windows.material.side = DoubleSide
      windows.computeBoundingSphere()
      group.add(windows)
    }
    // Great ribs from rim to hub, and the frame of the window
    for (let i = 0; i < 16; i++) {
      const angle = i / 16 * Math.PI * 2
      const middle = (RADIUS + hole) / 2
      const rib = new Mesh(new CylinderGeometry(1.6, 2.4, Math.hypot(RADIUS - hole, 66), 8), gallery)
      rib.position.set(Math.cos(angle) * middle, Math.sin(angle) * middle, end * (LENGTH / 2 + 30))
      rib.lookAt(Math.cos(angle) * hole, Math.sin(angle) * hole, end * (LENGTH / 2 + 63))
      rib.rotateX(Math.PI / 2)
      group.add(rib)
    }
    add(new Mesh(new TorusGeometry(hole, 2.2, 10, 128), gallery), end * (LENGTH / 2 + 66))
    for (let i = 0; i < 4; i++) {
      const bar = new Mesh(new CylinderGeometry(0.7, 0.7, hole * 2, 6), gallery)
      bar.rotation.z = i / 4 * Math.PI
      add(bar, end * (LENGTH / 2 + 66))
    }
  }

  const sunlight = new Mesh(new CircleGeometry(62, 96), new MeshBasicMaterial({ color: 0xffdfa8, side: DoubleSide, fog: false }))
  sunlight.material.color.multiplyScalar(1.3)
  add(sunlight, LENGTH / 2 + 68)

  return group
}

export function createSpace () {
  const group = new Group()
  const loader = new TextureLoader()
  const texture = path => {
    const map = loader.load(path)
    map.colorSpace = SRGBColorSpace
    return map
  }

  const saturn = new Group()
  const planet = new Mesh(
    new SphereGeometry(190, 64, 48),
    new MeshBasicMaterial({ map: texture('assets/textures/2k_saturn.jpg'), fog: false })
  )
  planet.material.color.setScalar(0.8)
  saturn.add(planet)

  // Ring texture runs radially, so map each vertex by its distance from the centre
  const ringGeometry = new RingGeometry(232, 445, 160, 1)
  const positions = ringGeometry.getAttribute('position')
  const uv = ringGeometry.getAttribute('uv')
  for (let i = 0; i < positions.count; i++) {
    const r = Math.hypot(positions.getX(i), positions.getY(i))
    uv.setXY(i, (r - 232) / 213, 0.5)
  }
  const ring = new Mesh(ringGeometry, new MeshBasicMaterial({
    map: texture('assets/textures/2k_saturn_ring_alpha.png'), transparent: true, side: DoubleSide, fog: false
  }))
  ring.rotation.x = -Math.PI / 2
  saturn.add(ring)
  saturn.rotation.set(0.32, 0, 0.25)
  saturn.position.set(130, -40, -LENGTH / 2 - 1300)
  group.add(saturn)

  const next = random(77)
  const stars = []
  for (let i = 0; i < 5000; i++) {
    stars.push((next() - 0.5) * 4200, (next() - 0.5) * 4200, -LENGTH / 2 - 1900)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(stars, 3))
  group.add(new Points(geometry, new PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false })))

  return group
}
