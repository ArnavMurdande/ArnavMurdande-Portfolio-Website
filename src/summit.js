import { ALL_SKILLS } from './data/portfolioData'

// Road coordinates are metres relative to the car. Keep the same field of view vertically and extend the scenery on wide screens.
const horizon = 202
import { advance, finish, slope } from './racePhysics'
const lanes = [0, -1, 1, 0, 1, -1, 0, -1, 1, 0, -1, 0, 1, 1, 0, -1, 1, -1, 0, 1, 0, -1, 0, 1]
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const curve = (d) => 38 * Math.sin(d / 117) - 13 * Math.cos(d / 66)
const noise = (i) => Math.sin(i * 177.749) ** 2
const sprites = new Map()
export function loadCars(redraw) {
  const img = new Image()
  img.onload = () => {
    const colors = ['#ff2f23', '#f0ad22', '#1bdbcd', '#697fff', '#f468d9', '#47a6fc']
    colors.forEach((color, i) => {
      const tile = document.createElement('canvas')
      tile.width = i ? 228 : 480
      tile.height = Math.round(tile.width * 0.56)
      const c = tile.getContext('2d')
      c.drawImage(img, 0, 0, tile.width, tile.height)
      if (i) {
        const pixels = c.getImageData(0, 0, tile.width, tile.height),
          p = pixels.data
        const rgb = [1, 3, 5].map((j) => parseInt(color.slice(j, j + 2), 16))
        for (let j = 0; j < p.length; j += 4) {
          const red = p[j] - Math.max(p[j + 1], p[j + 2])
          if (red < 23) continue
          const base = p[j] - red
          for (let k = 0; k < 3; k++) p[j + k] = base + (rgb[k] * red) / 255
        }
        c.putImageData(pixels, 0, 0)
      }
      sprites.set(color, tile)
    })
    redraw()
  }
  img.src = '/play/racer.webp'
  return () => (img.onload = null)
}
export function grid() {
  return {
    x: 0,
    brake: false,
    streak: 0,
    draft: false,
    dir: 0,
    aim: null,
    dist: 0,
    speed: 42,
    clock: 0,
    charge: 0.64,
    boost: false,
    turbo: false,
    stun: 0,
    rank: 6,
    banner: '',
    flash: 0,
    lean: 0,
    sky: panorama(),
    rivals: ['#f0ad22', '#1bdbcd', '#697fff', '#f468d9', '#47a6fc'].map((color, i) => ({
      x: (i % 2 ? 1 : -1) * 3.25,
      dist: 10 + i * 11,
      speed: 63 + i * 3.5,
      color,
    })),
    gates: ALL_SKILLS.map(({ name, color }, i) => ({ name, color, x: 3.58 * lanes[i], dist: 30 + i * 75 })),
  }
}

function rect(c, color, ...box) {
  c.fillStyle = color
  c.fillRect(...box)
}
function poly(c, color, ...coords) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1])
  c.fill()
}
function gradient(c, h, ...colors) {
  const grad = c.createLinearGradient(0, 0, 0, h)
  colors.forEach((v, i) => grad.addColorStop(i / (colors.length - 1), v))
  return grad
}
function label(c, text, x, y, size, color = '#fff', align = 'center', outline = false) {
  c.font = 'italic 900 ' + size + 'px Arial, sans-serif'
  c.fillStyle = color
  c.textAlign = align
  if (outline) {
    c.strokeStyle = '#10142b'
    c.lineWidth = 6
    c.lineJoin = 'round'
    c.strokeText(text, x, y)
  }
  c.fillText(text, x, y)
}

