import { lazy, Suspense, useLayoutEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource/caveat/latin-600.css'
import './base.css'
import './sky.css'
import { themes, moveTo } from './themes'
import { Entrance, Cover } from './Entrance'
import { Welcome, Dock } from './Chrome'
import Gallery from './Gallery'
import DomainIntro from './DomainIntro'
import Music from './Music'
const Studio = lazy(() => import('./Studio'))
const Worlds = lazy(() => import('./Worlds'))
const Play = lazy(() => import('./Play'))
const initial = location.hash.slice(1)
history.scrollRestoration = 'manual'
function App() {
  const [theme, choose] = useState(Object.hasOwn(themes, initial) ? initial : 'lily')
  const [intro, setIntro] = useState(!Object.hasOwn(themes, initial))
  const [docked, showDock] = useState(!intro)
  const [grid, setGrid] = useState(false)
  const [atEnd, setAtEnd] = useState(false)
  const [revision, bump] = useState(0)
  const home = () =>
    intro
      ? moveTo(
          document.querySelector('.entrance').offsetHeight -
            document.querySelector('.studio-stage').offsetHeight,
        )
      : moveTo(0)
  const score = useRef(null)
  const [film, setFilm] = useState(null)
  const [ending, setEnding] = useState('ready')
  const shrine = theme === 'sorcery'
  const locked = Boolean(film) || ending === 'burn' || ending === 'reveal'
  function select(id, frame = null) {
    score.current = null
    setFilm(id === 'sorcery' ? frame : null)
    setEnding('ready')
    setAtEnd(false)
    choose(id)
    setIntro(false)
    showDock(true)
    setGrid(false)
    bump((n) => n + 1)
    history.replaceState(null, '', '#' + id)
  }
  useLayoutEffect(() => {
    const followLink = () => {
      const id = location.hash.slice(1)
      if (Object.hasOwn(themes, id)) select(id)
    }
    window.addEventListener('hashchange', followLink)
    return () => window.removeEventListener('hashchange', followLink)
  }, [])
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [revision])
  const Content = theme === 'lily' ? Studio : ['arcade', 'race'].includes(theme) ? Play : Worlds
  return (
    <div className={'portfolio theme-' + theme} data-ending={shrine ? ending : undefined}>
      {film && (
        <DomainIntro
          key={'film-' + revision}
          frame={film}
          finish={(seconds, continueMusic) => {
            score.current = { seconds, continueMusic }
            setFilm(null)
          }}
        />
      )}
      <Welcome />
      <Dock show={docked && !grid && !atEnd && !locked} openGrid={() => setGrid(true)} home={home} />
      {!film && (!shrine || ending === 'ready') && <Music key={shrine ? 'shrine' : 'site'} />}
      <main key={revision} inert={grid || Boolean(film)} className={atEnd ? 'leaving' : ''}>
        {shrine ? null : intro ? (
          <Entrance showDock={showDock} openGrid={() => setGrid(true)} />
        ) : (
          <Cover theme={theme} />
        )}
        <Suspense fallback={<div className="loading">Opening {themes[theme]}…</div>}>
          <Content
            theme={theme}
            score={score.current}
            screening={Boolean(film)}
            ending={ending}
            setEnding={setEnding}
            blocked={grid || Boolean(film) || atEnd}
          />
        </Suspense>
      </main>
      {(!shrine || grid || ending === 'ash' || ending === 'reveal') && (
        <Gallery
          current={theme}
          direct={grid}
          close={() => setGrid(false)}
          select={select}
          revision={revision}
          atEnd={setAtEnd}
        />
      )}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
