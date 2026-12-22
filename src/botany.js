import {
  Vector3,
  CubicBezierCurve3,
  TubeGeometry,
  SphereGeometry,
  BufferGeometry,
  Float32BufferAttribute,
} from 'three'
const vec = (...xyz) => new Vector3(...xyz)
const { PI, sin, cos } = Math

// The flower opens along a tilted axis, with two offset whorls of three tepals.
export function lily() {
  const axis = vec(-0.13, 0.43, 0.89).normalize()
  const east = vec(1, 0.02, 0.2).normalize()
  const north = axis.clone().cross(east).normalize()
  east.crossVectors(north, axis)
  const radial = (angle) => east.clone().multiplyScalar(cos(angle)).addScaledVector(north, sin(angle))
  const vertices = [],
    triangles = []
  function append(g, material) {
    const count = vertices.length / 7
    const { position, normal } = g.attributes
    for (let i = 0; i < position.count; i++) {
      vertices.push(
        position.getX(i),
        position.getY(i),
        position.getZ(i),
        normal.getX(i),
        normal.getY(i),
        normal.getZ(i),
        material,
      )
    }
    for (const idx of g.index.array) triangles.push(idx + count)
    g.dispose()
  }
  function tube(points, radius, steps = 32) {
    append(new TubeGeometry(new CubicBezierCurve3(...points), steps, radius, 20, false), 1)
  }
  function petal(k) {
    const inside = k % 2
    const angle = (k * PI) / 3 + 0.22
    const dir = radial(angle),
      across = radial(angle + PI / 2)
    const length = [1.07, 1.015, 0.98, 1.045, 1.045, 0.975][k]
    const points = [],
      indices = []
    const rows = 82,
      cols = 58
    for (let i = 0; i <= rows; i++) {
      const u = i / rows,
        v = PI * u
      // Two rings of three tepals share the throat. At a given radius
      // the inner ring rises above the outer lip so their edges can overlap.
      const run = 0.025 + length * u * (0.36 + u * (1.7 - 1.095 * u))
      const lift = Math.min(1, run * 3.8)
      const height =
        0.62 * Math.sin(Math.pow(run, 0.73) * 2.56) + inside * 0.218 * lift - 0.115 * run ** 6
      const fan = (0.57 + 0.084 * sin(v) + 0.021 * cos(3 * k)) * Math.pow(1 - u ** 2.85, 0.82)
      const bend = 0.083 * Math.sin(u * 4 + k) * u
      for (let j = 0; j <= cols; j++) {
        const t = (j * 2) / cols - 1
        const phi = t * fan + bend
        const ripple =
          0.035 * sin(11 * u + 4 * t + k) * t * t +
          0.008 * cos(11 * t + 5 * u) +
          0.004 * cos(17 * t - 5 * u)
        const curl = 0.093 * t * t - 0.018 * Math.exp(-t * t * 32) + 0.067 * t * sin(4 * u + k)
        const p = dir
          .clone()
          .multiplyScalar(run * cos(phi))
          .addScaledVector(across, run * sin(phi))
          .addScaledVector(axis, height + (ripple + curl) * sin(v))
        points.push(...p.toArray())
        if (i && j) {
          const n = i * (cols + 1) + j,
            b = n - cols - 1
          indices.push(b - 1, n - 1, n, n, b, b - 1)
        }
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(points, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    append(g, 2 + k)
  }
  // Extend the stem into the corolla. The flared neck shares the stem's
  // cross-sections, avoiding an exposed rim underneath the petals.
  const stalk = new TubeGeometry(
    new CubicBezierCurve3(
      vec(-0.025, 0.095, 0.095),
      vec(0.09, -0.46, -0.52),
      vec(0.48, -0.85, -0.47),
      vec(-0.13, -1.93, -0.15),
    ),
    90,
    0.032,
    32,
  )
  const positions = stalk.attributes.position
  for (let i = 0; i <= 90; i++) {
    const center = stalk.parameters.path.getPointAt(i / 90)
    const flare = 1 + 2.4 * Math.exp(-((i / 9) ** 2))
    for (let j = 0; j <= 32; j++) {
      const idx = 33 * i + j
      const p = vec().fromBufferAttribute(positions, idx).sub(center).multiplyScalar(flare).add(center)
      positions.setXYZ(idx, p.x, p.y, p.z)
    }
  }
  stalk.computeVertexNormals()
  const normals = stalk.attributes.normal
  for (let i = 0; i <= 90; i++) {
    const first = i * 33,
      last = first + 32
    const normal = vec()
      .fromBufferAttribute(normals, first)
      .add(vec().fromBufferAttribute(normals, last))
      .normalize()
    normals.setXYZ(first, normal.x, normal.y, normal.z)
    normals.setXYZ(last, normal.x, normal.y, normal.z)
  }
  append(stalk, 1)
  for (let i = 0; i < 6; i++) {
    petal(i)
    const angle = (i * PI) / 3 + 0.7,
      d = radial(angle)
    const tip = axis
      .clone()
      .multiplyScalar(1.03 + 0.11 * cos(4 * i))
      .addScaledVector(d, 0.34 + 0.04 * sin(i))
    tube(
      [
        vec(0, 0, 0),
        axis.clone().multiplyScalar(0.35),
        tip.clone().addScaledVector(d, -0.18).addScaledVector(axis, 0.03),
        tip,
      ],
      0.011,
    )
    const head = new SphereGeometry(0.033, 28, 16)
    head.scale(2.25, 1.1, 0.94)
    head.rotateZ(angle + PI / 2 + 0.18 * sin(i * 3.8))
    head.translate(...tip.toArray())
    append(head, 9)
  }
  if (vertices.length / 7 >= 65535) throw new Error('Lily exceeds 16-bit index budget')
  return [new Float32Array(vertices), new Uint16Array(triangles)]
}
