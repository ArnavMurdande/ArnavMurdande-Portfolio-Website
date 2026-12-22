import { useSyncExternalStore } from 'react'
import { Volume2, VolumeX } from 'lucide-react'

// Effects share one gesture-activated bus independent of the music player.
let ctx,
  output,
  noise,
  enabled = true
try {
  enabled = localStorage.getItem('am-effects') !== 'off'
} catch {}
const subscribers = new Set()
function subscribe(fn) {
  subscribers.add(fn)
  return () => subscribers.delete(fn)
}
export function unlock() {
  if (!enabled || !window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    output = ctx.createGain()
    output.gain.value = 0.45
    output.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
}
function soundOn() {
  return enabled
}
export function Effects() {
  const on = useSyncExternalStore(subscribe, soundOn)
  function toggle() {
    enabled = !enabled
    unlock()
    if (output) output.gain.setTargetAtTime(enabled ? 0.45 : 0, ctx.currentTime, 0.01)
    try {
      localStorage.setItem('am-effects', enabled ? 'on' : 'off')
    } catch {}
    subscribers.forEach((fn) => fn())
    if (enabled) cue('pickup')
  }
  const name = on ? 'Mute game sounds' : 'Enable game sounds'
  return (
    <button className="game-volume" aria-label={name} title={name} onClick={toggle}>
      {on ? <Volume2 size={20} /> : <VolumeX size={20} />}
    </button>
  )
}
function pitch(start, end, duration, volume, type = 'sine', delay = 0) {
  const time = ctx.currentTime + delay,
    amp = ctx.createGain()
  let source, frequency
  if (type === 'noise') {
    source = ctx.createBufferSource()
    source.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.72
    source.connect(filter).connect(amp)
    frequency = filter.frequency
  } else {
    source = ctx.createOscillator()
    source.type = type
    frequency = source.frequency
    source.connect(amp)
  }
  frequency.setValueAtTime(start, time)
  frequency.exponentialRampToValueAtTime(end, time + duration)
  amp.gain.setValueAtTime(0.0001, time)
  amp.gain.linearRampToValueAtTime(volume, time + 0.009)
  amp.gain.exponentialRampToValueAtTime(0.0001, time + duration)
  amp.connect(output)
  source.start(time)
  source.stop(time + duration + 0.015)
}
export function cue(name) {
  if (!enabled || !ctx) return
  switch (name) {
    case 'pickup':
      pitch(780, 960, 0.1, 0.23)
      pitch(1240, 1460, 0.2, 0.15, 'sine', 0.055)
      break
    case 'boost':
      pitch(410, 6500, 0.54, 0.24, 'noise')
      break
    case 'slice':
      pitch(6800, 660, 0.21, 0.4, 'noise')
      pitch(1410, 924, 0.26, 0.06, 'triangle')
      break
    case 'shot':
      pitch(610, 130, 0.21, 0.27, 'triangle')
      pitch(1600, 240, 0.17, 0.4, 'noise')
      break
    case 'pop':
      pitch(350, 1400, 0.15, 0.26)
      pitch(620, 1700, 0.16, 0.17, 'sine', 0.065)
      break
    case 'medal':
    case 'finish':
      ;[523, 659, 784, 1047].forEach((f, i) => pitch(f, f * 1.005, 0.46, 0.19, 'triangle', i * 0.085))
      break
    case 'lost':
      pitch(380, 95, 0.5, 0.23, 'triangle')
      break
    default:
      pitch(158, 38, 0.38, 0.42)
      pitch(2200, 95, 0.55, 0.58, 'noise')
  }
}
export function motor() {
  if (!ctx) return
  const filter = ctx.createBiquadFilter(),
    gain = ctx.createGain()
  filter.type = 'lowpass'
  filter.Q.value = 1.2
  filter.connect(gain).connect(output)
  gain.gain.value = 0
  const voices = [1, 1.503, 2.006].map((ratio, i) => {
    const osc = ctx.createOscillator()
    osc.type = i === 2 ? 'triangle' : 'sawtooth'
    osc.connect(filter)
    osc.start()
    return { osc, ratio }
  })
  let last = -1,
    impact = false,
    turbo = false
  return {
    update(g) {
      if (!impact && g.stun) cue('impact')
      if (!turbo && g.boost) cue('boost')
      impact = !!g.stun
      turbo = g.boost
      const t = ctx.currentTime
      if (t - last < 0.035) return
      last = t
      const gear = [43, 53, 62, 70, 80, 96].findIndex((k) => g.speed < k)
      const rpm = 82 + g.speed * 3.1 - gear * 29
      for (const { osc, ratio } of voices) osc.frequency.setTargetAtTime(rpm * ratio, t, 0.028)
      filter.frequency.setTargetAtTime(g.brake ? 320 : g.boost ? 1580 : 900, t, 0.04)
      gain.gain.setTargetAtTime(g.brake ? 0.038 : g.boost ? 0.091 : 0.068, t, 0.04)
    },
    stop() {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.01)
      voices.forEach(({ osc }) => osc.stop(ctx.currentTime + 0.08))
    },
  }
}
