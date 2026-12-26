import { Vector3, Quaternion } from 'three'

import ControlsBase from './ControlsBase.js'

// Physical key positions, so WASD works on any keyboard layout
const KEY_MOVES = {
  KeyW: 'forward',
  KeyS: 'back',
  KeyA: 'left',
  KeyD: 'right',
  KeyR: 'up',
  KeyF: 'down',
  ArrowUp: 'pitchUp',
  ArrowDown: 'pitchDown',
  ArrowLeft: 'yawLeft',
  ArrowRight: 'yawRight',
  KeyQ: 'rollLeft',
  KeyE: 'rollRight'
}

export default class KeyboardControls extends ControlsBase {

  constructor (player, element) {
    super(player, element)

    this.element.setAttribute('tabindex', -1)

    this.movementSpeed = 1.0
    this.rollSpeed = 0.005
    this.dragToLook = false

    this.moveState = {}
    this.moveVector = new Vector3()
    this.rotationVector = new Vector3()

    for (const name of ['contextMenu', 'mouseMove', 'mouseDown', 'mouseUp', 'keyDown', 'keyUp', 'reset']) {
      this[name] = this[name].bind(this)
    }

    this.reset()
  }

  // Forget all held keys and buttons: their release events may never arrive
  reset () {
    for (const move of Object.values(KEY_MOVES)) {
      this.moveState[move] = 0
    }
    this.movementSpeedMultiplier = 1
    this.dragging = false
    this.updateVectors()
  }

  keyDown (event) {
    // Don't react to browser shortcuts such as ctrl+R or ctrl+F
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return
    }

    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      this.movementSpeedMultiplier = 10
    }
    else if (event.code === 'Space' || event.code === 'Escape') {
      this.dragToLook = event.code === 'Escape' ? true : !this.dragToLook
      this.dragging = false
      this.moveState.yawLeft = 0
      this.moveState.pitchDown = 0
    }
    else if (KEY_MOVES[event.code]) {
      this.moveState[KEY_MOVES[event.code]] = 1
    }

    this.updateVectors()
  }

  keyUp (event) {
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      this.movementSpeedMultiplier = 1
    }
    else if (KEY_MOVES[event.code]) {
      this.moveState[KEY_MOVES[event.code]] = 0
    }

    this.updateVectors()
  }

  mouseDown (event) {
    this.element.focus()
    event.preventDefault()
    event.stopPropagation()

    if (this.dragToLook) {
      this.dragging = true
    }
    else {
      this.setButton(event.button, 1)
    }
  }

  mouseMove (event) {
    if (this.dragToLook && !this.dragging) {
      return
    }

    const halfWidth = this.element.offsetWidth / 2
    const halfHeight = this.element.offsetHeight / 2

    this.moveState.yawLeft = -((event.pageX - this.element.offsetLeft) - halfWidth) / halfWidth
    this.moveState.pitchDown = ((event.pageY - this.element.offsetTop) - halfHeight) / halfHeight

    this.updateVectors()
  }

  // Listens on window, so releasing outside the canvas still counts
  mouseUp (event) {
    if (this.dragging) {
      this.dragging = false
      this.moveState.yawLeft = this.moveState.pitchDown = 0
      this.updateVectors()
    }
    else if (!this.dragToLook) {
      this.setButton(event.button, 0)
    }
  }

  setButton (button, value) {
    if (button === 0) {
      this.moveState.forward = value
    }
    else if (button === 2) {
      this.moveState.back = value
    }
    this.updateVectors()
  }

  updateVectors () {
    const state = this.moveState

    this.moveVector.set(
      state.right - state.left,
      state.up - state.down,
      state.back - state.forward
    )

    this.rotationVector.set(
      state.pitchUp - state.pitchDown,
      state.yawLeft - state.yawRight,
      state.rollLeft - state.rollRight
    )
  }

  contextMenu (event) {
    event.preventDefault()
  }

  enable () {
    this.element.addEventListener('contextmenu', this.contextMenu)
    this.element.addEventListener('mousemove', this.mouseMove)
    this.element.addEventListener('mousedown', this.mouseDown)

    window.addEventListener('mouseup', this.mouseUp)
    window.addEventListener('keydown', this.keyDown)
    window.addEventListener('keyup', this.keyUp)
    window.addEventListener('blur', this.reset)

    this.enabled = true
  }

  disable () {
    this.element.removeEventListener('contextmenu', this.contextMenu)
    this.element.removeEventListener('mousemove', this.mouseMove)
    this.element.removeEventListener('mousedown', this.mouseDown)

    window.removeEventListener('mouseup', this.mouseUp)
    window.removeEventListener('keydown', this.keyDown)
    window.removeEventListener('keyup', this.keyUp)
    window.removeEventListener('blur', this.reset)

    this.reset()
    this.enabled = false
  }

  update () {
    if (!this.enabled) {
      return
    }

    const worldQuaternion = this.player.eyes.getWorldQuaternion(new Quaternion())

    this.player.velocity
      .copy(this.moveVector)
      .multiplyScalar(this.movementSpeed * this.movementSpeedMultiplier)
      .applyQuaternion(worldQuaternion)

    this.player.eyeAngularVelocity
      .copy(this.rotationVector)
      .multiplyScalar(this.rollSpeed)
  }

}
