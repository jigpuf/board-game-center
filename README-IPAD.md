# Board Game Center on an iPad

This is the same parlor of twenty-one games, packaged so it runs as an iPad app. You need a Mac with Xcode. The iPad connects with a USB cable. A free Apple ID is enough to install it on your own iPad.

The app stays on the iPad. It does not need the internet after it is installed. Letters on the screen are stored in the project, not loaded from the web.

## Install Xcode

1. Open the App Store on the Mac and install **Xcode**. It is large. Let it finish.
2. Open Xcode once and accept the license. If it offers extra components, install those too.
3. Plug the iPad into the Mac with a USB cable. Tap **Trust** on the iPad if it asks.

## Turn on Developer Mode on the iPad

1. On the iPad, open **Settings**.
2. Go to **Privacy & Security**.
3. Scroll to **Developer Mode** and turn it on.
4. The iPad restarts. Confirm that you want Developer Mode.

Developer Mode appears after the iPad has been plugged into a Mac that is running Xcode at least once. If you do not see it, open Xcode with the iPad connected, then look again.

## Build the app

Open Terminal on the Mac, go to this folder, and run:

```bash
cd /Users/kman/Code/bored
npm install
npm run build && npx cap sync ios
npx cap open ios
```

If this folder is somewhere else, `cd` there instead. `npm install` downloads the tools. `npm run build` makes the game pages. `npx cap sync ios` copies those pages into the Xcode project. `npx cap open ios` opens Xcode.

## Sign it and press Run

1. In Xcode’s left sidebar, click the blue **App** project at the top.
2. Select the **App** target.
3. Open the **Signing & Capabilities** tab.
4. Check **Automatically manage signing**.
5. In **Team**, choose your Apple ID. If the list is empty, choose **Add an Account…** and sign in with a free Apple ID.
6. The bundle id should stay `com.kman.boardgamecenter`. If Apple says it is already in use, Xcode will offer to change it. Let it.
7. At the top of Xcode, next to the Run button, choose your iPad. It should appear as a real device, not a simulator. Simulators also work if you only want to look.
8. Press the **Run** button (the triangle). The first build takes a few minutes.

The project is iPad only. Portrait and landscape both work. An iPhone will not appear as a valid destination.

## Trust the app on the iPad

The first time you run it, the iPad may say the developer is not trusted.

1. On the iPad, open **Settings**.
2. Go to **General**.
3. Open **VPN & Device Management**.
4. Under **Developer App**, tap your Apple ID.
5. Tap **Trust**, then trust again.

Go back to the home screen and open **Board Game Center**.

## The seven-day limit

A free Apple ID can install the app, but Apple expires that copy after **7 days**. The games and scores were never stored, so nothing is lost except the icon. Plug the iPad back in, open this project in Xcode, and press **Run** again. That renews the week.

A paid Apple Developer account ($99 a year) removes that weekly expiry. You do not need one to play.

## Add to the Home Screen without Xcode

If you only want an icon and you have the site open in Safari on the iPad:

1. Open the parlor in Safari.
2. Tap the **Share** button.
3. Tap **Add to Home Screen**.
4. Name it Board Game Center and tap **Add**.

That home-screen app works offline after Safari has loaded it once. It is the same games. It is not the Xcode install, so it does not need a developer trust step, and it does not expire after 7 days. Use this when you cannot open Xcode.

## Play

Pick a game, then pass the iPad when the screen says so. Drag pieces with a finger in checkers, chess, backgammon, Scrabble, Qwirkle, Battleship, and Labyrinth. Tap still works everywhere a drag works.
