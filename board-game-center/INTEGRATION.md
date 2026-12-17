# Integration

The Create React App drop-in is the generated folder `drop-in/board-game-center`. Copy that folder, not this TypeScript source tree. Instructions for `npx create-react-app` are in `drop-in/board-game-center/INTEGRATION.md`.

Regenerate the JavaScript after changing these sources:

```bash
node scripts/build-embed-css.mjs
node scripts/build-cra-dropin.mjs
```
