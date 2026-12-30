import { clueManual } from './manual'
import { useState, type ReactNode } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import { RoomIcon, SuspectIcon, WeaponIcon } from './icons'
import {
  BOARD_H,
  BOARD_W,
  PASSAGES,
  ROOMS,
  SUSPECTS,
  WEAPONS,
  accuse,
  acknowledgeShown,
  cardLabel,
  cellAt,
  createClue,
  endTurn,
  markNote,
  matchingCards,
  moveTo,
  passageFrom,
  rollDice,
  roomCells,
  roomLabel,
  showCard,
  statusText,
  suggest,
  suspectLabel,
  takePassage,
  weaponLabel,
  reachable,
  type Action,
  type Card,
  type ClueState,
  type Location,
  type Room,
  type Suspect,
  type Weapon,
} from './logic'

const info = gameById('clue')

const ROOM_FILL: Record<Room, string> = {
  study: '#5c4a78',
  hall: '#8a6844',
  lounge: '#8d4548',
  library: '#3d684c',
  billiard: '#2f665c',
  dining: '#8a5a38',
  conservatory: '#3f6d38',
  ballroom: '#7a6230',
  kitchen: '#9a6840',
}

const TOKEN: Record<Suspect, string> = {
  scarlet: '#d64545',
  mustard: '#e4b15a',
  white: '#f6f0e6',
  green: '#3d8a4a',
  peacock: '#4c8dff',
  plum: '#9a4d9a',
}

export function ClueGame() {
  const [count, setCount] = useState(3)
  const [names, setNames] = useState(['Ada', 'Bea', 'Cal', 'Dee', 'Eli', 'Faye'])
  const [game, setGame] = useState<ClueState | null>(null)
  const [dealId, setDealId] = useState(0)

  function start(nextCount = count) {
    const chosen = names.slice(0, nextCount).map((name, index) => name.trim() || `Player ${index + 1}`)
    setCount(nextCount)
    setGame(createClue(chosen))
    setDealId((id) => id + 1)
  }

  return (
    <GameShell title={info.title} kicker="3–6 players" status={game ? statusText(game) : 'Choose detectives'} manual={clueManual} onRestart={() => game && start()}>
      {!game ? (
        <Setup count={count} names={names} onCount={setCount} onName={(index, value) => setNames(names.map((name, i) => (i === index ? value : name)))} onStart={() => start()} />
      ) : (
        <Seat key={`${dealId}-${game.serial}`} game={game} onGame={setGame} />
      )}
    </GameShell>
  )
}

function Seat({ game, onGame }: { game: ClueState; onGame: (game: ClueState) => void }) {
  const [open, setOpen] = useState(false)
  if (!open) {
    const person = game.players[game.viewer]!
    return (
      <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6 bgc:text-center">
        <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">Pass the device</p>
        <h2 className="bgc:mt-2 bgc:font-display bgc:text-4xl">{person.name}</h2>
        <p className="bgc:mt-3 bgc:text-cream-dim">{game.notice}</p>
        <Button className="bgc:mt-6" onClick={() => setOpen(true)}>
          I’m {person.name} — show my cards
        </Button>
      </div>
    )
  }
  return <Case game={game} onGame={onGame} />
}

