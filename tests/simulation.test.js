import { aimPoint, autoSpeed } from '../src/journey/autopilot.js'
import PlanetStory from '../src/journey/PlanetStory.js'
import { PLACES, heightAt } from '../src/journey/terrain.js'
import Mission from '../src/tesseract/Mission.js'
import { airTime, flight, thrown } from '../src/station/ballistics.js'
import Walker from '../src/station/Walker.js'
import { describe, it, expect, beforeEach } from 'vitest'
import { Vector3 } from 'three'

import { config, teleportTargets } from '../src/config.js'
import Player from '../src/Player.js'
import Teleporter from '../src/Teleporter.js'
import KeyboardControls from '../src/controls/KeyboardControls.js'
import TouchControls from '../src/controls/TouchControls.js'
import { clampZoom, MIN_ZOOM, MAX_ZOOM } from '../src/utils.js'
import SolarSystem from '../src/solar/SolarSystem.js'
import { AU_KM, KM_PER_UNIT } from '../src/solar/bodies.js'
import { collide } from '../src/Navigation.js'

describe('clampZoom', () => {
  it('keeps zoom within limits', () => {
    expect(clampZoom(0)).toBe(MIN_ZOOM)
    expect(clampZoom(1000)).toBe(MAX_ZOOM)
    expect(clampZoom(2)).toBe(2)
  })
})

describe('Player', () => {
  const { position, radius } = config.wormhole

  it('switches galaxy and exits on the far side when flying into the wormhole', () => {
    const player = new Player(config.wormhole)
    player.object.position.copy(position).add(new Vector3(0, 0, radius + 0.05))
    player.velocity.set(0, 0, -1)

    player.step(0.1)

    expect(player.galaxy).toBe(1)
    expect(player.object.position.z).toBeLessThan(position.z)
    expect(player.object.position.distanceTo(position)).toBeGreaterThanOrEqual(radius)
  })

  it('stays in the same galaxy when flying clear of it', () => {
    const player = new Player(config.wormhole)
    player.velocity.set(1, 0, 0)

    player.step(0.1)

    expect(player.galaxy).toBe(0)
  })
})

describe('Teleporter', () => {
  it('visits every target in order and wraps around', () => {
    const player = new Player(config.wormhole)
    const teleporter = new Teleporter(player, config.wormhole.position)
    teleportTargets.forEach(target => teleporter.addTarget(target))
    teleporter.teleportTo(teleportTargets[0])

    for (const i of [1, 2, 3, 0]) {
      teleporter.teleportNext()
      expect(player.object.position).toEqual(teleportTargets[i].position)
      expect(player.galaxy).toBe(teleportTargets[i].galaxy)
    }
  })
})

describe('controls', () => {
  let element

  beforeEach(() => {
    globalThis.window = new EventTarget()
    element = Object.assign(new EventTarget(), {
      setAttribute () {},
      focus () {},
      offsetWidth: 100,
      offsetHeight: 100,
      offsetLeft: 0,
      offsetTop: 0
    })
  })

  const fire = (target, type, props) =>
    target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props))

  const keyboard = () => {
    const controls = new KeyboardControls(new Player(config.wormhole), element)
    controls.enable()
    return controls
  }

  it('releases held keys when the window loses focus', () => {
    const controls = keyboard()
    fire(window, 'keydown', { code: 'KeyW' })
    expect(controls.moveVector.z).toBe(-1)

    fire(window, 'blur')

    expect(controls.moveVector.z).toBe(0)
  })

  it('ignores browser shortcuts', () => {
    const controls = keyboard()

    fire(window, 'keydown', { code: 'KeyR', ctrlKey: true })

    expect(controls.moveVector.y).toBe(0)
  })

  it('does not get stuck looking after an unmatched mouse release', () => {
    const controls = keyboard()
    controls.dragToLook = true

    fire(window, 'mouseup', { button: 0 })
    fire(element, 'mousemove', { pageX: 0, pageY: 0 })

    expect(controls.rotationVector.length()).toBe(0)
  })

  it('stops moving when a touch is cancelled', () => {
    window.innerWidth = window.innerHeight = 100
    const controls = new TouchControls(new Player(config.wormhole), element)
    controls.enable()
    fire(element, 'touchstart', { touches: [{ pageX: 50, pageY: 50 }] })
    expect(controls.velocity.length()).toBeGreaterThan(0)

    fire(element, 'touchcancel', { touches: [] })

    expect(controls.velocity.length()).toBe(0)
  })
})

describe('solar system', () => {
  const system = new SolarSystem(Date.UTC(2000, 0, 1, 12))
  const au = body => body.position.distanceTo(system.bodies[0].position) * KM_PER_UNIT / AU_KM

  it('puts the eight planets in order at their real distances', () => {
    const distances = system.bodies.slice(1).map(au)

    expect(distances).toHaveLength(8)
    expect(distances).toEqual([...distances].sort((a, b) => a - b))
    expect(distances[2]).toBeCloseTo(0.983, 2) // Earth is at perihelion in early January
    expect(distances[7]).toBeCloseTo(30.1, 0)
  })

  it('keeps real relative sizes', () => {
    const [sun, , , earth] = system.bodies
    expect(sun.radius / earth.radius).toBeCloseTo(109.2, 0)
  })

  it('keeps the player outside planets', () => {
    const earth = system.bodies[3]
    const position = earth.position.clone()
    position.x += earth.radius / 2

    collide(position, system.bodies)

    expect(position.distanceTo(earth.position)).toBeGreaterThan(earth.radius)
  })
})

