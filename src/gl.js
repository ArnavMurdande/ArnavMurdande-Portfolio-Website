// Each scene uses a single indexed draw with a shared surface shader.
export function surface(canvas, vertex, fragment, data, indices, compact = false, labels = null) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
    preserveDrawingBuffer: false,
  })
  if (!gl) throw Error('WebGL2 unavailable')
  const program = gl.createProgram()
  function compile(type, source) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  compile(gl.VERTEX_SHADER, vertex)
  compile(gl.FRAGMENT_SHADER, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  const buffers = []
  function upload(type, values) {
    const buffer = gl.createBuffer()
    buffers.push(buffer)
    gl.bindBuffer(type, buffer)
    gl.bufferData(type, values, gl.STATIC_DRAW)
  }
  upload(gl.ARRAY_BUFFER, data)
  upload(gl.ELEMENT_ARRAY_BUFFER, indices)
  const bytes = data.BYTES_PER_ELEMENT
  for (const [i, offset] of [0, 3, 6].entries()) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(
      i,
      i === 2 ? 1 : 3,
      compact ? gl.SHORT : gl.FLOAT,
      false,
      7 * bytes,
      offset * bytes,
    )
  }
  let texture
  if (labels) {
    texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, labels)
    gl.generateMipmap(gl.TEXTURE_2D)
    const ext = gl.getExtension('EXT_texture_filter_anisotropic')
    if (ext)
      gl.texParameterf(
        gl.TEXTURE_2D,
        ext.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      )
  }
  const loc = gl.getUniformLocation(program, 'motion')
  return {
    draw(x, y, z, w) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform4f(loc, x, y, z, w)
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0)
    },
    dispose() {
      for (const item of buffers) gl.deleteBuffer(item)
      if (texture) gl.deleteTexture(texture)
      gl.deleteProgram(program)
    },
  }
}
export const attrs = `
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in float kind;
uniform vec4 motion;
out vec3 N;
out vec3 P;
out float mat;
mat2 turn(float t){float c=cos(t),s=sin(t);return mat2(c,s,-s,c);}
`
export const varyings = `
in vec3 N;
in vec3 P;
in float mat;
out vec4 color;
`
