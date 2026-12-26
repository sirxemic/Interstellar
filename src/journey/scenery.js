// Everything that stands on Pristan: sky, ground, rocks, dust, camp and people
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry,
  DodecahedronGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D,
  PlaneGeometry, PointLight, Points, PointsMaterial, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3
} from 'three'

import { createPerson } from '../station/life.js'
import { box, cylinder, paint } from '../station/parts.js'
import { createBeetle, createDome, createSwift } from './models.js'
import { PLACES, SIZE, heightAt, noise2 } from './terrain.js'

export const SUN = new Vector3(-0.55, 0.34, -0.76).normalize()

// Dusk under a small white sun, with a ringed neighbour and a moon
export function createSky () {
  const sky = new Mesh(new SphereGeometry(1500, 48, 24), new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { sun: { value: SUN } },
    vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 sun;
      varying vec3 dir;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main() {
        vec3 d = normalize(dir);
        float up = max(d.y, 0.0);
        vec3 color = mix(vec3(0.62, 0.36, 0.24), vec3(0.035, 0.07, 0.16), pow(up, 0.45));
        float s = max(dot(d, sun), 0.0);
        color += vec3(1.0, 0.8, 0.6) * (pow(s, 2500.0) * 8.0 + pow(s, 30.0) * 0.35);
        color += step(0.9975, hash(floor(d * 260.0))) * smoothstep(0.15, 0.6, up) * 0.9;

        vec3 c = normalize(vec3(0.45, 0.42, -0.8));
        vec3 q = (d - c) / 0.11;
        float r = length(q);
        if (r < 1.0) {
          vec3 n = vec3(q.xy, sqrt(1.0 - r * r));
          float light = max(0.0, dot(n, normalize(vec3(-0.7, 0.1, 0.5))));
          vec3 bands = mix(vec3(0.25, 0.45, 0.5), vec3(0.6, 0.7, 0.68), 0.5 + 0.5 * sin(q.y * 17.0 + sin(q.x * 5.0)));
          color = mix(color, bands * light + color * 0.6, smoothstep(1.0, 0.97, r));
        }
        float ring = length(vec2(q.x * 0.9 + q.y * 0.43, (q.y * 0.9 - q.x * 0.43) * 4.0));
        if (ring > 1.3 && ring < 2.1 && (r > 1.0 || q.y < q.x * 0.48)) color += vec3(0.3, 0.27, 0.24) * (0.6 + 0.4 * sin(ring * 40.0));
        float moon = length(d - normalize(vec3(-0.15, 0.6, -0.78))) / 0.022;
        color = mix(color, vec3(0.55, 0.5, 0.46), smoothstep(1.0, 0.9, moon));
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  sky.frustumCulled = false
  return sky
}

export function createTerrain () {
  const geometry = new PlaneGeometry(SIZE, SIZE, 350, 350).rotateX(-Math.PI / 2)
  const position = geometry.getAttribute('position')
  const colors = new Float32Array(position.count * 3)
  const sand = new Color(0x9a6a48)
  const rust = new Color(0x6e4030)
  const pale = new Color(0xb89a7c)
  const color = new Color()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const z = position.getZ(i)
    const y = heightAt(x, z)
    position.setY(i, y)
    color.copy(sand).lerp(rust, noise2(x * 0.04, z * 0.04))
    color.lerp(pale, Math.max(0, noise2(x * 0.15 + 3, z * 0.15) - 0.6) * 1.8)
    color.multiplyScalar(0.85 + noise2(x * 1.3, z * 1.3) * 0.3)
    color.toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const ground = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }))
  ground.receiveShadow = true
  return ground
}

