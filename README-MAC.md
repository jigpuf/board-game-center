# Board Game Center on a Mac

This is the same parlor of twenty-one games. One project builds the iPad app and the Mac app. These steps are for the Mac on your desk. They work on an Intel Mac and on an Apple Silicon Mac.

The packaged app does not need the internet. After it is in Applications, you open it with a double-click. You do not leave a terminal running.

## 1. Unzip the project

Unzip `board-game-center-ipad-mac-v14.zip` into a folder you can find again, for example:

`~/Code/board-game-center-app`

You need Node.js on the Mac. If `node -v` in Terminal says it cannot find the command, install the current LTS from [nodejs.org](https://nodejs.org).

## 2. Install the project

Open Terminal, go to that folder, and install:

```bash
cd ~/Code/board-game-center-app
npm install
```

## 3. Build the Mac app and put it in Applications

```bash
npm run build:mac
```

That builds the games, then packages **Board Game Center.app** for both Intel (`x64`) and Apple Silicon (`arm64`). Look in:

- `release/mac/` on the Intel build
- `release/mac-arm64/` on the Apple Silicon build

Drag **Board Game Center.app** from the folder that matches your Mac into **Applications**.

The app is not signed with an Apple Developer certificate, so the first time macOS may say it cannot be opened. Control-click the app, choose **Open**, then **Open** again. After that, a normal double-click is enough.

A disk image is also written next to the app folder (`Board Game Center-*.dmg`). You can use that instead of the folder if you prefer.

## 4. Or just open a window

If you only want to play right now and do not want a copy in Applications:

```bash
npm run mac
```

That builds the games and opens the window. Closing the window leaves the app in the Dock until you quit it from the Board Game Center menu.

## The iPad build is in the same folder

`README-IPAD.md` is the Xcode path. You do not need Xcode for the Mac app, and you do not need this Mac packaging for the iPad.
