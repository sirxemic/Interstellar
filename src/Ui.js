export default class Ui {

  constructor () {
    this.initUiToggle()
    this.initTeleportButton()
    this.initRadioButtons()
  }

  initUiToggle () {
    const uiToggle = document.querySelector('.ui-toggle input')

    const onUIToggle = () => {
      document.body.classList.toggle('no-ui', uiToggle.checked)
      uiToggle.blur()
    }

    uiToggle.addEventListener('change', onUIToggle)

    onUIToggle()
  }

  initTeleportButton () {
    document.querySelector('#teleport').addEventListener('click', event => {
      event.currentTarget.blur()
      this.onTeleportClick?.()
    })
  }

  initRadioButtons () {
    document.querySelector('#resolution').addEventListener('change', event => {
      event.target.blur()
      this.onPixelSizeChange?.(this.getSelectedPixelSize())
    })
  }

  setPixelSize (value) {
    document.querySelector(`[name=resolution][value="${value}"]`).checked = true
  }

  getSelectedPixelSize () {
    const element = document.querySelector('[name=resolution]:checked')

    return element ? parseInt(element.value, 10) : null
  }

  showWebGLError () {
    document.querySelector('#webgl-error').style.display = 'block'
    this.removeLoadingScreen()
  }

  showLoadError (path) {
    const el = document.getElementById('loading')
    if (el) {
      el.textContent = `Could not load ${path}. Check your connection and reload the page.`
    }
  }

  removeLoadingScreen () {
    document.getElementById('loading')?.remove()
  }

  setUiForDesktop () {
    document.body.classList.remove('mobile-device')
  }

  setUiForMobile () {
    document.body.classList.add('mobile-device')
  }

}
