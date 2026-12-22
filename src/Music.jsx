import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Music as Notes,
  X,
  Radio,
  Search,
  Minus,
  Maximize2,
  GripVertical,
  PanelRightClose,
  PanelLeftClose,
  ChevronLeft,
  ChevronRight,
  Play,
} from 'lucide-react'
import songs from './data/songs.json'
import { sound } from './sound'

const list = 'PLTWJu0kmqbjYTYp30MrGoyFCyhT-U32RD'
const playlist = 'https://music.youtube.com/playlist?list=' + list
const user = import.meta.env.VITE_LISTENBRAINZ_USER ?? 'RedHexon'
const tracks = songs
const normalized = (s) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '')

async function liveTrack(signal) {
  if (!user) return null
  const response = await fetch(
    'https://api.listenbrainz.org/1/user/' + encodeURIComponent(user) + '/playing-now',
    { signal, cache: 'no-store' },
  )
  if (!response.ok) throw Error()
  const info = (await response.json()).payload?.listens?.[0]?.track_metadata
  if (!info?.track_name) return null
  const source = info.additional_info?.origin_url || ''
  const id = source.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/)?.[1]
  const title = normalized(info.track_name),
    artist = normalized(info.artist_name || '')
  const match =
    title &&
    tracks.find(([, t, a]) => normalized(t).includes(title) && artist && normalized(a + t).includes(artist))
  return [id || match?.[0], info.track_name, info.artist_name || '']
}

// Use the official API only once a video is requested. The iframe itself
// remains playable even if an extension blocks the optional API script.
let api
function youtube() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!api)
    api = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => {
        resolve(window.YT)
        previous?.()
      }
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.onerror = () => {
        api = null
        reject(Error())
      }
      document.head.append(script)
    })
  return api
}
const Video = memo(function Video({ id, start = 0, playerRef, onPlayback, onError, height }) {
  const frame = useRef()
  useEffect(() => {
    let active = true,
      player
    youtube()
      .then((YT) => {
        if (!active) return
        player = new YT.Player(frame.current, {
          events: {
            onReady: () => {
              if (active && playerRef) playerRef.current = player
            },
            onStateChange: (e) => {
              if (active) onPlayback(e.data === 1)
            },
            onError: () => {
              if (active) {
                onPlayback(false)
                onError('Open this track on YouTube Music.')
              }
            },
          },
        })
        if (playerRef) playerRef.current = player
      })
      .catch(() => {})
    return () => {
      active = false
      if (playerRef?.current === player) playerRef.current = null
      player?.destroy()
    }
  }, [id, start])
  return (
    <div className="song-video">
      <iframe
        ref={frame}
        title="YouTube player"
        style={height ? { height: height + 'px' } : undefined}
        src={
          'https://www.youtube.com/embed/' +
          id +
          '?enablejsapi=1&autoplay=1&playsinline=1&rel=0' +
          (start > 0 ? '&start=' + start : '') +
          '&origin=' +
          encodeURIComponent(location.origin)
        }
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      />
    </div>
  )
})