// Cache the alpine skyline. Camera yaw slides this layer behind the course.
function panorama() {
  const canvas = document.createElement('canvas')
  canvas.width = 1760
  canvas.height = horizon + 20
  const c = canvas.getContext('2d')
  rect(c, gradient(c, 210, '#334277', '#d2798f', '#ffb474', '#ffe1ae'), 0, 0, 1760, 222)
  const sun = c.createRadialGradient(1070, 130, 30, 1070, 130, 184)
  sun.addColorStop(0, '#ffffbf')
  sun.addColorStop(1, '#ffbc6600')
  rect(c, sun, 800, 0, 520, 220)
  c.fillStyle = '#fffbd8'
  c.beginPath()
  c.arc(1070, 130, 44, 0, 2 * Math.PI)
  c.fill()
  for (let i = 0; i < 55; i++) {
    let x = noise(i) * 1720,
      y = noise(i + 45) * 155
    poly(c, '#ffe3c245', x - 94, y + 6, x + 47, y, x + 88, y + 4, x + 148, y + 6)
  }
  for (let layer = 0; layer < 3; layer++) {
    const step = [115, 157, 72][layer]
    for (let i = 0; i < 1760 / step + 1; i++) {
      const x = i * step
      const y = [86, 103, 161][layer] + noise(i * 11 + layer) * 42 - (x === 628 ? 60 : 0)
      const w = step * 1.32
      const shade = ['#b57187', '#68547b', '#353954'][layer]
      poly(
        c,
        shade,
        x - w,
        218,
        x - w * 0.4,
        y + 35,
        x - w * 0.22,
        y + 30,
        x,
        y,
        x + w * 0.17,
        y + 19,
        x + w * 0.29,
        y + 20,
        x + w,
        218,
      )
      poly(
        c,
        ['#e3938c', '#9c667d', '#4b435e'][layer],
        x,
        y,
        x + w * 0.17,
        y + 19,
        x + w * 0.29,
        y + 20,
        x + w,
        218,
        x + w * 0.37,
        y + 59,
        x + w * 0.28,
        y + 52,
        x + w * 0.39,
        y + 77,
      )
      if (layer === 1)
        poly(
          c,
          '#ffccac',
          x - w * 0.22,
          y + 30,
          x,
          y,
          x + w * 0.17,
          y + 19,
          x + w * 0.29,
          y + 20,
          x + w * 0.45,
          y + 41,
          x + w * 0.2,
          y + 28,
          x + w * 0.15,
          y + 34,
          x,
          y + 9,
          x - w * 0.05,
          y + 24,
          x - w * 0.1,
          y + 21,
        )
    }
  }
  return canvas
}

function racer(c, x, y, size, color, lean = 0, boost = false) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.fillStyle = '#11101ecd'
  c.beginPath()
  c.ellipse(0, -3, 116, 11, 0, 0, Math.PI * 2)
  c.fill()

  if (boost) {
    for (const side of [-1, 1])
      poly(c, '#72e7ffaa', side * 35, -8, side * 55, -8, side * 71, 65, side * 50, 65)
  }
  c.rotate(lean * 0.026)
  const body = sprites.get(color)
  if (body) c.drawImage(body, -112, -119, 224, 125)
  else {
    rect(c, color, -90, -60, 180, 60)
    rect(c, '#101722', -75, -92, 150, 32)
  }
  if (boost) {
    rect(c, '#aeffff', -2, -29, 5, 10)
  }
  c.restore()
}

function scenery(c, p, sign, n) {
  const { x, y, s } = p
  c.save()
  c.translate(x + sign * s * 8.2, y)
  c.scale(s * sign, s)
  if (n % 7 === 0) {
    rect(c, '#161927', 0, -5.9, 0.09, 6)
    poly(c, n % 2 ? '#ff3b28' : '#ffcc58', 0.09, -5.9, 2.1, -5.5, 2.3, -4.3, 0.09, -4.65)
    poly(c, '#fff', 0.4, -5.7, 0.85, -5.6, 1.65, -4.65, 1.2, -4.74)
  } else if (n % 5 === 0) {
    rect(c, '#25212c', 0, -2.7, 0.08, 2.75)
    rect(c, '#ffbe30', -0.64, -2.7, 1.38, 1.38)
    poly(c, '#22202c', 0.1, -2.6, 0.59, -2.6, 0, -2.03, 0.59, -1.47, 0.1, -1.47, -0.48, -2.03)
  } else {
    const h = 3 + noise(n * sign) * 6
    c.translate(noise(n) * 5, 0)
    for (let j = 0; j < 3; j++) {
      const w = 1.1 + j * 0.42
      poly(
        c,
        j === 0 ? '#303c45' : '#172e37',
        0,
        -h * (1 - j * 0.21),
        -w,
        -h * (0.53 - j * 0.26),
        w,
        -h * (0.53 - j * 0.26),
      )
      poly(c, '#ffffff13', 0, -h * (1 - j * 0.21), -w, -h * (0.53 - j * 0.26), -0.4, -h * (0.53 - j * 0.26))
    }
  }
  c.restore()
}

