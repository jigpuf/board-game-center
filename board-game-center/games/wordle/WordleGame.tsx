import { useEffect, useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { gameById } from '../registry'
import { wordleManual } from './manual'
import {
  backspace,
  createWordle,
  dailyAnswer,
  guessesReady,
  isGuess,
  loadGuesses,
  keyboardMarks,
  MAX_GUESSES,
  submitGuess,
  typeLetter,
  WORD_LENGTH,
  type Mark,
  type WordleMode,
  type WordleState,
} from './logic'
import { ANSWERS } from './answers'

const info = gameById('wordle')
const ROWS_KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']

export function WordleGame() {
  const [mode, setMode] = useState<WordleMode>('daily')
  const [hard, setHard] = useState(false)
  const [secret, setSecret] = useState('')
  const [handoff, setHandoff] = useState(false)
  const [game, setGame] = useState<WordleState | null>(null)
  const [note, setNote] = useState('')
  const [ready, setReady] = useState(guessesReady)

  useEffect(() => {
    let live = true
    loadGuesses().then(() => {
      if (live) setReady(true)
    })
    return () => {
      live = false
    }
  }, [])

  function start(nextMode: WordleMode, answer: string) {
    setGame(createWordle(nextMode, answer, hard))
    setHandoff(nextMode === 'pass')
    setNote('')
  }

  function startPass() {
    const word = secret.toUpperCase()
    if (word.length !== WORD_LENGTH || !isGuess(word)) {
      setNote('Enter a real five-letter word.')
      return
    }
    start('pass', word)
  }

  return (
    <GameShell
      title={info.title}
      kicker={game ? (game.mode === 'daily' ? 'Daily' : game.mode === 'unlimited' ? 'Unlimited' : 'Pass and play') : 'Five letters'}
      status={game ? (game.phase === 'play' ? `${MAX_GUESSES - game.rows.length} guesses left` : game.phase === 'won' ? 'Solved' : game.answer) : ready ? 'Pick a mode' : 'Loading the word list'}
      manual={wordleManual}
      onRestart={() => {
        setGame(null)
        setHandoff(false)
        setSecret('')
      }}
    >
      {!game ? (
        <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-5">
          <div className="bgc:grid bgc:grid-cols-3 bgc:gap-2">
            {(['daily', 'unlimited', 'pass'] as const).map((item) => (
              <Button key={item} variant={mode === item ? 'default' : 'outline'} onClick={() => setMode(item)}>
                {item === 'daily' ? 'Daily' : item === 'unlimited' ? 'Unlimited' : 'Two players'}
              </Button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setHard((value) => !value)}
            className={`bgc:mt-4 bgc:min-h-11 bgc:rounded-full bgc:px-4 bgc:text-sm bgc:font-semibold ${hard ? 'bgc:bg-brass bgc:text-ink' : 'bgc:bg-white/10 bgc:text-cream'}`}
          >
            Hard mode {hard ? 'on' : 'off'}
          </button>
          {!ready ? <p className="bgc:mt-4 bgc:text-sm bgc:text-cream-dim">The word list is opening on this device.</p> : null}
          {mode === 'pass' ? (
            <>
              <input
                value={secret}
                type="password"
                autoComplete="off"
                maxLength={5}
                onChange={(event) => setSecret(event.target.value.replace(/[^a-zA-Z]/g, '').slice(0, 5))}
                placeholder="Secret word"
                className="bgc:mt-4 bgc:min-h-11 bgc:w-full bgc:rounded-2xl bgc:border bgc:border-white/15 bgc:bg-ink bgc:px-3 bgc:uppercase"
              />
              {note ? <p className="bgc:mt-3 bgc:text-sm bgc:text-brass">{note}</p> : null}
              <Button className="bgc:mt-4" disabled={!ready} onClick={startPass}>Hide it and pass the device</Button>
            </>
          ) : (
            <Button className="bgc:mt-4" disabled={!ready} onClick={() => start(mode, mode === 'daily' ? dailyAnswer() : ANSWERS[Math.floor(Math.random() * ANSWERS.length)]!)}>
              {mode === 'daily' ? 'Play today’s word' : 'New word'}
            </Button>
          )}
        </div>
      ) : handoff ? (
        <div className="bgc:mx-auto bgc:max-w-lg bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-6 bgc:text-center">
          <p className="bgc:text-sm bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">Pass the device</p>
          <h2 className="bgc:mt-2 bgc:font-display bgc:text-4xl">Guesser</h2>
          <p className="bgc:mt-3 bgc:text-cream-dim">The secret is set. Take the screen when you are ready.</p>
          <Button className="bgc:mt-6" onClick={() => setHandoff(false)}>I’m the guesser — show the grid</Button>
        </div>
      ) : (
        <Board
          game={game}
          onGame={(update) => setGame((current) => (current ? (typeof update === 'function' ? update(current) : update) : current))}
          onNew={() => setGame(createWordle('unlimited', ANSWERS[Math.floor(Math.random() * ANSWERS.length)]!, game.hard))}
        />
      )}
    </GameShell>
  )
}

function Board({ game, onGame, onNew }: { game: WordleState; onGame: (update: WordleState | ((game: WordleState) => WordleState)) => void; onNew: () => void }) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === 'Enter') onGame((current) => submitGuess(current))
      else if (event.key === 'Backspace') onGame((current) => backspace(current))
      else if (/^[a-zA-Z]$/.test(event.key)) onGame((current) => typeLetter(current, event.key))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onGame])

  const marks = keyboardMarks(game)
  const blanks = Math.max(0, MAX_GUESSES - game.rows.length - (game.phase === 'play' ? 1 : 0))

  return (
    <div className="bgc:mx-auto bgc:max-w-lg">
      <div className="bgc:grid bgc:gap-2" aria-label="Guesses">
        {game.rows.map((row) => (
          <Guess key={row.guess + row.marks.join('')} letters={row.guess} marks={row.marks} />
        ))}
        {game.phase === 'play' ? <Guess letters={game.draft} /> : null}
        {Array.from({ length: blanks }, (_, index) => (
          <Guess key={`blank-${index}`} letters="" />
        ))}
      </div>
      <p className="bgc:mt-3 bgc:min-h-6 bgc:text-center bgc:text-sm bgc:text-brass">{game.note || (game.phase === 'lost' ? game.answer : game.phase === 'won' ? 'That’s the word.' : '')}</p>
      <div className="bgc:mt-2 bgc:space-y-2">
        {ROWS_KEYS.slice(0, 2).map((row) => (
          <div key={row} className="bgc:flex bgc:justify-center bgc:gap-1">
            {row.split('').map((letter) => (
              <Key key={letter} letter={letter} mark={marks[letter]} onClick={() => onGame((current) => typeLetter(current, letter))} />
            ))}
          </div>
        ))}
        <div className="bgc:flex bgc:justify-center bgc:gap-1">
          <button type="button" onClick={() => onGame((current) => submitGuess(current))} className="bgc:min-h-11 bgc:min-w-14 bgc:rounded-lg bgc:bg-brass bgc:px-2 bgc:text-sm bgc:font-semibold bgc:text-ink">Enter</button>
          {ROWS_KEYS[2]!.split('').map((letter) => (
            <Key key={letter} letter={letter} mark={marks[letter]} onClick={() => onGame((current) => typeLetter(current, letter))} />
          ))}
          <button type="button" onClick={() => onGame((current) => backspace(current))} className="bgc:min-h-11 bgc:min-w-14 bgc:rounded-lg bgc:bg-cream bgc:px-2 bgc:text-sm bgc:font-semibold bgc:text-ink">Delete</button>
        </div>
      </div>
      {game.mode === 'unlimited' && game.phase !== 'play' ? (
        <Button className="bgc:mt-4" onClick={onNew}>New word</Button>
      ) : null}
    </div>
  )
}

