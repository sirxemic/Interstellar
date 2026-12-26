import { Euler, Quaternion, Vector3 } from 'three'

import { LENGTH, RADIUS, bend, wrap } from './layout.js'

const EYE = 1.7
const GRAVITY = 9.8 // spin of the cylinder, felt as gravity towards the ground
const BODY = 0.3
const STEP = 0.45 // highest ledge that can be walked onto

// Walking (or flying) on the inside of the cylinder, in flat map coordinates
export default class Walker {

  constructor (element, colliders, floors) {
    this.element = element
    this.colliders = colliders
    this.floors = floors
    this.keys = new Set()
    this.flying = false

    this.keyDown = event => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.code === 'KeyG' && !event.repeat) this.flying = !this.flying
      if (event.code === 'Space') event.preventDefault()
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

    this.reset()
  }

  reset () {
    // In front of the farmhouse, looking at the porch
    this.x = 1.5
    this.y = 0
    this.z = -24
    this.yaw = Math.PI
    this.pitch = 0.08
    this.fall = 0
    this.flying = false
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

  enable () {
    this.listeners('addEventListener')
  }

  disable () {
    this.listeners('removeEventListener')
    this.release()
  }

  // Floors are [x0, x1, z0, z1, height], where height may depend on x (stairs).
  // The one underfoot is the highest that is not above knee height
  floorAt (x, z, feet = this.y) {
    let best = 0
    for (const [x0, x1, z0, z1, height] of this.floors) {
      if (x <= x0 || x >= x1 || z <= z0 || z >= z1) continue
      const level = typeof height === 'function' ? height(x) : height
      if (level > best && level <= feet + STEP) best = level
    }
    return best
  }

  blocked (x, z) {
    const around = wrap(x)
    // Colliders may be limited to a range of heights, one storey for instance
    return this.colliders.some(([x0, x1, z0, z1, bottom = -Infinity, top = Infinity]) =>
      around > x0 - BODY && around < x1 + BODY && z > z0 - BODY && z < z1 + BODY &&
      this.y < top - STEP && this.y + EYE > bottom)
  }

  update (delta) {
    const down = (...codes) => codes.some(code => this.keys.has(code)) ? 1 : 0
    const forward = Math.max(down('KeyW', 'ArrowUp'), this.drag?.walk ? 1 : 0) - down('KeyS', 'ArrowDown')
    const side = down('KeyD') - down('KeyA')
    this.yaw += (down('ArrowLeft') - down('ArrowRight')) * delta * 1.8

    const run = down('ShiftLeft', 'ShiftRight')
    const speed = this.flying ? (run ? 140 : 40) : (run ? 8 : 3.2)
    const length = Math.hypot(forward, side) || 1
    const step = speed * delta / length
    const dx = (-Math.sin(this.yaw) * forward + Math.cos(this.yaw) * side) * step
    const dz = (-Math.cos(this.yaw) * forward - Math.sin(this.yaw) * side) * step

    // Each axis on its own, so that walls can be slid along
    const solid = !this.flying || this.y < 6
    if (!solid || !this.blocked(this.x + dx, this.z)) this.x += dx
    if (!solid || !this.blocked(this.x, this.z + dz)) this.z += dz
    this.z = Math.max(3 - LENGTH / 2, Math.min(LENGTH / 2 - 3, this.z))

    const floor = this.floorAt(wrap(this.x), this.z)
    if (this.flying) {
      this.y += (down('KeyR', 'Space') - down('KeyF')) * speed * delta
      this.y = Math.max(floor, Math.min(RADIUS - 8, this.y))
      this.fall = 0
    }
    else {
      if (down('Space') && this.y <= floor + 0.01) this.fall = 4.2
      this.fall -= GRAVITY * delta
      this.y += this.fall * delta
      if (this.y <= floor) {
        this.y = floor
        this.fall = 0
      }
    }
  }

  place (camera) {
    bend(this.x, this.y + EYE, this.z, camera.position)
    camera.quaternion
      .setFromAxisAngle(new Vector3(0, 0, 1), this.x / RADIUS)
      .multiply(new Quaternion().setFromEuler(new Euler(this.pitch, this.yaw, 0, 'YXZ')))
  }

}
