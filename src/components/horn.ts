/**
 * A dual-tone car horn, synthesized with Web Audio (no recording to license or download). One horn at a time:
 * `press` starts it, `release` stops it, and a tap still sounds for a short, deliberate beep.
 *
 * Modelled on an electromagnetic horn pair: each horn's diaphragm buzzes a bright, clipped tone (sawtooth into soft
 * saturation), its trumpet bell boosts a band in the upper mids, and the two horns sit a major third apart
 * (about 410 and 510 Hz, as on most European pairs) with a slight beat between them.
 */
let ctx: AudioContext | null = null
let sounding: { stop: (at: number) => void; started: number } | null = null
let quietAt = 0

const NOTES = [410, 512]
const LEVEL = 0.26
const SHORTEST = 0.18

/** Soft clipping: rounds the waveform's peaks like an overdriven diaphragm. */
function saturation(c: BaseAudioContext) {
  const curve = new Float32Array(1024)
  for (let i = 0; i < curve.length; i++) { const x = (i / (curve.length - 1)) * 2 - 1; curve[i] = Math.tanh(x * 2.4) / Math.tanh(2.4) }
  const s = c.createWaveShaper()
  s.curve = curve
  s.oversample = '4x'
  return s
}

function filter(c: BaseAudioContext, type: BiquadFilterType, frequency: number, Q = 0.7, gain = 0) {
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.value = frequency
  f.Q.value = Q
  f.gain.value = gain
  return f
}

/** One horn blast into `c`, starting at `now`; returns its stop. Exported for rendering offline. */
export function voice(c: BaseAudioContext, now: number) {
  const out = c.createGain()
  out.gain.setValueAtTime(0, now)
  out.gain.linearRampToValueAtTime(LEVEL, now + 0.012)
  // Bell resonances and a gentle top cut; no rumble below the horn's own range.
  const chain = [filter(c, 'highpass', 280), filter(c, 'peaking', 1150, 1.4, 5), filter(c, 'peaking', 2700, 2, 4), filter(c, 'lowpass', 5200)]
  const clip = saturation(c)
  const drive = c.createGain()
  drive.gain.value = 0.55
  drive.connect(clip)
  chain.reduce<AudioNode>((a, b) => a.connect(b), clip)
  chain[chain.length - 1].connect(out).connect(c.destination)
  const oscs = NOTES.flatMap((f) => [-4, 4].map((cents): [OscillatorNode, number] => {
    const o = c.createOscillator()
    o.type = 'sawtooth'
    o.detune.value = cents
    // The diaphragm takes a few hundredths of a second to come up to pitch.
    o.frequency.setValueAtTime(f * 0.96, now)
    o.frequency.exponentialRampToValueAtTime(f, now + 0.035)
    const level = c.createGain()
    level.gain.value = 0.25
    o.connect(level).connect(drive)
    o.start(now)
    return [o, f]
  }))
  return (at: number) => {
    out.gain.setValueAtTime(LEVEL, at)
    out.gain.exponentialRampToValueAtTime(0.0001, at + 0.08)
    for (const [o, f] of oscs) {
      // and sags a little as the current drops.
      o.frequency.setValueAtTime(f, at)
      o.frequency.linearRampToValueAtTime(f * 0.97, at + 0.08)
      o.stop(at + 0.09)
    }
  }
}

export function press() {
  if (sounding || (ctx && ctx.currentTime < quietAt)) return
  ctx ??= new AudioContext()
  void ctx.resume()
  sounding = { started: ctx.currentTime, stop: voice(ctx, ctx.currentTime) }
}

export function release() {
  if (!sounding || !ctx) return
  const at = Math.max(ctx.currentTime, sounding.started + SHORTEST)
  sounding.stop(at)
  quietAt = at + 0.09
  sounding = null
}
