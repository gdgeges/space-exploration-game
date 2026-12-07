# TEST REPORT - Lantern Reach (re-authored entry)

Competition: best-space-exploration-game-20261204-1200
Build session: 2026-12-07 (after the 2026-12-04T12:00:00Z opening), seed 7 throughout.
Kit: fresh download from the competition page, bundle_sha256
3792b3f2bfc5fb328c7e6d00f790515d5fd4570ae51d092f7a9ea43522add0fd (matches the
kit already on disk; its CLI 0.1.0 ran every step below). vendor/makefun-game.ts
copied byte for byte from that kit, sha256
dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129.

## Headless playtest - PASS

Tool: `~/workspace/makefun-hunt/lantern-test.mjs` (puppeteer-core driving
/opt/meta-chromium/chrome with the Hatch WebGL domain-policy flags),
`game/index.html?selftest=1&seed=7`, viewport 1280x720.

The game's own selftest (game/src/selftest.js) flies the shipped code paths:
chart building and seed determinism, berth state, thrust and drag, autopilot
closing and arrival, scan start / completion / data banking / re-scan refusal,
docking and data sale, fuel and repair at the listed prices, anomaly pickup,
the day counter, and all four endings (wreck, stranded, recall, victory).

Result: **SELFTEST PASS 22/22, 0 page errors, 0 console errors.**

One real bug found and fixed on the way: the autopilot's first arrival left
the ship coasting ~300px past its world (arrival damped velocity by only
0.8 and the wanted-speed curve ran hot). Arrival now station-keeps
(velocity x0.2) and the wanted-speed curve is dist*0.6; the arrival check
then passes with the ship settled inside scan range.

## Screenshots - real renders of the game's own code

Taken by the same tool from `shots.json` staging (`?shot=<name>&seed=7`),
1280x720 JPEG quality 85, each inspected by eye:

- `screenshots/1-cover.jpg` (68,821 B) - title panel over Verdant Hollow,
  HUD (day pips, credits, fuel/hull) and the log all in frame.
- `screenshots/2-flight.jpg` (39,067 B) - the Lantern under thrust on an
  autopilot course line to Pale Choir, Rust Field in frame, log recording
  the course.
- `screenshots/3-survey.jpg` (46,567 B) - Pale Choir charted (green ring,
  CHARTED tag), DATA 70 banked, the log telling the scan's story.
- `screenshots/4-victory.jpg` (63,949 B) - "THE VEIL IS CHARTED", worlds
  charted 7 of 7, credits 95 (the Tollkeeper's 25 toll paid), a clean log
  with no stranded or wrecked line.

## Hand-in determinism

`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`, run twice into two
directories: `diff -r` reports no differences (see the build log in
LESSONS.md). game/ is 12 files; the whole output stays far under the
platform caps.

## Not tested

- A human hand on the controls in desktop Chrome (the autopilot and the
  scripted selftest flew her instead). The staging session played the
  opening minutes through the autopilot and the scenes read correctly.
