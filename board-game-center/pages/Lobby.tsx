import { ManualDialog } from '../components/RulesDialog'
import { battleshipManual } from '../games/battleship/manual'
import { backgammonManual } from '../games/backgammon/manual'
import { catanManual } from '../games/catan/manual'
import { carcassonneManual } from '../games/carcassonne/manual'
import { checkersManual } from '../games/checkers/manual'
import { chessManual } from '../games/chess/manual'
import { clueManual } from '../games/clue/manual'
import { connect4Manual } from '../games/connect4/manual'
import { guessWhoManual } from '../games/guess-who/manual'
import { hangmanManual } from '../games/hangman/manual'
import { labyrinthManual } from '../games/labyrinth/manual'
import { minesweeperManual } from '../games/minesweeper/manual'
import { phase10Manual } from '../games/phase10/manual'
import { qwirkleManual } from '../games/qwirkle/manual'
import { rampartManual } from '../games/rampart/manual'
import { TILE_INK } from '../games/qwirkle/logic'
import { riskManual } from '../games/risk/manual'
import { scrabbleManual } from '../games/scrabble/manual'
import { sevenWondersManual } from '../games/seven-wonders/manual'
import { superTicTacToeManual } from '../games/super-tic-tac-toe/manual'
import { tankArtilleryManual } from '../games/tank-artillery/manual'
import { ticTacToeManual } from '../games/tic-tac-toe/manual'
import { wordleManual } from '../games/wordle/manual'
import { APP_VERSION } from '../version'
import { GAMES, type GameInfo } from '../games/registry'
import type { Manual } from '../manual'
import { useGameNav } from '../navigation'

const MANUALS: Record<string, Manual> = {
  'tic-tac-toe': ticTacToeManual,
  'super-tic-tac-toe': superTicTacToeManual,
  'connect-4': connect4Manual,
  checkers: checkersManual,
  chess: chessManual,
  backgammon: backgammonManual,
  'phase-10': phase10Manual,
  catan: catanManual,
  clue: clueManual,
  'guess-who': guessWhoManual,
  labyrinth: labyrinthManual,
  battleship: battleshipManual,
  scrabble: scrabbleManual,
  risk: riskManual,
  qwirkle: qwirkleManual,
  'seven-wonders': sevenWondersManual,
  hangman: hangmanManual,
  wordle: wordleManual,
  rampart: rampartManual,
  minesweeper: minesweeperManual,
  carcassonne: carcassonneManual,
  'tank-artillery': tankArtilleryManual,
}

