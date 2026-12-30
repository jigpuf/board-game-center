import { useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import type { CardDef, Res } from './cards'
import {
  buildFromDiscard,
  canBuild,
  choose,
  createSeven,
  scoreOf,
  statusText,
  type Choice,
  type SevenState,
} from './logic'
import { sevenWondersManual } from './manual'

const info = gameById('seven-wonders')

const INK: Record<Res, string> = {
  wood: '#2f7d3a',
  stone: '#8d9098',
  ore: '#6a5344',
  clay: '#c45a3c',
  glass: '#8fd0cb',
  loom: '#e37b67',
  paper: '#e4b15a',
}

export function SevenWondersGame() {
  const [count, setCount] = useState(3)
  const [names, setNames] = useState(['Ada', 'Bea', 'Cam', 'Dee', 'Eli', 'Faye', 'Gil'])
  const [humans, setHumans] = useState(3)
  const [game, setGame] = useState<SevenState | null>(null)
  const [dealId, setDealId] = useState(0)

  function start() {
    const chosen = Array.from({ length: count }, (_, index) => names[index]?.trim() || (index < humans ? `Player ${index + 1}` : `Table ${index + 1}`))
    setGame(createSeven(chosen, chosen.map((_, index) => index < humans)))
    setDealId((id) => id + 1)
  }

  return (
    <GameShell title={info.title} kicker="3–7 players" status={game ? statusText(game) : 'Seat the cities'} manual={sevenWondersManual} onRestart={() => game && start()}>
      {!game ? (
        <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6">
          <h2 className="bgc:font-display bgc:text-4xl">Who’s building?</h2>
          <div className="bgc:mt-4 bgc:flex bgc:flex-wrap bgc:gap-2">
            {[3, 4, 5, 6, 7].map((value) => (
              <button key={value} type="button" onClick={() => { setCount(value); setHumans(Math.min(humans, value)) }} className={cn('bgc:rounded-full bgc:px-3 bgc:py-1 bgc:text-sm bgc:font-semibold', count === value ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-white/10')}>{value} cities</button>
            ))}
          </div>
          <label className="bgc:mt-4 bgc:block bgc:text-sm">People at the screen
            <input type="number" min={1} max={count} value={humans} onChange={(event) => setHumans(Math.max(1, Math.min(count, Number(event.target.value) || 1)))} className="bgc:mt-1 bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2" />
          </label>
          <div className="bgc:mt-4 bgc:space-y-2">
            {names.slice(0, humans).map((name, index) => (
              <input key={index} value={name} onChange={(event) => setNames(names.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))} className="bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2" />
            ))}
          </div>
          <Button className="bgc:mt-5" onClick={start}>Deal Age I</Button>
        </div>
      ) : (
        <Seat key={`${dealId}-${game.serial}`} game={game} onGame={setGame} />
      )}
    </GameShell>
  )
}

function Seat({ game, onGame }: { game: SevenState; onGame: (game: SevenState) => void }) {
  const [open, setOpen] = useState(game.phase === 'over')
  const person = game.seats[game.viewer]!
  if (!open && person.human) {
    return (
      <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6 bgc:text-center">
        <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">Pass the device</p>
        <h2 className="bgc:mt-2 bgc:font-display bgc:text-4xl">{person.name}</h2>
        <p className="bgc:mt-3 bgc:text-cream-dim">{game.log.at(-1)}</p>
        <Button className="bgc:mt-6" onClick={() => setOpen(true)}>I’m {person.name} — show my hand</Button>
      </div>
    )
  }
  return <City game={game} onGame={onGame} />
}

function City({ game, onGame }: { game: SevenState; onGame: (game: SevenState) => void }) {
  const [hint, setHint] = useState<string | null>(null)
  const player = game.phase === 'discard-build' ? (game.pendingDiscard[0] ?? game.chooser) : game.chooser
  const seat = game.seats[player]!
  const hand = game.hands[player] ?? []

  function apply(result: { ok: true; state: SevenState } | { ok: false; reason: string }) {
    if (result.ok === false) {
      setHint(result.reason)
      return
    }
    setHint(null)
    onGame(result.state)
  }

  function act(card: CardDef, action: Choice['action']) {
    apply(choose({ ...game, chooser: player, viewer: player }, { cardId: card.id, action }))
  }

  if (game.phase === 'over') return <ScoreTable game={game} />

  return (
    <div className="bgc:grid bgc:gap-4 bgc:lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div>
        <p className="bgc:text-sm bgc:text-cream-dim">{statusText(game)}</p>
        {game.phase === 'discard-build' ? (
          <div className="bgc:mt-3 bgc:grid bgc:gap-2">
            {game.discard.map((card) => (
              <CardRow key={card.id} card={card} playable onBuild={() => apply(buildFromDiscard(game, card.id))} />
            ))}
            <Button variant="ghost" onClick={() => apply(buildFromDiscard(game, null))}>Skip the discard</Button>
          </div>
        ) : (
          <div className="bgc:mt-3 bgc:grid bgc:gap-2">
            {hand.map((card) => {
              const check = canBuild(game, player, card)
              const note = check.ok === false ? check.reason : check.payment.coins > card.coins ? `Buy from neighbors for ${check.payment.coins - card.coins}` : 'Affordable'
              return (
                <CardRow
                  key={card.id}
                  card={card}
                  playable={check.ok}
                  note={note}
                  onBuild={() => act(card, 'build')}
                  onWonder={() => act(card, 'wonder')}
                  onDiscard={() => act(card, 'discard')}
                />
              )
            })}
          </div>
        )}
        {hint ? <p className="bgc:mt-3 bgc:text-sm bgc:text-blush">{hint}</p> : null}
      </div>
      <aside className="bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-4">
        <h2 className="bgc:font-display bgc:text-3xl">{seat.name}</h2>
        <p className="bgc:mt-1 bgc:text-sm bgc:text-cream-dim">{seat.wonder.name} {seat.side} · {seat.coins} coins · {seat.shields} shields</p>
        <p className="bgc:mt-2 bgc:text-sm">Wonder {seat.stages}/{seat.wonder.sides.find((item) => item.side === seat.side)?.stages.length}</p>
        <ul className="bgc:mt-3 bgc:flex bgc:flex-wrap bgc:gap-1">
          {seat.built.map((card) => (
            <li key={card.id} className="bgc:rounded-full bgc:bg-white/10 bgc:px-2 bgc:py-1 bgc:text-xs" title={card.name}>{card.name}</li>
          ))}
        </ul>
        <ul className="bgc:mt-4 bgc:space-y-1 bgc:text-sm bgc:text-cream-dim">
          {game.seats.map((item) => <li key={item.name}>{item.name} · {item.coins} coins · {item.shields} shields</li>)}
        </ul>
      </aside>
    </div>
  )
}

function CardRow({ card, playable, note, onBuild, onWonder, onDiscard }: { card: CardDef; playable: boolean; note?: string; onBuild?: () => void; onWonder?: () => void; onDiscard?: () => void }) {
  return (
    <article className={cn('bgc:rounded-2xl bgc:border bgc:p-3', playable ? 'bgc:border-brass bgc:bg-brass/10' : 'bgc:border-white/10 bgc:bg-white/5')}>
      <div className="bgc:flex bgc:items-start bgc:justify-between bgc:gap-3">
        <div>
          <h3 className="bgc:font-semibold">{card.name}</h3>
          <p className="bgc:mt-1 bgc:flex bgc:flex-wrap bgc:items-center bgc:gap-1 bgc:text-xs bgc:text-cream-dim">
            {card.cost.map((resource, index) => <ResourceIcon key={`${resource}-${index}`} resource={resource} />)}
            {card.coins > 0 ? <span>{card.coins} coins</span> : null}
            {card.cost.length === 0 && card.coins === 0 ? <span>Free</span> : null}
            <span>→</span>
            {card.give.map((resource, index) => <ResourceIcon key={`g-${resource}-${index}`} resource={resource} />)}
            {card.either.map((resource) => <ResourceIcon key={resource} resource={resource} />)}
            {card.vp ? <span>{card.vp} points</span> : null}
            {card.shields ? <span>{card.shields} shields</span> : null}
            {card.science ? <span>{card.science}</span> : null}
            {card.purse ? <span>+{card.purse} coins</span> : null}
            {card.guild ? <span>guild</span> : null}
          </p>
          {note ? <p className="bgc:mt-1 bgc:text-xs bgc:text-brass">{note}</p> : null}
        </div>
      </div>
      {onBuild ? (
        <div className="bgc:mt-2 bgc:grid bgc:grid-cols-3 bgc:gap-2">
          <Button size="sm" disabled={!playable} onClick={onBuild}>Build</Button>
          {onWonder ? <Button size="sm" variant="secondary" onClick={onWonder}>Wonder</Button> : null}
          {onDiscard ? <Button size="sm" variant="ghost" onClick={onDiscard}>Discard for 3</Button> : null}
        </div>
      ) : null}
    </article>
  )
}

function ScoreTable({ game }: { game: SevenState }) {
  const rows = game.seats.map((seat, index) => ({ seat, score: scoreOf(game, index) }))
  rows.sort((a, b) => b.score.total - a.score.total || b.score.treasury - a.score.treasury)
  const headers = ['City', 'Military', 'Coins', 'Wonders', 'Civilian', 'Trade', 'Guilds', 'Science', 'Total']
  return (
    <div className="bgc:overflow-x-auto bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-4">
      <h2 className="bgc:font-display bgc:text-3xl">Final scores</h2>
      <p className="bgc:mt-1 bgc:text-sm bgc:text-cream-dim">Ties break toward the larger treasury.</p>
      <table className="bgc:mt-4 bgc:w-full bgc:text-left bgc:text-sm">
        <thead>
          <tr>{headers.map((header) => <th key={header} className="bgc:px-2 bgc:py-2 bgc:text-cream-dim">{header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(({ seat, score }) => (
            <tr key={seat.name} className="bgc:border-t bgc:border-white/10">
              <td className="bgc:px-2 bgc:py-2">{seat.name}</td>
              <td className="bgc:px-2 bgc:py-2">{score.military}</td>
              <td className="bgc:px-2 bgc:py-2">{score.coins}</td>
              <td className="bgc:px-2 bgc:py-2">{score.wonder}</td>
              <td className="bgc:px-2 bgc:py-2">{score.civilian}</td>
              <td className="bgc:px-2 bgc:py-2">{score.commercial}</td>
              <td className="bgc:px-2 bgc:py-2">{score.guilds}</td>
              <td className="bgc:px-2 bgc:py-2">{score.science}</td>
              <td className="bgc:px-2 bgc:py-2 bgc:font-semibold">{score.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ResourceIcon({ resource }: { resource: Res }) {
  return <i aria-label={resource} title={resource} className="bgc:inline-block bgc:h-3 bgc:w-3 bgc:rounded-sm" style={{ background: INK[resource] }} />
}
