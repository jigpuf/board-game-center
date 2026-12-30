import type { ReactNode } from 'react'
import type { Manual } from '../manual'
import { useGameNav } from '../navigation'
import { ArrowLeft, RotateCcw } from './icons'
import { ManualDialog } from './RulesDialog'
import { Button } from './ui/button'

export function GameShell({
  title,
  kicker,
  status,
  manual,
  onRestart,
  children,
  aside,
}: {
  title: string
  kicker: string
  status: ReactNode
  manual: Manual
  onRestart: () => void
  children: ReactNode
  aside?: ReactNode
}) {
  const { openLobby } = useGameNav()

  return (
    <div className="bgc:min-h-full bgc:pb-[env(safe-area-inset-bottom)]">
      <header className="bgc:sticky bgc:top-0 bgc:z-30 bgc:border-b bgc:border-white/10 bgc:bg-ink/95 bgc:pt-[env(safe-area-inset-top)]">
        <div className="bgc:mx-auto bgc:flex bgc:max-w-6xl bgc:flex-col bgc:gap-2 bgc:px-4 bgc:py-2 bgc:sm:gap-3 bgc:sm:py-3">
          <div className="bgc:flex bgc:items-center bgc:justify-between bgc:gap-2">
            <button
              type="button"
              onClick={openLobby}
              className="bgc:inline-flex bgc:min-h-11 bgc:items-center bgc:gap-1 bgc:rounded-full bgc:px-3 bgc:text-sm bgc:text-cream-dim bgc:active:bg-white/10 bgc:active:text-cream"
            >
              <ArrowLeft className="bgc:h-4 bgc:w-4" />
              All games
            </button>
            <div className="bgc:flex bgc:items-center bgc:gap-2">
              <ManualDialog manual={manual} />
              <Button variant="outline" size="sm" onClick={onRestart}>
                <RotateCcw className="bgc:h-3.5 bgc:w-3.5" />
                Restart
              </Button>
            </div>
          </div>
          <div className="bgc:flex bgc:flex-wrap bgc:items-end bgc:justify-between bgc:gap-2">
            <div className="bgc:min-w-0">
              <p className="bgc:text-[11px] bgc:font-semibold bgc:uppercase bgc:tracking-[0.18em] bgc:text-brass">{kicker}</p>
              <h1 className="bgc:truncate bgc:font-display bgc:text-2xl bgc:leading-none bgc:text-cream bgc:sm:text-3xl">{title}</h1>
            </div>
            <p className="bgc:max-w-full bgc:rounded-full bgc:bg-white/10 bgc:px-3 bgc:py-1 bgc:text-sm bgc:leading-snug bgc:text-cream">{status}</p>
          </div>
        </div>
      </header>
      <main
        className={
          aside
            ? 'bgc:mx-auto bgc:grid bgc:max-w-6xl bgc:items-start bgc:gap-5 bgc:px-4 bgc:py-4 bgc:sm:gap-6 bgc:sm:py-6 bgc:lg:grid-cols-[minmax(0,1fr)_18rem]'
            : 'bgc:mx-auto bgc:max-w-6xl bgc:px-4 bgc:py-4 bgc:sm:py-6'
        }
      >
        <div className="bgc:min-w-0">{children}</div>
        {aside ? <aside className="bgc:min-w-0">{aside}</aside> : null}
      </main>
    </div>
  )
}