function GameMark({ id, accent }: { id: string; accent: string }) {
  if (id === 'tic-tac-toe') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="8" y="8" width="64" height="64" rx="8" fill="#f6f0e6" />
        <path d="M32 8v64M48 8v64M8 32h64M8 48h64" stroke="#10211a" strokeWidth="2" />
        <path d="M16 18l10 10M26 18l-10 10M54 18l10 10M64 18l-10 10" stroke={accent} strokeWidth="3" />
        <circle cx="40" cy="56" r="7" fill="none" stroke="#8fd0cb" strokeWidth="3" />
      </svg>
    )
  }
  if (id === 'super-tic-tac-toe') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="6" y="6" width="68" height="68" rx="8" fill="#f6f0e6" />
        <path d="M28 6v68M52 6v68M6 28h68M6 52h68" stroke="#10211a" strokeWidth="3" />
        <path d="M12 12h12M12 18h12M12 12v12M18 12v12" stroke={accent} strokeWidth="1.4" />
        <path d="M56 56h12M56 62h12M56 56v12M62 56v12" stroke="#8fd0cb" strokeWidth="1.4" />
        <path d="M34 34l12 12M46 34L34 46" stroke={accent} strokeWidth="2.4" />
      </svg>
    )
  }
  if (id === 'connect-4') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="6" y="10" width="68" height="58" rx="8" fill="#1d4e89" />
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3, 4].map((col) => (
            <circle key={`${row}-${col}`} cx={16 + col * 12} cy={22 + row * 12} r="4" fill="#10211a" />
          )),
        )}
        <circle cx="28" cy="58" r="4" fill={accent} />
        <circle cx="40" cy="58" r="4" fill="#e37b67" />
      </svg>
    )
  }
  if (id === 'checkers') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="8" y="8" width="64" height="64" rx="6" fill="#e7d3b0" />
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect
              key={`${row}-${col}`}
              x={8 + (col * 2 + (row % 2)) * 8}
              y={8 + row * 16}
              width="8"
              height="16"
              fill="#6b3a28"
            />
          )),
        )}
        <circle cx="28" cy="28" r="7" fill="#1a1412" />
        <circle cx="52" cy="52" r="7" fill={accent} />
      </svg>
    )
  }
  if (id === 'chess') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="10" y="10" width="60" height="60" fill="#efe6d4" />
        <path d="M10 25h60M10 40h60M10 55h60M25 10v60M40 10v60M55 10v60" stroke="#3e7a57" strokeWidth="15" />
        <rect x="10" y="10" width="60" height="60" fill="none" stroke="#5c3a21" strokeWidth="4" />
        <circle cx="32" cy="48" r="6" fill="#f6f0e6" />
        <circle cx="48" cy="32" r="6" fill="#17241c" />
      </svg>
    )
  }
  if (id === 'backgammon') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="6" y="14" width="68" height="52" rx="6" fill="#6b4124" />
        <rect x="10" y="18" width="60" height="44" rx="3" fill="#1b6b43" />
        {[0, 1, 2, 3, 4].map((index) => (
          <path key={index} d={`M${14 + index * 8} 18l4 16l4-16`} fill={index % 2 ? '#f3e6cf' : '#c4563a'} />
        ))}
        <circle cx="22" cy="48" r="4" fill="#f7f1e4" />
        <circle cx="30" cy="48" r="4" fill="#241c16" />
      </svg>
    )
  }
  if (id === 'catan') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <circle cx="40" cy="42" r="28" fill="#1a4f73" />
        <polygon points="40,18 54,26 54,42 40,50 26,42 26,26" fill="#8fbf63" />
        <polygon points="54,42 62,50 54,66 40,66 40,50" fill="#e4b15a" />
        <polygon points="26,42 40,50 40,66 26,66 18,50" fill="#c45a3c" />
        <circle cx="40" cy="34" r="6" fill="#f6f0e6" />
        <text x="40" y="37" textAnchor="middle" fontSize="8" fontWeight="700" fill="#a32020">8</text>
      </svg>
    )
  }
  if (id === 'clue') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="10" y="12" width="60" height="56" rx="4" fill="#efe6d4" />
        <rect x="14" y="16" width="22" height="18" fill="#5c4a78" />
        <rect x="44" y="16" width="22" height="18" fill="#8d4548" />
        <rect x="14" y="42" width="22" height="18" fill="#3d684c" />
        <rect x="44" y="42" width="22" height="18" fill="#9a6840" />
        <circle cx="28" cy="52" r="4" fill={accent} />
        <circle cx="52" cy="28" r="4" fill="#e4b15a" />
      </svg>
    )
  }
  if (id === 'guess-who') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="8" y="14" width="28" height="36" rx="6" fill="#f6f0e6" />
        <rect x="44" y="14" width="28" height="36" rx="6" fill="#f6f0e6" />
        <circle cx="22" cy="30" r="8" fill="#f0c7a0" />
        <circle cx="58" cy="30" r="8" fill="#c68642" />
        <path d="M14 24c2-8 6-10 8-10s6 2 8 10" fill="#5a3820" />
        <path d="M50 22h16v4H50z" fill="#243044" />
        <circle cx="19" cy="30" r="1.4" fill="#241c16" />
        <circle cx="25" cy="30" r="1.4" fill="#241c16" />
        <circle cx="55" cy="30" r="4" fill="none" stroke="#241c16" strokeWidth="1.2" />
        <rect x="16" y="56" width="12" height="8" rx="2" fill={accent} />
      </svg>
    )
  }
  if (id === 'labyrinth') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="12" y="12" width="56" height="56" rx="4" fill="#d7b98a" />
        <path d="M20 20h24v12H32v12h24v16H28V44H20z" fill="#2f6a45" />
        <circle cx="52" cy="52" r="5" fill={accent} />
      </svg>
    )
  }
  if (id === 'scrabble') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="8" y="10" width="64" height="60" rx="6" fill="#1f6b45" />
        <rect x="18" y="20" width="14" height="16" rx="2" fill="#e37b67" />
        <rect x="34" y="20" width="14" height="16" rx="2" fill="#e4b15a" />
        <rect x="50" y="20" width="14" height="16" rx="2" fill="#9db0ff" />
        <rect x="26" y="40" width="16" height="18" rx="3" fill="#f6f0e6" />
        <text x="34" y="53" textAnchor="middle" fontSize="12" fontWeight="700" fill="#10211a">A</text>
        <rect x="44" y="40" width="16" height="18" rx="3" fill="#f6f0e6" />
        <text x="52" y="53" textAnchor="middle" fontSize="12" fontWeight="700" fill="#10211a">B</text>
      </svg>
    )
  }
  if (id === 'qwirkle') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="8" y="14" width="64" height="52" rx="8" fill="#241c16" />
        <circle cx="22" cy="30" r="7" fill={TILE_INK.red} />
        <rect x="36" y="23" width="14" height="14" fill={TILE_INK.orange} />
        <path d="M62 22 L68 30 L62 38 L56 30 Z" fill={TILE_INK.yellow} />
        <path d="M22 56 L30 46 L38 56 L30 66 Z" fill={TILE_INK.green} />
        <path d="M48 48 L54 54 L48 60 L42 54 Z" fill={TILE_INK.blue} />
        <circle cx="64" cy="56" r="6" fill={TILE_INK.purple} />
      </svg>
    )
  }
  if (id === 'risk') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="6" y="14" width="68" height="52" rx="8" fill="#14324a" />
        <path d="M16 36c6-10 16-14 24-8 6 4 8 2 14-4 8 6 16 8 18 16-6 8-14 6-22 10-8 2-16 8-24 4-8-4-14-8-10-18z" fill={accent} />
        <path d="M48 28c8 2 14 8 12 14" fill="none" stroke="#8fd0cb" strokeWidth="2" strokeDasharray="3 2" />
        <circle cx="28" cy="40" r="3" fill="#f6f0e6" />
        <circle cx="46" cy="36" r="3" fill="#e4b15a" />
      </svg>
    )
  }
  if (id === 'seven-wonders') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <path d="M10 62 L40 14 L70 62 Z" fill={accent} />
        <path d="M24 62 L40 32 L56 62 Z" fill="#10211a" />
      </svg>
    )
  }
  if (id === 'hangman') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <path d="M18 64 H62 M26 64 V22 H52 M52 22 V30" stroke={accent} strokeWidth="4" fill="none" />
        <circle cx="52" cy="38" r="6" fill="none" stroke="#f6f0e6" strokeWidth="3" />
        <path d="M52 44 V56 M52 48 L42 54 M52 48 L62 54" stroke="#f6f0e6" strokeWidth="3" fill="none" />
      </svg>
    )
  }
  if (id === 'wordle') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="14" y="16" width="16" height="16" rx="3" fill="#3d8a4a" />
        <rect x="32" y="16" width="16" height="16" rx="3" fill={accent} />
        <rect x="50" y="16" width="16" height="16" rx="3" fill="#f6f0e6" />
        <rect x="14" y="36" width="16" height="16" rx="3" fill="#243028" />
        <rect x="32" y="36" width="16" height="16" rx="3" fill="#3d8a4a" />
        <rect x="50" y="36" width="16" height="16" rx="3" fill={accent} />
      </svg>
    )
  }
  if (id === 'rampart') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="8" y="18" width="28" height="48" fill="#1a4d73" />
        <rect x="36" y="18" width="36" height="48" fill="#6f8f4e" />
        <path d="M40 28 H68 V60 H40 V52 H60 V36 H40 Z" fill="#c4a265" />
        <rect x="50" y="40" width="8" height="8" fill="#f6f0e6" />
        <path d="M14 40 L26 36 L14 32 Z" fill="#d64545" />
      </svg>
    )
  }
  if (id === 'minesweeper') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="12" y="14" width="56" height="52" rx="6" fill="#6f8f4e" />
        <rect x="18" y="20" width="14" height="14" rx="2" fill="#e7d7b8" />
        <text x="25" y="31" textAnchor="middle" fontSize="10" fontWeight="700" fill="#3d6fbf">1</text>
        <rect x="34" y="20" width="14" height="14" rx="2" fill="#e4b15a" />
        <rect x="50" y="20" width="14" height="14" rx="2" fill="#6f8f4e" />
        <circle cx="40" cy="50" r="6" fill="#10211a" />
      </svg>
    )
  }
  if (id === 'carcassonne') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="14" y="16" width="52" height="52" rx="6" fill="#d7c49a" />
        <path d="M14 16 H66 V32 H14 Z" fill="#6b5344" />
        <path d="M40 32 V68" stroke="#f6f0e6" strokeWidth="6" />
        <circle cx="40" cy="46" r="5" fill={accent} />
      </svg>
    )
  }
  if (id === 'tank-artillery') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="8" y="18" width="64" height="46" rx="6" fill="#1d4e73" />
        <path d="M8 50 Q24 36 40 48 T72 40 V64 H8 Z" fill="#6f8f4e" />
        <rect x="16" y="42" width="14" height="6" rx="1" fill="#e4b15a" />
        <rect x="52" y="36" width="14" height="6" rx="1" fill="#d64545" />
        <path d="M28 44 L40 30" stroke="#f6f0e6" strokeWidth="2" />
      </svg>
    )
  }
  if (id === 'battleship') {
    return (
      <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
        <rect x="10" y="14" width="60" height="52" rx="4" fill="#1a4d73" />
        {[0, 1, 2, 3].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect key={`${row}-${col}`} x={16 + col * 13} y={20 + row * 11} width="9" height="7" rx="1" fill="#143e5c" />
          )),
        )}
        <rect x="16" y="31" width="35" height="7" rx="2" fill={accent} />
        <circle cx="55" cy="53" r="4" fill="#e37b67" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 80 80" className="bgc:h-14 bgc:w-14 bgc:sm:h-16 bgc:sm:w-16" aria-hidden>
      <rect x="14" y="18" width="28" height="40" rx="4" fill="#f6f0e6" />
      <rect x="30" y="12" width="28" height="40" rx="4" fill={accent} />
      <text x="44" y="38" textAnchor="middle" fontSize="16" fontWeight="700" fill="#10211a">
        10
      </text>
    </svg>
  )
}