// Boulders of three sizes; the big ones block the way
export function createRocks (next, circles) {
  const group = new Group()
  const place = new Object3D()
  for (const [count, size, spread, shadows] of [[2600, 0.14, 120, false], [420, 0.6, 220, true], [60, 2.4, 300, true]]) {
    const rocks = new InstancedMesh(new DodecahedronGeometry(1, size > 1 ? 1 : 0),
      new MeshStandardMaterial({ color: 0x74503e, roughness: 0.9, flatShading: true }), count)
    for (let i = 0; i < count; i++) {
      let x, z
      do {
        x = (next() - 0.5) * spread * 2
        z = (next() - 0.5) * spread * 2
      } while (size > 0.3 && Object.values(PLACES).some(([px, pz]) => Math.hypot(x - px, z - pz) < 16))
      const scale = size * (0.4 + next() * 1.1)
      place.position.set(x, heightAt(x, z) + scale * 0.15, z)
      place.rotation.set(next() * 3, next() * 3, next() * 3)
      place.scale.set(scale, scale * (0.5 + next() * 0.5), scale)
      place.updateMatrix()
      rocks.setMatrixAt(i, place.matrix)
      if (size > 0.3) circles.push([x, z, scale * 0.85])
    }
    rocks.castShadow = shadows
    rocks.receiveShadow = true
    group.add(rocks)
  }
  return group
}

// Grains carried by the wind, in a box that travels with the walker
export function createDust (next) {
  const positions = new Float32Array(1800 * 3)
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = next() * 60 - 30
    positions[i + 1] = next() * next() * 9
    positions[i + 2] = next() * 60 - 30
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  const dust = new Points(geometry, new PointsMaterial({ color: 0xd9a878, size: 0.025, transparent: true, opacity: 0.45, depthWrite: false }))
  dust.frustumCulled = false
  return dust
}

function stand (object, [x, z], lift = 0, turn = 0) {
  object.position.set(x, heightAt(x, z) + lift, z)
  object.rotation.y = turn
  return object
}

