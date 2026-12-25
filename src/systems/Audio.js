import { gameState as s } from '../core/GameState.js'
import { eventBus as bus } from '../core/EventBus.js'
// Short damped impact transients. No samples or soundtrack.
export function audio() {
  let ctx
  bus.on('sound:init', () => {
    if (s.muted || !window.AudioContext) return
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume()
  })
  bus.on('sound:play', (kind) => {
    if (!ctx || s.muted) return
    const [freq, decay] = { bounce: [330, 0.085], hit: [570, 0.122], cup: [1160, 0.42] }[kind]
    const t = ctx.currentTime
    for (const ratio of [1, 2.45, 3.8]) {
      const wave = ctx.createOscillator(),
        gain = ctx.createGain()
      wave.frequency.setValueAtTime(freq * ratio, t)
      wave.frequency.exponentialRampToValueAtTime(freq * ratio * (kind === 'cup' ? 0.91 : 0.37), t + decay)
      gain.gain.setValueAtTime(0.09 / ratio, t)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + decay)
      wave.connect(gain).connect(ctx.destination)
      wave.start()
      wave.stop(t + decay)
    }
  })
}
