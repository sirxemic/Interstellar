import { BoxGeometry, CylinderGeometry, Mesh, MeshStandardMaterial } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const TILE = 2 // metres covered by one repeat of a texture

// Real edges are never perfectly sharp: a small bevel catches the light
function boxGeometry (w, h, d, sharp) {
  const smallest = Math.min(w, h, d)
  const geometry = sharp || smallest < 0.08
    ? new BoxGeometry(w, h, d)
    : new RoundedBoxGeometry(w, h, d, 1, Math.min(0.045, smallest / 4))

  const positions = geometry.getAttribute('position')
  const normals = geometry.getAttribute('normal')
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < positions.count; i++) {
    const [x, y, z] = [positions.getX(i), positions.getY(i), positions.getZ(i)]
    const [nx, ny, nz] = [normals.getX(i), normals.getY(i), normals.getZ(i)].map(Math.abs)
    if (ny > nx && ny > nz) uv.setXY(i, x / TILE, z / TILE)
    else uv.setXY(i, (nx > nz ? z : x) / TILE, y / TILE)
  }
  return geometry
}

export const paint = (color, options = {}) =>
  new MeshStandardMaterial({ color, roughness: 0.85, ...options })

function place (parent, mesh, x, y, z) {
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

// y is the bottom of the part, which makes things easy to stand on each other
// sharp parts meet their neighbours without a groove, as pieces of one wall must
export const box = (parent, [w, h, d], [x, y, z], material, sharp) =>
  place(parent, new Mesh(boxGeometry(w, h, d, sharp), material), x, y + h / 2, z)

export const cylinder = (parent, [top, bottom, h], [x, y, z], material, segments = 12) =>
  place(parent, new Mesh(new CylinderGeometry(top, bottom, h, segments), material), x, y + h / 2, z)
