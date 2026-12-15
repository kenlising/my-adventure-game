// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  TREASURE CHEST: open it (tile "T") and the game pauses so you can
//  choose your reward:
//    HEAL     - get all your health back
//    UPGRADE  - three random upgrades appear: YOU pick the one you want
//  Then the stairs appear (see world/stage.js).
//  (Drawing the cards: world/chest-draw.js.)
// =====================================================================

// ---------------------------------------------------------------------
// UPGRADES: three of these are offered each time (ones you can still get).
//   name      - shown on its card
//   text      - what it does
//   color     - its card's color
//   canOffer  - (optional) only offered if this says true (most have a
//               limit, so they can't be taken forever)
//   apply     - what happens when you take it
// Add your own ideas here!
// ---------------------------------------------------------------------
const UPGRADES = [
  {
    name: "Tough Hide", text: "+1 max health, and heal 1", color: "#c0392b",
    canOffer: () => player.maxHp < 10 + gentleHp(), // (core/settings.js)
    apply() { player.maxHp += 1; player.hp += 1; },
  },
  {
    name: "Quick Skill", text: "Special skill recharges 1s faster", color: "#2980b9",
    canOffer: () => player.skillCooldownMax > 120,
    apply() { player.skillCooldownMax -= 60; },
  },
  {
    name: "Ice Bag", text: "+8 ice cubes right now", color: "#5dade2",
    apply() {
      player.iceCubes += 8;
      if (player.weapon === "none") player.weapon = "ice";
    },
  },
  {
    name: "Hot Mouth", text: "Chili fire breath lasts 3s longer", color: "#e67e22",
    canOffer: () => player.chiliDuration < 480 + 3 * 180,   // up to 3 times
    apply() { player.chiliDuration += 180; },
  },
  {
    name: "Extra Butter", text: "Butter lasts 3s longer", color: "#d4ac0d",
    canOffer: () => player.butterDuration < 600 + 3 * 180, // up to 3 times
    apply() { player.butterDuration += 180; },
  },
  {
    name: "Fast Feet", text: "Walk 10% faster", color: "#27ae60",
    canOffer: () => player.speed < 4.2,
    apply() { player.speed += 0.3; },
  },
  {
    name: "Piercing Ice", text: "Ice cubes fly through 1 more shrimp", color: "#76d7ea",
    canOffer: () => player.icePierce < 2,
    apply() { player.icePierce += 1; },
  },
  {
    name: "Deep Freeze", text: "Frozen shrimp stay frozen 2s longer", color: "#3498db",
    canOffer: () => player.freezeBonus < 240,
    apply() { player.freezeBonus += 120; },
  },
  {
    name: "Power Bop", text: "Your bop does double damage", color: "#a569bd",
    canOffer: () => player.bopDamage < 2,
    apply() { player.bopDamage = 2; },
  },
  {
    name: "Magnet", text: "Grab items and snacks from further away", color: "#e74c3c",
    canOffer: () => player.pickupReach < 32,
    apply() { player.pickupReach += 16; },
  },
  {
    name: "Spiky Back", text: "Shrimp that poke you get hurt too", color: "#8e44ad",
    canOffer: () => player.thorns === 0,
    apply() { player.thorns = 1; },
  },
  {
    name: "Snack Pack", text: "Heal 1 at the start of every stage", color: "#16a085",
    canOffer: () => player.stageHeal < 2,
    apply() { player.stageHeal += 1; },
  },
];

const UPGRADE_CHOICES = 3; // how many upgrades you get to pick from

// What's happening in the chest menu right now.
const chest = {
  phase: "pick",   // "pick" (HEAL or UPGRADE?) or "upgrade" (choosing one of the upgrade cards)
  selected: 0,     // which card is highlighted: 0 = HEAL, 1 = UPGRADE
  options: [],     // the upgrades on offer
  choice: 0,       // which upgrade card is highlighted
};
let chestSpot = null; // where the chest is, so we know where to put the stairs

