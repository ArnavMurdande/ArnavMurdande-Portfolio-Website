import { useState, useRef, lazy } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight, TrainFront, Ticket } from 'lucide-react'
import {
  PROFILE,
  SKILL_CATEGORIES,
  EXPERIENCES,
  PROJECTS,
  EDUCATION_CIRCUIT as degree,
  ACHIEVEMENTS,
  CERTIFICATIONS,
} from './data/portfolioData'
import Interests from './Interests'
import { CompassDial, CrewNote, RollingTitle, Swell } from './Voyage'
import { Painting, pigments } from './Impasto'

import Postman from './Postman'
import './worlds.css'

const seaWidget = (name) => lazy(() => import('./SeaGames').then((m) => ({ default: m[name] })))
const [SeaGame, Pearls, Captain, Ship] = ['SeaGame', 'Pearls', 'Captain', 'Ship'].map(seaWidget)
const chapters = [
  ['skills', 'Skills', SKILL_CATEGORIES],
  ['experience', 'Experience', [...EXPERIENCES].reverse()],
  ['projects', 'Projects', PROJECTS],
  ['education', 'Education', [degree]],
  ['awards', 'Hackathons', ACHIEVEMENTS],
  ['credentials', 'Certifications', CERTIFICATIONS],
  ['interests', 'Interests', [PROFILE]],
]
const titles = {
  comic: [
    'Power moves!',
    'Origin story',
    'The builds',
    'Graduation!',
    'Showdowns',
    'Unlocked!',
    'After hours',
  ],
  voyage: [
    'Ship’s compass',
    'Captain’s log',
    'Island atlas',
    'The academy',
    'Treasure haul',
    'Pearls of wisdom',
    'Shore leave',
  ],
  sorcery: ['Techniques', 'Initiation', 'Domains', 'The academy', 'Trials', 'Seals', 'Interlude'],
  impasto: [
    'Palette',
    'A working life',
    'Selected works',
    'Studies',
    'Exhibitions',
    'The gallery',
    'Still life',
  ],
  mumbai: [
    'Taxi stand',
    'Local line',
    'Now showing',
    'College days',
    'City lights',
    'Travel passes',
    'Sunday in town',
  ],
}
const two = (n) => String(n + 1).padStart(2, '0')
const label = (r) => r.shortTitle || r.name || r.role || r.shortCode || r.title
const slide = (theme, id, index) => '/worlds/' + theme + '-' + id + '-' + index + '.webp'
const islands = [
  [18, 18],
  [48, 15],
  [79, 21],
  [62, 41],
  [29, 46],
  [16, 72],
  [48, 81],
  [79, 71],
]

function External({ url, children }) {
  return (
    url && (
      <a href={url} target="_blank" rel="noreferrer">
        {children}
        <ArrowUpRight size={17} />
      </a>
    )
  )
}

