// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PUFFERFISH (yellow, from stage 6): it doesn't chase you. Get close,
//  and it PUFFS UP (your warning: it swells and shows a "!"), then
//  shoots SPIKES in a ring all around it. Back off when it swells, then
//  get it while it's shrinking back down.
//  Ice, fire and bops all work. A buttered one shoots its spikes at enemies.
//  (The spikes are bubbles: boss/bubbles.js.)
// =====================================================================

const PUFF_RANGE = 3.5 * TILE;   // it puffs up when you come this close (pixels)
const PUFF_EXTRA_WARNING = 10;   // a little longer than a pistol shrimp's warning (core/difficulty.js)
const PUFF_SPIKES = 8;           // spikes in the ring
const PUFF_SPIKE_SPEED = 3;
const PUFF_SPIKE_LIFE = 45;      // frames a spike flies (so they only go about 4 tiles)
const PUFF_HOLD = 40;            // frames it stays puffed up after shooting
const PUFF_REST = 150;           // frames before it can puff up again

defineKind("puffer", {
  label: "PUFFERFISH",
  firstStage: 6,
  maxCount: 3,
  chases: false,              // it stays put and puffs (enemies/notice.js)
  colors: kindColors("#f9d56e", "#b07d1a"),
  minimapColor: "#f9d56e",
  act: updatePuffer,
  drawBody: (fish, body, outline, swim) => drawPufferfish(fish, body, outline, swim),
  drawCooked: () => {},
});

// How puffed up it is: 0 = normal, 1 = a big spiky ball. (2D and 3D)
function puffAmount(fish) {
  if (fish.shoot === "aim") return 1 - fish.shootTimer / fish.shootWarning;
  if (fish.shoot === "puffed") return fish.shootTimer / PUFF_HOLD;
  return 0;
}

// Puff up, shoot the spikes, shrink back down. Returns true while busy.
function updatePuffer(fish, target, friendly) {
  tick(fish, "shootRest");
  if (fish.shoot === "aim") {             // swelling up...
    fish.shootTimer -= 1;
    faceToward(fish, target.x - fish.x);
    if (fish.shootTimer <= 0) shootSpikes(fish, friendly);
    return true;
  }
  if (fish.shoot === "puffed") {          // ...big and spiky, slowly shrinking
    fish.shootTimer -= 1;
    if (fish.shootTimer <= 0) {
      fish.shoot = "none";
      fish.shootRest = PUFF_REST;
    }
    return true;
  }
  if (fish.shootRest === 0) {
    const dir = directionTo(fish, target);
    if (dir.distance < PUFF_RANGE && canSee(fish, target) && !hiddenInKelp(target)) { // world/ground.js
      fish.shoot = "aim";
      fish.shootWarning = Math.round(difficulty("pistolWarning")) + PUFF_EXTRA_WARNING; // core/difficulty.js
      fish.shootTimer = fish.shootWarning;
      return true;
    }
  }
  return false;
}

// A ring of spikes, all around.
function shootSpikes(fish, friendly) {
  const c = centerOf(fish);
  for (let i = 0; i < PUFF_SPIKES; i++) {
    const angle = (i / PUFF_SPIKES) * Math.PI * 2;
    bubbles.push({
      x: c.x - 4, y: c.y - 4, size: 8,
      dx: Math.cos(angle) * PUFF_SPIKE_SPEED, dy: Math.sin(angle) * PUFF_SPIKE_SPEED,
      life: PUFF_SPIKE_LIFE, friendly, spike: true,
    });
  }
  if (tileOnScreen(tileOf(fish).col, tileOf(fish).row)) beep("snap"); // enemies/respawn.js
  fish.shoot = "puffed";
  fish.shootTimer = PUFF_HOLD;
}

// A round little fish facing right, centered on (0, 0): it swells up,
// and spikes pop out, as it puffs.
function drawPufferfish(fish, body, outline, swim) {
  const puff = puffAmount(fish);
  const r = 8 + puff * 5;
  if (fish.shoot === "aim") ctx.translate((Math.random() - 0.5) * 2 * puff, 0); // trembling
  // Tail fin, flapping
  ctx.fillStyle = body;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  ctx.save();
  ctx.translate(-r + 1, 0);
  ctx.rotate(Math.sin(swim * 0.4) * 0.4);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-7, -5);
  ctx.lineTo(-7, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // Spikes (only when puffed up)
  if (puff > 0.25) {
    ctx.fillStyle = outline;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const len = r + 2 + puff * 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.15) * r, Math.sin(a - 0.15) * r);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.lineTo(Math.cos(a + 0.15) * r, Math.sin(a + 0.15) * r);
      ctx.fill();
    }
  }
  // Round body, with a pale belly and spots
  ctx.fillStyle = body;
  outlinedEllipse(0, 0, r, r * 0.92);
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  drawEllipse(1, r * 0.35, r * 0.7, r * 0.4);
  ctx.fillStyle = "rgba(120, 80, 20, 0.35)";
  for (const [sx, sy] of [[-3, -4], [2, -6], [-6, 0]]) drawEllipse(sx * r / 8, sy * r / 8, 1.3, 1.3);
  // Little side fin
  ctx.fillStyle = outline;
  drawEllipse(-1, 2, 2.5, 1.5, 0.5);
  // Eye and a small round mouth (shared/shapes.js)
  shinyEye2D(r * 0.45, -r * 0.3, 2, "#111111");
  ctx.fillStyle = "#7a4a10";
  drawEllipse(r * 0.92, r * 0.1, 1.3, 1.1);
}
