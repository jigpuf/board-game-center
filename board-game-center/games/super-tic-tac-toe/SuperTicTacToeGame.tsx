import { superTicTacToeManual } from './manual'
import { useEffect, useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import { bestMove } from './ai'
import {
  applyMove,
  cellIndex,
  createSuperTicTacToe,
  isBoardOpen,
  legalMoves,
  sameMove,
  type Mark,
  type SuperMove,
  type SuperTicTacToeState,
} from './logic'

const info = gameById('super-tic-tac-toe')

function boardName(board: number) {
  return `board ${board + 1}`
}

function statusText(state: SuperTicTacToeState, mode: 'hot' | 'cpu') {
  if (state.status === 'win') return `${state.winner} wins the big grid.`
  if (state.status === 'draw') return 'Draw. No line of boards remains.'
  if (mode === 'cpu' && state.turn === 'O') return 'O is thinking.'
  if (state.activeBoard === null) return `${state.turn} has a free move.`
  return `${state.turn} to play in ${boardName(state.activeBoard)}.`
}

export function SuperTicTacToeGame() {
  const [mode, setMode] = useState<'hot' | 'cpu'>('hot')
  const [state, setState] = useState<SuperTicTacToeState>(() => createSuperTicTacToe())
  const [history, setHistory] = useState<SuperTicTacToeState[]>([])

  useEffect(() => {
    if (mode !== 'cpu' || state.status !== 'playing' || state.turn !== 'O') return
    const timer = window.setTimeout(() => {
      const move = bestMove(state)
      if (!move) return
      setHistory((current) => [...current, state])
      setState((current) => applyMove(current, move))
    }, 280)
    return () => window.clearTimeout(timer)
  }, [mode, state])

  function reset(nextMode = mode) {
    setMode(nextMode)
    setState(createSuperTicTacToe())
    setHistory([])
  }

  function chooseMode(next: 'hot' | 'cpu') {
    if (next === mode) return
    reset(next)
  }

  function play(move: SuperMove) {
    setHistory((current) => [...current, state])
    setState((current) => applyMove(current, move))
  }

  function undo() {
    if (history.length === 0) return
    if (mode === 'cpu') {
      let nextHistory = history
      let previous = nextHistory[nextHistory.length - 1]
      nextHistory = nextHistory.slice(0, -1)
      while (previous && previous.turn === 'O' && previous.status === 'playing' && nextHistory.length > 0) {
        previous = nextHistory[nextHistory.length - 1]
        nextHistory = nextHistory.slice(0, -1)
      }
      if (!previous) return
      setState(previous)
      setHistory(nextHistory)
      return
    }
    const previous = history[history.length - 1]
    if (!previous) return
    setState(previous)
    setHistory(history.slice(0, -1))
  }

  const locked = state.status !== 'playing' || (mode === 'cpu' && state.turn === 'O')
  const moves = legalMoves(state)
  const freeMove = state.status === 'playing' && state.activeBoard === null

  return (
    <GameShell
      title={info.title}
      kicker={info.players}
      status={statusText(state, mode)}
      manual={superTicTacToeManual}
      onRestart={() => reset()}
    >
      <div className="bgc:mx-auto bgc:flex bgc:w-full bgc:max-w-2xl bgc:flex-col bgc:items-center bgc:gap-3">
        <div className="bgc:flex bgc:flex-wrap bgc:items-center bgc:justify-center bgc:gap-2">
          <div className="bgc:inline-flex bgc:rounded-full bgc:bg-white/10 bgc:p-1">
            {(
              [
                ['hot', 'Two players'],
                ['cpu', 'Vs computer'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => chooseMode(value)}
                className={cn(
                  'bgc:rounded-full bgc:px-4 bgc:py-2 bgc:text-sm bgc:font-semibold',
                  mode === value ? 'bgc:bg-cream bgc:text-ink' : 'bgc:text-cream-dim',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <Button
            variant="secondary"
            disabled={history.length === 0 || (mode === 'cpu' && state.status === 'playing' && state.turn === 'O')}
            onClick={undo}
          >
            Undo
          </Button>
        </div>
        <p className="bgc:text-center bgc:text-sm bgc:text-cream-dim">
          {state.status !== 'playing'
            ? 'The brass line marks the winning boards.'
            : freeMove
              ? 'Free move. Play any open square in a glowing board.'
              : `Play in the glowing board. That square sends the next turn.`}
        </p>
        <div className="bgc-felt bgc:grid bgc:w-[min(100%,42rem,calc(100dvh-18.5rem))] bgc:grid-cols-3 bgc:gap-1.5 bgc:rounded-3xl bgc:p-1.5 bgc:shadow-xl bgc:sm:gap-2.5 bgc:sm:p-2.5">
          {Array.from({ length: 9 }, (_, board) => {
            const open = isBoardOpen(state, board)
            const active =
              state.status === 'playing' && open && (state.activeBoard === null || state.activeBoard === board)
            const claimed = state.mini[board]
            const winningBoard = state.macroLine?.includes(board)
            return (
              <div
                key={board}
                className={cn(
                  'bgc:relative bgc:rounded-2xl bgc:border-4 bgc:p-1 bgc:sm:p-1.5',
                  active ? 'bgc:border-brass bgc:bg-brass/30' : 'bgc:border-cream bgc:bg-ink/20',
                  winningBoard && 'bgc:ring-4 bgc:ring-brass',
                  claimed === 'draw' && 'bgc:opacity-60',
                )}
              >
                <div className="bgc:grid bgc:grid-cols-3 bgc:gap-0.5">
                  {Array.from({ length: 9 }, (_, cell) => {
                    const mark = state.cells[cellIndex(board, cell)]
                    const move = { board, cell }
                    const playable = !locked && moves.some((candidate) => sameMove(candidate, move))
                    const last = state.lastMove?.board === board && state.lastMove.cell === cell
                    return (
                      <button
                        key={cell}
                        type="button"
                        aria-label={
                          mark
                            ? `${mark} in ${boardName(board)}, square ${cell + 1}`
                            : `Empty square ${cell + 1} in ${boardName(board)}`
                        }
                        disabled={!playable}
                        onClick={() => play(move)}
                        className={cn(
                          'bgc:flex bgc:aspect-square bgc:min-h-8 bgc:items-center bgc:justify-center bgc:rounded-md bgc:border bgc:border-ink/15 bgc:text-lg bgc:font-bold bgc:text-ink bgc:shadow-inner bgc:transition bgc:enabled:hover:bg-white bgc:sm:text-2xl',
                          active || claimed || mark ? 'bgc:bg-cream' : 'bgc:bg-cream/75',
                          last && 'bgc:bg-cream bgc:ring-4 bgc:ring-brass',
                          !open && 'bgc:bg-cream/70',
                        )}
                      >
                        <MarkGlyph mark={mark} />
                      </button>
                    )
                  })}
                </div>
                {claimed === 'X' || claimed === 'O' ? (
                  <div className="bgc:pointer-events-none bgc:absolute bgc:inset-0 bgc:flex bgc:items-center bgc:justify-center bgc:rounded-2xl bgc:bg-ink/45">
                    <span className={cn('bgc:font-display bgc:text-5xl bgc:font-bold bgc:sm:text-6xl', claimed === 'X' ? 'bgc:text-blush' : 'bgc:text-tide')}>
                      {claimed}
                    </span>
                  </div>
                ) : null}
                {claimed === 'draw' ? (
                  <div className="bgc:pointer-events-none bgc:absolute bgc:inset-0 bgc:flex bgc:items-center bgc:justify-center bgc:rounded-2xl bgc:bg-ink/35">
                    <span className="bgc:font-display bgc:text-3xl bgc:font-bold bgc:text-cream-dim">Draw</span>
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
        <p className="bgc:text-center bgc:text-sm bgc:text-cream-dim">
          {mode === 'cpu' ? 'You are X. The computer answers as O.' : 'Pass the screen between X and O.'}
        </p>
      </div>
    </GameShell>
  )
}

function MarkGlyph({ mark }: { mark: Mark | null }) {
  if (mark === 'X') return <span className="bgc:text-blush">X</span>
  if (mark === 'O') return <span className="bgc:text-tide">O</span>
  return null
}
