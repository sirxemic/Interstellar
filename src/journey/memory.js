// The memory of the day two ships parted beside a black hole
import {
  AdditiveBlending, AmbientLight, BufferAttribute, BufferGeometry, DirectionalLight, Mesh, MeshBasicMaterial,
  Points, PointsMaterial, RingGeometry, Scene, SphereGeometry, TorusGeometry, Vector3
} from 'three'

import { createSwift } from './models.js'

export const MEMORY_SECONDS = 24

export const MEMORY_LINES = [
  [0, 'Воспоминание. У края чёрной дыры.'],
  [3, 'Лея: Топлива хватит только на один корабль. На мой.'],
  [8, 'Ты: Тогда лети. Я отцеплюсь и толкну тебя дальше.'],
  [13, 'Лея: Найди меня потом. Где бы это «потом» ни было.'],
  [18, 'Связь обрывается. Её огонь уходит, твой — падает.']
]

export function createMemory (next) {
  const scene = new Scene()
  const stars = new Float32Array(4000 * 3)
  const point = new Vector3()
  for (let i = 0; i < 4000; i++) {
    point.set(next() - 0.5, next() - 0.5, next() - 0.5).setLength(900).toArray(stars, i * 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(stars, 3))
  scene.add(new Points(geometry, new PointsMaterial({ color: 0xcfd8ff, size: 2 })))

  const hole = new Mesh(new SphereGeometry(55, 64, 40), new MeshBasicMaterial({ color: 0x000000 }))
  hole.position.set(60, -10, -320)
  const glow = color => new MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false, side: 2 })
  const disc = new Mesh(new RingGeometry(68, 150, 128, 1), glow(0x8a3c12))
  disc.rotation.x = -1.42
  const halo = new Mesh(new TorusGeometry(58, 1.6, 12, 128), glow(0xffc080))
  disc.position.copy(hole.position)
  halo.position.copy(hole.position)
  scene.add(hole, disc, halo)

  const hers = createSwift()
  const yours = createSwift()
  scene.add(hers, yours, new AmbientLight(0x404a60, 2))
  const light = new DirectionalLight(0xffb070, 3)
  light.position.set(1, 0.2, -1)
  scene.add(light)

  // t: seconds into the memory
  const update = (t, camera) => {
    const away = Math.max(0, t - 12)
    hers.position.set(-7 - away * away * 0.25, -2 + away * 0.6, -18 - away * away * 0.35)
    hers.rotation.y = 0.25 + Math.min(0.5, away * 0.08)
    yours.position.set(6 + away * away * 0.09, -3 - away * 0.35, -15 - away * away * 0.3)
    yours.rotation.set(away * 0.06, -0.2, away * 0.1)
    camera.position.set(0, 1.5, 4)
    camera.lookAt(away * 1.6, -1, -40)
    halo.rotation.z = t * 0.05
  }

  return { scene, update }
}
