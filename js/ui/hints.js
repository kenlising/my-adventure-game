// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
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
  { id: "noticed", when: () => enemies.some(s => isNoticing(s)), // enemies/notice.js
    text: "A yellow \"!\" means a shrimp SPOTTED you: it'll chase you for a bit! Fight back, or lose it behind walls or in kelp." },
  { id: "bop", when: () => player.weapon === "none" && !powerUsesWeaponButton() &&
                           enemies.some(s => isBadShrimp(s) && directionTo(player, s).distance < 90),
    text: () => "No weapon? " + (isTouch ? "Tap BOP" : "Press SPACE") + " to BOP a shrimp right in front of you!" },
  { id: "snack", when: () => snacks.length > 0, // world/snacks.js
    text: "A beaten shrimp dropped a FISH SNACK! Eat it for +1 health, before it swims away." },
  { id: "streak", when: () => streakMultiplier() > 1, // enemies/combat.js
    text: "STREAK! Beat shrimp quickly, one after another, for double, triple, even x4 points!" },
  { id: "puffer", when: () => shrimpVisible({ kind: "puffer", state: "normal" }),
    text: "Yellow PUFFERFISH puff up when you get close, then shoot spikes all around! Back off when one swells." },
  { id: "eel", when: () => enemies.some(s => s.kind === "eel" && s.hole && tileOnScreen(s.hole.col, s.hole.row)),
    text: "Bubbles coming out of a wall? An EEL lives in there! It lunges when you stop in front of its hole. Make it miss, then hit it while it's tired." },
  { id: "champion", when: () => enemies.some(s => s.champion && s.state === "normal" && onScreen(s)),
    text: "A glowing CHAMPION! Silver = armored (more hits), green = speedy, pink = splits in two. Worth double points!" },
  { id: "sidekick", when: () => !!sidekick.animal, // player/sidekick.js
    text: () => "Your " + ANIMALS[sidekick.animal].name.toUpperCase() + " friend is helping you! Change your sidekick in Settings." },
  { id: "goal", when: () => !!stageGoal, // world/goals.js
    text: "A SIDE GOAL (top left)! Do it for +" + GOAL_POINTS + " points and +1 health." },
  { id: "shield", when: () => pickups.some(item => item.onMap && item.type === "shield" && tileOnScreen(tileOf(item).col, tileOf(item).row)),
    text: "A BUBBLE SHIELD! Grab it: it blocks the next hit you take." },
  { id: "mantis", when: () => shrimpVisible({ kind: "mantis", state: "normal" }),
    text: "Teal MANTIS shrimp charge when they see you! Step sideways, or use your special skill (SHIFT) to be safe." },
  { id: "urchin", when: () => urchinOnScreen(),
    text: "Purple SEA URCHINS are spiky! Lure a charging mantis shrimp into one." },
  { id: "kelp", when: () => hiddenInKelp(player),
    text: "You're hiding in the kelp! Mantis and pistol shrimp can't see you here." },
  { id: "crack", when: () => anyVisibleTile((col, row) => map[row][col] === "C" && isExplored(col, row)),
    text: () => player.animal === "seal" ? "That wall looks cracked... land a BOUNCE next to it!"
              : player.animal === "puffin" ? "That wall looks cracked... FLY into it!"
              : "That wall looks cracked... DIVE into it!" },
  { id: "cage", when: () => cagedAnimal && anyVisibleTile((col, row) => map[row][col] === "Z"),
    text: () => "There's a " + ANIMALS[cagedAnimal].name.toUpperCase() + " in a cage! Beat the boss to get the key and free it." },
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
    text: "Watch the boss's warnings! A dazed (or tired) boss takes double damage." },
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
