import { useEffect, useRef } from 'react'
import { surface, attrs, varyings } from './gl'
import { lily } from './botany'
import { sound } from './sound'
import { reduced } from './themes'
const vertex =
  attrs +
  `
void main(){
 vec3 p=pos,n=norm;
 float wave=motion.z;
 float yaw=motion.x;
 float tilt=motion.y;
 if(kind>1.5 && kind<8.5){
   float flex=wave*(.042+.018*sin(kind*2.4))*smoothstep(.1,1.1,length(p));
   // Open radially about the flower axis without rotating adjacent petals together.
   vec3 axis=normalize(vec3(-.13,.43,.89));
   p+=flex*(p-axis*dot(p,axis));
   n-=flex*(n-axis*dot(n,axis));
 }
 float weight=kind<1.5?smoothstep(-1.7,.0,p.y):1.;
 p.xz=turn(yaw*weight)*p.xz;
 n.xz=turn(yaw*weight)*n.xz;
 p.yz=turn(tilt*weight)*p.yz;
 n.yz=turn(tilt*weight)*n.yz;
 p.xy=turn(motion.w*weight)*p.xy;
 n.xy=turn(motion.w*weight)*n.xy;
 P=p;N=n;mat=kind;
 gl_Position=vec4((p.x+.045)*.81,(p.y-.105)*.756,-p.z*.28,1.);
}
`
const fragment =
  varyings +
  `
float band(float x,float a,float b,float blur){
 return smoothstep(a-blur,a+blur,x)*(1.-smoothstep(b-blur,b+blur,x));
}
// Analytic studio lights avoid a large HDR texture and post-processing passes.
void main(){
 vec3 n=normalize(N);
 vec3 eye=normalize(vec3(0.,0.,4.)-P);
 vec3 r=reflect(-eye,n);
 float f=pow(1.-abs(dot(eye,n)),3.);
 float h=r.y+.16*r.x+.14*r.z;
 float k=r.x-.34*r.y+.23*r.z;
 vec3 sky=mix(vec3(.12,.20,.41),vec3(.64,.83,1.),smoothstep(-.8,.57,h));
 sky=mix(sky,vec3(.85,.96,1.),band(h,-1.25,-.83,.095));
 sky=mix(sky,vec3(.27,.33,.62),band(h,.75,1.1,.08));
 sky+=vec3(.43,.34,.19)*band(h,.16,.39,.045);
 sky=mix(sky,vec3(.075,.065,.22),band(k,-.37,-.18,.042)*smoothstep(-.75,.08,h));
 sky+=vec3(.55,.63,.65)*band(k,.48,.62,.032);
 sky+=vec3(.64,.8,.9)*band(k,-.71,-.645,.022);
 sky+=vec3(.9)*band(h,-.68,-.57,.044);
 sky=mix(sky,vec3(.79,.87,1.),f*.68);
 sky=mix(sky,vec3(.54,.49,.87),.17*band(r.z,-.95,-.18,.21));
 sky+=vec3(.07,.09,.15)*smoothstep(.12,.8,r.x);
 sky*=mix(.45,1.,smoothstep(.0,.91,length(P)));
 sky=min(sky,vec3(1.));
 if(mat<1.5){
   // Wider softbox reflections stay legible on the narrow stem at phone scale.
   float stripe=r.x-.14*r.y;
   vec3 chrome=mix(vec3(.14,.16,.32),vec3(.67,.78,.96),smoothstep(-.6,.6,stripe));
   chrome+=.67*band(stripe,-.67,-.19,.21)*smoothstep(-.1,.66,r.z);
   chrome+=.34*band(stripe,.59,.96,.22);
   sky=mix(chrome,vec3(.55,.61,.88),f);
 }
 if(mat>8.5) sky=mix(sky,vec3(.91,.86,1.),.26);
 color=vec4(sky,1.);
}
`
let geometry
export default function Bloom() {
  const ref = useRef()
  useEffect(() => {
    const canvas = ref.current,
      cover = canvas.parentElement
    const stage = cover.closest('.entrance') || cover
    const main = stage.closest('main')
    let gpu,
      frame = 0,
      prev = 0,
      t = 0,
      amplitude = 0,
      hidden = false
    const bins = new Uint8Array(128)
    function paint(now) {
      frame = 0
      if (!gpu || document.hidden || hidden || main.inert || main.classList.contains('leaving')) return
      const dt = Math.min(now - prev, 64)
      const music = sound.playing && !reduced()
      const fps = stage.classList.contains('past-hero') ? 20 : 60
      if (music && dt < 1000 / fps - 2) {
        queue()
        return
      }
      prev = now
      if (music) t += dt * 0.001
      let power = 0
      if (music && sound.analyser) {
        sound.analyser.getByteFrequencyData(bins)
        for (let i = 1; i < 20; i++) power += bins[i] / (19 * 255)
        power = Math.min(1, power * power * 1.9)
      } else if (music) power = 0.41 + 0.26 * Math.sin(t * 4) + 0.15 * Math.cos(t * 8)
      amplitude += (power - amplitude) * (amplitude < power ? 0.38 : 0.13)
      // Motion starts with playback and settles into the same pose when paused.
      const strength = music ? 1 : Math.min(1, amplitude * 2)
      gpu.draw(
        0.06 * amplitude + 0.045 * Math.sin(t * 1.6) * strength,
        0.047 * amplitude,
        amplitude,
        0.04 * Math.sin(t * 1.86) * strength,
      )
      if (music || amplitude > 0.002) queue()
    }
    function queue() {
      if (!frame && gpu) frame = requestAnimationFrame(paint)
    }
    function init() {
      try {
        const side = Math.min(
          1800,
          Math.round(
            Math.min(innerWidth, innerHeight) * Math.min(2, Math.max(1.4, devicePixelRatio)) * 1.28,
          ),
        )
        canvas.width = canvas.height = side
        geometry ??= lily()
        gpu = surface(canvas, vertex, fragment, ...geometry)
        gpu.draw(0, 0, 0, 0)
        canvas.dataset.ready = 'true'
        cover.classList.add('blooming')
      } catch {
        cover.classList.remove('blooming')
      }
    }
    function lost(e) {
      e.preventDefault()
      gpu?.dispose()
      gpu = null
      cover.classList.remove('blooming')
    }
    init()
    const visibility = new IntersectionObserver(([entry]) => {
      hidden = !entry.isIntersecting
      queue()
    })
    visibility.observe(canvas)
    const observer = new MutationObserver(() => {
      if (!main.inert) queue()
    })
    observer.observe(main, { attributes: true, attributeFilter: ['inert', 'class'] })
    sound.onChange = queue
    document.addEventListener('visibilitychange', queue)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', init)
    return () => {
      sound.onChange = null
      cancelAnimationFrame(frame)
      gpu?.dispose()
      visibility.disconnect()
      observer.disconnect()
      document.removeEventListener('visibilitychange', queue)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', init)
    }
  }, [])
  return <canvas className="bloom" ref={ref} aria-hidden="true" />
}
