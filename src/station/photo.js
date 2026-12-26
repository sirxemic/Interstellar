// Scanned surfaces from polyhaven.com (CC0)
import { MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'

const loader = new TextureLoader()

export function photoTexture (name, map, { repeat = 1, rotation = 0, offset = 0 } = {}) {
  const texture = loader.load(`assets/polyhaven/textures/${name}/${map}.jpg`)
  if (map === 'diff') texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.setScalar(repeat)
  texture.rotation = rotation
  texture.offset.y = offset
  texture.anisotropy = 8
  return texture
}

// color tints the photograph; above 1 it brightens a dark one
export function photoMaterial (name, { color = [1, 1, 1], side = 0, ...transform } = {}) {
  const material = new MeshStandardMaterial({
    map: photoTexture(name, 'diff', transform),
    normalMap: photoTexture(name, 'nor', transform),
    roughnessMap: photoTexture(name, 'rough', transform),
    side
  })
  material.color.setRGB(...color)
  return material
}
