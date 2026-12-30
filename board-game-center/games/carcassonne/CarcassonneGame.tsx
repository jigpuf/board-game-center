import { useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { gameById } from '../registry'
import { carcassonneManual } from './manual'
import {
  cellKey,
  createCarcassonne,
  deployMeeple,
  followerLabel,
  legalCells,
  legalMeeples,
  placeTile,
  rotateCurrent,
  type CarcassonneState,
  type Placed,
} from './logic'
import type { OrientedTile } from './tiles'

const info = gameById('carcassonne')

export function CarcassonneGame() {
  const [count, setCount] = useState(2)
  const [names, setNames] = useState(['Ada', 'Bea', 'Cal', 'Dee', 'Eli'])
  const [game, setGame] = useState<CarcassonneState | null>(null)
  const [zoom, setZoom] = useState(1)

  return (
    <GameShell
      title={info.title}
      kicker={game ? `${game.players.length} players` : '2–5 players'}
      status={game ? (game.phase === 'over' ? 'Scored' : game.players[game.turn]!.name) : 'Choose players'}
      manual={carcassonneManual}
      onRestart={() => setGame(null)}
    >
      {!game ? (
        <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-5">
          <div className="bgc:flex bgc:flex-wrap bgc:gap-2">
            {[2, 3, 4, 5].map((value) => (
              <Button key={value} variant={count === value ? 'default' : 'outline'} onClick={() => setCount(value)}>
                {value}
              </Button>
            ))}
          </div>
          <div className="bgc:mt-4 bgc:space-y-2">
            {names.slice(0, count).map((name, index) => (
              <input key={index} value={name} onChange={(event) => setNames(names.map((item, i) => (i === index ? event.target.value : item)))} className="bgc:min-h-11 bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3" />
            ))}
          </div>
          <Button className="bgc:mt-4" onClick={() => setGame(createCarcassonne(names.slice(0, count)))}>Lay the start tile</Button>
        </div>
      ) : (
        <Table game={game} zoom={zoom} onZoom={setZoom} onGame={setGame} />
      )}
    </GameShell>
  )
}

function Scoreboard({ game }: { game: CarcassonneState }) {
  return (
    <div className="bgc:w-full bgc:space-y-2">
      <p className="bgc:text-sm bgc:text-cream-dim">{game.deck.length} tiles left</p>
      {game.players.map((player, index) => (
        <div key={player.name} className={`bgc:flex bgc:items-center bgc:justify-between bgc:gap-2 bgc:rounded-2xl bgc:px-3 bgc:py-2 ${index === game.turn && game.phase !== 'over' ? 'bgc:bg-white/10' : ''}`}>
          <span className="bgc:flex bgc:items-center bgc:gap-2">
            <i className="bgc:h-3 bgc:w-3 bgc:rounded-full" style={{ background: player.color }} />
            {player.name}
          </span>
          <span className="bgc:text-sm bgc:text-cream-dim">{player.meeples} meeples</span>
          <span className="bgc:font-display bgc:text-2xl">{player.score}</span>
        </div>
      ))}
      <p className="bgc:text-sm bgc:text-cream-dim">{game.note}</p>
    </div>
  )
}

function Table({ game, zoom, onZoom, onGame }: { game: CarcassonneState; zoom: number; onZoom: (zoom: number) => void; onGame: (game: CarcassonneState) => void }) {
  const spots = game.current && game.phase === 'place' ? legalCells(game.placed, game.current) : []
  const meeples = game.phase === 'meeple' ? legalMeeples(game) : []
  return (
    <div className="bgc:mx-auto bgc:flex bgc:w-fit bgc:max-w-full bgc:flex-col bgc:items-stretch bgc:gap-3">
      <div className="bgc:flex bgc:flex-col bgc:gap-3">
        <div className="bgc:flex bgc:flex-wrap bgc:items-center bgc:justify-center bgc:gap-3">
          {game.current ? (
            <button type="button" onClick={() => onGame(rotateCurrent(game))} className="bgc:rounded-2xl bgc:bg-white/5 bgc:p-2" aria-label="Rotate tile">
              <TileFace tile={game.current} size={96} />
            </button>
          ) : null}
          <div className="bgc:flex bgc:flex-wrap bgc:items-center bgc:gap-2">
            <Button className="bgc:min-h-11" onClick={() => onGame(rotateCurrent(game))} disabled={!game.current}>Rotate</Button>
            <Button variant="outline" onClick={() => onZoom(Math.max(0.7, zoom - 0.15))}>Smaller</Button>
            <Button variant="outline" onClick={() => onZoom(Math.min(1.5, zoom + 0.15))}>Larger</Button>
          </div>
        </div>
        {game.phase === 'meeple' ? (
          <div className="bgc:flex bgc:flex-wrap bgc:gap-2">
            {meeples.map((spot) => (
              <Button key={`${spot.kind}-${spot.index}`} onClick={() => onGame(deployMeeple(game, spot))}>
                {followerLabel(spot)}
              </Button>
            ))}
            <Button variant="outline" onClick={() => onGame(deployMeeple(game, null))}>Skip meeple</Button>
          </div>
        ) : null}
      </div>
      <Board game={game} zoom={zoom} spots={spots} onPlace={(x, y) => onGame(placeTile(game, x, y))} />
      <Scoreboard game={game} />
    </div>
  )
}

function Board({ game, zoom, spots, onPlace }: { game: CarcassonneState; zoom: number; spots: { x: number; y: number }[]; onPlace: (x: number, y: number) => void }) {
  const tiles = Object.values(game.placed)
  const xs = [...tiles.map((tile) => tile.x), ...spots.map((spot) => spot.x)]
  const ys = [...tiles.map((tile) => tile.y), ...spots.map((spot) => spot.y)]
  const minX = Math.min(...xs) - 1
  const minY = Math.min(...ys) - 1
  const maxX = Math.max(...xs) + 1
  const maxY = Math.max(...ys) + 1
  const size = Math.round(76 * zoom)
  return (
    <div className="bgc:max-h-[70vh] bgc:w-full bgc:overflow-auto bgc:rounded-2xl bgc:border bgc:border-white/10 bgc:bg-[#243028] bgc:p-3">
      <div className="bgc:relative" style={{ width: (maxX - minX + 1) * size, height: (maxY - minY + 1) * size }}>
        {spots.map((spot) => (
          <button
            key={cellKey(spot.x, spot.y)}
            type="button"
            aria-label={`Place at ${spot.x},${spot.y}`}
            onClick={() => onPlace(spot.x, spot.y)}
            className="bgc:absolute bgc:rounded-md bgc:border-2 bgc:border-dashed bgc:border-brass bgc:bg-brass/15"
            style={{ left: (spot.x - minX) * size + 4, top: (spot.y - minY) * size + 4, width: size - 8, height: size - 8 }}
          />
        ))}
        {tiles.map((tile) => (
          <div key={cellKey(tile.x, tile.y)} className="bgc:absolute" style={{ left: (tile.x - minX) * size + 2, top: (tile.y - minY) * size + 2 }}>
            <TileFace tile={tile.tile} size={size - 4} meeple={meepleColor(game, tile)} />
          </div>
        ))}
      </div>
    </div>
  )
}

function meepleColor(game: CarcassonneState, tile: Placed): string | null {
  if (!tile.meeple) return null
  return game.players[tile.meeple.player]!.color
}

export function TileFace({ tile, size, meeple }: { tile: OrientedTile; size: number; meeple?: string | null }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <rect width="100" height="100" rx="8" fill="#6f9a4a" />
      <rect x="3" y="3" width="94" height="94" rx="6" fill="#d7c49a" />
      {tile.cities.map((group, index) => (
        <path key={`c${index}`} d={cityPath(group)} fill={tile.pennant === index ? '#8d4b32' : '#6b5344'} stroke="#4a382c" strokeWidth="1.5" />
      ))}
      {tile.roads.map((group, index) => (
        <g key={`r${index}`}>
          <path d={roadPath(group)} stroke="#8a6a3a" strokeWidth="14" fill="none" strokeLinecap="round" />
          <path d={roadPath(group)} stroke="#f6f0e6" strokeWidth="9" fill="none" strokeLinecap="round" />
        </g>
      ))}
      {tile.monastery ? <path d="M50 26 L64 40 V60 H36 V40 Z" fill="#7d1f2b" stroke="#f6f0e6" strokeWidth="1.5" /> : null}
      {tile.pennant >= 0 ? <path d="M50 16 L60 24 L50 32 Z" fill="#e4b15a" stroke="#10211a" strokeWidth="1" /> : null}
      {meeple ? <circle cx="50" cy="50" r="7" fill={meeple} stroke="#10211a" strokeWidth="2" /> : null}
    </svg>
  )
}

