// The route from the station to Pristan: boarding, take off, the flight
// through the wormhole, landing and what follows, with the panel that guides
import { Vector3 } from 'three'

import { config, teleportTargets } from '../config.js'
import { HANGAR, wrap } from '../station/layout.js'
import { PASSAGE_SECONDS } from '../worlds.js'
import { aimPoint, autoSpeed } from './autopilot.js'

const HANGAR_X = HANGAR[0] + HANGAR[2] / 2
const HANGAR_Z = HANGAR[1] + HANGAR[3] / 2
// The two shuttles stand either side of the middle of the hangar
const SHIPS = [HANGAR_X - 11, HANGAR_X + 11]
const ORBIT = 1.2

const LINES = {
  launch: [[0, 'Стриж: Шлюз закрыт. Отстыковка.'], [4, 'Жук: Идём по причальному туннелю. Держись.'], [8, 'Стриж: Ворота открыты. Свободный полёт.']],
  landing: [[0, 'Жук: Начинаю спуск на Пристань.'], [4.5, 'Стриж: Вход в атмосферу. Обшивка нагревается.'], [8, 'Жук: Облака. Ещё немного…']]
}

export default class Journey {

  // game is the simulation: player, renderer, enterWorld and darken are used
  constructor (game) {
    this.game = game
    this.flying = false
    this.autopilot = false
    this.time = 0
    this.world = null

    const get = id => document.getElementById(id)
    this.panel = get('quest')
    this.task = this.panel.querySelector('.task')
    this.note = this.panel.querySelector('.note')
    this.button = get('quest-action')
    this.cockpit = get('cockpit')
    this.marker = get('marker')

    this.button.addEventListener('click', () => {
      this.button.blur()
      this.action?.()
    })
    document.addEventListener('keydown', event => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      // E is handled by the planet itself
      const wanted = this.game.player.world === 'station' ? ['KeyE', 'KeyH'] : ['KeyH']
      if (wanted.includes(event.code) && event.code === this.key) this.action?.()
    })