function Guess({ letters, marks }: { letters: string; marks?: Mark[] }) {
  return (
    <div className="bgc:mx-auto bgc:grid bgc:w-fit bgc:grid-cols-5 bgc:gap-1.5">
      {Array.from({ length: WORD_LENGTH }, (_, index) => {
        const letter = letters[index] ?? ''
        const mark = marks?.[index]
        const tone = mark === 'green' ? 'bgc:bg-[#3d8a4a] bgc:text-cream' : mark === 'yellow' ? 'bgc:bg-brass bgc:text-ink' : mark === 'gray' ? 'bgc:bg-white/15 bgc:text-cream' : 'bgc:border bgc:border-white/20 bgc:text-cream'
        return (
          <span key={index} className={`bgc:flex bgc:h-14 bgc:w-14 bgc:items-center bgc:justify-center bgc:rounded-xl bgc:font-display bgc:text-2xl ${tone}`}>
            {letter}
          </span>
        )
      })}
    </div>
  )
}

function Key({ letter, mark, onClick }: { letter: string; mark?: Mark; onClick: () => void }) {
  const tone = mark === 'green' ? 'bgc:bg-[#3d8a4a] bgc:text-cream' : mark === 'yellow' ? 'bgc:bg-brass bgc:text-ink' : mark === 'gray' ? 'bgc:bg-white/10 bgc:text-cream-dim' : 'bgc:bg-cream bgc:text-ink'
  return (
    <button type="button" onClick={onClick} className={`bgc:min-h-11 bgc:min-w-8 bgc:flex-1 bgc:rounded-lg bgc:text-sm bgc:font-bold ${tone}`}>
      {letter}
    </button>
  )
}