function Case({ game, onGame }: { game: ClueState; onGame: (game: ClueState) => void }) {
  const [hint, setHint] = useState<string | null>(null)
  const [suspect, setSuspect] = useState<Suspect>('scarlet')
  const [weapon, setWeapon] = useState<Weapon>('knife')
  const [accusing, setAccusing] = useState(false)
  const me = game.players[game.viewer]!
  const mine = game.viewer === game.current
  const here = game.tokens[me.suspect]
  const room = here.kind === 'room' ? here.room : null
  const spots = mine && game.phase === 'move' && game.rolled ? reachable(game) : []
  const canSuggest = mine && room !== null && (game.phase === 'suggest' || (game.phase === 'move' && !game.rolled && me.droppedIn))

  function apply(result: Action) {
    if (result.ok === false) {
      setHint(result.reason)
      return
    }
    setHint(null)
    onGame(result.state)
  }

  return (
    <div className="bgc:grid bgc:items-start bgc:gap-6 bgc:xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="bgc:min-w-0">
        <Mansion
          game={game}
          spots={spots}
          passage={mine ? passageFrom(game) : null}
          onMove={(location) => apply(moveTo(game, location))}
          onPassage={() => apply(takePassage(game))}
        />
        <p className="bgc:mt-3 bgc:text-center bgc:text-sm bgc:text-cream-dim">{hint ?? game.notice}</p>
        <ul className="bgc:mx-auto bgc:mt-2 bgc:max-w-xl bgc:space-y-1 bgc:text-center bgc:text-xs bgc:text-cream-dim">
          {game.log.slice(-4).map((line, index) => (
            <li key={`${line}-${index}`}>{line}</li>
          ))}
        </ul>
      </div>
      <aside className="bgc:space-y-4 bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-4">
        <div>
          <h2 className="bgc:font-display bgc:text-3xl">{me.name}</h2>
          <p className="bgc:text-sm bgc:text-cream-dim">{suspectLabel(me.suspect)}{me.eliminated ? ' · out of the case' : ''}</p>
        </div>
        {game.phase === 'over' ? (
          <div className="bgc:rounded-2xl bgc:bg-white/5 bgc:p-3 bgc:text-sm">
            <p className="bgc:font-semibold">{game.escaped ? 'The culprit escapes.' : `${game.players[game.winner!]!.name} solves it.`}</p>
            <p className="bgc:mt-2 bgc:text-cream-dim">
              {suspectLabel(game.envelope.suspect)}, the {weaponLabel(game.envelope.weapon)}, in the {roomLabel(game.envelope.room)}.
            </p>
          </div>
        ) : null}
        {game.phase === 'shown' && game.shown ? (
          <div className="bgc:rounded-2xl bgc:bg-white/5 bgc:p-3">
            <p className="bgc:text-sm bgc:text-cream-dim">{game.players[game.shown.by]!.name} privately shows you</p>
            <p className="bgc:mt-1 bgc:inline-flex bgc:items-center bgc:gap-2 bgc:font-display bgc:text-3xl">
              <CardIcon card={game.shown.card} className="bgc:h-8 bgc:w-8" />
              {cardLabel(game.shown.card)}
            </p>
            <Button className="bgc:mt-3" onClick={() => apply(acknowledgeShown(game))}>I’ve noted it</Button>
          </div>
        ) : null}
        {game.phase === 'disprove' && game.viewer === game.disprover ? (
          <div>
            <h3 className="bgc:font-semibold">Show one card</h3>
            <p className="bgc:mt-1 bgc:text-sm bgc:text-cream-dim">Only {game.players[game.current]!.name} will see which card you pick.</p>
            <div className="bgc:mt-3 bgc:flex bgc:flex-wrap bgc:gap-2">
              {matchingCards(game, game.viewer).map((card) => (
                <Button key={card} size="sm" onClick={() => apply(showCard(game, card))}>{cardLabel(card)}</Button>
              ))}
            </div>
          </div>
        ) : null}
        {mine && game.phase === 'move' && !game.rolled ? (
          <div className="bgc:flex bgc:flex-wrap bgc:gap-2">
            <Button onClick={() => apply(rollDice(game))}>Roll two dice</Button>
            {room && PASSAGES[room] ? <Button variant="secondary" onClick={() => apply(takePassage(game))}>Secret passage</Button> : null}
          </div>
        ) : null}
        {game.dice ? <p className="bgc:text-sm">Rolled {game.dice[0]} and {game.dice[1]} · {game.steps} steps</p> : null}
        {canSuggest ? (
          <Combo
            title={`Suggest the ${roomLabel(room!)}`}
            suspect={suspect}
            weapon={weapon}
            room={room!}
            lockRoom
            onSuspect={setSuspect}
            onWeapon={setWeapon}
            onGo={() => apply(suggest(game, suspect, weapon, room!))}
            action="Suggest"
          />
        ) : null}
        {mine && (game.phase === 'finish' || game.phase === 'suggest') ? (
          <Button variant="secondary" onClick={() => apply(endTurn(game))}>End the turn</Button>
        ) : null}
        {mine && (game.phase === 'move' || game.phase === 'suggest' || game.phase === 'finish') ? (
          <div>
            <button type="button" className="bgc:text-sm bgc:font-semibold bgc:text-blush" onClick={() => setAccusing((value) => !value)}>
              {accusing ? 'Hide accusation' : 'Make an accusation'}
            </button>
            {accusing ? (
              <Combo
                title="A wrong accusation eliminates you"
                suspect={suspect}
                weapon={weapon}
                room="study"
                onSuspect={setSuspect}
                onWeapon={setWeapon}
                onGo={() => undefined}
                action="Accuse"
                pickRoom
                roomValue="study"
                onPickRoom={(value) => apply(accuse(game, suspect, weapon, value))}
              />
            ) : null}
          </div>
        ) : null}
        <div>
          <h3 className="bgc:text-sm bgc:font-semibold">Your cards</h3>
          <div className="bgc:mt-2 bgc:flex bgc:flex-wrap bgc:gap-1">
            {me.hand.map((card) => (
              <span key={card} className="bgc:inline-flex bgc:items-center bgc:gap-1 bgc:rounded-full bgc:bg-cream bgc:px-2 bgc:py-1 bgc:text-xs bgc:font-semibold bgc:text-ink">
                <CardIcon card={card} className="bgc:h-3.5 bgc:w-3.5" />
                {cardLabel(card)}
              </span>
            ))}
          </div>
        </div>
        <Notepad notes={me.notes} onToggle={(card, next) => apply(markNote(game, card, next))} />
      </aside>
    </div>
  )
}

