import { createContext, useContext, type ReactNode } from 'react'

export type GameNav = {
  openGame: (id: string) => void
  openLobby: () => void
}

const NavContext = createContext<GameNav | null>(null)
const ScopeContext = createContext<HTMLElement | null>(null)

export function GameNavProvider({
  value,
  scope,
  children,
}: {
  value: GameNav
  scope: HTMLElement | null
  children: ReactNode
}) {
  return (
    <NavContext.Provider value={value}>
      <ScopeContext.Provider value={scope}>{children}</ScopeContext.Provider>
    </NavContext.Provider>
  )
}

export function useGameNav(): GameNav {
  const value = useContext(NavContext)
  if (!value) throw new Error('BoardGameCenter navigation is unavailable.')
  return value
}

export function useStyleScope(): HTMLElement | null {
  return useContext(ScopeContext)
}