// Every visual treatment reads from the same source, including project and credential links.
function Record({ id, item }) {
  if (id === 'interests') return <Interests />
  if (id === 'education')
    return (
      <>
        <div className="w-meta">
          {item.graduation} · {item.location}
        </div>
        <h3>{item.degree}</h3>
        <p>{item.institution}</p>
        <div className="w-grades">
          <span>
            <b>{item.cgpa}</b> CGPA
          </span>
          <span>
            <b>{item.sgpa}</b> Final SGPA
          </span>
        </div>
      </>
    )
  if (id === 'skills')
    return (
      <>
        <h3>{item.name}</h3>
        <ul className="w-skills">
          {item.skills.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </>
    )
  return (
    <>
      <div className="w-meta">
        {item.period || item.badge || item.issuer || [item.category, item.year].join(' · ')}
      </div>
      <h3>{item.shortTitle || item.title || item.role}</h3>
      {item.company && (
        <strong>
          {item.company} · {item.location}
        </strong>
      )}
      {item.subtitle && <strong>{item.subtitle}</strong>}
      {item.highlights?.map((h) => (
        <p key={h}>{h}</p>
      ))}
      {item.summary && <p>{item.summary}</p>}
      <p className="w-gear">{(item.tech || item.stack || item.skills)?.join('  /  ')}</p>
      {item.details && (
        <details>
          <summary>Project notes</summary>
          {item.details.map((d) => (
            <p key={d}>{d.replaceAll('`', '')}</p>
          ))}
          {item.privateNote && <p>{item.privateNote}</p>}
        </details>
      )}
      <External url={item.github}>GitHub</External>
      <External url={item.liveDemo}>Live demo</External>
      <External url={item.link}>View credential</External>
    </>
  )
}

function Art({ n }) {
  return (
    <div
      aria-hidden="true"
      className="w-art"
      style={{ '--wx': (n % 3) * 50 + '%', '--wy': n < 3 ? '0%' : '100%' }}
    />
  )
}

function Heading({ theme, n, name }) {
  const edition = { comic: 'Issue', voyage: 'Log', sorcery: 'Act', impasto: 'Room', mumbai: 'Platform' }[
    theme
  ]
  return (
    <header className="w-header">
      <div className="w-meta">
        {edition} {two(n)} &nbsp; / &nbsp; {name}
      </div>
      {theme === 'voyage' ? (
        <RollingTitle id={'world-' + n} title={titles[theme][n]} />
      ) : (
        <h2 id={'world-' + n}>{titles[theme][n]}</h2>
      )}
    </header>
  )
}

function Turn({ index, items, select, name }) {
  if (items.length < 2) return null
  return (
    <div className="w-turn">
      <button
        aria-label={'Previous · ' + name}
        onClick={() => select((index + items.length - 1) % items.length)}
      >
        <ArrowLeft size={20} />
      </button>
      <span>
        {two(index)} / {two(items.length - 1)}
      </span>
      <button aria-label={'Next · ' + name} onClick={() => select((index + 1) % items.length)}>
        <ArrowRight size={20} />
      </button>
    </div>
  )
}

function Selectors({ items, index, select, variant, children }) {
  if (items.length < 2) return null
  return (
    <div className={'w-choices w-' + variant}>
      {items.map((r, i) => (
        <button
          key={r.id}
          aria-label={label(r)}
          title={label(r)}
          style={{
            '--wi': i,
            '--pigment': pigments[i],
            '--x': islands[i][0] + '%',
            '--y': islands[i][1] + '%',
            '--angle': (i * 360) / items.length + 'deg',
          }}
          aria-pressed={index === i}
          onClick={() => select(i)}
        >
          {children(r, i)}
        </button>
      ))}
    </div>
  )
}

function Comic({ heading, artwork, copy, turn, nav }) {
  return (
    <div className="w-strip">
      <div className="w-cover">
        {artwork}
        {heading}
      </div>
      <div className="w-panels">
        <Selectors {...nav} variant="frames">
          {(r, i) => (
            <>
              <b>{two(i)}</b>
              {label(r)}
            </>
          )}
        </Selectors>
        <div className="w-bubble">
          {copy}
          {turn}
        </div>
      </div>
    </div>
  )
}

function Voyage({ n, heading, artwork, copy, turn, nav, name }) {
  const compass = useRef(null)
  const map = n === 2
  return (
    <>
      {heading}
      <div className="w-sail">
        {n === 0 ? (
          <CompassDial {...nav} ref={compass}>
            {(bearings) => (
              <Selectors {...bearings} variant="bearings">
                {(_, i) => two(i)}
              </Selectors>
            )}
          </CompassDial>
        ) : n === 3 || n === 4 ? (
          <SeaGame siege={n === 4} />
        ) : n === 5 ? (
          <Pearls {...nav} />
        ) : (
          <div className={'w-chart' + (map ? ' w-map' : '')}>
            {artwork}
            {map && (
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <polyline
                  fill="none"
                  stroke="#421e12"
                  strokeWidth="0.8"
                  strokeDasharray="1.5 1.2"
                  points={islands.map((pt) => pt.join(',')).join(' ')}
                />
              </svg>
            )}
            {map && (
              <Selectors {...nav} variant="isles">
                {(_, i) => (i === nav.index ? <Ship /> : two(i))}
              </Selectors>
            )}
          </div>
        )}
        <div className="w-log">
          {n === 1 && <Captain />}
          {n === 2 && <span aria-label="Franky" role="img" className="crew-sticker engineer" />}
          {n === 6 && <span aria-label="Sanji" role="img" className="crew-sticker cook" />}
          {(n === 3 || n === 4) && (
            <span
              role="img"
              aria-label={n === 3 ? 'Zoro' : 'Usopp'}
              className={'crew-sticker profiles ' + (n === 4 ? 'lookout' : 'swordsman')}
            />
          )}
          <CrewNote n={n} />
          {n !== 0 && !map && (
            <Selectors {...nav} variant="coins">
              {(r, i) => r.shortCode || two(i)}
            </Selectors>
          )}
          {copy}
          {n === 0 ? <Turn {...nav} name={name} select={(i) => compass.current.settle(i)} /> : turn}
        </div>
      </div>
    </>
  )
}

function Sorcery({ n, heading, artwork, copy, turn, nav }) {
  const ring = n === 0 || n === 2
  return (
    <div className="w-temple">
      <div className={'w-ritual' + (ring ? ' w-ring' : '')}>
        {artwork}
        <i
          style={{ transform: 'rotate(' + (360 * nav.index) / nav.items.length + 'deg)' }}
          aria-hidden="true"
        />
        {ring && (
          <Selectors {...nav} variant="sigils">
            {(_, i) => two(i)}
          </Selectors>
        )}
      </div>
      <div className="w-scroll">
        {heading}
        {!ring && (
          <Selectors {...nav} variant="runes">
            {(r, i) => r.shortCode || two(i)}
          </Selectors>
        )}
        {copy}
        {turn}
      </div>
    </div>
  )
}

function Impasto({ n, heading, copy, turn, nav }) {
  const id = chapters[n][0]
  const selected = nav.items[nav.index]
  const title =
    selected.subtitle && selected.shortCode
      ? selected.title + ' · ' + selected.subtitle
      : label(selected) || selected.degree || titles.impasto[n]
  const palette = n === 0,
    gallery = n === 5 || n === 2
  return (
    <div className="w-room">
      <div className="w-easel">
        <Painting src={slide('impasto', id, nav.index)} index={nav.index} title={title} turn={turn} />
        {gallery && (
          <Selectors {...nav} variant="gallery">
            {(item, i) => <img alt="" loading="lazy" src={slide('impasto', id, i)} />}
          </Selectors>
        )}
      </div>
      <div className="w-plaque">
        {heading}
        {palette ? (
          <Selectors {...nav} variant="paint">
            {() => null}
          </Selectors>
        ) : (
          !gallery && (
            <Selectors {...nav} variant="catalogue">
              {(r, i) => (
                <>
                  {two(i)} · {label(r)}
                </>
              )}
            </Selectors>
          )
        )}
        {copy}
        {turn}
      </div>
    </div>
  )
}

const views = [
  [
    'Kaali Peeli',
    'BEST single-decker',
    'BEST double-decker',
    'Hatchback taxi',
    'Electric BEST bus',
    'Electric double-decker',
  ],
  ['Mumbai local', 'New local', 'Mumbai Metro'],
  [
    'Gateway of India',
    'Taj Mahal Palace',
    'Chhatrapati Shivaji Maharaj Terminus',
    'Bandra–Worli Sea Link',
    'Mannat',
    'Prateeksha',
    'Antilia',
    'Mount Mary Basilica',
  ],
  ['Rajabai Clock Tower'],
  ['Marine Drive', 'Atal Setu'],
  [
    'Taj Mahal, Agra',
    'Hawa Mahal, Jaipur',
    'Kerala backwaters',
    'Golden Temple, Amritsar',
    'Ladakh',
    'Hampi',
  ],
  ['Sassoon Dock'],
]
function Mumbai({ n, heading, copy, turn, nav }) {
  const station = n === 1
  const board = n === 2
  return (
    <>
      <div className="w-post">
        {heading}
        <span lang="mr">मुंबई</span>
      </div>
      <div className="w-transit">
        <div className="w-illustration">
          <img
            className="w-art"
            key={nav.index}
            src={slide('mumbai', chapters[n][0], nav.index)}
            alt=""
            loading="lazy"
          />
          <span className="w-caption">{views[n][nav.index]}</span>
        </div>
        <div className="w-ticket">
          <div className="w-stub">
            <Ticket size={22} /> MUM &nbsp; / &nbsp; AM–{two(n)}
            {two(nav.index)} <i />
          </div>
          {board && (
            <Selectors {...nav} variant="billboard">
              {(r, i) => (
                <>
                  {two(i)} <span>{label(r)}</span>
                  <ChevronRight size={18} />
                </>
              )}
            </Selectors>
          )}
          {station && (
            <div className="w-line">
              <TrainFront size={30} style={{ left: 16.6667 + nav.index * 33.3333 + '%' }} />
              <Selectors {...nav} variant="stops">
                {(r) => r.tag}
              </Selectors>
            </div>
          )}
          {!board && !station && (
            <Selectors {...nav} variant="fares">
              {(r, i) => r.shortCode || two(i)}
            </Selectors>
          )}
          {copy}
          {turn}
        </div>
      </div>
    </>
  )
}

const layouts = { comic: Comic, voyage: Voyage, sorcery: Sorcery, impasto: Impasto, mumbai: Mumbai }

function Chapter({ n, chapter, theme }) {
  const [id, name, items] = chapter
  const [index, select] = useState(0)
  const nav = { items, index, select }
  const Layout = layouts[theme]
  return (
    <section className={'w-section w-' + id + '-section'} id={id} aria-labelledby={'world-' + n}>
      <div className="w-inner">
        <Layout
          n={n}
          nav={nav}
          name={name}
          turn={<Turn {...nav} name={name} />}
          heading={<Heading theme={theme} n={n} name={name} />}
          artwork={n < 6 ? <Art n={n} /> : <div className="w-art w-finale" aria-hidden="true" />}
          copy={
            <div aria-live="polite">
              <article key={index} className="w-copy">
                <Record id={id} item={items[index]} />
              </article>
            </div>
          }
        />
      </div>
      {theme === 'voyage' && <Swell />}
    </section>
  )
}

export default function Worlds({ theme }) {
  return (
    <div
      className={'worlds w-' + theme}
      style={{ '--sheet': 'url(/worlds/' + theme + '.webp)', '--poster': 'url(/art/' + theme + '.webp)' }}
    >
      {theme === 'mumbai' && <Postman />}
      {chapters.map((chapter, n) => (
        <Chapter key={theme + chapter[0]} n={n} chapter={chapter} theme={theme} />
      ))}
    </div>
  )
}
