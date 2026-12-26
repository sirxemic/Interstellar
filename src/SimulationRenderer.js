import {
  MathUtils,
  Scene,
  OrthographicCamera,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  Vector4,
  Quaternion,
  Matrix4,
  RepeatWrapping,
  LinearFilter,
  LinearSRGBColorSpace,
  UnsignedByteType,
  WebGLRenderer,
  WebGLRenderTarget,
  TextureLoader
} from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'

import noiseShader from './shaders/noise.glsl?raw'
import surfaceShader from './shaders/surfaces.glsl?raw'
import solarShader from './shaders/solar.glsl?raw'
import BloomPass from './postprocessing/BloomPass.js'
import vertexShader from './shaders/wormholeVertex.glsl?raw'
import fragmentShader from './shaders/wormholeFragment.glsl?raw'
import { loadMapArray } from './textures.js'
import { SHADERS, WORLDS } from './worlds.js'
import PlanetWorld from './journey/PlanetWorld.js'
import StationWorld from './station/StationWorld.js'
import { clampZoom } from './utils.js'
import { SATURN } from './solar/bodies.js'

const BLOOM = { strength: 2.7, radius: 0.7, threshold: 0.88 }

export default class SimulationRenderer {

  constructor (config, player, solarSystem) {
    this.config = config
    this.player = player
    this.solarSystem = solarSystem

    this.zoom = 1
    this.pixelSize = 4
    this.width = window.innerWidth
    this.height = window.innerHeight

    this.renderer = new WebGLRenderer()
    // The shader writes gamma-encoded colours itself, so three must not convert them again
    this.renderer.outputColorSpace = LinearSRGBColorSpace
    this.renderer.setSize(this.width, this.height)
    this.domElement = this.renderer.domElement

    this.loadConfig(config)

    this.scene = new Scene()
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)