// Pointer capture keeps drags continuous across the embedded video. Only
// write transforms during movement, without re-rendering the song list.
function usePosition(visible, mini, resizing, onSide) {
  const panel = useRef(),
    drag = useRef(),
    saved = useRef(),
    lastEdge = useRef('right')
  function emitEdge(edge) {
    if (lastEdge.current !== edge) {
      lastEdge.current = edge
      onSide?.(edge)
    }
  }
  function cornerFor(x, width, side) {
    if (side === 'left') return 'right'
    if (side === 'right') return 'left'
    return x + width / 2 < innerWidth / 2 ? 'right' : 'left'
  }
  function place(x, y, snap = false) {
    const el = panel.current
    if (!el) return
    const w = el.offsetWidth
    const maxX = Math.max(8, innerWidth - w - 8)
    const minY = innerHeight <= 500 ? 48 : innerWidth <= 600 ? 78 : 88
    const maxY = Math.max(minY, innerHeight - el.offsetHeight - 8)
    const side = snap ? (x < 38 ? 'left' : x > maxX - 30 ? 'right' : null) : null
    x = side === 'right' ? maxX : side === 'left' ? 8 : Math.max(8, Math.min(x, maxX))
    y = Math.max(minY, Math.min(y, maxY))
    const corner = cornerFor(x, w, side)
    saved.current = { x, y, side, corner }
    el.style.left = Math.round(x) + 'px'
    el.style.top = Math.round(y) + 'px'
    el.style.right = 'auto'
    el.style.bottom = 'auto'
    el.style.transform = 'none'
    el.dataset.side = side || ''
    el.dataset.corner = corner
    emitEdge(corner === 'right' ? 'left' : 'right')
  }
  function syncFromRect() {
    const el = panel.current
    if (!el || (!el.style.left && !el.style.transform)) return
    const b = el.getBoundingClientRect()
    const maxX = Math.max(8, innerWidth - b.width - 8)
    const prevSide = saved.current?.side ?? null
    const side =
      prevSide === 'left' && b.left < 40
        ? 'left'
        : prevSide === 'right' && b.left > maxX - 32
          ? 'right'
          : null
    const corner = cornerFor(b.left, b.width, side)
    saved.current = { x: b.left, y: b.top, side, corner }
    el.dataset.side = side || ''
    el.dataset.corner = corner
    emitEdge(corner === 'right' ? 'left' : 'right')
  }
  useLayoutEffect(() => {
    if (!visible || !mini) return
    const resize = () => {
      if (resizing.current) return
      const pos = saved.current
      if (pos) place(pos.side === 'right' ? innerWidth : pos.x, pos.y, !!pos.side)
      else if (panel.current) {
        panel.current.dataset.side = 'right'
        panel.current.dataset.corner = 'left'
        emitEdge('right')
      }
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(panel.current)
    addEventListener('resize', resize)
    return () => {
      observer.disconnect()
      removeEventListener('resize', resize)
    }
  }, [visible, mini])
  useLayoutEffect(() => {
    if (!mini && panel.current) {
      panel.current.style.left = ''
      panel.current.style.top = ''
      panel.current.style.right = ''
      panel.current.style.bottom = ''
      panel.current.style.transform = ''
      delete panel.current.dataset.side
      delete panel.current.dataset.corner
    }
  }, [mini])
  const handle = {
    onPointerDown(e) {
      if (e.button !== 0) return
      const b = panel.current.getBoundingClientRect()
      drag.current = { x: e.clientX - b.x, y: e.clientY - b.y }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove(e) {
      if (!drag.current) return
      place(e.clientX - drag.current.x, e.clientY - drag.current.y)
    },
    onPointerUp(e) {
      if (!drag.current) return
      place(e.clientX - drag.current.x, e.clientY - drag.current.y, true)
      drag.current = null
    },
    onLostPointerCapture() {
      if (!drag.current) return
      drag.current = null
      const b = panel.current?.getBoundingClientRect()
      if (b) place(b.x, b.y, true)
    },
    onKeyDown(e) {
      if (!e.key.startsWith('Arrow')) return
      e.preventDefault()
      const b = panel.current.getBoundingClientRect()
      place(
        e.key === 'ArrowLeft' ? 0 : e.key === 'ArrowRight' ? innerWidth : b.x,
        b.y + (e.key === 'ArrowUp' ? -40 : e.key === 'ArrowDown' ? 40 : 0),
        true,
      )
    },
  }
  return [panel, handle, syncFromRect]
}

function Library({ change, id, query, search }) {
  const needle = query.trim().toLowerCase()
  const results = needle
    ? tracks.filter(([, t, a]) => (t + ' ' + a).toLowerCase().includes(needle))
    : tracks
  const [count, set] = useState(40)
  return (
    <>
      <label className="song-search">
        <Search size={16} />
        <input
          type="search"
          placeholder={'Search ' + tracks.length + ' tracks'}
          aria-label="Search songs"
          value={query}
          onChange={(e) => {
            set(40)
            search(e.target.value)
          }}
        />
      </label>
      <div className="songs" key={query}>
        {results.slice(0, count).map((s, i) => (
          <button key={s[0] + i} aria-pressed={id === s[0]} onClick={() => change(s)}>
            <span>
              {s[1]}
              <small>{s[2]}</small>
            </span>
            <time>{s[3]}</time>
          </button>
        ))}
        {!results.length && <p>No tracks found.</p>}
        {count < results.length && <button onClick={() => set(count + 40)}>Show more tracks</button>}
      </div>
    </>
  )
}

export default function Music() {
  const [mode, setMode] = useState('closed'),
    [live, setLive] = useState(false)
  const [current, pick] = useState(null),
    [playing, setPlaying] = useState(false)
  const [query, search] = useState(''),
    [status, setStatus] = useState('')
  const [tuckSide, setTuckSide] = useState('right'),
    [edgeSide, setEdgeSide] = useState('right'),
    [startAt, setStartAt] = useState(0)
  const wrapper = useRef(),
    active = useRef(),
    ytPlayer = useRef(),
    savedTime = useRef(0),
    resizing = useRef(false)
  const [id, title, artist] = current || []
  const embed = !!id
  const open = mode === 'open',
    tucked = mode === 'tucked' && embed,
    mini = !open && !tucked && embed
  const [panel, handle, syncFromRect] = usePosition(open || mini, mini, resizing, setEdgeSide)
  function playback(value) {
    sound.playing = value
    sound.onChange?.()
    setPlaying(value)
  }
  function reset() {
    active.current = null
    savedTime.current = 0
    setStartAt(0)
    playback(false)
    setStatus('')
    pick(null)
  }
  function stopAndClose() {
    reset()
    setLive(false)
    setMode('closed')
  }
  function tuckPlayer() {
    const corner = panel.current?.dataset.corner
    const side = mini ? (corner === 'right' ? 'left' : 'right') : edgeSide
    try {
      const p = ytPlayer.current
      if (typeof p?.getCurrentTime === 'function') {
        savedTime.current = Math.max(0, Math.floor(p.getCurrentTime() || 0))
      }
      if (typeof p?.pauseVideo === 'function') p.pauseVideo()
    } catch {
      /* Safe fallback: unmounting the embed guarantees playback pauses. */
    }
    playback(false)
    setTuckSide(side)
    setMode('tucked')
  }
  function untuckPlayer() {
    setStartAt(savedTime.current)
    setMode('mini')
  }
  function sizeBounds() {
    const navTop = innerHeight <= 500 ? 48 : 90
    const gap = innerHeight <= 500 ? 9 : Math.max(12, Math.min(32, innerWidth * 0.02))
    const toggle = innerHeight <= 500 ? 36 : Math.max(44, Math.min(56, innerWidth * 0.035))
    const minW = mini ? 220 : Math.min(300, innerWidth - 16)
    const maxW = Math.max(minW, Math.min(mini ? 720 : 820, innerWidth - 16))
    const reserve = mini ? navTop + gap + 66 : navTop + gap + toggle + 12 + 240
    const maxH = Math.max(200, Math.min(mini ? 520 : 460, innerHeight - reserve))
    return { minW, maxW, maxH }
  }
  const [sizes, setSizes] = useState({ open: null, mini: null })
  const sizeKey = mini ? 'mini' : 'open'
  const size = sizes[sizeKey]
  const resizeDrag = useRef(null)
  function startResize(e) {
    if (e.button !== undefined && e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    const el = panel.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const iframe = el.querySelector('.song-video iframe')
    const curVideoH = iframe ? iframe.getBoundingClientRect().height : 200
    const corner = mini ? el.dataset.corner || 'left' : 'left'
    resizing.current = true
    resizeDrag.current = {
      x: e.clientX,
      y: e.clientY,
      w: rect.width,
      h: curVideoH,
      left: rect.left,
      right: rect.right,
      top: rect.top,
      positioned: mini && !!el.style.left,
      corner,
      key: sizeKey,
      dirX: corner === 'left' ? -1 : 1,
      dirY: open ? -1 : 1,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function moveResize(e) {
    const d = resizeDrag.current
    if (!d) return
    e.stopPropagation()
    const { minW, maxW, maxH } = sizeBounds()
    const nextW = Math.round(Math.max(minW, Math.min(maxW, d.w + (e.clientX - d.x) * d.dirX)))
    const nextH = embed
      ? Math.round(Math.max(200, Math.min(maxH, d.h + (e.clientY - d.y) * d.dirY)))
      : undefined
    // Keep the opposite horizontal edge pinned when compact view is transform-positioned.
    if (d.positioned && panel.current) {
      const nextX =
        d.corner === 'left'
          ? Math.max(8, Math.min(innerWidth - nextW - 8, d.right - nextW))
          : Math.max(8, Math.min(d.left, innerWidth - nextW - 8))
      const el = panel.current
      const minY = innerHeight <= 500 ? 48 : innerWidth <= 600 ? 78 : 88
      const maxY = Math.max(minY, innerHeight - el.offsetHeight - 8)
      const nextY = Math.max(minY, Math.min(d.top, maxY))
      el.style.left = Math.round(nextX) + 'px'
      el.style.top = Math.round(nextY) + 'px'
      el.style.transform = 'none'
    }
    setSizes((prev) => ({ ...prev, [d.key]: { w: nextW, h: nextH } }))
  }
  function endResize(e) {
    if (!resizeDrag.current) return
    e?.stopPropagation?.()
    resizeDrag.current = null
    resizing.current = false
    if (mini) syncFromRect()
  }
  function keyResize(e) {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const el = panel.current
    if (!el) return
    const curW = size?.w ?? el.getBoundingClientRect().width
    const curH = size?.h ?? 200
    const { minW, maxW, maxH } = sizeBounds()
    const dw = e.key === 'ArrowRight' ? 28 : e.key === 'ArrowLeft' ? -28 : 0
    const dh = e.key === 'ArrowDown' ? 24 : e.key === 'ArrowUp' ? -24 : 0
    setSizes((prev) => ({
      ...prev,
      [sizeKey]: {
        w: Math.max(minW, Math.min(maxW, Math.round(curW + dw))),
        h: embed ? Math.max(200, Math.min(maxH, Math.round(curH + dh))) : undefined,
      },
    }))
  }
  function change(track, automatic = false) {
    const previous = active.current
    if (track && previous && track[0] === previous[0] && track[1] === previous[1]) {
      if (automatic) return
      return
    }
    reset()
    if (!track) return
    active.current = track
    pick(track)
  }
  function tab(next) {
    if (next === live) return
    reset()
    setLive(next)
    if (next) setStatus('Checking live status…')
  }
  useEffect(() => {
    if (!live) return
    const controller = new AbortController()
    let timer
    async function update() {
      try {
        const track = await liveTrack(controller.signal)
        if (controller.signal.aborted) return
        change(track, true)
        if (!track) setStatus('Arnav isn’t live right now.')
      } catch {
        if (controller.signal.aborted) return
        reset()
        setStatus('Live status unavailable.')
      }
      if (user) timer = setTimeout(update, 20000)
    }
    update()
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [live])
  useEffect(
    () => () => {
      sound.playing = false
    },
    [],
  )
  function close() {
    setMode(embed ? 'mini' : 'closed')
    if (live && !id) tab(false)
  }
  useEffect(() => {
    if (!open) return
    function dismiss(e) {
      if (e.key === 'Escape' || (e.type === 'pointerdown' && !wrapper.current.contains(e.target))) close()
    }
    addEventListener('pointerdown', dismiss)
    addEventListener('keydown', dismiss)
    return () => {
      removeEventListener('pointerdown', dismiss)
      removeEventListener('keydown', dismiss)
    }
  }, [open, id, live])

  return (
    <aside className="music" ref={wrapper} aria-label="Music">
      {(open || mini) && (
        <div
          ref={panel}
          style={size?.w ? { width: size.w + 'px' } : undefined}
          className={'music-pane' + (mini ? ' mini' : '') + (embed ? ' has-video' : '')}
        >
          {open && (
            <div className="music-tabs">
              <button aria-pressed={!live} onClick={() => tab(false)}>
                Playlist
              </button>
              <button aria-pressed={live} onClick={() => tab(true)}>
                <Radio size={15} /> Live
              </button>
              <a href={playlist} target="_blank" rel="noreferrer" aria-label="Open YouTube Music">
                <span className="yt-long">YouTube Music</span>
                <span className="yt-short">YT</span>
                <ArrowUpRight size={13} />
              </a>
              {embed && (
                <button
                  className="song-icon"
                  aria-label="Hide and pause player"
                  title="Hide & pause"
                  onClick={tuckPlayer}
                >
                  {edgeSide === 'left' ? (
                    <PanelLeftClose size={15} />
                  ) : (
                    <PanelRightClose size={15} />
                  )}
                </button>
              )}
              <button
                className="song-icon"
                aria-label="Minimize player"
                title="Minimize"
                onClick={() => (id ? setMode('mini') : close())}
              >
                <Minus size={18} />
              </button>
              <button
                className="song-icon"
                aria-label="Close player"
                title="Close"
                onClick={stopAndClose}
              >
                <X size={17} />
              </button>
            </div>
          )}
          {title && (
            <div className="now-track">
              <div className="song-bar">
                {mini ? (
                  <span
                    {...handle}
                    className="song-grip"
                    tabIndex={0}
                    role="group"
                    aria-label="Drag to move. Use left and right arrows to dock."
                    title="Drag to move or dock"
                  >
                    <GripVertical size={18} />
                    <span>{title}</span>
                  </span>
                ) : (
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={
                      id
                        ? 'https://music.youtube.com/watch?v=' + id + '&list=' + list
                        : 'https://music.youtube.com/search?q=' + encodeURIComponent(title + ' ' + artist)
                    }
                  >
                    {title} ↗
                  </a>
                )}
                {mini && (
                  <button
                    className="song-icon"
                    aria-label="Hide and pause player"
                    title="Hide & pause"
                    onClick={tuckPlayer}
                  >
                    {edgeSide === 'left' ? (
                      <PanelLeftClose size={15} />
                    ) : (
                      <PanelRightClose size={15} />
                    )}
                  </button>
                )}
                {mini && (
                  <button
                    className="song-icon"
                    aria-label="Expand player"
                    title="Expand"
                    onClick={() => setMode('open')}
                  >
                    <Maximize2 size={15} />
                  </button>
                )}
                {mini && (
                  <button
                    className="song-icon"
                    aria-label="Close player"
                    title="Close"
                    onClick={stopAndClose}
                  >
                    <X size={17} />
                  </button>
                )}
              </div>
              {embed && (
                <Video
                  key={id + ':' + startAt}
                  id={id}
                  start={startAt}
                  playerRef={ytPlayer}
                  height={size?.h}
                  onPlayback={playback}
                  onError={setStatus}
                />
              )}
            </div>
          )}
          {open && status && <p role="status">{status}</p>}
          {open && !live && <Library id={id} change={change} query={query} search={search} />}
          <button
            type="button"
            className="song-resize"
            aria-label="Resize player"
            title="Drag to resize (double-click to reset)"
            onPointerDown={startResize}
            onPointerMove={moveResize}
            onPointerUp={endResize}
            onLostPointerCapture={endResize}
            onKeyDown={keyResize}
            onDoubleClick={() => setSizes((prev) => ({ ...prev, [sizeKey]: null }))}
          >
            <svg viewBox="0 0 28 28" aria-hidden="true" focusable="false">
              <path
                d={
                  mini
                    ? 'M 5.3 13.2 A 16.2 16.2 0 0 1 13.2 5.3'
                    : 'M 7.7 16.4 A 18 18 0 0 1 16.4 7.7'
                }
              />
            </svg>
          </button>
        </div>
      )}
      {tucked && (
        <button
          type="button"
          className={'music-edge-tab ' + tuckSide}
          onClick={untuckPlayer}
          aria-label="Show and resume player"
          title={'Show & resume: ' + title}
        >
          {tuckSide === 'right' && <ChevronLeft size={16} />}
          <Play size={12} fill="currentColor" strokeWidth={2} />
          <span>{title}</span>
          {tuckSide === 'left' && <ChevronRight size={16} />}
        </button>
      )}
      {!mini && !tucked && (
        <button
          className={'audio-toggle' + (playing ? ' playing' : '')}
          onClick={open ? close : () => setMode('open')}
          aria-expanded={open}
          aria-label={open ? 'Close music' : 'Open music'}
        >
          {open ? <X /> : <Notes size={22} strokeWidth={2.25} fill="currentColor" />}
        </button>
      )}
    </aside>
  )
}
