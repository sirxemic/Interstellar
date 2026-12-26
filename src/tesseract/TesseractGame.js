// The mission inside the tesseract: what to do, the controls for doing it and
// the message that opens the way out
import { Vector3 } from 'three'

import Mission, { BOOKS_NEEDED, WORD } from './Mission.js'

const CELL = 8 // must match the shader
const name = symbol => symbol === '.' ? 'точка' : 'тире'

export default class TesseractGame {

  // uniforms are the ones the tesseract shader reads; escape starts the way out
  constructor (player, uniforms, escape) {
    this.player = player
    this.uniforms = uniforms
    this.escape = escape
    this.element = document.getElementById('mission')
    this.text = this.element.querySelector('.task')
    this.note = this.element.querySelector('.note')
    this.code = this.element.querySelector('.code')
    this.hand = this.element.querySelector('.hand')
    this.pushButton = document.getElementById('push-book')
    this.tapButton = document.getElementById('tap-watch')

    this.keyDown = event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
      if (event.code === 'KeyB') this.pushBook()
      if (event.code === 'KeyM') this.press()
    }
    this.keyUp = event => {
      if (event.code === 'KeyM') this.release()
    }
    this.pushButton.addEventListener('click', () => {
      this.pushButton.blur()
      this.pushBook()
    })
    this.tapButton.addEventListener('pointerdown', () => this.press())
    this.tapButton.addEventListener('pointerup', () => {
      this.tapButton.blur()
      this.release()
    })
    this.tapButton.addEventListener('pointerleave', () => this.release())
  }

  start () {
    this.mission = new Mission()
    this.pressed = null
    this.signal = 0
    this.bookStart = null
    this.clock = 0
    this.doneFor = 0
    this.element.hidden = false
    this.say('TARS: Купер, мы внутри. Здесь время — это место, по нему можно лететь.')
    this.render()
    window.addEventListener('keydown', this.keyDown)
    window.addEventListener('keyup', this.keyUp)
  }

  stop () {
    this.element.hidden = true
    window.removeEventListener('keydown', this.keyDown)
    window.removeEventListener('keyup', this.keyUp)
    this.uniforms.signal.value = 0
    this.uniforms.bookTime.value = -1
  }

  // The room in front of the player, and how far its middle is
  aimedRoom () {
    const { object } = this.player
    const ahead = new Vector3(0, 0, -1).applyQuaternion(object.quaternion).multiplyScalar(3.5).add(object.position)
    const cell = ahead.divideScalar(CELL).round()
    return { cell, distance: cell.clone().multiplyScalar(CELL).distanceTo(object.position) }
  }

  nearestRoom () {
    const { position } = this.player.object
    return position.clone().divideScalar(CELL).round().multiplyScalar(CELL).distanceTo(position)
  }

  pushBook () {
    const { cell, distance } = this.aimedRoom()
    if (distance > 9) {
      this.say('TARS: Слишком далеко. Подлети к комнате и смотри прямо на неё.')
      return
    }
    this.uniforms.bookCell.value.copy(cell)
    this.bookStart = this.clock
    const result = this.mission.push(cell.toArray().join())
    const count = this.mission.rooms.size
    const replies = {
      counted: `TARS: Книга упала. Мёрф это увидела (${count} из ${BOOKS_NEEDED}). Теперь другой момент.`,
      same: 'TARS: Этот момент уже отмечен. Лети к другой комнате.',
      complete: 'TARS: Она поняла, что это не призрак. Передавай данные на стрелку часов.',
      early: 'TARS: Книга упала.'
    }
    this.say(replies[result])
    this.render()
  }

  press () {
    if (this.pressed === null) this.pressed = performance.now()
  }

  release () {
    if (this.pressed === null) return
    const held = (performance.now() - this.pressed) / 1000
    this.pressed = null
    if (this.mission.stage === 'done') return
    if (this.mission.stage !== 'signal') {
      this.say('TARS: Сначала дай ей понять, что здесь кто-то есть.')
      return
    }

    const expected = WORD[this.mission.letter][1][this.mission.tapped.length]
    const result = this.mission.tap(held)
    this.signal = result === 'wrong' ? 0 : 1
    if (result === 'wrong') {
      const help = this.mission.mistakes > 2 ? ' Точка — коснись и сразу отпусти, тире — держи полсекунды.' : ''
      this.say(`TARS: Нужна ${name(expected)}. Букву начинаем заново.${help}`)
    }
    else if (result === 'letter') this.say('TARS: Буква принята.')
    else if (result === 'complete') this.say('TARS: Она прочитала всё слово. Тессеракт закрывается, держись…')
    else this.say('')
    this.render()
  }

  say (message) {
    this.note.textContent = message
  }

  render () {
    const { mission } = this
    const tasks = {
      find: 'Задание 1 из 3. Найди Мёрф: подлети вплотную к любой комнате (WASD, R/F — выше и ниже, мышь — смотреть).',
      books: `Задание 2 из 3. Подай знак: смотри на комнату и толкни книгу (B). Разные комнаты: ${mission.rooms.size} из ${BOOKS_NEEDED}.`,
      signal: 'Задание 3 из 3. Передай слово STAY на часы. Клавиша M: коротко — точка, держать — тире.',
      done: 'Сообщение получено.'
    }
    this.text.textContent = tasks[mission.stage]
    this.pushButton.hidden = mission.stage !== 'books'
    this.tapButton.hidden = mission.stage !== 'signal'
    this.code.hidden = mission.stage !== 'signal'

    if (mission.stage === 'signal') {
      this.code.replaceChildren(...WORD.map(([letter, code], i) => {
        const group = document.createElement('span')
        group.append(`${letter} `)
        for (let k = 0; k < code.length; k++) {
          const symbol = document.createElement('b')
          symbol.textContent = code[k] === '.' ? '•' : '▬'
          const sent = i < mission.letter || (i === mission.letter && k < mission.tapped.length)
          const next = i === mission.letter && k === mission.tapped.length
          symbol.className = sent ? 'sent' : next ? 'next' : ''
          group.append(symbol)
        }
        return group
      }))
    }
  }

  update (delta) {
    this.clock += delta
    if (this.mission.approach(this.nearestRoom())) {
      this.say('TARS: Это её спальня. Видишь книжные полки? Ты за ними.')
      this.render()
    }

    this.signal = Math.max(0, this.signal - delta * 2.5)
    this.uniforms.signal.value = this.pressed === null ? this.signal : 1
    this.uniforms.bookTime.value = this.bookStart === null ? -1 : this.clock - this.bookStart
    // The second hand of the watch ticks, and jumps with the message
    const jolt = this.pressed === null ? this.signal * 25 : 40
    this.hand.style.transform = `rotate(${Math.floor(this.clock) * 6 + jolt}deg)`

    if (this.mission.stage === 'done') {
      this.doneFor += delta
      if (this.doneFor > 3) this.escape()
    }
  }

}