function cityPath(group: number[]): string {
  const has = (edge: number) => group.includes(edge)
  if (group.length === 4) return 'M6 6 H94 V94 H6 Z'
  if (group.length === 1) {
    if (has(0)) return 'M18 6 H82 V28 H18 Z'
    if (has(1)) return 'M72 18 H94 V82 H72 Z'
    if (has(2)) return 'M18 72 H82 V94 H18 Z'
    return 'M6 18 H28 V82 H6 Z'
  }
  if (group.length === 2 && has(0) && has(2)) return 'M22 6 H78 V94 H22 Z'
  if (group.length === 2 && has(1) && has(3)) return 'M6 22 H94 V78 H6 Z'
  if (has(0) && has(1) && !has(2)) return 'M18 6 H94 V28 H50 V50 H28 V94 H6 V18 H18 Z'.replace('H28 V94 H6 V18', 'H28 V18')
  const corner = (a: number, b: number) => {
    if (a === 0 && b === 1) return 'M18 6 H94 V82 H72 V28 H18 Z'
    if (a === 1 && b === 2) return 'M72 18 H94 V94 H18 V72 H72 Z'
    if (a === 2 && b === 3) return 'M6 18 H28 V72 H82 V94 H6 Z'
    if (a === 0 && b === 3) return 'M6 6 H82 V28 H28 V82 H6 Z'
    return ''
  }
  const sorted = [...group].sort((a, b) => a - b)
  if (group.length === 2) return corner(sorted[0]!, sorted[1]!)
  if (group.length === 3) {
    const missing = [0, 1, 2, 3].find((edge) => !has(edge))!
    if (missing === 3) return 'M18 6 H94 V94 H18 V72 H72 V28 H18 Z'
    if (missing === 0) return 'M6 18 H28 V72 H72 V94 H6 V18 M28 18 H94 V72 H28 Z'
    if (missing === 1) return 'M6 6 H82 V28 H28 V72 H6 V6 M18 72 H82 V94 H18 Z'
    return 'M18 6 H94 V82 H72 V28 H18 V6 M6 18 H28 V82 H6 Z'
  }
  return ''
}

function roadPath(group: number[]): string {
  const point: Record<number, [number, number]> = { 0: [50, 0], 1: [100, 50], 2: [50, 100], 3: [0, 50] }
  return group.map((edge) => `M${point[edge]![0]} ${point[edge]![1]} L50 50`).join(' ')
}
