import { useLayoutEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { artwork, reduced } from './themes'
import './ritual.css'

// Mounted by the gallery's click, before the lazy chapter code loads. Both
// encodes include the same silent black lead-in for the postcard zoom.
export default function DomainIntro({ frame, finish }) {
  const film = useRef()
  const [muted, mute] = useState(false)
  const [waiting, wait] = useState(false)
  function play() {
    const video = film.current
    video
      .play()
      .then(() => wait(false))
      .catch(() => wait(true))
  }
  useLayoutEffect(() => {
    const el = film.current
    el.src = el.canPlayType('video/mp4; codecs="avc1.640020"')
      ? '/domain/expansion.mp4'
      : '/domain/expansion.webm'
    play()
    const close = (e) => {
      if (e.key === 'Escape') finish()
    }
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('keydown', close)
      el.pause()
      el.removeAttribute('src')
      el.load()
    }
  }, [])
  return (
    <div className="jj-film" role="dialog" aria-label="Domain expansion" aria-modal="true">
      <video playsInline ref={film} onEnded={finish} onError={finish} muted={muted} disablePictureInPicture />
      {!reduced() && (
        <img
          alt=""
          src={artwork('sorcery')}
          style={{
            '--origin': `translate(${frame.x}px,${frame.y}px) scale(${frame.width / innerWidth},${frame.height / innerHeight})`,
          }}
        />
      )}
      {waiting && (
        <button className="jj-play" onClick={play}>
          Play intro
        </button>
      )}
      <button
        className="jj-audio"
        aria-label={muted ? 'Unmute intro' : 'Mute intro'}
        onClick={() => mute(!muted)}
      >
        {muted ? <VolumeX /> : <Volume2 />}
      </button>
      <button autoFocus className="jj-skip" onClick={finish}>
        Skip intro ↗
      </button>
    </div>
  )
}
