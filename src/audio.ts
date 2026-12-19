let ctx: AudioContext | undefined
let master: GainNode | undefined

export function sound(on: boolean) {
  if (!master || !ctx) return
  master.gain.setTargetAtTime(on ? 0.42 : 0, ctx.currentTime, 0.035)
}

export function unlock() {
  if (!window.AudioContext) return
  try {
    if (!ctx) {
      const audio = new AudioContext()
      const output = audio.createGain()
      output.gain.value = 0.42
      output.connect(audio.destination)
      const loop = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate)
      const samples = loop.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 0.12 - 0.06
      const source = audio.createBufferSource()
      source.buffer = loop
      source.loop = true
      const filter = audio.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 1650
      source.connect(filter).connect(output)
      source.start()
      ctx = audio
      master = output
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  } catch {
    // Optional on browsers with audio disabled.
  }
}

export function cue(kind: 'open' | 'evidence' | 'stamp' | 'travel' = 'open') {
  if (!ctx || !master) return
  const audio = ctx
  const time = audio.currentTime
  const notes = { open: [310], evidence: [660, 880], stamp: [120, 69], travel: [330, 246] }[kind]
  for (const [i, hz] of notes.entries()) {
    const start = time + i * 0.07
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = kind === 'stamp' ? 'sawtooth' : 'triangle'
    osc.frequency.setValueAtTime(hz, start)
    osc.frequency.exponentialRampToValueAtTime(kind === 'evidence' ? hz : hz * 0.42, start + 0.085)
    gain.gain.setValueAtTime(kind === 'stamp' ? 0.22 : 0.16, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + (kind === 'evidence' ? 0.38 : 0.145))
    osc.connect(gain).connect(master)
    osc.start(start)
    osc.stop(start + 0.4)
  }
}
