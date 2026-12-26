/**
 * Port of the 2018 three.js UnrealBloomPass. The bloom in current three.js
 * uses different blur kernels and washes out the black hole, so keep this one.
 */
import {
  AdditiveBlending,
  MeshBasicMaterial,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget
} from 'three'
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

import vertexShader from '../shaders/simpleVertex.glsl?raw'
import highPassShader from '../shaders/luminosityHighPass.glsl?raw'
import blurShader from '../shaders/separableBlur.glsl?raw'
import compositeShader from '../shaders/bloomComposite.glsl?raw'
import copyShader from '../shaders/copy.glsl?raw'

const KERNEL_SIZES = [3, 5, 7, 9, 11]
const BLOOM_FACTORS = [1.0, 0.8, 0.6, 0.4, 0.2]
const BLUR_X = new Vector2(1, 0)
const BLUR_Y = new Vector2(0, 1)

export default class BloomPass extends Pass {

  constructor ({ strength, radius, threshold }) {
    super()
    this.needsSwap = false

    const target = () => new WebGLRenderTarget(1, 1)
    this.bright = target()
    this.horizontal = KERNEL_SIZES.map(target)
    this.vertical = KERNEL_SIZES.map(target)

    const material = (fragmentShader, uniforms, options) =>
      new ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...options })

    this.highPass = material(highPassShader, {
      tDiffuse: { value: null },
      luminosityThreshold: { value: threshold },
      smoothWidth: { value: 0.01 },
      defaultColor: { value: new Vector3() },
      defaultOpacity: { value: 0 }
    })

    this.blurs = KERNEL_SIZES.map(size => material(blurShader, {
      colorTexture: { value: null },
      texSize: { value: new Vector2() },
      direction: { value: new Vector2() }
    }, { defines: { KERNEL_RADIUS: size, SIGMA: size } }))

    const composite = {
      bloomStrength: { value: strength },
      bloomRadius: { value: radius },
      bloomFactors: { value: BLOOM_FACTORS },
      bloomTintColors: { value: KERNEL_SIZES.map(() => new Vector3(1, 1, 1)) }
    }
    this.vertical.forEach((renderTarget, i) => {
      composite[`blurTexture${i + 1}`] = { value: renderTarget.texture }
    })
    this.composite = material(compositeShader, composite, { defines: { NUM_MIPS: KERNEL_SIZES.length } })

    this.copy = material(copyShader, { tDiffuse: { value: null }, opacity: { value: 1 } }, {
      blending: AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      transparent: true
    })

    this.basic = new MeshBasicMaterial()
    this.quad = new FullScreenQuad()
  }

  setSize (width, height) {
    let x = Math.round(width / 2)
    let y = Math.round(height / 2)

    this.bright.setSize(x, y)

    this.blurs.forEach((blur, i) => {
      this.horizontal[i].setSize(x, y)
      this.vertical[i].setSize(x, y)
      blur.uniforms.texSize.value.set(x, y)

      x = Math.round(x / 2)
      y = Math.round(y / 2)
    })
  }

  draw (renderer, material, target) {
    this.quad.material = material
    renderer.setRenderTarget(target)
    this.quad.render(renderer)
  }

  render (renderer, writeBuffer, readBuffer) {
    const oldAutoClear = renderer.autoClear
    renderer.autoClear = true

    if (this.renderToScreen) {
      this.basic.map = readBuffer.texture
      this.draw(renderer, this.basic, null)
    }

    // 1. Extract bright areas
    this.highPass.uniforms.tDiffuse.value = readBuffer.texture
    this.draw(renderer, this.highPass, this.bright)

    // 2. Blur progressively smaller copies
    let input = this.bright
    this.blurs.forEach((blur, i) => {
      blur.uniforms.colorTexture.value = input.texture
      blur.uniforms.direction.value = BLUR_X
      this.draw(renderer, blur, this.horizontal[i])

      blur.uniforms.colorTexture.value = this.horizontal[i].texture
      blur.uniforms.direction.value = BLUR_Y
      this.draw(renderer, blur, this.vertical[i])

      input = this.vertical[i]
    })

    // 3. Combine them and add the result over the image
    this.draw(renderer, this.composite, this.horizontal[0])

    renderer.autoClear = false
    this.copy.uniforms.tDiffuse.value = this.horizontal[0].texture
    this.draw(renderer, this.copy, this.renderToScreen ? null : readBuffer)

    renderer.autoClear = oldAutoClear
  }

}
