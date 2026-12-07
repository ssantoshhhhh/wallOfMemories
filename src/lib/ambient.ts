/**
 * A tiny generative lo-fi track (Web Audio) so the player works without
 * shipping any copyrighted audio. Soft pads + pentatonic plucks + vinyl crackle.
 */
const CHORDS = [
  [53, 57, 60, 64], // Fmaj7
  [52, 55, 59, 62], // Em7
  [50, 53, 57, 60], // Dm7
  [48, 52, 55, 59], // Cmaj7
]
const SCALE = [72, 74, 76, 79, 81, 84]
const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12)

export class Ambient {
  private ctx: AudioContext | null = null
  private out: GainNode | null = null
  private timer: number | null = null
  private bar = 0
  private crackle: AudioBufferSourceNode | null = null

  get playing() {
    return this.timer !== null
  }

  start() {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      const ctx = this.ctx
      this.out = ctx.createGain()
      this.out.gain.value = 0
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 2200
      const delay = ctx.createDelay()
      delay.delayTime.value = 0.38
      const fb = ctx.createGain()
      fb.gain.value = 0.32
      this.out.connect(lp)
      lp.connect(ctx.destination)
      lp.connect(delay)
      delay.connect(fb)
      fb.connect(delay)
      delay.connect(ctx.destination)
    }
    const ctx = this.ctx
    ctx.resume()
    this.out!.gain.cancelScheduledValues(ctx.currentTime)
    this.out!.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.5)
    this.startCrackle()
    this.tick()
    this.timer = window.setInterval(() => this.tick(), 4000)
  }

  stop() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    if (!this.ctx || !this.out) return
    this.out.gain.cancelScheduledValues(this.ctx.currentTime)
    this.out.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.6)
    this.crackle?.stop(this.ctx.currentTime + 0.7)
    this.crackle = null
  }

  private startCrackle() {
    const ctx = this.ctx!
    const len = ctx.sampleRate * 2
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() < 0.0009 ? (Math.random() - 0.5) * 0.9 : (Math.random() - 0.5) * 0.012
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true
    const g = ctx.createGain()
    g.gain.value = 0.35
    src.connect(g)
    g.connect(this.out!)
    src.start()
    this.crackle = src
  }

  private tick() {
    const ctx = this.ctx!
    const t = ctx.currentTime + 0.05
    const chord = CHORDS[this.bar % CHORDS.length]
    this.bar++
    // pad
    chord.forEach((n, i) => {
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator()
        o.type = i === 0 ? 'sine' : 'triangle'
        o.frequency.value = hz(n - (i === 0 ? 12 : 0))
        o.detune.value = det
        const g = ctx.createGain()
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(0.045, t + 1.2)
        g.gain.linearRampToValueAtTime(0.03, t + 3)
        g.gain.linearRampToValueAtTime(0, t + 4.4)
        o.connect(g)
        g.connect(this.out!)
        o.start(t)
        o.stop(t + 4.5)
      }
    })
    // plucks
    for (let s = 0; s < 8; s++) {
      if (Math.random() < 0.42) {
        const at = t + s * 0.5 + (Math.random() < 0.3 ? 0.25 : 0)
        const o = ctx.createOscillator()
        o.type = 'sine'
        o.frequency.value = hz(SCALE[Math.floor(Math.random() * SCALE.length)] - (Math.random() < 0.5 ? 12 : 0))
        const g = ctx.createGain()
        g.gain.setValueAtTime(0, at)
        g.gain.linearRampToValueAtTime(0.06, at + 0.01)
        g.gain.exponentialRampToValueAtTime(0.0001, at + 1.1)
        o.connect(g)
        g.connect(this.out!)
        o.start(at)
        o.stop(at + 1.2)
      }
    }
    // soft kick on 1 & 3
    for (const off of [0, 2]) {
      const at = t + off
      const o = ctx.createOscillator()
      o.frequency.setValueAtTime(110, at)
      o.frequency.exponentialRampToValueAtTime(40, at + 0.25)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.18, at)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.35)
      o.connect(g)
      g.connect(this.out!)
      o.start(at)
      o.stop(at + 0.4)
    }
  }
}
