import { useEffect, useRef, useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { Button } from '../../components/ui/button'
import { gameById } from '../registry'
import { minesweeperManual } from './manual'
import {
  chord,
  freshBoard,
  mineCounter,
  PRESETS,
  reveal,
  toggleFlag,
  type Board,
  type Difficulty,
} from './logic'

const info = gameById('minesweeper')
const NUMBER_INK = ['', '#3d6fbf', '#3d8a4a', '#d64545', '#1d3f8a', '#7a2f2f', '#1a6b6b', '#10211a', '#6b645c']

export function MinesweeperGame() {
  const [difficulty, setDifficulty] = useState<Difficulty>('beginner')
  const [board, setBoard] = useState<Board>(() => freshBoard('beginner'))
  const [mode, setMode] = useState<'dig' | 'flag'>('dig')
  const [seconds, setSeconds] = useState(0)
  const boardWrap = useRef<HTMLDivElement>(null)
  const preferredSize = difficulty === 'beginner' ? 44 : difficulty === 'intermediate' ? 36 : 32
  const [cellSize, setCellSize] = useState(preferredSize)
  const [wideBoard, setWideBoard] = useState(false)

  useEffect(() => {
    if (!board.started || board.phase !== 'play') return
    const id = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(id)
  }, [board.started, board.phase])

  useEffect(() => {
    const node = boardWrap.current
    if (!node) return
    const update = () => {
      const available = node.clientWidth - 16
      const fitted = Math.floor((available - Math.max(0, board.cols - 1)) / board.cols)
      const nextSize = fitted >= 28 ? Math.min(preferredSize, Math.max(28, fitted)) : preferredSize
      setCellSize(nextSize)
      setWideBoard(board.cols * nextSize + Math.max(0, board.cols - 1) + 16 > node.clientWidth)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [board.cols, preferredSize])

  function reset(next = difficulty) {
    setDifficulty(next)
    setBoard(freshBoard(next))
    setSeconds(0)
    setMode('dig')
  }

  const face = board.phase === 'lost' ? '😵' : board.phase === 'won' ? '😎' : '🙂'

  return (
    <GameShell
      title={info.title}
      kicker={PRESETS[difficulty].label}
      status={board.phase === 'won' ? 'Clear' : board.phase === 'lost' ? 'Boom' : `${mineCounter(board)} mines`}
      manual={minesweeperManual}
      onRestart={() => reset()}
    >
      <div ref={boardWrap} className="bgc:mx-auto bgc:max-w-6xl">
        <div className="bgc:flex bgc:flex-wrap bgc:items-center bgc:gap-2">
          {(Object.keys(PRESETS) as Difficulty[]).map((key) => (
            <Button key={key} variant={difficulty === key ? 'default' : 'outline'} onClick={() => reset(key)}>
              {PRESETS[key].label}
            </Button>
          ))}
        </div>
        <div className="bgc:mt-4 bgc:flex bgc:items-center bgc:justify-between bgc:gap-2 bgc:rounded-2xl bgc:bg-white/5 bgc:px-3 bgc:py-2">
          <p className="bgc:min-w-16 bgc:font-display bgc:text-3xl bgc:text-brass">{mineCounter(board)}</p>
          <button type="button" onClick={() => reset()} className="bgc:min-h-11 bgc:min-w-11 bgc:rounded-full bgc:bg-brass bgc:text-2xl" aria-label="New game">
            {face}
          </button>
          <p className="bgc:min-w-16 bgc:text-right bgc:font-display bgc:text-3xl">{seconds}</p>
        </div>
        <div className="bgc:mt-3 bgc:flex bgc:gap-2">
          <Button className="bgc:min-h-11 bgc:flex-1" variant={mode === 'dig' ? 'default' : 'outline'} onClick={() => setMode('dig')}>
            Dig
          </Button>
          <Button className="bgc:min-h-11 bgc:flex-1" variant={mode === 'flag' ? 'default' : 'outline'} onClick={() => setMode('flag')}>
            Flag
          </Button>
        </div>
        <div key={difficulty} className="bgc:mt-3 bgc:overflow-x-auto">
          <div className="bgc:mx-auto bgc:w-max bgc:rounded-2xl bgc:border bgc:border-white/10 bgc:bg-[#1a3a2a] bgc:p-2">
          <div className="bgc:grid bgc:gap-px" style={{ gridTemplateColumns: `repeat(${board.cols}, ${cellSize}px)` }}>
            {board.cells.map((cell, spot) => (
              <Square
                key={spot}
                size={cellSize}
                label={labelFor(cell)}
                ink={cell.revealed && !cell.mine ? NUMBER_INK[cell.adjacent] ?? '#10211a' : '#10211a'}
                fill={fillFor(cell)}
                onDig={() => {
                  const x = spot % board.cols
                  const y = Math.floor(spot / board.cols)
                  if (cell.revealed) setBoard(chord(board, x, y))
                  else if (mode === 'flag') setBoard(toggleFlag(board, x, y))
                  else setBoard(reveal(board, x, y))
                }}
                onFlag={() => {
                  const x = spot % board.cols
                  const y = Math.floor(spot / board.cols)
                  setBoard(toggleFlag(board, x, y))
                }}
              >
                {glyph(cell)}
              </Square>
            ))}
          </div>
          </div>
        </div>
        {wideBoard ? <p className="bgc:mt-2 bgc:text-center bgc:text-sm bgc:text-cream-dim">Swipe sideways to see every column.</p> : null}
      </div>
    </GameShell>
  )
}

function labelFor(cell: Board['cells'][number]): string {
  if (cell.exploded) return 'Exploded mine'
  if (cell.wrong) return 'Wrong flag'
  if (!cell.revealed) return cell.flagged ? 'Flag' : 'Hidden'
  if (cell.mine) return 'Mine'
  return cell.adjacent ? `${cell.adjacent} nearby` : 'Clear'
}

function fillFor(cell: Board['cells'][number]): string {
  if (cell.exploded) return '#d64545'
  if (cell.wrong) return '#e37b67'
  if (!cell.revealed) return cell.flagged ? '#e4b15a' : '#6f8f4e'
  return '#e7d7b8'
}

function glyph(cell: Board['cells'][number]): string {
  if (cell.exploded || (cell.revealed && cell.mine)) return '✹'
  if (cell.wrong) return '✕'
  if (!cell.revealed) return cell.flagged ? '⚑' : ''
  return cell.adjacent ? String(cell.adjacent) : ''
}

function Square({
  size,
  label,
  ink,
  fill,
  onDig,
  onFlag,
  children,
}: {
  size: number
  label: string
  ink: string
  fill: string
  onDig: () => void
  onFlag: () => void
  children: string
}) {
  const hold = useRef<number | null>(null)
  const held = useRef(false)
  return (
    <button
      type="button"
      aria-label={label}
      onContextMenu={(event) => {
        event.preventDefault()
        onFlag()
      }}
      onPointerDown={(event) => {
        if (event.button === 2) return
        held.current = false
        hold.current = window.setTimeout(() => {
          held.current = true
          onFlag()
        }, 450)
      }}
      onPointerUp={() => {
        if (hold.current) window.clearTimeout(hold.current)
      }}
      onPointerLeave={() => {
        if (hold.current) window.clearTimeout(hold.current)
      }}
      onClick={() => {
        if (held.current) {
          held.current = false
          return
        }
        onDig()
      }}
      className="bgc:flex bgc:items-center bgc:justify-center bgc:rounded-sm bgc:text-sm bgc:font-bold"
      style={{ width: size, height: size, background: fill, color: ink }}
    >
      {children}
    </button>
  )
}
