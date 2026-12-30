import { labyrinthManual } from './manual'
import { useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { startPieceDrag } from '../../lib/drag'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import { Glyph, TreasureGlyph } from './glyphs'
import {
  createLabyrinth,
  currentTarget,
  insertTile,
  movePlayer,
  reachable,
  rotateSpare,
  sameGate,
  treasureLabel,
  type Action,
  type Gate,
  type LabyrinthState,
  type Tile,
} from './logic'

const info = gameById('labyrinth')
const N = 1
const E = 2
const S = 4
const W = 8

export function LabyrinthGame() {
  const [count, setCount] = useState(2)
  const [names, setNames] = useState(['Ada', 'Bea', 'Cal', 'Dee'])
  const [game, setGame] = useState<LabyrinthState | null>(null)
  const [dealId, setDealId] = useState(0)

  function start(nextCount = count) {
    const chosen = names.slice(0, nextCount).map((name, index) => name.trim() || `Player ${index + 1}`)
    setCount(nextCount)
    setGame(createLabyrinth(chosen))
    setDealId((id) => id + 1)
  }

  return (
    <GameShell title={info.title} kicker="2–4 players" status={game ? <TurnLabel game={game} /> : 'Choose explorers'} manual={labyrinthManual} onRestart={() => game && start()}>
      {!game ? (
        <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6">
          <h2 className="bgc:font-display bgc:text-4xl">Who’s in the maze?</h2>
          <div className="bgc:mt-5 bgc:flex bgc:gap-2">
            {[2, 3, 4].map((value) => (
              <button key={value} type="button" onClick={() => setCount(value)} className={cn('bgc:rounded-full bgc:px-4 bgc:py-2 bgc:text-sm bgc:font-semibold', count === value ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-white/10')}>
                {value}
              </button>
            ))}
          </div>
          <div className="bgc:mt-5 bgc:space-y-3">
            {names.slice(0, count).map((name, index) => (
              <label key={index} className="bgc:block bgc:text-sm">
                <span className="bgc:mb-1 bgc:block bgc:text-cream-dim">Player {index + 1}</span>
                <input value={name} onChange={(event) => setNames(names.map((item, i) => (i === index ? event.target.value : item)))} className="bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2 bgc:outline-none bgc:focus:ring-2 bgc:focus:ring-brass" />
              </label>
            ))}
          </div>
          <Button className="bgc:mt-6" onClick={() => start()}>Shuffle the maze</Button>
        </div>
      ) : (
        <Seat key={`${dealId}-${game.serial}`} game={game} onGame={setGame} />
      )}
    </GameShell>
  )
}

function Seat({ game, onGame }: { game: LabyrinthState; onGame: (game: LabyrinthState) => void }) {
  const [open, setOpen] = useState(false)
  if (!open) {
    const person = game.players[game.viewer]!
    return (
      <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6 bgc:text-center">
        <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">Pass the device</p>
        <h2 className="bgc:mt-2 bgc:inline-flex bgc:items-center bgc:justify-center bgc:gap-3 bgc:font-display bgc:text-4xl">
          <Pawn color={person.color} />
          {person.name}
        </h2>
        <p className="bgc:mt-3 bgc:text-cream-dim">{game.notice}</p>
        <Button className="bgc:mt-6" onClick={() => setOpen(true)}>
          <Pawn color={person.color} />
          I’m {person.name} — show my target
        </Button>
      </div>
    )
  }
  return <Maze game={game} onGame={onGame} />
}

function Maze({ game, onGame }: { game: LabyrinthState; onGame: (game: LabyrinthState) => void }) {
  const [hint, setHint] = useState<string | null>(null)
  const me = game.players[game.viewer]!
  const mine = game.viewer === game.current
  const target = currentTarget(game, game.viewer)
  const spots = mine && game.phase === 'move' ? reachable(game) : []

  function apply(result: Action) {
    if (result.ok === false) {
      setHint(result.reason)
      return
    }
    setHint(null)
    onGame(result.state)
  }

  return (
    <div className="bgc:grid bgc:items-start bgc:gap-6 bgc:lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="bgc:min-w-0">
        <div className="bgc-board bgc:mx-auto bgc:grid bgc:w-full bgc:max-w-3xl bgc:grid-cols-[2.75rem_repeat(7,minmax(0,1fr))_2.75rem] bgc:gap-1">
          <span />
          {[0, 1, 2, 3, 4, 5, 6].map((col) => (
            <GateButton key={`top-${col}`} game={game} gate={{ axis: 'col', index: col as 1 | 3 | 5, from: 'start' }} enabled={mine && (col === 1 || col === 3 || col === 5)} label="↓" onInsert={(gate) => apply(insertTile(game, gate))} />
          ))}
          <span />
          {game.board.map((row, rowIndex) => (
            <Row key={rowIndex} row={row} rowIndex={rowIndex} game={game} spots={spots} mine={mine} target={target} home={target === 'home' ? me.home : null} onMove={(r, c) => apply(movePlayer(game, r, c))} onInsert={(gate) => apply(insertTile(game, gate))} />
          ))}
          <span />
          {[0, 1, 2, 3, 4, 5, 6].map((col) => (
            <GateButton key={`bottom-${col}`} game={game} gate={{ axis: 'col', index: col as 1 | 3 | 5, from: 'end' }} enabled={mine && (col === 1 || col === 3 || col === 5)} label="↑" onInsert={(gate) => apply(insertTile(game, gate))} />
          ))}
          <span />
        </div>
        <p className="bgc:mt-3 bgc:text-center bgc:text-sm bgc:text-cream-dim">{hint ?? game.notice}</p>
      </div>
      <aside className="bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-4">
        <h2 className="bgc:flex bgc:items-center bgc:gap-3 bgc:font-display bgc:text-3xl">
          <Pawn color={me.color} />
          {me.name}
        </h2>
        <p className="bgc:mt-1 bgc:text-sm bgc:text-cream-dim">{me.found.length} found · {me.deck.length} still to go</p>
        {game.phase === 'over' ? (
          <p className="bgc:mt-3 bgc:flex bgc:items-center bgc:gap-2 bgc:text-sm">
            <Pawn color={game.players[game.winner ?? 0]!.color} />
            {game.players[game.winner ?? 0]!.name} wins
          </p>
        ) : null}
        <div className="bgc:mt-4 bgc:rounded-2xl bgc:bg-white/5 bgc:p-3" title={treasureLabel(target)}>
          <p className="bgc:text-xs bgc:uppercase bgc:tracking-wide bgc:text-cream-dim">Your target</p>
          <TreasureGlyph treasure={target} className="bgc:mt-2 bgc:h-16 bgc:w-16" />
          <p className="bgc:mt-1 bgc:text-sm bgc:text-cream-dim">{treasureLabel(target)}</p>
        </div>
        <div className="bgc:mt-4">
          <p className="bgc:text-sm bgc:font-semibold">Spare tile</p>
          <div
            className="bgc:mt-2 bgc:w-24 bgc:touch-none"
            onPointerDown={(event) => {
              if (!(mine && game.phase === 'insert')) return
              startPieceDrag(event, (target) => {
                const gate = target?.closest('[data-gate]')
                if (!gate || (gate as HTMLButtonElement).disabled) return
                const [axis, index, from] = (gate.getAttribute('data-gate') ?? '').split(':')
                if (axis !== 'row' && axis !== 'col') return
                apply(insertTile(game, { axis, index: Number(index) as 1 | 3 | 5, from: from === 'end' ? 'end' : 'start' }))
              })
            }}
          >
            <TileView tile={game.spare} label={game.spare.treasure ? treasureLabel(game.spare.treasure) : 'Spare path. Drag it to an arrow.'} />
          </div>
          {mine && game.phase === 'insert' ? <Button className="bgc:mt-3" size="sm" onClick={() => apply(rotateSpare(game))}>Rotate</Button> : null}
        </div>
        <ul className="bgc:mt-4 bgc:space-y-1 bgc:text-sm bgc:text-cream-dim">
          {game.players.map((player) => (
            <li key={player.name} className="bgc:flex bgc:items-center bgc:gap-2">
              <Pawn color={player.color} />
              {player.name} · {player.found.length}/{player.found.length + player.deck.length}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}

function Row({
  row,
  rowIndex,
  game,
  spots,
  mine,
  target,
  home,
  onMove,
  onInsert,
}: {
  row: Tile[]
  rowIndex: number
  game: LabyrinthState
  spots: { row: number; col: number }[]
  mine: boolean
  target: ReturnType<typeof currentTarget>
  home: { row: number; col: number } | null
  onMove: (row: number, col: number) => void
  onInsert: (gate: Gate) => void
}) {
  const slide = game.lastSlide?.axis === 'row' && game.lastSlide.index === rowIndex ? game.lastSlide.from : null
  return (
    <>
      <GateButton game={game} gate={{ axis: 'row', index: rowIndex as 1 | 3 | 5, from: 'start' }} enabled={mine && (rowIndex === 1 || rowIndex === 3 || rowIndex === 5)} label="→" onInsert={onInsert} />
      {row.map((tile, col) => {
        const open = spots.some((spot) => spot.row === rowIndex && spot.col === col)
        const sought = (target !== 'home' && tile.treasure === target) || (home?.row === rowIndex && home.col === col)
        const colSlide = game.lastSlide?.axis === 'col' && game.lastSlide.index === col ? game.lastSlide.from : null
        return (
          <button
            key={`${tile.id}-${game.slideTick}`}
            type="button"
            onClick={() => open && onMove(rowIndex, col)}
            className={cn(
              'bgc:relative bgc:rounded-md',
              open && 'bgc:ring-2 bgc:ring-brass',
              sought && 'bgc:ring-2 bgc:ring-tide',
              slide === 'start' && 'bgc-maze-slide-right',
              slide === 'end' && 'bgc-maze-slide-left',
              colSlide === 'start' && 'bgc-maze-slide-down',
              colSlide === 'end' && 'bgc-maze-slide-up',
            )}
          >
            <TileView tile={tile} label={tile.treasure ? treasureLabel(tile.treasure) : 'Open path'} players={game.players.filter((player) => player.row === rowIndex && player.col === col)} />
          </button>
        )
      })}
      <GateButton game={game} gate={{ axis: 'row', index: rowIndex as 1 | 3 | 5, from: 'end' }} enabled={mine && (rowIndex === 1 || rowIndex === 3 || rowIndex === 5)} label="←" onInsert={onInsert} />
    </>
  )
}

function GateButton({ game, gate, enabled, label, onInsert }: { game: LabyrinthState; gate: Gate; enabled: boolean; label: string; onInsert: (gate: Gate) => void }) {
  if (!enabled) return <span />
  const blocked = game.blocked !== null && sameGate(game.blocked, gate)
  const ready = game.phase === 'insert' && !blocked
  return (
    <button type="button" data-gate={`${gate.axis}:${gate.index}:${gate.from}`} disabled={!ready} onClick={() => onInsert(gate)} className="bgc:min-h-11 bgc:min-w-11 bgc:rounded-md bgc:bg-white/10 bgc:text-base bgc:font-semibold bgc:disabled:opacity-25">
      {label}
    </button>
  )
}

function TileView({ tile, label, players = [] }: { tile: Tile; label?: string; players?: LabyrinthState['players'] }) {
  const open = (bit: number) => (tile.openings & bit) !== 0
  return (
    <svg viewBox="0 0 64 64" className="bgc:h-full bgc:w-full" role="img" aria-label={label}>
      <title>{label}</title>
      <rect width="64" height="64" rx="4" fill={tile.fixed ? '#b08958' : '#d7b98a'} />
      {open(N) ? <rect x="21" y="0" width="22" height="32" fill="#2f6a45" /> : null}
      {open(S) ? <rect x="21" y="32" width="22" height="32" fill="#2f6a45" /> : null}
      {open(W) ? <rect x="0" y="21" width="32" height="22" fill="#2f6a45" /> : null}
      {open(E) ? <rect x="32" y="21" width="32" height="22" fill="#2f6a45" /> : null}
      <rect x="21" y="21" width="22" height="22" fill="#2f6a45" />
      {tile.treasure ? (
        <g transform="translate(22 22) scale(0.62)">
          <Glyph treasure={tile.treasure} />
        </g>
      ) : null}
      {players.map((player, index) => (
        <circle key={player.name} cx={16 + (index % 2) * 32} cy={16 + Math.floor(index / 2) * 32} r="5" fill={player.color} stroke="#241c16" strokeWidth="1" />
      ))}
    </svg>
  )
}

function TurnLabel({ game }: { game: LabyrinthState }) {
  const person = game.phase === 'over' ? game.players[game.winner ?? 0]! : game.players[game.viewer]!
  const verb = game.phase === 'over' ? 'wins' : game.phase === 'insert' ? 'slides a tile' : 'walks'
  return (
    <span className="bgc:inline-flex bgc:items-center bgc:gap-2">
      <Pawn color={person.color} />
      {person.name} {verb}
    </span>
  )
}

function Pawn({ color }: { color: string }) {
  return <i aria-hidden className="bgc:inline-block bgc:h-4 bgc:w-4 bgc:shrink-0 bgc:rounded-full bgc:border-2 bgc:border-cream/70" style={{ background: color }} />
}
