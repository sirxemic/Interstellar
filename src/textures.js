import { DataArrayTexture, ImageLoader, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'

const WIDTH = 2048
const HEIGHT = 1024

// All planet maps in one array texture, to stay within the sampler limit
export async function loadMapArray (paths) {
  const loader = new ImageLoader()
  const images = await Promise.all(paths.map(path => loader.loadAsync(path).catch(() => Promise.reject(path))))

  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d', { willReadFrequently: true })
  const data = new Uint8Array(WIDTH * HEIGHT * 4 * images.length)

  images.forEach((image, layer) => {
    context.drawImage(image, 0, 0, WIDTH, HEIGHT)
    data.set(context.getImageData(0, 0, WIDTH, HEIGHT).data, WIDTH * HEIGHT * 4 * layer)
  })

  const texture = new DataArrayTexture(data, WIDTH, HEIGHT, images.length)
  texture.wrapS = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true

  return texture
}
