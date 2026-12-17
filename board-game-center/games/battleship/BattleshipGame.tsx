import { battleshipManual } from './manual'
import { useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { startPieceDrag } from '../../lib/drag'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import {
  SHIPS,
  columnName,
  continueBattle,
  createBattleship,
  fireAt,
  placeShip,
  randomPlacement,
  rotateShip,
  shipCells,
  shipName,
  shotsOf,
  statusText,
  type Action,
  type BattleshipState,
  type Shot,
} from './logic'

const info = gameById('battleship')

export function BattleshipGame() {
  const [names, setNames] = useState(['Ada', 'Bea'])
  const [mode, setMode] = useState<'hot' | 'cpu'>('hot')
  const [game, setGame] = useState<BattleshipState | null>(null)
  const [dealId, setDealId] = useState(0)

  function start(nextMode = mode) {
    setMode(nextMode)
    setGame(createBattleship([names[0]!.trim() || 'Player 1', names[1]!.trim() || 'Computer'], nextMode))
    setDealId((id) => id + 1)
  }

  return (
    <GameShell title={info.title} kicker="2 players" status={game ? statusText(game) : 'Choose a fleet'} manual={battleshipManual} onRestart={() => game && start()}>
      {!game ? (
        <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6">
          <h2 className="bgc:font-display bgc:text-4xl">Who’s at sea?</h2>
          <div className="bgc:mt-5 bgc:flex bgc:gap-2">
            {(['hot', 'cpu'] as const).map((value) => (
              <button key={value} type="button" onClick={() => setMode(value)} className={cn('bgc:rounded-full bgc:px-4 bgc:py-2 bgc:text-sm bgc:font-semibold', mode === value ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-white/10')}>
                {value === 'hot' ? 'Pass and play' : 'Vs computer'}
              </button>
            ))}
          </div>
          <div className="bgc:mt-5 bgc:space-y-3">
            <label className="bgc:block bgc:text-sm">
              <span className="bgc:mb-1 bgc:block bgc:text-cream-dim">Player 1</span>
              <input value={names[0]} onChange={(event) => setNames([event.target.value, names[1]!])} className="bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2 bgc:outline-none bgc:focus:ring-2 bgc:focus:ring-brass" />
            </label>
            {mode === 'hot' ? (
              <label className="bgc:block bgc:text-sm">
                <span className="bgc:mb-1 bgc:block bgc:text-cream-dim">Player 2</span>
                <input value={names[1]} onChange={(event) => setNames([names[0]!, event.target.value])} className="bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2 bgc:outline-none bgc:focus:ring-2 bgc:focus:ring-brass" />
              </label>
            ) : null}
          </div>
          <Button className="bgc:mt-6" onClick={() => start()}>Place the ships</Button>
        </div>
      ) : (
        <Seat key={`${dealId}-${game.serial}`} game={game} onGame={setGame} />
      )}
    </GameShell>
  )
}

function Seat({ game, onGame }: { game: BattleshipState; onGame: (game: BattleshipState) => void }) {
  const [open, setOpen] = useState(game.mode === 'cpu')
  if (!open) {
    const person = game.players[game.viewer]!
    return (
      <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6 bgc:text-center">
        <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">Pass the device</p>
        <h2 className="bgc:mt-2 bgc:font-display bgc:text-4xl">{person.name}</h2>
        <p className="bgc:mt-3 bgc:text-cream-dim">{game.notice}</p>
        <Button className="bgc:mt-6" onClick={() => setOpen(true)}>I’m {person.name} — show my fleet</Button>
      </div>
    )
  }
  return <Ocean game={game} onGame={onGame} />
}

function Ocean({ game, onGame }: { game: BattleshipState; onGame: (game: BattleshipState) => void }) {
  const [hint, setHint] = useState<string | null>(null)
  const [hover, setHover] = useState<{ row: number; col: number } | null>(null)
  const me = game.players[game.viewer]!
  const mine = game.viewer === game.current
  const nextId = me.queue[0]
  const next = SHIPS.find((ship) => ship.id === nextId)
  const preview = next && hover ? shipCells(hover.row, hover.col, next.length, me.direction) : null
  const tracking = shotsOf(game, game.viewer)

  function apply(result: Action) {
    if (result.ok === false) {
      setHint(result.reason)
      return
    }
    setHint(null)
    onGame(result.state)
  }

  return (
    <div className="bgc:grid bgc:items-start bgc:gap-6 bgc:lg:grid-cols-2">
      <section>
        <h2 className="bgc:font-display bgc:text-2xl">Your fleet</h2>
        <Grid
          label="Your fleet"
          cells={me.received.map((row, rowIndex) => row.map((shot, colIndex) => ownCell(me, rowIndex, colIndex, shot)))}
          onCell={(row, col) => {
            if (game.phase === 'place' && mine) apply(placeShip(game, row, col))
          }}
          onHover={setHover}
          preview={game.phase === 'place' ? preview : null}
        />
        {game.phase === 'place' && mine && next ? (
          <div className="bgc:mt-3 bgc:flex bgc:flex-wrap bgc:gap-2">
            <button
              type="button"
              className="bgc:min-h-11 bgc:rounded-full bgc:bg-tide/80 bgc:px-4 bgc:text-sm bgc:font-semibold bgc:text-ink"
              onPointerDown={(event) => {
                startPieceDrag(event, (target) => {
                  const cell = target?.closest('[data-cell]')
                  if (!cell) return
                  apply(placeShip(game, Number(cell.getAttribute('data-row')), Number(cell.getAttribute('data-col'))))
                })
              }}
            >
              Drag the {shipName(next.id)} ({next.length})
            </button>
            <p className="bgc:w-full bgc:text-sm bgc:text-cream-dim">Or tap a square. The ship sits {me.direction === 'h' ? 'across' : 'down'}.</p>
            <Button size="sm" variant="secondary" onClick={() => apply(rotateShip(game))}>Rotate</Button>
            <Button size="sm" onClick={() => apply(randomPlacement(game))}>Place at random</Button>
          </div>
        ) : null}
      </section>
      <section>
        <h2 className="bgc:font-display bgc:text-2xl">Your shots</h2>
        <Grid
          label="Tracking grid"
          cells={tracking}
          onCell={(row, col) => {
            if (game.phase === 'battle' && mine) apply(fireAt(game, row, col))
          }}
        />
        <p className="bgc:mt-3 bgc:text-sm bgc:text-cream-dim">{hint ?? game.result ?? game.notice}</p>
        {game.phase === 'result' ? (
          <Button className="bgc:mt-3" onClick={() => apply(continueBattle(game))}>
            {game.mode === 'cpu' ? 'Continue' : 'Pass the device'}
          </Button>
        ) : null}
        {game.phase === 'over' ? <p className="bgc:mt-3 bgc:font-display bgc:text-3xl">{game.players[game.winner ?? 0]!.name} wins</p> : null}
        <ul className="bgc:mt-4 bgc:space-y-1 bgc:text-sm">
          {me.ships.map((ship) => (
            <li key={ship.id} className="bgc:text-cream-dim">
              {shipName(ship.id)} · {ship.hits >= ship.cells.length ? 'sunk' : `${ship.hits} hits`}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function ownCell(player: BattleshipState['players'][number], row: number, col: number, shot: boolean): Shot | 'ship' | 'ship-hit' {
  const ship = player.ships.find((item) => item.cells.some((cell) => cell.row === row && cell.col === col))
  if (!ship) return shot ? 'miss' : 'unknown'
  return shot ? 'ship-hit' : 'ship'
}

function Grid({
  label,
  cells,
  onCell,
  onHover,
  preview,
}: {
  label: string
  cells: (Shot | 'ship' | 'ship-hit')[][]
  onCell: (row: number, col: number) => void
  onHover?: (cell: { row: number; col: number } | null) => void
  preview?: { row: number; col: number }[] | null
}) {
  return (
    <div className="bgc-board bgc:mt-2" role="grid" aria-label={label}>
      <div className="bgc:grid bgc:grid-cols-[1.25rem_repeat(10,minmax(0,1fr))] bgc:gap-1">
        <span />
        {Array.from({ length: 10 }, (_, col) => (
          <span key={col} className="bgc:text-center bgc:text-[10px] bgc:text-cream-dim">{columnName(col)}</span>
        ))}
        {cells.map((row, rowIndex) => (
          <div key={rowIndex} className="bgc:contents">
            <span className="bgc:text-xs bgc:text-cream-dim">{rowIndex + 1}</span>
            {row.map((cell, colIndex) => {
              const ghost = preview?.some((item) => item.row === rowIndex && item.col === colIndex)
              return (
                <button
                  key={`${rowIndex}-${colIndex}`}
                  type="button"
                  aria-label={`${columnName(colIndex)}${rowIndex + 1}`}
                  data-cell
                  data-row={rowIndex}
                  data-col={colIndex}
                  onPointerEnter={() => onHover?.({ row: rowIndex, col: colIndex })}
                  onPointerLeave={() => onHover?.(null)}
                  onClick={() => onCell(rowIndex, colIndex)}
                  className={cn('bgc:aspect-square bgc:rounded-sm', tone(cell), ghost && 'bgc:ring-2 bgc:ring-brass')}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

function tone(cell: Shot | 'ship' | 'ship-hit'): string {
  if (cell === 'ship') return 'bgc:bg-tide/80'
  if (cell === 'ship-hit' || cell === 'sunk') return 'bgc:bg-blush'
  if (cell === 'hit') return 'bgc:bg-blush/70'
  if (cell === 'miss') return 'bgc:bg-cream/70'
  return 'bgc:bg-[#1a4d73]'
}
