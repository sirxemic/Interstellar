// Graphics and flight settings
export default class Panel {

  constructor (element, handlers) {
    this.element = element

    for (const input of element.querySelectorAll('[data-setting]')) {
      const handler = handlers[input.dataset.setting]
      const read = () => input.type === 'checkbox' ? input.checked : Number(input.value)
      const apply = () => handler(read())

      input.addEventListener('input', apply)
      // Give the keyboard back to the flight controls
      input.addEventListener('change', () => input.blur())
      apply()
    }
  }

  set (setting, value) {
    const input = this.element.querySelector(`[data-setting="${setting}"]`)
    input.value = value
    input.dispatchEvent(new Event('input'))
  }

  get (setting) {
    return Number(this.element.querySelector(`[data-setting="${setting}"]`).value)
  }

}
