/** Every sound, made in code: a small jazz trio for waiting, and a few noises for things happening */
export class Sound {
  muted: boolean
  private context: AudioContext | null = null
  private master!: GainNode
  private band!: GainNode
  private hiss!: AudioBuffer
  private beat = 0
  private due = 0

  constructor(muted: boolean) { this.muted = muted }

  /** Has to follow a click or a tap */
  start() {
    if (this.context) { void this.context.resume(); return }
    if (typeof AudioContext === 'undefined') return
    const context = (this.context = new AudioContext())
    this.master = context.createGain()
    this.master.gain.value = this.muted ? 0 : 0.7
    this.master.connect(context.destination)
    this.band = context.createGain()
    this.band.gain.value = 0
    this.band.connect(this.master)
    this.hiss = context.createBuffer(1, context.sampleRate, context.sampleRate)
    const samples = this.hiss.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    setInterval(() => this.play(), 100)
  }

  mute(on: boolean) {
    this.muted = on
    if (this.context) this.master.gain.setTargetAtTime(on ? 0 : 0.7, this.context.currentTime, 0.03)
  }

  music(on: boolean) { if (this.context) this.band.gain.setTargetAtTime(on ? 0.5 : 0, this.context.currentTime, on ? 0.4 : 0.25) }

  /** Four bars in A minor, going round */
  private play() {
    const context = this.context!
    if (this.due < context.currentTime) this.due = context.currentTime + 0.1
    const BEAT = 60 / 116
    const WALK = [33, 36, 40, 42, 38, 41, 45, 44, 33, 40, 43, 42, 40, 44, 47, 44]
    const CHORDS = [[60, 64, 67], [65, 69, 72], [60, 64, 67], [62, 68, 71]]
    while (this.due < context.currentTime + 0.35) {
      const at = this.beat % 16
      this.note(WALK[at]!, this.due, BEAT * 0.9, 0.5, 'triangle', this.band)
      this.noise(this.due, 0.05, 7000, 0.07, this.band)
      if (at % 2) { this.noise(this.due, 0.07, 1900, 0.4, this.band); this.noise(this.due + BEAT * 0.66, 0.04, 8000, 0.05, this.band) }
      if (at % 4 === 1 && this.beat % 32 > 15) for (const n of CHORDS[at >> 2]!) this.note(n, this.due + BEAT * 0.66, 0.9, 0.07, 'sine', this.band)
      this.beat++
      this.due += BEAT
    }
  }

  private note(midi: number, at: number, length: number, volume: number, type: OscillatorType, to: AudioNode = this.master) {
    const context = this.context!
    const oscillator = context.createOscillator(), gain = context.createGain()
    oscillator.type = type
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(volume, at + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.001, at + length)
    oscillator.connect(gain).connect(to)
    oscillator.start(at)
    oscillator.stop(at + length + 0.02)
  }

  private noise(at: number, length: number, frequency: number, volume: number, to: AudioNode = this.master) {
    const context = this.context!
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain()
    source.buffer = this.hiss
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + length)
    source.connect(filter).connect(gain).connect(to)
    source.start(at, Math.random() * 0.8, length + 0.05)
  }

  cue(what: 'arrive' | 'done' | 'tick' | 'turn' | 'truth' | 'end', delay = 0) {
    if (!this.context || this.context.state !== 'running') return
    const at = this.context.currentTime + 0.01 + delay
    if (what === 'arrive') { this.note(57, at, 0.18, 0.3, 'triangle'); this.note(64, at + 0.09, 0.25, 0.3, 'triangle') }
    else if (what === 'done') { this.noise(at, 0.06, 500, 0.9); this.note(45, at, 0.12, 0.35, 'sine') }
    else if (what === 'tick') this.noise(at, 0.03, 2600, 0.5)
    else if (what === 'turn') { this.noise(at, 0.22, 1300, 0.35); this.note(40, at, 0.3, 0.3, 'triangle') }
    else if (what === 'truth') { this.noise(at, 0.1, 260, 1.6); [57, 64, 69, 73].forEach((n, i) => this.note(n, at + 0.05 + i * 0.05, 0.9, 0.17, 'triangle')) }
    else [57, 61, 64, 69, 73, 76, 81].forEach((n, i) => this.note(n, at + i * 0.1, 1.4, 0.17, 'triangle'))
  }
}
