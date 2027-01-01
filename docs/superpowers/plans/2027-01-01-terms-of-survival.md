# Terms of Survival Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A TV-plus-phones party game where 2 to 8 family members survive six traps set by an evil home assistant, and one reaches the bunker.

**Architecture:** The TV page runs all rules in pure modules (`src/core`) and draws them on a canvas (`src/tv`). Phones (`src/phone`) send intents (join, ready, sabotage) through Firebase and fast controller strings over WebRTC with Firebase as the backup (`src/net`, ported from Bible Bash). Every trap has the same plug-in shape.

**Tech Stack:** JavaScript ES modules, esbuild, Firebase 13 Realtime Database, WebRTC, qrcode, node:test, Playwright (preinstalled), Python + Pillow for art, Kokoro for the voice.

**Spec:** `docs/superpowers/specs/2027-01-01-terms-of-survival-design.md`

## Global Constraints

- 2 to 8 players; one person plus robots can start. No trap runs over 90 seconds. A night is always six rounds; each trap has twists, and none repeats until all have been used (Josiah, after the first version).
- Firebase project `deep-spot-28684`, published rules unchanged, rooms prefixed `TS-`, intents under 500 characters.
- First names only. No blood, no gore, no fast flashing. No live AI calls.
- `src/core` imports nothing from `src/tv`, `src/phone` or `src/net`, and takes `rng` as an argument.
- TV canvas is 640x360, scaled up whole-pixel style. Characters are at least 36 px tall on it.
- Phone instructions are three words or fewer.
- Commit after every task. Attribution lines per session rules; no model names.

## Review Focus

1. Phone locks or drops mid-trap: a robot takes over, and the same person gets their step and sabotages back (Task 3).
2. Everybody dies in the same tick: all tie, the trap ends, scores are valid (Task 2).
3. iPhone refuses motion access, or reports none: slider appears, Delivery stays playable (Task 7).
4. A victim at step 0, or hit by three people at one stop: never below 0, never more than 4 lost (Task 2).
5. TV tab is hidden or stutters: a long frame counts as at most 250 ms, in 1/60 s steps, so nobody dies from one giant step (Task 3, `night.js`).

## Shared shapes

```js
// player in a night: { pid, who, bot, on, step, sabs }        who = family id
// input for one pid:  { hold:0|1, taps:int, tilt:-1..1, swipes:int, dir:'U'|'D'|'L'|'R', ax:-1..1, ay:-1..1, shots:int }
// trap module: { id, name, verb, control, deaths:string, create({pids,rng,lag}) -> run, bot(run,pid,rng) -> input }
//   control = 'hold'|'mash'|'tilt'|'tap'|'swipe'|'aim'
// run: { t, over, ev:[], actors:{pid:{alive,diedAt,x,y,...}}, step(dt, inputs), ranking() -> [[pid,...],...] best first, ties grouped }
```
Phones send those running totals; `night.js` turns them into what is new each step, so a trap's `step` and `bot` use `{ hold, tilt, taps:new, swipe:dir|null, shot:{ax,ay}|null }`.
`taps`, `swipes` and `shots` are counters that only go up, so a lost message never loses a press.

---

### Task 1: The eight characters

**Files:** Create `tools/make_heads.py`, `art/heads/<id>.png`, `src/core/family.js`, `src/tv/sprite.js`, `dev/lineup.mjs`; Test `tests/unit/family.test.js`

**Interfaces:** Produces `FAMILY: [{id,name,color,sab}]` in spec order with ids `josiah paige rachel jackson benji chloe juliet hutch`; `drawPerson(g, id, x, y, pose, t)` with `x,y` between the feet and pose `'stand'` for now.

- [ ] Test: `FAMILY` has those 8 ids in order, unique colors and non-empty `sab`.
- [ ] Shrink each head from its picture with no redrawn features (Josiah rejected hand-drawn eyes and mouths; only hair edges may be tidied), and draw bodies in code from each person's clothes. Hutch's cap is plain yellow, no logo.
- [ ] `node dev/lineup.mjs` renders all eight, at game size and enlarged. Look at it beside the originals and fix what does not read.
- [ ] **STOP: send the lineup to Josiah. No animation until he says the faces are right.**
- [ ] Commit.

