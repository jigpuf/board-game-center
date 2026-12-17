import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.kman.boardgamecenter',
  appName: 'Board Game Center',
  webDir: 'dist',
  backgroundColor: '#10211a',
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#10211a',
  },
}

export default config
