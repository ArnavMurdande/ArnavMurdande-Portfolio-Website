import { useRef, useEffect } from 'react'

// Average the RGB structure tensor, not the angles: opposite sides of a
// brush mark have opposite gradients, but the same longitudinal direction.
function pigmentField(img) {
  const map = document.createElement('canvas'),
    w = (map.width = 240),
    h = (map.height = Math.max(64, Math.round((240 * img.naturalHeight) / img.naturalWidth)))
  const c = map.getContext('2d', { willReadFrequently: true })
  c.drawImage(img, 0, 0, w, h)
  const pixels = c.getImageData(0, 0, w, h).data
  const tensor = new Float32Array(w * h * 3)
  for (let i = w + 1; i < w * (h - 1) - 1; i++) {
    for (let k = 4 * i; k < 4 * i + 3; k++) {
      const a = pixels[k + 4] - pixels[k - 4],
        b = pixels[k + 4 * w] - pixels[k - 4 * w]
      tensor[3 * i] += a * a - b * b
      tensor[3 * i + 1] += 2 * a * b
      tensor[3 * i + 2] += a * a + b * b
    }
  }
  const field = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = 0,
        b = 0,
        power = 0
      for (let j = Math.max(0, y - 3); j <= Math.min(h - 1, y + 3); j++)
        for (let i = Math.max(0, x - 3); i <= Math.min(w - 1, x + 3); i++) {
          const t = (j * w + i) * 3,
            weight = (4 - Math.abs(j - y)) * (4 - Math.abs(i - x))
          a += weight * tensor[t]
          b += weight * tensor[t + 1]
          power += weight * tensor[t + 2]
        }
      const dir = Math.atan2(-b, -a) * 0.5
      const u = Math.cos(dir),
        v = Math.sin(dir)
      const turn = u * (0.45 - y / h) + v * (x / w - 0.5) + 0.18 * Math.sin(x * 0.063 + y * 0.04)
      const speed = (0.35 + (0.65 * Math.hypot(a, b)) / (power + 1)) * Math.tanh(turn * 12)
      field.set([128 + 126 * u * speed, 128 + 126 * v * speed, 0, 255], (y * w + x) * 4)
    }
  return { field, w, h }
}

function animate(canvas, img) {
  const gl = canvas.getContext('webgl', { antialias: false, depth: false, alpha: false })
  if (!gl) return
  const program = gl.createProgram()
  function shader(type, code) {
    const s = gl.createShader(type)
    gl.shaderSource(s, code)
    gl.compileShader(s)
    gl.attachShader(program, s)
    gl.deleteShader(s)
  }
  shader(
    gl.VERTEX_SHADER,
    'attribute vec2 pos; varying vec2 uv; void main(){uv=pos*vec2(.5,-.5)+.5;gl_Position=vec4(pos,0.,1.);}',
  )
  shader(
    gl.FRAGMENT_SHADER,
    `precision highp float;
 varying vec2 uv;
 uniform sampler2D art, flow;
 uniform float phase, aspect, strength;
 vec2 tangent(vec2 p){return (texture2D(flow,p).rg*2.-1.)*vec2(1.,aspect);}
 vec3 pigment(float t){
 vec2 p=uv;
 float distance=(t-.5)*.013*strength;
 for(int i=0;i<3;i++)p-=distance*tangent(p);
 return texture2D(art,p).rgb;
 }
 void main(){
 float t=fract(phase+.17*sin(uv.x*12.+uv.y*8.)+.1*cos(uv.y*19.-uv.x*4.));
 float blend=.5-.5*cos(6.2831853*t);
 gl_FragColor=vec4(mix(pigment(fract(t+.5)),pigment(t),blend),1.);
 }`,
  )
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const attr = gl.getAttribLocation(program, 'pos')
  gl.enableVertexAttribArray(attr)
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0)
  const { field, w, h } = pigmentField(img)
  const textures = ['art', 'flow'].map((name, i) => {
    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    for (const mode of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, mode, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    if (i) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, field)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    gl.uniform1i(gl.getUniformLocation(program, name), i)
    return tex
  })
  const ratio = img.naturalWidth / img.naturalHeight
  canvas.width = Math.min(innerWidth < 650 ? 800 : 1500, img.naturalWidth)
  canvas.height = Math.round(canvas.width / ratio)
  gl.viewport(0, 0, canvas.width, canvas.height)
  gl.uniform1f(gl.getUniformLocation(program, 'aspect'), ratio)
  const phase = gl.getUniformLocation(program, 'phase')
  const strength = gl.getUniformLocation(program, 'strength')
  return {
    draw(t) {
      const k = Math.min(1, t / 2000)
      gl.uniform1f(strength, k * k * (3 - 2 * k))
      gl.uniform1f(phase, (t % 4800) / 4800)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      textures.forEach((tex) => gl.deleteTexture(tex))
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}

export default function Glints({ image }) {
  const layer = useRef()
  useEffect(() => {
    const canvas = layer.current,
      img = image.current,
      motion = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false,
      frame,
      timer,
      last,
      start,
      paint
    function align() {
      const style = getComputedStyle(img)
      canvas.style.objectPosition = style.objectPosition
      canvas.style.objectFit = style.objectFit
    }
    function draw(t) {
      if (canvas.closest('[inert]')) {
        timer = setTimeout(startPainting, 300)
        return
      }
      start ??= t
      if (last === undefined || t - last >= 32) {
        paint.draw(t - start)
        if (last === undefined) canvas.style.opacity = '.94'
        last = t
      }
      frame = requestAnimationFrame(draw)
    }
    function startPainting() {
      if (!visible || motion.matches || document.hidden || !img.naturalWidth) return
      if (canvas.closest('[inert]')) {
        timer = setTimeout(startPainting, 300)
        return
      }
      align()
      paint ??= animate(canvas, img)
      if (paint) frame = requestAnimationFrame(draw)
    }
    function stop() {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      last = start = undefined
      canvas.style.opacity = '0'
    }
    function refresh() {
      stop()
      if (visible && !motion.matches && !document.hidden) timer = setTimeout(startPainting, 120)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        refresh()
      },
      { rootMargin: '64px' },
    )
    observer.observe(canvas)
    window.addEventListener('resize', align)
    motion.addEventListener('change', refresh)
    document.addEventListener('visibilitychange', refresh)
    img.addEventListener('load', refresh)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', align)
      motion.removeEventListener('change', refresh)
      document.removeEventListener('visibilitychange', refresh)
      img.removeEventListener('load', refresh)
      stop()
      paint?.dispose()
    }
  }, [image])
  return (
    <canvas
      className="w-glints"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        objectFit: 'cover',
        opacity: 0,
        transition: 'opacity 1.15s ease-in-out',
      }}
      ref={layer}
      aria-hidden="true"
    />
  )
}
