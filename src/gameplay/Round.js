import { gameState as s } from '../core/GameState.js'
import { eventBus as bus } from '../core/EventBus.js'
import { CFG as C, holes } from '../core/Constants.js'
import { step, shot, preview } from '../systems/PhysicsSystem.js'

export class Round {
  constructor() {
    bus.on('game:restart', () => {
      s.reset()
      bus.emit('hole:load')
    })
    bus.on('hole:retry', () => {
      if (s.phase !== 'over') {
        s.load()
        bus.emit('hole:load')
      }
    })
    bus.on('putt:aim', (aim) => {
      if (s.phase !== 'ready') return
      s.aim = aim
      bus.emit('putt:path', aim && preview(s.hole, shot(s.ball, aim.angle, aim.power)))
      bus.emit('ui:update')
    })
    bus.on('putt:shoot', () => {
      if (s.phase !== 'ready' || !s.aim) return
      s.ball = shot(s.ball, s.aim.angle, s.aim.power)
      s.phase = 'roll'
      s.strokes++
      s.aim = null
      bus.emit('sound:play', 'hit')
      bus.emit('putt:path', null)
      bus.emit('ui:update')
    })
  }
  update(dt) {
    if (s.phase === 'cup' || s.phase === 'limit') {
      s.timer += dt
      if (s.timer >= C.endDelay) {
        s.scores.push(s.strokes + (s.phase === 'limit' ? 1 : 0))
        if (s.scores.length === holes.length) {
          s.finish()
          bus.emit('ui:update')
        } else {
          s.load()
          bus.emit('hole:load')
        }
      }
    } else if (s.phase === 'roll') {
      s.accum += dt
      while (s.accum >= C.dt) {
        s.accum -= C.dt
        const result = step(s.hole, s.ball)
        if (s.ball.hit > 1.3) bus.emit('sound:play', 'bounce')
        if (result !== 'roll') {
          s.phase = result === 'cup' ? 'cup' : s.strokes === C.cap ? 'limit' : 'ready'
          if (s.phase === 'cup') bus.emit('sound:play', 'cup')
          bus.emit('ui:update')
          break
        }
      }
    }
  }
}