    this.spaceMaterial = new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader,
      fragmentShader: fragmentShader.replace('#include_solar', noiseShader + surfaceShader + solarShader)
    })
    this.worldMaterials = {}
    this.fallProgress = 0
    this.bloomStrength = BLOOM.strength

    this.quad = new Mesh(new PlaneGeometry(2, 2), this.spaceMaterial)
    this.quad.frustumCulled = false
    this.scene.add(this.quad)

    // 8-bit target: clips highlights before bloom, which the look depends on
    this.composer = new EffectComposer(
      this.renderer,
      new WebGLRenderTarget(this.width, this.height, { type: UnsignedByteType })
    )
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new BloomPass(BLOOM)
    this.composer.addPass(this.bloom)
  }

  loadConfig (config) {
    const positionSize = ({ position, radius }) =>
      new Vector4(position.x, position.y, position.z, radius)

    let pending = 0
    const textureLoader = new TextureLoader()
    const load = path => {
      pending++
      return textureLoader.load(
        path,
        () => {
          if (--pending === 0) {
            this.onTexturesLoaded?.()
          }
        },
        undefined,
        () => this.onTextureError?.(path)
      )
    }

    this.uniforms = {
      wormhole: { value: positionSize(config.wormhole) },
      wormholeGravityRatio: { value: config.wormhole.gravityRatio },
      blackhole: { value: positionSize(config.blackhole) },
      planet: { value: positionSize(config.planet) },
      blackholeDisk: { value: config.blackhole.disk },
      saturnRings: { value: this.saturnRings() },
      planetDiffuse: { value: config.planet.diffuse },
      planetSpecular: { value: config.planet.specular },
      bodies: { value: this.solarSystem.bodies.map(() => new Vector4()) },
      poles: { value: this.solarSystem.bodies.map(body => body.axis) },
      spins: { value: this.solarSystem.bodies.map(() => 0) },
      simTime: { value: 0 },
      // Read by the tesseract
      signal: { value: 0 },
      bookTime: { value: -1 },
      bookCell: { value: new Vector3() },
      collapse: { value: 0 },
      pixelAngle: { value: 0.001 },
      starAmount: { value: 1 },
      exposure: { value: 1 },
      texMaps: { value: null },
      texSaturnRings: { value: load(config.saturn.ringsTexture) },
      texGalaxy1: { value: load(config.galaxy1.texture) },
      texGalaxy2: { value: load(config.galaxy2.texture) },
      texAccretionDisk: { value: load(config.blackhole.diskTexture) },
      cameraMatrix: { value: new Matrix4() },
      cameraGalaxy: { value: 0 }
    }

    pending++
    loadMapArray(config.maps).then(
      texture => {
        this.uniforms.texMaps.value = texture
        if (--pending === 0) {
          this.onTexturesLoaded?.()
        }
      },
      path => this.onTextureError?.(path)
    )

    this.uniforms.texAccretionDisk.value.wrapS = RepeatWrapping

    // No mipmaps: they cause a seam where the panorama wraps around
    for (const name of ['texGalaxy1', 'texGalaxy2']) {
      this.uniforms[name].value.minFilter = LinearFilter
      this.uniforms[name].value.generateMipmaps = false
    }
  }

  // Ring plane normal, scaled to the inner radius; w is the outer radius
  saturnRings () {
    const [inner, outer] = this.config.saturn.rings
    const normal = this.solarSystem.bodies[SATURN].axis.clone().multiplyScalar(inner)
    return new Vector4(normal.x, normal.y, normal.z, outer)
  }

  // Each other world is its own shader, sharing the camera and settings
  materialFor (name) {
    if (name === 'space') {
      return this.spaceMaterial
    }

    const world = WORLDS[name]
    if (!this.worldMaterials[name]) {
      const { cameraMatrix, simTime, pixelAngle, exposure, signal, bookTime, bookCell, collapse } = this.uniforms
      this.worldMaterials[name] = new ShaderMaterial({
        uniforms: {
          cameraMatrix, simTime, pixelAngle, exposure, signal, bookTime, bookCell, collapse, param: { value: 0 }, kind: { value: world.kind || 0 }
        },
        vertexShader,
        fragmentShader: SHADERS[world.shader]
      })
    }

    const material = this.worldMaterials[name]
    material.uniforms.param.value = name === 'fall' || world.timed ? this.fallProgress : world.param || 0
    return material
  }

  // Built on first visit
  station () {
    if (!this.stationWorld) {
      this.stationWorld = new StationWorld(this.renderer, this.domElement)
      this.resizeStation()
    }
    return this.stationWorld
  }

  planet () {
    if (!this.planetWorld) {
      this.planetWorld = new PlanetWorld(this.renderer, this.domElement)
      this.resizeStation()
    }
    return this.planetWorld
  }

  // Both walkable 3D worlds follow the window
  resizeStation () {
    for (const world of [this.stationWorld, this.planetWorld]) {
      world?.setSize(Math.floor(this.width / this.pixelSize), Math.floor(this.height / this.pixelSize), this.pixelSize)
    }
  }

  setBloom (strength) {
    this.bloomStrength = strength
  }

  // The camera sits at the origin of the shader, so that single precision stays accurate
  updateUniforms (camera) {
    const uniforms = this.uniforms
    const relative = (target, position, radius) => {
      target.set(position.x - camera.x, position.y - camera.y, position.z - camera.z, radius)
    }

    for (const name of ['wormhole', 'blackhole', 'planet']) {
      relative(uniforms[name].value, this.config[name].position, this.config[name].radius)
    }

    this.solarSystem.bodies.forEach((body, i) => {
      relative(uniforms.bodies.value[i], body.position, body.radius)
      uniforms.spins.value[i] = body.spin
    })

    const height = Math.floor(this.height / this.pixelSize)
    uniforms.pixelAngle.value = 2 * Math.tan(MathUtils.DEG2RAD * this.player.eyes.fov / 2) / height
    uniforms.simTime.value = (performance.now() / 1000) % 3600
  }

  setAnimationLoop (callback) {
    this.renderer.setAnimationLoop(callback)
  }

  updateEffectComposer () {
    this.resizeStation()
    this.composer.setSize(
      Math.floor(this.width / this.pixelSize),
      Math.floor(this.height / this.pixelSize)
    )
  }

  updateCamera () {
    let vx, vy
    if (this.width > this.height) {
      vx = 1
      vy = this.height / this.width
    }
    else {
      vx = this.width / this.height
      vy = 1
    }

    this.player.eyes.aspect = vx / vy
    this.player.eyes.fov = MathUtils.RAD2DEG * 2 * Math.atan(vy / this.zoom)
  }

  setPixelSize (pixelSize) {
    this.pixelSize = pixelSize
    this.updateEffectComposer()
  }

  setZoom (zoom) {
    this.zoom = clampZoom(zoom)
    this.updateCamera()
  }

  setSize (width, height, pixelSize = null) {
    this.width = width
    this.height = height

    if (pixelSize) {
      this.pixelSize = pixelSize
    }

    this.renderer.setSize(this.width, this.height)

    this.updateCamera()
    this.updateEffectComposer()
  }

  render () {
    if (this.player.world === 'station') {
      this.station().render()
      return
    }
    if (this.player.world === 'planet') {
      this.planet().render()
      return
    }

    const rayScale = new Vector3(
      this.player.eyes.aspect,
      1,
      1 / Math.tan(MathUtils.DEG2RAD * this.player.eyes.fov / 2)
    )

    this.updateUniforms(this.player.eyes.getWorldPosition(new Vector3()))

    this.quad.material = this.materialFor(this.player.world)

    // Other worlds use the player's own coordinates; our space is camera-centred
    this.uniforms.cameraMatrix.value.compose(
      this.player.world === 'space' ? new Vector3() : this.player.eyes.getWorldPosition(new Vector3()),
      this.player.eyes.getWorldQuaternion(new Quaternion()),
      rayScale
    )

    this.uniforms.cameraGalaxy.value = this.player.galaxy

    // Large bright areas in the other worlds need much less glow than stars do
    const bloom = this.player.world === 'space' ? 1 : 0.25
    this.bloom.composite.uniforms.bloomStrength.value = this.bloomStrength * bloom

    this.composer.render()
  }

}
