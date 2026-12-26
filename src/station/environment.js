import { BackSide, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, SphereGeometry } from 'three'

// Soft light arriving from all the land and sky around, which gives surfaces
// their shading and their faint reflections
export function createEnvironment (renderer) {
  const geometry = new SphereGeometry(10, 32, 16)
  const positions = geometry.getAttribute('position')
  const land = new Color(0x56603a)
  const haze = new Color(0xb9bdb4)
  const sky = new Color(0xfff0d2)
  const colors = []
  const color = new Color()

  for (let i = 0; i < positions.count; i++) {
    const height = positions.getY(i) / 10
    if (height < 0) color.copy(haze).lerp(land, Math.min(1, -height * 2.5))
    else color.copy(haze).lerp(sky, Math.min(1, height * 1.6))
    colors.push(color.r, color.g, color.b)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))

  const scene = new Scene()
  scene.add(new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, side: BackSide })))

  const generator = new PMREMGenerator(renderer)
  const { texture } = generator.fromScene(scene, 0.02)
  generator.dispose()
  return texture
}