// The two choices: HEAL or UPGRADE.
const CHEST_CHOICES = [
  { name: "HEAL", text: () => "Get all your health back (" + player.hp + " / " + player.maxHp + " now)", pick: () => healFromChest() },
  { name: "UPGRADE", text: () => "Pick 1 of " + UPGRADE_CHOICES + " random upgrades!", pick: () => offerUpgrades() },
];


// Called from core/update.js when you step on the chest.
function openChest(col, row) {
  map[row][col] = "O"; // the chest is open now
  chestSpot = { col: col, row: row };

  const c = tileCenter(col, row);
  celebrate(c.x, c.y, { color: "#ffd700", particles: 24, speed: 3.5, text: "+200", textRise: 16,
                        shake: [4, 12], beep: "chest", score: 200 });
  rumble("chest"); // shared/rumble.js
  chest.phase = "pick";
  chest.selected = player.hp < player.maxHp ? 0 : 1; // already at full health? point at UPGRADE
  setFireSound(false);
  gameState = "choosing"; // core/update.js pauses the game while you choose
}

// Called every frame while the chest menu is open (from core/update.js).
function updateChestChoice() {
  if (chest.phase === "pick") updatePickChoice();
  else updateUpgradeChoice();
}

// HEAL or UPGRADE? LEFT/RIGHT (or A/D) to choose, ENTER or SPACE to take
// it. Or press 1 or 2.
function updatePickChoice() {
  if (justPressed("arrowleft") || justPressed("a") || justPressed("arrowright") || justPressed("d")) {
    chest.selected = 1 - chest.selected;
    beep("select");
  }
  if (justPressed("1")) chest.selected = 0;
  if (justPressed("2")) chest.selected = 1;
  if (justPressed("enter") || justPressed(" ") || justPressed("1") || justPressed("2")) {
    CHEST_CHOICES[chest.selected].pick();
  }
}

function healFromChest() {
  goalChestHealed(); // world/goals.js
  player.hp = player.maxHp;
  const c = centerOf(player);
  celebrate(c.x, c.y, { color: "#2ecc71", particles: 20, text: "FULL HEALTH", textRise: 20, beep: "upgrade" });
  closeChest("Full health!");
}


// ---------------------------------------------------------------------
// PICKING AN UPGRADE
// ---------------------------------------------------------------------

// The upgrades you could take right now (not the ones you've maxed out).
function availableUpgrades() {
  return UPGRADES.filter(up => !up.canOffer || up.canOffer());
}

// Deal out 3 different upgrades at random (each equally likely).
function offerUpgrades() {
  const pool = availableUpgrades();
  shuffle(pool); // shared/math.js
  chest.options = pool.slice(0, UPGRADE_CHOICES);
  chest.choice = 0;
  chest.phase = "upgrade";
  beep("select");
}

// LEFT/RIGHT to look through them, ENTER or SPACE to take one (or press
// 1, 2 or 3). ESCAPE goes back to HEAL or UPGRADE.
function updateUpgradeChoice() {
  const count = chest.options.length;
  if (justPressed("arrowleft") || justPressed("a")) {
    chest.choice = (chest.choice + count - 1) % count;
    beep("select");
  }
  if (justPressed("arrowright") || justPressed("d")) {
    chest.choice = (chest.choice + 1) % count;
    beep("select");
  }
  if (justPressed("escape") || justPressed("backspace")) {
    chest.phase = "pick";
    beep("select");
    return;
  }
  for (let i = 0; i < count; i++) {
    if (justPressed(String(i + 1))) return takeUpgrade(i);
  }
  if (justPressed("enter") || justPressed(" ")) takeUpgrade(chest.choice);
}

// Take upgrade card number i.
function takeUpgrade(i) {
  const upgrade = chest.options[i];
  if (!upgrade) return;
  upgrade.apply();
  const c = centerOf(player);
  celebrate(c.x, c.y, { color: upgrade.color, particles: 20, text: upgrade.name.toUpperCase(), textRise: 20, beep: "upgrade" });
  closeChest(upgrade.name + "!");
}

function closeChest(prize) {
  placeStairs(); // world/stage.js
  gameState = "playing";
  message = prize + " A staircase appeared. Take it to the next stage!";
}
