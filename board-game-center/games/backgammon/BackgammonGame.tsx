import { backgammonManual } from './manual'
import { useMemo, useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { draggedThisGesture, startPieceDrag } from '../../lib/drag'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import {
  applyMove,
  colorName,
  createBackgammon,
  legalMoves,
  passTurn,
  pipCount,
  rollDice,
  rollOpening,
  type BackgammonState,
  type Color,
  type Step,
} from './logic'

const info = gameById('backgammon')
const TOP_LEFT = [13, 14, 15, 16, 17, 18]
const TOP_RIGHT = [19, 20, 21, 22, 23, 24]
const BOTTOM_LEFT = [12, 11, 10, 9, 8, 7]
const BOTTOM_RIGHT = [6, 5, 4, 3, 2, 1]
const PIPS: Record<number, Array<[number, number]>> = {
  1: [[1, 1]],
  2: [[0, 2], [2, 0]],
  3: [[0, 2], [1, 1], [2, 0]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [1, 0], [2, 0], [0, 2], [1, 2], [2, 2]],
}

function occupant(point: { white: number; black: number }): { color: Color; count: number } | null {
  if (point.white > 0) return { color: 'white', count: point.white }
  if (point.black > 0) return { color: 'black', count: point.black }
  return null
}

export function BackgammonGame() {
  const [state, setState] = useState<BackgammonState>(() => createBackgammon())
  const [selected, setSelected] = useState<number | 'bar' | null>(null)
  const moves = useMemo(() => legalMoves(state), [state])
  const selectedMoves = selected === null ? [] : moves.filter((step) => step.from === selected)

  function restart() {
    setState(createBackgammon())
    setSelected(null)
  }

  function choose(from: number | 'bar') {
    if (state.phase !== 'move') return
    if (moves.some((step) => step.from === from)) setSelected(from)
    else setSelected(null)
  }

  function moveFrom(from: number | 'bar', to: number | 'off') {
    const step = moves.find((item) => item.from === from && item.to === to)
    if (!step) return
    setState(applyMove(state, step))
    setSelected(null)
  }

  function land(to: number | 'off') {
    if (draggedThisGesture()) return
    const step = selectedMoves.find((item) => item.to === to)
    if (!step) {
      if (typeof to === 'number') choose(to)
      return
    }
    setState(applyMove(state, step))
    setSelected(null)
  }

  const status =
    state.phase === 'over'
      ? state.notice
      : state.phase === 'opening'
        ? 'Opening roll'
        : `${colorName(state.turn)} to ${state.phase === 'roll' ? 'roll' : 'move'}`

  return (
    <GameShell title={info.title} kicker="2 players" status={status} manual={backgammonManual} onRestart={restart}>
      <div className="bgc:mx-auto bgc:flex bgc:w-full bgc:max-w-3xl bgc:flex-col bgc:gap-4">
        <div className="bgc:flex bgc:flex-wrap bgc:items-center bgc:justify-between bgc:gap-3 bgc:text-sm">
          <Score state={state} color="black" />
          <Score state={state} color="white" />
        </div>
        <div className="bgc-wood bgc:rounded-3xl bgc:p-2 bgc:shadow-xl bgc:sm:p-3">
          <div className="bgc-board bgc:grid bgc:h-[min(28rem,62dvh)] bgc:grid-cols-[1fr_2.75rem_1fr_3.5rem] bgc:grid-rows-2 bgc:gap-1 bgc:rounded-2xl bgc:bg-[#1b6b43] bgc:p-2 bgc:sm:h-[min(34rem,70dvh)]">
            <PointRow points={TOP_LEFT} direction="down" state={state} selected={selected} moves={selectedMoves} origins={moves} onPoint={land} onDrag={moveFrom} />
            <Bar state={state} selected={selected} moves={moves} onSelect={choose} onDrag={moveFrom} />
            <PointRow points={TOP_RIGHT} direction="down" state={state} selected={selected} moves={selectedMoves} origins={moves} onPoint={land} onDrag={moveFrom} />
            <Tray state={state} selectedMoves={selectedMoves} onOff={() => land('off')} />
            <PointRow points={BOTTOM_LEFT} direction="up" state={state} selected={selected} moves={selectedMoves} origins={moves} onPoint={land} onDrag={moveFrom} />
            <PointRow points={BOTTOM_RIGHT} direction="up" state={state} selected={selected} moves={selectedMoves} origins={moves} onPoint={land} onDrag={moveFrom} />
          </div>
        </div>
        <div className="bgc:flex bgc:flex-wrap bgc:items-center bgc:justify-center bgc:gap-3">
          <Dice state={state} />
          {state.phase === 'opening' ? (
            <Button onClick={() => setState(rollOpening(state))}>
              {state.opening.white === null ? 'Roll for White' : 'Roll for Black'}
            </Button>
          ) : null}
          {state.phase === 'roll' ? (
            <Button onClick={() => setState(rollDice(state))}>Roll for {colorName(state.turn)}</Button>
          ) : null}
          {state.phase === 'move' && moves.length === 0 ? (
            <Button variant="secondary" onClick={() => setState(passTurn(state))}>
              No move — pass
            </Button>
          ) : null}
          {selectedMoves.map((step) => (
            <Button key={`${step.from}-${step.to}-${step.die}`} size="sm" onClick={() => land(step.to)}>
              {step.from === 'bar' ? 'Bar' : step.from} to {step.to === 'off' ? 'off' : step.to}
            </Button>
          ))}
        </div>
        <p className="bgc:text-center bgc:text-sm bgc:text-cream-dim">{state.notice}</p>
      </div>
    </GameShell>
  )
}

function Score({ state, color }: { state: BackgammonState; color: Color }) {
  const active = state.turn === color && state.phase !== 'over'
  return (
    <div className={cn('bgc:rounded-2xl bgc:px-3 bgc:py-2', active ? 'bgc:bg-white/10' : '')}>
      <p className="bgc:font-semibold">{colorName(color)}</p>
      <p className="bgc:text-cream-dim">
        Pip {pipCount(state, color)} · Off {state.off[color]} · Bar {state.bar[color]}
      </p>
    </div>
  )
}

function PointRow({
  points,
  direction,
  state,
  selected,
  moves,
  origins,
  onPoint,
  onDrag,
}: {
  points: number[]
  direction: 'up' | 'down'
  state: BackgammonState
  selected: number | 'bar' | null
  moves: Step[]
  origins: Step[]
  onPoint: (point: number) => void
  onDrag: (from: number | 'bar', to: number | 'off') => void
}) {
  return (
    <div className="bgc:grid bgc:h-full bgc:grid-cols-6 bgc:gap-0.5">
      {points.map((point) => {
        const stack = occupant(state.points[point]!)
        const target = moves.some((step) => step.to === point)
        const playable = origins.some((step) => step.from === point)
        const active = selected === point
        return (
          <button
            key={point}
            type="button"
            aria-label={`Point ${point}`}
            data-point={point}
            onPointerDown={(event) => {
              if (!playable) return
              startPieceDrag(event, (target) => {
                const dest = target?.closest('[data-point]')?.getAttribute('data-point')
                if (dest === 'off') onDrag(point, 'off')
                else if (dest) onDrag(point, Number(dest))
              })
            }}
            onClick={() => onPoint(point)}
            className={cn(
              'bgc:relative bgc:h-full bgc:touch-none bgc:overflow-hidden bgc:rounded-md',
              active && 'bgc:ring-4 bgc:ring-brass',
              playable && !active && 'bgc:ring-2 bgc:ring-cream/70',
              target && 'bgc:bg-brass/30',
            )}
          >
            <span
              className="bgc:pointer-events-none bgc:absolute bgc:inset-x-1 bgc:top-1 bgc:bottom-1"
              style={{
                clipPath: direction === 'down' ? 'polygon(50% 92%, 4% 4%, 96% 4%)' : 'polygon(50% 8%, 4% 96%, 96% 96%)',
                background: target ? '#e4b15a' : point % 2 === 0 ? '#f3e6cf' : '#c4563a',
              }}
            />
            <span className={cn('bgc:pointer-events-none bgc:absolute bgc:inset-x-0 bgc:text-[10px] bgc:font-semibold bgc:text-cream/80', direction === 'down' ? 'bgc:bottom-0' : 'bgc:top-0')}>
              {point}
            </span>
            {stack ? <Stack color={stack.color} count={stack.count} direction={direction} /> : null}
          </button>
        )
      })}
    </div>
  )
}

function Stack({ color, count, direction }: { color: Color; count: number; direction: 'up' | 'down' }) {
  const shown = Math.min(count, 5)
  return (
    <span className={cn('bgc:pointer-events-none bgc:relative bgc:z-10 bgc:flex bgc:h-full bgc:flex-col bgc:items-center bgc:gap-0.5 bgc:px-0.5 bgc:py-3', direction === 'up' ? 'bgc:justify-end' : 'bgc:justify-start')}>
      {Array.from({ length: shown }, (_, index) => (
        <span
          key={index}
          className={cn(
            'bgc:flex bgc:h-5 bgc:w-5 bgc:items-center bgc:justify-center bgc:rounded-full bgc:border-2 bgc:text-[10px] bgc:font-bold bgc:shadow bgc:sm:h-6 bgc:sm:w-6',
            color === 'white' ? 'bgc:border-[#6e5834] bgc:bg-[#f7f1e4] bgc:text-ink' : 'bgc:border-brass bgc:bg-[#241c16] bgc:text-cream',
          )}
        >
          {index === shown - 1 && count > 1 ? count : ''}
        </span>
      ))}
    </span>
  )
}

function Bar({
  state,
  selected,
  moves,
  onSelect,
  onDrag,
}: {
  state: BackgammonState
  selected: number | 'bar' | null
  moves: Step[]
  onSelect: (from: 'bar') => void
  onDrag: (from: number | 'bar', to: number | 'off') => void
}) {
  return (
    <div className="bgc:row-span-2 bgc:flex bgc:flex-col bgc:items-center bgc:justify-between bgc:rounded-md bgc:bg-[#143528] bgc:py-2">
      <BarPile color="black" count={state.bar.black} selected={selected === 'bar' && state.turn === 'black'} can={moves.some((step) => step.from === 'bar') && state.turn === 'black'} onSelect={onSelect} onDrag={onDrag} />
      <span className="bgc:text-[10px] bgc:uppercase bgc:tracking-wider bgc:text-cream/70">Bar</span>
      <BarPile color="white" count={state.bar.white} selected={selected === 'bar' && state.turn === 'white'} can={moves.some((step) => step.from === 'bar') && state.turn === 'white'} onSelect={onSelect} onDrag={onDrag} />
    </div>
  )
}

function BarPile({
  color,
  count,
  selected,
  can,
  onSelect,
  onDrag,
}: {
  color: Color
  count: number
  selected: boolean
  can: boolean
  onSelect: (from: 'bar') => void
  onDrag: (from: number | 'bar', to: number | 'off') => void
}) {
  return (
    <button
      type="button"
      aria-label={`${colorName(color)} bar`}
      data-point="bar"
      onPointerDown={(event) => {
        if (!can) return
        startPieceDrag(event, (target) => {
          const dest = target?.closest('[data-point]')?.getAttribute('data-point')
          if (dest === 'off') onDrag('bar', 'off')
          else if (dest && dest !== 'bar') onDrag('bar', Number(dest))
        })
      }}
      onClick={() => can && !draggedThisGesture() && onSelect('bar')}
      className={cn('bgc:flex bgc:min-h-11 bgc:flex-col bgc:items-center bgc:gap-1', selected && 'bgc:ring-2 bgc:ring-brass')}
    >
      {Array.from({ length: Math.min(count, 3) }, (_, index) => (
        <span key={index} className={cn('bgc:h-5 bgc:w-5 bgc:rounded-full bgc:border', color === 'white' ? 'bgc:border-[#c8b48a] bgc:bg-[#f7f1e4]' : 'bgc:border-brass bgc:bg-[#241c16]')} />
      ))}
      <span className="bgc:text-xs">{count}</span>
    </button>
  )
}

function Tray({ state, selectedMoves, onOff }: { state: BackgammonState; selectedMoves: Step[]; onOff: () => void }) {
  const target = selectedMoves.some((step) => step.to === 'off')
  return (
    <button type="button" aria-label="Bear off" data-point="off" onClick={onOff} className={cn('bgc:row-span-2 bgc:flex bgc:min-h-11 bgc:flex-col bgc:rounded-md bgc:bg-[#143528] bgc:text-xs', target && 'bgc:ring-2 bgc:ring-brass')}>
      <span className="bgc:flex bgc:flex-1 bgc:flex-col bgc:items-center bgc:justify-center bgc:border-b bgc:border-white/10">
        <span className="bgc:text-cream-dim">Black</span>
        <strong className="bgc:text-lg">{state.off.black}</strong>
      </span>
      <span className="bgc:flex bgc:flex-1 bgc:flex-col bgc:items-center bgc:justify-center">
        <span className="bgc:text-cream-dim">White</span>
        <strong className="bgc:text-lg">{state.off.white}</strong>
      </span>
    </button>
  )
}

function Dice({ state }: { state: BackgammonState }) {
  const faces = state.phase === 'opening' ? [state.opening.white, state.opening.black].filter((face): face is number => face !== null) : (state.roll ?? [])
  const remaining = [...state.dice]
  return (
    <div className="bgc:flex bgc:gap-2">
      {faces.map((face, index) => {
        const spentIndex = remaining.indexOf(face)
        const spent = state.phase === 'move' && spentIndex < 0
        if (spentIndex >= 0) remaining.splice(spentIndex, 1)
        return <DieFace key={`${face}-${index}`} value={face} spent={spent} />
      })}
    </div>
  )
}

function DieFace({ value, spent }: { value: number; spent: boolean }) {
  return (
    <span className={cn('bgc:grid bgc:h-12 bgc:w-12 bgc:grid-cols-3 bgc:grid-rows-3 bgc:rounded-lg bgc:bg-cream bgc:p-1.5 bgc:shadow', spent && 'bgc:opacity-35')}>
      {Array.from({ length: 9 }, (_, index) => {
        const row = Math.floor(index / 3)
        const col = index % 3
        const on = PIPS[value]?.some(([pipRow, pipCol]) => pipRow === row && pipCol === col)
        return <span key={index} className={cn('bgc:m-auto bgc:h-2 bgc:w-2 bgc:rounded-full', on ? 'bgc:bg-ink' : '')} />
      })}
    </span>
  )
}
