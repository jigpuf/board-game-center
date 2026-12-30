import { useEffect, useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { gameById } from '../registry'
import { hangmanManual } from './manual'
import {
  createPass,
  createSolo,
  guessLetter,
  LETTERS,
  MAX_MISSES,
  misses,
  revealed,
  type HangmanState,
} from './logic'
import { CATEGORY_NAMES, type HangmanCategory } from './words'

const info = gameById('hangman')

export function HangmanGame() {
  const [mode, setMode] = useState<'solo' | 'pass'>('solo')
  const [category, setCategory] = useState<HangmanCategory | 'Random'>('Random')
  const [secret, setSecret] = useState('')
  const [hint, setHint] = useState('')
  const [handoff, setHandoff] = useState(false)
  const [game, setGame] = useState<HangmanState | null>(null)
  const [note, setNote] = useState('')

  function beginSolo() {
    setGame(createSolo(category))
    setHandoff(false)
    setNote('')
  }

  function beginPass() {
    const next = createPass(secret, hint)
    if (!next) {
      setNote('Use letters for the secret word or phrase.')
      return
    }
    setGame(next)
    setHandoff(true)
    setNote('')
  }

  return (
    <GameShell
      title={info.title}
      kicker={game ? (game.mode === 'solo' ? game.category : 'Pass and play') : 'Word on the gallows'}
      status={game ? (game.phase === 'play' ? `${MAX_MISSES - misses(game)} misses left` : game.phase === 'won' ? 'Solved' : 'The figure is complete') : 'Choose a word'}
      manual={hangmanManual}
      onRestart={() => {
        setGame(null)
        setHandoff(false)
        setSecret('')
      }}
    >
      {!game ? (
        <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-5">
          <div className="bgc:grid bgc:grid-cols-2 bgc:gap-2">
            <Button variant={mode === 'solo' ? 'default' : 'outline'} onClick={() => setMode('solo')}>Solo</Button>
            <Button variant={mode === 'pass' ? 'default' : 'outline'} onClick={() => setMode('pass')}>Two players</Button>
          </div>
          {mode === 'solo' ? (
            <>
              <div className="bgc:mt-4 bgc:flex bgc:flex-wrap bgc:gap-2">
                {(['Random', ...CATEGORY_NAMES] as const).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setCategory(name)}
                    className={`bgc:min-h-11 bgc:rounded-full bgc:px-3 bgc:text-sm bgc:font-semibold ${category === name ? 'bgc:bg-brass bgc:text-ink' : 'bgc:bg-white/10 bgc:text-cream'}`}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <Button className="bgc:mt-5" onClick={beginSolo}>Draw a word</Button>
            </>
          ) : (
            <>
              <label className="bgc:mt-4 bgc:block bgc:text-sm bgc:text-cream-dim">
                Secret word or phrase
                <input
                  value={secret}
                  type="password"
                  autoComplete="off"
                  onChange={(event) => setSecret(event.target.value)}
                  className="bgc:mt-1 bgc:min-h-11 bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3"
                />
              </label>
              <label className="bgc:mt-3 bgc:block bgc:text-sm bgc:text-cream-dim">
                Optional hint
                <input
                  value={hint}
                  onChange={(event) => setHint(event.target.value)}
                  className="bgc:mt-1 bgc:min-h-11 bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3"
                />
              </label>
              {note ? <p className="bgc:mt-3 bgc:text-sm bgc:text-brass">{note}</p> : null}
              <Button className="bgc:mt-5" onClick={beginPass}>Hide it and pass the device</Button>
            </>
          )}
        </div>
      ) : handoff ? (
        <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6 bgc:text-center">
          <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">Pass the device</p>
          <h2 className="bgc:mt-2 bgc:font-display bgc:text-4xl">Guesser</h2>
          <p className="bgc:mt-3 bgc:text-cream-dim">The secret is hidden. Take the screen when you are ready to guess.</p>
          <Button className="bgc:mt-6" onClick={() => setHandoff(false)}>I’m the guesser — show the gallows</Button>
        </div>
      ) : (
        <Table game={game} onGuess={(letter) => setGame((current) => (current ? guessLetter(current, letter) : current))} />
      )}
    </GameShell>
  )
}

function Table({ game, onGuess }: { game: HangmanState; onGuess: (letter: string) => void }) {
  const missCount = misses(game)
  const cells = revealed(game)

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (/^[a-zA-Z]$/.test(event.key)) onGuess(event.key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onGuess])

  return (
    <div className="bgc:mx-auto bgc:grid bgc:max-w-3xl bgc:items-center bgc:gap-4 bgc:lg:grid-cols-[220px_1fr]">
      <Gallows misses={missCount} />
      <div className="bgc:text-center bgc:lg:text-left">
        <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.16em] bgc:text-brass">
          {game.category}
          {game.hint ? ` · ${game.hint}` : ''}
        </p>
        <div className="bgc:mt-3 bgc:flex bgc:flex-wrap bgc:justify-center bgc:gap-2 bgc:lg:justify-start" aria-label="Word">
          {cells.map((cell, index) => (
            <span
              key={`${index}-${cell}`}
              className={`bgc:inline-flex bgc:min-h-11 bgc:min-w-8 bgc:items-center bgc:justify-center bgc:font-display bgc:text-3xl ${cell === ' ' ? 'bgc:w-4' : 'bgc:border-b-2 bgc:border-brass bgc:px-1'}`}
            >
              {cell === '_' ? '' : cell}
            </span>
          ))}
        </div>
        <p className="bgc:mt-3 bgc:text-sm bgc:text-cream-dim">Wrong guesses {missCount} / {MAX_MISSES}</p>
        {game.phase !== 'play' ? (
          <p className="bgc:mt-2 bgc:font-display bgc:text-2xl">{game.phase === 'won' ? 'You solved it.' : `The word was ${game.secret}.`}</p>
        ) : null}
        <div className="bgc:mt-4 bgc:grid bgc:grid-cols-7 bgc:gap-2 bgc:sm:grid-cols-[repeat(13,minmax(2.75rem,1fr))]">
          {LETTERS.map((letter) => {
            const used = game.guesses.includes(letter)
            const hit = used && game.secret.includes(letter)
            return (
              <button
                key={letter}
                type="button"
                disabled={used || game.phase !== 'play'}
                onClick={() => onGuess(letter)}
                className={`bgc:min-h-11 bgc:min-w-11 bgc:rounded-xl bgc:text-base bgc:font-semibold ${used ? (hit ? 'bgc:bg-tide bgc:text-ink' : 'bgc:bg-white/10 bgc:text-cream-dim') : 'bgc:bg-cream bgc:text-ink'}`}
              >
                {letter}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Gallows({ misses }: { misses: number }) {
  return (
    <svg viewBox="0 0 160 200" className="bgc:mx-auto bgc:h-52 bgc:w-full bgc:max-w-[220px]" aria-hidden>
      <path d="M20 180 H140 M40 180 V30 H110 M110 30 V48" stroke="#e4b15a" strokeWidth="6" fill="none" strokeLinecap="round" />
      {misses > 0 ? <circle cx="110" cy="66" r="16" fill="none" stroke="#f6f0e6" strokeWidth="4" /> : null}
      {misses > 1 ? <path d="M110 82 V124" stroke="#f6f0e6" strokeWidth="4" /> : null}
      {misses > 2 ? <path d="M110 96 L88 112" stroke="#f6f0e6" strokeWidth="4" /> : null}
      {misses > 3 ? <path d="M110 96 L132 112" stroke="#f6f0e6" strokeWidth="4" /> : null}
      {misses > 4 ? <path d="M110 124 L90 150" stroke="#f6f0e6" strokeWidth="4" /> : null}
      {misses > 5 ? <path d="M110 124 L130 150" stroke="#f6f0e6" strokeWidth="4" /> : null}
    </svg>
  )
}