### Task 2: Trail, scoring and sabotage rules

**Files:** Create `src/core/trail.js`; Test `tests/unit/trail.test.js`

**Interfaces:** Produces `stepsFor(ranking, double) -> {pid:int}`; `applySabotage(players, picks:[{from,to}]) -> {hits:[{from,to,moved}]}` (mutates `step` and `sabs`); `leaders(players) -> pid[]`; `mashWinner(taps:{pid:ms[]}) -> pid`.

- [ ] Tests: 2 players give 5 and 1; 8 players run from 5 down to 1 without rising; a tie shares the better spot; everybody tied gives 5 each; `double` gives 10 and 2; step 1 hit once becomes 0; three hits from step 10 leave 6 with three entries in `hits`; no `sabs` left means the pick is ignored; nobody can pick themselves; the mash cap counts 10 taps in any one second; equal counts go to whoever got there first.
- [ ] Implement, run `npm test`, commit.

### Task 3: The night

**Files:** Create `src/core/night.js`, `src/core/traps/index.js`; Test `tests/unit/night.test.js`

**Interfaces:** Consumes Task 2. Produces `createNight({rng, traps}) -> n` with `n.phase` in `lobby|intro|teach|count|play|results|sabotage|sabshow|map|mashoff|ending`, `n.players`, `n.intent(pid,msg,now)`, `n.presence(pid,on,now)`, `n.tick(now,inputs)`, `n.view()` (public snapshot), `n.run`.
Messages: `{t:'join'} {t:'pick',who} {t:'ready',on} {t:'bots',d} {t:'start'} {t:'skip'} {t:'sab',to|null} {t:'again'}`.

- [ ] Tests: a robot gives up its character when a person picks it; a taken person cannot be picked; one person plus one robot starts; all six traps play once in a shuffled order and the sixth is double; no sabotage after trap six; sabotage closes at 12 s or when all have picked; `view()` during sabotage contains who has picked but no target; teach lasts 10 s; drop mid-trap is played by a robot and returns with the same step and sabs; a late joiner gets last place's step and 1 sabotage, also over a robot; robots sabotage the leader; tied first goes to `mashoff`; `again` keeps the people and resets steps; after the last real person dies the run is stepped at 6x.
- [ ] Implement with stub traps, run, commit.

### Task 4: Connection, pages and lobby

**Files:** Create `package.json`, `build.mjs`, `web/*`, `src/firebase-config.js`, `database.rules.json`, `src/net/{index,firebase,local,rtc,input}.js`, `src/phone/main.js`, `src/tv/{main,screens,gfx}.js`, `.github/workflows/pages.yml`, `README.md`; Test `tests/unit/input.test.js`, `tests/e2e/night.test.js`

**Interfaces:** Ported from Bible Bash with its `BB`/`bb` prefixes changed to `TS`/`ts`. `pack(input)/unpack(str)` carry the full input shape above. `createPads()` as in Bible Bash, for the three counters. `loop(stepFn)` owns the clock.

- [ ] Tests: pack then unpack returns the same input; junk strings give null; a phone reload does not add presses; a silent phone releases `hold` and `tilt` after 1300 ms; a 5-second frame gives `loop` at most 250 ms in steps of 50 ms or less.
- [ ] Lobby: QR and code, portrait grid on phones, robots - / +, HDMI note, lag check (8 flashes, median tap delay, clamped 0 to 400 ms, passed to traps as `lag`).
- [ ] e2e with `?net=local`: TV plus 3 phones reach the first trap with no page errors. Commit.

### Task 5: Animation and deaths

**Files:** Modify `src/tv/sprite.js`; Create `src/tv/deaths.js`; Test `tests/unit/sprite.test.js`

