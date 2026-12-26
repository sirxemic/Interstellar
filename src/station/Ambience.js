// The sound of the habitat, synthesised: air moving, birds, footsteps, the bat
// and breaking glass
export default class Ambience {

  constructor () {
    this.context = null
  }

  start () {
    if (!this.context) {
      this.context = new AudioContext()
      const { context } = this
      this.noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

      this.master = context.createGain()
      this.master.connect(context.destination)

      const wind = this.source(true)
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 320
      const gain = context.createGain()
      gain.gain.value = 0.05
      wind.connect(filter).connect(gain).connect(this.master)
      wind.start()
    }
    this.context.resume()
    this.bird = setInterval(() => Math.random() < 0.55 && this.chirp(), 2200)
  }

  stop () {
    clearInterval(this.bird)
    this.context?.suspend()
  }

  source (loop = false) {
    const source = this.context.createBufferSource()
    source.buffer = this.noise
    source.loop = loop
    return source
  }

  // A short burst of filtered noise
  burst (type, frequency, level, length, delay = 0) {
    if (this.context?.state !== 'running') return
    const { context } = this
    const start = context.currentTime + delay
    const source = this.source()
    const filter = context.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    const gain = context.createGain()
    gain.gain.setValueAtTime(level, start)
    gain.gain.exponentialRampToValueAtTime(0.001, start + length)
    source.connect(filter).connect(gain).connect(this.master)
    source.start(start, Math.random() * 2, length)
  }

  chirp () {
    if (this.context?.state !== 'running') return
    const { context } = this
    const pitch = 2400 + Math.random() * 1800
    for (let i = 0; i < 2 + Math.random() * 3; i++) {
      const start = context.currentTime + i * 0.13
      const oscillator = context.createOscillator()
      oscillator.frequency.setValueAtTime(pitch, start)
      oscillator.frequency.exponentialRampToValueAtTime(pitch * 1.35, start + 0.07)
      const gain = context.createGain()
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.025, start + 0.02)
      gain.gain.linearRampToValueAtTime(0, start + 0.09)
      oscillator.connect(gain).connect(this.master)
      oscillator.start(start)
      oscillator.stop(start + 0.1)
    }
  }

  step (indoors) {
    this.burst(indoors ? 'bandpass' : 'lowpass', indoors ? 420 : 900, indoors ? 0.5 : 0.22, 0.11)
  }

  bat () {
    this.burst('bandpass', 1500, 1.4, 0.09)
  }

  glass () {
    for (let i = 0; i < 9; i++) this.burst('highpass', 3500 + Math.random() * 3000, 0.5, 0.18, i * 0.035)
  }

}
