import { Timer, Vector3 } from 'three'

import { config, teleportTargets } from './config.js'
import Player from './Player.js'
import KeyboardControls from './controls/KeyboardControls.js'
import MobileDeviceControls from './controls/MobileDeviceControls.js'
import ControlsManager from './controls/ControlsManager.js'
import SimulationRenderer from './SimulationRenderer.js'
import Teleporter from './Teleporter.js'
import SolarSystem from './solar/SolarSystem.js'
import { KM_PER_UNIT } from './solar/bodies.js'
import Labels from './Labels.js'
import Panel from './Panel.js'
import Music from './Music.js'
import Journey from './journey/Journey.js'
import TesseractGame from './tesseract/TesseractGame.js'
import { FALL_SECONDS, ESCAPE_SECONDS, WORLDS } from './worlds.js'
import { collide, cruiseSpeed, distanceToNearest, formatDistance, viewpoint } from './Navigation.js'

// Longest time step, so a stalled tab or slow load doesn't make the player jump
const MAX_DELTA = 0.1

export default class Simulation {

  constructor (ui) {
    this.ui = ui
    this.ready = false

    this.solarSystem = new SolarSystem()

    this.initPlayer()
    this.initTeleporter()
    this.initRenderer()
    this.initControls()
    this.initInterface()
    this.journey = new Journey(this)
  }

  initPlayer () {
    this.player = new Player(config.wormhole)
    this.player.object.position.copy(teleportTargets[teleportTargets.length - 1].position)
    this.player.lookAt(config.wormhole.position)
  }

  initTeleporter () {
    this.teleporter = new Teleporter(this.player, config.wormhole.position)
    teleportTargets.forEach(target => this.teleporter.addTarget(target))

    this.ui.onTeleportClick = () => this.teleporter.teleportNext()

    document.addEventListener('keydown', e => {
      if (e.code === 'KeyT' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        this.teleporter.teleportNext()
      }
    })
  }

