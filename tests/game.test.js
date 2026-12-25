import { test } from 'node:test'
import assert from 'node:assert/strict'
import { holes, par } from '../src/core/Constants.js'
import { gameState as s } from '../src/core/GameState.js'
import { eventBus as bus } from '../src/core/EventBus.js'
import { Round } from '../src/gameplay/Round.js'
import { shot, step, preview } from '../src/systems/PhysicsSystem.js'
import { locales } from '../src/ui/locales.js'
import { routes } from './routes.js'
import game from '../public/game.json' with { type: 'json' }

test('manifest and translations', () => {
  assert.equal(game.slug, 'pebble-putt')
  assert.equal(game.dimension, '3D')
  assert.equal(game.status, 'published')
  assert.equal(game.languages, 'English, Russian')
  assert.deepEqual(Object.keys(locales.en).sort(), Object.keys(locales.ru).sort())
  for (const locale of Object.values(locales))
    for (const str of Object.values(locale)) assert.ok(str.trim())
})
test('guides agree with full run, clean restart and cap', () => {
  const round = new Round()
  assert.equal(par, 16)
  for (const [i, route] of routes.entries()) {
    assert.equal(s.index, i)
    for (const [j, [angle, power]] of route.entries()) {
      const line = preview(s.hole, shot(s.ball, angle, power))
      assert.equal(line.sink, j === route.length - 1)
      bus.emit('putt:aim', { angle, power })
      bus.emit('putt:shoot')
      while (s.phase === 'roll') round.update(0.05)
      assert.equal(s.ball.x, line.end.x)
      assert.equal(s.ball.z, line.end.z)
      if (line.sink) round.update(2)
    }
  }
  assert.equal(s.phase, 'over')
  assert.equal(s.best, 12)
  bus.emit('game:restart')
  assert.equal(s.strokes, 0)
  assert.equal(s.total, 0)
  for (let i = 0; i < 6; i++) {
    bus.emit('putt:aim', { angle: 1.55, power: 0.05 })
    bus.emit('putt:shoot')
    while (s.phase === 'roll') round.update(0.06)
  }
  assert.equal(s.phase, 'limit')
  round.update(2)
  assert.equal(s.total, 7)
  bus.emit('hole:retry')
  assert.equal(s.total, 7)
  assert.equal(s.best, 12)
})
test('shot sweep stays inside each bank and comes to rest', () => {
  for (const h of holes)
    for (let i = 0; i < 140; i++) {
      const p = shot({ x: h.tee[0], z: h.tee[1] }, i * 2.39, i % 2 ? 1 : (i + 1) / 140)
      let n = 0
      while (step(h, p) === 'roll' && n++ < 600) assert.ok(Math.abs(p.x) < 4 && Math.abs(p.z) < 5)
      assert.ok(n < 480)
    }
})
