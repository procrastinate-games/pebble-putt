import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(path, 'utf8')
const notices = read('dist/NOTICES.txt')
const standalone = read('dist/pebble-putt.html')
const template = read('licenses/Game-Creator.txt')
for (const credit of ['OpusGameLabs', 'EventBus.js', 'MIT License', 'ISC License']) {
  assert.ok(template.includes(credit), 'Missing template credit ' + credit)
}
for (const text of [read('node_modules/three/LICENSE'), read('node_modules/@fontsource-variable/nunito/LICENSE'), template]) {
  assert.ok(notices.includes(text), 'Incomplete dist/NOTICES.txt')
  // The offline writer escapes double hyphens in the font license's decorative separators.
  assert.ok(standalone.includes(text.replaceAll('--', '—')), 'Incomplete standalone notices')
}
console.log('Three.js, Nunito and Game Creator notices verified in both outputs.')
