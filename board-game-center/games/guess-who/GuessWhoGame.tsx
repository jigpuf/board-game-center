import { guessWhoManual } from './manual'
import { useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import {
  CHARACTERS,
  QUESTIONS,
  ask,
  characterById,
  createGuessWho,
  endTurn,
  flipFace,
  guessFace,
  pickSecret,
  questionById,
  type Action,
  type Character,
  type GuessWhoState,
} from './logic'

const info = gameById('guess-who')

const HAIR: Record<Character['hair'], string> = {
  bald: 'transparent',
  black: '#1c1c1c',
  brown: '#5a3820',
  blonde: '#e6c56a',
  red: '#b7412c',
  gray: '#b9b4ae',
}

export function GuessWhoGame() {
  const [names, setNames] = useState(['Ada', 'Bea'])
  const [game, setGame] = useState<GuessWhoState | null>(null)
  const [dealId, setDealId] = useState(0)

  function start() {
    setGame(createGuessWho([names[0]!.trim() || 'Player 1', names[1]!.trim() || 'Player 2']))
    setDealId((id) => id + 1)
  }

  const status = !game
    ? 'Two players'
    : game.phase === 'over'
      ? `${game.players[game.winner ?? 0]!.name} wins`
      : `${game.players[game.viewer]!.name}'s turn`

  return (
    <GameShell title={info.title} kicker="2 players" status={status} manual={guessWhoManual} onRestart={() => game && start()}>
      {!game ? (
        <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6">
          <h2 className="bgc:font-display bgc:text-4xl">Who’s guessing?</h2>
          <div className="bgc:mt-5 bgc:space-y-3">
            {names.map((name, index) => (
              <label key={index} className="bgc:block bgc:text-sm">
                <span className="bgc:mb-1 bgc:block bgc:text-cream-dim">Player {index + 1}</span>
                <input value={name} onChange={(event) => setNames(names.map((item, i) => (i === index ? event.target.value : item)))} className="bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:py-2 bgc:outline-none bgc:focus:ring-2 bgc:focus:ring-brass" />
              </label>
            ))}
          </div>
          <Button className="bgc:mt-6" onClick={start}>Lay out the faces</Button>
        </div>
      ) : (
        <Seat key={`${dealId}-${game.serial}`} game={game} onGame={setGame} />
      )}
    </GameShell>
  )
}

function Seat({ game, onGame }: { game: GuessWhoState; onGame: (game: GuessWhoState) => void }) {
  const [open, setOpen] = useState(false)
  if (!open) {
    const person = game.players[game.viewer]!
    return (
      <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6 bgc:text-center">
        <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">Pass the device</p>
        <h2 className="bgc:mt-2 bgc:font-display bgc:text-4xl">{person.name}</h2>
        <p className="bgc:mt-3 bgc:text-cream-dim">{game.notice}</p>
        <Button className="bgc:mt-6" onClick={() => setOpen(true)}>I’m {person.name} — show my board</Button>
      </div>
    )
  }
  return <Board game={game} onGame={onGame} />
}

function Board({ game, onGame }: { game: GuessWhoState; onGame: (game: GuessWhoState) => void }) {
  const [hint, setHint] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [aiming, setAiming] = useState(false)
  const me = game.players[game.viewer]!
  const mine = game.viewer === game.current

  function apply(result: Action) {
    if (result.ok === false) {
      setHint(result.reason)
      return
    }
    setHint(null)
    onGame(result.state)
  }

  return (
    <div>
      <div className="bgc:mb-4 bgc:flex bgc:flex-wrap bgc:items-end bgc:justify-between bgc:gap-3">
        <div>
          <h2 className="bgc:font-display bgc:text-3xl">{me.name}</h2>
          <p className="bgc:text-sm bgc:text-cream-dim">
            {game.phase === 'choose'
              ? 'Pick the secret face the other player has to find.'
              : game.phase === 'over'
                ? game.notice
                : 'Ask about their secret, then flip faces on your board.'}
          </p>
        </div>
        {me.secret && game.phase !== 'choose' ? (
          <div className="bgc:flex bgc:items-center bgc:gap-2 bgc:rounded-2xl bgc:bg-white/5 bgc:px-3 bgc:py-2">
            <Face person={characterById(me.secret)} />
            <p className="bgc:text-sm">Your secret<br /><span className="bgc:font-semibold">{characterById(me.secret).name}</span></p>
          </div>
        ) : null}
      </div>
      {game.lastAnswer ? (
        <p className="bgc:mb-3 bgc:rounded-2xl bgc:bg-white/5 bgc:px-3 bgc:py-2 bgc:text-sm">
          {questionById(game.lastAnswer.questionId).prompt} <strong>{game.lastAnswer.answer ? 'Yes.' : 'No.'}</strong>
        </p>
      ) : null}
      <div className="bgc:grid bgc:grid-cols-3 bgc:gap-2 bgc:sm:grid-cols-4 bgc:md:grid-cols-6">
        {CHARACTERS.map((person) => {
          const down = me.down.includes(person.id)
          const choosing = game.phase === 'choose' && mine
          const playing = game.phase === 'play' && mine
          return (
            <button
              key={person.id}
              type="button"
              onClick={() => {
                if (choosing || (playing && aiming)) setPicked(person.id)
                else if (playing) apply(flipFace(game, person.id))
              }}
              className={cn(
                'bgc:rounded-2xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-2 bgc:text-left',
                down && 'bgc:opacity-40',
                picked === person.id && 'bgc:border-brass',
              )}
            >
              <Face person={person} dim={down} />
              <span className={cn('bgc:mt-1 bgc:block bgc:text-center bgc:text-xs bgc:font-semibold', down && 'bgc:line-through')}>{person.name}</span>
            </button>
          )
        })}
      </div>
      <p className="bgc:mt-3 bgc:text-sm bgc:text-cream-dim">{hint ?? game.notice}</p>
      {game.phase === 'choose' && mine ? (
        <Button className="bgc:mt-3" disabled={!picked} onClick={() => picked && apply(pickSecret(game, picked))}>
          Lock in {picked ? characterById(picked).name : 'a face'}
        </Button>
      ) : null}
      {game.phase === 'play' && mine ? (
        <div className="bgc:mt-4 bgc:space-y-3">
          <div className="bgc:flex bgc:flex-wrap bgc:gap-2">
            {QUESTIONS.map((question) => (
              <button
                key={question.id}
                type="button"
                disabled={game.asked}
                onClick={() => apply(ask(game, question.id))}
                className="bgc:rounded-full bgc:bg-white/10 bgc:px-3 bgc:py-1 bgc:text-sm bgc:disabled:opacity-40"
              >
                {question.prompt}
              </button>
            ))}
          </div>
          <div className="bgc:flex bgc:flex-wrap bgc:gap-2">
            <Button variant="secondary" disabled={!game.asked} onClick={() => apply(endTurn(game))}>End turn</Button>
            <Button variant={aiming ? 'default' : 'secondary'} onClick={() => setAiming((value) => !value)}>
              {aiming ? 'Choosing a guess' : 'Aim a guess'}
            </Button>
            <Button disabled={!picked || !aiming} onClick={() => picked && apply(guessFace(game, picked))}>
              Guess {picked ? characterById(picked).name : 'a face'}
            </Button>
          </div>
          <p className="bgc:text-xs bgc:text-cream-dim">Tap a face to flip it. Aim a guess, then tap the face you want to name. A wrong guess loses immediately.</p>
        </div>
      ) : null}
      {game.phase === 'over' ? (
        <div className="bgc:mt-4 bgc:grid bgc:gap-3 bgc:sm:grid-cols-2">
          {game.players.map((player) => (
            <div key={player.name} className="bgc:flex bgc:items-center bgc:gap-3 bgc:rounded-2xl bgc:bg-white/5 bgc:p-3">
              {player.secret ? <Face person={characterById(player.secret)} /> : null}
              <p className="bgc:text-sm">{player.name}’s secret was <span className="bgc:font-semibold">{player.secret ? characterById(player.secret).name : 'unset'}</span></p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function Face({ person, dim }: { person: Character; dim?: boolean }) {
  const hair = HAIR[person.hair]
  return (
    <svg viewBox="0 0 80 96" className={cn('bgc:mx-auto bgc:h-24 bgc:w-20', dim && 'grayscale')} aria-hidden>
      <rect width="80" height="96" rx="12" fill="#f6f0e6" />
      {person.hairLength === 'long' ? <path d={`M16 46c0-22 10-32 24-32s24 10 24 32v34H16z`} fill={hair} /> : null}
      {person.hairLength === 'short' ? <path d="M18 48c2-22 10-30 22-30s20 8 22 30c-6-8-12-10-22-10s-16 2-22 10z" fill={hair} /> : null}
      <circle cx="40" cy="54" r="20" fill={person.skin} />
      {person.freckles ? (
        <g fill="#a86b45">
          <circle cx="32" cy="58" r="1" />
          <circle cx="36" cy="62" r="1" />
          <circle cx="48" cy="58" r="1" />
          <circle cx="44" cy="63" r="1" />
        </g>
      ) : null}
      <circle cx="33" cy="54" r="2" fill="#241c16" />
      <circle cx="47" cy="54" r="2" fill="#241c16" />
      <path d="M34 64q6 6 12 0" fill="none" stroke="#241c16" strokeWidth="1.5" />
      {person.glasses ? <g fill="none" stroke="#241c16" strokeWidth="1.6"><circle cx="33" cy="54" r="6" /><circle cx="47" cy="54" r="6" /><path d="M39 54h2" /></g> : null}
      {person.mustache ? <path d="M32 63q8 6 16 0q-4 3-8 3t-8-3z" fill="#241c16" /> : null}
      {person.beard ? <path d="M26 62c2 16 8 22 14 22s12-6 14-22c-6 6-10 8-14 8s-8-2-14-8z" fill={hair === 'transparent' ? '#5a3820' : hair} /> : null}
      {person.hat ? (
        <g>
          <path d="M24 36h32l-6-14H30z" fill="#243044" />
          <rect x="18" y="34" width="44" height="6" rx="2" fill="#1b242c" />
        </g>
      ) : null}
      {person.earrings ? <g fill="#e4b15a"><circle cx="18" cy="60" r="2.2" /><circle cx="62" cy="60" r="2.2" /></g> : null}
    </svg>
  )
}
