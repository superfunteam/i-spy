# My Spies

A real-time picture hunt with a shared TV board and up to eight players. All artwork, fonts, music and game assets ship with the project.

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
3. Pick a spy. Leave the name blank to use the spy’s name. The first connected phone or the TV can start, pause, resume and launch a rematch.
4. Find the picture shown in the countdown. Drag a thumb on the phone to move the matching numbered sight. Lift and drag again to keep traveling. Tap **Found it!** with the center on the target. A miss locks the button for 1.35 seconds. You can still aim.
5. First earns 100 points plus up to 100 for time remaining. In multiplayer the other agents can keep playing through the fanfare and a five-second scramble. Second earns 80% of first’s points, third 70%, fourth 60%, down to 20% for eighth. The answer appears when everyone finishes or time runs out. Highest total wins, with shared wins for ties.

During the scramble, follow the compass on your phone. The arrow points from your sight to the clue. The percentage shows the distance left as a fraction of the TV board’s diagonal. The ring fills as you get closer. When the green check appears, tap **Found it!** A player who joined on the TV gets a small compass in the score strip.

**Join on TV** adds an optional player who uses a mouse or touchscreen directly on the TV board. Arrow keys aim, Shift makes smaller moves and Space fires. This also works for solo practice. A direct pointer can be faster than a thumb pad, so use only phones for a level playing field.

## Spy school

**How to play** opens a five-picture guide. The **?** buttons on the join screen, TV lobby and phones replay it. The lobby guide uses the real room code.

Practice starts as soon as you join. Match the picture on your pad to the small TV board. Follow the pointing hand and drag to move your numbered sight, then tap **Found it!** The TV shows everyone’s sights and puts a check on each trained agent. **Practice again** resets just your sight. If you joined on the TV, click the matching picture in the practice area.

There’s no timer or scoring in practice. The host or first phone can start at any time, even if someone is still practicing or reading the guide.

## Mission reports

After the last round the TV opens the leading agent’s file and each phone opens its own. Choose an agent in the standings to see their report. On a phone, tap **Scores** to open the list. Stars show the rounds that agent won. Accuracy is successful finds divided by valid guesses. Fastest time excludes pauses. A dash means no guess or no successful find.

**Share card** sends the displayed report to the device’s share sheet, or downloads it if file sharing is unavailable. The game creates the 1080 × 1350 PNG on the device. It includes the selected code name and stats without the room code or other agents’ names. Save it before starting a rematch.

## Configure a match

Pick a mode above **Host game**. The host’s browser remembers the selection. Change it for everyone from the gear in the TV lobby. The lobby shows the round counts before you start.

- **Emoji** uses only emoji boards. Choose **All** for Faces, Who farted?, Animals, Food and Stuff in rotation, or choose one emoji theme in settings.
- **Waldo** uses only illustrated scenes. Each match draws the scenes in a random order and plays every available scene before repeating one. Repeated scenes get fresh layouts and clues.
- **Shuffle** is the default. It starts with emoji and finishes with illustrated scenes, splitting the rounds evenly. An odd round goes to Waldo if there’s another distinct scene available, otherwise it goes to Emoji.

Choose 3, 5 or 10 rounds and 15, 30 or 60 seconds per round in settings. Rematches keep the mode and draw a new scene order.

Chill has 200 emoji, Classic has 378 and Chaos has 630. Toggle animated emoji, music and sound effects independently. Motion starts off if your browser requests reduced motion. In animated mode, a maximum of 36 pieces move at once, with up to three copies of each clip. The asset builder checks that the subject remains visible throughout each loop.

The opening briefing adds 2.3 seconds before the first countdown. The TV and phones use the same server deadline, including when reduced motion is on. Drag anywhere over the clue photo to aim. The sound effects switch controls the paper flips, stamp and spy fanfare.

The two ElevenLabs instrumental tracks alternate during play. A Web Audio speed curve follows the timer from 0.82× to 1.38×. The lobby has its own loop. After a host refresh, browsers may require a tap to enable audio.

