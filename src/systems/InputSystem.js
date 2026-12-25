import { CFG as C } from '../core/Constants.js'
import { eventBus as bus } from '../core/EventBus.js'
import { gameState as s } from '../core/GameState.js'

export class InputSystem {
  constructor() {
    let start = null
    const cancel = () => {
      start = null
      bus.emit('putt:aim', null)
    }
    bus.on('hole:load', () => {
      start = null
    })
    window.addEventListener('pointerdown', (e) => {
      bus.emit('sound:init')
      if (
        e.target.closest('button,dialog,#language') ||
        !e.isPrimary ||
        e.button ||
        s.phase !== 'ready' ||
        document.querySelector('dialog[open]')
      )
        return
      document.activeElement?.blur()
      start = { x: e.clientX, y: e.clientY, id: e.pointerId }
      document.body.setPointerCapture(e.pointerId)
      bus.emit('putt:aim', null)
    })
    function aim(e) {
      if (start?.id !== e.pointerId) return
      const x = e.clientX - start.x,
        z = e.clientY - start.y,
        d = Math.hypot(x, z)
      bus.emit(
        'putt:aim',
        d < 7
          ? null
          : { angle: Math.atan2(x, -z / Math.sin(C.pitch)), power: Math.min(1, d / C.dragSize()) },
      )
    }
    window.addEventListener('pointermove', aim)
    window.addEventListener('pointerup', (e) => {
      if (start?.id !== e.pointerId) return
      aim(e)
      start = null
      bus.emit('putt:shoot')
    })
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', (e) => {
      bus.emit('sound:init')
      if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return
      if (e.code === 'Escape') return cancel()
      if (e.code === 'KeyR' && !e.repeat)
        return bus.emit(s.phase === 'over' ? 'game:restart' : 'hole:retry')
      if (s.phase !== 'ready' || start) return
      if (e.code.startsWith('Arrow')) {
        e.preventDefault()
        document.activeElement?.blur()
        const a = { angle: 0, power: 0.62, ...s.aim },
          inc = e.shiftKey ? 0.3 : 1
        if (e.code === 'ArrowLeft') a.angle -= 0.041 * inc
        if (e.code === 'ArrowRight') a.angle += 0.041 * inc
        if (e.code === 'ArrowUp') a.power = Math.min(1, a.power + 0.025 * inc)
        if (e.code === 'ArrowDown') a.power = Math.max(0.025, a.power - 0.025 * inc)
        bus.emit('putt:aim', a)
      }
      if (['Space', 'Enter'].includes(e.code) && !e.target.closest('button') && !e.repeat) {
        e.preventDefault()
        if (s.aim) bus.emit('putt:shoot')
        else bus.emit('putt:aim', { angle: 0, power: 0.62 })
      }
    })
  }
}
