import { checkersManual } from './manual'
import { useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { draggedThisGesture, startPieceDrag } from '../../lib/drag'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import {
  applyMove,
  colorName,
  createCheckers,
  endContinuation,
  legalMoves,
  pieceCounts,
  type CheckersState,
  type Coord,
} from './logic'

const info = gameById('checkers')

function same(a: Coord | null, b: Coord | null) {
  return !!a && !!b && a.r === b.r && a.c === b.c
}

export function CheckersGame() {
  const [state, setState] = useState<CheckersState>(() => createCheckers())
  const [picked, setPicked] = useState<Coord | null>(null)
  const selected = state.continuation ?? picked
  const moves = legalMoves(state)
  const selectedMoves = selected ? moves.filter((move) => same(move.from, selected)) : []

  function dragTo(from: Coord, to: Coord) {
    const move = moves.find((item) => same(item.from, from) && same(item.to, to))
    if (!move) return
    setState(applyMove(state, move))
    setPicked(null)
  }

  function onSquare(r: number, c: number) {
    if (draggedThisGesture() || state.status !== 'playing') return
    const destination = selectedMoves.find((move) => move.to.r === r && move.to.c === c)
    if (destination) {
      setState(applyMove(state, destination))
      setPicked(null)
      return
    }
    if (state.continuation) return
    const owned = moves.some((move) => move.from.r === r && move.from.c === c)
    setPicked(owned ? { r, c } : null)
  }

  const counts = pieceCounts(state)
  const jumpReady = moves.some((move) => move.captured)
  const status =
    state.status === 'win'
      ? `${colorName(state.winner ?? 'black')} wins.`
      : state.continuation
        ? 'Double jump! Tap a highlighted square to keep jumping.'
        : state.forcedJumps && jumpReady
          ? 'Jump required'
          : `${colorName(state.turn)} to move.`

  return (
    <GameShell
      title={info.title}
      kicker="American checkers"
      status={status}
      manual={checkersManual}
      onRestart={() => {
        setState(createCheckers())
        setPicked(null)
      }}
    >
      <div className="bgc:mx-auto bgc:flex bgc:w-full bgc:max-w-3xl bgc:flex-col bgc:items-center bgc:gap-4 bgc:lg:flex-row bgc:lg:items-start">
        <div className="bgc-board bgc-wood bgc:w-full bgc:max-w-[36rem] bgc:rounded-2xl bgc:p-2 bgc:shadow-xl bgc:sm:p-3">
          {state.continuation ? (
            <p className="bgc:mb-2 bgc:rounded-xl bgc:bg-brass bgc:px-3 bgc:py-2 bgc:text-center bgc:text-sm bgc:font-semibold bgc:text-ink">
              Double jump! Tap a highlighted square to keep jumping.
            </p>
          ) : null}
          <div className="bgc:grid bgc:aspect-square bgc:w-full bgc:grid-cols-8 bgc:grid-rows-8 bgc:overflow-hidden bgc:rounded-lg">
            {state.board.map((row, r) =>
              row.map((piece, c) => {
                const dark = (r + c) % 2 === 1
                const target = selectedMoves.some((move) => move.to.r === r && move.to.c === c)
                const active = same(selected, { r, c })
                const mustJump = state.forcedJumps && !state.continuation && moves.some((move) => move.captured && move.from.r === r && move.from.c === c)
                const chaining = same(state.continuation, { r, c })
                const movable = moves.some((move) => move.from.r === r && move.from.c === c)
                if (!dark) return <div key={`${r}-${c}`} className="bgc:bg-[#e7d3b0]" />
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    aria-label={`Square ${r + 1}, ${c + 1}`}
                    data-square={`${r},${c}`}
                    onPointerDown={(event) => {
                      if (!movable) return
                      const from = { r, c }
                      startPieceDrag(event, (dropped) => {
                        const cell = dropped?.closest('[data-square]')
                        if (!cell) return
                        const [tr, tc] = (cell.getAttribute('data-square') ?? '').split(',').map(Number)
                        dragTo(from, { r: tr, c: tc })
                      })
                    }}
                    onClick={() => onSquare(r, c)}
                    className={cn(
                      'bgc:relative bgc:touch-none bgc:bg-[#6b3a28]',
                      (active || mustJump || chaining) && 'bgc:ring-4 bgc:ring-inset bgc:ring-brass',
                      target && (state.continuation ? 'bgc:bg-[#c4923a]' : 'bgc:bg-[#8a4a30]'),
                    )}
                  >
                    {target ? (
                      <span className={cn('bgc:pointer-events-none bgc:absolute bgc:rounded-full bgc:border-brass', state.continuation ? 'bgc:inset-[12%] bgc:border-4 bgc:bg-brass/50' : 'bgc:inset-[18%] bgc:border-2')} />
                    ) : null}
                    {piece ? (
                      <span
                        className={cn(
                          'bgc:pointer-events-none bgc:absolute bgc:inset-[12%] bgc:rounded-full bgc:border-2 bgc:shadow',
                          piece.color === 'black' ? 'bgc:border-[#e4b15a] bgc:bg-[#1a1412]' : 'bgc:border-[#7a1d24] bgc:bg-[#d64545]',
                          piece.king && 'bgc:ring-2 bgc:ring-brass bgc:ring-offset-2 bgc:ring-offset-transparent',
                        )}
                      >
                        {piece.king ? (
                          <span className="bgc:flex bgc:h-full bgc:items-center bgc:justify-center bgc:text-[10px] bgc:font-bold bgc:text-brass bgc:sm:text-xs">
                            K
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                  </button>
                )
              }),
            )}
          </div>
        </div>
        <div className="bgc:flex bgc:w-full bgc:max-w-[36rem] bgc:flex-col bgc:gap-3">
          <div className="bgc:flex bgc:gap-6 bgc:text-sm bgc:text-cream-dim">
            <span>Black {counts.black}</span>
            <span>Red {counts.red}</span>
          </div>
          <div className="bgc:rounded-2xl bgc:border bgc:border-white/10 bgc:bg-white/5 bgc:p-3">
            <p className="bgc:text-sm bgc:font-semibold">Forced jumps</p>
            <div className="bgc:mt-2 bgc:grid bgc:grid-cols-2 bgc:gap-2">
              <Button variant={state.forcedJumps ? 'outline' : 'default'} onClick={() => { setState({ ...state, forcedJumps: false }); setPicked(null) }}>Off</Button>
              <Button variant={state.forcedJumps ? 'default' : 'outline'} onClick={() => { setState({ ...state, forcedJumps: true }); setPicked(null) }}>On</Button>
            </div>
            <p className="bgc:mt-2 bgc:text-sm bgc:text-cream-dim">
              {state.forcedJumps ? 'A capture must be taken, and a chain must be finished.' : 'Any piece with a move can be played. A chain can stop early.'}
            </p>
          </div>
          {state.continuation && !state.forcedJumps ? (
            <Button onClick={() => { setState(endContinuation(state)); setPicked(null) }}>End turn</Button>
          ) : null}
        </div>
      </div>
    </GameShell>
  )
}
