import * as T from 'three'
import { CFG as C } from './Constants.js'
import { eventBus as bus } from './EventBus.js'
import { InputSystem } from '../systems/InputSystem.js'
import { audio } from '../systems/Audio.js'
import { Round } from '../gameplay/Round.js'
import { LevelBuilder } from '../level/LevelBuilder.js'
import { Pond } from '../level/Pond.js'
import { Menu } from '../ui/Menu.js'

export class Game {
  constructor() {
    const renderer = (this.renderer = new T.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    }))
    document.body.prepend(renderer.domElement)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    const scene = (this.scene = new T.Scene())
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
    this.camera.position.set(0, 30 * Math.sin(C.pitch), 30 * Math.cos(C.pitch))
    this.camera.lookAt(0, 0, 0)
    scene.add(new T.HemisphereLight(0xfffaff, 0xb6b9ff, 1.87))
    const sun = new T.DirectionalLight(0xfff1d2, 2.13)
    sun.position.set(-6, 11, -4)
    scene.add(sun)
    sun.castShadow = true
    sun.shadow.mapSize.set(1536, 1536)
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.1, far: 36 })
    sun.shadow.normalBias = 0.027
    sun.shadow.bias = -0.0002
    new InputSystem()
    audio()
    new Menu()
    this.round = new Round()
    this.pond = new Pond(scene)
    this.level = new LevelBuilder(scene)
    bus.on('hole:load', () => {
      renderer.shadowMap.needsUpdate = true
    })
    bus.emit('game:restart')
    this.resize()
    window.addEventListener('resize', () => this.resize())
    document.fonts.ready.then(() => this.resize())
    let last = 0,
      time = 0
    renderer.setAnimationLoop((now) => {
      const dt = Math.max(0, Math.min((now - last) / 1000, C.maxDelta))
      last = now
      if (document.hidden || document.querySelector('dialog[open]')) return
      time += dt
      this.round.update(dt)
      this.level.tick(dt, time)
      this.pond.tick(time)
      renderer.render(scene, this.camera)
    })
  }
  resize() {
    const w = innerWidth,
      h = innerHeight
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, C.maxDPR))
    this.renderer.setSize(w, h)
    const top = parseFloat(getComputedStyle(document.querySelector('header')).top) || 18
    const pad = top + (w <= 820 && h > 500 ? 115 : h <= 500 ? 47 : 66)
    const bot =
      (parseFloat(getComputedStyle(document.querySelector('footer')).bottom) || 18) + (h <= 500 ? 43 : 48)
    const scale = Math.min(w / 8.9, Math.max(164, h - pad - bot) / 9.65)
    const center = h / 2 + (pad - bot) / 2
    Object.assign(this.camera, {
      left: -w / 2 / scale,
      right: w / 2 / scale,
      top: center / scale,
      bottom: (center - h) / scale,
    })
    this.camera.updateProjectionMatrix()
  }
}