function GameCard({ game }: { game: GameInfo }) {
  const { openGame } = useGameNav()
  const manual = MANUALS[game.id]
  return (
    <div className="bgc:group bgc:flex bgc:w-full bgc:flex-col bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-4 bgc:text-left bgc:shadow-lg bgc:transition bgc:hover:-translate-y-0.5 bgc:hover:border-white/25 bgc:sm:p-5">
      <div className="bgc:flex bgc:items-start bgc:justify-between bgc:gap-3">
        <GameMark id={game.id} accent={game.accent} />
        <span
          className="bgc:max-w-[9rem] bgc:truncate bgc:rounded-full bgc:px-2.5 bgc:py-1 bgc:text-[11px] bgc:font-semibold bgc:uppercase bgc:tracking-wide bgc:text-ink"
          style={{ background: game.accent }}
        >
          {game.players}
        </span>
      </div>
      <h2 className="bgc:mt-3 bgc:font-display bgc:text-2xl bgc:leading-tight bgc:text-cream bgc:sm:mt-4 bgc:sm:text-3xl bgc:sm:leading-none">{game.title}</h2>
      <p className="bgc:mt-2 bgc:flex-1 bgc:text-sm bgc:leading-relaxed bgc:text-cream-dim">{game.blurb}</p>
      <div className="bgc:mt-4 bgc:flex bgc:items-center bgc:gap-2">
        <button type="button" onClick={() => openGame(game.id)} className="bgc:inline-flex bgc:min-h-11 bgc:flex-1 bgc:items-center bgc:justify-center bgc:rounded-full bgc:bg-brass bgc:px-3 bgc:text-sm bgc:font-semibold bgc:text-ink">
          Play this table
        </button>
        {manual ? (
          <ManualDialog
            manual={manual}
            trigger={
              <button type="button" className="bgc:inline-flex bgc:min-h-11 bgc:items-center bgc:rounded-full bgc:bg-white/10 bgc:px-3 bgc:text-sm bgc:font-semibold bgc:text-cream">
                How to play
              </button>
            }
          />
        ) : null}
      </div>
    </div>
  )
}

