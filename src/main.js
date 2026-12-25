import './style.css'
import { Game } from './core/Game.js'
import { gameState as s } from './core/GameState.js'
import { locales } from './ui/locales.js'
if (!document.createElement('canvas').getContext('webgl2')) {
  document.body.textContent = locales[s.locale].error
} else {
  const game = new Game()
  window.render_game_to_text = () =>
    JSON.stringify({
      mode: s.phase,
      hole: s.index + 1,
      strokes: s.strokes,
      par: s.hole.par,
      scores: s.scores,
      best: s.best,
      ball: s.ball,
      cup: s.hole.cup,
      aim: s.aim,
      calls: game.renderer.info.render.calls,
      triangles: game.renderer.info.render.triangles,
      memory: game.renderer.info.memory,
    })
}
