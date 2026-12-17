# Embed Board Game Center in Create React App

This folder is plain JavaScript. Copy it into a Create React App project at `src/board-game-center`. Create React App only compiles files inside `src`, and this build does not need TypeScript.

It was checked with `npx create-react-app` (react-scripts 5.0.1), which installed React 19.3.1. No TypeScript package is required. The host does not add a router. The component does not style `html` or `body`.

`npm start` and `npm run build` are the commands to run. Create React App prints a warning that `chess.js` refers to a missing `chess.ts` source map. The build still finishes, and chess plays. The sample `src/App.test.js` still looks for the words “learn react”, so delete that file or change the test if you run `npm test`.

## Install

From the host project, after `npx create-react-app`:

```bash
npm install chess.js@1.4.0 @radix-ui/react-dialog@1.3.1 @radix-ui/react-slot@1.5.0 class-variance-authority@0.7.1 clsx@2.1.1 tailwind-merge@3.7.0
```

`react` and `react-dom` stay on the versions Create React App installed. Do not install Tailwind and do not install TypeScript for this folder. The component imports `board-game-center.css` itself. Scrabble and Risk do not add packages. The word list is already in this folder and loads only when Scrabble opens.

## Use

Replace `src/App.js` with:

```jsx
import { BoardGameCenter } from './board-game-center'

export default function App() {
  return (
    <div style={{ height: '100vh' }}>
      <BoardGameCenter />
    </div>
  )
}
```

Then start the app the usual way:

```bash
npm start
```

The wrapper gives the parlor a real height. The component fills that box.

On the first render the component adds a Google Fonts stylesheet for Fraunces and Outfit. If that request is blocked, headings fall back to Georgia and the rest to the system sans serif.

Navigation stays inside the component. Pass `basePath` only when the open game should show up in the URL and the browser back button should return to the lobby:

```jsx
<BoardGameCenter basePath="/games" />
```

That uses `history.pushState`. It does not need React Router. Omit `basePath` when the host already owns the URL.

`className` is added on the root element if the host needs a layout hook.

## Styles

Class names are prefixed `bgc:` (`bgc:flex`, `bgc:bg-ink`). The parlor background, the button reset, and the maze animation apply only under `.bgc-root`. Theme variables use a `--bgc-` prefix. The stylesheet also registers Tailwind’s `--tw-*` custom properties, scoped to `.bgc-root`, so they do not restyle the rest of the page.

How to play manuals render inside the component root, so they pick up the same styles.

## Vite or TypeScript hosts

A Vite app can copy this same folder into `src/board-game-center` and use the `App.js` snippet above (or the `.tsx` equivalent with a default or named export). These files are already JavaScript, so the host does not compile TypeScript inside the folder.

If you maintain this repository, the TypeScript sources live in `board-game-center/` and `node scripts/build-cra-dropin.mjs` regenerates this folder.