describe('walking in the station', () => {
  const house = [-6, 6, -4.5, -4.25]

  it('pulls a jumper back to the ground', () => {
    const walker = new Walker({}, [], [])
    walker.keys.add('Space')
    walker.update(0.1)
    expect(walker.y).toBeGreaterThan(0)
    walker.keys.clear()
    for (let i = 0; i < 40; i++) walker.update(0.05)
    expect(walker.y).toBe(0)
  })

  it('does not walk through walls', () => {
    const walker = new Walker({}, [house], [])
    Object.assign(walker, { x: 3, z: -8 })
    walker.keys.add('KeyW')
    for (let i = 0; i < 100; i++) walker.update(0.05)
    expect(walker.z).toBeLessThan(-4.5)
  })

  it('climbs stairs to the floor above', () => {
    const floors = [
      [-2, 2, 3, 4, x => 0.4 + (x + 2) / 4 * 3],
      [1.9, 6, -4, 4, 3.4]
    ]
    const walker = new Walker({}, [], floors)
    Object.assign(walker, { x: -1.9, y: 0.4, z: 3.5, yaw: -Math.PI / 2 })
    walker.keys.add('KeyW')
    for (let i = 0; i < 30; i++) walker.update(0.05)
    expect(walker.y).toBeCloseTo(3.4)
  })

  it('does not stand on the floor above from below', () => {
    const walker = new Walker({}, [], [[-1, 1, -1, 1, 3.4]])
    expect(walker.floorAt(0, 0, 0.4)).toBe(0)
  })
})

describe('flight in the spinning habitat', () => {
  it('brings a gentle toss down about as under normal gravity', () => {
    const top = thrown(0, 1, 5, 0, 5 / 9.81)
    expect(top.y).toBeCloseTo(1 + 25 / (2 * 9.81), 1)
  })

  it('bends a hard hit sideways and lands it on the floor', () => {
    const t = airTime(1, 60, 0)
    const end = flight(0, 1, 60, 0, t)
    expect(end.y).toBeCloseTo(0, 6)
    expect(Math.abs(end.x)).toBeGreaterThan(100)
  })
})

describe('the tesseract mission', () => {
  const atSignal = () => {
    const mission = new Mission()
    mission.approach(3)
    for (const room of ['a', 'b', 'c']) mission.push(room)
    return mission
  }

  it('counts each room once', () => {
    const mission = new Mission()
    expect(mission.push('a')).toBe('early')
    mission.approach(3)
    mission.push('a')
    expect(mission.push('a')).toBe('same')
    expect(mission.stage).toBe('books')
  })

  it('opens only for the whole word', () => {
    const mission = atSignal()
    const hold = { '.': 0.1, '-': 0.5 }
    expect(mission.tap(hold['-'])).toBe('wrong')
    for (const symbol of '...-.-') mission.tap(hold[symbol])
    expect(mission.stage).toBe('signal')
    expect(mission.letter).toBe(3)
    for (const symbol of '-.--') mission.tap(hold[symbol])
    expect(mission.stage).toBe('done')
  })
})


describe('the story on Pristan', () => {
  it('goes through its places in order', () => {
    const story = new PlanetStory()
    expect(story.act(...PLACES.grave)).toBe('nothing')
    expect(story.act(...PLACES.fire)).toBe('done')
    expect(story.act(...PLACES.grave)).toBe('done')
    expect(story.act(...PLACES.rift)).toBe('remember')
    story.remembered()
    expect(story.act(...PLACES.fire)).toBe('done')
    expect(story.done).toBe(true)
  })

  it('keeps the camp on level ground', () => {
    for (const [x, z] of Object.values(PLACES)) expect(Math.abs(heightAt(x, z) - 2)).toBeLessThan(0.2)
  })
})

describe('the autopilot', () => {
  it('flies through the wormhole once and on to Pristan', () => {
    const player = new Player(config.wormhole)
    player.object.position.copy(teleportTargets[teleportTargets.length - 1].position)
    let crossings = 0
    for (let i = 0; i < 3000 && !(player.galaxy === 1 && player.object.position.distanceTo(config.planet.position) < 1.2); i++) {
      const goal = player.galaxy === 0 ? config.wormhole.position : config.planet.position
      const aim = player.galaxy === 0 ? goal : aimPoint(player.object.position, goal, config.wormhole.position)
      player.lookAt(aim)
      const speed = autoSpeed(player.object.position, goal, config.wormhole.position)
      player.velocity.copy(aim).sub(player.object.position).setLength(speed)
      const before = player.galaxy
      player.step(0.1)
      if (before !== player.galaxy) crossings++
    }
    expect(crossings).toBe(1)
    expect(player.object.position.distanceTo(config.planet.position)).toBeLessThan(1.2)
  })
})
