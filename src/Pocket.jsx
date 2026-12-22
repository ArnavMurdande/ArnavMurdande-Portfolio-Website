import { useEffect, useRef, useState } from 'react'
import { Maximize2, X, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { advance, drawVault, vault } from './vault'

const emptyInput = () => ({ keys: new Set(), look: 0, shot: false })
const bindings = ['w', 's', 'a', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ']
function controls(input) {
  const held = (a, b) => Number(input.keys.has(a) || input.keys.has(b))
  const pad = Array.from(navigator.getGamepads?.() || []).find((p) => p?.mapping === 'standard')
  const axis = (i) => (Math.abs(pad?.axes[i]) > 0.18 ? pad.axes[i] : 0)
  const button = (i) => Number(Boolean(pad?.buttons[i]?.pressed))
  const limit = (x) => Math.min(1, Math.max(-1, x))
  const command = {
    move: limit(held('w', 'arrowup') - held('s', 'arrowdown') - axis(1) + button(12) - button(13)),
    strafe: limit(held('d') - held('a') + axis(0)),
    turn: limit(held('arrowright') - held('arrowleft') + axis(2) + button(15) - button(14)),
    look: input.look,
    fire: held(' ', 'mouse') || button(7) || button(0) || input.shot,
  }
  input.look = 0
  input.shot = false
  return command
}
const captions = { ready: 'Start', paused: 'Resume', won: 'Replay', lost: 'Retry', playing: 'Pause' }
export default function Pocket() {
  const small = useRef(),
    big = useRef(),
    dialog = useRef()
  const game = useRef(),
    input = useRef(emptyInput()),
    drag = useRef()
  const [phase, set] = useState('ready')
  const [expanded, expand] = useState(false)
  const active = phase === 'playing'
  function enlarge() {
    dialog.current.showModal()
    expand(true)
  }
  function requestLock(target) {
    if (
      target &&
      matchMedia('(hover: hover) and (pointer: fine)').matches &&
      document.pointerLockElement !== target &&
      target.requestPointerLock
    ) {
      try {
        const res = target.requestPointerLock()
        res?.catch?.(() => {})
      } catch {
        // Fallback seamlessly to window-level pointermove aiming
      }
    }
  }
  function releaseLock() {
    if (document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock()
      } catch {
        // Ignore browser exitPointerLock restrictions
      }
    }
  }
  function dismiss() {
    releaseLock()
    dialog.current.close()
    expand(false)
    if (active) set('paused')
  }
  function toggle() {
    if (active) {
      releaseLock()
      set('paused')
      return
    }
    if (phase === 'won' || phase === 'lost') game.current = vault()
    const shouldExpand = !expanded && matchMedia('(pointer: coarse), (max-width: 850px)').matches
    if (shouldExpand) enlarge()
    // Engage FPS Pointer Lock immediately on Start/Resume on desktop/laptop
    // (must run inside the click user gesture so the cursor hides right away).
    else requestLock(expanded ? big.current : small.current)
    set('playing')
  }
  useEffect(() => {
    if (!game.current) game.current = vault()
    const g = game.current
    const el = expanded ? big.current : small.current
    const c = el.getContext('2d')
    drawVault(c, g)
    if (!active) {
      if (document.pointerLockElement === el) releaseLock()
      return
    }
    const state = (input.current = emptyInput())
    let hadLock = document.pointerLockElement === el
    const pause = () => {
      hadLock = false
      if (document.pointerLockElement === el) releaseLock()
      set('paused')
    }
    let frame,
      last = performance.now()
    const tick = (now) => {
      if (el.closest('[inert]') || (!expanded && document.querySelector('dialog[open]'))) {
        pause()
        return
      }
      const outcome = advance(g, controls(state), Math.max(0, Math.min(0.05, (now - last) / 1000)))
      last = now
      drawVault(c, g)
      if (outcome) {
        // Clear hadLock BEFORE releasing pointer lock so pointerlockchange
        // cannot overwrite 'won' / 'lost' with 'paused'.
        hadLock = false
        if (document.pointerLockElement === el) releaseLock()
        set(outcome)
      } else frame = requestAnimationFrame(tick)
    }
    const key = (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.target.closest?.('input,textarea,select')) return
      const k = e.key.toLowerCase()
      if (k === 'escape') {
        pause()
        return
      }
      if (!bindings.includes(k)) return
      e.preventDefault()
      if (e.type === 'keydown') {
        state.keys.add(k)
        if (k === ' ') state.shot = true
      } else state.keys.delete(k)
    }
    // Window-wide mouse aiming so moving outside the Gameboy console never breaks aim.
    // Works seamlessly both under FPS Pointer Lock (infinite 360° turn) and unlocked fallback.
    let lastMouseX = null
    const onWindowPointerMove = (e) => {
      if (e.pointerType !== 'mouse') return
      const locked = document.pointerLockElement === el
      if (locked) {
        const dx = Math.max(-120, Math.min(120, e.movementX || 0))
        state.look += dx * 0.0045
        lastMouseX = null
        return
      }
      if (drag.current !== null && drag.current !== undefined) return
      const rawDx = e.movementX || (lastMouseX !== null ? e.clientX - lastMouseX : 0)
      lastMouseX = e.clientX
      const dx = Math.max(-120, Math.min(120, rawDx))
      state.look += dx * 0.006
    }
    const onWindowPointerUp = (e) => {
      if (e.pointerType === 'mouse') state.keys.delete('mouse')
      lastMouseX = null
    }
    const onPointerLockChange = () => {
      if (document.pointerLockElement === el) {
        hadLock = true
      } else if (hadLock) {
        hadLock = false
        pause()
      }
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.35) pause()
      },
      { threshold: 0.35 },
    )
    observer.observe(el)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true })
    window.addEventListener('pointerup', onWindowPointerUp, { passive: true })
    window.addEventListener('blur', pause)
    document.addEventListener('pointerlockchange', onPointerLockChange)
    frame = requestAnimationFrame(tick)
    return () => {
      hadLock = false
      observer.disconnect()
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('pointermove', onWindowPointerMove)
      window.removeEventListener('pointerup', onWindowPointerUp)
      window.removeEventListener('blur', pause)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      cancelAnimationFrame(frame)
      drag.current = null
      if (document.pointerLockElement === el) releaseLock()
    }
  }, [active, expanded])
  function bind(key) {
    return {
      onPointerDown(e) {
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        input.current.keys.add(key)
        if (key === ' ') input.current.shot = true
      },
      onLostPointerCapture() {
        input.current.keys.delete(key)
      },
      onKeyDown(e) {
        if (e.key === 'Enter') {
          input.current.keys.add(key)
          if (key === ' ') input.current.shot = true
        }
      },
      onKeyUp() {
        input.current.keys.delete(key)
      },
      onBlur() {
        input.current.keys.delete(key)
      },
    }
  }
  function unit(full) {
    return (
      <div className="pg-pocket">
        <div className="pg-pocket-head">
          <b>
            AM <i>POCKET</i>
          </b>
          <span>POWER</span>
          <button aria-label={full ? 'Close game' : 'Expand game'} onClick={full ? dismiss : enlarge}>
            {full ? <X /> : <Maximize2 />}
          </button>
        </div>
        <div className="pg-lcd">
          <canvas
            ref={full ? big : small}
            width="320"
            height="192"
            aria-label="Vault Run, first-person drone hunt"
            onPointerDown={(e) => {
              if (!active) return
              input.current.shot = true
              if (e.pointerType === 'mouse') {
                input.current.keys.add('mouse')
                requestLock(e.currentTarget)
              } else {
                e.currentTarget.setPointerCapture(e.pointerId)
                drag.current = e.clientX
              }
            }}
            onPointerMove={(e) => {
              if (!active || e.pointerType === 'mouse') return
              if (drag.current !== null && drag.current !== undefined) {
                input.current.look += (e.clientX - drag.current) * 0.009
                drag.current = e.clientX
              }
            }}
            onLostPointerCapture={() => {
              drag.current = null
              input.current.keys.delete('mouse')
            }}
          />
          {!active && (
            <button className="pg-boot" onClick={toggle}>
              <b>
                {{ ready: 'Vault Run', paused: 'Paused', lost: 'Signal lost', won: 'Vault clear' }[phase]}
              </b>
              <span>▶ {captions[phase]}</span>
            </button>
          )}
        </div>
        <div className="pg-pocket-controls">
          <div className="pg-pad">
            {[
              ['arrowup', 'Move forward', ChevronUp],
              ['arrowleft', 'Turn left', ChevronLeft],
              ['arrowright', 'Turn right', ChevronRight],
              ['arrowdown', 'Move back', ChevronDown],
            ].map(([key, label, Glyph]) => (
              <button key={key} aria-label={label} {...bind(key)}>
                <Glyph size={19} />
              </button>
            ))}
          </div>
          <div className="pg-speaker" aria-hidden="true" />
          <div className="pg-actions">
            <button onClick={toggle} aria-label={captions[phase] + ' Vault Run'}>
              {active ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <button {...bind(' ')} aria-label="Fire">
              A
            </button>
          </div>
        </div>
      </div>
    )
  }
  const help = (
    <p className="pg-pocket-help">
      Hunt six drones. WASD to move, mouse to aim, click or Space to fire, and press Esc on laptop or
      desktop to pause. On touch, steer with the pad and fire with A. Gamepad supports both sticks and RT.
    </p>
  )
  return (
    <div className="pg-pocket-wrap">
      {unit(false)}
      {help}
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault()
          dismiss()
        }}
        className="pg-expanded"
        aria-label="Vault Run"
      >
        {unit(true)}
        {help}
      </dialog>
    </div>
  )
}