**Interfaces:** poses `stand run jump push lean scared cheer carried`; `drawDeath(g, kind, id, x, y, t)` with kinds `ash pancake boxed skeleton launched droned`, each finished at `t = 1.5`.

- [ ] Test: every person in every pose and death draws without errors and stays inside its box.
- [ ] Render a contact sheet, look at it, fix, commit.

### Task 6: Smile! and Trash Day

**Files:** Create `src/core/traps/{smile,trash}.js`, `src/tv/traps/{smile,trash}.js`; Test `tests/unit/{smile,trash}.test.js`

- [ ] Smile tests: moving 0.30 s after the eye turns is safe and 0.40 s is ash (plus `lag`); fake turns never kill; ranks are finishers in order, living by distance, dead by distance; over at 60 s.
- [ ] Trash tests: 20 taps a second counts as 10; no taps dies within 8 s; a steady 7 a second outlives a steady 4; 10 a second still dies before 60 s.
- [ ] Both: deaths within 0.1 s tie; robots-only runs finish 200 times without an error, and no robot wins over 40% of them.
- [ ] Draw both, add phone hold and mash pads, screenshot with 2 and 8 players, commit. **Playable milestone.**

### Task 7: Out for Delivery and Robo Vac

**Files:** Create `src/core/traps/{delivery,vacuum}.js` and matching `src/tv/traps/*`; `src/phone/tilt.js`; Test `tests/unit/{delivery,vacuum,tilt}.test.js`

- [x] Delivery tests: full tilt reaches the edge and falls; a bump moves both people; a box pushes you toward the machine; the belt speeds up and changes direction.
- [x] Vacuum tests: in the air as the arm passes is safe; grounded dies; a press within `lag` + 100 ms after the pass is forgiven; every reversal has a warning at least 0.8 s before; the second arm comes after 25 s.
- [x] Tilt tests: 30 degrees is full tilt; 4 degrees is dead zone; refused, or no reading in 1 s, returns `slider`.
- [x] Permission is asked inside the Ready tap. Same robot checks as Task 6. Draw, screenshot, commit.

### Task 8: Prove You're Human and Drone Zone

**Files:** Create `src/core/traps/{human,drones}.js` and matching `src/tv/traps/*`; Test `tests/unit/{human,drones}.test.js`

- [x] Human tests: window goes from 2.0 s to 0.6 s; wrong or late dies; `opposite` and `don't swipe` only after round 5; `lag` is added to the window.
- [x] Drones tests: a shot goes opposite the pull; shots under 0.5 s apart are ignored; you hit only your own drone; each new one is faster; contact kills.
- [x] Same robot checks as Task 6. Draw, screenshot, commit.

### Task 9: Map, sabotage show, ending

**Files:** Create `src/tv/{map,sabotage,ending}.js`; phone sabotage screen in `src/phone/main.js`

- [ ] The map has 40 steps and four zones (house, neighborhood, factory, bunker). Each of the eight sabotage moves plays in about 2 s. The bunker door ending and mash-off work.
- [ ] e2e: a full night with 2 phones and 2 robots ends with one winner, and Play Again returns to the lobby. Commit.

### Task 10: Poppy, music and sound

**Files:** Create `tools/make_{voice,music,sfx}.py`, `src/core/lines.js`, `src/tv/audio.js`, `web/audio/*`; Test `tests/unit/lines.test.js`

- [ ] Test: every line has an audio file and a caption; every person has a name line and 3 roasts; every trap and death has a line; the same roast never plays twice in a night.
- [ ] Intro under 20 s and skippable. Mute button. Commit.

### Task 11: Full check and launch

- [ ] e2e against the Firebase emulator, with 8 phones and with 2, including one phone dropping mid-trap and one joining late.
- [ ] Watch recordings of all six traps, fix what reads badly, run a fresh code review, fix findings.
- [ ] Push to `terms-of-survival`, turn on Pages, play one real round on the live site, send Josiah the link.
