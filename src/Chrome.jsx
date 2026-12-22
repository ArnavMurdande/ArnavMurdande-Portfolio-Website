import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Download, FileText, Grid2X2, Menu, X } from 'lucide-react'
import { FaGithub } from 'react-icons/fa'
import { PROFILE } from './data/portfolioData'
import { reduced, jump } from './themes'
import '@fontsource/noto-sans-devanagari/devanagari-600.css'
import '@fontsource/noto-sans-bengali/bengali-600.css'
import '@fontsource/noto-sans-gujarati/gujarati-600.css'
import '@fontsource/noto-sans-kannada/kannada-600.css'
import '@fontsource/noto-sans-tamil/tamil-600.css'
const greetings = [
  ['en', 'Hello'],
  ['hi', 'नमस्ते'],
  ['mr', 'नमस्कार'],
  ['kn', 'ನಮಸ್ಕಾರ'],
  ['gu', 'નમસ્તે'],
  ['bn', 'নমস্কার'],
  ['ta', 'வணக்கம்'],
  ['ja', 'こんにちは'],
  ['ko', '안녕하세요'],
  ['zh', '你好'],
  ['de', 'Hallo'],
  ['fr', 'Bonjour'],
  ['es', 'Hola'],
]
const nav = {
  hero: 'Home',
  skills: 'Skills',
  experience: 'Experience',
  projects: 'Projects',
  education: 'Education',
  awards: 'Awards',
  credentials: 'Certifications',
  interests: 'Interests',
}
export function Welcome() {
  const [pos, set] = useState(() =>
    reduced() || sessionStorage.getItem('am-visited') || location.hash ? -1 : 0,
  )
  const end = pos < 0 || pos >= greetings.length
  useEffect(() => {
    if (end) return
    const stop = () => set(-1)
    sessionStorage.setItem('am-visited', '1')
    const timer = setInterval(() => set((p) => p + 1), 410)
    const events = ['wheel', 'touchmove', 'keydown']
    events.forEach((type) => window.addEventListener(type, stop, { passive: true }))
    return () => {
      clearInterval(timer)
      events.forEach((type) => window.removeEventListener(type, stop))
    }
  }, [end])
  if (pos < 0) return null
  const [lang, word] = greetings[Math.min(pos, greetings.length - 1)]
  return (
    <button
      className={'welcome' + (end ? ' finished' : '')}
      aria-label="Skip greetings"
      onClick={() => set(-1)}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) set(-1)
      }}
    >
      <span key={lang} lang={lang}>
        {word}
        <b>.</b>
      </span>
      <small>
        Skip <ArrowUpRight size={16} />
      </small>
      <i style={{ width: ((pos + 1) / greetings.length) * 100 + '%' }} />
    </button>
  )
}
export function Dock({ show, openGrid, home }) {
  const [menu, setMenu] = useState(false)
  const ref = useRef()
  useEffect(() => {
    const close = (e) => {
      if (e.key === 'Escape' || (e.type === 'pointerdown' && !ref.current.contains(e.target)))
        setMenu(false)
    }
    window.addEventListener('pointerdown', close)
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', close)
    }
  }, [])
  return (
    <div ref={ref} className={'dock-wrap' + (show ? ' visible' : '')} inert={!show}>
      <nav className="dock" aria-label="Portfolio">
        <button
          className="mark"
          aria-label="Home"
          onClick={() => {
            setMenu(false)
            home()
          }}
        >
          AM
        </button>
        <a
          className="social github"
          aria-label="GitHub"
          href={PROFILE.github}
          target="_blank"
          rel="noreferrer"
        >
          <FaGithub />
        </a>
        <a
          className="social linkedin"
          aria-label="LinkedIn"
          href={PROFILE.linkedin}
          target="_blank"
          rel="noreferrer"
        >
          <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">
            <rect x="1.5" y="1.5" width="21" height="21" rx="2" fill="currentColor" />
            <g fill="white">
              <circle className="in-dot" cx="6.6" cy="6.7" r="1.78" />
              <path d="M5 9.6h3.2v9.7H5z" />
              <path
                className="in-letter"
                d="M10.3 9.6h3v1.34c.65-1.09 1.74-1.63 3.02-1.63 2.61 0 3.69 1.61 3.69 4.56v5.43h-3.2v-5.14c0-1.33-.32-2.12-1.53-2.12-1.2 0-1.79.82-1.79 2.33v4.93H10.3z"
              />
            </g>
          </svg>
        </a>
        <a className="resume" aria-label="Download Resume" download href="/Arnav Murdande Resume.pdf">
          <span className="resume-roll" aria-hidden="true">
            {Array.from('Resume', (letter, i) => (
              <span key={i} data-letter={letter} style={{ '--i': i }}>
                {letter}
              </span>
            ))}
          </span>
          <Download className="resume-download" size={15} aria-hidden="true" />
          <FileText className="resume-doc" size={19} aria-hidden="true" />
        </a>
        <button
          onClick={() => {
            setMenu(false)
            openGrid()
          }}
          aria-label="Themes"
          title="Themes"
        >
          <Grid2X2 size={21} />
        </button>
        <button aria-expanded={menu} onClick={() => setMenu(!menu)} aria-label="Menu">
          {menu ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>
      {menu && (
        <div className="jump-list">
          {Object.entries(nav).map(([id, label]) => (
            <button
              key={id}
              onClick={() => {
                setMenu(false)
                id === 'hero' ? home() : jump(id)
              }}
            >
              {label}
              <ArrowUpRight size={16} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