    // Steers after the controls, so that it has the last word
    game.player.addController({ update: () => this.steer() })
  }

  // Leaving by the teleport menu ends the flight
  abort () {
    this.flying = false
    this.autopilot = false
  }

  show (task, note, button, key, action) {
    this.panel.hidden = false
    document.body.classList.add('questing')
    if (this.task.textContent !== task) this.task.textContent = task
    if (this.note.textContent !== note) this.note.textContent = note
    this.button.hidden = !button
    if (button && this.button.textContent !== button) this.button.textContent = button
    this.key = key
    this.action = action
  }

  hide () {
    this.panel.hidden = true
    document.body.classList.remove('questing')
    this.action = null
  }

  update (delta) {
    const { game } = this
    const { world } = game.player
    if (world !== this.world) {
      this.world = world
      this.time = 0
    }
    this.time += delta
    this.cockpit.hidden = !(world === 'launch' || world === 'landing' || (world === 'space' && this.flying))
    this.marker.hidden = true

    if (world === 'station') this.atStation()
    else if (world === 'launch' || world === 'landing') this.passage(world)
    else if (world === 'space' && this.flying) this.inFlight()
    else if (world === 'planet') this.onPlanet()
    else this.hide()
  }

  atStation () {
    this.abort()
    const { walker } = this.game.renderer.station()
    const near = SHIPS.some(x => Math.hypot(wrap(walker.x - x), walker.z - HANGAR_Z) < 10) && walker.y < 3
    const distance = Math.round(Math.hypot(wrap(walker.x - HANGAR_X), walker.z - HANGAR_Z))

    if (near) {
      this.show('Корабль «Стриж» готов к вылету.', 'Жук уже на борту и ждёт тебя.', 'Сесть в корабль (E)', 'KeyE', () => this.board())
    }
    else if (distance > 90) {
      this.show(`Задание: долети до ангара и садись в «Стриж». До ангара ${distance} м.`,
        'Пешком по дороге на юг, G — полёт. Или вызови шаттл.', 'Шаттл к ангару (H)', 'KeyH', () => this.ride())
    }
    else {
      this.show('Задание: подойди к одному из кораблей в ангаре.', '', '', null, null)
    }
  }

  ride () {
    const { walker } = this.game.renderer.station()
    Object.assign(walker, { x: HANGAR_X, z: HANGAR_Z + 40, y: 0, yaw: 0, pitch: 0.05, flying: false })
    this.game.fadeIn()
  }

  board () {
    this.game.enterWorld('launch')
    this.game.fadeIn()
  }

  passage (world) {
    const progress = Math.min(1, this.time / PASSAGE_SECONDS)
    document.getElementById('info').hidden = true
    this.game.renderer.fallProgress = progress
    this.show(world === 'launch' ? 'Взлёт' : 'Посадка', LINES[world].filter(([at]) => at <= this.time).pop()[1], '', null, null)
    if (progress < 1) return

    if (world === 'launch') {
      this.depart()
    }
    else {
      this.game.enterWorld('planet')
      this.game.fadeIn()
    }
  }

  // Out in space by Saturn, the wormhole ahead
  depart () {
    const { game } = this
    game.teleporter.teleportTo(teleportTargets[teleportTargets.length - 1])
    this.flying = true
    document.getElementById('info').hidden = false
    this.autopilot = false
    game.fadeIn()
  }

  get target () {
    return this.game.player.galaxy === 0 ? config.wormhole.position : config.planet.position
  }

  inFlight () {
    const { player } = this.game
    const distance = player.object.position.distanceTo(this.target)

    if (player.galaxy === 1 && distance < ORBIT) {
      this.abort()
      this.game.enterWorld('landing')
      return
    }

    const first = player.galaxy === 0
    this.show(
      first ? 'Задание: пролети сквозь червоточину у Сатурна.' : 'Задание: долети до планеты Пристань.',
      this.autopilot ? 'Автопилот ведёт корабль.' : 'Лети на метку сам (WASD, мышь) или включи автопилот.',
      this.autopilot ? 'Выключить автопилот (H)' : 'Автопилот (H)', 'KeyH',
      () => { this.autopilot = !this.autopilot })
    this.point(this.target, player.eyes, first ? 'червоточина' : 'Пристань')
  }

  // Called every time the player moves
  steer () {
    const { player } = this.game
    if (!this.flying || !this.autopilot || player.world !== 'space') return

    const { wormhole } = config
    const { position } = player.object
    const aim = player.galaxy === 0 ? this.target : aimPoint(position, this.target, wormhole.position)
    player.lookAt(aim)
    const speed = autoSpeed(position, this.target, wormhole.position)
    player.velocity.copy(aim).sub(position).setLength(speed)
  }

  onPlanet () {
    const planet = this.game.renderer.planet()
    const { story } = planet
    const distance = Math.round(story.distance(planet.x, planet.z))
    const prompt = planet.prompt
    const task = story.done || planet.remembering !== null ? story.task : `${story.task} (${distance} м)`
    this.show(planet.remembering === null ? task : 'Разлом памяти', planet.line, prompt, null, () => planet.act())

    if (story.target && planet.remembering === null) {
      const [x, z] = story.target
      this.point(new Vector3(x, planet.y + 2, z), planet.camera, `${distance} м`)
    }
  }

  // A mark over the place to head for, held at the screen edge when behind
  point (target, camera, label) {
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    const seen = target.clone().applyMatrix4(camera.matrixWorldInverse)
    const behind = seen.z > 0
    seen.applyMatrix4(camera.projectionMatrix)
    let { x, y } = seen
    if (behind) {
      x = x > 0 ? -1 : 1
      y = 0
    }
    const clamp = value => Math.max(-0.92, Math.min(0.92, value))
    this.marker.hidden = false
    this.marker.style.left = `${(clamp(x) + 1) * 50}%`
    this.marker.style.top = `${(1 - clamp(y)) * 50}%`
    this.marker.textContent = `◇ ${label}`
  }

}
