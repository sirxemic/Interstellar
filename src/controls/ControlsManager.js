export default class ControlsManager {

  constructor (keyboardControls, mobileDeviceControls, ui) {
    this.keyboardControls = keyboardControls
    this.mobileDeviceControls = mobileDeviceControls
    this.ui = ui

    this.onKeyPress = this.onKeyPress.bind(this)
    this.onDeviceOrientation = this.onDeviceOrientation.bind(this)
  }

  start () {
    // Desktop browsers also expose the orientation permission API, so detect
    // touch devices by their primary pointer instead
    if (!window.matchMedia('(pointer: coarse)').matches) {
      this.setDesktop()
      return
    }

    this.setMobile()
    window.addEventListener('deviceorientation', this.onDeviceOrientation)

    const requestPermission = window.DeviceOrientationEvent?.requestPermission
    if (requestPermission) {
      document.body.classList.add('no-motion-controls')
      document.querySelector('#permit-motion-controls').addEventListener('click', () => {
        window.DeviceOrientationEvent.requestPermission()
          .catch(error => console.warn('Motion controls unavailable', error))
      })
    }
  }

  setDesktop () {
    this.mobileDeviceControls.disable()
    this.keyboardControls.enable()

    this.ui.setUiForDesktop()
    this.onChange?.('desktop')
  }

  setMobile () {
    // A tablet with a keyboard attached can switch to desktop controls
    window.addEventListener('keypress', this.onKeyPress)

    this.keyboardControls.disable()
    this.mobileDeviceControls.enable()

    this.ui.setUiForMobile()
    this.onChange?.('mobile')
  }

  onKeyPress () {
    window.removeEventListener('keypress', this.onKeyPress)
    window.removeEventListener('deviceorientation', this.onDeviceOrientation)
    this.setDesktop()
  }

  onDeviceOrientation (event) {
    if (event.alpha === null) {
      return
    }

    window.removeEventListener('deviceorientation', this.onDeviceOrientation)
    document.body.classList.remove('no-motion-controls')
    this.onChange?.('mobile')
  }

}
