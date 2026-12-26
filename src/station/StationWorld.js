import {
  ACESFilmicToneMapping, Color, DepthTexture, DirectionalLight, Mesh, MeshStandardMaterial, FogExp2, HalfFloatType, NoToneMapping, PerspectiveCamera,
  PCFShadowMap, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderTarget
} from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

import { BARN, BASEBALL, HANGAR, HOSPITAL, HOUSE, LENGTH, RADIUS, bend, wrap } from './layout.js'
import { createHouse } from './house.js'
import { createBarn, createFence, createMailbox, createWindmill } from './farm.js'
import { createTruck } from './truck.js'
import { Grass, createCorn, createTrees, wind } from './nature.js'
import { cottageGeometry, createVillages } from './town.js'
import { createBallField, createCanals, createHangar, createHospital, createSign } from './landmarks.js'
import { BallGame, People, createRobot } from './life.js'
import Ambience from './Ambience.js'
import { mergeStatic } from './merge.js'
import { loadModels } from './models.js'
import { createEnds, createGround, createSpace, createSun } from './sky.js'
import AOPass from './AOPass.js'
import { createEnvironment } from './environment.js'
import GodRaysShader from './GodRaysShader.js'
import Walker from './Walker.js'

// The habitat by Saturn: a real 3D scene, unlike the ray traced places
export default class StationWorld {

