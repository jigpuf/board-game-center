import { ticTacToeManual } from './manual'
import { useEffect, useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import { bestMove } from './ai'
import { applyMove, createTicTacToe, type Mark, type TicTacToeState } from './logic'

const info = gameById('tic-tac-toe')

function statusText(state: TicTacToeState, mode: 'hot' | 'cpu') {
  if (state.status === 'win') return `${state.winner} wins.`
  if (state.status === 'draw') return 'Draw. The grid is full.'
  if (mode === 'cpu' && state.turn === 'O') return 'O is thinking.'
  return `${state.turn} to play.`
}

export function TicTacToeGame() {
  const [mode, setMode] = useState<'hot' | 'cpu'>('hot')
  const [state, setState] = useState<TicTacToeState>(() => createTicTacToe())

  useEffect(() => {
    if (mode !== 'cpu' || state.status !== 'playing' || state.turn !== 'O') return
    const timer = window.setTimeout(() => {
      const index = bestMove(state)
      if (index !== null) setState((current) => applyMove(current, index))
    }, 420)
    return () => window.clearTimeout(timer)
  }, [mode, state])

  function chooseMode(next: 'hot' | 'cpu') {
    if (next === mode) return
    setMode(next)
    setState(createTicTacToe())
  }

  const locked = state.status !== 'playing' || (mode === 'cpu' && state.turn === 'O')

  return (
    <GameShell
      title={info.title}
      kicker={info.players}
      status={statusText(state, mode)}
      manual={ticTacToeManual}
      onRestart={() => setState(createTicTacToe())}
    >
      <div className="bgc:mx-auto bgc:flex bgc:max-w-md bgc:flex-col bgc:items-center bgc:gap-5">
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
        <div className="bgc-felt bgc:grid bgc:w-full bgc:grid-cols-3 bgc:gap-2 bgc:rounded-3xl bgc:p-3 bgc:shadow-xl bgc:sm:gap-3 bgc:sm:p-4">
          {state.board.map((cell, index) => {
            const winning = state.line?.includes(index)
            return (
              <button
                key={index}
                type="button"
                aria-label={cell ? `${cell} in square ${index + 1}` : `Empty square ${index + 1}`}
                disabled={locked || cell !== null}
                onClick={() => setState((current) => applyMove(current, index))}
                className={cn(
                  'bgc:flex bgc:aspect-square bgc:items-center bgc:justify-center bgc:rounded-2xl bgc:bg-cream bgc:text-5xl bgc:font-bold bgc:text-ink bgc:shadow-inner bgc:transition bgc:enabled:hover:bg-white bgc:sm:text-6xl',
                  winning && 'bgc:ring-4 bgc:ring-brass',
                )}
              >
                <MarkGlyph mark={cell} />
              </button>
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
