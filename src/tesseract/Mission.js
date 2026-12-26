// The tasks inside the tesseract, kept apart from the page so they can be tested
export const WORD = [
  ['S', '...'],
  ['T', '-'],
  ['A', '.-'],
  ['Y', '-.--']
]
export const DASH_SECONDS = 0.25
export const BOOKS_NEEDED = 3

export default class Mission {

  constructor () {
    this.stage = 'find' // find → books → signal → done
    this.rooms = new Set()
    this.letter = 0
    this.tapped = ''
    this.mistakes = 0
  }

  // Coming close enough to look into a room
  approach (distance) {
    if (this.stage === 'find' && distance < 4.5) {
      this.stage = 'books'
      return true
    }
    return false
  }

  // A book pushed in the room named by key; each moment counts once
  push (key) {
    if (this.stage !== 'books') return 'early'
    if (this.rooms.has(key)) return 'same'
    this.rooms.add(key)
    if (this.rooms.size < BOOKS_NEEDED) return 'counted'
    this.stage = 'signal'
    return 'complete'
  }

  // One press of the watch hand, held for the given time
  tap (seconds) {
    if (this.stage !== 'signal') return 'early'
    const [, code] = WORD[this.letter]
    const symbol = seconds < DASH_SECONDS ? '.' : '-'

    if (code[this.tapped.length] !== symbol) {
      this.tapped = ''
      this.mistakes++
      return 'wrong'
    }
    this.tapped += symbol
    if (this.tapped !== code) return 'right'

    this.tapped = ''
    this.letter++
    if (this.letter < WORD.length) return 'letter'
    this.stage = 'done'
    return 'complete'
  }

}
