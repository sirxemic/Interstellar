// A building is made of hundreds of small parts. Joining the ones that look
// alike turns hundreds of draw calls into a handful
import { Matrix4, Mesh } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const look = m => [
  m.type, m.color.getHex(), m.color.r.toFixed(2), m.map?.uuid, m.normalMap?.uuid, m.roughness, m.metalness,
  m.emissive.getHex(), m.emissiveIntensity, m.opacity, m.transparent, m.side
].join()

// Parts under a node listed in keep stay separate, so that they can move
export function mergeStatic (root, keep = []) {
  root.updateMatrixWorld(true)
  const toRoot = new Matrix4().copy(root.matrixWorld).invert()
  const batches = new Map()

  const visit = node => {
    if (keep.includes(node)) return
    if (node.isMesh) {
      const key = `${look(node.material)},${node.castShadow}`
      if (!batches.has(key)) batches.set(key, [])
      batches.get(key).push(node)
    }
    node.children.forEach(visit)
  }
  visit(root)

  for (const meshes of batches.values()) {
    const parts = meshes.map(mesh => {
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
      for (const name of Object.keys(geometry.attributes)) {
        if (!['position', 'normal', 'uv'].includes(name)) geometry.deleteAttribute(name)
      }
      geometry.clearGroups()
      return geometry.applyMatrix4(new Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld))
    })
    const merged = new Mesh(mergeGeometries(parts), meshes[0].material)
    merged.castShadow = meshes[0].castShadow
    merged.receiveShadow = true
    meshes.forEach(mesh => {
      mesh.removeFromParent()
      mesh.geometry.dispose()
    })
    parts.forEach(part => part.dispose())
    root.add(merged)
  }
}
