import { phase10Manual } from './manual'
import { useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import {
  canDrawFromDeck,
  canDrawFromDiscard,
  cardLabel,
  createPhase10,
  dealNextHand,
  discardCard,
  drawFromDeck,
  drawFromDiscard,
  endExhaustedHand,
  explainLay,
  handPoints,
  hitChoices,
  isDrawStuck,
  layPhase,
  PHASES,
  phaseDetail,
  phaseTitle,
  playHit,
  replaceWildCard,
  sortHand,
  SUITS,
  topDiscard,
  type Card,
  type Group,
  type Phase10State,
  type Suit,
} from './logic'

const info = gameById('phase-10')
const STRIPES = ['#e37b67', '#8fd0cb', '#e4b15a', '#c3b1f0']
const SUIT_INK: Record<Suit, string> = {
  red: '#c83c3c',
  yellow: '#a87408',
  blue: '#2c6cb5',
  green: '#1c7a4e',
}

export function Phase10Game() {
  const [count, setCount] = useState(2)
  const [names, setNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4'])
  const [game, setGame] = useState<Phase10State | null>(null)
  const [dealId, setDealId] = useState(0)

  function start(nextCount = count) {
    const chosen = names.slice(0, nextCount).map((name, index) => name.trim() || `Player ${index + 1}`)
    setCount(nextCount)
    setGame(createPhase10(chosen))
    setDealId((id) => id + 1)
  }

  const status = !game
    ? 'Choose a table'
    : game.match === 'gameEnd'
      ? 'Game over'
      : game.match === 'handEnd'
        ? `Hand ${game.hand} over`
        : `${game.players[game.current]!.name} · ${phaseTitle(game.players[game.current]!.phase)}`

  return (
    <GameShell title={info.title} kicker="2–4 players" status={status} manual={phase10Manual} onRestart={() => game && start()}>
      {!game ? (
        <Setup count={count} names={names} onCount={setCount} onName={(index, value) => setNames(names.map((name, i) => (i === index ? value : name)))} onStart={() => start()} />
      ) : game.match !== 'play' ? (
        <Summary game={game} onNext={() => setGame(dealNextHand(game))} onAgain={() => start()} />
      ) : (
        <HandSession key={`${dealId}-${game.serial}`} game={game} onGame={setGame} />
      )}
    </GameShell>
  )
}

function HandSession({ game, onGame }: { game: Phase10State; onGame: (game: Phase10State) => void }) {
  const phase = game.players[game.current]!.phase
  const [revealed, setRevealed] = useState(false)
  const [held, setHeld] = useState<string | null>(null)
  const [slots, setSlots] = useState<string[][]>(() => (PHASES[phase] ?? []).map(() => []))
  const [declaredValue, setDeclaredValue] = useState<Record<number, string>>({})
  const [declaredSuit, setDeclaredSuit] = useState<Record<number, Suit | ''>>({})
  const [hint, setHint] = useState<string | null>(null)
  const [prompt, setPrompt] = useState<string | null>(null)
  const liveHeld = game.players[game.current]!.hand.some((card) => card.id === held) ? held : null

  if (!revealed) return <PassScreen game={game} onReady={() => setRevealed(true)} />

  return (
    <Table
      game={game}
      held={liveHeld}
      slots={slots}
      declaredValue={declaredValue}
      declaredSuit={declaredSuit}
      hint={hint}
      prompt={prompt}
      onHold={setHeld}
      onHint={setHint}
      onSlots={setSlots}
      onDeclaredValue={setDeclaredValue}
      onDeclaredSuit={setDeclaredSuit}
      onPrompt={setPrompt}
      onGame={onGame}
    />
  )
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
      <h2 className="bgc:font-display bgc:text-4xl">Who’s sitting down?</h2>
      <p className="bgc:mt-2 bgc:text-sm bgc:text-cream-dim">Phase 10 deals ten cards no matter how many of you there are.</p>
      <div className="bgc:mt-5 bgc:flex bgc:gap-2">
        {[2, 3, 4].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => onCount(value)}
            className={cn('bgc:rounded-full bgc:px-4 bgc:py-2 bgc:text-sm bgc:font-semibold', count === value ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-white/10')}
          >
            {value} players
          </button>
        ))}
      </div>
      <div className="bgc:mt-5 bgc:space-y-3">
        {names.slice(0, count).map((name, index) => (
          <label key={index} className="bgc:block bgc:text-sm">
            <span className="bgc:mb-1 bgc:block bgc:text-cream-dim">Player {index + 1}</span>
            <input
              value={name}
              onChange={(event) => onName(index, event.target.value)}
              className="bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2 bgc:text-cream bgc:outline-none bgc:focus:ring-2 bgc:focus:ring-brass"
            />
          </label>
        ))}
      </div>
      <Button className="bgc:mt-6" onClick={onStart}>
        Deal the first hand
      </Button>
    </div>
  )
}

