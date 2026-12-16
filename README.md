# Quiet Quest 🚀🪐

A classroom app that rewards quiet working time. While the class works quietly, a
spaceship flies toward lush alien planets; when it gets too noisy, the ship drifts
back. At each planet the class lands and meets the strange, friendly creatures that
live there. You can also reward individual students with stars, ranks, and the right
to name a newly discovered creature.

Made for ages 9 and up. Runs entirely on your computer.

On the way, quiet time earns three calm, silent sights per leg (space whales, a comet,
a meteor shower and more), and the target planet grows steadily bigger. At each stop
the ship dives through the planet's clouds, flips, and lands on its legs; when you
continue, it blasts off back into space. Every species has one thing it's known for
(playing tag, herding, napping, greeting visitors…), shown on the arrival card and in
the Field Guide. Listening is off during landings and take-offs. If the computer is set
to reduce motion, the landing is shorter and gentler.

## Two adventures

Pick one in the first-time setup, or switch any time in **Teacher settings → Voyage &
backups** (or **Quest & backups**). Both keep their own progress; the crew, stars,
settings and quiet-time chart are shared.

- 🚀 **Space voyage**: the ship flies from planet to planet, as above.
- 🏰 **Knight’s Quest**: a knight rides across the countryside from castle to castle in
  search of the Crazy Princess. Quiet time keeps the horse galloping; too much noise
  spooks it back. Twice on every road a naughty troublemaker blocks the way (a goblin
  painting spots on the sheep, a troll who pinched the bridge planks, a hiccupping baby
  dragon…). The knight plays a silent lute and the class wins them over by being quiet:
  a mischief meter drains, then the troublemaker giggles and runs home, nods off, or
  cheers up and becomes a friend. Nobody fights and nobody gets hurt. At each castle the
  knight rides into the courtyard, meets the friends made on the way, and finds a clue
  that the Princess was there; at the Topsy-Turvy Tower, the class finally finds her.
  The **Rogues’ Gallery** (key **G**) keeps every troublemaker won over, and a student
  can name one.

## Running it

**Online:** open **https://srosrv.github.io/quiet-quest/**. It's still all on your
computer: the page only loads the app, and the class's data never leaves the browser.
Browsers remember the microphone permission for a website, so this is the easiest way.

**Offline:**

1. Download it (on GitHub: **Code → Download ZIP**), unzip it and double-click
   **`index.html`**. Chrome or Edge works best (Firefox works too).
2. Follow the setup: choose the microphone, do a 10-second silence check, pick how
   quiet the class should be, and pick how many minutes of quiet each planet takes.
3. Press **F** for full screen and put it on the projector.

There's nothing to install and no internet connection is needed. You can copy the
folder to a USB stick to run it on another computer. The class's data stays in the
browser it was made in, so to move that too, use **Save backup file** and **Load backup
file** (see Privacy).

No microphone handy? Choose **Try it without a microphone** to use the noise simulator
(also handy for showing the class how it works). While it's on, the screen says so, and
pretend quiet doesn't count toward the quiet-time totals. The first time you use a real
microphone, the app runs the silence check.

## Teacher controls

| Key | What it does |
| --- | --- |
| **Space** | Pause / resume (“in orbit”: the ship holds still, e.g. while you’re talking) |
| **C** | Award a star to a student |
| **G** | Field Guide (space) or Rogues’ Gallery (knight); let a student name one |
| **T** | Teacher settings: microphone, quiet level, crew names, backups |
| **F** | Full screen |
| **Esc** | Close a panel |

The same buttons are in the top-right corner of the screen.

The Knight’s Quest draws a detailed 3D countryside with soft shadows. If a computer
struggles, it lowers the detail by itself after a few seconds. To choose instead, use
**Teacher settings → Extras → Graphics** (Automatic, High or Standard).

## How the noise rules work

- The silence check measures your room’s normal background hum (fans, projector), *for
  that microphone*. If you switch to a different mic, the app asks for a fresh 10-second
  silence check so it judges the class fairly.
- The quiet levels allow this much noise above that hum: **Silent** +6 dB,
  **Whisper** +12 dB, **Quiet work** +18 dB. Fine-tune it in teacher settings.
- The app listens to the *median* loudness over the last 2 seconds, so a dropped
  book or a cough doesn’t count.
