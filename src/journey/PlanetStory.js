// What there is to do on Pristan, in order. Free of the page and of three.js
import { PLACES } from './terrain.js'

const REACH = 4.5

const STEPS = [
  {
    place: 'fire',
    task: 'Дойди до лагеря: дым и огонь впереди.',
    prompt: 'E — заговорить с Леей',
    line: 'Лея: Ты всё-таки долетел. Тимур не дождался… его могила за холмом. Сходи к нему.'
  },
  {
    place: 'grave',
    task: 'Найди могилу Тимура: на северо-западе от лагеря.',
    prompt: 'E — положить камень',
    line: 'Жук: Запись Тимура: «Воздух пригоден. Если кто-то это слышит — оставайтесь».'
  },
  {
    place: 'rift',
    task: 'За могилой дрожит свет. Подойди к разлому памяти.',
    prompt: 'E — вспомнить расставание',
    line: ''
  },
  {
    place: 'fire',
    task: 'Вернись к костру.',
    prompt: 'E — сесть рядом',
    line: 'Лея: Я помню это так же. Садись. Теперь у нас есть время — и целый мир.'
  }
]

export default class PlanetStory {

  constructor () {
    this.step = 0
    this.line = 'Жук: Посадка мягкая. Планета Пристань, тяжесть чуть меньше земной.'
  }

  get done () {
    return this.step >= STEPS.length
  }

  get task () {
    return this.done ? 'История пройдена. Планета твоя: гуляй сколько хочешь.' : STEPS[this.step].task
  }

  // Where to go now, in map coordinates
  get target () {
    return this.done ? null : PLACES[STEPS[this.step].place]
  }

  distance (x, z) {
    const target = this.target
    return target ? Math.hypot(x - target[0], z - target[1]) : 0
  }

  prompt (x, z) {
    return !this.done && this.distance(x, z) < REACH ? STEPS[this.step].prompt : ''
  }

  act (x, z) {
    if (!this.prompt(x, z)) return 'nothing'
    const { place, line } = STEPS[this.step]
    if (place === 'rift') return 'remember'
    this.line = line
    this.step++
    return 'done'
  }

  // The memory has been seen to its end
  remembered () {
    if (STEPS[this.step]?.place !== 'rift') return
    this.line = 'Жук: Ты вернулся. Прошло всего несколько секунд.'
    this.step++
  }

}
