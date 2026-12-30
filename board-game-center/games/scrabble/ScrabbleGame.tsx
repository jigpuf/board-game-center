import { scrabbleManual } from './manual'
import { useEffect, useState, type PointerEvent } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { draggedThisGesture, startPieceDrag } from '../../lib/drag'
import { cn } from '../../lib/cn'
import { shuffle } from '../../lib/random'
import { gameById } from '../registry'
import {
  createScrabble,
  exchangeTiles,
  passTurn,
  playTiles,
  premiumAt,
  previewPlay,
  statusText,
  type Cell,
  type Dictionary,
  type Placement,
  type ScrabbleState,
  type Tile,
} from './logic'

const info = gameById('scrabble')

export function ScrabbleGame() {
  const [dict, setDict] = useState<Dictionary | null>(null)
  const [dictError, setDictError] = useState<string | null>(null)
  const [count, setCount] = useState(2)
  const [names, setNames] = useState(['Ada', 'Bea', 'Cam', 'Dee'])
  const [game, setGame] = useState<ScrabbleState | null>(null)
  const [dealId, setDealId] = useState(0)

  useEffect(() => {
    let live = true
    void import('./words').then((mod) => {
      if (!live) return
      const words = new Set(mod.WORD_TEXT.split('\n'))
      setDict({ has: (word) => words.has(word) })
    }).catch(() => {
      if (live) setDictError('The word list did not load.')
    })
    return () => {
      live = false
    }
  }, [])

  function start() {
    const chosen = names.slice(0, count).map((name, index) => name.trim() || `Player ${index + 1}`)
    setGame(createScrabble(chosen))
    setDealId((id) => id + 1)
  }

  return (
    <GameShell title={info.title} kicker="2–4 players" status={game ? statusText(game) : 'Set the table'} manual={scrabbleManual} onRestart={() => game && start()}>
      {!game ? (
        <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6">
          <h2 className="bgc:font-display bgc:text-4xl">Who’s spelling?</h2>
          <p className="bgc:mt-2 bgc:text-sm bgc:text-cream-dim">{dict ? 'The word list is ready.' : dictError ?? 'Opening the word list…'}</p>
          <div className="bgc:mt-4 bgc:flex bgc:gap-2">
            {[2, 3, 4].map((value) => (
              <button key={value} type="button" onClick={() => setCount(value)} className={cn('bgc:rounded-full bgc:px-4 bgc:py-2 bgc:text-sm bgc:font-semibold', count === value ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-white/10')}>
                {value}
              </button>
            ))}
          </div>
          <div className="bgc:mt-4 bgc:space-y-3">
            {names.slice(0, count).map((name, index) => (
              <input key={index} value={name} onChange={(event) => setNames(names.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))} className="bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2 bgc:outline-none bgc:focus:ring-2 bgc:focus:ring-brass" />
            ))}
          </div>
          <Button className="bgc:mt-6" onClick={start} disabled={!dict}>Deal the tiles</Button>
        </div>
      ) : dict ? (
        <Seat key={`${dealId}-${game.serial}`} game={game} dict={dict} onGame={setGame} />
      ) : (
        <p className="bgc:text-cream-dim">{dictError ?? 'Opening the word list…'}</p>
      )}
    </GameShell>
  )
}

function Seat({ game, dict, onGame }: { game: ScrabbleState; dict: Dictionary; onGame: (game: ScrabbleState) => void }) {
  const [open, setOpen] = useState(game.phase === 'over')
  if (!open) {
    return (
      <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6 bgc:text-center">
        <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">Pass the device</p>
        <h2 className="bgc:mt-2 bgc:font-display bgc:text-4xl">{game.names[game.viewer]}</h2>
        <p className="bgc:mt-3 bgc:text-cream-dim">{game.lastPlay || 'Your rack stays hidden.'}</p>
        <Button className="bgc:mt-6" onClick={() => setOpen(true)}>I’m {game.names[game.viewer]} — show my rack</Button>
      </div>
    )
  }
  return <Table game={game} dict={dict} onGame={onGame} />
}

function Table({ game, dict, onGame }: { game: ScrabbleState; dict: Dictionary; onGame: (game: ScrabbleState) => void }) {
  const [draft, setDraft] = useState<{ row: number; col: number; tile: Tile; blank?: string }[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [blankAt, setBlankAt] = useState<{ row: number; col: number; tile: Tile } | null>(null)
  const [exchange, setExchange] = useState<number[]>([])
  const [exchanging, setExchanging] = useState(false)
  const [hint, setHint] = useState<string | null>(null)
  const rack = game.racks[game.viewer] ?? []
  const held = new Set(draft.map((item) => item.tile.id))
  const loose = rack.filter((tile) => !held.has(tile.id))
  const mine = game.viewer === game.current && game.phase === 'play'
  const placements: Placement[] = draft.map((item) => ({ row: item.row, col: item.col, tileId: item.tile.id, blank: item.blank }))
  const preview = mine && placements.length > 0 ? previewPlay(game, placements, dict) : null

  function put(tile: Tile, row: number, col: number) {
    if (!mine || game.board[row]![col] || draft.some((item) => item.row === row && item.col === col)) return
    if (tile.letter === '') {
      setBlankAt({ row, col, tile })
      setSelected(null)
      return
    }
    setDraft((items) => [...items.filter((item) => item.tile.id !== tile.id), { row, col, tile }])
    setSelected(null)
    setHint(null)
  }

  function recall() {
    setDraft([])
    setSelected(null)
    setBlankAt(null)
  }

  function apply(result: { ok: true; state: ScrabbleState } | { ok: false; reason: string }) {
    if (result.ok === false) {
      setHint(result.reason)
      return
    }
    setDraft([])
    setExchange([])
    setExchanging(false)
    setHint(null)
    onGame(result.state)
  }

  return (
    <div className="bgc:grid bgc:gap-4 bgc:lg:grid-cols-[minmax(0,1fr)_16rem]">
      <div>
        <div className="bgc-board bgc:mx-auto bgc:grid bgc:w-full bgc:max-w-[42rem] bgc:gap-px bgc:rounded-xl bgc:bg-[#143d28] bgc:p-1" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>
          {game.board.map((row, rowIndex) => row.map((cell, colIndex) => {
            const pending = draft.find((item) => item.row === rowIndex && item.col === colIndex)
            return (
              <Square
                key={`${rowIndex}-${colIndex}`}
                cell={cell}
                pending={pending?.blank ?? pending?.tile.letter ?? null}
                fresh={Boolean(pending)}
                row={rowIndex}
                col={colIndex}
                onClick={() => {
                  if (pending) {
                    setDraft((items) => items.filter((item) => item.tile.id !== pending.tile.id))
                    return
                  }
                  const tile = loose.find((item) => item.id === selected)
                  if (tile) put(tile, rowIndex, colIndex)
                }}
              />
            )
          }))}
        </div>
        {blankAt ? (
          <div className="bgc:mx-auto bgc:mt-3 bgc:flex bgc:max-w-xl bgc:flex-wrap bgc:gap-1">
            {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((letter) => (
              <button key={letter} type="button" className="bgc:h-11 bgc:w-11 bgc:rounded-lg bgc:bg-cream bgc:text-sm bgc:font-bold bgc:text-ink" onClick={() => {
                setDraft((items) => [...items, { ...blankAt, blank: letter }])
                setBlankAt(null)
              }}>{letter}</button>
            ))}
          </div>
        ) : null}
        <div className="bgc:mx-auto bgc:mt-4 bgc:flex bgc:max-w-xl bgc:flex-wrap bgc:justify-center bgc:gap-2">
          {loose.map((tile) => (
            <RackTile
              key={tile.id}
              tile={tile}
              marked={exchanging ? exchange.includes(tile.id) : selected === tile.id}
              onDragStart={(event) => {
                if (exchanging || !mine) return
                const moving = tile
                startPieceDrag(event, (target) => {
                  const cell = target?.closest('[data-square]')
                  if (!cell) return
                  const [row, col] = (cell.getAttribute('data-square') ?? '').split(',').map(Number)
                  put(moving, row, col)
                })
              }}
              onClick={() => {
                if (draggedThisGesture() || !mine) return
                if (exchanging) {
                  setExchange((ids) => (ids.includes(tile.id) ? ids.filter((id) => id !== tile.id) : [...ids, tile.id]))
                  return
                }
                setSelected((current) => (current === tile.id ? null : tile.id))
              }}
            />
          ))}
        </div>
        <div className="bgc:mx-auto bgc:mt-4 bgc:grid bgc:max-w-xl bgc:grid-cols-3 bgc:gap-2 bgc:sm:flex bgc:sm:flex-wrap">
          <Button variant="secondary" disabled={!mine} onClick={() => onGame({ ...game, racks: game.racks.map((tiles, index) => (index === game.viewer ? shuffle(tiles, Math.random) : tiles)) })}>Shuffle</Button>
          <Button variant="secondary" disabled={draft.length === 0} onClick={recall}>Recall</Button>
          <Button disabled={!mine || placements.length === 0} onClick={() => apply(playTiles(game, placements, dict))}>Play{preview && preview.ok ? ` ${preview.points}` : ''}</Button>
          <Button variant="outline" disabled={!mine} onClick={() => { setExchanging((value) => !value); setExchange([]) }}>Exchange</Button>
          {exchanging ? <Button disabled={exchange.length === 0} onClick={() => apply(exchangeTiles(game, exchange))}>Swap {exchange.length}</Button> : null}
          <Button variant="ghost" disabled={!mine} onClick={() => apply(passTurn(game))}>Pass</Button>
        </div>
        {hint ? <p className="bgc:mt-3 bgc:text-sm bgc:text-blush">{hint}</p> : null}
        {preview && preview.ok === false ? <p className="bgc:mt-2 bgc:text-sm bgc:text-cream-dim">{preview.reason}</p> : null}
        {preview && preview.ok ? <p className="bgc:mt-2 bgc:text-sm bgc:text-cream-dim">{preview.words.join(', ')} for {preview.points}</p> : null}
      </div>
      <aside className="bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-4">
        <h3 className="bgc:font-display bgc:text-2xl">Scores</h3>
        <ul className="bgc:mt-3 bgc:space-y-2 bgc:text-sm">
          {game.names.map((name, index) => (
            <li key={name} className="bgc:flex bgc:justify-between"><span>{name}</span><span>{game.scores[index]}</span></li>
          ))}
        </ul>
        <p className="bgc:mt-4 bgc:text-sm bgc:text-cream-dim">{game.bag.length} tiles in the bag. {game.scoreless} scoreless turns.</p>
        <ul className="bgc:mt-3 bgc:space-y-1 bgc:text-sm bgc:text-cream-dim">
          {game.log.map((line) => <li key={line}>{line}</li>)}
        </ul>
      </aside>
    </div>
  )
}

function Square({ cell, pending, fresh, row, col, onClick }: { cell: Cell; pending: string | null; fresh: boolean; row: number; col: number; onClick: () => void }) {
  const premium = premiumAt(row, col)
  const letter = pending ?? cell?.letter ?? ''
  const tone = cell ? 'bgc:bg-cream bgc:text-ink' : fresh ? 'bgc:bg-[#f3e2b8] bgc:text-ink' : premium === 'tw' ? 'bgc:bg-[#e37b67]' : premium === 'dw' ? 'bgc:bg-[#e4b15a]' : premium === 'tl' ? 'bgc:bg-[#8fd0cb] bgc:text-ink' : premium === 'dl' ? 'bgc:bg-[#9db0ff] bgc:text-ink' : 'bgc:bg-[#1f6b45]'
  return (
    <button
      type="button"
      data-square={`${row},${col}`}
      onClick={() => {
        if (!draggedThisGesture()) onClick()
      }}
      className={cn('bgc:relative bgc:aspect-square bgc:min-h-0 bgc:rounded-[2px] bgc:text-[10px] bgc:font-bold bgc:sm:text-xs', tone)}
    >
      {letter ? letter : premium === 'tw' ? 'TW' : premium === 'dw' ? (row === 7 && col === 7 ? '★' : 'DW') : premium === 'tl' ? 'TL' : premium === 'dl' ? 'DL' : ''}
    </button>
  )
}

function RackTile({ tile, marked, onClick, onDragStart }: { tile: Tile; marked: boolean; onClick: () => void; onDragStart: (event: PointerEvent<HTMLButtonElement>) => void }) {
  return (
    <button
      type="button"
      onPointerDown={onDragStart}
      onClick={onClick}
      className={cn('bgc:flex bgc:h-12 bgc:min-h-11 bgc:w-11 bgc:touch-none bgc:flex-col bgc:items-center bgc:justify-center bgc:rounded-lg bgc:bg-cream bgc:font-bold bgc:text-ink', marked && 'bgc:ring-2 bgc:ring-brass')}
    >
      <span>{tile.letter || '?'}</span>
      <span className="bgc:text-[10px]">{tile.points}</span>
    </button>
  )
}
