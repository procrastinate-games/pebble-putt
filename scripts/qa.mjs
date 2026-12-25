import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { routes } from '../tests/routes.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
mkdirSync('qa', { recursive: true })
async function run(width, height, touch, standalone) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    locale: 'ru-RU',
  })
  const cdp = await page.context().newCDPSession(page)
  const errors = [],
    requests = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', (req) => requests.push(req.url()))
  const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()))
  const screenshot = (key) => page.screenshot({ path: 'qa/' + width + '-' + key + '.png' })
  const press = (sel) => (touch ? page.tap(sel) : page.click(sel))
  const lang = () => page.evaluate(() => document.documentElement.lang)
  const wait = async (mode, hole) =>
    page.waitForFunction(
      ([m, h]) => {
        const s = JSON.parse(window.render_game_to_text())
        return s.mode === m && s.hole === h
      },
      [mode, hole],
      { timeout: 45000 },
    )
  const drag = async (angle, power, frame) => {
    const dx = Math.sin(angle),
      dy = -Math.cos(angle) * 0.8
    const l = (power * Math.min(width * 0.46, height * 0.42, 230)) / Math.hypot(dx, dy)
    const x = width * 0.5,
      y = height * 0.65
    if (touch) {
      const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
      await send('touchStart', [{ x, y }])
      await send('touchMove', [{ x: x + dx * l, y: y + dy * l }])
      if (frame) await screenshot(frame)
      await send('touchEnd', [])
    } else {
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + dx * l, y + dy * l, { steps: 3 })
      if (frame) await screenshot(frame)
      await page.mouse.up()
    }
  }
  await page.goto(url + (standalone ? 'pebble-putt.html' : ''))
  await page.waitForFunction(() => window.render_game_to_text)
  await page.evaluate(() => document.fonts.ready)
  console.log('Start', width, await state())
  if (standalone) assert.equal(requests.length, 1)
  assert.equal(await lang(), 'en')
  await screenshot('start')
  if (!touch) {
    await page.keyboard.press('ArrowUp')
    assert.ok((await state()).aim)
    await page.keyboard.press('Space')
    assert.equal((await state()).strokes, 1)
    await page.keyboard.press('r')
  }
  await drag(0.48, 0.16)
  await wait('ready', 1)
  assert.equal((await state()).strokes, 1)
  if (touch) await press('#globe')
  else {
    await page.focus('#globe')
    await page.keyboard.press('Enter')
  }
  await screenshot('language')
  await press('[lang=ru]:is(button)')
  assert.equal(await lang(), 'ru')
  assert.equal((await state()).strokes, 1)
  await screenshot('ru')
  await press('#retry')
  assert.equal((await state()).strokes, 0)
  await press('#sound')
  await page.reload()
  await page.waitForFunction(() => window.render_game_to_text)
  assert.equal(await lang(), 'ru')
  assert.equal(await page.getAttribute('#sound', 'title'), 'Включить звук')
  await press('#sound')
  if (!touch) {
    await press('#globe')
    await press('button[lang=en]')
  }
  for (const [i, route] of routes.entries()) {
    await wait('ready', i + 1)
    for (const [n, [a, p]] of route.entries()) {
      await drag(a, p, !n ? 'aim' + (i + 1) : null)
      if (n < route.length - 1) await wait('ready', i + 1)
      console.log(width, i + 1, n + 1, (await state()).mode)
    }
    await wait('cup', i + 1)
    if (i === 1) await screenshot('win')
  }
  await wait('over', 6)
  assert.equal((await state()).best, 12)
  await screenshot('end')
  await press('#again')
  await wait('ready', 1)
  assert.equal((await state()).scores.length, 0)
  assert.equal(await lang(), touch ? 'ru' : 'en')
  await page.reload()
  await page.waitForFunction(() => window.render_game_to_text)
  assert.equal((await state()).best, 12)
  await page.evaluate(() => localStorage.setItem('pg:pebble-putt:locale', 'invalid'))
  await page.reload()
  await page.waitForFunction(() => window.render_game_to_text)
  assert.equal(await lang(), 'en')
  if (touch) {
    await page.setViewportSize({ width: 740, height: 360 })
    await screenshot('landscape')
    await page.addInitScript(() =>
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked')
        },
      }),
    )
    await page.reload()
    await page.waitForFunction(() => window.render_game_to_text)
    await press('#globe')
    await press('button[lang=ru]')
    assert.equal(await lang(), 'ru')
    await screenshot('landscape-ru')
  }
  assert.deepEqual(errors, [])
  console.log(width, 'passed', await state())
  await page.close()
}
try {
  await run(960, 600, false, false)
  await run(360, 740, true, true)
} finally {
  await browser.close()
  await server.close()
}
