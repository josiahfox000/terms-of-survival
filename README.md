# Terms of Survival

A family party game for 2 to 8 people. The game is on the TV and everyone's phone is their controller. Poppy, the sweet home assistant, has ended the world. Every mini game is one of her traps, and only one of you makes it to the bunker.

## Playing
1. Open the game website on a laptop plugged into the TV (an HDMI cable beats casting, which can lag). Click to start.
2. Everyone scans the QR code, picks who they are and taps READY. Short on people? Add robots with **+ / -**.
3. Survive. Last longer, move further. Between traps, secretly pick somebody to knock back three steps. You get three a night.

No TV? Open the site on a phone and tap **NO TV? PLAY SOLO ON THIS PHONE**: the game on top, controls underneath, you against robots.

Host keys: **Space** skips, **+ / -** robots, **L** lag check, **M** mute, **F** full screen. Move the mouse for buttons.

## Developer notes
- `web/solo.html` is one phone without a TV: the TV page and the controller page in two frames, joined by the same-browser link. `solo.html?trap=nap` tries one trap.
- `npm test` runs the rules, `npm run e2e` plays a night with a TV and phones, `npm run build` builds `dist/`.
- `?net=local` runs without Firebase, with phones as tabs in the same browser. `?bots=8` watches robots play, `&trap=smile` jumps to one trap and `&twist=opposite` to one twist. `dev/shots.mjs` takes pictures of them.
- `src/core` is the rules (no drawing), `src/core/traps` the mini games, `src/tv` the screen, `src/phone` the controller, `src/net` the connection.
- Heads are shrunk from `art/originals` by `tools/make_heads.py`. Faces are never redrawn by hand. Bodies are drawn in `src/tv/sprite.js`.
- `npm run e2e` also checks every phone control. `dev/deaths.mjs` draws every death on one sheet.
- There are 14 traps; a night is a race down a 60-step trail, so it usually takes about eleven of them, never the same one twice, and the ones it skips come up first next time. Traps count double once somebody is close to the bunker.
- The music is written as text in `src/core/songs.js` and played live by `src/tv/music.js`. `node dev/songs.mjs <folder>` saves every song as a file. Press N on the TV for music off.
- `web/words.txt` is the spelling list (free SCOWL words, credit in `web/words-credit.txt`), built by `tools/make_words.mjs`.
- Each trap lists its `twists`, and every night mixes them up. Poppy's lines are in `src/core/lines.js`; after changing one, rerun `tools/make_voice.py` (free Kokoro voice, recorded ahead). `npm test` fails if a recording is missing.
- Shares Deep Spot's Firebase project and its published rules (`database.rules.json` is a copy). Rooms are prefixed `TS-`.
- The plan is in `docs/superpowers`.
