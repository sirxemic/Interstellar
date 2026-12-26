// The planet Pristan: a real 3D scene to walk in, and the tasks there
import {
  ACESFilmicToneMapping, DirectionalLight, FogExp2, HalfFloatType, HemisphereLight, NoToneMapping, Object3D,
  PCFShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderTarget
} from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'

import Ambience from '../station/Ambience.js'
import { random } from '../station/layout.js'
import { MEMORY_LINES, MEMORY_SECONDS, createMemory } from './memory.js'
import PlanetStory from './PlanetStory.js'
import { SUN, createCamp, createDust, createFootprints, createRocks, createSky, createTerrain } from './scenery.js'
import { GRAVITY, PLACES, heightAt } from './terrain.js'

const EYE = 1.7
const BODY = 0.35

export default class PlanetWorld {

  constructor (renderer, element) {
    this.renderer = renderer
    this.element = element
    this.ambience = new Ambience()
    this.story = new PlanetStory()
    this.camera = new PerspectiveCamera(68, 1, 0.1, 4000)
    this.circles = []
    this.keys = new Set()
    this.onStory = () => {}

    const next = random(2067)
    this.scene = new Scene()
    this.scene.fog = new FogExp2(0x9a5e44, 0.0042)
    this.sky = createSky()
    this.camp = createCamp(next, this.circles)
    this.dust = createDust(next)
    this.prints = createFootprints()
    this.scene.add(this.sky, createTerrain(), createRocks(next, this.circles), this.camp.group, this.dust, this.prints)
    this.scene.add(new HemisphereLight(0x8aa0c8, 0x6a3a28, 1.3))
    this.sunlight = new DirectionalLight(0xffc99a, 2.6)
    this.sunlight.castShadow = true
    this.sunlight.shadow.mapSize.set(2048, 2048)
    Object.assign(this.sunlight.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 220 })
    this.sunlight.shadow.bias = -0.0004
    this.sunlight.shadow.normalBias = 0.05
    this.scene.add(this.sunlight, this.sunlight.target)

    this.memory = createMemory(next)

