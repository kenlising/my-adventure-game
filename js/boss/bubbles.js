// =====================================================================
//  BUBBLES: the Prawn King's spray attack, and pistol shrimp shots.
//  Most bubbles hurt the penguin. "Friendly" bubbles (from a buttered
//  pistol shrimp) only hurt enemy shrimp and the boss.
//  They move with shared/projectiles.js.
// =====================================================================

const BUBBLE_SPEED = 2.5;
const BUBBLE_SIZE = 12;

const bubbles = [];

function updateBubbles() {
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
  if (touching(player, b, 2) && player.diveTime === 0 && player.invincibleTime === 0) {
    hurtPlayer(b, 1);
    burst(c.x, c.y, "#bde8ff", 6, 1.5);
    return true;
  }
  return false;
}

// Friendly bubbles (from your buttered pistol shrimp) are golden.
function drawBubbles() {
  for (const b of bubbles) {
    const c = centerOf(b);
    ctx.fillStyle = b.friendly ? "rgba(247, 220, 111, 0.55)" : "rgba(170, 220, 255, 0.45)";
    drawEllipse(c.x, c.y, 6, 6);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 1.5;
    strokeCircle(c.x, c.y, 6);
    ctx.fillStyle = "#ffffff";
    drawEllipse(c.x - 2, c.y - 2, 1.5, 1.5); // shine
  }
}
