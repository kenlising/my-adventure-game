// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  TREASURE CHEST: open it (tile "T") and the game pauses so you can
//  choose your reward:
//    HEAL     - get all your health back
//    UPGRADE  - spin the WHEEL: every upgrade you can still get is one
//               slice of it, and each has exactly the same chance
//  Then the stairs appear (see world/stage.js).
//  (Drawing the cards and the wheel: world/chest-draw.js.)
// =====================================================================

// ---------------------------------------------------------------------
// UPGRADES: the slices of the wheel.
//   name      - shown on the wheel
//   text      - what it does
//   color     - its slice's color
//   canOffer  - (optional) only on the wheel if this says true
//   apply     - what happens when you win it
// Add your own ideas here!
// ---------------------------------------------------------------------
const UPGRADES = [
  {
    name: "Tough Hide", text: "+1 max health, and heal 1", color: "#c0392b",
    canOffer: () => player.maxHp < 10,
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
    apply() { player.chiliDuration += 180; },
  },
  {
    name: "Extra Butter", text: "Butter lasts 3s longer", color: "#d4ac0d",
    apply() { player.butterDuration += 180; },
  },
  {
    name: "Fast Feet", text: "Walk 10% faster", color: "#27ae60",
    canOffer: () => player.speed < 4.2,
    apply() { player.speed += 0.3; },
  },
];

const SPIN_TIME = 180;   // frames the wheel spins (3 seconds)
const SPIN_TURNS = 4;    // full turns before it settles

// What's happening in the chest menu right now.
const chest = {
  phase: "pick",   // "pick" (HEAL or UPGRADE?), "spin" (the wheel turning), "won" (showing the prize)
  selected: 0,     // which card is highlighted: 0 = HEAL, 1 = UPGRADE
  slices: [],      // the upgrades on the wheel
  winner: 0,       // which slice it will land on (picked BEFORE it spins, fairly)
  angle: 0,        // how far the wheel is turned (radians)
  from: 0, to: 0,  // the spin goes from this angle to that one
  timer: 0,        // frames into the spin
  lastSlice: -1,   // the slice under the pointer last frame (for the click-click sound)
};
let chestSpot = null; // where the chest is, so we know where to put the stairs

// The two choices: HEAL or UPGRADE.
const CHEST_CHOICES = [
  { name: "HEAL", text: () => "Get all your health back (" + player.hp + " / " + player.maxHp + " now)", pick: () => healFromChest() },
  { name: "UPGRADE", text: () => "Spin the wheel for a random upgrade!", pick: () => spinWheel() },
];


// Called from core/update.js when you step on the chest.
function openChest(col, row) {
  map[row][col] = "O"; // the chest is open now
  chestSpot = { col: col, row: row };

  const c = tileCenter(col, row);
  celebrate(c.x, c.y, { color: "#ffd700", particles: 24, speed: 3.5, text: "+200", textRise: 16,
                        shake: [4, 12], beep: "chest", score: 200 });
  chest.phase = "pick";
  chest.selected = player.hp < player.maxHp ? 0 : 1; // already at full health? point at UPGRADE
  setFireSound(false);
  gameState = "choosing"; // core/update.js pauses the game while you choose
}

// Called every frame while the chest menu is open (from core/update.js).
function updateChestChoice() {
  if (chest.phase === "pick") updatePickChoice();
  else if (chest.phase === "spin") updateSpin();
  else if (justPressed("enter") || justPressed(" ")) takeWheelPrize(); // "won": any key to carry on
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
  player.hp = player.maxHp;
  const c = centerOf(player);
  celebrate(c.x, c.y, { color: "#2ecc71", particles: 20, text: "FULL HEALTH", textRise: 20, beep: "upgrade" });
  closeChest("Full health!");
}


// ---------------------------------------------------------------------
// THE WHEEL
// ---------------------------------------------------------------------

// Start the wheel. The prize is picked first, completely fairly (every
// slice has the same chance), and then the wheel spins and lands on it.
function spinWheel() {
  chest.slices = UPGRADES.filter(up => !up.canOffer || up.canOffer());
  chest.winner = randInt(0, chest.slices.length - 1); // shared/math.js: each one equally likely

  // Turn the wheel so the middle of the winning slice ends up under the
  // pointer (at the top), a little off-center so it doesn't look exact,
  // after a few full turns.
  const slice = (Math.PI * 2) / chest.slices.length;
  const wobble = (Math.random() - 0.5) * slice * 0.6;
  const landing = -Math.PI / 2 - (chest.winner + 0.5) * slice + wobble;
  const extra = ((landing - chest.angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  chest.from = chest.angle;
  chest.to = chest.angle + extra + SPIN_TURNS * Math.PI * 2;
  chest.timer = 0;
  chest.lastSlice = -1;
  chest.phase = "spin";
  beep("select");
}

// Each frame of the spin: fast at first, then slowing down to a stop.
function updateSpin() {
  chest.timer += 1;
  const t = Math.min(1, chest.timer / SPIN_TIME);
  const easeOut = 1 - Math.pow(1 - t, 3);
  chest.angle = chest.from + (chest.to - chest.from) * easeOut;

  const under = sliceUnderPointer();
  if (under !== chest.lastSlice) {
    chest.lastSlice = under;
    beep("select"); // click!
  }
  if (t >= 1) {
    chest.phase = "won";
    beep("upgrade");
  }
}

// Which slice is under the pointer (at the top of the wheel) right now?
// Slice i covers the angles from angle + i * slice to angle + (i + 1) * slice.
function sliceUnderPointer() {
  const slice = (Math.PI * 2) / chest.slices.length;
  const fromStart = ((-Math.PI / 2 - chest.angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  return Math.floor(fromStart / slice) % chest.slices.length;
}

// The wheel stopped: take the prize.
function takeWheelPrize() {
  const upgrade = chest.slices[chest.winner];
  upgrade.apply();
  beep("upgrade");
  closeChest(upgrade.name + "!");
}

function closeChest(prize) {
  placeStairs(); // world/stage.js
  gameState = "playing";
  message = prize + " A staircase appeared. Take it to the next stage!";
}
