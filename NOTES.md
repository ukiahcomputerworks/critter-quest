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
- **Round 1:** Built complete initial playable game:
  - Starter selection screen with 3 animated custom-drawn Canvas critters (Sparky ⚡, Sproutle 🌿, Bubblix 💧)
  - 12×10 tile overworld with trees, water, tall grass (35% encounter rate), heal pad (💖), professor NPC (🧑‍🔬)
  - Turn-based battle: Attack, Special Move, Catch (animated ball wobble), Berry heal, Run
  - Touch D-Pad + A/B buttons for mobile, keyboard Arrow/WASD + Space/Esc for desktop
  - Web Audio API SFX (step, hit, encounter, catch, heal) with mute toggle
  - HP bars with color transitions, XP/leveling system, party management
  - localStorage auto-save every 60 frames
  - Golden Crown goal: catch 3 critters to earn 👑
  - 100dvh layout, no scrolling, touch-action:none
- **Round 2:** Fixed critical JS crash and battle button hit-testing:
  - Fixed `ReferenceError: starterScreen is not defined` — removed undefined variable reference that crashed the game on load (canvas was blank)
  - Fixed battle button click detection — was using `b.w`/`b.h` (undefined) instead of `bw`/`bh` variables, making all battle buttons unclickable
  - Game now loads cleanly with 0 errors, starter selection renders immediately
- **Round 3:** (no changes logged)
- **Round 4:** Visual and UI fixes:
  - Moved mute button from top-left to top-right (right:80px) to avoid overlapping the star counter HUD
  - Shifted star counter text from x=8 to x=52 for extra safety margin
  - Fixed camera clamp bug: overworld camera now clamps so it never scrolls past map edges (no dark navy bar at top/bottom/left/right)
  - Added visible "🏃 Run (B)" button on battle screen as 5th button (was only accessible via B key before)
  - Repositioned battle buttons to accommodate 5-button layout with proper spacing
- **Round 5:** Battle screen visual polish:
  - Moved enemy HP box down to y=46 so the 🔊 mute button no longer overlaps it
  - Moved all 5 battle action buttons up (by1=H-175, by2=H-138, by3=H-101) so they are fully visible above the D-pad bar
  - Increased battle button height from 28px to 32px for easier tapping
  - Added always-visible rounded battle status banner above buttons showing current message or "What will you do?"
  - Enlarged battle critters (player 1.5x, enemy 1.3x) with soft oval ground shadows for a more alive feel
  - Updated click hit-test `bh` to match new 32px button height

## Current Features
- ✅ Starter selection (3 critters with animated canvas drawings)
- ✅ Overworld with collision, tall grass encounters, heal pad, professor
- ✅ Turn-based battles with 5 action buttons (Attack, Special, Catch!, Berry, Run)
- ✅ Critter ball catch animation with wobble
- ✅ HP bars, XP, leveling
- ✅ Party screen (tap to view caught critters)
- ✅ D-Pad + A/B touch controls + keyboard support
- ✅ Web Audio SFX with mute toggle (positioned top-right, no overlap)
- ✅ localStorage save/load
- ✅ Golden Crown achievement
- ✅ Camera clamped to map boundaries
- ✅ Battle status banner always visible above buttons
- ✅ Ground shadows under battle critters

## Known Issues / TODO for Next Rounds
- Critter drawings could be more detailed/expressive (add tails, more distinct features per type)
- Ball wobble animation could use more dramatic 1-2-3 shake phases
- Add reset button in party screen
- Add more wild critter variety
- Add sound for ball throw vs catch success/fail distinction
- Improve professor interaction (dialogue box)
- Add background music loop option
- Consider adding evolution mechanic at higher levels
- Add visual feedback when player walks on heal pad (sparkle animation)