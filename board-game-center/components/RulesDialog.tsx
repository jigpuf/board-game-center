import * as Dialog from '@radix-ui/react-dialog'
import type { ReactNode } from 'react'
import type { Manual } from '../manual'
import { useStyleScope } from '../navigation'
import { XIcon } from './icons'
import { Button } from './ui/button'

export function ManualDialog({ manual, trigger }: { manual: Manual; trigger?: ReactNode }) {
  const scope = useStyleScope()
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        {trigger ?? (
          <Button variant="ghost" size="sm">
            How to play
          </Button>
        )}
      </Dialog.Trigger>
      <Dialog.Portal container={scope ?? undefined}>
        <Dialog.Overlay className="bgc:fixed bgc:inset-0 bgc:z-40 bgc:bg-[#07140f]/70 bgc:backdrop-blur-sm" />
        <Dialog.Content className="bgc:fixed bgc:left-1/2 bgc:top-1/2 bgc:z-50 bgc:flex bgc:max-h-[min(40rem,calc(100%-2rem))] bgc:w-[min(44rem,calc(100%-1.5rem))] bgc:-translate-x-1/2 bgc:-translate-y-1/2 bgc:flex-col bgc:overflow-hidden bgc:rounded-3xl bgc:border bgc:border-white/10 bgc:bg-panel bgc:shadow-2xl">
          <div className="bgc:flex bgc:items-start bgc:justify-between bgc:gap-4 bgc:border-b bgc:border-white/10 bgc:px-6 bgc:py-4">
            <div>
              <Dialog.Title className="bgc:font-display bgc:text-3xl bgc:text-cream">{manual.title}</Dialog.Title>
              <Dialog.Description className="bgc:mt-1 bgc:text-sm bgc:text-cream-dim">How this table plays, including the choices this app makes.</Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Close the manual">
                <XIcon className="bgc:h-4 bgc:w-4" />
              </Button>
            </Dialog.Close>
          </div>
          <div className="bgc:flex bgc:gap-2 bgc:overflow-x-auto bgc:border-b bgc:border-white/10 bgc:px-6 bgc:py-3">
            {manual.sections.map((section) => (
              <a key={section.id} href={`#manual-${section.id}`} className="bgc:shrink-0 bgc:rounded-full bgc:bg-white/10 bgc:px-3 bgc:py-1 bgc:text-xs bgc:font-semibold bgc:text-cream">
                {section.heading}
              </a>
            ))}
          </div>
          <div className="bgc:space-y-6 bgc:overflow-y-auto bgc:px-6 bgc:py-5">
            {manual.sections.map((section) => (
              <section key={section.id} id={`manual-${section.id}`}>
                <h3 className="bgc:font-display bgc:text-2xl bgc:text-cream">{section.heading}</h3>
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="bgc:mt-2 bgc:text-sm bgc:leading-relaxed bgc:text-cream-dim">{paragraph}</p>
                ))}
              </section>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
