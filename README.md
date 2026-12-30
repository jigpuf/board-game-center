# Board Game Center

Twenty-two offline-ready board games, build **v17**, on one screen: Tic Tac Toe, Super Tic Tac Toe, Connect 4, Checkers, Chess, Backgammon, Phase 10, Catan, Clue, Guess Who, Labyrinth, Battleship, Scrabble, Risk, Qwirkle, 7 Wonders, Hangman, Wordle, Rampart, Minesweeper, Carcassonne, and Tank Artillery.

Play is local pass-and-play. Hands, notes, and fleets stay on the device. After the app has loaded once, it keeps working with no network.

## Online

Play in the browser: [https://jigpuf.github.io/board-game-center/](https://jigpuf.github.io/board-game-center/)

The site is published by the **Deploy GitHub Pages** workflow (`.github/workflows/deploy-pages.yml`) on every push to `main`. That workflow turns GitHub Pages on and sets **Source** to **GitHub Actions** the first time it runs. If the deploy still reports that Pages is missing, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**, then rerun the workflow.

Netlify works with zero extra config. `netlify.toml` runs `npm run build` and publishes `dist`. Connect the repo and deploy.

## Intel Mac

Download the Intel disk image from [Releases](https://github.com/jigpuf/board-game-center/releases) (the **v14** release): `Board Game Center-1.0.0-x64.dmg`. The matching zip is `Board Game Center-1.0.0-x64.zip`. The same files are also uploaded as artifacts on the **Build Mac app** workflow.

The workflow also publishes Apple Silicon builds. Those file names contain `arm64`.

The app is not signed with an Apple Developer certificate, so Gatekeeper blocks the first open.

- Right-click **Board Game Center**, choose **Open**, then **Open** again.
- Or open **System Settings → Privacy & Security** and click **Open Anyway**.

After that, a normal double-click is enough. Local packaging steps are in `README-MAC.md`.

## iPad

**Add to Home Screen.** Open [https://jigpuf.github.io/board-game-center/](https://jigpuf.github.io/board-game-center/) in Safari, tap the **Share** button, then **Add to Home Screen**. After Safari has loaded it once, the icon plays offline. This copy does not expire.

**Native app.** The **Build iPad app** workflow builds an unsigned iOS app and uploads `BoardGameCenter-v14-unsigned.ipa`. On pushes to `main` and on `v*` tags, that file is also attached to the GitHub Release.

- Install with Xcode and a free Apple ID (the copy lasts 7 days, then press Run again). Steps are in `README-IPAD.md`.
- Or sideload `BoardGameCenter-v14-unsigned.ipa` from Releases or the Actions artifacts. A sideload tool signs it with your Apple ID before the iPad will install it.

## Develop

```bash
npm ci
npm test
npm run dev      # http://127.0.0.1:43123
npm run build
npm run build:mac
npm run cap:sync
```

`vite.config.ts` sets `base: './'`, so the production bundle loads under `/board-game-center/` on GitHub Pages, `/` on Netlify, Electron `file://`, and Capacitor iOS.

Game rules live in `board-game-center/games/<id>/logic.ts`. Tests live in `src/games/<id>/`. `src/App.tsx` renders `<BoardGameCenter />`.
