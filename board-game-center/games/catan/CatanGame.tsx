import { catanManual } from './manual'
import { useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import {
  acceptTrade,
  bankRate,
  bankTrade,
  buildCity,
  buildRoad,
  buildSettlement,
  buyDevelopment,
  createCatan,
  declineTrade,
  devLabel,
  discardResources,
  emptyPile,
  endTurn,
  harborLabel,
  legalCityVertices,
  legalRoadEdges,
  legalSetupRoads,
  legalSetupSettlements,
  legalSettlementVertices,
  moveRobber,
  offerTrade,
  pileTotal,
  placeFreeRoad,
  placeSetupRoad,
  placeSetupSettlement,
  playKnight,
  playMonopoly,
  playRoadBuilding,
  playYearOfPlenty,
  playableDevCards,
  resourceLabel,
  robberVictims,
  rollDice,
  scoreBreakdown,
  statusText,
  totalScore,
  visibleScore,
  RESOURCES,
  type Action,
  type CatanState,
  type DevCard,
  type Pile,
  type Resource,
} from './logic'

const info = gameById('catan')
const TERRAIN: Record<string, string> = {
  lumber: '#2f7d3a',
  brick: '#c45a3c',
  wool: '#8fbf63',
  grain: '#e4b15a',
  ore: '#8d9098',
  desert: '#e6d3a3',
}

export function CatanGame() {
  const [count, setCount] = useState(3)
  const [names, setNames] = useState(['Red', 'Blue', 'White', 'Orange'])
  const [game, setGame] = useState<CatanState | null>(null)
  const [dealId, setDealId] = useState(0)

  function start(nextCount = count) {
    const chosen = names.slice(0, nextCount).map((name, index) => name.trim() || `Player ${index + 1}`)
    setCount(nextCount)
    setGame(createCatan(chosen))
    setDealId((id) => id + 1)
  }

  return (
    <GameShell title={info.title} kicker="2–4 players" status={game ? statusText(game) : 'Choose a table'} manual={catanManual} onRestart={() => game && start()}>
      {!game ? (
        <Setup count={count} names={names} onCount={setCount} onName={(index, value) => setNames(names.map((name, i) => (i === index ? value : name)))} onStart={() => start()} />
      ) : (
        <Seat key={`${dealId}-${game.serial}`} game={game} onGame={setGame} />
      )}
    </GameShell>
  )
}

function Seat({ game, onGame }: { game: CatanState; onGame: (game: CatanState) => void }) {
  const [open, setOpen] = useState(false)
  if (!open) {
    const person = game.players[game.viewer]!
    return (
      <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6 bgc:text-center">
        <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">Pass the device</p>
        <h2 className="bgc:mt-2 bgc:font-display bgc:text-4xl">{person.name}</h2>
        <p className="bgc:mt-3 bgc:text-cream-dim">{game.notice}</p>
        <Button className="bgc:mt-6" onClick={() => setOpen(true)}>
          I’m {person.name} — show my hand
        </Button>
      </div>
    )
  }
  return <Table game={game} onGame={onGame} />
}

function Table({ game, onGame }: { game: CatanState; onGame: (game: CatanState) => void }) {
  const [hint, setHint] = useState<string | null>(null)
  const [mode, setMode] = useState<'road' | 'settlement' | 'city'>('road')
  const [robberHex, setRobberHex] = useState<number | null>(null)
  const [discard, setDiscard] = useState<Pile>(emptyPile())
  const [give, setGive] = useState<Pile>(emptyPile())
  const [want, setWant] = useState<Pile>(emptyPile())
  const [bankGive, setBankGive] = useState<Resource>('lumber')
  const [bankGet, setBankGet] = useState<Resource>('brick')
  const [plenty, setPlenty] = useState<[Resource, Resource]>(['lumber', 'brick'])
  const [mono, setMono] = useState<Resource>('lumber')
  const me = game.players[game.viewer]!
  const mine = game.viewer === game.current

  function apply(result: Action) {
    if (result.ok === false) {
      setHint(result.reason)
      return
    }
    setHint(null)
    setRobberHex(null)
    onGame(result.state)
  }

  const roadTargets = game.phase === 'setup-road' ? legalSetupRoads(game) : legalRoadEdges(game)
  const settlementTargets = game.phase === 'setup-settlement' ? legalSetupSettlements(game) : mode === 'settlement' ? legalSettlementVertices(game) : []
  const cityTargets = mode === 'city' ? legalCityVertices(game) : []
  const discardNeed = game.discardQueue[0]?.need ?? 0

  function clickEdge(edgeId: number) {
    if (game.phase === 'setup-road') apply(placeSetupRoad(game, edgeId))
    else if (game.phase === 'free-roads') apply(placeFreeRoad(game, edgeId))
    else if (game.phase === 'action' && mode === 'road') apply(buildRoad(game, edgeId))
  }

  function clickVertex(vertexId: number) {
    if (game.phase === 'setup-settlement') apply(placeSetupSettlement(game, vertexId))
    else if (mode === 'settlement') apply(buildSettlement(game, vertexId))
    else if (mode === 'city') apply(buildCity(game, vertexId))
  }

  function clickHex(hexId: number) {
    if (game.phase !== 'robber' || !mine) return
    const victims = robberVictims(game, hexId)
    if (victims.length > 1) {
      setRobberHex(hexId)
      setHint('Choose who to steal from.')
      return
    }
    apply(moveRobber(game, hexId, null))
  }

  const offering = game.offer && game.viewer === game.offer.to

  return (
    <div className="bgc:grid bgc:items-start bgc:gap-6 bgc:lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="bgc:min-w-0">
        <div className="bgc:mb-3 bgc:flex bgc:flex-wrap bgc:gap-2">
          {game.players.map((player, index) => (
            <div key={player.name} className={cn('bgc:rounded-2xl bgc:border bgc:border-white/10 bgc:px-3 bgc:py-2 bgc:text-sm', index === game.current && 'bgc:border-brass/60')}>
              <p className="bgc:flex bgc:items-center bgc:gap-2 bgc:font-semibold">
                <i className="bgc:h-3 bgc:w-3 bgc:rounded-full bgc:border bgc:border-black/30" style={{ background: player.color }} />
                {player.name}
              </p>
              <p className="bgc:text-cream-dim">
                {index === game.viewer ? totalScore(game, index) : visibleScore(game, index)} pts · {pileTotal(player.resources)} cards · {player.knightsPlayed} knights
              </p>
            </div>
          ))}
        </div>
        <BoardView
          game={game}
          roads={roadTargets}
          settlements={settlementTargets}
          cities={cityTargets}
          onEdge={clickEdge}
          onVertex={clickVertex}
          onHex={clickHex}
        />
        <p className="bgc:mt-3 bgc:text-center bgc:text-sm bgc:text-cream-dim">{hint ?? game.notice}</p>
        <ul className="bgc:mx-auto bgc:mt-3 bgc:max-w-xl bgc:space-y-1 bgc:text-center bgc:text-xs bgc:text-cream-dim">
          {game.log.slice(-4).map((line, index) => (
            <li key={`${line}-${index}`}>{line}</li>
          ))}
        </ul>
      </div>
      <aside className="bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-4">
        {game.phase === 'over' ? (
          <h2 className="bgc:font-display bgc:text-3xl">{game.winner === null ? 'No winner' : `${game.players[game.winner]!.name} wins`}</h2>
        ) : offering ? (
          <TradeResponse game={game} onAccept={() => apply(acceptTrade(game))} onDecline={() => apply(declineTrade(game))} />
        ) : game.phase === 'discard' && game.viewer === game.discardQueue[0]?.player ? (
          <div>
            <h2 className="bgc:font-display bgc:text-2xl">Discard {discardNeed}</h2>
            <PileEditor value={discard} onChange={setDiscard} max={me.resources} />
            <Button className="bgc:mt-3 bgc:w-full" disabled={pileTotal(discard) !== discardNeed} onClick={() => apply(discardResources(game, discard))}>
              Discard {pileTotal(discard)} / {discardNeed}
            </Button>
          </div>
        ) : (
          <TurnPanel
            game={game}
            me={me}
            mine={mine}
            mode={mode}
            onMode={setMode}
            robberHex={robberHex}
            give={give}
            want={want}
            bankGive={bankGive}
            bankGet={bankGet}
            plenty={plenty}
            mono={mono}
            onGive={setGive}
            onWant={setWant}
            onBankGive={setBankGive}
            onBankGet={setBankGet}
            onPlenty={setPlenty}
            onMono={setMono}
            onApply={apply}
            onRob={setRobberHex}
          />
        )}
        <ScoreList game={game} viewer={game.viewer} />
      </aside>
    </div>
  )
}

function TurnPanel({
  game,
  me,
  mine,
  mode,
  onMode,
  robberHex,
  give,
  want,
  bankGive,
  bankGet,
  plenty,
  mono,
  onGive,
  onWant,
  onBankGive,
  onBankGet,
  onPlenty,
  onMono,
  onApply,
  onRob,
}: {
  game: CatanState
  me: CatanState['players'][number]
  mine: boolean
  mode: 'road' | 'settlement' | 'city'
  onMode: (mode: 'road' | 'settlement' | 'city') => void
  robberHex: number | null
  give: Pile
  want: Pile
  bankGive: Resource
  bankGet: Resource
  plenty: [Resource, Resource]
  mono: Resource
  onGive: (pile: Pile) => void
  onWant: (pile: Pile) => void
  onBankGive: (resource: Resource) => void
  onBankGet: (resource: Resource) => void
  onPlenty: (value: [Resource, Resource]) => void
  onMono: (resource: Resource) => void
  onApply: (result: Action) => void
  onRob: (hexId: number | null) => void
}) {
  const cards = playableDevCards(game)
  return (
    <div className="bgc:space-y-4">
      <div>
        <h2 className="bgc:font-display bgc:text-2xl">{me.name}</h2>
        <p className="bgc:text-sm bgc:text-cream-dim">{scoreBreakdown(game, game.viewer).total} victory points in your hand and on the board.</p>
      </div>
      {mine && game.phase === 'roll' ? <Button className="bgc:w-full" onClick={() => onApply(rollDice(game))}>Roll the dice</Button> : null}
      {game.dice ? <p className="bgc:text-sm">Dice {game.dice[0]} and {game.dice[1]}</p> : null}
      {mine && game.phase === 'robber' && robberHex !== null ? (
        <div className="bgc:flex bgc:flex-wrap bgc:gap-2">
          {robberVictims(game, robberHex).map((player) => (
            <Button key={player} size="sm" onClick={() => { onApply(moveRobber(game, robberHex, player)); onRob(null) }}>
              Steal from {game.players[player]!.name}
            </Button>
          ))}
        </div>
      ) : null}
      {mine && (game.phase === 'action' || game.phase === 'free-roads') ? (
        <div className="bgc:flex bgc:flex-wrap bgc:gap-2">
          {(['road', 'settlement', 'city'] as const).map((item) => (
            <button key={item} type="button" onClick={() => onMode(item)} className={cn('bgc:rounded-full bgc:px-3 bgc:py-1 bgc:text-sm bgc:capitalize', mode === item ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-white/10')}>
              {item}
            </button>
          ))}
        </div>
      ) : null}
      {mine && game.phase === 'action' ? (
        <>
          <Button variant="secondary" className="bgc:w-full" onClick={() => onApply(buyDevelopment(game))}>Buy development card</Button>
          <div className="bgc:space-y-2">
            {me.devCards.map((card) => (
              <DevRow key={card.id} card={card} cards={cards} game={game} plenty={plenty} mono={mono} onPlenty={onPlenty} onMono={onMono} onApply={onApply} />
            ))}
            {me.devCards.length === 0 ? <p className="bgc:text-sm bgc:text-cream-dim">No development cards.</p> : null}
          </div>
          <div>
            <p className="bgc:text-sm bgc:font-semibold">Bank · {bankRate(game, game.current, bankGive)}:1</p>
            <div className="bgc:mt-2 bgc:flex bgc:gap-2">
              <ResourceSelect value={bankGive} onChange={onBankGive} />
              <ResourceSelect value={bankGet} onChange={onBankGet} />
            </div>
            <Button className="bgc:mt-2 bgc:w-full" size="sm" variant="secondary" onClick={() => onApply(bankTrade(game, bankGive, bankGet))}>
              Trade with the bank
            </Button>
          </div>
          <div>
            <p className="bgc:text-sm bgc:font-semibold">Offer a trade</p>
            <p className="bgc:mt-1 bgc:text-xs bgc:text-cream-dim">You give</p>
            <PileEditor value={give} onChange={onGive} max={me.resources} />
            <p className="bgc:mt-2 bgc:text-xs bgc:text-cream-dim">You want</p>
            <PileEditor value={want} onChange={onWant} />
            <div className="bgc:mt-2 bgc:flex bgc:flex-wrap bgc:gap-2">
              {game.players.map((player, index) => index === game.current ? null : (
                <Button key={player.name} size="sm" variant="secondary" onClick={() => onApply(offerTrade(game, index, give, want))}>
                  Offer {player.name}
                </Button>
              ))}
            </div>
          </div>
          <Button className="bgc:w-full" onClick={() => onApply(endTurn(game))}>End turn</Button>
        </>
      ) : null}
      <Hand resources={me.resources} />
    </div>
  )
}

function DevRow({
  card,
  cards,
  game,
  plenty,
  mono,
  onPlenty,
  onMono,
  onApply,
}: {
  card: DevCard
  cards: DevCard[]
  game: CatanState
  plenty: [Resource, Resource]
  mono: Resource
  onPlenty: (value: [Resource, Resource]) => void
  onMono: (resource: Resource) => void
  onApply: (result: Action) => void
}) {
  const playable = cards.some((item) => item.id === card.id)
  return (
    <div className="bgc:rounded-2xl bgc:bg-white/5 bgc:p-2 bgc:text-sm">
      <p className="bgc:font-semibold">{devLabel(card.kind)}{card.boughtThisTurn ? ' · new' : ''}</p>
      {playable && card.kind === 'knight' ? <Button size="sm" className="bgc:mt-2" onClick={() => onApply(playKnight(game, card.id))}>Play knight</Button> : null}
      {playable && card.kind === 'road-building' ? <Button size="sm" className="bgc:mt-2" onClick={() => onApply(playRoadBuilding(game, card.id))}>Place two roads</Button> : null}
      {playable && card.kind === 'year-of-plenty' ? (
        <div className="bgc:mt-2 bgc:flex bgc:flex-wrap bgc:gap-2">
          <ResourceSelect value={plenty[0]} onChange={(resource) => onPlenty([resource, plenty[1]])} />
          <ResourceSelect value={plenty[1]} onChange={(resource) => onPlenty([plenty[0], resource])} />
          <Button size="sm" onClick={() => onApply(playYearOfPlenty(game, card.id, plenty[0], plenty[1]))}>Take</Button>
        </div>
      ) : null}
      {playable && card.kind === 'monopoly' ? (
        <div className="bgc:mt-2 bgc:flex bgc:gap-2">
          <ResourceSelect value={mono} onChange={onMono} />
          <Button size="sm" onClick={() => onApply(playMonopoly(game, card.id, mono))}>Call it</Button>
        </div>
      ) : null}
    </div>
  )
}

function TradeResponse({ game, onAccept, onDecline }: { game: CatanState; onAccept: () => void; onDecline: () => void }) {
  const offer = game.offer!
  return (
    <div>
      <h2 className="bgc:font-display bgc:text-2xl">Trade offer</h2>
      <p className="bgc:mt-2 bgc:text-sm bgc:text-cream-dim">{game.players[offer.from]!.name} gives {formatPile(offer.give)} and wants {formatPile(offer.want)}.</p>
      <div className="bgc:mt-3 bgc:flex bgc:gap-2">
        <Button onClick={onAccept}>Accept</Button>
        <Button variant="secondary" onClick={onDecline}>Decline</Button>
      </div>
    </div>
  )
}

function ScoreList({ game, viewer }: { game: CatanState; viewer: number }) {
  const score = scoreBreakdown(game, viewer)
  return (
    <dl className="bgc:mt-3 bgc:space-y-0.5 bgc:text-xs">
      {[
        ['Settlements', String(score.settlements)],
        ['Cities', String(score.cities)],
        ['Longest road', score.longest ? '2' : '—'],
        ['Largest army', score.army ? '2' : '—'],
        ['Hidden cards', String(score.cards)],
      ].map(([label, value]) => (
        <div key={label} className="bgc:flex bgc:items-baseline bgc:gap-3">
          <dt className="bgc:text-cream-dim">{label}</dt>
          <dd className="bgc:text-cream">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Hand({ resources }: { resources: Pile }) {
  return (
    <div className="bgc:flex bgc:flex-wrap bgc:gap-1">
      {RESOURCES.map((resource) => (
        <span key={resource} className="bgc:rounded-full bgc:bg-white/10 bgc:px-2 bgc:py-1 bgc:text-xs">
          {resourceLabel(resource)} {resources[resource]}
        </span>
      ))}
    </div>
  )
}

function PileEditor({ value, onChange, max }: { value: Pile; onChange: (pile: Pile) => void; max?: Pile }) {
  return (
    <div className="bgc:mt-2 bgc:space-y-1">
      {RESOURCES.map((resource) => (
        <div key={resource} className="bgc:flex bgc:items-center bgc:justify-between bgc:gap-2 bgc:text-sm">
          <span>{resourceLabel(resource)}</span>
          <span className="bgc:flex bgc:items-center bgc:gap-2">
            <button type="button" className="bgc:h-7 bgc:w-7 bgc:rounded-full bgc:bg-white/10" onClick={() => onChange({ ...value, [resource]: Math.max(0, value[resource] - 1) })}>-</button>
            {value[resource]}
            <button type="button" className="bgc:h-7 bgc:w-7 bgc:rounded-full bgc:bg-white/10" onClick={() => onChange({ ...value, [resource]: Math.min(max?.[resource] ?? 8, value[resource] + 1) })}>+</button>
          </span>
        </div>
      ))}
    </div>
  )
}

function ResourceSelect({ value, onChange }: { value: Resource; onChange: (resource: Resource) => void }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value as Resource)} className="bgc:rounded-xl bgc:bg-ink bgc:px-2 bgc:py-1 bgc:text-sm">
      {RESOURCES.map((resource) => (
        <option key={resource} value={resource}>{resourceLabel(resource)}</option>
      ))}
    </select>
  )
}

function formatPile(value: Pile): string {
  const parts = RESOURCES.filter((resource) => value[resource] > 0).map((resource) => `${value[resource]} ${resourceLabel(resource).toLowerCase()}`)
  return parts.join(', ') || 'nothing'
}

function BoardView({
  game,
  roads,
  settlements,
  cities,
  onEdge,
  onVertex,
  onHex,
}: {
  game: CatanState
  roads: number[]
  settlements: number[]
  cities: number[]
  onEdge: (edgeId: number) => void
  onVertex: (vertexId: number) => void
  onHex: (hexId: number) => void
}) {
  const cx = game.board.hexes.reduce((sum, hex) => sum + hex.x, 0) / game.board.hexes.length
  const cy = game.board.hexes.reduce((sum, hex) => sum + hex.y, 0) / game.board.hexes.length
  const harborMarks = game.board.harbors.map((harbor) => harborMark(harbor, cx, cy))
  const xs = [
    ...game.board.vertices.map((point) => point.x),
    ...harborMarks.flatMap((mark) => [mark.left, mark.right]),
  ]
  const ys = [
    ...game.board.vertices.map((point) => point.y),
    ...harborMarks.flatMap((mark) => [mark.top, mark.bottom]),
  ]
  const minX = Math.min(...xs) - 0.28
  const maxX = Math.max(...xs) + 0.28
  const minY = Math.min(...ys) - 0.28
  const maxY = Math.max(...ys) + 0.28
  const roadSet = new Set(roads)
  const settlementSet = new Set(settlements)
  const citySet = new Set(cities)
  return (
    <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} className="bgc:mx-auto bgc:w-full bgc:max-w-3xl bgc:rounded-3xl bgc:bg-[#143e5c]">
      {game.board.hexes.map((hex) => (
        <polygon
          key={hex.id}
          points={hex.vertexIds.map((id) => `${game.board.vertices[id]!.x},${game.board.vertices[id]!.y}`).join(' ')}
          fill={TERRAIN[hex.terrain]}
          stroke="#10211a"
          strokeWidth="0.06"
          className={game.phase === 'robber' ? 'bgc:cursor-pointer' : ''}
          onClick={() => onHex(hex.id)}
        />
      ))}
      {game.board.hexes.map((hex) => (
        <g key={`token-${hex.id}`} className="bgc:pointer-events-none">
          {hex.number ? (
            <>
              <circle cx={hex.x} cy={hex.y} r="0.34" fill="#f6f0e6" />
              <text x={hex.x} y={hex.y + 0.12} textAnchor="middle" fontSize="0.34" fontWeight="700" fill={hex.number === 6 || hex.number === 8 ? '#a32020' : '#10211a'}>
                {hex.number}
              </text>
            </>
          ) : null}
          {game.robber === hex.id ? <circle cx={hex.x} cy={hex.y + (hex.number ? 0.55 : 0)} r="0.22" fill="#1b2420" stroke="#e4b15a" strokeWidth="0.04" /> : null}
        </g>
      ))}
      {harborMarks.map((mark) => {
        const [startId, endId] = mark.harbor.vertexIds
        const start = game.board.vertices[startId]!
        const end = game.board.vertices[endId]!
        return (
          <g key={mark.harbor.id} className="bgc:pointer-events-none">
            <line x1={start.x} y1={start.y} x2={mark.harbor.x} y2={mark.harbor.y} stroke="#e4d3b0" strokeWidth="0.07" strokeLinecap="round" />
            <line x1={end.x} y1={end.y} x2={mark.harbor.x} y2={mark.harbor.y} stroke="#e4d3b0" strokeWidth="0.07" strokeLinecap="round" />
            <circle cx={mark.harbor.x} cy={mark.harbor.y} r="0.11" fill="#c4a46a" stroke="#f6f0e6" strokeWidth="0.03" />
            <text x={mark.x} y={mark.y} textAnchor={mark.anchor} fontSize="0.26" fontWeight="700" fill="#f6f0e6" stroke="#143e5c" strokeWidth="0.06" paintOrder="stroke">
              {mark.label}
            </text>
          </g>
        )
      })}
      {game.board.edges.map((edge) => {
        const [start, end] = edge.vertexIds
        const owner = game.roads[edge.id]
        return (
          <line
            key={edge.id}
            x1={game.board.vertices[start]!.x}
            y1={game.board.vertices[start]!.y}
            x2={game.board.vertices[end]!.x}
            y2={game.board.vertices[end]!.y}
            stroke={owner === null ? (roadSet.has(edge.id) ? '#e4b15a' : 'transparent') : game.players[owner]!.color}
            strokeWidth={roadSet.has(edge.id) ? 0.28 : 0.14}
            strokeLinecap="round"
            className={roadSet.has(edge.id) ? 'bgc:cursor-pointer' : ''}
            pointerEvents={roadSet.has(edge.id) ? 'auto' : 'none'}
            onClick={() => roadSet.has(edge.id) && onEdge(edge.id)}
          />
        )
      })}
      {game.board.vertices.map((vertex) => {
        const building = game.buildings[vertex.id]
        const target = settlementSet.has(vertex.id) || citySet.has(vertex.id)
        return (
          <g key={vertex.id} onClick={() => target && onVertex(vertex.id)} className={target ? 'bgc:cursor-pointer' : ''}>
            {target ? (
              <>
                <circle cx={vertex.x} cy={vertex.y} r="0.42" fill="transparent" />
                <circle cx={vertex.x} cy={vertex.y} r="0.24" fill="#e4b15a" fillOpacity="0.18" stroke="#f0d7a2" strokeWidth="0.035" />
              </>
            ) : null}
            {building ? (
              <circle
                cx={vertex.x}
                cy={vertex.y}
                r={building.kind === 'city' ? 0.2 : 0.15}
                fill={game.players[building.player]!.color}
                stroke="#241c16"
                strokeWidth="0.04"
              />
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}

function harborMark(harbor: CatanState['board']['harbors'][number], cx: number, cy: number) {
  const label = harborLabel(harbor.kind)
  const dx = harbor.x - cx
  const dy = harbor.y - cy
  const len = Math.hypot(dx, dy) || 1
  const anchor: 'start' | 'end' | 'middle' = dx > 0.35 ? 'start' : dx < -0.35 ? 'end' : 'middle'
  const x = harbor.x + (dx / len) * 0.48
  const y = harbor.y + (dy / len) * 0.48 + (Math.abs(dx) < 0.35 ? (dy < 0 ? -0.06 : 0.2) : 0.08)
  const width = Math.max(0.42, label.length * 0.145)
  const left = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2
  return { harbor, label, x, y, anchor, left, right: left + width, top: y - 0.24, bottom: y + 0.08 }
}

function Setup({
  count,
  names,
  onCount,
  onName,
  onStart,
}: {
  count: number
  names: string[]
  onCount: (count: number) => void
  onName: (index: number, value: string) => void
  onStart: () => void
}) {
  return (
    <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6">
      <h2 className="bgc:font-display bgc:text-4xl">Who’s settling?</h2>
      <p className="bgc:mt-2 bgc:text-sm bgc:text-cream-dim">Three or four is the full table. Two can play the same rules.</p>
      <div className="bgc:mt-5 bgc:flex bgc:gap-2">
        {[2, 3, 4].map((value) => (
          <button key={value} type="button" onClick={() => onCount(value)} className={cn('bgc:rounded-full bgc:px-4 bgc:py-2 bgc:text-sm bgc:font-semibold', count === value ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-white/10')}>
            {value} players
          </button>
        ))}
      </div>
      <div className="bgc:mt-5 bgc:space-y-3">
        {names.slice(0, count).map((name, index) => (
          <label key={index} className="bgc:block bgc:text-sm">
            <span className="bgc:mb-1 bgc:block bgc:text-cream-dim">Player {index + 1}</span>
            <input value={name} onChange={(event) => onName(index, event.target.value)} className="bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2 bgc:text-cream bgc:outline-none bgc:focus:ring-2 bgc:focus:ring-brass" />
          </label>
        ))}
      </div>
      <Button className="bgc:mt-6" onClick={onStart}>Lay out the island</Button>
    </div>
  )
}
