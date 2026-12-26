// Scanned furniture and yard objects from polyhaven.com (CC0)
import { Box3, Group, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

import { bend, RADIUS } from './layout.js'
import { FLOOR, UPSTAIRS } from './house.js'

const QUARTER = Math.PI / 2
// [name, x, height, z, turn], in map coordinates
const PLACES = [
  ['outdoor_table_chair_set_01', 0.45, FLOOR, 0.6, QUARTER],
  ['wooden_table_02', 3.8, FLOOR, -5.7, 0],
  ['sofa_02', -5.3, FLOOR, 0, QUARTER],
  ['old_bed_frame', 5.15, UPSTAIRS, -2.8, 0],
  ['wooden_bookshelf_worn', -5.45, FLOOR, -2.6, QUARTER],
  ['desk_lamp_arm_01', 5.45, UPSTAIRS + 0.81, -0.55, -QUARTER],
  ['covered_car', 16, 0, 1, 0.3],
  ['wine_barrel_01', 22.2, 0, 7.3, 0],
  ['wine_barrel_01', 23.1, 0, 7.1, 2]
]

export function loadModels (scene, colliders) {
  const loader = new GLTFLoader()
  const loaded = new Map()

  for (const [name, x, y, z, turn] of PLACES) {
    if (!loaded.has(name)) {
      loaded.set(name, loader.loadAsync(`assets/polyhaven/models/${name}/${name}.gltf`))
    }

    loaded.get(name).then(gltf => {
      const object = gltf.scene.clone()
      object.traverse(child => {
        child.castShadow = child.receiveShadow = true
      })

      // Stand it on its base, centred on the chosen spot
      object.rotation.y = turn
      const bounds = new Box3().setFromObject(object)
      const center = bounds.getCenter(new Vector3())
      object.position.set(-center.x, -bounds.min.y, -center.z)

      const holder = new Group().add(object)
      bend(x, y, z, holder.position)
      holder.rotation.z = x / RADIUS
      scene.add(holder)

      // Things on the floor get in the way; a lamp on a desk does not
      if (y <= FLOOR || y === UPSTAIRS) {
        const size = bounds.getSize(new Vector3())
        colliders.push([x - size.x / 2, x + size.x / 2, z - size.z / 2, z + size.z / 2, y - 0.2, y + size.y])
      }
    }).catch(error => console.error(`Model ${name} failed to load`, error))
  }
}
