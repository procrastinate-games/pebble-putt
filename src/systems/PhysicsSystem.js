import { CFG as C } from '../core/Constants.js'

export function height(h, x, z) {
  if (!h.hill) return 0
  const [a, b, r, y] = h.hill
  return y * Math.max(0, 1 - ((x - a) ** 2 + (z - b) ** 2) / r ** 2) ** 2
}
export function shot(ball, angle, power) {
  const speed = Math.sqrt(2 * C.drag * C.range * power)
  return { x: ball.x, z: ball.z, vx: speed * Math.sin(angle), vz: -speed * Math.cos(angle) }
}

function bounce(p, x, z, r) {
  const dx = p.x - x,
    dz = p.z - z,
    d2 = dx * dx + dz * dz
  if (d2 >= r * r) return
  const d = Math.sqrt(d2) || 0.00001,
    nx = dx / d,
    nz = dz / d
  p.x = x + nx * r
  p.z = z + nz * r
  const v = p.vx * nx + p.vz * nz
  if (v < 0) {
    p.vx -= nx * v * (1 + C.bounce)
    p.vz -= nz * v * (1 + C.bounce)
    p.hit = Math.max(p.hit, -v)
  }
}
// 120 Hz keeps travel per step below one radius even on a downhill shot.
export function step(h, p) {
  p.hit = 0
  const dt = C.dt
  if (h.hill) {
    const [x, z, r, y] = h.hill,
      dx = p.x - x,
      dz = p.z - z
    const f = (4 * y * C.gravity * dt * Math.max(0, 1 - (dx * dx + dz * dz) / (r * r))) / (r * r)
    p.vx += dx * f
    p.vz += dz * f
  }
  const speed = Math.hypot(p.vx, p.vz)
  const k = speed > 0 ? Math.max(0, 1 - (C.drag * dt) / speed) : 0
  p.vx *= k
  p.vz *= k
  p.x += p.vx * dt
  p.z += p.vz * dt
  const path = h.path
  for (let i = 0; i < path.length; i++) {
    const [ax, az] = path[i],
      [bx, bz] = path[(i + 1) % path.length]
    const dx = bx - ax,
      dz = bz - az
    const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz)))
    bounce(p, ax + dx * t, az + dz * t, C.radius)
  }
  for (const [x, z, r] of h.rocks) bounce(p, x, z, r + C.radius)
  if (speed < C.capture && Math.hypot(p.x - h.cup[0], p.z - h.cup[1]) < C.cup) return 'cup'
  if (speed <= C.drag * dt) return 'stop'
  return 'roll'
}

export function preview(h, p) {
  const dots = []
  let last = { ...p },
    result
  for (let i = 0; i < 480; i++) {
    result = step(h, p)
    if (result !== 'roll') break
    if (Math.hypot(p.x - last.x, p.z - last.z) > 0.285) {
      dots.push((last = { ...p }))
    }
  }
  return { dots, end: p, sink: result === 'cup' }
}
