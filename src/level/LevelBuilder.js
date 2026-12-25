import * as T from 'three'
import { Batch, mesh, random, TAU, texture, turf } from './Garden.js'
import { CFG as C } from '../core/Constants.js'
import { eventBus as bus } from '../core/EventBus.js'
import { gameState as s } from '../core/GameState.js'
import { height } from '../systems/PhysicsSystem.js'

function ring(parent, r, width, color) {
  const o = mesh(
    parent,
    new T.RingGeometry(r - width, r, 56),
    new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }),
  )
  o.rotation.x = -Math.PI / 2
  return o
}
function shade(parent, r) {
  const map = texture(64, (ctx) => {
    let grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
    grad.addColorStop(0, '#142a22cf')
    grad.addColorStop(0.45, '#142a228e')
    grad.addColorStop(1, '#142a2200')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 64, 64)
  })
  const o = mesh(
    parent,
    new T.PlaneGeometry(r, r),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  o.rotation.x = -Math.PI / 2
  return o
}

export class LevelBuilder {
  constructor(scene) {
    this.scene = scene
    this.pin = new T.Group()
    scene.add(this.pin)
    mesh(
      this.pin,
      new T.CylinderGeometry(0.376, 0.37, 0.025, 52),
      new T.MeshBasicMaterial({ color: '#162b27' }),
    )
    ring(this.pin, 0.486, 0.126, '#ffb022').position.y = 0.016
    ring(this.pin, 0.445, 0.07, '#ffffcd').position.y = 0.022
    this.pulse = ring(this.pin, 0.68, 0.026, '#fffebe')
    this.pulse.position.y = 0.024
    const post = new Batch(random(7))
    post.rod('#fff7de', [0, 0, 0], [0, 1.96, 0], 0.035)
    for (let i = 0; i < 4; i++) post.rod('#ef4737', [0, 0.1 + i * 0.36, 0], [0, 0.27 + i * 0.36, 0], 0.037)
    post.rock('#ffd045', 0, 1.98, 0, 0.089, 0.092, 0.089)
    post.finish(this.pin)
    const flagGeom = new T.PlaneGeometry(1, 0.61, 12, 1)
    this.flag = mesh(
      this.pin,
      flagGeom,
      new T.MeshLambertMaterial({
        color: '#ff392d',
        emissive: '#ff3b20',
        emissiveIntensity: 0.42,
        side: T.DoubleSide,
      }),
      0.5,
      1.56,
      0,
    )
    this.flag.castShadow = true
    const ball = (this.ball = mesh(
      scene,
      new T.IcosahedronGeometry(C.radius, 3),
      new T.MeshStandardMaterial({ color: '#fffcf3', roughness: 0.36 }),
    ))
    const flecks = new Batch(random(2))
    for (let i = 0; i < 12; i++) {
      const p = new T.Vector3(flecks.r() - 0.5, flecks.r() - 0.5, flecks.r() - 0.5).setLength(
        C.radius - 0.012,
      )
      flecks.rock('#c7bcb3', ...p.toArray(), 0.027, 0.023, 0.028)
    }
    flecks.finish(ball).castShadow = false
    this.contact = shade(scene, 0.86)
    this.halo = ring(scene, 0.38, 0.042, '#ffffff')
    this.target = ring(scene, 0.195, 0.054, '#fffbd7')
    this.dots = new T.InstancedMesh(
      new T.IcosahedronGeometry(0.063, 1),
      new T.MeshBasicMaterial({ color: '#fffff0' }),
      80,
    )
    this.dots.frustumCulled = false
    scene.add(this.dots)
    this.spark = new T.InstancedMesh(new T.OctahedronGeometry(0.085), new T.MeshBasicMaterial(), 32)
    for (let i = 0; i < this.spark.count; i++)
      this.spark.setColorAt(i, new T.Color(['#ff8b67', '#ffdc4c', '#ffffda'][i % 3]))
    this.spark.frustumCulled = false
    scene.add(this.spark)
    this.tmp = new T.Object3D()
    this.axis = new T.Vector3()
    bus.on('putt:path', (line) => this.path(line))
    bus.on('hole:load', () => this.build())
  }
  build() {
    if (this.root) {
      this.scene.remove(this.root)
      this.root.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose()
          o.material.map?.dispose()
          o.material.dispose()
        }
      })
    }
    this.root = new T.Group()
    this.scene.add(this.root)
    const r = random(120 + s.index)
    turf(this.root, s.hole, r)
    const b = new Batch(r)
    b.rim(s.hole)
    if (s.index === 2) b.lantern(-1.69, -0.12, 2.38, 0.9)
    if (s.index === 2) b.rock('#73aa45', -1.69, -0.57, 2.38, 0.92, 0.6, 0.84)
    b.finish(this.root)
    this.path(null)
    this.ball.rotation.set(0, 0, 0)
    this.pin.position.set(s.hole.cup[0], 0.013, s.hole.cup[1])
    bus.emit('ui:update')
  }
  path(line) {
    this.target.visible = !!line && !line.sink
    this.dots.count = line?.dots.length || 0
    if (!line && s.index === 0 && !s.strokes) {
      this.dots.count = 6
      const o = this.tmp
      for (let i = 0; i < 6; i++) {
        const d = 0.65 + i * 0.31
        o.position.set(s.ball.x + d * 0.24, 0.065, s.ball.z - d * 0.971)
        o.scale.setScalar(1.34 - i * 0.116)
        o.updateMatrix()
        this.dots.setMatrixAt(i, o.matrix)
      }
      this.dots.instanceMatrix.needsUpdate = true
    }
    if (line) {
      const o = this.tmp
      line.dots.forEach(({ x, z }, i) => {
        o.position.set(x, height(s.hole, x, z) + 0.085, z)
        o.scale.setScalar(1)
        o.rotation.set(0, 0, 0)
        o.updateMatrix()
        this.dots.setMatrixAt(i, o.matrix)
      })
      const { x, z } = line.end
      this.target.position.set(x, height(s.hole, x, z) + 0.052, z)
      this.dots.instanceMatrix.needsUpdate = true
    }
    this.pulse.material.color.set(line?.sink ? '#fff633' : '#fffebe')
    this.target.material.color.set('#fff')
    this.dots.material.color.set(line?.sink ? '#fffad1' : '#ffffff')
  }
  tick(dt, t) {
    const p = this.flag.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      let u = p.getX(i) + 0.5
      p.setY(i, (i < 13 ? 1 : -1) * 0.33 * (1 - u) + 0.07 * Math.sin(6 * u - t * 4) * u)
      p.setZ(i, 0.14 * Math.sin(6 * u - t * 4) * u)
    }
    p.needsUpdate = true
    const b = s.ball,
      sink = s.phase === 'cup',
      f = sink ? Math.min(1, s.timer * 5) : 0
    const x = b.x + (s.hole.cup[0] - b.x) * f,
      z = b.z + (s.hole.cup[1] - b.z) * f,
      y = height(s.hole, x, z)
    const speed = Math.hypot(b.vx, b.vz)
    if (speed > 0 && s.phase === 'roll')
      this.ball.rotateOnWorldAxis(this.axis.set(b.vz, 0, -b.vx).normalize(), (speed * dt) / C.radius)
    this.ball.position.set(x, y + C.radius - f * 0.28, z)
    this.ball.scale.set(1 - f, (1 - f) * 0.94, 1 - f)
    this.contact.position.set(x + 0.047, y + 0.022, z + 0.058)
    this.halo.visible = s.phase === 'ready' && !s.aim
    this.halo.position.set(x, y + 0.046, z)
    this.halo.scale.setScalar(1 + 0.12 * Math.sin(4 * t))
    this.pulse.scale.setScalar(0.93 + 0.12 * Math.sin(3 * t))
    this.spark.visible = sink && s.timer < 1.1
    if (this.spark.visible) {
      let q = s.timer / 1.1,
        o = this.tmp
      for (let i = 0; i < this.spark.count; i++) {
        const a = i * 2.39,
          r = (1 + (i % 6) * 0.3) * q
        o.position.set(
          this.pin.position.x + Math.sin(a) * r,
          0.1 + q * (6 + (i % 4) - 8 * q),
          this.pin.position.z + Math.cos(a) * r,
        )
        o.rotation.set(a, q * 7, a + q * 4)
        o.scale.set(1 - q, 2 * (1 - q), 1 - q)
        o.updateMatrix()
        this.spark.setMatrixAt(i, o.matrix)
      }
      this.spark.instanceMatrix.needsUpdate = true
    }
  }
}
