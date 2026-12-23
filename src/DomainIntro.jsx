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
  const closed = useRef(false)
  function finishIntro(event) {
    if (closed.current) return
    closed.current = true
    const el = film.current
    const continueMusic = event?.type === 'ended' && !el.muted && !document.hidden
    el.muted = true
    el.pause()
    // The zoom is silent. Both film encodes then play 12.1 s of the trimmed track.
    finish(Math.max(0, Math.min(12.1, el.currentTime - 1.333)), continueMusic)
  }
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
      if (e.key === 'Escape') finishIntro()
    }
    const hide = () => {
      if (document.hidden) finishIntro()
    }
    window.addEventListener('pagehide', finishIntro)
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('keydown', close)
    return () => {
      closed.current = true
      window.removeEventListener('pagehide', finishIntro)
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('keydown', close)
      el.muted = true
      el.pause()
      el.removeAttribute('src')
      el.load()
    }
  }, [])
  return (
    <div className="jj-film" role="dialog" aria-label="Domain expansion" aria-modal="true">
      <video
        playsInline
        ref={film}
        onEnded={finishIntro}
        onError={finishIntro}
        muted={muted}
        disablePictureInPicture
      />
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
      <button autoFocus className="jj-skip" onClick={finishIntro}>
        Skip intro ↗
      </button>
    </div>
  )
}
