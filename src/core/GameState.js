import { holes } from './Constants.js'
const key = 'pg:pebble-putt:'
function read(name) {
  try {
    return localStorage.getItem(key + name)
  } catch {
    return null
  }
}
export function save(name, value) {
  try {
    localStorage.setItem(key + name, value)
  } catch {}
}
class State {
  constructor() {
    this.locale = read('locale') === 'ru' ? 'ru' : 'en'
    this.muted = read('mute') === '1'
    this.best = Number(read('best')) || 0
    this.reset()
  }
  reset() {
    this.scores = []
    this.newBest = false
    this.load()
  }
  load() {
    this.index = this.scores.length
    this.hole = holes[this.index]
    const [x, z] = this.hole.tee
    Object.assign(this, {
      ball: { x, z, vx: 0, vz: 0 },
      strokes: 0,
      phase: 'ready',
      aim: null,
      timer: 0,
      accum: 0,
    })
  }
  get total() {
    return this.scores.reduce((a, b) => a + b, 0)
  }
  finish() {
    this.phase = 'over'
    this.newBest = !this.best || this.total < this.best
    if (this.newBest) {
      this.best = this.total
      save('best', this.best)
    }
  }
}
export const gameState = new State()
