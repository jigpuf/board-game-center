import type { ReactNode } from 'react'
import type { PieceSymbol } from 'chess.js'

function Marks({ color, children }: { color: 'w' | 'b'; children: ReactNode }) {
  const fill = color === 'w' ? '#f7f1e4' : '#17241c'
  const stroke = color === 'w' ? '#1a2420' : '#f4ecdc'
  return (
    <svg viewBox="0 0 45 45" width="100%" height="100%" aria-hidden focusable="false" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      {children}
    </svg>
  )
}

function Base() {
  return <path d="M9 36.2h27v3.4H9z" />
}

function pieceMarks(color: 'w' | 'b'): Record<PieceSymbol, ReactNode> {
  return {
    ...PIECES,
    n: (
      <>
        <path d="M12.2 36.2V31.6c0-2.2 1.2-3.8 3.2-4.8-2.6-1.2-4.2-3.4-4.2-6.2 0-1.2.4-2.2 1-3.1L9.4 16.2 13.2 13.4 15.6 8.2 18.4 12.2 21.2 7.4 23.6 12.4c3.8.4 6.8 2.6 7.8 6.2l-3.4-.4c.6 2.2.2 4.2-1.2 5.8 2.2 1.2 3.4 3.2 3.4 5.6v6.6H12.2z" />
        <circle cx="24.8" cy="16.8" r="1.1" fill={color === 'w' ? '#1a2420' : '#f4ecdc'} stroke="none" />
        <Base />
      </>
    ),
  }
}

const PIECES: Record<PieceSymbol, ReactNode> = {
  p: (
    <>
      <circle cx="22.5" cy="11.2" r="5.5" />
      <path d="M18.6 16.8h7.8c.3 1.8 1.3 3.1 2.8 4H15.8c1.5-.9 2.5-2.2 2.8-4z" />
      <path d="M15.4 21.6h14.2l2.2 9.2H13.2z" />
      <Base />
    </>
  ),
  r: (
    <>
      <path d="M10.2 8.4h5.2v3.4h3.4V8.4h7.4v3.4h3.4V8.4h5.2v7.2l-2.4 2.2v11.2l2.6 2.4v2.4H10.2v-2.4l2.6-2.4V17.8L10.2 15.6z" />
      <path d="M14.2 18.6h16.6" fill="none" />
      <Base />
    </>
  ),
  n: (
    <>
      <path d="M12.2 36.2V31.6c0-2.2 1.2-3.8 3.2-4.8-2.6-1.2-4.2-3.4-4.2-6.2 0-1.2.4-2.2 1-3.1L9.4 16.2 13.2 13.4 15.6 8.2 18.4 12.2 21.2 7.4 23.6 12.4c3.8.4 6.8 2.6 7.8 6.2l-3.4-.4c.6 2.2.2 4.2-1.2 5.8 2.2 1.2 3.4 3.2 3.4 5.6v6.6H12.2z" />
      <Base />
    </>
  ),
  b: (
    <>
      <circle cx="22.5" cy="7.4" r="2" />
      <path d="M22.5 10.2 29.4 22.6c0 2.4-1.4 4.2-3.4 5.2 2.4 1.2 3.8 3.2 3.8 5.6v1.4H15.2v-1.4c0-2.4 1.4-4.4 3.8-5.6-2-1-3.4-2.8-3.4-5.2z" />
      <path d="M22.5 14.2v7.4" fill="none" />
      <Base />
    </>
  ),
  q: (
    <>
      <circle cx="9.6" cy="13.2" r="2.1" />
      <circle cx="16.2" cy="9.4" r="2.1" />
      <circle cx="22.5" cy="7.6" r="2.2" />
      <circle cx="28.8" cy="9.4" r="2.1" />
      <circle cx="35.4" cy="13.2" r="2.1" />
      <path d="M10.4 15.6 14.2 28h16.6l3.8-12.4-5.2 8.2-3.2-10.2-3.7 10.4-3.7-10.4-3.2 10.2z" />
      <path d="M13.2 28.8h18.6v3.2H13.2z" />
      <Base />
    </>
  ),
  k: (
    <>
      <path d="M21.1 5.2h2.8v3.2h3.2v2.7h-3.2v3.2h-2.8v-3.2h-3.2V8.4h3.2z" />
      <path d="M22.5 14.6c-4.6 0-8.2 3.2-8.2 7.4 0 2.6 1.4 4.8 3.6 6.2-2.8 1.4-4.6 3.8-4.6 6.6v1.4h18.4v-1.4c0-2.8-1.8-5.2-4.6-6.6 2.2-1.4 3.6-3.6 3.6-6.2 0-4.2-3.6-7.4-8.2-7.4z" />
      <path d="M16.4 24.2h12.2" fill="none" />
      <Base />
    </>
  ),
}

export function ChessPiece({
  color,
  type,
  className,
}: {
  color: 'w' | 'b'
  type: PieceSymbol
  className?: string
}) {
  return (
    <span className={className} style={{ display: 'block', width: '84%', height: '84%', pointerEvents: 'none' }}>
      <Marks color={color}>{pieceMarks(color)[type]}</Marks>
    </span>
  )
}
