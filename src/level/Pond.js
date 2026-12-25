import * as T from 'three'
import { Batch, mesh, random, TAU, texture, water } from './Garden.js'

function waterMap(ctx, w) {
  const r = random(785)
  ctx.translate(w / 2, w / 2)
  ctx.scale(w / 32, w / 32)
  const g = ctx.createRadialGradient(0, -2, 2, 0, 0, 15)
  g.addColorStop(0, '#52d5bf')
  g.addColorStop(0.51, '#29afa9')
  g.addColorStop(1, '#0a586b')
  ctx.fillStyle = g
  ctx.fillRect(-16, -16, 32, 32)
  for (let i = 0; i < 3200; i++) {
    let x = r() * 32 - 16,
      z = r() * 32 - 16
    ctx.fillStyle = i % 3 ? '#1549570b' : '#b9fff60f'
    ctx.beginPath()
    ctx.ellipse(x, z, 0.15 + r() * 0.86, 0.037 + r() * 0.19, 0, 0, TAU)
    ctx.fill()
    if (i % 6 === 0) {
      ctx.fillStyle = '#beffed59'
      ctx.fillRect(x, z, 0.08 + r() * 0.38, 0.015 + r() * 0.024)
    }
  }
  for (const [x, z, radius] of [
    [-6, -3.4, 2.4],
    [6, 2.7, 2.6],
    [5.87, -5.7, 2.18],
    [-7, 5.6, 2.48],
    [-10, 1, 2.6],
    [10, -1, 2.6],
  ]) {
    const sh = ctx.createRadialGradient(x, z, 0, x, z, radius * 1.52)
    sh.addColorStop(0, '#003552cc')
    sh.addColorStop(0.55, '#004d6477')
    sh.addColorStop(1, '#00566600')
    ctx.fillStyle = sh
    ctx.fillRect(x - 4, z - 4, 8, 8)
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = '#c2ffdd60'
      ctx.lineWidth = 0.024
      ctx.beginPath()
      ctx.ellipse(x, z, radius + i * 0.12, radius * 0.8 + i * 0.12, 0, i * 1.2, i * 1.2 + 2)
      ctx.stroke()
    }
  }
}

export class Pond {
  constructor(scene) {
    let r = random(465)
    const map = texture(1536, waterMap)
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping
    map.repeat.set(3, 3)
    const base = mesh(scene, new T.PlaneGeometry(96, 96), new T.MeshBasicMaterial({ map }), 0, water)
    base.rotation.x = -Math.PI / 2
    const shadows = mesh(
      scene,
      new T.PlaneGeometry(40, 40),
      new T.ShadowMaterial({ opacity: 0.27, color: 0x0c3148 }),
      0,
      water + 0.003,
    )
    shadows.receiveShadow = true
    shadows.rotation.x = -Math.PI / 2
    const b = new Batch(r)
    b.islet(-6, -3.4, 1.22, 'pink')
    b.islet(6, 2.7, 1.16, 'lamp')
    b.islet(5.87, -5.7, 1.05, 'green')
    b.islet(-7, 5.6, 1.24, 'lamp')
    b.islet(-10, 1, 1.4, 'green')
    b.islet(10, -1, 1.26, 'pink')
    b.islet(4, -9, 1.32, 'pink')
    b.islet(-3, 9.3, 1.22, 'green')
    ;[
      [-4.8, 1.5, 0.9],
      [-6.3, 0.73, 0.61],
      [4.94, -2.14, 0.91],
      [4.18, -0.9, 0.52],
      [3.77, 5.42, 0.85],
      [-3.61, -6.8, 0.82],
      [-8, -5.94, 1.12],
      [-9, 4, 0.83],
      [8, -4, 1],
      [9, 4, 0.85],
      [0.67, 6.65, 0.83],
      [-3.4, 5.57, 0.63],
      [1, -7.12, 0.7],
    ].forEach(([x, z, k], i) => b.lily(x, z, k, i % 2 === 0))
    b.finish(scene)
    this.fish = []
    for (let i = 0; i < 6; i++) {
      let color = i % 3 === 0 ? '#ffd267' : '#ff7b49'
      b.rock('#ffefe0', 0, 0, 0, 0.177, 0.09, 0.46)
      b.rock(color, 0, 0.02, -0.18, 0.16, 0.09, 0.23)
      b.rock(color, 0.03, 0.045, 0.112, 0.12, 0.065, 0.15)
      for (let j of [-1, 1]) {
        b.rock(color, j * 0.076, 0.01, 0.46, 0.071, 0.036, 0.188, j * 0.44)
        b.rock('#fbd59a', j * 0.18, 0, 0, 0.073, 0.023, 0.146, j * 0.7)
      }
      const fish = b.finish(scene)
      fish.castShadow = false
      this.fish.push(fish)
    }
    const p = new T.PlaneGeometry(0.14, 0.14).rotateX(-Math.PI / 2)
    const petal = new T.InstancedMesh(
      p,
      new T.MeshBasicMaterial({ color: '#ffd0cb', side: T.DoubleSide }),
      87,
    )
    scene.add(petal)
    this.petals = petal
    this.obj = new T.Object3D()
    this.data = Array.from({ length: petal.count }, () => [r() * 22 - 11, r() * 17 - 8.5, r() * TAU])
  }
  tick(t) {
    this.fish.forEach((f, i) => {
      const s = i % 2 ? 1 : -1,
        a = t * 0.24 + i * 0.62
      f.position.set(
        s * (5.72 + 1.06 * Math.sin(a)),
        water + 0.038 + Math.sin(t * 2 + i) * 0.016,
        4.91 * Math.cos(a + i * 0.11),
      )
      f.rotation.y =
        Math.atan2(-s * 1.06 * Math.cos(a), 4.91 * Math.sin(a + i * 0.11)) + 0.13 * Math.cos(t * 6 + i)
    })
    const o = this.obj
    this.data.forEach(([x, z, a], i) => {
      const flutter = i % 5 === 0
      o.position.set(
        x + Math.cos(a + t * 0.55) * 0.76,
        flutter ? ((((a * 2 + 9 - t * 0.59) % 8) + 8) % 8) - 1 : water + 0.042,
        z + Math.sin(a + t * 0.44) * 0.67,
      )
      o.rotation.set(0, a + t * (flutter ? 1.6 : 0.3), flutter ? Math.cos(t * 3 + a) : 0)
      o.scale.set(0.4 + 0.26 * Math.sin(a), 1, 0.86)
      o.updateMatrix()
      this.petals.setMatrixAt(i, o.matrix)
    })
    this.petals.instanceMatrix.needsUpdate = true
  }
}
