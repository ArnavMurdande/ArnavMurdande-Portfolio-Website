// Seconds, metres and m/s. Run handling in small substeps even on slower phones.
export const finish = 1840
export const slope = (d) => (38 / 117) * Math.cos(d / 117) + (13 / 66) * Math.sin(d / 66)
const bend = (d) => slope(d + 22) - slope(d - 8)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export function advance(g, dt, collect) {
  const turn = bend(g.dist),
    pace = g.speed / 75
  g.clock += dt
  g.stun = Math.max(0, g.stun - dt)
  g.flash = Math.max(0, g.flash - dt)
  g.draft = g.rivals.some(
    (car) => car.dist > g.dist + 5 && car.dist < g.dist + 30 && Math.abs(car.x - g.x) < 1.65,
  )
  const edge = Math.abs(g.x) > 4.93
  g.boost = g.turbo && !g.brake && g.charge > 0.002 && !g.stun
  g.charge = clamp(g.charge + dt * (g.boost ? -0.24 : g.brake ? 0.12 : g.draft ? 0.08 : 0), 0, 1)
  const target = g.stun ? 38 : g.brake ? 34 : edge ? 49 : g.boost ? 94 : g.draft ? 82 : 72
  g.speed += clamp((target - g.speed) * 2.5, -(g.brake ? 54 : 32), g.boost ? 33 : 16) * dt
  const previous = g.dist
  g.dist += g.speed * dt
  const steer = g.aim === null ? g.dir : clamp(((g.aim - 300) / 48 - g.x) * 0.94, -1, 1)
  g.lean += (steer - g.lean) * (1 - Math.exp(-dt * 15))
  g.x = clamp(g.x + (g.lean * 12.8 - turn * 10 * pace * pace) * dt, -5.24, 5.24)
  g.rank = 1
  for (const [i, car] of g.rivals.entries()) {
    const corner = bend(car.dist + 15)
    const desired = car.speed + Math.sin(0.74 * g.clock + i) * 3 - 29 * Math.abs(corner)
    car.dist += dt * desired
    const lane = (i % 2 ? 1 : -1) * (2.55 + 1.32 * Math.sin(i + g.clock * 0.73)) + corner * 7
    car.x += clamp(lane - car.x, -2, 2) * dt
    if (car.dist > g.dist) g.rank++
    if (!g.stun && Math.abs(car.x - g.x) < 2.18 && Math.abs(car.dist - g.dist) < 3.9) {
      g.stun = 0.62
      g.speed *= 0.67
      g.x = clamp(g.x + 1.35 * Math.sign(g.x - car.x || 1), -5.2, 5.2)
    }
  }
  for (const gate of g.gates) {
    if (gate.dist <= previous || gate.dist > g.dist) continue
    if (Math.abs(g.x - gate.x) > 1.86) {
      g.streak = 0
      continue
    }
    g.streak++
    g.charge = Math.min(1, g.charge + 0.17)
    g.banner = gate.name
    g.flash = 0.62
    collect(gate.name)
  }
}
