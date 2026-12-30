import { chessManual } from './manual'
import type { PieceSymbol, Square } from 'chess.js'
import { useState } from 'react'
import { GameShell } from '../../components/GameShell'
import { draggedThisGesture, startPieceDrag } from '../../lib/drag'
import { cn } from '../../lib/cn'
import { gameById } from '../registry'
import {
  capturedPieces,
  createChess,
  kingSquare,
  playMove,
  PROMOTION_PIECES,
  rankedBoard,
  sideName,
  targetsFrom,
  type ChessSnapshot,
} from './logic'

const info = gameById('chess')
const GLYPH: Record<'w' | 'b', Record<PieceSymbol, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
}
const PIECE_FONT = '"Noto Sans Symbols 2", "Noto Sans Symbols", "Segoe UI Symbol", "Apple Symbols", "DejaVu Sans", serif'
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

export function ChessGame() {
  const [state, setState] = useState<ChessSnapshot>(() => createChess())
  const [selected, setSelected] = useState<Square | null>(null)
  const [pending, setPending] = useState<{ from: Square; to: Square } | null>(null)
  const board = rankedBoard(state.fen)
  const targets = selected ? targetsFrom(state, selected) : []
  const lost = capturedPieces(state)
  const checkedKing = state.inCheck ? kingSquare(state.fen, state.turn) : null
  const finished = state.status === 'checkmate' || state.status === 'stalemate' || state.status === 'draw'

  function commit(from: Square, to: Square, promotion?: PieceSymbol) {
    const result = playMove(state, from, to, promotion)
    if (!result.ok) return
    setState(result.snapshot)
    setSelected(null)
    setPending(null)
  }

  function dragTo(from: Square, to: Square) {
    const target = targetsFrom(state, from).find((item) => item.to === to)
    if (!target) return
    if (target.promotion) setPending({ from, to })
    else commit(from, to)
  }

  function onSquare(square: Square) {
    if (draggedThisGesture() || finished || pending) return
    const target = targets.find((item) => item.to === square)
    if (selected && target) {
      if (target.promotion) setPending({ from: selected, to: square })
      else commit(selected, square)
      return
    }
    const piece = board.flat().find((cell) => cell.square === square)?.piece
    if (piece?.color === state.turn) setSelected(square)
    else setSelected(null)
  }

  return (
    <GameShell
      title={info.title}
      kicker="Standard chess"
      status={state.detail}
      manual={chessManual}
      onRestart={() => {
        setState(createChess())
        setSelected(null)
        setPending(null)
      }}
      aside={
        <div className="bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-parlor/80 bgc:p-4">
          <h2 className="bgc:font-display bgc:text-2xl">Score sheet</h2>
          <Captured label="White took" pieces={lost.b} light={false} />
          <Captured label="Black took" pieces={lost.w} light />
          <ol className="bgc:mt-4 bgc:max-h-80 bgc:space-y-1 bgc:overflow-y-auto bgc:text-sm bgc:text-cream-dim">
            {state.history.length === 0 ? <li>No moves yet.</li> : null}
            {Array.from({ length: Math.ceil(state.history.length / 2) }, (_, index) => (
              <li key={index} className="bgc:grid bgc:grid-cols-[2rem_1fr_1fr] bgc:gap-2">
                <span>{index + 1}.</span>
                <span className="bgc:text-cream">{state.history[index * 2]}</span>
                <span>{state.history[index * 2 + 1] ?? ''}</span>
              </li>
            ))}
          </ol>
        </div>
      }
    >
      <div className="bgc:mx-auto bgc:flex bgc:w-full bgc:max-w-xl bgc:flex-col bgc:items-center bgc:gap-4">
        <div className="bgc-board bgc-wood bgc:w-full bgc:max-w-[36rem] bgc:rounded-2xl bgc:p-2 bgc:shadow-xl bgc:sm:p-3">
          <div className="bgc:relative">
            <div className="bgc:grid bgc:grid-cols-[1.1rem_minmax(0,1fr)] bgc:grid-rows-[minmax(0,1fr)_1.1rem] bgc:gap-x-1">
              <div className="bgc:flex bgc:flex-col bgc:justify-around bgc:py-0.5 bgc:text-center bgc:text-[10px] bgc:font-semibold bgc:text-cream/80">
                {[8, 7, 6, 5, 4, 3, 2, 1].map((rank) => (
                  <span key={rank}>{rank}</span>
                ))}
              </div>
              <div className="bgc:grid bgc:aspect-square bgc:w-full bgc:grid-cols-8 bgc:grid-rows-8 bgc:overflow-hidden bgc:rounded-md">
              {board.map((row, rank) =>
                row.map((cell, file) => {
                  const light = (rank + file) % 2 === 0
                  const target = targets.find((item) => item.to === cell.square)
                  const last = state.lastMove?.from === cell.square || state.lastMove?.to === cell.square
                  return (
                    <button
                      key={cell.square}
                      type="button"
                      aria-label={cell.square}
                      data-square={cell.square}
                      onPointerDown={(event) => {
                        if (!cell.piece || cell.piece.color !== state.turn || finished || pending) return
                        const from = cell.square
                        startPieceDrag(event, (target) => {
                          const dest = target?.closest('[data-square]')?.getAttribute('data-square')
                          if (dest) dragTo(from, dest as Square)
                        })
                      }}
                      onClick={() => onSquare(cell.square)}
                      className={cn(
                        'bgc:relative bgc:flex bgc:touch-none bgc:items-center bgc:justify-center',
                        light ? 'bgc:bg-[#efe6d4] bgc:text-ink' : 'bgc:bg-[#3e7a57] bgc:text-cream',
                        selected === cell.square && 'bgc:ring-4 bgc:ring-inset bgc:ring-brass',
                        last && 'bgc:brightness-110',
                        checkedKing === cell.square && 'bgc:bg-[#a33b3b] bgc:text-cream',
                      )}
                    >
                      {target ? (
                        <span
                          className={cn(
                            'bgc:pointer-events-none bgc:absolute bgc:inset-0 bgc:bg-brass/35',
                            cell.piece && 'bgc:inset-[8%] bgc:rounded-full bgc:border-4 bgc:border-brass bgc:bg-transparent',
                          )}
                        />
                      ) : null}
                      {cell.piece ? <PieceMark color={cell.piece.color} type={cell.piece.type} /> : null}
                    </button>
                  )
                }),
              )}
              </div>
              <div />
              <div className="bgc:grid bgc:grid-cols-8 bgc:pt-0.5 bgc:text-center bgc:text-[10px] bgc:font-semibold bgc:uppercase bgc:text-cream/80">
                {FILES.map((file) => (
                  <span key={file}>{file}</span>
                ))}
              </div>
            </div>
            {pending ? (
              <div className="bgc:absolute bgc:inset-0 bgc:flex bgc:items-center bgc:justify-center bgc:bg-ink/70 bgc:p-4">
                <div className="bgc:rounded-2xl bgc:bg-panel bgc:p-4 bgc:text-center">
                  <p className="bgc:font-display bgc:text-2xl">Promote the pawn</p>
                  <div className="bgc:mt-3 bgc:flex bgc:gap-2">
                    {PROMOTION_PIECES.map((piece) => (
                      <button
                        key={piece}
                        type="button"
                        onClick={() => commit(pending.from, pending.to, piece)}
                        className="bgc:flex bgc:h-12 bgc:w-12 bgc:items-center bgc:justify-center bgc:rounded-full bgc:bg-cream bgc:text-ink"
                      >
                        <PieceMark color="b" type={piece} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <p className="bgc:text-sm bgc:text-cream-dim">{sideName(state.turn)} moves up the board from this side.</p>
      </div>
    </GameShell>
  )
}

function PieceMark({ color, type, compact = false }: { color: 'w' | 'b'; type: PieceSymbol; compact?: boolean }) {
  return (
    <span
      aria-hidden
      className="bgc:pointer-events-none bgc:relative bgc:z-10 bgc:leading-none"
      style={{
        fontFamily: PIECE_FONT,
        fontSize: compact ? '1.05rem' : 'clamp(1.35rem, 6.4vw, 2.55rem)',
        color: color === 'w' ? '#f7f1e4' : '#1b2420',
        textShadow: color === 'w' ? '0 0 1px #1b2420, 0 1px 0 #1b2420, 0 0 2px #1b2420' : '0 1px 0 rgba(255,255,255,0.28)',
      }}
    >
      {GLYPH[color][type]}
    </span>
  )
}

function Captured({ label, pieces, light }: { label: string; pieces: PieceSymbol[]; light: boolean }) {
  return (
    <div className="bgc:mt-3">
      <p className="bgc:text-xs bgc:uppercase bgc:tracking-wide bgc:text-cream-dim">{label}</p>
      <div className="bgc:mt-1 bgc:flex bgc:flex-wrap bgc:gap-1">
        {pieces.length === 0 ? <span className="bgc:text-sm bgc:text-cream-dim">None</span> : null}
        {pieces.map((piece, index) => (
          <span
            key={`${piece}-${index}`}
            className={cn(
              'bgc:flex bgc:h-7 bgc:w-7 bgc:items-center bgc:justify-center bgc:rounded-full',
              light ? 'bgc:bg-cream bgc:text-ink' : 'bgc:bg-[#1b2420] bgc:text-cream',
            )}
          >
            <PieceMark color={light ? 'b' : 'w'} type={piece} compact />
          </span>
        ))}
      </div>
    </div>
  )
}
