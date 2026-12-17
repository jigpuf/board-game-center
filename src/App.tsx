import { BoardGameCenter } from '../board-game-center/BoardGameCenter.tsx'
import { directoryBase, takePagesRedirect } from './basePath'

function restorePagesRedirect(): void {
  if (typeof window === 'undefined') return
  const redirect = takePagesRedirect(window.sessionStorage)
  if (!redirect) return
  const here = window.location.pathname + window.location.search + window.location.hash
  if (redirect !== here) window.history.replaceState(null, '', redirect)
}

export default function App() {
  restorePagesRedirect()
  return <BoardGameCenter basePath={directoryBase(import.meta.url)} />
}
