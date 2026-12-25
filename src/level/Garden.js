import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { height } from '../systems/PhysicsSystem.js'

export const TAU = Math.PI * 2
export const water = -0.76
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function mesh(parent, g, m, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(g, m)
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}

export function texture(size, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  paint(canvas.getContext('2d'), size)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Baked-in surface variation and contact shadows keep the green legible at phone scale.
export function turf(root, h, rng) {
  const map = texture(1024, (ctx, w) => {
    ctx.translate(w / 2, w / 2)
    ctx.scale(w / 12, w / 12)
    ctx.beginPath()
    for (const [x, z] of h.path) ctx.lineTo(x, z)
    ctx.closePath()
    const c = ctx.createLinearGradient(-3, -5, 2, 5)
    c.addColorStop(0, '#bfdf66')
    c.addColorStop(0.55, '#8dc954')
    c.addColorStop(1, '#67b557')
    ctx.fillStyle = c
    ctx.fill()
    ctx.clip()
    ctx.strokeStyle = '#357a41'
    ctx.lineWidth = 0.31
    ctx.stroke()
    ctx.save()
    ctx.rotate(-0.43)
    ctx.fillStyle = '#fff9ab18'
    for (let i = -8; i < 8; i += 1.67) ctx.fillRect(-10, i, 20, 0.835)
    ctx.restore()
    for (let i = 0; i < 19000; i++) {
      ctx.fillStyle = rng() > 0.5 ? '#fffbab37' : '#1267301c'
      ctx.fillRect(rng() * 8 - 4, rng() * 10 - 5, 0.011 + rng() * 0.028, 0.022)
    }
    for (const [x, z, r] of h.rocks) {
      let shade = ctx.createRadialGradient(x, z, r * 0.8, x, z, r * 1.6)
      shade.addColorStop(0, '#204434ac')
      shade.addColorStop(1, '#20443400')
      ctx.fillStyle = shade
      ctx.fillRect(x - 2 * r, z - 2 * r, 4 * r, 4 * r)
    }
    if (h.hill) {
      let [x, z, r] = h.hill
      for (let j = 0.24; j < 1; j += 0.21) {
        ctx.beginPath()
        ctx.arc(x, z, r * j, 0, TAU)
        ctx.lineWidth = 0.026
        ctx.strokeStyle = '#f9ffc766'
        ctx.stroke()
      }
    }
    const [x, z] = h.cup
    const glow = ctx.createRadialGradient(x, z, 0.35, x, z, 1.05)
    glow.addColorStop(0, '#fff64b')
    glow.addColorStop(0.48, '#fff96575')
    glow.addColorStop(1, '#fff06100')
    ctx.fillStyle = glow
    ctx.fillRect(x - 1.1, z - 1.1, 2.2, 2.2)
  })
  const n = h.hill ? 80 : 1,
    g = new T.PlaneGeometry(12, 12, n, n).rotateX(-Math.PI / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, height(h, p.getX(i), p.getZ(i)))
  g.computeVertexNormals()
  mesh(root, g, new T.MeshLambertMaterial({ map, alphaTest: 0.5 })).receiveShadow = true
}

export class Batch {
  constructor(rng) {
    this.r = rng
    this.list = []
  }
  add(g, color, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rz = 0, rx = 0) {
    if (g.index) g = g.toNonIndexed()
    g.deleteAttribute('uv')
    const rgb = new T.Color(color),
      colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.scale(sx, sy, sz).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z)
    this.list.push(g)
  }
  finish(root) {
    const obj = mesh(root, mergeGeometries(this.list), new T.MeshLambertMaterial({ vertexColors: true }))
    obj.receiveShadow = obj.castShadow = true
    this.list = []
    return obj
  }
  rock(c, ...args) {
    this.add(new T.DodecahedronGeometry(1), c, ...args)
  }
  rod(c, a, b, r, t = r) {
    let A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      dir = B.clone().sub(A)
    const g = new T.CylinderGeometry(t, r, dir.length(), 8)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()))
    this.add(g, c, ...A.lerp(B, 0.5).toArray())
  }
  pick(colors) {
    return colors[Math.floor(this.r() * colors.length)]
  }
  rim(h) {
    const curve = new T.CurvePath()
    h.path.forEach((v, i) =>
      curve.add(new T.LineCurve(new T.Vector2(...v), new T.Vector2(...h.path[(i + 1) % h.path.length]))),
    )
    const n = Math.round(curve.getLength() / 0.86)
    for (let i = 0; i < n; i++) {
      const a = curve.getPoint(i / n),
        b = curve.getPoint((i + 1) / n),
        v = b.clone().sub(a)
      const length = v.length(),
        rot = -v.angle()
      const mid = a.lerp(b, 0.5),
        dx = v.y / length,
        dz = -v.x / length
      const color = this.pick(['#eacda6', '#e4c29b', '#f2d5a9', '#f7ddb7', '#eacda6'])
      this.add(
        new RoundedBoxGeometry(length + 0.052, 0.46, 0.47, 1, 0.062),
        color,
        mid.x + dx * 0.22,
        0.035 + this.r() * 0.024,
        mid.y + dz * 0.22,
        1,
        1,
        1,
        rot,
      )
      this.add(
        new RoundedBoxGeometry(length + 0.18, 0.68, 0.5, 1, 0.05),
        '#89664e',
        mid.x + dx * 0.15,
        -0.48,
        mid.y + dz * 0.15,
        1,
        1,
        1,
        rot,
      )
      if (this.r() < 0.46) {
        for (let j = 0; j < 4; j++)
          this.rock(
            this.pick(['#659834', '#a3c537', '#78ac32']),
            mid.x + dx * 0.46 + (this.r() - 0.5) * 0.49,
            -0.19,
            mid.y + dz * 0.46 + (this.r() - 0.5) * 0.42,
            0.25,
            0.19,
            0.24,
            j,
          )
      }
    }
    for (const [x, z, r] of h.rocks) {
      this.add(new T.CylinderGeometry(r * 0.81, r, 0.69 * r, 10), '#586574', x, r * 0.31, z)
      this.rock('#869294', x, r * 0.66, z, r * 0.9, r * 0.49, r * 0.87, 1)
      this.rock('#94b837', x - r * 0.18, r * 0.97, z, r * 0.64, 0.22 * r, r * 0.59)
      this.tuft(x - r * 0.12, r, z, r * 0.95)
      this.flower(x + 0.13, r * 1.12, z, 0.15, '#fff5cd')
    }
  }
  flower(x, y, z, r, color) {
    for (let i = 0; i < 6; i++) {
      let a = (i * TAU) / 6
      this.rock(
        color,
        x + Math.cos(a) * r * 0.56,
        y,
        z - Math.sin(a) * r * 0.56,
        r * 0.64,
        r * 0.32,
        r * 0.39,
        a,
        0.32,
      )
    }
    this.rock('#ffb932', x, y + r * 0.24, z, r * 0.42, r * 0.27, r * 0.42)
  }
  tuft(x, y, z, k) {
    for (let i = 0; i < 7; i++) {
      let a = i * 2.39
      this.rock(
        this.pick(['#69a637', '#acd336', '#448843']),
        x + Math.cos(a) * k * 0.16,
        y + k * 0.19,
        z - Math.sin(a) * k * 0.16,
        k * 0.36,
        k * 0.083,
        k * 0.12,
        a,
        0.38 + this.r() * 0.93,
      )
    }
  }
  lily(x, z, k = 1, bloom = true) {
    for (let i = 0; i < 3; i++) {
      const a = this.r() * TAU,
        r = (0.56 - i * 0.132) * k
      const X = x + (i ? Math.cos(a) * k * 0.72 : 0),
        Z = z + (i ? Math.sin(a) * k * 0.72 : 0)
      this.add(
        new T.CylinderGeometry(r, r, 0.055, 12, 1, false, a, TAU - 0.35),
        this.pick(['#61ad55', '#89c546', '#42a564']),
        X,
        water + 0.034 + i * 0.018,
        Z,
      )
    }
    if (bloom) this.flower(x, water + 0.2, z, 0.33 * k, '#ffb9cf')
  }
  lantern(x, y, z, k) {
    const part = (r, t, a, b, c) =>
      this.add(
        new T.CylinderGeometry(t * k, r * k, (b - a) * k, 4),
        c,
        x,
        y + (a + b) * 0.5 * k,
        z,
        1,
        1,
        1,
        0.79,
      )
    part(0.52, 0.38, 0, 0.24, '#667579')
    part(0.24, 0.23, 0.22, 0.85, '#a5a599')
    part(0.5, 0.53, 0.78, 0.96, '#798488')
    part(0.375, 0.375, 0.96, 1.42, '#ffdb77')
    const light = this.list.at(-1).attributes.color
    for (let i = 0; i < light.count; i++) light.setXYZ(i, 3, 1.5, 0.27)
    for (let i = 0; i < 4; i++) {
      const X = x + ((i % 2) - 0.5) * 0.49 * k,
        Z = z + ((i >> 1) - 0.5) * 0.49 * k
      this.rod('#5e4d43', [X, y + 0.94 * k, Z], [X, y + 1.43 * k, Z], 0.046 * k)
    }
    part(0.77, 0.68, 1.41, 1.5, '#39495d')
    part(0.68, 0.17, 1.5, 1.85, '#516277')
    this.rock('#75868b', x, y + 1.97 * k, z, 0.16 * k, 0.18 * k, 0.16 * k)
  }
  tree(x, y, z, k, pink) {
    const bark = '#664039'
    this.rod(bark, [x, y, z], [x + 0.18 * k, y + 1.13 * k, z], 0.23 * k, 0.14 * k)
    const shades = pink
      ? ['#ec6787', '#ff94aa', '#ffb8bf', '#ffced2']
      : ['#206a56', '#389853', '#6ab645', '#a0ce47']
    for (let i = 0; i < 6; i++) {
      const a = i * 2.39,
        X = x + Math.sin(a) * k * (i ? 0.86 : 0.1),
        Z = z + Math.cos(a) * k * (i ? 0.84 : 0.1),
        Y = y + k * (i ? 1.35 + this.r() * 0.85 : 2.55)
      this.rod(bark, [x + 0.13 * k, y + 0.84 * k, z], [X, Y, Z], 0.115 * k, 0.06 * k)
      this.rock(shades[0], X, Y, Z, k * 0.93, k * 0.62, k * 0.85, a)
      for (let j = 0; j < 5; j++) {
        this.rock(
          shades[j < 3 ? 1 : j - 1],
          X + k * 0.45 * Math.cos(j * 2.4),
          Y + k * (0.08 + j * 0.097),
          Z + k * 0.43 * Math.sin(j * 2.4),
          k * 0.59,
          k * 0.41,
          k * 0.53,
          j,
        )
      }
    }
  }
  islet(x, z, k, type) {
    this.rock('#455165', x, water - 0.25, z, 1.74 * k, 0.84 * k, 1.43 * k)
    this.rock('#83af3f', x, water + 0.14 * k, z, 1.6 * k, 0.58 * k, 1.38 * k)
    for (let i = 0; i < 13; i++) {
      const a = (i * TAU) / 13,
        X = x + Math.sin(a) * k * 1.48,
        Z = z + Math.cos(a) * k * 1.25
      const r = (0.32 + this.r() * 0.4) * k
      this.rock(
        this.pick(['#576372', '#7a8990', '#869593']),
        X,
        water + 0.02,
        Z,
        r,
        r * 0.75,
        r * 0.91,
        a,
        this.r() * 0.35,
      )
      if (i % 2) this.tuft(X, water + r * 0.59, Z, k * 0.94)
      if (i % 3 === 0) this.flower(X, water + r * 0.75, Z, 0.21 * k, '#fffbd9')
    }
    if (type === 'lamp') this.lantern(x, water + 0.64 * k, z, k)
    else this.tree(x, water + 0.55 * k, z, k, type === 'pink')
  }
}
