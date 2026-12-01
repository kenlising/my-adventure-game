// =====================================================================
//  HINTS: helpful tips that show up ONCE, the first time something
//  happens (like the first time you see a mantis shrimp).
//  Each hint has:
//    id    - a name, so we remember it's been shown
//    when  - a check that says "now's the time to show this"
//    text  - the tip (or a function that returns it, if it depends on your animal)
// =====================================================================

const HINTS = [
  { id: "start", when: () => true,
    text: "Find the key somewhere far away! The minimap fills in as you explore." },
  { id: "mantis", when: () => shrimpVisible({ kind: "mantis", state: "normal" }),
    text: "Teal MANTIS shrimp charge when they see you! Step sideways, or use your special skill (SHIFT) to be safe." },
  { id: "urchin", when: () => urchinOnScreen(),
    text: "Purple SEA URCHINS are spiky! Lure a charging mantis shrimp into one." },
  { id: "kelp", when: () => hiddenInKelp(player),
    text: "You're hiding in the kelp! Mantis and pistol shrimp can't see you here." },
  { id: "nest", when: () => anyVisibleTile((col, row) => map[row][col] === "N" && isExplored(col, row)),
    text: "A SHRIMP NEST keeps hatching shrimp! Breathe fire on it to burn it down fastest." },
  { id: "crack", when: () => anyVisibleTile((col, row) => map[row][col] === "C" && isExplored(col, row)),
    text: () => player.animal === "seal" ? "That wall looks cracked... land a BOUNCE next to it!"
              : player.animal === "puffin" ? "That wall looks cracked... FLY into it!"
              : "That wall looks cracked... DIVE into it!" },
  { id: "dark", when: () => darkRooms.some(r => insideRoom(r, tileOf(player).col, tileOf(player).row)),
    text: "It's dark in here... shrimp could be anywhere!" },
  { id: "pistol", when: () => shrimpVisible({ kind: "pistol", state: "normal" }),
    text: "Blue PISTOL shrimp shoot bubbles! When its claw glows, step aside." },
  { id: "hermit", when: () => shrimpVisible({ kind: "hermit", state: "normal" }),
    text: "HERMIT crabs hide in shells: ice bounces off, but fire breath cooks them!" },
  { id: "frozen", when: () => shrimpVisible({ state: "frozen" }) && player.animal !== "puffin",
    text: () => player.animal === "seal"
      ? "Combo: land a BOUNCE next to a frozen shrimp to SHATTER it!"
      : "Combo: DIVE into a frozen shrimp to SHATTER it!" },
  { id: "steam", when: () => player.spicyTime > 0 && player.iceCubes > 0,
    text: "Combo: freeze a shrimp with ice, then breathe fire on it to STEAM it!" },
  { id: "boss", when: () => bossAlive(),
    text: "Hit the Prawn King with ice and fire. Make him crash into a wall: dazed, he takes double damage!" },
  { id: "butteredMantis", when: () => shrimpVisible({ kind: "mantis", state: "buttered", anywhere: true }),
    text: "Your buttered mantis charges at enemy shrimp for you!" },
];

// Is there a shrimp of this kind and/or state on screen (or anywhere)?
function shrimpVisible({ kind, state, anywhere = false }) {
  return enemies.some(s =>
    (!kind || s.kind === kind) && (!state || s.state === state) && (anywhere || onScreen(s))
  );
}

const hintsShown = {};
let hintCooldown = 0; // frames before the next hint may appear (so they don't pile up)

// Called every frame from core/update.js.
function checkHints() {
  if (hintCooldown > 0) {
    hintCooldown -= 1;
    return;
  }
  for (const h of HINTS) {
    if (!hintsShown[h.id] && h.when()) {
      hintsShown[h.id] = true;
      message = "TIP: " + (typeof h.text === "function" ? h.text() : h.text);
      hintCooldown = 240; // 4 seconds before another tip
      return;
    }
  }
}

// Is a thing on screen right now?
function onScreen(thing) {
  const t = tileOf(thing);
  return tileOnScreen(t.col, t.row); // enemies/respawn.js
}
