import { BookOpen, Gamepad2, Code2, Crown, X, ArrowUpRight } from 'lucide-react'
import { useRef, useState } from 'react'
import { PROFILE } from './data/portfolioData'
const chess = import.meta.env.VITE_CHESS || 'RedHexon'
const invite = (topic, body) =>
  'mailto:' + PROFILE.email + '?subject=' + encodeURIComponent(topic) + '&body=' + encodeURIComponent(body)
const pursuits = [
  [
    Crown,
    'Chess',
    'Play on Chess.com',
    [
      [
        chess ? 'Challenge ' + chess : 'Email a challenge',
        chess
          ? 'https://www.chess.com/play/online/new?username=' + encodeURIComponent(chess)
          : invite('Chess.com challenge', 'Hi Arnav, let’s play! My Chess.com username is '),
      ],
    ],
  ],
  [
    BookOpen,
    'Books',
    'On my bookshelf',
    [
      ['Atomic Habits · James Clear', 'https://jamesclear.com/atomic-habits'],
      ['Mahabharata · Vyasa', 'https://en.wikipedia.org/wiki/Mahabharata'],
    ],
  ],
  [
    Gamepad2,
    'Gaming',
    'Queue up together',
    ['Valorant', 'Marvel Rivals']
      .map((game, i) => [
        game +
          ' · ' +
          ([import.meta.env.VITE_RIOT || 'REDHEXON#7551', import.meta.env.VITE_RIVALS][i] ||
            'Invite by email'),
        invite('Let’s play ' + game, 'Hi Arnav, my ' + game + ' ID is '),
      ])
      .concat([['Steam · REDHEXON', invite('Connect on Steam', 'Hi Arnav, my Steam friend code is ')]]),
  ],
  [
    Code2,
    'Web development',
    'Build together',
    [
      ['Visit my GitHub', PROFILE.github],
      ['Send a project idea', invite('Project idea', 'Hi Arnav, ')],
    ],
  ],
]
export default function Interests() {
  const ref = useRef()
  const [idx, set] = useState(0)
  const [Icon, , title, links] = pursuits[idx]
  return (
    <>
      <div className="pursuits">
        {pursuits.map(([Glyph, name], i) => (
          <button
            key={name}
            onClick={() => {
              set(i)
              ref.current.showModal()
            }}
          >
            <Glyph size={20} />
            {name}
          </button>
        ))}
      </div>
      <dialog
        ref={ref}
        className="pursuit-dialog"
        aria-label={title}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close()
        }}
      >
        <div>
          <button aria-label="Close" onClick={() => ref.current.close()}>
            <X />
          </button>
          <Icon size={34} />
          <h3>{title}</h3>
          {links.map(([label, href]) => (
            <a
              href={href}
              key={label}
              target={href.startsWith('https') ? '_blank' : undefined}
              rel="noreferrer"
            >
              {label}
              <ArrowUpRight size={18} />
            </a>
          ))}
        </div>
      </dialog>
    </>
  )
}
