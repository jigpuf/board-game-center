// Generated from board-game-center/navigation.tsx. Edit that file, then run node scripts/build-cra-dropin.mjs.
import { createContext, useContext } from 'react';
const NavContext = createContext(null);
const ScopeContext = createContext(null);
export function GameNavProvider({ value, scope, children, }) {
    return (<NavContext.Provider value={value}>
      <ScopeContext.Provider value={scope}>{children}</ScopeContext.Provider>
    </NavContext.Provider>);
}
export function useGameNav() {
    const value = useContext(NavContext);
    if (!value)
        throw new Error('BoardGameCenter navigation is unavailable.');
    return value;
}
export function useStyleScope() {
    return useContext(ScopeContext);
}
