// A tiny raycaster. Coordinates in map cells, rasterized at the panel's native resolution.
const map = [
  '###############',
  '#...#.....#...#',
  '#...#.........#',
  '#.............#',
  '###...###..####',
  '#...#.....#...#',
  '#...#.....#...#',
  '#.............#',
  '#.#...#.#...#.#',
  '#.#...#.#...#.#',
  '#.............#',
  '#..##.....##..#',
  '#.............#',
  '#.............#',
  '###############',
]
const floor = (x, y) => map[Math.floor(y)]?.[Math.floor(x)] === '.'
const width = 320,
  height = 192,
  mid = height / 2
const drones = [
  [7.5, 7.5],
  [4.5, 10.5],
  [12, 6],
  [2, 2],
  [9, 2],
  [13.5, 12.5],
]
const pixels = (ctx, color, ...box) => {
  ctx.fillStyle = color
  ctx.fillRect(...box)
}
function tile(w, h, paint) {
  const tex = document.createElement('canvas')
  tex.width = w
  tex.height = h
  paint(tex.getContext('2d'))
  return tex
}
function plating(c) {
  pixels(c, '#110f23', 0, 0, 64, 64)
  pixels(c, '#555786', 1, 1, 62, 61)
  pixels(c, '#313561', 1, 2, 62, 58)
  for (const x of [4, 45]) {
    pixels(c, '#12182d', x, 6, 15, 44)
    pixels(c, '#4d5280', x + 1, 7, 13, 41)
    pixels(c, '#282843', x + 3, 9, 9, 38)
    for (let y = 11; y < 46; y += 4) pixels(c, '#464868', x + 3, y, 8, 1)
    pixels(c, '#ff7729', x, 53, 15, 4)
    pixels(c, '#ffe377', x, 54, 15, 2)
  }
  pixels(c, '#1c1632', 23, 1, 18, 62)
  pixels(c, '#626a91', 25, 4, 14, 55)
  pixels(c, '#3e4265', 26, 5, 13, 53)
  pixels(c, '#151933', 28, 8, 8, 31)
  pixels(c, '#20a8d5', 29, 9, 6, 27)
  pixels(c, '#cafffc', 30, 10, 4, 23)
  for (let i = 0; i < 4; i++) pixels(c, '#20223f', 28, 43 + i * 3, 8, 2)
}
function sentry(c) {
  const sprite = [
    '....1111111....',
    '..11222222211..',
    '.1233333333321.',
    '112211111112211',
    '141115555511141',
    '142156666651241',
    '122155666551221',
    '.1221555551221.',
    '..11111111111..',
    '...144222441...',
    '....1777771....',
    '.....7.8.7.....',
  ]
  const colors = ['', '#160d2d', '#b4433a', '#ff9f3b', '#6d2d40', '#ff3758', '#fff58d', '#36e6ff', '#fff']
  sprite.forEach((line, y) =>
    [...line].forEach((n, x) => {
      if (n !== '.') pixels(c, colors[n], x, y, 1, 1)
    }),
  )
}
function gun(c) {
  for (const [x, y, w, h, color] of [
    [11, 0, 18, 38, '#19162e'],
    [13, 2, 14, 7, '#939abb'],
    [5, 10, 30, 31, '#17152a'],
    [7, 12, 26, 17, '#e96529'],
    [0, 22, 40, 20, '#211733'],
    [2, 24, 36, 16, '#534868'],
    [7, 26, 26, 14, '#34264c'],
    [11, 9, 18, 31, '#7e7a9a'],
    [13, 11, 14, 29, '#211f3b'],
    [15, 15, 10, 4, '#ff6a2c'],
    [15, 26, 10, 2, '#4dedef'],
    [15, 31, 10, 2, '#4dedef'],
    [15, 36, 10, 2, '#4dedef'],
  ])
    pixels(c, color, x, y, w, h)
}
export function vault() {
  return {
    x: 7.5,
    y: 12.5,
    angle: -Math.PI / 2,
    hp: 100,
    time: 0,
    cool: 0,
    damage: 0,
    wall: tile(64, 64, plating),
    drone: tile(15, 12, sentry),
    gun: tile(40, 40, gun),
    enemies: drones.map(([x, y]) => ({ x, y })),
    depth: new Float32Array(width),
    backdrop: tile(width, height, (c) => {
      for (let y = 0; y < mid; y++) {
        const k = 1 - y / mid
        pixels(c, 'rgb(' + (16 + k * 26) + ',15,' + (28 + k * 42) + ')', 0, y, width, 1)
        pixels(
          c,
          'rgb(' + (22 + k * 55) + ',' + (16 + k * 25) + ',' + (41 + k * 63) + ')',
          0,
          height - 1 - y,
          width,
          1,
        )
      }
    }),
  }
}
function visible(g, dx, dy) {
  const steps = Math.ceil(Math.hypot(dx, dy) * 10)
  for (let i = 1; i < steps; i++) if (!floor(g.x + (dx * i) / steps, g.y + (dy * i) / steps)) return false
  return true
}
export function advance(g, input, dt) {
  g.time += dt
  g.cool = Math.max(0, g.cool - dt)
  g.damage = Math.max(0, g.damage - dt)
  g.angle += input.turn * dt * 2.2 + input.look
  const co = Math.cos(g.angle),
    si = Math.sin(g.angle)
  const vx = input.move * co - input.strafe * si,
    vy = input.move * si + input.strafe * co
  const step = (dt * 3) / Math.max(1, Math.hypot(vx, vy))
  if (floor(g.x + vx * step + Math.sign(vx) * 0.23, g.y)) g.x += vx * step
  if (floor(g.x, g.y + vy * step + Math.sign(vy) * 0.23)) g.y += vy * step
  let target,
    nearest = Infinity
  for (const e of g.enemies) {
    const dx = e.x - g.x,
      dy = e.y - g.y,
      d = Math.hypot(dx, dy)
    if (!visible(g, dx, dy)) continue
    if (dx * co + dy * si > 0 && Math.abs(dy * co - dx * si) < 0.52 + d * 0.025 && d < nearest) {
      target = e
      nearest = d
    }
    if (d > 1) {
      e.x -= (dx / d) * dt * 0.5
      e.y -= (dy / d) * dt * 0.5
    } else if (g.damage === 0) {
      g.hp -= 10
      g.damage = 0.85
    }
  }
  if (input.fire && !g.cool) {
    g.cool = 0.28
    if (target) g.enemies = g.enemies.filter((e) => e !== target)
  }
  if (g.hp <= 0) return 'lost'
  if (!g.enemies.length) return 'won'
}
export function drawVault(c, g) {
  c.imageSmoothingEnabled = false
  c.drawImage(g.backdrop, 0, 0)
  const co = Math.cos(g.angle),
    si = Math.sin(g.angle)
  for (let y = 1; y < mid; y++) {
    const z = 80 / y
    const x = g.x + z * co,
      yy = g.y + z * si
    const gridSi = Math.abs(si),
      gridCo = Math.abs(co)
    // Project the two axes of the floor grid onto this scanline.
    for (const [origin, dir] of [
      [x, -si],
      [yy, co],
    ]) {
      if (Math.abs(dir) < 0.01) continue
      for (let line = Math.floor(origin - z * Math.abs(dir)); line <= origin + z * Math.abs(dir); line++) {
        const u = Math.floor(160 + ((line - origin) * 160) / (dir * z))
        pixels(c, '#21132e', u, mid + y, 1, 1)
        pixels(c, '#5d426d', u, mid - y, 1, 1)
      }
      if (Math.abs(dir) === Math.min(gridSi, gridCo) && Math.abs(origin - Math.round(origin)) < (z / y) * 0.5)
        pixels(c, '#170e261f', 0, mid + y, width, 1)
    }
  }
  // Traverse cell boundaries along each viewing ray.
  for (let column = 0; column < width; column++) {
    const nx = (column - 160) / 160,
      rx = co - nx * si,
      ry = si + nx * co
    let x = Math.floor(g.x),
      y = Math.floor(g.y)
    const sx = rx < 0 ? -1 : 1,
      sy = ry < 0 ? -1 : 1
    const stepX = 1 / Math.abs(rx),
      stepY = 1 / Math.abs(ry)
    let nextX = (sx > 0 ? x + 1 - g.x : g.x - x) * stepX,
      nextY = (sy > 0 ? y + 1 - g.y : g.y - y) * stepY
    let z, side
    do {
      side = nextX > nextY
      if (side) {
        y += sy
        z = nextY
        nextY += stepY
      } else {
        x += sx
        z = nextX
        nextX += stepX
      }
    } while (map[y]?.[x] === '.')
    g.depth[column] = z
    const tex = side ? g.x + z * rx : g.y + z * ry,
      h = Math.round(160 / z),
      top = Math.floor(mid - h / 2)
    c.drawImage(g.wall, Math.floor(tex * 64) % 64, 0, 1, 64, column, top, 1, h)
    c.globalAlpha = Math.min(0.86, z * 0.07 + (side ? 0.21 : 0))
    pixels(c, '#1e0e30', column, top, 1, h)
    c.globalAlpha = 1
  }
  const sprites = g.enemies
    .map((e) => {
      const dx = e.x - g.x,
        dy = e.y - g.y
      return { z: co * dx + si * dy, lateral: co * dy - si * dx }
    })
    .filter((s) => s.z > 0.12)
    .sort((a, b) => b.z - a.z)
  for (const { z, lateral } of sprites) {
    const size = Math.round(132 / z),
      left = Math.floor(160 + (160 * lateral) / z - size / 2)
    const top = Math.floor(mid - size * 0.44 + 3 * Math.sin(g.time * 4 + z))
    for (let x = Math.max(0, left); x < Math.min(width, left + size); x++)
      if (g.depth[x] > z)
        c.drawImage(g.drone, Math.floor((15 * (x - left)) / size), 0, 1, 12, x, top, 1, size * 0.8)
  }
  if (g.cool > 0.19) {
    pixels(c, '#ff6c28', 141, 106, 38, 37)
    pixels(c, '#ffe879', 153, 95, 14, 46)
    pixels(c, '#fff', 147, 118, 26, 10)
  }
  c.drawImage(g.gun, 126, 128 + Math.round(g.cool * 38), 68, 68)
  for (const sign of [-1, 1]) {
    pixels(c, '#fff', 159 + sign * 7, mid, 4, 1)
    pixels(c, '#fff', 160, mid - 1 + sign * 7, 1, 4)
  }
  if (g.damage > 0.65) pixels(c, '#ff253942', 0, 0, width, height)
  pixels(c, '#100823cc', 5, 5, 84, 17)
  c.font = 'bold 12px monospace'
  c.fillStyle = '#ffc987'
  c.textAlign = 'left'
  c.fillText('HP ' + g.hp + '  ' + (6 - g.enemies.length) + '/6', 9, 17)
  pixels(c, '#150e2bd9', 267, 4, 49, 49)
  map.forEach((row, y) =>
    [...row].forEach((n, x) => {
      if (n === '#') pixels(c, '#836e99', 269 + 3 * x, 6 + 3 * y, 3, 3)
    }),
  )
  g.enemies.forEach((e) => pixels(c, '#ff6958', 268 + Math.floor(3 * e.x), 5 + Math.floor(3 * e.y), 3, 3))
  for (let i = 0; i < 6; i++)
    pixels(
      c,
      '#65faff',
      268 + Math.round(3 * g.x + i * co),
      5 + Math.round(3 * g.y + i * si),
      i ? 1 : 3,
      i ? 1 : 3,
    )
}