function PassScreen({ game, onReady }: { game: Phase10State; onReady: () => void }) {
  const person = game.players[game.current]!
  return (
    <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6 bgc:text-center">
      <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">Pass the device</p>
      <h2 className="bgc:mt-2 bgc:font-display bgc:text-4xl">{person.name}</h2>
      <p className="bgc:mt-2 bgc:text-cream-dim">
        {phaseTitle(person.phase)} · {phaseDetail(person.phase)}
      </p>
      <p className="bgc:mt-4 bgc:text-sm bgc:text-cream-dim">{game.notice}</p>
      <Button className="bgc:mt-6" onClick={onReady}>
        I’m {person.name} — show my hand
      </Button>
    </div>
  )
}

function Summary({ game, onNext, onAgain }: { game: Phase10State; onNext: () => void; onAgain: () => void }) {
  return (
    <div className="bgc:mx-auto bgc:max-w-2xl bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6">
      <h2 className="bgc:font-display bgc:text-4xl">{game.match === 'gameEnd' ? 'Table cleared' : 'Hand over'}</h2>
      <p className="bgc:mt-2 bgc:text-cream-dim">{game.notice}</p>
      <div className="bgc:mt-4 bgc:overflow-x-auto">
        <table className="bgc:w-full bgc:text-left bgc:text-sm">
          <thead className="bgc:text-cream-dim">
            <tr>
              <th className="bgc:py-2">Player</th>
              <th>Added</th>
              <th>Phase</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {game.summary?.rows.map((row) => (
              <tr key={row.playerId} className="bgc:border-t bgc:border-white/10">
                <td className="bgc:py-2">{row.name}</td>
                <td>+{row.added}</td>
                <td>{row.advanced ? `${phaseTitle(row.phaseBefore)} → ${phaseTitle(row.phaseAfter)}` : `Stays on ${phaseTitle(row.phaseBefore)}`}</td>
                <td>{game.players.find((person) => person.id === row.playerId)?.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="bgc:mt-6">
        {game.match === 'handEnd' ? <Button onClick={onNext}>Deal the next hand</Button> : <Button onClick={onAgain}>Play again</Button>}
      </div>
    </div>
  )
}

function Table({
  game,
  held,
  slots,
  declaredValue,
  declaredSuit,
  hint,
  prompt,
  onHold,
  onHint,
  onSlots,
  onDeclaredValue,
  onDeclaredSuit,
  onPrompt,
  onGame,
}: {
  game: Phase10State
  held: string | null
  slots: string[][]
  declaredValue: Record<number, string>
  declaredSuit: Record<number, Suit | ''>
  hint: string | null
  prompt: string | null
  onHold: (id: string | null) => void
  onHint: (hint: string | null) => void
  onSlots: (slots: string[][]) => void
  onDeclaredValue: (value: Record<number, string>) => void
  onDeclaredSuit: (value: Record<number, Suit | ''>) => void
  onPrompt: (groupId: string | null) => void
  onGame: (game: Phase10State) => void
}) {
  const person = game.players[game.current]!
  const requirements = PHASES[person.phase] ?? []
  const placed = new Set(slots.flat())
  const hand = sortHand(person.hand).filter((card) => !placed.has(card.id))
  const heldCard = person.hand.find((card) => card.id === held) ?? null
  const selections = slots.map((cardIds, index) => ({
    cardIds,
    declaredValue: declaredValue[index] ? Number(declaredValue[index]) : undefined,
    declaredSuit: declaredSuit[index] || undefined,
  }))
  const layError = person.laidThisHand || game.stage !== 'play' ? 'Draw before you lay.' : explainLay(game, selections)
  const top = topDiscard(game)

  function addToSlot(index: number) {
    if (!heldCard) return
    if (heldCard.type === 'skip') {
      onHint('Skip cards can only be discarded.')
      return
    }
    if (slots.some((ids) => ids.includes(heldCard.id))) return
    onSlots(slots.map((ids, slotIndex) => (slotIndex === index ? [...ids, heldCard.id] : ids)))
    onHold(null)
    onHint(null)
  }

  function hitGroup(groupId: string, end?: 'low' | 'high') {
    if (!held) return
    const choice = hitChoices(game, held).find((item) => item.groupId === groupId)
    if (!choice?.canAdd) {
      onHint('That card does not fit on this phase.')
      return
    }
    if (!end && choice.runEnds.length > 1) {
      onPrompt(groupId)
      return
    }
    onGame(playHit(game, held, groupId, end ?? choice.runEnds[0]))
    onHold(null)
    onPrompt(null)
    onHint(null)
  }

  return (
    <div className="bgc:space-y-4">
      <div className="bgc:grid bgc:gap-2 bgc:sm:grid-cols-2 bgc:lg:grid-cols-4">
        {game.players.map((player) => (
          <div key={player.id} className="bgc:rounded-2xl bgc:border bgc:border-white/10 bgc:bg-parlor/70 bgc:p-3" style={{ borderTopColor: STRIPES[player.id], borderTopWidth: 4 }}>
            <div className="bgc:flex bgc:items-center bgc:justify-between bgc:gap-2">
              <p className="bgc:font-semibold">{player.name}</p>
              <span className="bgc:text-xs bgc:text-cream-dim">{player.hand.length} cards</span>
            </div>
            <p className="bgc:text-sm bgc:text-cream-dim">
              {phaseTitle(player.phase)} · {player.score} pts
            </p>
            <p className="bgc:text-xs bgc:text-cream-dim">{phaseDetail(player.phase)}</p>
            {player.id === person.id ? <p className="bgc:mt-1 bgc:text-xs bgc:font-semibold bgc:text-brass">Your turn</p> : null}
          </div>
        ))}
      </div>

      <div className="bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/50 bgc:p-4">
        <div className="bgc:flex bgc:flex-wrap bgc:items-end bgc:gap-4">
          <button
            type="button"
            onClick={() => {
              if (!canDrawFromDeck(game)) {
                onHint('The deck has nothing left to draw.')
                return
              }
              onGame(drawFromDeck(game))
              onHint(null)
            }}
            className="bgc:flex bgc:h-28 bgc:w-20 bgc:flex-col bgc:items-center bgc:justify-center bgc:rounded-2xl bgc:bg-[#245c40] bgc:text-sm bgc:font-semibold bgc:shadow"
          >
            Deck
            <span className="bgc:text-xs bgc:font-normal bgc:text-cream-dim">{game.draw.length}</span>
          </button>
          <div>
            <span className="bgc:mb-1 bgc:block bgc:text-xs bgc:uppercase bgc:tracking-wide bgc:text-cream-dim">Discard</span>
            {top ? (
              <PlayingCard
                card={top}
                onClick={() => {
                  if (game.stage === 'draw') {
                    if (!canDrawFromDiscard(game)) {
                      onHint('You cannot pick up a Skip.')
                      return
                    }
                    onGame(drawFromDiscard(game))
                    onHint(null)
                    return
                  }
                  if (held) {
                    onGame(discardCard(game, held))
                    onHold(null)
                    onHint(null)
                  } else onHint('Choose a card to discard.')
                }}
              />
            ) : (
              <span className="bgc:text-sm">Empty</span>
            )}
          </div>
          {isDrawStuck(game) ? (
            <Button variant="secondary" onClick={() => onGame(endExhaustedHand(game))}>
              No draw left — end hand
            </Button>
          ) : null}
        </div>
        <div className="bgc:mt-4 bgc:space-y-3">
          {game.players.map((player) =>
            player.groups.length ? (
              <div key={player.id}>
                <p className="bgc:text-xs bgc:uppercase bgc:tracking-wide bgc:text-cream-dim">{player.name} laid down</p>
                <div className="bgc:mt-2 bgc:flex bgc:flex-wrap bgc:gap-3">
                  {player.groups.map((group) => (
                    <GroupPile
                      key={group.id}
                      group={group}
                      held={held}
                      game={game}
                      prompted={prompt === group.id}
                      onGroup={() => hitGroup(group.id)}
                      onEnd={(end) => hitGroup(group.id, end)}
                      onWild={(wildId) => {
                        if (!held) return
                        onGame(replaceWildCard(game, held, group.id, wildId))
                        onHold(null)
                      }}
                    />
                  ))}
                </div>
              </div>
            ) : null,
          )}
        </div>
      </div>

      {game.stage === 'play' && !person.laidThisHand ? (
        <div className="bgc:rounded-3xl bgc:border bgc:border-dashed bgc:border-white/20 bgc:p-4">
          <div className="bgc:flex bgc:flex-wrap bgc:items-center bgc:justify-between bgc:gap-2">
            <h2 className="bgc:font-display bgc:text-2xl">Lay {phaseTitle(person.phase)}</h2>
            <Button disabled={layError !== null} onClick={() => layError === null && onGame(layPhase(game, selections))}>
              Lay it down
            </Button>
          </div>
          <p className="bgc:text-sm bgc:text-cream-dim">{phaseDetail(person.phase)}. Put cards into each part, in order for a run.</p>
          {slots.some((slot) => slot.length > 0) && layError ? <p className="bgc:mt-2 bgc:text-sm bgc:text-blush">{layError}</p> : null}
          <div className="bgc:mt-3 bgc:grid bgc:gap-3 bgc:md:grid-cols-2">
            {requirements.map((requirement, index) => (
              <div key={`${requirement.kind}-${index}`} className="bgc:rounded-2xl bgc:bg-white/5 bgc:p-3">
                <button type="button" onClick={() => addToSlot(index)} className="bgc:text-left bgc:text-sm bgc:font-semibold bgc:text-brass">
                  {requirement.kind === 'set' ? `Set of ${requirement.count}` : requirement.kind === 'run' ? `Run of ${requirement.count}` : `${requirement.count} of one color`}
                </button>
                <div className="bgc:mt-2 bgc:flex bgc:flex-wrap bgc:gap-2">
                  {slots[index]?.map((cardId, cardIndex) => {
                    const card = person.hand.find((item) => item.id === cardId)
                    if (!card) return null
                    return (
                      <div key={cardId} className="bgc:flex bgc:flex-col bgc:items-center bgc:gap-1">
                        <PlayingCard card={card} onClick={() => onSlots(slots.map((ids, slotIndex) => (slotIndex === index ? ids.filter((id) => id !== cardId) : ids)))} />
                        <div className="bgc:flex bgc:gap-1">
                          <button type="button" className="bgc:text-xs bgc:text-cream-dim" onClick={() => moveSlot(slots, index, cardIndex, -1, onSlots)} aria-label="Move earlier">
                            ←
                          </button>
                          <button type="button" className="bgc:text-xs bgc:text-cream-dim" onClick={() => moveSlot(slots, index, cardIndex, 1, onSlots)} aria-label="Move later">
                            →
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
                {requirement.kind === 'set' && slots[index]?.length && slots[index].every((id) => person.hand.find((card) => card.id === id)?.type === 'wild') ? (
                  <select className="bgc:mt-2 bgc:rounded-xl bgc:bg-ink bgc:px-2 bgc:py-1 bgc:text-sm" value={declaredValue[index] ?? ''} onChange={(event) => onDeclaredValue({ ...declaredValue, [index]: event.target.value })}>
                    <option value="">Wild number</option>
                    {Array.from({ length: 12 }, (_, value) => (
                      <option key={value + 1} value={value + 1}>
                        {value + 1}
                      </option>
                    ))}
                  </select>
                ) : null}
                {requirement.kind === 'color' && slots[index]?.length && slots[index].every((id) => person.hand.find((card) => card.id === id)?.type === 'wild') ? (
                  <select className="bgc:mt-2 bgc:rounded-xl bgc:bg-ink bgc:px-2 bgc:py-1 bgc:text-sm" value={declaredSuit[index] ?? ''} onChange={(event) => onDeclaredSuit({ ...declaredSuit, [index]: event.target.value as Suit | '' })}>
                    <option value="">Wild color</option>
                    {SUITS.map((suit) => (
                      <option key={suit} value={suit}>
                        {suit}
                      </option>
                    ))}
                  </select>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <div className="bgc:mb-2 bgc:flex bgc:flex-wrap bgc:items-center bgc:justify-between bgc:gap-2">
          <h2 className="bgc:font-display bgc:text-2xl">{person.name}’s hand</h2>
          <p className="bgc:text-sm bgc:text-cream-dim">{handPoints(person.hand)} points if the hand ended now</p>
        </div>
        <p className="bgc:mb-2 bgc:text-sm bgc:text-cream-dim">
          {game.stage === 'draw'
            ? 'Draw from the deck or take the discard.'
            : heldCard
              ? `Holding ${cardLabel(heldCard)}. Tap a phase, a slot, or the discard.`
              : person.laidThisHand
                ? 'Hit a laid phase, or discard to end the turn.'
                : 'Lay your phase if you have it, then discard.'}
        </p>
        {hint ? <p className="bgc:mb-2 bgc:text-sm bgc:text-blush">{hint}</p> : null}
        {prompt ? (
          <div className="bgc:mb-2 bgc:flex bgc:gap-2">
            <Button size="sm" onClick={() => hitGroup(prompt, 'low')}>Add to the low end</Button>
            <Button size="sm" variant="secondary" onClick={() => hitGroup(prompt, 'high')}>Add to the high end</Button>
          </div>
        ) : null}
        <div className="bgc:flex bgc:flex-wrap bgc:gap-2">
          {hand.map((card) => (
            <PlayingCard key={card.id} card={card} selected={held === card.id} onClick={() => onHold(held === card.id ? null : card.id)} />
          ))}
        </div>
      </div>
      <ul className="bgc:space-y-1 bgc:text-xs bgc:text-cream-dim">
        {game.log.slice(-4).map((line, index) => (
          <li key={`${line}-${index}`}>{line}</li>
        ))}
      </ul>
    </div>
  )
}

function moveSlot(slots: string[][], slotIndex: number, cardIndex: number, direction: -1 | 1, onSlots: (slots: string[][]) => void) {
  onSlots(
    slots.map((ids, index) => {
      if (index !== slotIndex) return ids
      const next = ids.slice()
      const target = cardIndex + direction
      if (target < 0 || target >= next.length) return ids
      const [card] = next.splice(cardIndex, 1)
      next.splice(target, 0, card!)
      return next
    }),
  )
}

function GroupPile({
  group,
  held,
  game,
  prompted,
  onGroup,
  onEnd,
  onWild,
}: {
  group: Group
  held: string | null
  game: Phase10State
  prompted: boolean
  onGroup: () => void
  onEnd: (end: 'low' | 'high') => void
  onWild: (wildId: string) => void
}) {
  const choice = held ? hitChoices(game, held).find((item) => item.groupId === group.id) : undefined
  return (
    <div className={cn('bgc:rounded-2xl bgc:bg-black/20 bgc:p-2', choice && 'bgc:ring-1 bgc:ring-brass')}>
      <button type="button" onClick={onGroup} className="bgc:mb-1 bgc:text-left bgc:text-[11px] bgc:uppercase bgc:tracking-wide bgc:text-cream-dim">
        {group.kind === 'set' ? `Set of ${group.setValue}` : group.kind === 'run' ? `${group.runSuit} run` : `${group.colorSuit}`}
      </button>
      <div className="bgc:flex bgc:flex-wrap bgc:gap-1">
        {group.cards.map((placed) => (
          <PlayingCard
            key={placed.card.id}
            card={placed.card}
            compact
            onClick={
              placed.card.type === 'wild' && choice?.replaceWildIds.includes(placed.card.id)
                ? () => onWild(placed.card.id)
                : onGroup
            }
          />
        ))}
      </div>
      {prompted ? (
        <div className="bgc:mt-2 bgc:flex bgc:gap-1">
          <button type="button" className="bgc:text-xs bgc:text-brass" onClick={() => onEnd('low')}>Low</button>
          <button type="button" className="bgc:text-xs bgc:text-brass" onClick={() => onEnd('high')}>High</button>
        </div>
      ) : null}
    </div>
  )
}

function PlayingCard({
  card,
  selected = false,
  compact = false,
  onClick,
}: {
  card: Card
  selected?: boolean
  compact?: boolean
  onClick?: () => void
}) {
  const wild = card.type === 'wild'
  const skip = card.type === 'skip'
  const style = card.type === 'number' ? { color: SUIT_INK[card.suit] } : undefined
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'bgc:flex bgc:flex-col bgc:justify-between bgc:rounded-xl bgc:border bgc:text-left bgc:shadow',
        compact ? 'bgc:h-16 bgc:w-11 bgc:p-1' : 'bgc:h-[4.7rem] bgc:w-12 bgc:p-1.5 bgc:sm:h-24 bgc:sm:w-16 bgc:sm:p-2',
        selected && 'bgc:-translate-y-1 bgc:ring-2 bgc:ring-brass',
        wild ? 'bgc:border-brass bgc:bg-[#2a2418] bgc:text-brass' : skip ? 'bgc:border-white/20 bgc:bg-[#2a2424] bgc:text-blush' : 'bgc:border-black/10 bgc:bg-cream',
      )}
    >
      <span className={cn('bgc:font-bold bgc:leading-none', compact ? 'bgc:text-sm' : 'bgc:text-lg bgc:sm:text-2xl')} style={style}>
        {card.type === 'number' ? card.value : wild ? 'W' : 'S'}
      </span>
      <span className="bgc:text-[9px] bgc:font-semibold bgc:uppercase" style={style}>
        {card.type === 'number' ? card.suit : wild ? 'Wild' : 'Skip'}
      </span>
    </button>
  )
}
