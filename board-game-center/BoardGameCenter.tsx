import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import './board-game-center.css'
import { BackgammonGame } from './games/backgammon/BackgammonGame'
import { BattleshipGame } from './games/battleship/BattleshipGame'
import { CatanGame } from './games/catan/CatanGame'
import { CarcassonneGame } from './games/carcassonne/CarcassonneGame'
import { CheckersGame } from './games/checkers/CheckersGame'
import { ChessGame } from './games/chess/ChessGame'
import { ClueGame } from './games/clue/ClueGame'
import { Connect4Game } from './games/connect4/Connect4Game'
import { GuessWhoGame } from './games/guess-who/GuessWhoGame'
import { HangmanGame } from './games/hangman/HangmanGame'
import { LabyrinthGame } from './games/labyrinth/LabyrinthGame'
import { MinesweeperGame } from './games/minesweeper/MinesweeperGame'
import { Phase10Game } from './games/phase10/Phase10Game'
import { QwirkleGame } from './games/qwirkle/QwirkleGame'
import { RampartGame } from './games/rampart/RampartGame'
import { SevenWondersGame } from './games/seven-wonders/SevenWondersGame'
import { RiskGame } from './games/risk/RiskGame'
import { ScrabbleGame } from './games/scrabble/ScrabbleGame'
import { SuperTicTacToeGame } from './games/super-tic-tac-toe/SuperTicTacToeGame'
import { TankArtilleryGame } from './games/tank-artillery/TankArtilleryGame'
import { TicTacToeGame } from './games/tic-tac-toe/TicTacToeGame'
import { WordleGame } from './games/wordle/WordleGame'
import { GameNavProvider } from './navigation'
import { Lobby } from './pages/Lobby'

const VIEWS = {
  'tic-tac-toe': TicTacToeGame,
  'super-tic-tac-toe': SuperTicTacToeGame,
  'connect-4': Connect4Game,
  checkers: CheckersGame,
  chess: ChessGame,
  backgammon: BackgammonGame,
  'phase-10': Phase10Game,
  catan: CatanGame,
  clue: ClueGame,
  'guess-who': GuessWhoGame,
  labyrinth: LabyrinthGame,
  battleship: BattleshipGame,
  scrabble: ScrabbleGame,
  risk: RiskGame,
  qwirkle: QwirkleGame,
  'seven-wonders': SevenWondersGame,
  hangman: HangmanGame,
  wordle: WordleGame,
  rampart: RampartGame,
  minesweeper: MinesweeperGame,
  carcassonne: CarcassonneGame,
  'tank-artillery': TankArtilleryGame,
} as const

export type BoardGameCenterProps = {
  /** Reflect the open game in the URL under this prefix, for example "/games". Omit it to keep navigation inside the component. */
  basePath?: string
  className?: string
}

function normalizeBase(basePath: string): string {
  if (basePath === '/' || basePath === '') return ''
  const withSlash = basePath.startsWith('/') ? basePath : `/${basePath}`
  return withSlash.replace(/\/$/, '')
}

function readGameId(base: string): string | null {
  if (typeof window === 'undefined') return null
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const rest = base === '' ? path : path === base ? '/' : path.startsWith(`${base}/`) ? path.slice(base.length) : null
  if (!rest || rest === '/') return null
  const id = rest.replace(/^\//, '').split('/')[0] ?? ''
  return id in VIEWS ? id : null
}

function hrefFor(base: string, id: string | null): string {
  if (!id) return base === '' ? '/' : base
  return `${base}/${id}`
}

export function BoardGameCenter({ basePath, className }: BoardGameCenterProps) {
  const routed = basePath !== undefined
  const base = routed ? normalizeBase(basePath) : ''
  const [gameId, setGameId] = useState<string | null>(() => (routed ? readGameId(base) : null))
  const scopeRef = useRef<HTMLDivElement>(null)
  const [scope, setScope] = useState<HTMLElement | null>(null)

  useLayoutEffect(() => {
    setScope(scopeRef.current)
  }, [])

  useEffect(() => {
    if (!routed) return
    const onPop = () => setGameId(readGameId(base))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [routed, base])

  const openGame = useCallback(
    (id: string) => {
      if (!(id in VIEWS)) return
      setGameId(id)
      if (routed) window.history.pushState({ boardGameCenter: id }, '', hrefFor(base, id))
    },
    [routed, base],
  )

  const openLobby = useCallback(() => {
    setGameId(null)
    if (routed) window.history.pushState({ boardGameCenter: null }, '', hrefFor(base, null))
  }, [routed, base])

  const nav = useMemo(() => ({ openGame, openLobby }), [openGame, openLobby])
  const View = gameId && gameId in VIEWS ? VIEWS[gameId as keyof typeof VIEWS] : null

  return (
    <div ref={scopeRef} className={['bgc-root', className].filter(Boolean).join(' ')}>
      <GameNavProvider value={nav} scope={scope}>
        {View ? <View /> : <Lobby />}
      </GameNavProvider>
    </div>
  )
}
