/** Directory the built app was loaded from, so routes stay under GitHub Pages, Netlify, Electron, and Capacitor. */
export function directoryBase(moduleUrl: string): string {
  const path = new URL('..', moduleUrl).pathname.replace(/\/$/, '')
  return path === '' ? '/' : path
}

export function takePagesRedirect(storage: Pick<Storage, 'getItem' | 'removeItem'>): string | null {
  const redirect = storage.getItem('bgc-redirect')
  if (!redirect) return null
  storage.removeItem('bgc-redirect')
  return redirect
}
