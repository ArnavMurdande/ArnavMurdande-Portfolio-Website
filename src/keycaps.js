// Label the original MacBook mesh in its local X/Z plane, before projection.
// The six rows are staggered. The space bar and power key have no legends.
export function keycaps() {
  const map = document.createElement('canvas')
  map.width = 2048
  map.height = 1024
  const ctx = map.getContext('2d')
  // Pack a bevel mask and the printed legends into separate color channels.
  // Dimensions below follow the keycap centers of the supplied mesh.
  const unit = map.width
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, map.width, map.height)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const pitch = 0.06299
  function key(text, x, z, w = 0.054, h = 0.052) {
    const cx = (x + 0.5) * unit,
      cy = z * unit
    const width = w * unit,
      height = h * unit
    const top = cy - height / 2
    const shade = ctx.createLinearGradient(cx, top, cx, top + height)
    shade.addColorStop(0, '#2a0000')
    shade.addColorStop(0.07, '#f10000')
    shade.addColorStop(0.14, '#900000')
    shade.addColorStop(0.74, '#680000')
    shade.addColorStop(0.91, '#880000')
    shade.addColorStop(1, '#170000')
    ctx.beginPath()
    ctx.roundRect(cx - width / 2, top, width, height, 12)
    ctx.fillStyle = shade
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = '#350000'
    ctx.stroke()
    const compact = text.length > 1
    ctx.font = (compact ? '600 50px' : '600 74px') + ' Arial'
    ctx.fillStyle = '#8aff00'
    ctx.fillText(text, cx, cy + 2, compact ? Math.min(72, width * 0.6) : 22)
  }
  function row(z, left, start, keys, end, side) {
    if (start) key(start, -side, z, (0.452 - side) * 2)
    Array.from(keys).forEach((letter, i) => key(letter, left + i * pitch, z))
    key(end, side, z, (0.452 - side) * 2)
  }
  key('esc', -0.409, 0.101, 0.086)
  for (let i = 0; i < 12; i++) key('F' + (i + 1), -0.3307 + i * pitch, 0.101)
  row(0.162, -0.4252, '', '`1234567890-=', 'delete', 0.409)
  row(0.2234, -0.3307, 'tab', 'QWERTYUIOP[]', '\\', 0.409)
  row(0.2846, -0.315, 'caps', "ASDFGHJKL;'", 'return', 0.4015)
  row(0.3459, -0.28345, 'shift', 'ZXCVBNM,./', 'shift', 0.386)
  for (const [text, x, w] of [
    ['fn', -0.425],
    ['ctrl', -0.362],
    ['opt', -0.299],
    ['cmd', -0.228, 0.07],
    ['', -0.0315, 0.306],
    ['cmd', 0.165, 0.07],
    ['opt', 0.236],
  ])
    key(text, x, 0.407, w)
  for (const [text, x, z] of [
    ['◀', 0.299, 0.416],
    ['▲', 0.362, 0.394],
    ['▼', 0.362, 0.42],
    ['▶', 0.425, 0.416],
  ]) {
    ctx.font = '34px Arial'
    ctx.fillStyle = '#8aff00'
    ctx.fillText(text, (x + 0.5) * unit, z * unit, 25)
  }
  return map
}
