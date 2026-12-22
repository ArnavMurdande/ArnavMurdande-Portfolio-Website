import { cue } from './gameAudio'
const rand = (a, b) => a + Math.random() * (b - a)
const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
const duration = 36
const flight = 0.32

export function setup(siege, preview = false) {
  const targets = (
    siege
      ? [
          [6, 115, 251],
          [7, 297, 182],
          [8, 464, 237],
        ]
      : [
          [2, 155, 167],
          [1, 320, 113],
          [0, 468, 195],
          [3, 345, 303],
          [4, 524, 352],
        ]
  ).map(([id, x, y]) => ({ x, y, id, vx: 0, angle: 0, hp: id === 7 ? 2 : 1 }))
  return {
    siege,
    time: 0,
    lives: 3,
    score: 0,
    combo: 0,
    spawn: 0.28,
    targets: preview ? targets : [],
    trail: [],
    shots: [],
    fx: [],
    lane: 0,
    reload: 0,
    hit: 0,
    kick: 0,
    goal: siege ? 14 : 48,
    last: -1,
    mag: 4,
  }
}
function spawn(g) {
  const level = Math.floor(g.time / 12)
  if (g.siege) {
    const lane = g.lane++ % 3,
      dir = lane === 1 ? -1 : 1
    const id = g.lane % 5 === 0 ? 8 : Math.random() < 0.24 + 0.12 * level ? 7 : 6
    const y = 154 + lane * 61
    g.targets.push({
      id,
      x: dir === 1 ? -56 : 656,
      y,
      base: y,
      vx: dir * rand(113, 145) * (1 + 0.26 * level) * (id === 7 ? 0.82 : 1),
      angle: 0,
      hp: id === 7 ? 2 : 1,
    })
    g.spawn = rand(0.99, 1.26) - 0.215 * level
  } else {
    const total = 2 + (Math.random() < 0.45 + level * 0.24 ? 1 : 0) + Number(level === 2)
    const danger = Math.random() < 0.48 + 0.21 * level
    const count = total + Number(danger),
      mine = danger ? Math.floor(rand(0, count)) : -1
    for (let i = 0; i < count; i++) {
      const target = rand(95, 111) + (i * 394) / (count - 1)
      // Keep both sides of the arc playable, including the outer lanes.
      const x = target + rand(-Math.min(580 - target, 105), Math.min(target - 20, 105))
      const apex = rand(90, 216),
        gravity = 1050 + level * 380
      const vy = -Math.sqrt(2 * gravity * (530 - apex))
      const vx = (target - x) / (-vy / gravity)
      g.targets.push({
        id: i === mine ? 4 : Math.floor(rand(0, 4)),
        x,
        y: 530,
        vx,
        vy,
        gravity,
        delay: i * 0.084,
        angle: rand(-0.5, 0.5),
      })
    }
    g.spawn = rand(1.65, 1.95) - 0.23 * level
  }
}
function burst(g, x, y, color, n = 14) {
  for (let i = 0; i < n; i++)
    g.fx.push({
      x,
      y,
      vx: rand(-211, 211),
      vy: rand(-255, 65),
      life: rand(0.25, 0.56),
      color,
      size: rand(3, 8),
    })
}
function damage(g, x, y) {
  g.lives = Math.max(0, g.lives - 1)
  g.combo = 0
  g.hit = 0.31
  cue('impact')
  burst(g, x, y, '#ff5a2a', 24)
  g.fx.push({
    x: clamp(x, 58, 532),
    y: clamp(y, 92, 418),
    label: '−1 ♥',
    color: '#ff8265',
    vx: 0,
    vy: -58,
    life: 0.7,
  })
}
function award(g, target) {
  g.combo = g.time - g.last < (g.siege ? 1.8 : 0.42) ? g.combo + 1 : 1
  g.last = g.time
  g.score++
  const { id, x, y } = target
  target.dead = true
  if (g.siege) {
    burst(g, x, y, '#ff9824', 26)
    burst(g, x, y, '#fffbbe')
    cue('impact')
  } else {
    for (const dir of [-1, 1]) g.fx.push({ id, dir, x, y, vx: dir * 110, vy: -110, life: 0.47 })
    burst(g, x, y, ['#ff212a', '#ffaf26', '#a0eb48', '#d982ff'][id])
    cue('slice')
  }
  if (g.combo > 1) g.fx.push({ x, y, label: g.combo + ' chain', vx: 0, vy: -68, life: 0.6, color: '#ffeb69' })
}
export function input(g, x, y, action) {
  if (g.siege) {
    g.aim = action === 'up' ? null : { x, y }
    if (action === 'up' && g.reload <= 0) {
      g.shots.push({ x, y, t: 0 })
      g.mag--
      if (!g.mag) {
        g.mag = 4
        g.reload = 1.12
      } else g.reload = 0.38
      g.kick = 0.23
      cue('shot')
    }
    return
  }
  if (action === 'down') {
    g.trail = []
    g.anchor = { x, y }
  }
  const start = g.anchor
  if (!start) return
  g.trail.push({ x, y, t: g.time })
  const dx = x - start.x,
    dy = y - start.y,
    len = dx * dx + dy * dy
  if (len < 64) return
  g.anchor = { x, y }
  for (const f of g.targets) {
    if (f.dead || f.delay > 0) continue
    const k = clamp(((f.x - start.x) * dx + (f.y - start.y) * dy) / len, 0, 1)
    if (Math.hypot(start.x + dx * k - f.x, start.y + dy * k - f.y) > (f.id === 4 ? 27 : 37)) continue
    g.kick = 0.21
    if (f.id === 4) {
      damage(g, f.x, f.y)
      f.dead = true
    } else award(g, f)
  }
}
function impact(g, s) {
  const targets = g.targets
    .filter((t) => !t.dead)
    .map((t) => ({ t, d: Math.hypot((s.x - t.x) * 0.81, s.y - t.y) }))
    .sort((a, b) => a.d - b.d)
  const hit = targets[0]
  if (!hit || hit.d > 39) {
    burst(g, s.x, s.y, '#cfffff')
    g.combo = 0
    return
  }
  const t = hit.t
  if (t.id === 8) {
    damage(g, t.x, t.y)
    t.dead = true
  } else if (--t.hp === 0) award(g, t)
  else {
    cue('impact')
    burst(g, t.x, t.y, '#ffb626')
    t.flash = 0.2
  }
}
export function step(g, dt) {
  g.time += dt
  g.spawn -= dt
  if (g.spawn <= 0 && duration - g.time > 1.3) spawn(g)
  for (const k of ['reload', 'hit', 'kick']) g[k] = Math.max(0, g[k] - dt)
  for (const t of g.targets) {
    if (t.dead) continue
    if (t.delay > 0) {
      t.delay -= dt
      continue
    }
    t.x += dt * t.vx
    if (g.siege) {
      t.flash = Math.max(0, (t.flash || 0) - dt)
      t.y = t.base + Math.sin(g.time * 3 + t.base) * 7
      t.angle = 0.063 * Math.cos(g.time * 3 + t.base)
      if ((t.vx > 0 && t.x > 638) || (t.vx < 0 && t.x < -38)) {
        if (t.id !== 8) damage(g, t.x, t.y)
        t.dead = true
      }
    } else {
      t.vy += t.gravity * dt
      t.y += dt * t.vy
      t.angle += dt * t.vx * 0.007
      if (t.vy > 0 && (t.y > 508 || t.x < -33 || t.x > 633)) {
        if (t.id !== 4) damage(g, t.x, 405)
        t.dead = true
      }
    }
  }
  g.shots = g.shots.filter((s) => {
    s.t += dt / flight
    if (s.t < 1) return true
    impact(g, s)
    return false
  })
  g.targets = g.targets.filter((t) => !t.dead)
  g.trail = g.trail.filter((p) => g.time - p.t < 0.125)
  g.fx = g.fx.filter((p) => {
    p.x += dt * p.vx
    p.y += dt * p.vy
    if (!p.label) p.vy += dt * 970
    p.life -= dt
    return p.life > 0
  })
  if (!g.lives || g.time >= duration || g.score >= g.goal) {
    g.done = true
    g.won = g.lives > 0 && g.score >= g.goal
    cue(g.won ? 'finish' : 'lost')
  }
}

