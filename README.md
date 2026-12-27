# My Spies

A real-time emoji hunt with a shared TV board and up to eight players. All artwork, fonts, music and game assets ship with the project.

## Play online

Open [myspies.superfun.games](https://myspies.superfun.games) on the TV or a connected computer. Select **Host game** and have everyone scan the QR code. Phones can join on Wi-Fi or cellular data. The game connects over HTTPS and upgrades to secure WebSockets where available. If a network blocks WebSockets, the controller can keep playing over HTTPS long polling. Internet access is required for a hosted room.

## Play locally

Use Node.js 24 and npm. In the project directory, run

```sh
npm ci
npm start
```

1. Open [localhost:4173](http://localhost:4173) on the computer connected to the TV. Click **Host game** and use the fullscreen control.
2. On the same Wi-Fi, scan the QR code with a phone. Alternatively, visit the address beneath it, select **Join game**, and enter the three digits. A phone on a guest network may be unable to reach the host. If you have a VPN or multiple network adapters, open the site on the TV using the computer’s Wi-Fi IP address to force that address for the QR code.
3. Each player enters a code name and picks a spy. The first connected phone or the TV can start, pause, resume and launch a rematch.
4. Find the emoji shown in the countdown. Drag a thumb on the phone to move the matching numbered sight. Lift and drag again to keep traveling. Tap **Found it!** with the center on the target. A miss locks the button for 1.35 seconds. You can still aim.
5. First hit wins 100 points plus up to 100 for time remaining. Highest total wins, with shared wins for ties. The board reveals the answer even on timeout.

**Join on TV** adds an optional player who uses a mouse or touchscreen directly on the TV board. Arrow keys aim, Shift makes smaller moves and Space fires. This also works for solo practice. A direct pointer can be faster than a thumb pad, so use only phones for a level playing field.

## Configure a match

Use the gear on the title screen or in the lobby. Choose 3, 5 or 10 rounds, 15, 30 or 60 seconds each, and Faces, Animals, Food, Stuff or Shuffle. Shuffle cycles through those four sets. Chill has 200 emoji, Classic has 378 and Chaos has 630. Toggle animated emoji, music and sound effects independently. Motion starts off if your browser requests reduced motion. In animated mode, a maximum of 36 pieces move at once, with up to three copies of each clip. The asset builder checks that the subject remains visible throughout each loop.

The two ElevenLabs instrumental tracks alternate during play. A Web Audio speed curve follows the timer from 0.82× to 1.38×. The lobby has its own loop. After a host refresh, browsers may require a tap to enable audio.

## Netlify deployment

The Netlify project `superfun-myspies` deploys from the `main` branch of `superfunteam/i-spy` via [Netlify Server](https://docs.netlify.com/build/server/). The included netlify.toml selects Node 24, builds with npm run build, publishes dist, and limits the server to one instance. The entry point at netlify/server/index.mjs exports a Node HTTP server with Socket.IO over WebSockets or long polling. A static upload of dist alone omits the game server. No API keys are needed at runtime.

The deployed QR code uses the current site origin. Anyone with the address and code can join from the internet while seats are available. The code is a convenient way to find a room, not a password. Select a player in the lobby to remove them. New players can join between matches.

Rooms and scores live in memory on that single instance. A redeploy or server restart clears them. Avoid publishing during a game. A disconnected TV has two minutes to reconnect in the same browser tab. A disconnected lobby player has a 30-second grace period. Reconnects during play preserve the player’s identity and score. If the host screen or the last controller disconnects, the timer freezes. Play resumes automatically once both sides reconnect. A manual pause stays paused.

## Verification

- `npm test` runs board, asset, scoring, seat and multiplayer tests.
- `npm run smoke` runs a three-round browser test against a running server with Chrome installed. It uses one TV browser, one emulated touch phone and seven Socket.IO players. Override the origin with GAME_URL for a different local port.
- `node scripts/recovery.js` tests a laptop and one controller through two full rounds. It interrupts each connection during Animals and checks automatic recovery. Set GAME_URL to the running site.
- For a local Netlify check, run `npm run build`, then `npx netlify-cli@27.33.0 dev --offline --no-open --framework '#static' --dir dist --port 8896`. In another terminal run `GAME_URL=http://localhost:8896 npm run smoke`.

## Assets

Allo by Josh Puckett is self-hosted with the ROND axis at zero. See [ART.md](ART.md) for generation prompts and asset paths, [public/credits.txt](public/credits.txt) for acknowledgments, and [public/fonts/OFL.txt](public/fonts/OFL.txt) for the font license. The optional scripts/emoji.js utility rebuilds the Noto image set using curl and sharp. The images are already included.