function Combo({
  title,
  suspect,
  weapon,
  room,
  lockRoom,
  pickRoom,
  roomValue,
  onSuspect,
  onWeapon,
  onGo,
  onPickRoom,
  action,
}: {
  title: string
  suspect: Suspect
  weapon: Weapon
  room: Room
  lockRoom?: boolean
  pickRoom?: boolean
  roomValue?: Room
  onSuspect: (value: Suspect) => void
  onWeapon: (value: Weapon) => void
  onGo: () => void
  onPickRoom?: (room: Room) => void
  action: string
}) {
  const [picked, setPicked] = useState<Room>(roomValue ?? room)
  return (
    <div className="bgc:rounded-2xl bgc:bg-white/5 bgc:p-3">
      <p className="bgc:text-sm bgc:font-semibold">{title}</p>
      <div className="bgc:mt-2 bgc:grid bgc:gap-2">
        <IconPick value={suspect} options={SUSPECTS.map((id) => ({ id, label: suspectLabel(id), icon: <SuspectIcon suspect={id} className="bgc:h-4 bgc:w-4" /> }))} onChange={(value) => onSuspect(value as Suspect)} />
        <IconPick value={weapon} options={WEAPONS.map((id) => ({ id, label: weaponLabel(id), icon: <WeaponIcon weapon={id} className="bgc:h-4 bgc:w-4" /> }))} onChange={(value) => onWeapon(value as Weapon)} />
        {lockRoom ? (
          <p className="bgc:inline-flex bgc:items-center bgc:gap-2 bgc:text-sm bgc:text-cream-dim">
            <RoomIcon room={room} className="bgc:h-4 bgc:w-4" />
            {roomLabel(room)}
          </p>
        ) : null}
        {pickRoom ? (
          <IconPick value={picked} options={ROOMS.map((id) => ({ id, label: roomLabel(id), icon: <RoomIcon room={id} className="bgc:h-4 bgc:w-4" /> }))} onChange={(value) => setPicked(value as Room)} />
        ) : null}
      </div>
      <Button className="bgc:mt-3" size="sm" onClick={() => (pickRoom && onPickRoom ? onPickRoom(picked) : onGo())}>{action}</Button>
    </div>
  )
}