export function Lobby() {
  return (
    <div className="bgc:min-h-full">
      <header className="bgc:mx-auto bgc:flex bgc:max-w-6xl bgc:items-center bgc:justify-between bgc:gap-3 bgc:px-4 bgc:py-4 bgc:sm:px-5 bgc:sm:py-5">
        <p className="bgc:flex bgc:gap-2 bgc:font-display bgc:text-xl bgc:text-cream">
          <span>The</span>
          <span>Parlor</span>
        </p>
        <div className="bgc:flex bgc:items-center bgc:gap-2">
          <p className="bgc:rounded-full bgc:bg-brass bgc:px-3 bgc:py-1 bgc:text-sm bgc:font-bold bgc:tracking-wide bgc:text-ink">{APP_VERSION}</p>
          <p className="bgc:hidden bgc:text-xs bgc:font-semibold bgc:uppercase bgc:tracking-[0.18em] bgc:text-cream-dim bgc:sm:block">Pass and play</p>
        </div>
      </header>
      <section className="bgc:mx-auto bgc:max-w-6xl bgc:px-4 bgc:pb-16 bgc:sm:px-5">
        <p className="bgc:text-sm bgc:font-semibold bgc:uppercase bgc:tracking-[0.22em] bgc:text-brass">Board Game Center</p>
        <h1 className="bgc:mt-3 bgc:max-w-xl bgc:font-display bgc:text-4xl bgc:leading-[0.95] bgc:text-cream bgc:sm:text-6xl">
          Pull up a chair.
        </h1>
        <p className="bgc:mt-4 bgc:max-w-xl bgc:text-base bgc:leading-relaxed bgc:text-cream-dim">
          Twenty-two table games with the real rules, played by passing one screen. Tic Tac Toe through Tank Artillery —
          nothing to sign in for, and nothing kept after you leave.
        </p>
        <div className="bgc:mt-8 bgc:grid bgc:gap-3 bgc:sm:grid-cols-2 bgc:lg:grid-cols-3">
          {GAMES.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>
    </div>
  )
}