// The scenery is baked once per stage, including the HUD contrast gradient.
export function scenery(image, siege) {
  const layer = document.createElement('canvas')
  layer.width = 900
  layer.height = 720
  const c = layer.getContext('2d')
  c.drawImage(image, 0, siege ? image.height / 2 : 0, image.width, image.height / 2, 0, 0, 900, 720)
  const shade = c.createLinearGradient(0, 0, 0, 720)
  shade.addColorStop(0, '#04162af7')
  shade.addColorStop(0.17, '#06132900')
  shade.addColorStop(0.79, '#06132900')
  shade.addColorStop(1, '#04162adb')
  c.fillStyle = shade
  c.fillRect(0, 0, 900, 720)
  return layer
}
function sprite(c, sheet, id, x, y, size, angle, half = 0, mirror = false) {
  const unit = sheet.width / 3
  const [left, right] = id === 7 ? [1, 2.126] : id === 8 ? [2.135, 3] : [id % 3, (id % 3) + 1]
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  if (mirror) c.scale(-1, 1)
  if (half) {
    c.beginPath()
    c.rect(half === 1 ? 0 : -size / 2, -size / 2, size / 2, size)
    c.clip()
  }
  c.drawImage(
    sheet,
    left * unit,
    Math.floor(id / 3) * unit,
    unit * (right - left),
    unit,
    -size / 2,
    -size / 2,
    size,
    size,
  )
  c.restore()
}
function line(c, points, width, color) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  for (const p of points) c.lineTo(p.x, p.y)
  c.stroke()
}
function text(c, value, x, y, size, color = '#fff9d7', align = 'center') {
  c.fillStyle = color
  c.strokeStyle = '#091d34'
  c.lineWidth = 4
  c.textAlign = align
  c.font = '900 ' + size + 'px Arial, sans-serif'
  c.strokeText(value, x, y)
  c.fillText(value, x, y)
}
function orb(c, x, y, size, col) {
  c.beginPath()
  c.arc(x, y, size, 0, Math.PI * 2)
  c.fillStyle = col
  c.fill()
}
export function drawScene(c, g, { back, loot, fighters }) {
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.drawImage(back, 0, 0, 600, 480)
  const { siege, time: t } = g
  const kick = Math.sin(g.kick * 13)
  // Individual cutouts keep the slingshot clear of the lanes and the blade below the fruit.
  c.save()
  c.translate(siege ? 502 + kick * 14 : 95 + kick * 38, 392 + 3 * Math.sin(t * 4))
  c.rotate((siege ? 0.08 : -0.21) * kick)
  const w = fighters.width / 2,
    h = fighters.height
  if (siege) {
    c.beginPath()
    c.moveTo(-103, -116)
    c.lineTo(103, -116)
    c.lineTo(103, 92)
    c.lineTo(-103, 92)
    c.lineTo(-103, 7)
    c.lineTo(-57, -36)
    c.lineTo(-57, -41)
    c.lineTo(-103, -41)
    c.closePath()
    c.clip()
    c.drawImage(fighters, w, 0, w, h, -103, -116, 206, 206)
  } else {
    c.beginPath()
    c.moveTo(-128, -130)
    c.lineTo(114, -130)
    c.lineTo(114, -34)
    c.lineTo(163, -34)
    c.lineTo(163, 4)
    c.lineTo(102, 4)
    c.lineTo(102, 120)
    c.lineTo(-128, 120)
    c.closePath()
    c.clip()
    c.drawImage(fighters, 0, 0, w * 1.2, h, -110, -116, 264, 220)
  }
  c.restore()
  for (const f of g.targets) {
    if (f.dead || f.delay > 0) continue
    const { x, y, id } = f
    if (siege) {
      const direction = Math.sign(f.vx) || 1
      for (let j = 0; j < 10; j++) {
        const dx = (j * 11 + t * 96) % 108
        orb(c, x - dx * direction, y + 37 + 4 * Math.sin(dx + j), 4 - dx / 35, '#defaffad')
      }
      sprite(c, loot, id, x, y, id === 7 ? 109 : 96, f.angle, 0, direction < 0)
      if (id === 7)
        for (let n = 0; n < 2; n++) {
          c.fillStyle = '#112036'
          c.fillRect(x - 23 + n * 24, y - 51, 23, 9)
          c.fillStyle = n < f.hp ? '#ff6043' : '#444'
          c.fillRect(x - 21 + n * 24, y - 49, 19, 5)
        }
      if (f.flash) orb(c, x, y, 18, '#fff6cfa1')
    } else {
      sprite(c, loot, id, x, y, id === 4 ? 78 : 87, f.angle)
    }
  }
  for (const p of g.fx) {
    c.globalAlpha = clamp(p.life * 5, 0, 1)
    if (p.label) text(c, p.label, p.x, p.y, 24, p.color)
    else if (p.dir) sprite(c, loot, p.id, p.x, p.y, 85, p.dir * (0.5 - p.life) * 3, p.dir)
    else orb(c, p.x, p.y, p.size * p.life * 2, p.color)
  }
  c.globalAlpha = 1
  if (siege) {
    if (g.aim) {
      const { x, y } = g.aim
      c.lineWidth = 3
      c.strokeStyle = '#fff'
      c.beginPath()
      c.arc(x, y, 31, 0, 7)
      c.stroke()
      for (let i = 1; i < 11; i++)
        orb(
          c,
          401 + ((x - 401) * i) / 11,
          320 + ((y - 320) * i) / 11 - 63 * Math.sin((i * Math.PI) / 11),
          3,
          '#ffed8b',
        )
    }
    for (const s of g.shots) {
      const x = 401 + (s.x - 401) * s.t,
        y = 320 + (s.y - 320) * s.t - 63 * Math.sin(s.t * Math.PI)
      orb(c, x, y, 12, '#ff592c')
      orb(c, x, y, 8, '#ffda41')
      orb(c, x - 2, y - 3, 4, '#fff')
    }
    for (let i = 0; i < 4; i++) {
      orb(c, 36 + i * 28, 409, 10, '#0b2336')
      if (i < g.mag && g.reload <= 0.38) orb(c, 36 + i * 28, 409, 7, '#ffda67')
    }
    text(c, g.reload > 0.38 ? 'RELOAD' : 'USOPP', 22, 458, 28, '#ffdf75', 'left')
  } else {
    line(c, g.trail, 14, '#18fff08c')
    line(c, g.trail, 5, '#fff')
    text(c, 'ZORO', 576, 458, 28, '#b4ffad', 'right')
  }
  text(c, g.score + ' / ' + g.goal, 20, 40, 28, '#fff', 'left')
  text(c, '♥'.repeat(g.lives) + '♡'.repeat(3 - g.lives), 300, 40, 32, '#ff5961')
  text(c, Math.max(0, Math.ceil(duration - t)) + 's', 580, 40, 28, '#ffe890', 'right')
  const wave = Math.min(3, 1 + Math.floor(t / 12))
  if (t > 0 && t % 12 < 1.15) {
    c.globalAlpha = Math.min(1, (1.15 - (t % 12)) * 3)
    text(c, 'WAVE ' + wave, 300, 446, 23, '#fff7cd')
    c.globalAlpha = 1
  }
  if (g.hit) {
    c.strokeStyle = 'rgba(255,50,20,' + g.hit * 2 + ')'
    c.lineWidth = 20
    c.strokeRect(0, 0, 600, 480)
  }
  if (g.done) {
    c.fillStyle = '#06172cca'
    c.fillRect(0, 0, 600, 480)
    text(c, g.won ? 'Victory!' : g.lives ? 'Time’s up' : 'Out of hearts', 300, 222, 54, '#ffd568')
    text(c, g.score + ' / ' + g.goal + (siege ? ' ships sunk' : ' fruit cut'), 300, 280, 28)
  }
}