function IconPick({ value, options, onChange }: { value: string; options: { id: string; label: string; icon: ReactNode }[]; onChange: (value: string) => void }) {
  return (
    <div className="bgc:flex bgc:flex-wrap bgc:gap-1">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          title={option.label}
          aria-label={option.label}
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn('bgc:inline-flex bgc:items-center bgc:gap-1 bgc:rounded-full bgc:px-2 bgc:py-1 bgc:text-xs', value === option.id ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-white/10')}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  )
}

function Notepad({ notes, onToggle }: { notes: Record<Card, NoteMark>; onToggle: (card: Card, note: 'unknown' | 'out') => void }) {
  const groups: { title: string; cards: Card[] }[] = [
    { title: 'People', cards: SUSPECTS.map((id) => `suspect:${id}` as Card) },
    { title: 'Weapons', cards: WEAPONS.map((id) => `weapon:${id}` as Card) },
    { title: 'Rooms', cards: ROOMS.map((id) => `room:${id}` as Card) },
  ]
  return (
    <div>
      <h3 className="bgc:text-sm bgc:font-semibold">Notepad</h3>
      <div className="bgc:mt-2 bgc:grid bgc:gap-3 bgc:sm:grid-cols-3 bgc:xl:grid-cols-1">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="bgc:text-xs bgc:uppercase bgc:tracking-wide bgc:text-cream-dim">{group.title}</p>
            <div className="bgc:mt-1 bgc:flex bgc:flex-wrap bgc:gap-1">
              {group.cards.map((card) => {
                const note = notes[card]
                return (
                  <button
                    key={card}
                    type="button"
                    onClick={() => note !== 'have' && note !== 'seen' && onToggle(card, note === 'out' ? 'unknown' : 'out')}
                    className={cn(
                      'bgc:inline-flex bgc:items-center bgc:gap-1 bgc:rounded-full bgc:px-2 bgc:py-1 bgc:text-xs',
                      note === 'have' && 'bgc:bg-brass bgc:text-ink',
                      note === 'seen' && 'bgc:bg-tide bgc:text-ink',
                      note === 'out' && 'bgc:bg-white/5 bgc:text-cream-dim bgc:line-through',
                      note === 'unknown' && 'bgc:bg-white/10',
                    )}
                  >
                    <CardIcon card={card} className="bgc:h-3.5 bgc:w-3.5" />
                    {cardLabel(card)}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

type NoteMark = 'unknown' | 'out' | 'have' | 'seen'

function Mansion({ game, spots, passage, onMove, onPassage }: { game: ClueState; spots: Location[]; passage: Room | null; onMove: (location: Location) => void; onPassage: () => void }) {
  const cells = Array.from({ length: BOARD_H * BOARD_W }, (_, index) => ({ x: index % BOARD_W, y: Math.floor(index / BOARD_W) }))
  return (
    <div className="bgc:mx-auto bgc:w-full bgc:overflow-auto">
    <div className="bgc-board bgc:relative bgc:mx-auto bgc:aspect-square bgc:w-full bgc:max-w-[63rem] bgc:overflow-hidden bgc:rounded-3xl bgc:bg-[#1a1714]">
      <div className="bgc:absolute bgc:inset-0 bgc:grid bgc:grid-cols-[repeat(23,minmax(0,1fr))] bgc:grid-rows-[repeat(23,minmax(0,1fr))]">
        {cells.map(({ x, y }) => {
          const kind = cellAt(x, y)
          const room = kind === '.' || kind === '#' ? null : kind
          const hall = kind === '.' && spots.some((spot) => spot.kind === 'hall' && spot.x === x && spot.y === y)
          const roomMove = room !== null && spots.some((spot) => spot.kind === 'room' && spot.room === room)
          const passageHere = room !== null && room === passage
          return (
            <button
              key={`${x}-${y}`}
              type="button"
              aria-label={room ? roomLabel(room) : kind === '.' ? `Hall ${x},${y}` : 'Wall'}
              onClick={() => {
                if (passageHere) onPassage()
                else if (hall) onMove({ kind: 'hall', x, y })
                else if (roomMove && room) onMove({ kind: 'room', room })
              }}
              className="bgc:relative"
              style={{ background: kind === '#' ? '#1a1714' : kind === '.' ? '#efe6d4' : ROOM_FILL[kind] }}
            >
              {hall || roomMove ? <span className="bgc:absolute bgc:inset-0 bgc:bg-brass/45" /> : null}
              {passageHere ? <span className="bgc:absolute bgc:inset-0 bgc:bg-tide/80" /> : null}
            </button>
          )
        })}
      </div>
      {ROOMS.map((room) => {
        const area = roomCells(room)
        const minX = Math.min(...area.map((cell) => cell.x))
        const maxX = Math.max(...area.map((cell) => cell.x))
        const minY = Math.min(...area.map((cell) => cell.y))
        const maxY = Math.max(...area.map((cell) => cell.y))
        const weapons = WEAPONS.filter((item) => game.weapons[item] === room)
        return (
          <div
            key={room}
            className="bgc:pointer-events-none bgc:absolute bgc:flex bgc:flex-col bgc:items-center bgc:justify-start bgc:px-0.5 bgc:pt-1 bgc:text-center bgc:text-cream"
            style={{ left: `${(minX / 23) * 100}%`, top: `${(minY / 23) * 100}%`, width: `${((maxX - minX + 1) / 23) * 100}%`, height: `${((maxY - minY + 1) / 23) * 100}%` }}
          >
            <RoomIcon room={room} className="bgc:h-3.5 bgc:w-3.5 bgc:sm:h-6 bgc:sm:w-6" />
            <p className="bgc:max-w-full bgc:text-[9px] bgc:font-semibold bgc:uppercase bgc:leading-tight bgc:tracking-wide bgc:sm:text-xs">{roomLabel(room)}</p>
            <span className="bgc:mt-0.5 bgc:flex bgc:gap-0.5">
              {weapons.map((item) => (
                <WeaponIcon key={item} weapon={item} className="bgc:h-3 bgc:w-3" />
              ))}
            </span>
          </div>
        )
      })}
      {SUSPECTS.map((suspect) => {
        const location = game.tokens[suspect]
        const style = pin(location, SUSPECTS.indexOf(suspect))
        return (
          <span
            key={suspect}
            className="bgc:pointer-events-none bgc:absolute bgc:z-10 bgc:h-3 bgc:w-3 bgc:-translate-x-1/2 bgc:-translate-y-1/2 bgc:rounded-full bgc:border bgc:border-black/50 bgc:sm:h-4 bgc:sm:w-4"
            style={{ ...style, background: TOKEN[suspect] }}
            title={suspectLabel(suspect)}
          />
        )
      })}
    </div>
    </div>
  )
}

function pin(location: Location, index: number): { left: string; top: string } {
  if (location.kind === 'hall') {
    return { left: `${((location.x + 0.5) / 23) * 100}%`, top: `${((location.y + 0.5) / 23) * 100}%` }
  }
  const area = roomCells(location.room)
  const x = area.reduce((sum, cell) => sum + cell.x, 0) / area.length
  const y = area.reduce((sum, cell) => sum + cell.y, 0) / area.length
  return {
    left: `${((x + 0.5 + ((index % 3) - 1) * 0.85) / 23) * 100}%`,
    top: `${((y + 1.4) / 23) * 100}%`,
  }
}

function CardIcon({ card, className }: { card: Card; className?: string }) {
  const [kind, id] = card.split(':') as [string, string]
  if (kind === 'suspect') return <SuspectIcon suspect={id as Suspect} className={className} />
  if (kind === 'weapon') return <WeaponIcon weapon={id as Weapon} className={className} />
  return <RoomIcon room={id as Room} className={className} />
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
      <h2 className="bgc:font-display bgc:text-4xl">Who’s investigating?</h2>
      <p className="bgc:mt-2 bgc:text-sm bgc:text-cream-dim">Miss Scarlet deals first. Extra cards go to the earlier seats.</p>
      <div className="bgc:mt-5 bgc:flex bgc:flex-wrap bgc:gap-2">
        {[3, 4, 5, 6].map((value) => (
          <button key={value} type="button" onClick={() => onCount(value)} className={cn('bgc:rounded-full bgc:px-4 bgc:py-2 bgc:text-sm bgc:font-semibold', count === value ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-white/10')}>
            {value}
          </button>
        ))}
      </div>
      <div className="bgc:mt-5 bgc:space-y-3">
        {names.slice(0, count).map((name, index) => (
          <label key={index} className="bgc:block bgc:text-sm">
            <span className="bgc:mb-1 bgc:block bgc:text-cream-dim">Player {index + 1}</span>
            <input value={name} onChange={(event) => onName(index, event.target.value)} className="bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2 bgc:outline-none bgc:focus:ring-2 bgc:focus:ring-brass" />
          </label>
        ))}
      </div>
      <Button className="bgc:mt-6" onClick={onStart}>Deal the envelope</Button>
    </div>
  )
}