## Who farted? · The Silent Stinker

Find the one suspect with a small green puff in a crowd of faces and animals. Aim at the puff or its owner. The puff stays visible with animation off. The phones show the culprit only once the scramble ends.

This case is second in the **All** emoji rotation, including the default five-round Shuffle match. To play it every round, choose **Emoji** and set **Emoji theme** to **Who farted?** in settings.

## Beach · The Great Sausage Escape

Each phone shows a large copy of the target on the touchpad throughout the hunt. Each round places 152 pieces from a pool of 176. The jetty can move to the other side of the shore. Boats, surfers and swimmers stay in the water.

The cookout starts when D12 steals a sausage. Follow the loose leash past the volleyball court to the spilled lemonade and the band. Offshore, a regatta and a dog on a surfboard compete for attention.

## Airport · Last Call for Ham

The family in matching striped pajamas has lost its dinner at security. Track the empty suitcase, the emotional support pig and the skateboarding ham through the crowd. Each round places 172 pieces from a pool of 196. Security, boarding and the coffee kiosk move around the concourse.

## Park · Popcorn Panic

The popcorn mascot has bolted. The vendor gives chase, a gull snatches a bag and a whole tub takes a seat on the coaster. Find 156 pieces drawn from 180, including 14–16 passengers, 18 airborne prizes and animals, ten midway stalls and a six-person ticket line.

Stay in the same room to ride all three coasters across games. Crimson Comet has a central loop, Gold Rush plunges through wooden trestles and Sea Serpent has two inversions. Riders, their phone clues and their scoring outlines all follow the same track angle.

## School · The Great Goose Chase

A goose has stolen the talent show trophy. The principal and a teacher with a butterfly net are in pursuit while the school band plays on. The chase can cross the stage or cut through the audience in either direction.

Each round draws 168 of 216 individual pieces. Eighty seated students fill four rows. The stairs and carpet runners move with the seating blocks, the band swaps sides with the other performers, and flying props fill the space around the marquee. The castle, space and undersea sets rotate independently of the park coasters across rematches.

## Mall · Farts in the Mall

Free samples at Bean There have caused a two-story emergency. The crowned bean mascot is on the run, with a chef and a perfume rep in pursuit. Upstairs, the air freshener counters are doing brisk business. Downstairs, the food court is still handing out chili dogs.

Each visit places 156 of 204 cutouts. Galleria, Plaza and Palms rotate through twelve storefronts with eight open at a time. Look for a sale banner, a clock with balloons or a floral arch above the escalator. The escalator and the crowd share a floor plan, so each rider lands on a real tread. Riders, shop workers, shoppers, airborne props and entire food carts can all be clues.

Play five Waldo rounds or ten Shuffle rounds to visit all five scenes.

## How the scenes shuffle

The server builds one layout per illustrated round. Story groups stay together, including the barbecue chase, the volleyball game and the runaway ham. Other slots draw without replacement. The layout mixes dense crowds with clearings and mirrors individual pieces and groups. The board stays still during play and survives a reconnect. Each phone gets the selected target and its orientation.

Chill chooses larger clues, Classic draws from the visible cast and Chaos favors small details. The server checks visibility from front to back, retries crowded layouts and excludes clues estimated below 92% visible. Hits use the same mirrored outline as the clue.

## Editing illustrated scenes

Waldo and Shuffle use the keys in `illustrations` in [themes.js](src/themes.js). Register each playable picture there once its server scene, layout and client art are ready. The mode picker and round counts update automatically.

The [mall plan](src/mall/plan.txt), [school plan](src/school/plan.txt), [park plan](src/park/plan.txt), [airport plan](src/airport/plan.txt) and [beach plan](src/beach/plan.txt) list the cast. The first two columns are original storyboard coordinates or dashes for new art. The next two specify maximum dimensions in a 2200 × 1000 world. Change group locations and placement rules in [scene-layout.js](src/scene-layout.js). Letters follow the sheet order, with numbers starting at 1 within each group. Keep the order stable to preserve IDs. Replace individual transparent WebPs in the corresponding public folder or import a full sheet with `node scripts/split-scene.js airport chase /path/to/chase.png` or `node scripts/split-scene.js beach party /path/to/party.png`.