    this.composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }))
    this.pass = new RenderPass(this.scene, this.camera)
    this.composer.addPass(this.pass)
    this.composer.addPass(new OutputPass())

    this.keyDown = event => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.code === 'Space') event.preventDefault()
      if (event.code === 'KeyE' && !event.repeat) this.act()
      this.keys.add(event.code)
    }
    this.keyUp = event => this.keys.delete(event.code)
    this.release = () => {
      this.keys.clear()
      this.drag = null
    }
    this.pointerDown = event => {
      this.drag = { x: event.clientX, y: event.clientY, walk: event.pointerType === 'touch' }
    }
    this.pointerMove = event => {
      if (!this.drag) return
      this.yaw -= (event.clientX - this.drag.x) * 0.004
      this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - (event.clientY - this.drag.y) * 0.004))
      this.drag.x = event.clientX
      this.drag.y = event.clientY
    }
  }

  listeners (method) {
    window[method]('keydown', this.keyDown)
    window[method]('keyup', this.keyUp)
    window[method]('blur', this.release)
    window[method]('pointerup', this.release)
    window[method]('pointercancel', this.release)
    window[method]('pointermove', this.pointerMove)
    this.element[method]('pointerdown', this.pointerDown)
  }

  enter () {
    const [x, z] = PLACES.ship
    Object.assign(this, { x, z: z - 9, yaw: 0, pitch: 0.05, fall: 0, stride: 0, step: 0, clock: 0, remembering: null })
    this.y = heightAt(this.x, this.z)
    this.story = new PlanetStory()
    this.pass.scene = this.scene
    this.listeners('addEventListener')
    this.ambience.start()
    // No birds on Pristan
    clearInterval(this.ambience.bird)
    this.onStory()
  }

  exit () {
    this.listeners('removeEventListener')
    this.release()
    this.ambience.stop()
    this.remembering = null
  }

  // E: whatever is within reach
  act () {
    if (this.remembering !== null) return
    const result = this.story.act(this.x, this.z)
    if (result === 'remember') {
      this.remembering = 0
      this.pass.scene = this.memory.scene
    }
    this.onStory()
  }

  blocked (x, z) {
    return this.circles.some(([cx, cz, radius]) => Math.hypot(x - cx, z - cz) < radius + BODY)
  }

  walk (delta) {
    const down = (...codes) => codes.some(code => this.keys.has(code)) ? 1 : 0
    const forward = Math.max(down('KeyW', 'ArrowUp'), this.drag?.walk ? 1 : 0) - down('KeyS', 'ArrowDown')
    const side = down('KeyD') - down('KeyA')
    this.yaw += (down('ArrowLeft') - down('ArrowRight')) * delta * 1.8

    const speed = down('ShiftLeft', 'ShiftRight') ? 7 : 3.2
    const step = speed * delta / (Math.hypot(forward, side) || 1)
    const dx = (-Math.sin(this.yaw) * forward + Math.cos(this.yaw) * side) * step
    const dz = (-Math.cos(this.yaw) * forward - Math.sin(this.yaw) * side) * step
    const inside = (x, z) => Math.hypot(x, z) < 230 && !this.blocked(x, z)
    if (inside(this.x + dx, this.z)) this.x += dx
    if (inside(this.x, this.z + dz)) this.z += dz

    const floor = heightAt(this.x, this.z)
    const grounded = this.y <= floor + 0.05
    if (grounded && down('Space')) this.fall = 4.2
    this.fall -= GRAVITY * delta
    this.y += this.fall * delta
    // Walking downhill the feet stay on the sand
    if (this.y <= floor || (grounded && this.fall < 0)) {
      this.y = floor
      this.fall = 0
      this.tread(Math.hypot(dx, dz))
    }
  }

  // Prints and the sound of steps, one for each stride covered on the ground
  tread (moved) {
    this.stride += moved
    if (this.stride < 0.75) return
    this.stride = 0
    this.step++
    const side = this.step % 2 ? 0.14 : -0.14
    const print = new Object3D()
    const x = this.x + Math.cos(this.yaw) * side
    const z = this.z - Math.sin(this.yaw) * side
    print.position.set(x, heightAt(x, z) + 0.015, z)
    print.rotation.y = this.yaw
    print.updateMatrix()
    this.prints.setMatrixAt(this.step % this.prints.count, print.matrix)
    this.prints.instanceMatrix.needsUpdate = true
    this.ambience.step(false)
  }

  update (delta) {
    this.clock += delta
    if (this.remembering !== null) {
      this.remembering += delta
      this.memory.update(this.remembering, this.camera)
      if (this.remembering >= MEMORY_SECONDS) {
        this.remembering = null
        this.pass.scene = this.scene
        this.story.remembered()
        this.onStory()
      }
      return
    }

    this.walk(delta)
    this.camera.position.set(this.x, this.y + EYE, this.z)
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    this.sky.position.copy(this.camera.position)
    this.sunlight.target.position.set(this.x, this.y, this.z)
    this.sunlight.position.copy(SUN).multiplyScalar(110).add(this.sunlight.target.position)

    const { flames, light, rings, beetle } = this.camp
    flames.forEach((flame, i) => {
      flame.scale.y = 0.8 + 0.3 * Math.sin(this.clock * (9 + i * 3) + i) * Math.sin(this.clock * 5.3)
    })
    light.intensity = 30 + 8 * Math.sin(this.clock * 11) * Math.sin(this.clock * 7)
    rings.forEach((ring, i) => ring.rotation.set(this.clock * (0.5 + i * 0.3), this.clock * 0.7, 0))
    // The robot turns to keep the visitor in sight
    beetle.rotation.y = Math.atan2(beetle.position.x - this.x, beetle.position.z - this.z)

    this.blow(delta)
  }

  // The wind carries the dust along +x, in a box that follows the walker
  blow (delta) {
    const positions = this.dust.geometry.getAttribute('position')
    const wind = 3 + Math.sin(this.clock * 0.3) * 1.5
    for (let i = 0; i < positions.count; i++) {
      let x = positions.getX(i) + wind * delta
      if (x > 30) x -= 60
      positions.setX(i, x)
    }
    positions.needsUpdate = true
    this.dust.position.set(this.x, this.y, this.z)
  }

  // The line to show now
  get line () {
    if (this.remembering !== null) return MEMORY_LINES.filter(([at]) => at <= this.remembering).pop()[1]
    return this.story.line
  }

  get prompt () {
    return this.remembering === null ? this.story.prompt(this.x, this.z) : ''
  }

  setSize (width, height) {
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.composer.setSize(width, height)
  }

  render () {
    const { renderer } = this
    const previous = renderer.outputColorSpace
    renderer.outputColorSpace = SRGBColorSpace
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap

    this.composer.render()

    renderer.outputColorSpace = previous
    renderer.toneMapping = NoToneMapping
  }

}
