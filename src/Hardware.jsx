import { useLayoutEffect, useRef } from 'react'
import { keycaps } from './keycaps'
import { surface, attrs, varyings } from './gl'

const vertex =
  attrs +
  `
out vec3 local;
void main(){
 vec3 p=pos/25000.;
 local=p;
 vec3 n=norm/32766.;
 // Off-axis projection keeps the near edge of the keyboard below the display.
 if(motion.z<1.) {
   // Preserve the screen plane and open the deck toward the camera.
   p.y-=max(0.,p.z-.012)*.06;
 }
 else {p.xy*=1.048;p.y-=.009;p.z+=.07;}
 p.yz=turn(motion.y)*p.yz;
 p.xz=turn(-motion.x)*p.xz;
 n.yz=turn(motion.y)*n.yz;
 n.xz=turn(-motion.x)*n.xz;
 gl_Position=vec4(p.x*2./1.6,p.y/motion.z,-p.z*.6,1.-p.z*.25);
 P=p;N=n;mat=kind;
}
`
const fragment =
  varyings +
  `
in vec3 local;
uniform sampler2D labels;
float glint(float x,float width) {return exp(-x*x/(width*width));}
void main(){
 vec3 n=normalize(N);
 vec3 r=reflect(normalize(P-vec3(0.,0.,4.)),n);
 float light=dot(n,normalize(vec3(-.32,.85,.48)));
 float edge=pow(1.-abs(n.z),4.);
 float x=local.x, z=local.z;
 float s=r.x+.56*r.y+.43*P.x;
 // Softboxes on the milled edge, fine grain on the bead-blasted surfaces.
 float reflection=.26*glint(s+.56,.18)+.17*glint(s-.27,.26)
                  -.24*glint(s+.36,.093)-.16*glint(s-.71,.15);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
 float aluminum=.48+.22*light+.1*edge+reflection+.023*grain;
 vec3 c=vec3(.97,.985,1.)*aluminum+vec3(.015,.017,.045);
 if(mat<1.5 && z>.02){
   float face=smoothstep(.71,.74,z);
   float lip=glint(n.y-.25,.26);
   float trim=glint(abs(x)-.497,.009)-.59*glint(abs(x)-.483,.008);
   c+=face*(.18*lip+.20*trim-.32*smoothstep(.05,.74,-n.y));
   c-=.13*(1.-smoothstep(.03,.32,z));
   c+=.09*glint(z-.731,.006);
 }
 if(mat>1.5) c=vec3(.021,.024,.034)+.051*edge+.135*max(0.,reflection)
             +.035*glint(P.x+.3*P.y+.3,.16)+.012*grain;
 if(mat>1.5 && mat<2.5 && abs(x)>.465 && z>.07 && z<.44){
   vec2 hole=fract(local.xz*198.)-.5;
   c+=.16*vec3(.95,.98,1.)*smoothstep(.16,.47,length(hole));
 }
 if(mat>2.5 && mat<3.5){
   vec2 key=texture(labels,vec2(x+.5,z*2.),-.25).rg;
   float face=smoothstep(.45,.94,n.y);
   float bevel=glint(n.y-.74,.16)*max(light,0.);
   float bounce=.018*glint(x+.28,.3);
   c=vec3(.033,.035,.046)+.012*grain;
   c+=.085*bevel + face*(.043+.126*key.r+bounce+.012*reflection);
   c+=vec3(.63,.65,.665)*key.g;
 }
 if(mat>3.5){
   float cutout=smoothstep(.714,.728,z);
   c=vec3(.575,.59,.63)+.11*light+.44*reflection+.014*grain-.125*cutout;
   c-=.13*glint(abs(x)-.213,.0014);
 }
 if(mat>4.5)c=vec3(.018,.023,.034);
 color=vec4(c,1.);
}
`
export default function Hardware({ device, controller }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const canvas = ref.current,
      host = canvas.parentElement,
      screen = host.querySelector('.cover')
    const portrait = matchMedia('(max-aspect-ratio: 1/1)')
    let gpu,
      request,
      frame,
      x = 0,
      y = 0,
      targetX = 0,
      targetY = 0,
      aspect
    function paint() {
      frame = 0
      x += (targetX - x) * 0.27
      y += (targetY - y) * 0.27
      const moving = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.0002
      if (!moving) {
        x = targetX
        y = targetY
      }
      gpu?.draw(x, y, aspect, 0)
      screen.style.transform =
        x || y ? 'perspective(calc(4 * var(--w))) rotateY(' + x + 'rad) rotateX(' + -y + 'rad)' : ''
      if (moving) frame = requestAnimationFrame(paint)
    }
    function aim(a, b, reset = false) {
      targetX = a
      targetY = b
      if (reset) {
        x = a
        y = b
      }
      if (!frame) frame = requestAnimationFrame(paint)
    }
    controller.current = aim
    function fallback() {
      host.classList.remove('rendered')
      gpu?.dispose()
      gpu = null
    }
    async function load() {
      request?.abort()
      request = new AbortController()
      fallback()
      const mobile = portrait.matches
      aspect = mobile ? 2.16 : 0.65
      const src = mobile ? 'phone' : 'mac'
      try {
        const res = await fetch('/models/' + src + '.bin', { signal: request.signal })
        if (!res.ok) throw Error('Device unavailable')
        const raw = await res.arrayBuffer()
        if (request.signal.aborted || mobile !== portrait.matches) return
        const count = new DataView(raw).getUint32(0, true)
        canvas.width = Math.min(
          mobile ? 960 : 2560,
          Math.round(
            (mobile
              ? Math.min(0.7 * innerWidth, 0.305 * innerHeight)
              : Math.min(0.68 * innerWidth, 0.82 * innerHeight)) *
              1.6 *
              Math.min(2, Math.max(1.78, devicePixelRatio)),
          ),
        )
        canvas.height = Math.round((canvas.width * aspect * 2) / 1.6)
        gpu = surface(
          canvas,
          vertex,
          fragment,
          new Int16Array(raw, 4, count * 7),
          new Uint16Array(raw, 4 + count * 14),
          true,
          mobile ? null : keycaps(),
        )
        gpu.draw(x, y, aspect, 0)
        host.classList.add('rendered')
        canvas.dataset.model = src
      } catch (e) {
        if (e.name !== 'AbortError') fallback()
      }
    }
    const lost = (e) => {
      e.preventDefault()
      fallback()
    }
    load()
    portrait.addEventListener('change', load)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', load)
    return () => {
      request.abort()
      cancelAnimationFrame(frame)
      fallback()
      controller.current = null
      portrait.removeEventListener('change', load)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', load)
    }
  }, [device, controller])
  return <canvas ref={ref} aria-hidden="true" className="hardware" />
}
