import { riskManual } from './manual'
import { useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import {
  attack,
  autoResolve,
  beginAttack,
  beginFortify,
  createRisk,
  endTurn,
  fortify,
  isSet,
  occupy,
  placeArmy,
  statusText,
  tradeCards,
  type Card,
  type RiskState,
} from './logic'
import { drawLinks, type DrawnLink } from './geometry'
import { classicMap, generateMap, neighborsOf, type MapData, type MapSize } from './map'

const info = gameById('risk')

export function RiskGame() {
  const [count, setCount] = useState(3)
  const [names, setNames] = useState(['Ada', 'Bea', 'Cam', 'Dee', 'Eli', 'Fay'])
  const [kind, setKind] = useState<'classic' | 'random'>('classic')
  const [size, setSize] = useState<MapSize>('medium')
  const [continents, setContinents] = useState(4)
  const [seed, setSeed] = useState(48291)
  const [game, setGame] = useState<RiskState | null>(null)
  const [dealId, setDealId] = useState(0)
  const preview = useMemo(() => (kind === 'random' ? generateMap(seed, size, continents) : classicMap), [kind, seed, size, continents])

  function start() {
    const chosen = names.slice(0, count).map((name, index) => name.trim() || `Player ${index + 1}`)
    setGame(createRisk(chosen, kind === 'classic' ? classicMap : generateMap(seed, size, continents)))
    setDealId((id) => id + 1)
  }

  return (
    <GameShell title={info.title} kicker="2–6 players" status={game ? statusText(game) : 'Choose a map'} manual={riskManual} onRestart={() => game && start()}>
      {!game ? (
        <div className="bgc:grid bgc:gap-4 bgc:lg:grid-cols-[minmax(0,1fr)_20rem]">
          <MapView map={preview} owner={{}} armies={{}} colors={[]} selected={null} onSelect={() => undefined} />
          <div className="bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-5">
            <h2 className="bgc:font-display bgc:text-3xl">The campaign</h2>
            <div className="bgc:mt-3 bgc:flex bgc:gap-2">
              {(['classic', 'random'] as const).map((value) => (
                <button key={value} type="button" onClick={() => setKind(value)} className={cn('bgc:rounded-full bgc:px-3 bgc:py-2 bgc:text-sm bgc:font-semibold', kind === value ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-white/10')}>
                  {value === 'classic' ? 'Classic World' : 'Random Map'}
                </button>
              ))}
            </div>
            {kind === 'random' ? (
              <div className="bgc:mt-4 bgc:space-y-3 bgc:text-sm">
                <label className="bgc:block">Size
                  <select value={size} onChange={(event) => setSize(event.target.value as MapSize)} className="bgc:mt-1 bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2">
                    <option value="small">Small, about 24</option>
                    <option value="medium">Medium, about 42</option>
                    <option value="large">Large, about 60</option>
                  </select>
                </label>
                <label className="bgc:block">Continents
                  <input type="number" min={3} max={8} value={continents} onChange={(event) => setContinents(Number(event.target.value))} className="bgc:mt-1 bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2" />
                </label>
                <label className="bgc:block">Seed
                  <input type="number" value={seed} onChange={(event) => setSeed(Number(event.target.value) || 1)} className="bgc:mt-1 bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2" />
                </label>
                <Button variant="secondary" onClick={() => setSeed(Math.floor(Math.random() * 1_000_000_000))}>Regenerate</Button>
                <p className="bgc:text-cream-dim">{preview.continents.length} continents. Seed {preview.seed}.</p>
              </div>
            ) : <p className="bgc:mt-3 bgc:text-sm bgc:text-cream-dim">Six continents and forty-two territories, drawn to the real coastlines. Alaska and Kamchatka meet off the edges of the map.</p>}
            <div className="bgc:mt-4 bgc:flex bgc:flex-wrap bgc:gap-2">
              {[2, 3, 4, 5, 6].map((value) => (
                <button key={value} type="button" onClick={() => setCount(value)} className={cn('bgc:rounded-full bgc:px-3 bgc:py-1 bgc:text-sm bgc:font-semibold', count === value ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-white/10')}>{value}</button>
              ))}
            </div>
            <div className="bgc:mt-3 bgc:space-y-2">
              {names.slice(0, count).map((name, index) => (
                <input key={index} value={name} onChange={(event) => setNames(names.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))} className="bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2" />
              ))}
            </div>
            <Button className="bgc:mt-4" onClick={start}>Start the war</Button>
          </div>
        </div>
      ) : (
        <Seat key={`${dealId}-${game.serial}`} game={game} onGame={setGame} />
      )}
    </GameShell>
  )
}

function Seat({ game, onGame }: { game: RiskState; onGame: (game: RiskState) => void }) {
  const [open, setOpen] = useState(game.phase === 'over')
  if (!open) {
    return (
      <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6 bgc:text-center">
        <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">Pass the device</p>
        <h2 className="bgc:mt-2 bgc:font-display bgc:text-4xl">{game.names[game.viewer]}</h2>
        <p className="bgc:mt-3 bgc:text-cream-dim">Cards stay hidden. The map does not.</p>
        <Button className="bgc:mt-6" onClick={() => setOpen(true)}>I’m {game.names[game.viewer]} — show my cards</Button>
      </div>
    )
  }
  return <Campaign game={game} onGame={onGame} />
}

function Campaign({ game, onGame }: { game: RiskState; onGame: (game: RiskState) => void }) {
  const [selected, setSelected] = useState<string | null>(null)
  const [target, setTarget] = useState<string | null>(null)
  const [amount, setAmount] = useState(1)
  const [chosen, setChosen] = useState<string[]>([])
  const [hint, setHint] = useState<string | null>(null)
  const mine = game.viewer === game.current && game.phase !== 'over'
  const hand = game.cards[game.viewer] ?? []

  function apply(result: { ok: true; state: RiskState } | { ok: false; reason: string }) {
    if (result.ok === false) {
      setHint(result.reason)
      return
    }
    setHint(null)
    if (result.state.phase !== game.phase) {
      setSelected(null)
      setTarget(null)
    }
    onGame(result.state)
  }

  function click(id: string) {
    if (!mine) return
    if (game.phase === 'setup' || game.phase === 'reinforce') {
      apply(placeArmy(game, id))
      return
    }
    if (game.phase === 'attack') {
      if (game.owner[id] === game.current && (game.armies[id] ?? 0) >= 2) {
        setSelected(id)
        setTarget(null)
        return
      }
      if (selected && neighborsOf(game.map, selected).includes(id) && game.owner[id] !== game.current) setTarget(id)
      return
    }
    if (game.phase === 'fortify') {
      if (!selected) {
        setSelected(id)
        return
      }
      setTarget(id)
      setAmount(1)
    }
  }

  return (
    <div className="bgc:grid bgc:gap-4 bgc:lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <MapView
          map={game.map}
          owner={game.owner}
          armies={game.armies}
          colors={game.colors}
          selected={selected}
          targets={attackTargets(game, selected)}
          onSelect={click}
        />
        <p className="bgc:mt-2 bgc:text-center bgc:text-sm bgc:text-cream-dim">
          {selected ? `${nameOf(game, selected)} · ${game.armies[selected] ?? 0} ${game.armies[selected] === 1 ? 'army' : 'armies'}` : 'Tap a territory to read its name.'}
        </p>
        {game.map.seed !== null ? <p className="bgc:mt-1 bgc:text-xs bgc:text-cream-dim">Map seed {game.map.seed}. {game.map.territories.length} territories.</p> : null}
      </div>
      <aside className="bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-4">
        <h3 className="bgc:font-display bgc:text-2xl">{game.names[game.current]}</h3>
        <p className="bgc:mt-1 bgc:text-sm bgc:text-cream-dim">{statusText(game)}</p>
        {game.lastRoll ? <p className="bgc:mt-2 bgc:text-sm">Attack {game.lastRoll.attack.join('-')} · Defense {game.lastRoll.defense.join('-')}</p> : null}
        {hint ? <p className="bgc:mt-2 bgc:text-sm bgc:text-blush">{hint}</p> : null}
        {game.phase === 'reinforce' || game.phase === 'setup' ? <p className="bgc:mt-3 bgc:text-sm">{game.phase === 'setup' ? `${game.reserve[game.current] ?? 0} still to place.` : `${game.toPlace} reinforcements. Click your territories.`}</p> : null}
        {mine && game.phase === 'reinforce' && game.toPlace === 0 ? <Button className="bgc:mt-3" onClick={() => apply(beginAttack(game))}>Start battle</Button> : null}
        {mine && game.phase === 'attack' ? (
          <div className="bgc:mt-3 bgc:flex bgc:flex-wrap bgc:gap-2">
            <p className="bgc:w-full bgc:text-sm bgc:text-cream-dim">{selected ? `${nameOf(game, selected)}${target ? ` → ${nameOf(game, target)}` : ' — choose a border to attack'}` : 'Choose a territory with two or more armies.'}</p>
            <Button disabled={!selected || !target} onClick={() => selected && target && apply(attack(game, selected, target))}>Roll</Button>
            <Button variant="secondary" disabled={!selected || !target} onClick={() => selected && target && apply(autoResolve(game, selected, target))}>Fight it out</Button>
            <Button variant="outline" onClick={() => apply(beginFortify(game))}>Fortify</Button>
          </div>
        ) : null}
        {mine && game.phase === 'occupy' && game.occupy ? (
          <div className="bgc:mt-3">
            <p className="bgc:text-sm">Move {game.occupy.min}–{game.occupy.max} armies in.</p>
            <input type="range" min={game.occupy.min} max={game.occupy.max} value={Math.min(Math.max(amount, game.occupy.min), game.occupy.max)} onChange={(event) => setAmount(Number(event.target.value))} className="bgc:mt-2 bgc:w-full" />
            <Button className="bgc:mt-2" onClick={() => apply(occupy(game, amount))}>Occupy with {Math.min(Math.max(amount, game.occupy.min), game.occupy.max)}</Button>
          </div>
        ) : null}
        {mine && game.phase === 'fortify' ? (
          <div className="bgc:mt-3 bgc:space-y-2">
            <p className="bgc:text-sm">{selected ? `From ${nameOf(game, selected)}` : 'Choose a territory to move from.'} {target ? `to ${nameOf(game, target)}` : ''}</p>
            {selected && target ? <input type="number" min={1} max={(game.armies[selected] ?? 1) - 1} value={amount} onChange={(event) => setAmount(Number(event.target.value))} className="bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2" /> : null}
            {selected && target ? <Button onClick={() => apply(fortify(game, selected, target, amount))}>Move {amount}</Button> : null}
            <Button variant="ghost" onClick={() => apply(endTurn(game))}>Skip fortify</Button>
          </div>
        ) : null}
        {mine && game.phase === 'attack' ? <Button variant="ghost" className="bgc:mt-2" onClick={() => apply(endTurn(game))}>End turn</Button> : null}
        <h4 className="bgc:mt-4 bgc:text-sm bgc:font-semibold bgc:uppercase bgc:tracking-wide bgc:text-brass">Your cards</h4>
        <ul className="bgc:mt-2 bgc:space-y-1">
          {hand.map((card) => (
            <li key={card.id}>
              <button type="button" onClick={() => setChosen((ids) => (ids.includes(card.id) ? ids.filter((id) => id !== card.id) : [...ids, card.id]).slice(-3))} className={cn('bgc:w-full bgc:rounded-xl bgc:px-2 bgc:py-1 bgc:text-left bgc:text-sm', chosen.includes(card.id) ? 'bgc:bg-brass bgc:text-ink' : 'bgc:bg-white/10')}>
                {label(card, game)}
              </button>
            </li>
          ))}
        </ul>
        {mine ? <Button className="bgc:mt-2" variant="secondary" disabled={!isSet(chosen.map((id) => hand.find((card) => card.id === id)!).filter(Boolean))} onClick={() => apply(tradeCards(game, chosen))}>Trade set</Button> : null}
        <ul className="bgc:mt-4 bgc:space-y-1 bgc:text-sm bgc:text-cream-dim">
          {game.names.map((name, index) => (
            <li key={name} className="bgc:flex bgc:items-center bgc:justify-between bgc:gap-2 bgc:text-cream">
              <span className="bgc:flex bgc:items-center bgc:gap-2">
                <i className="bgc:h-2.5 bgc:w-2.5 bgc:rounded-full bgc:border bgc:border-white/40" style={{ background: game.colors[index] }} />
                {name}
              </span>
              <span className="bgc:text-cream-dim">{game.cards[index]!.length} cards</span>
            </li>
          ))}
        </ul>
        <ul className="bgc:mt-3 bgc:space-y-1 bgc:text-xs bgc:text-cream-dim">
          {game.log.map((line) => <li key={line}>{line}</li>)}
        </ul>
      </aside>
    </div>
  )
}

const SHORT_NAME: Record<string, string> = {
  northwest: 'NW Territory',
  greenland: 'Greenland',
  westernus: 'Western US',
  easternus: 'Eastern US',
  central: 'Central Am.',
  venezuela: 'Venezuela',
  scandinavia: 'Scandinavia',
  britain: 'Britain',
  westerneu: 'W. Europe',
  northern: 'N. Europe',
  southern: 'S. Europe',
  nafrica: 'N. Africa',
  eastafrica: 'E. Africa',
  safrica: 'S. Africa',
  middleeast: 'Middle East',
  afghanistan: 'Afghanistan',
  indonesia: 'Indonesia',
  newguinea: 'New Guinea',
  waustralia: 'W. Australia',
  eaustralia: 'E. Australia',
  kamchatka: 'Kamchatka',
}

function nameOf(game: RiskState, id: string): string {
  return game.map.territories.find((territory) => territory.id === id)?.name ?? id
}

function label(card: Card, game: RiskState): string {
  if (card.kind === 'wild') return 'Wild'
  const territory = game.map.territories.find((item) => item.id === card.territoryId)
  return `${card.kind} · ${territory?.name ?? 'card'}`
}

function attackTargets(game: RiskState, selected: string | null): string[] {
  if (!selected) return []
  if (game.phase === 'attack') {
    if ((game.armies[selected] ?? 0) < 2 || game.owner[selected] !== game.current) return []
    return neighborsOf(game.map, selected).filter((id) => game.owner[id] !== game.current)
  }
  if (game.phase === 'fortify' && game.owner[selected] === game.current) {
    return neighborsOf(game.map, selected).filter((id) => game.owner[id] === game.current)
  }
  return []
}

function MapView({ map, owner, armies, colors, selected, targets = [], onSelect }: { map: MapData; owner: Record<string, number>; armies: Record<string, number>; colors: string[]; selected: string | null; targets?: string[]; onSelect: (id: string) => void }) {
  const [width, height] = map.viewBox
  const routes = useMemo(() => drawLinks(map), [map])
  const [hovered, setHovered] = useState<string[] | null>(null)
  const [pinned, setPinned] = useState<string[] | null>(null)
  const nameSize = map.territories.length > 45 ? 8 : 10
  const linked = new Set(hovered ?? pinned ?? [])
  const playing = Object.keys(armies).length > 0
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="bgc-board bgc:h-auto bgc:w-full bgc:rounded-3xl bgc:bg-[#14324a]">
      {routes.map((route) => (
        <SeaRoute key={`${route.a}-${route.b}`} route={route} active={linked.has(route.a) || selected === route.a || selected === route.b} onHover={setHovered} onPin={setPinned} />
      ))}
      {map.territories.map((territory) => {
        const player = owner[territory.id]
        const color = player === undefined ? (map.continents.find((continent) => continent.id === territory.continent)?.color ?? '#355') : colors[player] ?? '#888'
        const [x, y] = territory.label
        const caption = SHORT_NAME[territory.id] ?? territory.name
        const count = armies[territory.id]
        const pillWidth = Math.max(36, caption.length * 5.1 + 10)
        const aimed = targets.includes(territory.id) || linked.has(territory.id)
        const named = !playing || selected === territory.id || aimed
        return (
          <g key={territory.id} data-territory={territory.id} onClick={() => onSelect(territory.id)} className="bgc:cursor-pointer">
            <path d={territory.d} fill={color} stroke={selected === territory.id ? '#f6f0e6' : aimed ? '#e4b15a' : '#10211a'} strokeWidth={selected === territory.id || aimed ? 4 : 1.6} />
            <g className="bgc:pointer-events-none">
              {playing && count !== undefined ? (
                <>
                  <circle cx={x} cy={y} r={named ? 18 : 16} fill="#f6f0e6" stroke="#10211a" strokeWidth="1.5" opacity={0.96} />
                  <text x={x} y={y + 6} textAnchor="middle" fontSize="18" fontWeight="700" fill="#10211a">
                    {count}
                  </text>
                  {named ? (
                    <text x={x} y={y - 22} textAnchor="middle" fontSize={nameSize} fontWeight="700" fill="#f6f0e6" stroke="#10211a" strokeWidth="3" paintOrder="stroke">
                      {caption}
                    </text>
                  ) : null}
                </>
              ) : (
                <>
                  <rect x={x - pillWidth / 2} y={y - 12} width={pillWidth} height={18} rx={7} fill="#f6f0e6" opacity={0.94} />
                  <text x={x} y={y + 1} textAnchor="middle" fontSize={nameSize} fontWeight="600" fill="#10211a">
                    {caption}
                  </text>
                </>
              )}
            </g>
          </g>
        )
      })}
    </svg>
  )
}

function SeaRoute({ route, active, onHover, onPin }: { route: DrawnLink; active: boolean; onHover: Dispatch<SetStateAction<string[] | null>>; onPin: Dispatch<SetStateAction<string[] | null>> }) {
  if (route.wrap && route.west && route.east) {
    return (
      <g>
        <EdgePill marker={route.west} anchor="start" active={active} onHover={() => onHover([route.a, route.b])} onLeave={() => onHover(null)} onPin={() => onPin((current) => (current?.[0] === route.a ? null : [route.a, route.b]))} />
        <EdgePill marker={route.east} anchor="end" active={active} onHover={() => onHover([route.a, route.b])} onLeave={() => onHover(null)} onPin={() => onPin((current) => (current?.[0] === route.a ? null : [route.a, route.b]))} />
      </g>
    )
  }
  if (!route.curve) return null
  const { start, control, end } = route.curve
  return (
    <path
      d={`M${start[0]} ${start[1]} Q${control[0]} ${control[1]} ${end[0]} ${end[1]}`}
      fill="none"
      stroke="#8fd0cb"
      strokeWidth="2.25"
      strokeLinecap="round"
      opacity="0.9"
    />
  )
}

function EdgePill({ marker, anchor, active, onHover, onLeave, onPin }: { marker: { x: number; y: number; text: string }; anchor: 'start' | 'end'; active: boolean; onHover: () => void; onLeave: () => void; onPin: () => void }) {
  const width = marker.text.length * 8.2 + 22
  const x = anchor === 'start' ? marker.x : marker.x - width
  return (
    <g onPointerEnter={onHover} onPointerLeave={onLeave} onClick={(event) => { event.stopPropagation(); onPin() }} className="bgc:cursor-pointer">
      <rect x={x} y={marker.y - 16} width={width} height={32} rx={16} fill={active ? '#f0c56f' : '#e37b67'} stroke="#10211a" strokeWidth="1.5" />
      <text x={x + width / 2} y={marker.y + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="#10211a">
        {marker.text}
      </text>
    </g>
  )
}