  initRenderer () {
    this.renderer = new SimulationRenderer(config, this.player, this.solarSystem)
    this.renderer.onTexturesLoaded = () => {
      this.ui.removeLoadingScreen()
      this.ready = true
    }
    this.renderer.onTextureError = path => this.ui.showLoadError(path)

    this.container = document.getElementById('container')
    this.container.appendChild(this.renderer.domElement)

    this.ui.onPixelSizeChange = pixelSize => this.renderer.setPixelSize(pixelSize)

    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight)
    })

    let pixelSize = this.ui.getSelectedPixelSize()
    if (!pixelSize) {
      pixelSize = this.getSuggestedPixelSize()
      this.ui.setPixelSize(pixelSize)
    }

    this.renderer.setSize(window.innerWidth, window.innerHeight, pixelSize)

    // passive: false, otherwise browsers ignore preventDefault on window wheel listeners
    window.addEventListener('wheel', e => {
      // Leave ctrl + wheel (browser zoom) alone
      if (e.ctrlKey || e.deltaY === 0) {
        return
      }
      e.preventDefault()

      const factor = e.deltaY < 0 ? 1.06 : 1 / 1.06
      this.renderer.setZoom(this.renderer.zoom * factor)
    }, { passive: false })
  }

  initControls () {
    this.keyboardControls = new KeyboardControls(this.player, this.container)
    this.keyboardControls.movementSpeed = 1
    this.keyboardControls.rollSpeed = Math.PI / 3

    // Look around by dragging, so the view stays still while using the panels
    this.keyboardControls.dragToLook = true

    this.mobileDeviceControls = new MobileDeviceControls(this.player, this.container)

    this.controlsManager = new ControlsManager(this.keyboardControls, this.mobileDeviceControls, this.ui)
    this.controlsManager.onChange = device => {
      if (device !== 'mobile') {
        return
      }

      // The player will probably not be looking with their device in the right direction, so fix that
      requestAnimationFrame(() => {
        this.player.object.quaternion.multiply(this.player.eyes.quaternion.clone().invert())
      })
    }

    this.controlsManager.start()

    this.player.addController(this.keyboardControls)
    this.player.addController(this.mobileDeviceControls)
  }

  initInterface () {
    this.speedFactor = 1
    this.hud = document.getElementById('hud')

    this.labels = new Labels(document.getElementById('labels'), this.solarSystem.bodies, i => this.visit(i))

    this.music = new Music()
    const musicButton = document.getElementById('music')
    const showMusic = () => { musicButton.textContent = `♪ Музыка: ${this.music.playing ? 'вкл' : 'выкл'}` }
    musicButton.addEventListener('click', () => {
      this.music.toggle()
      showMusic()
      musicButton.blur()
    })
    const musicFile = document.getElementById('music-file')
    musicFile.addEventListener('change', () => {
      if (musicFile.files[0]) {
        this.music.useFile(musicFile.files[0])
        showMusic()
      }
      musicFile.blur()
    })

    this.panel = new Panel(document.getElementById('panel'), {
      contrast: value => { this.container.style.filter = `contrast(${value}) saturate(1.08)` },
      volume: value => this.music.setVolume(value),
      exposure: value => { this.renderer.uniforms.exposure.value = value },
      bloom: value => this.renderer.setBloom(value),
      stars: value => { this.renderer.uniforms.starAmount.value = value },
      speed: value => { this.speedFactor = 10 ** value },
      time: value => { this.solarSystem.timeScale = value },
      labels: value => { this.labels.visible = value }
    })

    const destinations = document.getElementById('destinations')
    destinations.addEventListener('change', () => {
      this.travel(destinations.value)
      destinations.value = ''
      destinations.blur()
    })

    // Stays hidden: the way out of the tesseract is earned, see TesseractGame
    this.exitButton = document.getElementById('leave-tesseract')
    this.veil = document.getElementById('veil')
    this.tesseract = new TesseractGame(this.player, this.renderer.uniforms, () => this.startEscape())

    document.addEventListener('keydown', e => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return

      const digit = /^(Digit|Numpad)(\d)$/.exec(e.code)
      if (digit) {
        // 0 is the Sun, 1-8 the planets, 9 the wormhole
        this.visit(Number(digit[2]))
      }
      else if (e.code === 'Equal' || e.code === 'NumpadAdd') {
        this.panel.set('speed', this.panel.get('speed') + 0.25)
      }
      else if (e.code === 'Minus' || e.code === 'NumpadSubtract') {
        this.panel.set('speed', this.panel.get('speed') - 0.25)
      }
    })
  }

  // value: body index, 'wormhole', 'gargantua', or the name of a world
  travel (value) {
    this.journey.abort()
    if (WORLDS[value]) {
      this.enterWorld(value)
    }
    else if (value === 'wormhole') {
      this.visit(this.solarSystem.bodies.length)
    }
    else if (value === 'gargantua') {
      this.teleporter.teleportTo(teleportTargets[0])
    }
    else if (value !== '') {
      this.visit(Number(value))
    }
  }

  enterWorld (name) {
    const world = WORLDS[name]

    this.player.world = name
    this.player.object.position.copy(world.start)
    this.player.lookAt(world.lookAt)
    this.player.object.updateMatrixWorld(true)
    this.fallTime = 0
    this.renderer.fallProgress = 0
    this.arrival = 0
    this.darken(0)
    this.syncStation()
    this.syncTesseract()
    this.hud.textContent = world.info
  }

  // Walking has its own controls; hand them over on the way in and out
  syncStation () {
    const { world } = this.player
    const walking = world === 'station' || world === 'planet' ? world : null
    if (walking === (this.walking || null)) return
    if (this.walking) this.renderer[this.walking]().exit()
    this.walking = walking
    // The flying controls in the help text do not apply on foot
    document.getElementById('info').hidden = !!walking

    if (walking) {
      this.keyboardControls.disable()
      this.renderer[walking]().enter()
    }
    else {
      this.keyboardControls.enable()
    }
  }

  syncTesseract () {
    const inside = this.player.world === 'tesseract'
    if (inside === !!this.solving) return
    this.solving = inside
    this.escaping = null
    this.renderer.uniforms.collapse.value = 0
    if (inside) this.tesseract.start()
    else this.tesseract.stop()
    // The flying help is replaced by the mission text
    document.getElementById('info').hidden = inside || !!this.walking
  }

  startEscape () {
    this.escaping ??= 0
  }

  // Black at the edges of the journeys, fading in on arrival
  darken (amount) {
    this.veil.style.opacity = Math.max(0, Math.min(1, amount))
  }

  // Come out of the dark
  fadeIn () {
    this.arrival = 2.5
    this.darken(1)
  }

  updateWorld (delta) {
    if (this.walking) {
      if (this.arrival > 0) {
        this.arrival -= delta
        this.darken(this.arrival / 2.5)
      }
      this.renderer[this.walking]().update(delta)
      return
    }
    const world = WORLDS[this.player.world]

    this.keyboardControls.movementSpeed = world.speed * this.speedFactor
    this.player.update(delta)
    world.constrain?.(this.player.object.position)
    this.player.object.updateMatrixWorld(true)

    if (this.arrival > 0) {
      this.arrival -= delta
      this.darken(this.arrival / 2.5)
    }

    if (this.player.world === 'tesseract') {
      this.tesseract.update(delta)
      if (this.escaping !== null) {
        this.escaping += delta
        const progress = Math.min(1, this.escaping / ESCAPE_SECONDS)
        this.renderer.uniforms.collapse.value = progress
        this.darken((progress - 0.9) * 10)
        if (progress === 1) {
          this.enterWorld('station')
          this.arrival = 2.5
        }
      }
    }

    if (this.player.world === 'fall') {
      this.fallTime += delta
      this.darken((this.fallTime / FALL_SECONDS - 0.93) * 16)
      const lines = [
        [0, 'Гаргантюа. Тяга растёт…'],
        [3.5, 'TARS: Пересекаем горизонт событий.'],
        [6.5, 'TARS: Корабль разрушается. Катапультируйся!'],
        [10.5, '…'],
        [12, 'Где-то впереди — свет.']
      ]
      this.hud.textContent = lines.filter(([at]) => at <= this.fallTime).pop()[1]
      this.renderer.fallProgress = Math.min(1, this.fallTime / FALL_SECONDS)
      if (this.fallTime >= FALL_SECONDS) {
        this.enterWorld('tesseract')
        this.arrival = 2.5
      }
    }
  }

  visit (index) {
    this.player.world = 'space'
    this.syncTesseract()
    this.arrival = 0
    this.darken(0)

    const body = this.solarSystem.bodies[index]

    if (!body) {
      this.teleporter.teleportTo(teleportTargets[teleportTargets.length - 1])
      return
    }

    this.player.object.position.copy(viewpoint(body, this.solarSystem.bodies[0]))
    this.player.galaxy = 0
    this.player.lookAt(body.position)
  }

  update (delta) {
    this.syncStation()
    this.syncTesseract()
    this.journey.update(delta)
    // The journey may just have moved us on
    this.syncStation()
    if (this.player.world !== 'space') {
      this.updateWorld(delta)
      return
    }

    const position = this.player.object.position

    // Close to a moving body, travel along with it
    const near = this.player.galaxy === 0 ? this.solarSystem.nearest(position) : null
    const follow = near && near.altitude < near.body.radius * 100 ? near.body : null
    const before = follow ? follow.position.clone() : new Vector3()

    this.solarSystem.update(delta)
    if (follow) {
      position.add(follow.position.clone().sub(before))
    }

    const distance = distanceToNearest(this.player, config, this.solarSystem)
    this.keyboardControls.movementSpeed = cruiseSpeed(distance) * this.speedFactor

    this.player.update(delta)

    if (this.player.galaxy === 0) {
      collide(position, this.solarSystem.bodies)
      this.player.object.updateMatrixWorld(true)
    }

    // Crossing Gargantua's horizon
    const { blackhole } = config
    if (this.player.galaxy === 1 && position.distanceTo(blackhole.position) < blackhole.radius * 1.2) {
      this.enterWorld('fall')
      return
    }

    this.updateHud(delta)
  }

  updateHud (delta) {
    if (this.arrival > 0) {
      this.arrival -= delta
      this.darken(this.arrival / 2.5)
    }
    this.hudAge = (this.hudAge || 0) + delta
    if (this.hudAge < 0.2) return
    this.hudAge = 0

    let text = 'Другая галактика: Гаргантюа'
    if (this.player.galaxy === 0) {
      const { body, altitude } = this.solarSystem.nearest(this.player.object.position)
      const date = new Date(this.solarSystem.time).toLocaleDateString('ru-RU')
      text = `${body.name}: высота ${formatDistance(Math.max(0, altitude))}\n${body.facts}\n` +
        `Дата ${date} · крейсерская скорость ${Math.round(this.keyboardControls.movementSpeed * KM_PER_UNIT).toLocaleString('ru-RU')} км/с`
    }
    this.hud.textContent = text
  }

  start () {
    const timer = new Timer()

    this.renderer.setAnimationLoop(timestamp => {
      timer.update(timestamp)

      if (this.ready) {
        this.update(Math.min(MAX_DELTA, Math.max(0.001, timer.getDelta())))
      }

      this.renderer.render()
      this.labels.update(this.player, window.innerWidth, window.innerHeight)
    })
  }

  getSuggestedPixelSize () {
    const pixelCount = window.innerWidth * window.innerHeight
    let pixelSize = 4
    while (pixelSize > 1 && pixelCount / (pixelSize * pixelSize) < 512 * 512) {
      pixelSize /= 2
    }
    return pixelSize
  }

}