function road(c, g, side) {
  const yaw = slope(g.dist)
  const width = 960 + 2 * side
  const skyWidth = Math.max(g.sky.width, width + 540)
  c.drawImage(g.sky, Math.floor(480 - skyWidth / 2 - yaw * 510), 0, skyWidth, g.sky.height)
  const ground = c.createLinearGradient(0, horizon + 133, 0, 550)
  ground.addColorStop(0, '#334458')
  ground.addColorStop(1, '#172435')
  rect(c, ground, -side, horizon + 8, width, 340)
  const water = c.createLinearGradient(0, horizon + 9, 0, horizon + 133)
  water.addColorStop(0, '#d59198')
  water.addColorStop(0.3, '#7f718f')
  water.addColorStop(1, '#334458')
  rect(c, water, -side, horizon + 10, width, 123)
  for (let i = 0; i < 68; i++) {
    const x = ((noise(i) * (width + 140) - yaw * 125 + width + 50) % (width + 50)) - 45 - side
    rect(c, '#ffcfb433', x, horizon + 14 + noise(i + 20) * 110, 12 + noise(i + 53) * 74, 1.2)
  }
  const base = curve(g.dist)
  const project = (z) => {
    const s = 760 / (12 + z)
    const x = 480 + s * (curve(g.dist + z) - base - yaw * z - 0.48 * g.x)
    return { x, y: horizon + 4.38 * s, s }
  }
  const markings = []
  const guide = g.gates.find((gate) => gate.dist > g.dist)
  let far = project(294)
  for (let i = Math.floor((g.dist + 290) / 3); i >= Math.floor((g.dist - 3) / 3); i--) {
    const z = Math.max(-2.7, i * 3 - g.dist)
    const p = project(z)
    if (z > 88 && i % 2 === 1) continue
    const strip = (color, a, b) =>
      poly(
        c,
        color,
        far.x + a * far.s,
        far.y - 0.65,
        far.x + b * far.s,
        far.y - 0.65,
        p.x + b * p.s,
        p.y,
        p.x + a * p.s,
        p.y,
      )
    strip(i % 2 ? '#345952' : '#425e50', -9, 9)
    strip(i % 2 ? '#383947' : '#353644', -6, 6)

    if (guide && z < guide.dist - g.dist && z < 66 && i % 2 === 0) {
      const a = guide.x
      strip('#51e7ff30', a - 1.4, a + 1.4)
      strip('#78efffaa', a - 1.45, a - 1.4)
      strip('#78efffaa', a + 1.4, a + 1.45)
    }
    for (const s of [-1, 1]) {
      const band = (color, a, b) => strip(color, a * s, b * s)
      band(i % 2 ? '#ed352c' : '#fff0dd', 5.89, 6.54)
      band('#fff7eb', 5.66, 5.77)
      band('#0002', 3.87, 4.07)
      band('#0001', 2.53, 2.7)
      if (i % 5 === 0) band('#eee5d585', 1.77, 1.87)
      if (i % 2 === 0) scenery(c, p, s, i / 2)
      const barrier = (color, h, t) =>
        poly(
          c,
          color,
          p.x + 7.7 * s * p.s,
          p.y - h * p.s,
          far.x + 7.7 * s * far.s,
          far.y - h * far.s - 0.5,
          far.x + 7.7 * s * far.s,
          far.y - t * far.s,
          p.x + 7.7 * s * p.s,
          p.y - t * p.s,
        )
      barrier(i % 4 < 2 ? '#bf231e' : '#e1dfda', 0.96, 0)
      barrier('#ffddb0', 1.04, 0.93)
      barrier('#16131c55', 0.28, 0)
    }
    far = p
    if (z <= -2.7) break
  }
  for (const car of g.rivals) {
    const z = car.dist - g.dist
    if (z < -2 || z > 240) continue
    const p = project(z)
    markings.push([z, () => racer(c, p.x + car.x * p.s, p.y, p.s / 73, car.color)])
  }
  for (const gate of g.gates) {
    const z = gate.dist - g.dist
    if (z <= 0 || z > 75) continue
    const p = project(z)
    markings.push([
      z,
      () => {
        const x = p.x + p.s * gate.x
        const size = clamp(p.s * 1.8, 24, 34)
        const y = p.y - 1.56 * size
        c.font = 'bold ' + size + 'px Arial'
        const w = c.measureText(gate.name).width / 2 + size * 0.6
        poly(
          c,
          '#0c101de8',
          x - w + 8,
          y - size,
          x + w + 8,
          y - size,
          x + w,
          y + size * 0.7,
          x - w,
          y + size * 0.7,
        )
        rect(c, gate.color, x - w, y + size * 0.65, w * 2, 3)
        poly(c, gate.color, x - 10, y + size * 0.82, x + 10, y + size * 0.82, x, y + size * 0.82 + 10)
        c.fillStyle = '#fff'
        c.textAlign = 'center'
        c.fillText(gate.name, x + 3, y + size * 0.25)
      },
    ])
  }
  if (finish - g.dist < 220) {
    const p = project(finish - g.dist)
    for (let j = 0; j < 24; j++)
      for (let row = 0; row < 2; row++)
        rect(
          c,
          (row + j) % 2 ? '#fff' : '#141419',
          p.x + (j - 12) * p.s * 0.5,
          p.y + row * 0.12 * p.s,
          p.s * 0.5,
          0.12 * p.s,
        )
  }
  markings.sort(([a], [b]) => b - a).forEach(([, paint]) => paint())
  if (g.boost || g.stun) {
    for (let i = 0; i < 22; i++) {
      const step = (g.clock * 3 + noise(i)) % 1
      const side = i % 2 ? 1 : -1,
        x = 480 + side * (210 + step * 240),
        y = 192 + (noise(i + 12) * 320 + 60) * step
      poly(c, g.stun ? '#ffb645c0' : '#aaf7ff88', x, y, x + side * 80, y + (y - 192) * 0.19, x, y + 2)
    }
  }
  racer(c, 480 + g.x * 33, 491 + Math.sin(g.dist * 0.82) * 0.85, 1, '#ff2f23', g.lean, g.boost)
  if (g.brake) rect(c, '#ff3528', 475 + g.x * 33, 458, 10, 15)
}
function instruments(c, g, side) {
  rect(c, gradient(c, 100, '#0e0e20dc', '#0e0e2000'), -side, 0, 960 + 2 * side, 100)
  label(c, 'P' + g.rank, 22, 48, 43, '#fff', 'left')
  label(c, '/ 6', 94, 46, 30, '#eeefff', 'left')
  label(c, g.clock.toFixed(2) + ' s', 936, 45, 34, '#fff', 'right')
  rect(c, '#0a0b16a3', 260, 28, 440, 10)
  rect(c, '#ff3a30', 260, 28, 440 * Math.min(1, g.dist / finish), 10)
  const y = 497
  poly(c, '#0b0f1fe0', 0, y - 45, 210, y - 45, 185, 550, 0, 550)
  label(c, Math.round(g.speed * 3.6), 19, y + 7, 52, '#fff', 'left')
  label(c, 'KM/H', 124, y + 5, 23, '#fff', 'left')
  for (let i = 0; i < 12; i++) rect(c, i < g.charge * 12 ? '#50ebee' : '#484c62', 19 + 12 * i, 516, 9, 11)
  // Preview the pickup lane even when a rival hides the road marker.
  const next = g.gates.find((gate) => gate.dist > g.dist)
  if (next) {
    poly(c, '#0b0f1fe0', 798, 466, 960, 466, 960, 550, 781, 550)
    label(c, 'NEXT', 880, 499, 27, '#fff')
    for (let lane = -1; lane <= 1; lane++) {
      const lit = lane === Math.sign(next.x)
      const x = 880 + lane * 41
      poly(c, lit ? '#60f4ff' : '#ffffff44', x - 14, 510, x + 18, 510, x + 13, 529, x - 19, 529)
    }
  }
  for (const sector of [1, 2]) rect(c, 'white', 260 + (440 * sector) / 3, 26, 2, 14)
  label(
    c,
    'S' +
      Math.min(3, 1 + Math.floor((3 * g.dist) / finish)) +
      '   /   ' +
      Math.max(0, Math.ceil(finish - g.dist)) +
      ' M',
    480,
    65,
    21,
  )
  if (g.stun || g.flash || g.boost || g.draft || g.brake || Math.abs(g.x) > 4.93) {
    label(
      c,
      g.stun
        ? 'CONTACT'
        : g.brake
          ? 'BRAKING'
          : Math.abs(g.x) > 4.93
            ? 'OFF LINE'
            : g.flash
              ? g.banner + '  ×' + g.streak
              : g.boost
                ? 'BOOST'
                : 'SLIPSTREAM',
      480,
      110,
      30,
      g.stun ? '#ffcd79' : '#fff',
      'center',
      true,
    )
  }
}
export function raceFrame(c, g, dt, collect) {
  for (let remain = dt; remain > 0; remain -= 1 / 120) advance(g, Math.min(1 / 120, remain), collect)
  const { width, height } = c.canvas
  const scale = height / 550
  const side = Math.max(0, (width / scale - 960) / 2)
  c.setTransform(Math.min(width / 960, scale), 0, 0, scale, side * scale, 0)
  road(c, g, side)
  instruments(c, g, side)
  return g.dist >= finish
}