The [mall floor plans](src/mall/architecture.js) drive both the baked backgrounds and the shop signs, escalator and passenger positions. Run `node scripts/mall-plates.js /path/to/originals` with shops.png, court.png and arcade.png to rebuild the three shopping centers. Run `node scripts/map-scene.js mall` after updating the cutouts.

School seating and stage positions live in [school/layout.js](src/school/layout.js). Run `node scripts/school-plates.js /path/to/originals` with castle.png, cosmos.png and reef.png to rebuild the scenery. Run `node scripts/map-scene.js school` after updating the cutouts.

The park uses [shared rail geometry](src/park/coasters.js) for the track art and passenger positions. Run `node scripts/park-plates.js /path/to/originals` with comet.png, rush.png and serpent.png to repaint the three plates after a track edit.

Run `node scripts/map-scene.js park`, `node scripts/map-scene.js airport` or `node scripts/map-scene.js beach` to rebuild the TV texture, sprite bounds and full silhouette masks. Commit all three generated files with any art changes. Phones use the original individual cutouts.

## Netlify deployment

The Netlify project `superfun-myspies` deploys from the `main` branch of `superfunteam/i-spy` via [Netlify Server](https://docs.netlify.com/build/server/). The included netlify.toml selects Node 24, builds with npm run build, publishes dist, and limits the server to one instance. The entry point at netlify/server/index.mjs exports a Node HTTP server with Socket.IO over WebSockets or long polling. A static upload of dist alone omits the game server. No API keys are needed at runtime.

The deployed QR code uses the current site origin. Anyone with the address and code can join from the internet while seats are available. The code is a convenient way to find a room, not a password. Select a player in the lobby to remove them. New players can join between matches.

Rooms and scores live in memory on that single instance. A redeploy or server restart clears them. Avoid publishing during a game. A disconnected TV has two minutes to reconnect in the same browser tab. A disconnected lobby player has a 30-second grace period. Reconnects during play preserve the player’s identity and score. If the host screen or the last controller disconnects, the timer freezes. Play resumes automatically once both sides reconnect. A manual pause stays paused.

## Verification

- `npm test` runs board, asset, scoring, seat and multiplayer tests.
- `npm run smoke` runs a three-round browser test against a running server with Chrome installed. It uses one TV browser, two emulated touch phones and six Socket.IO players. It checks the saved mode, lobby preview, round types and shared picture clues. Set MODE to Emoji, Waldo or Shuffle, ROUNDS to 5 or 10 for longer matches and GAME_URL to change the origin.
- `node scripts/party.js` runs a five-round Shuffle game in Chrome with a TV and four emulated touch phones. It checks a captain handoff mid-swipe, TV reload, scrambles, placements, report availability and a rematch. Set GAME_URL for a running deployment or ROUNDS for a shorter match.
- `node scripts/recovery.js` tests a laptop and one controller through two full rounds. It interrupts each connection during Who farted? and checks automatic recovery. Set THEME=Animals to repeat the test on an animal board. Set GAME_URL to the running site.
- For a local Netlify check, run `npm run build`, then `npx netlify-cli@27.33.0 dev --offline --no-open --framework '#static' --dir dist --port 8896`. In another terminal run `GAME_URL=http://localhost:8896 npm run smoke`.

## Assets

Allo by Josh Puckett is self-hosted with the ROND axis at zero. See [ART.md](ART.md) for generation prompts and asset paths, [public/credits.txt](public/credits.txt) for acknowledgments, and [public/fonts/OFL.txt](public/fonts/OFL.txt) for the font license. The optional scripts/emoji.js utility rebuilds the Noto image set using curl and sharp. The images are already included.
