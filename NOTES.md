# Critter Quest — Game Notes

## Goal
Build **Critter Quest**, a bright, colorful, super fun Pokémon-style monster-catching RPG in a **single self-contained `index.html`** (no external libraries or CDNs) designed so a **6-year-old** can easily play it on an **iPhone Safari browser** (and desktop).

## Must-Have Player Experience (6-Year-Old + iPhone Safari)
1. **iPhone Portrait Fit (`390x844`, `100dvh`)**:
   - Zero page scrolling, zero pinch-zoom, `touch-action: none`, `user-select: none`.
   - Top/middle: Crisp, vibrant HTML5 `<canvas>` game world & battle screen.
   - Bottom: Big, chunky, thumb-friendly touch controls (D-Pad on left, big `A` / `B` or action buttons on right) that work with `pointerdown`/`touchstart` + desktop keyboard (`Arrow`/`WASD` + `Space`/`Enter`).
2. **Easy for a 6-Year-Old**:
   - Short, cheerful text (2–6 words per prompt, big readable font, icons/emojis everywhere).
   - **Starter Selection**: Pick 1 of 3 cute animated starters (**Sparky** ⚡ Electric, **Sproutle** 🌿 Grass, **Bubblix** 💧 Water) with big tap cards.
   - **Overworld**: Colorful town with grass, flowers, water pond, trees, a **Heal Pad** (💖 step on it to heal all critters with sparkles), **Tall Grass** (swaying green patches that trigger wild critter encounters), and a friendly **Professor / Trophy Stand** goal (catch 3 critters or beat the Friendly Star Trainer to win a Golden Crown 👑, then keep playing!).
   - **Animated Custom-Drawn Canvas Critters**: Draw cute, expressive, recognizable cartoon creatures on Canvas (eyes, ears, tails, elemental aura, idle bounce, attack lunge, hit flash, Pokéball-style **Critter Ball** wobble + star burst!). Do NOT use plain colored rectangles for critters.
   - **Turn-Based Battle**:
     - Big colorful buttons: **⚔️ Attack** (2 fun moves, e.g. Tackle + Elemental Move), **🔴 Catch!** (throws animated Critter Ball with 1-2-3 shake!), **🍎 Berry** (heals HP), **🏃 Run**.
     - Clear HP bars (green -> yellow -> red) and level/XP stars.
     - **Party Drawer / Bar**: Tap to see caught critters & switch active critter, plus `localStorage` auto-save with a small `Reset` option.
   - **Fun Web Audio Synth SFX**: Cheerful 8-bit chiptune bleeps for steps, encounter jingle, attack hit, ball wobble, catch fanfare, and heal chime (unlocked safely on first tap, with a mute toggle button `🔊`/`🔇`).

## Round Log
- **Round 0 (Init):** Scaffolded spec. Ready for Round 1 initial playable build.
- **Round 1:** Built complete initial playable game.
- **Round 2:** Fixed critical JS crash and battle button hit-testing.
- **Round 3:** (no changes logged)
- **Round 4:** Visual and UI fixes (mute button repositioned, camera clamp, Run button added).
- **Round 5:** Battle screen visual polish.
- **Round 6:** Fixed 5 critical gameplay bugs (NaN attack, player position, iOS audio, party screen, professor/win).
- **Round 7:** World and critter polish:
  - **Cozy town paths**: Added tile type 6 (warm sandy dirt path) connecting player start, Heal Pad, Professor, and tall grass areas. Paths are walkable and have cute pebble details.
  - **2 new wild critters**: Puffowl 🦉 (purple, wing-flap attack) and Gemkit 💎 (cyan, gem-beam attack) added to WILD pool.
  - **Distinct critter features**: All critters now have pink cheek blushes. Type-specific tails/wings: Flarepup (orange tail), Droppie (blue splash tail), Puffowl (purple wings), Gemkit (diamond crystal on head).
  - **Heal Pad & Professor glow**: Pulsing golden glow animation on tiles 4 and 5 so kids notice them immediately.
  - **Catch XP reward**: Catching a wild critter now gives +10 XP to the active party member (with level-up check).

## Current Features
- ✅ Starter selection (3 critters with animated canvas drawings)
- ✅ Overworld with collision, tall grass encounters, heal pad, professor, dirt paths
- ✅ Turn-based battles with 5 action buttons (Attack, Special, Catch!, Berry, Run)
- ✅ Critter ball catch animation with wobble
- ✅ HP bars, XP, leveling (XP from both battle wins and catches)
- ✅ Party screen with swap active critter + New Game reset button
- ✅ D-Pad + A/B touch controls + keyboard support
- ✅ Web Audio SFX with mute toggle (iOS Safari compatible)
- ✅ localStorage save/load
- ✅ Golden Crown achievement + WIN screen
- ✅ Camera follows player correctly at all map positions
- ✅ Battle status banner always visible above buttons
- ✅ Ground shadows under battle critters
- ✅ Faint recovery: teleport to heal pad with full HP
- ✅ 5 distinct wild critter types with unique visual features
- ✅ Pulsing glow on Heal Pad and Professor tiles
- ✅ Dirt path network connecting key locations

## Known Issues / TODO for Next Rounds
- Add Trainer House (tile 7) and wooden fence (tile 8) sprites — collision works, sprites not yet drawn
- Ball wobble animation could use more dramatic 1-2-3 shake phases
- Add sound for ball throw vs catch success/fail distinction
- Add background music loop option
- Consider adding evolution mechanic at higher levels
- Add sparkle/particle effects on crown achievement
- Add more overworld decoration (flowers, signs, benches)
- Consider adding a second area or route beyond the town