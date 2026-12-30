import { qwirkleManual } from './manual'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { draggedThisGesture, startPieceDrag } from '../../lib/drag'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import {
  createQwirkle,
  exchangeTiles,
  legalSquares,
  playTiles,
  previewPlay,
  statusText,
  type Placement,
  TILE_INK,
  type QwirkleState,
  type Shape,
  type Tile,
} from './logic'

const info = gameById('qwirkle')

export function QwirkleGame() {
  const [count, setCount] = useState(2)
  const [names, setNames] = useState(['Ada', 'Bea', 'Cal', 'Dee'])
  const [game, setGame] = useState<QwirkleState | null>(null)
  const [dealId, setDealId] = useState(0)

  function start(nextCount = count) {
    const chosen = names.slice(0, nextCount).map((name, index) => name.trim() || `Player ${index + 1}`)
    setCount(nextCount)
    setGame(createQwirkle(chosen))
    setDealId((id) => id + 1)
  }

  return (
    <GameShell title={info.title} kicker="2–4 players" status={game ? <TurnLabel game={game} /> : 'Choose players'} manual={qwirkleManual} onRestart={() => game && start()}>
      {!game ? (
        <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6">
          <h2 className="bgc:font-display bgc:text-4xl">Who’s matching?</h2>
          <div className="bgc:mt-5 bgc:flex bgc:gap-2">
            {[2, 3, 4].map((value) => (
              <button key={value} type="button" onClick={() => setCount(value)} className={cn('bgc:rounded-full bgc:px-4 bgc:py-2 bgc:text-sm bgc:font-semibold', count === value ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-white/10')}>
                {value}
              </button>
            ))}
          </div>
          <div className="bgc:mt-5 bgc:space-y-3">
            {names.slice(0, count).map((name, index) => (
              <input key={index} value={name} onChange={(event) => setNames(names.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))} className="bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2" />
            ))}
          </div>
          <Button className="bgc:mt-6" onClick={() => start()}>Draw six tiles</Button>
        </div>
      ) : (
        <Seat key={`${dealId}-${game.serial}`} game={game} onGame={setGame} />
      )}
    </GameShell>
  )
}

function Seat({ game, onGame }: { game: QwirkleState; onGame: (game: QwirkleState) => void }) {
  const [open, setOpen] = useState(game.phase === 'over')
  if (!open) {
    const person = game.names[game.viewer]!
    return (
      <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6 bgc:text-center">
        <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">Pass the device</p>
        <h2 className="bgc:mt-2 bgc:inline-flex bgc:items-center bgc:justify-center bgc:gap-3 bgc:font-display bgc:text-4xl">
          <Pawn color={game.pawn[game.viewer]!} />
          {person}
        </h2>
        <p className="bgc:mt-3 bgc:text-cream-dim">{game.lastPlay || 'Your rack stays hidden.'}</p>
        <Button className="bgc:mt-6" onClick={() => setOpen(true)}>
          <Pawn color={game.pawn[game.viewer]!} />
          I’m {person} — show my tiles
        </Button>
      </div>
    )
  }
  return <Table game={game} onGame={onGame} />
}

function Table({ game, onGame }: { game: QwirkleState; onGame: (game: QwirkleState) => void }) {
  const frame = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(480)
  const [draft, setDraft] = useState<Placement[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [trading, setTrading] = useState<number[]>([])
  const [tradeMode, setTradeMode] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  const rack = game.racks[game.viewer] ?? []
  const held = new Set(draft.map((item) => item.tileId))
  const loose = rack.filter((tile) => !held.has(tile.id))
  const mine = game.viewer === game.current && game.phase === 'play'
  const chosen = loose.find((tile) => tile.id === selected) ?? null
  const highlights = mine && chosen && !tradeMode ? legalSquares(game, draft, chosen) : []
  const preview = mine && draft.length > 0 ? previewPlay(game, draft) : null

  useEffect(() => {
    const node = frame.current
    if (!node) return
    const measure = () => setWidth(node.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  function tileAt(id: number): Tile | undefined {
    return rack.find((tile) => tile.id === id)
  }

  function put(tile: Tile, x: number, y: number) {
    if (!mine || game.grid[`${x},${y}`] || draft.some((item) => item.x === x && item.y === y)) return
    const next = [...draft.filter((item) => item.tileId !== tile.id), { x, y, tileId: tile.id }]
    const check = previewPlay(game, next)
    if (check.ok === false) {
      setHint(check.reason)
      return
    }
    setHint(null)
    setDraft(next)
    setSelected(null)
  }

  function apply(result: { ok: true; state: QwirkleState } | { ok: false; reason: string }) {
    if (result.ok === false) {
      setHint(result.reason)
      return
    }
    setDraft([])
    setTrading([])
    setTradeMode(false)
    setHint(null)
    onGame(result.state)
  }

  const points = allPoints(game, draft)
  const cols = points.maxX - points.minX + 1
  const rows = points.maxY - points.minY + 1
  const scale = Math.min(1, width / (cols * 52))

  return (
    <div className="bgc:grid bgc:gap-4 bgc:lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div ref={frame} className="bgc-board bgc:min-w-0 bgc:overflow-auto bgc:rounded-2xl bgc:border bgc:border-white/10 bgc:bg-[#1a1612] bgc:p-3">
        <div className="bgc:mx-auto" style={{ width: cols * 52 * scale, height: rows * 52 * scale }}>
          <div className="bgc:grid bgc:gap-1" style={{ width: cols * 52, height: rows * 52, transform: `scale(${scale})`, transformOrigin: 'top left', gridTemplateColumns: `repeat(${cols}, 48px)` }}>
            {Array.from({ length: rows }, (_, row) =>
              Array.from({ length: cols }, (_, col) => {
                const x = points.minX + col
                const y = points.minY + row
                const placed = game.grid[`${x},${y}`]
                const pending = draft.find((item) => item.x === x && item.y === y)
                const tile = placed ?? (pending ? tileAt(pending.tileId) : undefined)
                const legal = highlights.some((spot) => spot.x === x && spot.y === y)
                return (
                  <button
                    key={`${x},${y}`}
                    type="button"
                    data-square={`${x},${y}`}
                    onClick={() => {
                      if (draggedThisGesture()) return
                      if (pending) {
                        setDraft((items) => items.filter((item) => item.tileId !== pending.tileId))
                        return
                      }
                      if (chosen && legal) put(chosen, x, y)
                    }}
                    className={cn('bgc:flex bgc:h-12 bgc:min-h-11 bgc:w-12 bgc:min-w-11 bgc:items-center bgc:justify-center bgc:rounded-lg', legal ? 'bgc:bg-brass/30 bgc:ring-2 bgc:ring-brass' : 'bgc:bg-white/5', pending && 'bgc:ring-2 bgc:ring-tide')}
                  >
                    {tile ? <ShapeMark tile={tile} /> : null}
                  </button>
                )
              }),
            )}
          </div>
        </div>
        <div className="bgc:mt-4 bgc:flex bgc:flex-wrap bgc:justify-center bgc:gap-2">
          {loose.map((tile) => (
            <button
              key={tile.id}
              type="button"
              onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
                if (!mine || tradeMode) return
                const moving = tile
                startPieceDrag(event, (target) => {
                  const spot = target?.closest('[data-square]')
                  if (!spot) return
                  const [x, y] = (spot.getAttribute('data-square') ?? '').split(',').map(Number)
                  put(moving, x, y)
                })
              }}
              onClick={() => {
                if (draggedThisGesture()) return
                if (!mine) return
                if (tradeMode) {
                  setTrading((ids) => (ids.includes(tile.id) ? ids.filter((id) => id !== tile.id) : [...ids, tile.id]))
                  return
                }
                setSelected((current) => (current === tile.id ? null : tile.id))
              }}
              aria-label={`${tile.color} ${tile.shape}`}
              className={cn('bgc:min-h-11 bgc:min-w-11 bgc:touch-none bgc:rounded-xl bgc:bg-[#241c16] bgc:p-1', (selected === tile.id || trading.includes(tile.id)) && 'bgc:ring-2 bgc:ring-brass')}
            >
              <ShapeMark tile={tile} />
            </button>
          ))}
        </div>
        <div className="bgc:mt-4 bgc:flex bgc:flex-wrap bgc:gap-2">
          <Button disabled={!mine || draft.length === 0} onClick={() => apply(playTiles(game, draft))}>Play{preview && preview.ok ? ` ${preview.points}` : ''}</Button>
          <Button variant="secondary" disabled={draft.length === 0} onClick={() => { setDraft([]); setHint(null) }}>Undo all</Button>
          <Button variant="outline" disabled={!mine} onClick={() => { setTradeMode((value) => !value); setTrading([]); setDraft([]) }}>Trade</Button>
          {tradeMode ? <Button disabled={trading.length === 0} onClick={() => apply(exchangeTiles(game, trading))}>Swap {trading.length}</Button> : null}
        </div>
        {hint ? <p className="bgc:mt-3 bgc:text-sm bgc:text-blush">{hint}</p> : null}
        {preview && preview.ok === false ? <p className="bgc:mt-2 bgc:text-sm bgc:text-cream-dim">{preview.reason}</p> : null}
      </div>
      <aside className="bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-4">
        <h2 className="bgc:flex bgc:items-center bgc:gap-2 bgc:font-display bgc:text-3xl">
          <Pawn color={game.pawn[game.viewer]!} />
          {game.names[game.viewer]}
        </h2>
        <ul className="bgc:mt-4 bgc:space-y-2 bgc:text-sm">
          {game.names.map((name, index) => (
            <li key={name} className="bgc:flex bgc:items-center bgc:justify-between bgc:gap-2">
              <span className="bgc:inline-flex bgc:items-center bgc:gap-2"><Pawn color={game.pawn[index]!} />{name}</span>
              <span>{game.scores[index]}</span>
            </li>
          ))}
        </ul>
        <p className="bgc:mt-4 bgc:text-sm bgc:text-cream-dim">{game.bag.length} tiles in the bag.</p>
        <p className="bgc:mt-4 bgc:text-sm bgc:font-semibold">Colors and shapes</p>
        <div className="bgc:mt-2 bgc:flex bgc:flex-wrap bgc:gap-1" aria-label="Tile colors">
          {(['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const).map((color, index) => (
            <span key={color} className="bgc:rounded-lg bgc:bg-[#241c16] bgc:p-1" title={color} aria-label={color}>
              <ShapeMark tile={{ id: -1 - index, color, shape: (['circle', 'square', 'diamond', 'clover', 'star4', 'star8'] as const)[index]! }} />
            </span>
          ))}
        </div>
        {game.phase === 'over' ? (
          <p className="bgc:mt-3 bgc:flex bgc:items-center bgc:gap-2 bgc:text-sm">
            <Pawn color={game.pawn[game.winners[0] ?? 0]!} />
            {statusText(game)}
          </p>
        ) : null}
        <ul className="bgc:mt-3 bgc:space-y-1 bgc:text-sm bgc:text-cream-dim">
          {game.log.map((line) => <li key={line}>{line}</li>)}
        </ul>
      </aside>
    </div>
  )
}

function allPoints(game: QwirkleState, draft: Placement[]) {
  const xs = [0, ...Object.keys(game.grid).map((cell) => Number(cell.split(',')[0])), ...draft.map((item) => item.x)]
  const ys = [0, ...Object.keys(game.grid).map((cell) => Number(cell.split(',')[1])), ...draft.map((item) => item.y)]
  return { minX: Math.min(...xs) - 1, maxX: Math.max(...xs) + 1, minY: Math.min(...ys) - 1, maxY: Math.max(...ys) + 1 }
}

function ShapeMark({ tile }: { tile: Tile }) {
  return (
    <svg viewBox="0 0 40 40" className="bgc:h-10 bgc:w-10" aria-hidden>
      <ShapeShape shape={tile.shape} color={TILE_INK[tile.color]} />
    </svg>
  )
}

function ShapeShape({ shape, color }: { shape: Shape; color: string }) {
  switch (shape) {
    case 'circle':
      return <circle cx="20" cy="20" r="10" fill={color} />
    case 'square':
      return <rect x="10" y="10" width="20" height="20" fill={color} />
    case 'diamond':
      return <path d="M20 6 L34 20 L20 34 L6 20 Z" fill={color} />
    case 'clover':
      return <><circle cx="20" cy="13" r="6" fill={color} /><circle cx="13" cy="22" r="6" fill={color} /><circle cx="27" cy="22" r="6" fill={color} /><rect x="18" y="22" width="4" height="10" fill={color} /></>
    case 'star4':
      return <path d="M20 4 L24 16 L36 20 L24 24 L20 36 L16 24 L4 20 L16 16 Z" fill={color} />
    case 'star8':
      return <path d="M20 3 L23 14 L34 8 L26 17 L37 20 L26 23 L34 32 L23 26 L20 37 L17 26 L6 32 L14 23 L3 20 L14 17 L6 8 L17 14 Z" fill={color} />
    default:
      return null
  }
}

function TurnLabel({ game }: { game: QwirkleState }) {
  const index = game.phase === 'over' ? (game.winners[0] ?? 0) : game.current
  return (
    <span className="bgc:inline-flex bgc:items-center bgc:gap-2">
      <Pawn color={game.pawn[index]!} />
      {statusText(game)}
    </span>
  )
}

function Pawn({ color }: { color: string }) {
  return <i aria-hidden className="bgc:inline-block bgc:h-4 bgc:w-4 bgc:shrink-0 bgc:rounded-full bgc:border-2 bgc:border-cream/70" style={{ background: color }} />
}
