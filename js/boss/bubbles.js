// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  BUBBLES: the bosses' bubble sprays, the Jellyfish Queen's baby
//  jellyfish (which drift after you), and pistol shrimp shots.
//  Most bubbles hurt the penguin. "Friendly" bubbles (from a buttered
//  pistol shrimp) only hurt enemy shrimp and the boss.
//  They move with shared/projectiles.js.
// =====================================================================

const BUBBLE_SPEED = 2.5;
const BUBBLE_SIZE = 12;

const bubbles = [];

function updateBubbles() {
  // Baby jellyfish (the Jellyfish Queen's) slowly drift toward you.
  for (const b of bubbles) {
    if (!b.jelly) continue;
    const dir = directionTo(b, player);
    b.dx += (dir.x * 1.1 - b.dx) * 0.03;
    b.dy += (dir.y * 1.1 - b.dy) * 0.03;
  }
  updateProjectiles(bubbles, popBubble, bubbleHits);
}

function popBubble(b) {
  const c = centerOf(b);
  burst(c.x, c.y, "#bde8ff", 5, 1.5);
}

// Did this bubble hit someone it can hurt? (Returns true if it popped.)
function bubbleHits(b) {
  const c = centerOf(b);
  if (b.friendly) {
    const victim = touchingBadShrimp(b, 2)[0];
    if (victim) damageShrimp(victim, 1);
    else if (bossAlive() && touching(boss, b, 2)) damageBoss(1);
    else return false;
    burst(c.x, c.y, "#f7dc6f", 6, 1.5);
    return true;
  }
  if (touching(player, b, 2) && !playerIsSafe()) { // player/player.js
    hurtPlayer(b, 1);
    burst(c.x, c.y, "#bde8ff", 6, 1.5);
    return true;
  }
  return false;
}

// A baby jellyfish: a little pink bell with wiggly tentacles.
function drawBabyJelly(x, y) {
  ctx.strokeStyle = "rgba(247, 143, 224, 0.8)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const tx of [-4, 0, 4]) {
    ctx.moveTo(x + tx, y + 2);
    ctx.lineTo(x + tx + Math.sin(frameCount * 0.3 + tx) * 2, y + 10);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(247, 143, 224, 0.85)";
  ctx.beginPath();
  ctx.arc(x, y + 2, 7, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
}

// A pufferfish spike (enemies/puffer.js), pointing the way it flies.
function drawSpike(x, y, b) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(b.dy, b.dx));
  ctx.fillStyle = b.friendly ? "#f7dc6f" : "#b07d1a";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -3);
  ctx.lineTo(-5, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// Friendly bubbles (from your buttered pistol shrimp) are golden.
function drawBubbles() {
  for (const b of bubbles) {
    const c = centerOf(b);
    if (b.jelly) { drawBabyJelly(c.x, c.y); continue; }
    if (b.spike) { drawSpike(c.x, c.y, b); continue; }
    ctx.fillStyle = b.friendly ? "rgba(247, 220, 111, 0.55)" : "rgba(170, 220, 255, 0.45)";
    drawEllipse(c.x, c.y, 6, 6);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 1.5;
    strokeCircle(c.x, c.y, 6);
    ctx.fillStyle = "#ffffff";
    drawEllipse(c.x - 2, c.y - 2, 1.5, 1.5); // shine
  }
}
