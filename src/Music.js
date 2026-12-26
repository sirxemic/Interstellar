// An original organ piece synthesised live, or any audio file the listener owns.
// Chords as MIDI notes: Dm9, Bbmaj7, Fadd9, Csus
const CHORDS = [
  [38, 50, 57, 64, 65],
  [34, 46, 57, 62, 65],
  [41, 48, 57, 60, 67],
  [36, 48, 55, 62, 65]
]
const BAR = 8 // seconds per chord
const FIGURE = [0, 2, 1, 3, 2, 4, 3, 1]

const frequency = note => 440 * 2 ** ((note - 69) / 12)

export default class Music {

  constructor () {
    this.playing = false
    this.volume = 0.5
    this.player = null
  }

  setup () {
    const context = new AudioContext()
    this.context = context

    this.master = context.createGain()
    this.master.connect(context.destination)

    // A large hall: decaying noise as the impulse response
    const reverb = context.createConvolver()
    const impulse = context.createBuffer(2, context.sampleRate * 5, context.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel)
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
      }
    }
    reverb.buffer = impulse
    const wet = context.createGain()
    wet.gain.value = 0.55
    reverb.connect(wet).connect(this.master)

    this.bus = context.createGain()
    this.bus.connect(this.master)
    this.bus.connect(reverb)

    // Drawbar-like partials give the organ colour
    const partials = [0, 1, 0.55, 0.3, 0.22, 0, 0.12, 0, 0.09]
    this.wave = context.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials))
  }

  tone (note, start, length, level, attack) {
    const { context } = this
    const gain = context.createGain()
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(level, start + attack)
    gain.gain.setValueAtTime(level, start + Math.max(attack, length - attack))
    gain.gain.linearRampToValueAtTime(0, start + length + attack)
    gain.connect(this.bus)

    for (const detune of [-5, 4]) {
      const oscillator = context.createOscillator()
      oscillator.setPeriodicWave(this.wave)
      oscillator.frequency.value = frequency(note)
      oscillator.detune.value = detune
      oscillator.connect(gain)
      oscillator.start(start)
      oscillator.stop(start + length + attack + 0.1)
    }
  }

  // Writes the next bar shortly before it is due
  schedule () {
    while (this.next < this.context.currentTime + 2) {
      const chord = CHORDS[this.bar % CHORDS.length]
      chord.slice(0, 4).forEach(note => this.tone(note, this.next, BAR, 0.028, 2.5))

      // The rising figure joins on every second time round and grows
      const round = Math.floor(this.bar / CHORDS.length)
      if (round > 0) {
        for (let i = 0; i < BAR * 4; i++) {
          const note = chord[FIGURE[i % FIGURE.length]] + 24
          this.tone(note, this.next + i / 4, 0.22, Math.min(0.026, 0.008 * round), 0.03)
        }
      }
      this.next += BAR
      this.bar++
    }
  }

  applyVolume () {
    if (this.master) {
      this.master.gain.value = this.playing && !this.player ? this.volume * 1.6 : 0
    }
    if (this.player) {
      this.player.volume = this.volume
    }
  }

  setVolume (volume) {
    this.volume = volume
    this.applyVolume()
  }

  // Must be called from a click: browsers do not let pages start sound by themselves
  toggle () {
    this.playing = !this.playing

    if (this.playing && !this.context) {
      this.setup()
      this.bar = 0
      this.next = this.context.currentTime + 0.1
      this.schedule()
      setInterval(() => this.schedule(), 500)
    }

    if (this.player) {
      this.playing ? this.player.play() : this.player.pause()
    }
    else {
      this.playing ? this.context.resume() : this.context.suspend()
    }
    this.applyVolume()
    return this.playing
  }

  // Plays a file from the listener's computer; it never leaves the browser
  useFile (file) {
    this.player?.pause()
    if (this.player) URL.revokeObjectURL(this.player.src)

    this.player = new Audio(URL.createObjectURL(file))
    this.player.loop = true
    this.playing = true
    this.context?.suspend()
    this.applyVolume()
    this.player.play()
  }

}
