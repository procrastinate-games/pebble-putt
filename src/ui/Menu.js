import { gameState as s, save } from '../core/GameState.js'
import { eventBus as bus } from '../core/EventBus.js'
import { holes, par } from '../core/Constants.js'
import { locales } from './locales.js'
const $ = (sel) => document.querySelector(sel)
export class Menu {
  constructor() {
    const dialog = $('dialog')
    $('#globe').onclick = () => dialog.showModal()
    dialog.onclick = (e) => {
      if (e.target.matches('button')) {
        s.locale = e.target.lang
        save('locale', s.locale)
        this.render()
      }
      dialog.close()
    }
    $('#retry').onclick = () => bus.emit('hole:retry')
    $('#again').onclick = () => bus.emit('game:restart')
    $('#sound').onclick = () => {
      s.muted = !s.muted
      save('mute', s.muted ? 1 : 0)
      this.render()
      bus.emit('sound:init')
      bus.emit('sound:play', 'bounce')
    }
    bus.on('ui:update', () => this.render())
  }
  render() {
    const l = locales[s.locale],
      over = s.phase === 'over',
      cup = s.phase === 'cup',
      limit = s.phase === 'limit'
    document.documentElement.lang = s.locale
    for (const b of document.querySelectorAll('dialog button'))
      b.setAttribute('aria-pressed', String(b.lang === s.locale))
    $('#globe span').textContent = s.locale.toUpperCase()
    for (const [id, title] of [
      ['sound', s.muted ? l.unmute : l.mute],
      ['retry', l.retry],
    ]) {
      const b = $('#' + id)
      b.title = title
      b.setAttribute('aria-label', title)
    }
    $('#off').style.display = s.muted ? '' : 'none'
    $('#on').style.display = s.muted ? 'none' : ''
    $('#retry').hidden = over
    $('#score').hidden = over
    $('#end').hidden = !over
    for (const key of ['hole', 'par', 'strokes', 'again']) $('#' + key).textContent = l[key]
    $('#index').innerHTML = s.index + 1 + '<em> / ' + holes.length + '</em>'
    $('#count').textContent = s.strokes
    $('#goal').textContent = s.hole.par
    $('#tip').hidden = !!s.aim
    $('footer').hidden = over || cup || limit
    const hint =
      s.phase === 'roll'
        ? 'rolling'
        : !s.strokes && s.index === 3
          ? 'hill'
          : !s.strokes && s.index === 1
            ? 'bank'
            : 'tip'
    $('#tip span').textContent = l[hint]
    $('#tip svg').style.display = hint === 'tip' ? '' : 'none'
    $('#power').hidden = !s.aim
    if (s.aim) {
      const pct = Math.round(s.aim.power * 100) + '%'
      $('#power label').textContent = l.power
      $('#power i').style.width = pct
      $('#power b').textContent = pct
    }
    $('#toast').hidden = !cup && !limit
    $('#toast').textContent = limit
      ? l.limit
      : s.strokes === 1
        ? l.one
        : s.strokes < s.hole.par
          ? l.under
          : s.strokes === s.hole.par
            ? l.even
            : l.done
    if (over) {
      $('h2').textContent = l.complete
      $('article p').textContent = l.total + ' ' + s.total + '  ·  ' + l.par + ' ' + par
      $('#card').innerHTML = holes
        .map(
          (h, i) =>
            '<div><small>' + l.hole + ' ' + (i + 1) + '</small><strong>' + s.scores[i] + '</strong></div>',
        )
        .join('')
      $('h3').textContent = s.newBest ? l.record : l.best + ' ' + s.best
      $('#again').focus()
    }
  }
}
