/**
 * A dual-tone car horn, synthesized with Web Audio (no recording to license or download). One horn at a time:
 * `press` starts it, `release` stops it, and a tap still sounds for a short, deliberate beep.
 */
let ctx: AudioContext | null = null
let sounding: { stop: (at: number) => void; started: number } | null = null
let quietAt = 0

// Two notes a major third apart, as on most dual-tone horns; a low-pass filter takes the buzz off the square waves.
const NOTES = [415, 523]
const SHORTEST = 0.18

export function press() {
  if (sounding || (ctx && ctx.currentTime < quietAt)) return
  ctx ??= new AudioContext()
  void ctx.resume()
  const now = ctx.currentTime
  const out = ctx.createGain()
  out.gain.setValueAtTime(0, now)
  out.gain.linearRampToValueAtTime(0.16, now + 0.02)
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 2200
  tone.Q.value = 0.8
  tone.connect(out).connect(ctx.destination)
  const oscs = NOTES.map((f) => {
    const o = ctx!.createOscillator()
    o.type = 'square'
    o.frequency.value = f
    o.connect(tone)
    o.start(now)
    return o
  })
  sounding = {
    started: now,
    stop: (at) => {
      out.gain.setValueAtTime(0.16, at)
      out.gain.linearRampToValueAtTime(0, at + 0.06)
      for (const o of oscs) o.stop(at + 0.07)
    },
  }
}

export function release() {
  if (!sounding || !ctx) return
  const at = Math.max(ctx.currentTime, sounding.started + SHORTEST)
  sounding.stop(at)
  quietAt = at + 0.07
  sounding = null
}