  constructor (renderer, element) {
    this.ambience = new Ambience()
    this.stride = 0
    this.renderer = renderer
    this.scene = new Scene()
    this.scene.background = new Color(0x020204)
    this.scene.fog = new FogExp2(0xaeb6b4, 0.00075)
    this.scene.environment = createEnvironment(renderer)
    this.scene.environmentIntensity = 1
    this.camera = new PerspectiveCamera(68, 1, 0.2, 7000)

    const colliders = []
    const floors = []
    this.build(colliders, floors)
    this.walker = new Walker(element, colliders, floors)

    this.composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, {
      type: HalfFloatType, samples: 4, depthTexture: new DepthTexture(1, 1)
    }))
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.occlusion = new AOPass()
    this.composer.addPass(this.occlusion)
    this.godRays = new ShaderPass(GodRaysShader)
    this.composer.addPass(this.godRays)
    this.composer.addPass(new UnrealBloomPass(new Vector2(1, 1), 0.3, 0.45, 1.6))
    this.composer.addPass(new OutputPass())
  }

  build (colliders, floors) {
    const add = object => this.scene.add(object)
    add(createGround())
    add(createSun())
    add(createEnds())
    add(createSpace())
    add(createCorn())

    // Places a structure on the map; its colliders move with it
    const settle = ({ group, walls, rotor }, x, z) => {
      mergeStatic(group, rotor ? [rotor] : [])
      if (rotor) mergeStatic(rotor)
      bend(x, 0, z, group.position)
      group.rotation.z = x / RADIUS
      add(group)
      for (const [x0, x1, z0, z1, ...range] of walls) colliders.push([x + x0, x + x1, z + z0, z + z1, ...range])
    }
    const house = createHouse()
    settle(house, HOUSE.x, HOUSE.z)
    floors.push(...house.floors)
    settle(createBarn(), BARN.x, BARN.z)
    this.windmill = createWindmill()
    settle(this.windmill, -13, 17)
    settle(createTruck(), 11, -12)
    settle(createFence(), 0, 0)
    settle(createMailbox(), 5.2, -16.8)

    const trees = createTrees()
    this.trees = trees
    add(trees.mesh)
    for (const [x, z] of trees.places) colliders.push([x - 0.3, x + 0.3, z - 0.3, z + 0.3])
    const villages = createVillages()
    add(villages.mesh)
    for (const [x, z, , scale] of villages.places) {
      colliders.push([x - 4.5 * scale, x + 4.5 * scale, z - 3.5 * scale, z + 3.5 * scale, 0, 9])
    }

    const middle = ([x, z, width, depth]) => [x + width / 2, z + depth / 2]
    settle(createHospital(), ...middle(HOSPITAL))
    settle(createHangar(), ...middle(HANGAR))
    const field = createBallField()
    const center = middle(BASEBALL)
    settle(field, ...center)
    const canals = createCanals()
    add(canals.group)
    colliders.push(...canals.walls)

    // The farm is now a museum, with the robot keeping watch by the gate
    settle(createSign(['Музей: ферма Купера', 'Станция у Сатурна']), -4.5, -17.2)
    settle(createRobot(), 3.4, -8.6)
    settle(createSign(['← Больница', 'Стадион → · Ангар: прямо и на юг'], 2.2), -10, -18.5)

    this.ball = new BallGame(this.scene, [center[0] + field.home[0], center[1] + field.home[1]])
    settle(createSign(['Нажмите E', 'удар по мячу'], 1.8), this.ball.home[0] - 2, this.ball.home[1] - 2)
    // The house whose window the ball finds, high up the side of the world
    const [wx, wz] = this.ball.target
    const faraway = new Mesh(cottageGeometry(0xd8d2c2, 0x6e342a, 2), new MeshStandardMaterial({ vertexColors: true, side: 2 }))
    bend(wx, 0, wz + 3.9, faraway.position)
    faraway.rotation.z = wx / RADIUS
    add(faraway)

    this.people = new People(this.scene)

    loadModels(this.scene, colliders)

    this.grass = new Grass()
    add(this.grass.mesh)

    // The one shadow casting light follows the walker, shining from overhead
    this.light = new DirectionalLight(0xffdca6, 3.2)
    this.light.castShadow = true
    this.light.shadow.mapSize.set(1536, 1536)
    Object.assign(this.light.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 160 })
    this.light.shadow.bias = -0.0004
    this.light.shadow.normalBias = 0.05
    add(this.light)
    add(this.light.target)
  }

  enter () {
    this.walker.reset()
    this.walker.enable()
    this.ambience.start()
    this.batting = event => {
      if (event.code !== 'KeyE' || event.repeat || !this.ball.near(this.walker.x, this.walker.z)) return
      if (this.ball.hit()) {
        this.ambience.bat()
        this.say('Смотрите вверх: мяч летит по кривой из-за вращения станции')
      }
    }
    window.addEventListener('keydown', this.batting)
  }

  exit () {
    this.walker.disable()
    this.ambience.stop()
    window.removeEventListener('keydown', this.batting)
    this.say('')
  }

  say (text) {
    if (!this.message) {
      this.message = document.createElement('div')
      this.message.id = 'station-message'
      document.body.appendChild(this.message)
    }
    this.message.textContent = text
    clearTimeout(this.messageTimer)
    this.messageTimer = setTimeout(() => { this.message.textContent = '' }, 7000)
  }

  // Occlusion is left out below the highest quality setting
  setSize (width, height, pixelSize = 1) {
    this.occlusion.enabled = pixelSize === 1
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.occlusion.setCamera(this.camera)
    this.composer.setSize(width, height)
  }

  update (delta) {
    const { walker } = this
    walker.update(delta)
    walker.place(this.camera)
    this.footsteps(delta)
    this.people.update(delta, this.camera.position)
    if (this.ball.update(delta)) {
      this.ambience.glass()
      this.say('Дзынь! Мяч разбил окно в доме на другой стороне мира')
    }
    wind.value += delta
    this.windmill.rotor.rotation.z += delta * 2.2
    this.grass.update(wrap(walker.x), walker.z)
    this.trees.update(this.camera.position)

    // Late afternoon angle: from overhead, leaning along and around the axis
    bend(walker.x, 0, walker.z, this.light.target.position)
    bend(walker.x + 26, 46, walker.z - 34, this.light.position)
  }

  // A step sounds for every stride actually covered on a floor
  footsteps () {
    const { walker } = this
    const moved = this.last ? Math.hypot(walker.x - this.last[0], walker.z - this.last[1]) : 0
    this.last = [walker.x, walker.z]
    if (walker.flying || moved > 3) return
    this.stride += moved
    if (this.stride > 0.8) {
      this.stride = 0
      this.ambience.step(walker.y > 0.2)
    }
  }

  render () {
    const { renderer } = this
    const previous = renderer.outputColorSpace
    renderer.outputColorSpace = SRGBColorSpace
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.3
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap

    // Shafts stream from the bright window at the far end, when it is in view
    const sun = new Vector3(0, 0, LENGTH / 2 + 68).project(this.camera)
    const ahead = sun.z < 1
    this.godRays.uniforms.sun.value.set(sun.x / 2 + 0.5, sun.y / 2 + 0.5)
    this.godRays.uniforms.strength.value = ahead ? Math.max(0, 1 - Math.hypot(sun.x, sun.y) / 2.2) * 0.7 : 0

    this.composer.render()

    renderer.outputColorSpace = previous
    renderer.toneMapping = NoToneMapping
    renderer.toneMappingExposure = 1
  }

}