export function createCamp (next, circles) {
  const group = new Group()
  const add = object => { group.add(object); return object }
  const block = ([x, z], radius) => circles.push([x, z, radius])

  add(stand(createSwift(), PLACES.ship, -0.1, Math.PI))
  block(PLACES.ship, 3)

  const [cx, cz] = PLACES.camp
  for (const [dx, dz, radius, color] of [[0, 0, 4.2, 0xd9d4c8], [-10, 3, 3, 0x7fa6a2], [9, -4, 2.6, 0xc98a55]]) {
    add(stand(createDome(radius, color), [cx + dx, cz + dz], -0.15, Math.PI))
    block([cx + dx, cz + dz], radius)
  }

  // Survey rover
  const rover = new Group()
  const body = paint(0xc9c4b6, { metalness: 0.4 })
  const tyre = paint(0x1d1d1f, { roughness: 0.9 })
  box(rover, [2, 0.7, 3.4], [0, 1, 0], body)
  box(rover, [1.6, 0.7, 1.2], [0, 1.65, -0.7], paint(0x1a2e36, { metalness: 0.6, roughness: 0.2 }))
  cylinder(rover, [0.04, 0.04, 1.6], [0.7, 2.1, 1.3], body, 6)
  for (const x of [-1.15, 1.15]) {
    for (const z of [-1.2, 0, 1.2]) cylinder(rover, [0.5, 0.5, 0.4], [x, 0.5, z], tyre, 14).rotation.z = Math.PI / 2
  }
  add(stand(rover, [cx + 15, cz + 9], 0, 0.7))
  block([cx + 15, cz + 9], 2.2)

  // Crates and a mast with a lamp
  for (let i = 0; i < 7; i++) {
    const crate = new Group()
    box(crate, [0.9, 0.7, 0.7], [0, 0.35, 0], paint(i % 2 ? 0x8a8f7a : 0xb8923e))
    add(stand(crate, [cx - 14 + next() * 4, cz + 10 + next() * 3], 0, next() * 3))
  }
  const mast = new Group()
  cylinder(mast, [0.08, 0.12, 8], [0, 4, 0], body, 8)
  box(mast, [0.5, 0.3, 0.5], [0, 8.1, 0], paint(0xfff1d0, { emissive: 0xffd79a, emissiveIntensity: 3 }))
  add(stand(mast, [cx - 4, cz + 8]))

  // The fire, with its stones and two logs to sit on
  const fire = new Group()
  for (let i = 0; i < 10; i++) {
    const angle = i / 10 * Math.PI * 2
    const stone = new Mesh(new DodecahedronGeometry(0.18), paint(0x4a3a32))
    stone.position.set(Math.cos(angle) * 0.65, 0.08, Math.sin(angle) * 0.65)
    fire.add(stone)
  }
  const flames = []
  for (const [radius, height, color] of [[0.34, 1, 0xff5a10], [0.22, 0.75, 0xff9a20], [0.11, 0.5, 0xffe080]]) {
    const flame = new Mesh(new ConeGeometry(radius, height, 9, 1, true),
      new MeshBasicMaterial({ color, transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false }))
    flame.position.y = height / 2
    fire.add(flame)
    flames.push(flame)
  }
  const light = new PointLight(0xff8a3a, 30, 26, 1.8)
  light.position.y = 1.1
  fire.add(light)
  for (const x of [-1.5, 1.5]) cylinder(fire, [0.16, 0.16, 1.4], [x, 0.16, 0], paint(0x3a2618), 10).rotation.x = Math.PI / 2
  add(stand(fire, PLACES.fire))
  block(PLACES.fire, 0.8)

  // Lea Ordynskaya, sitting by the fire
  const { person, limbs } = createPerson(() => 0.18)
  limbs[0].rotation.x = limbs[1].rotation.x = Math.PI / 2
  limbs[2].rotation.x = limbs[3].rotation.x = 0.6
  add(stand(person, [PLACES.fire[0] - 1.5, PLACES.fire[1]], -0.45, -Math.PI / 2))

  // The grave of her companion: a mound of stones and a propeller blade
  const grave = new Group()
  for (let i = 0; i < 24; i++) {
    const stone = new Mesh(new DodecahedronGeometry(0.2 + next() * 0.15), paint(0x6a5a50))
    stone.position.set((next() - 0.5) * 1.2, 0.1 + next() * 0.15, (next() - 0.5) * 2.4)
    grave.add(stone)
  }
  box(grave, [0.14, 1.5, 0.05], [0, 0.75, -1.35], paint(0xb9bec4, { metalness: 0.8 }))
  box(grave, [0.8, 0.14, 0.05], [0, 1.15, -1.35], paint(0xb9bec4, { metalness: 0.8 }))
  add(stand(grave, PLACES.grave, 0, 0.3))
  block(PLACES.grave, 1.2)

  // The rift: a small knot of bent light where a memory can be entered
  const rift = new Group()
  const hole = new Mesh(new SphereGeometry(0.7, 32, 20), new MeshBasicMaterial({ color: 0x000000 }))
  rift.add(hole)
  const rings = [0xffb060, 0x8fd0ff].map((color, i) => {
    const ring = new Mesh(new TorusGeometry(1.05 + i * 0.35, 0.04, 8, 64),
      new MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }))
    rift.add(ring)
    return ring
  })
  add(stand(rift, PLACES.rift, 2))

  const beetle = createBeetle()
  add(stand(beetle, [cx + 3, cz + 10], 0, Math.PI))

  return { group, flames, light, rings, beetle, person }
}

// A pool of prints pressed into the sand behind the walker
export function createFootprints (count = 240) {
  const prints = new InstancedMesh(new BoxGeometry(0.14, 0.01, 0.3),
    new MeshBasicMaterial({ color: 0x1c0e08, transparent: true, opacity: 0.45, depthWrite: false }), count)
  const hidden = new Object3D()
  hidden.scale.setScalar(0)
  hidden.updateMatrix()
  for (let i = 0; i < count; i++) prints.setMatrixAt(i, hidden.matrix)
  prints.frustumCulled = false
  return prints
}