- Too loud → **Turbulence!** for 4 seconds (a warning, no change). Still too loud →
  **Drifting back…** until it’s quiet again.
- The ship never drifts back past a planet it has already reached.
- Listening pauses during celebrations (and 3 seconds after) so cheering doesn’t count.
- If the microphone is unplugged, muted, or hears pure silence, the ship holds still
  and a message says what to fix. It never drifts back because of a broken mic.
- The app makes no sounds while it’s listening.

## Rewards for individual students

- Add first names or nicknames in **Teacher settings → Crew** (paste a whole list
  at once if you like).
- Press **C**, tap a name, optionally pick a reason (Helping, Great focus, Kindness,
  Effort) and award a star: a celebration fills the screen.
- Stars add up to ranks: Cadet → Navigator (5) → Pilot (12) → Commander (20) → Captain (30)
  in space, and Page → Squire → Knight → Champion → Legend on the Knight’s Quest.
- In the **Field Guide** or **Rogues’ Gallery**, let a student name a creature or a
  troublemaker; the name is credited to them.
- “Undo last star” fixes mis-taps. The crew list is always alphabetical, never a leaderboard.

## Privacy

- The microphone only measures loudness. No audio is recorded, stored or sent.
- Everything (settings, names, stars, discoveries) is saved in this browser on this
  computer. The page is locked so it *can’t* make network connections.
- Clearing the browser’s data would erase it, so use **Teacher settings → Voyage &
  backups → Save backup file** now and then. **Load backup file** restores it, on
  this computer or another (each computer keeps its own microphone setup and Graphics choice).
- **Erase everything** wipes all Quiet Quest data from this computer.

## For developers

Plain HTML, CSS and JavaScript with no build step. Scripts are classic `<script>` files
sharing one global `QQ` object, so the page works from `file://`.

- `js/core/`: pure logic (storage, noise rules, voyage, crew, field guide). No DOM.
- `js/audio/`: microphone metering and synthesized sound effects.
- `js/core/worlds.js`: the world registry; each world supplies its words, scenes and hooks.
- `js/scenarios/space/`: the space voyage (planets, creatures, ship, scenes).
- `js/scenarios/knight/`: the Knight’s Quest (castles, road and troublemakers, the ride,
  courtyards, clues, model kit, lighting and the quality levels). `sculpt.js` turns soft lumps
  of clay into jointed characters and `puppet.js` moves them (reaching, faces, springy bits).
- `js/assets/knight-*.js`: the Knight’s Quest models (trees, plants, rocks, village and
  castle pieces, and props), packed as base64 glTF by
  `tools/build-knight-assets.py` so they load from `file://`. Only the knight world loads them.
- `js/ui/`: setup, HUD, panels, celebrations.
- `vendor/three.js`: three.js r187 converted from ES modules to a classic script by
  `tools/vendor-three.py` (browsers won't load modules from `file://`).
  `vendor/three-addons.js` (glTF loader and helpers) is made the same way by
  `tools/vendor-three-addons.py`.

Run the tests: the logic, plus the setup screens on a stand-in page (uses macOS’s
built-in JavaScriptCore, so no Node is needed):

```bash
tests/run.sh
```

Dev helpers: `python3 tools/serve.py` serves the folder without caching;
`tools/scene-lab.html?scene=surface&stop=3` and `tools/creature-lab.html?stop=0`
preview scenes and creatures (add `&landing=1` to a surface scene to watch a landing,
`&sight=whales` to a travel scene for a sight). Add `#demo` to the app URL to skip
setup with the simulator, `#demo&fast` for 15-second legs, and `&reduced` to try the
reduced-motion landing. For the knight, add `world=knight` to the scene lab
(`&scene=travel`, `&scene=surface&clue=kite`, or `&scene=foes` for the troublemaker line-up).
`tools/ui-check.html?world=knight` opens every screen at nine window sizes and lists any text that
spills out or overlaps (it never touches saved data).

## Credits

- [three.js](https://threejs.org/) (MIT licence, see `vendor/three-LICENSE.txt`).
- Knight’s Quest models by [Quaternius](https://quaternius.com/), released as CC0 (public
  domain): Stylized Nature MegaKit, Medieval Village MegaKit and Fantasy Props MegaKit.
  Recoloured and rearranged for this app. The characters and animals are sculpted in code.
