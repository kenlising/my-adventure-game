// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  FISH SNACKS: a beaten shrimp sometimes drops a little fish.
//    - Eat it (walk over it) to get 1 health back.
//    - Already at full health? It's worth +25 points instead.
//    - It drops more often when you're low on health (2 or less), so a
//      bad stretch is easier to recover from.
//    - It doesn't stay forever: it blinks, then swims away.
//  (Dropped by enemies/combat.js; the 3D one is in view3d/things3d.js.)
// =====================================================================

const SNACK_CHANCE = 0.1;        // 1 in 10 beaten shrimp drop a fish...
const SNACK_CHANCE_HURT = 0.3;   // ...about 1 in 3 when you're low on health
const SNACK_LOW_HP = 2;          // "low on health" = this much or less
const SNACK_LIFE = 600;          // frames it stays (10 seconds)
const SNACK_BLINK = 120;         // it blinks for the last 2 seconds
const SNACK_HEAL = 1;
const SNACK_POINTS = 25;         // at full health
const SNACK_SIZE = 18;

const snacks = [];

// A shrimp was beaten: maybe it drops a fish. (enemies/combat.js)
function maybeDropSnack(shrimp) {
  const chance = (player.hp <= SNACK_LOW_HP ? SNACK_CHANCE_HURT : SNACK_CHANCE) * twistSnackChance(); // core/endless.js: LUCKY WATERS
  if (Math.random() >= chance) return;
  let spot = centerOf(shrimp);
  if (shrimp.hole && isSolid(tileAt(spot.x, spot.y))) { // an eel beaten in its hole: the fish lands just outside it
    const mouth = holeMouth(shrimp); // enemies/eel.js
    spot = { x: mouth.x + shrimp.hole.dx * 12, y: mouth.y + shrimp.hole.dy * 12 };
  }
  dropSnack(spot);
}

// Put a fish snack at this spot (x, y = its middle).
function dropSnack(spot) {
  snacks.push({ x: spot.x - SNACK_SIZE / 2, y: spot.y - SNACK_SIZE / 2, size: SNACK_SIZE, life: SNACK_LIFE });
}

// Called every frame from core/update.js.
function updateSnacks() {
  for (let i = snacks.length - 1; i >= 0; i--) {
    const snack = snacks[i];
    snack.life -= 1;
    if (touching(player, snack, 4 - player.pickupReach)) { // (a Magnet upgrade reaches further: world/chest.js)
      snacks.splice(i, 1);
      eatSnack(snack);
    } else if (snack.life <= 0) {
      snacks.splice(i, 1); // swam away
    }
  }
}

function eatSnack(snack) {
  stats.snacks += 1;
  playSound("eat", 0.5);
  const c = centerOf(snack);
  if (player.hp < player.maxHp) {
    healPlayer(SNACK_HEAL); // player/player.js
    message = "A fish snack! +" + SNACK_HEAL + " health.";
  } else {
    celebrate(c.x, c.y, { color: "#aee6ff", particles: 8, text: "+" + SNACK_POINTS, textColor: "#f7dc6f", score: SNACK_POINTS });
    message = "Yum, a fish snack! (You're at full health: +" + SNACK_POINTS + " points.)";
  }
}

// A new stage: no snacks left lying around.
function clearSnacks() {
  snacks.length = 0;
}

// Is this snack blinking right now (about to swim away)? (2D and 3D)
function snackHidden(snack) {
  return snack.life < SNACK_BLINK && frameCount % 12 < 5;
}


// ---------------------------------------------------------------------
// DRAW: called from draw() in core/draw.js
// ---------------------------------------------------------------------
function drawSnacks() {
  for (const snack of snacks) {
    if (snackHidden(snack)) continue;
    const c = centerOf(snack);
    if (settings.contrast) drawContrastRing(c.x, c.y, 13, "#ffe600"); // core/settings.js
    const wiggle = Math.sin(frameCount * 0.25 + c.x) * 0.15;
    ctx.save();
    ctx.translate(c.x, c.y + Math.sin(frameCount * 0.1 + c.y) * 1.5);
    ctx.rotate(wiggle);
    // A soft glow, so it's easy to spot
    ctx.fillStyle = "rgba(174, 230, 255, 0.25)";
    drawEllipse(0, 0, 13, 13);
    // Tail
    ctx.fillStyle = "#5dade2";
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(-12, -6);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
    // Body, with a pale belly
    ctx.strokeStyle = "#2e86c1";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#85c1e9";
    outlinedEllipse(1, 0, 8, 5);
    ctx.fillStyle = "#d6eaf8";
    drawEllipse(2, 2, 5, 2);
    // Eye (shared/shapes.js)
    shinyEye2D(5, -1.5, 1.4, "#111111");
    ctx.restore();
  }
}
