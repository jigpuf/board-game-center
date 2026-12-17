import { connect4Manual } from './manual'
import { useEffect, useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import { bestMove } from './ai'
import { cellAt, COLS, createConnect4, dropDisc, ROWS, type Connect4State, type Disc } from './logic'

const info = gameById('connect-4')

function statusText(state: Connect4State, mode: 'hot' | 'cpu') {
  if (state.status === 'win') return `${state.winner === 'red' ? 'Red' : 'Yellow'} connects four.`
  if (state.status === 'draw') return 'Draw. The board is full.'
  if (mode === 'cpu' && state.turn === 'yellow') return 'Yellow is thinking.'
  return `${state.turn === 'red' ? 'Red' : 'Yellow'} to drop.`
}

export function Connect4Game() {
  const [mode, setMode] = useState<'hot' | 'cpu'>('hot')
  const [state, setState] = useState<Connect4State>(() => createConnect4())

  useEffect(() => {
    if (mode !== 'cpu' || state.status !== 'playing' || state.turn !== 'yellow') return
    const timer = window.setTimeout(() => {
      const column = bestMove(state)
      if (column !== null) setState((current) => dropDisc(current, column))
    }, 420)
    return () => window.clearTimeout(timer)
  }, [mode, state])

  function chooseMode(next: 'hot' | 'cpu') {
    if (next === mode) return
    setMode(next)
    setState(createConnect4())
  }

  const locked = state.status !== 'playing' || (mode === 'cpu' && state.turn === 'yellow')

  return (
    <GameShell
      title={info.title}
      kicker={info.players}
      status={statusText(state, mode)}
      manual={connect4Manual}
      onRestart={() => setState(createConnect4())}
    >
      <div className="bgc:mx-auto bgc:flex bgc:max-w-xl bgc:flex-col bgc:items-center bgc:gap-5">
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
        <div className="bgc-board bgc:w-full bgc:rounded-[2rem] bgc:bg-[#163e73] bgc:p-3 bgc:shadow-xl bgc:sm:p-4">
          <div className="bgc:grid bgc:grid-cols-7 bgc:gap-1.5 bgc:sm:gap-2">
            {Array.from({ length: COLS }, (_, column) => {
              const open = state.columns[column]!.length < ROWS && !locked
              return (
                <button
                  key={column}
                  type="button"
                  disabled={!open}
                  aria-label={`Drop in column ${column + 1}`}
                  onClick={() => setState((current) => dropDisc(current, column))}
                  className="bgc:group bgc:grid bgc:gap-1.5 bgc:sm:gap-2"
                >
                  {Array.from({ length: ROWS }, (_, index) => {
                    const row = ROWS - 1 - index
                    const disc = cellAt(state, column, row)
                    const winning = state.winning?.some((cell) => cell.c === column && cell.r === row)
                    return (
                      <span
                        key={row}
                        className={cn(
                          'bgc:flex bgc:aspect-square bgc:items-center bgc:justify-center bgc:rounded-full bgc:bg-[#0c2344]',
                          winning && 'bgc:ring-2 bgc:ring-white bgc:sm:ring-4',
                        )}
                      >
                        <DiscGlyph disc={disc} preview={open && !disc && row === state.columns[column]!.length} turn={state.turn} />
                      </span>
                    )
                  })}
                </button>
              )
            })}
          </div>
        </div>
        <div className="bgc:flex bgc:items-center bgc:gap-4 bgc:text-sm bgc:text-cream-dim">
          <span className="bgc:inline-flex bgc:items-center bgc:gap-2">
            <i className="bgc:h-4 bgc:w-4 bgc:rounded-full bgc:bg-[#e24b4b]" /> Red
          </span>
          <span className="bgc:inline-flex bgc:items-center bgc:gap-2">
            <i className="bgc:h-4 bgc:w-4 bgc:rounded-full bgc:bg-[#f0c14a]" /> Yellow
          </span>
        </div>
      </div>
    </GameShell>
  )
}

function DiscGlyph({ disc, preview, turn }: { disc: Disc | null; preview: boolean; turn: Disc }) {
  if (!disc && !preview) return null
  const color = (disc ?? turn) === 'red' ? 'bgc:bg-[#e24b4b]' : 'bgc:bg-[#f0c14a]'
  return <span className={cn('bgc:h-[78%] bgc:w-[78%] bgc:rounded-full bgc:shadow-inner', color, !disc && 'bgc:opacity-40 bgc:group-hover:opacity-80 bgc:group-active:opacity-80')} />
}
