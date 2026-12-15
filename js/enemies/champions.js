// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  CHAMPION SHRIMP: from stage 4, a few shrimp on each stage GLOW. Each
//  champion has one special trait:
//    ARMORED   (silver glow) - twice as much health
//    SPEEDY    (green glow)  - swims (and chases) faster
//    SPLITTER  (pink glow)   - beat it, and it splits into 2 little shrimp
//  Champions are worth DOUBLE points, and in Endless mode, 2 pearls.
//  Any kind can be a champion (not eels, mini bosses or the boss's
//  minions). New shrimp that show up later are sometimes champions too.
//  (Drawing the glow: enemies/shrimp-draw.js, and in 3D view3d/creatures3d.js.)
// =====================================================================

const CHAMPION_FIRST_STAGE = 4;
const CHAMPION_MAX = 3;              // at most this many on a stage when it starts
const CHAMPION_RESPAWN_CHANCE = 0.1; // 1 in 10 shrimp that show up later are champions
const CHAMPION_POINTS = 2;           // worth double points...
const CHAMPION_PEARLS = 2;           // ...and pearls in Endless mode (ui/shop.js)
const CHAMPION_SPEED = 1.4;          // a speedy one swims 40% faster
const SPLIT_SIZE = 18;               // the little shrimp a splitter splits into (pixels)
const SPLIT_SCALE = 0.72;            // ...drawn this much smaller

const CHAMPIONS = {
  armored:  { name: "ARMORED",  color: "#dfe6e9" },
  speedy:   { name: "SPEEDY",   color: "#55efc4" },
  splitter: { name: "SPLITTER", color: "#fd79a8" },
};

// Can this shrimp become a champion?
function canBeChampion(shrimp) {
  const kind = kindOf(shrimp);
  return kind.champions !== false && !kind.miniBoss && !shrimp.minion && !shrimp.extra &&
         !shrimp.champion && shrimp.state === "normal";
}

// Make a shrimp a champion (a random trait, unless one is given).
function makeChampion(shrimp, trait = randomItem(Object.keys(CHAMPIONS))) {
  shrimp.champion = trait;
  if (trait === "armored") {
    shrimp.maxHp *= 2;
    shrimp.hp = shrimp.maxHp;
  }
  if (trait === "speedy") {
    shrimp.dx *= CHAMPION_SPEED;
    shrimp.dy *= CHAMPION_SPEED;
  }
}

// A new stage (enemies/shrimp.js): crown a few champions. (Not on boss stages.)
function crownChampions() {
  if (isBossStage(stage)) return; // world/map.js
  const count = stageCount(stage, CHAMPION_FIRST_STAGE, CHAMPION_MAX); // shared/math.js
  const options = enemies.filter(canBeChampion);
  shuffle(options);
  for (const shrimp of options.slice(0, count)) makeChampion(shrimp);
}

// A shrimp showed up later (enemies/respawn.js): sometimes it's a champion.
function maybeCrownRespawn(shrimp) {
  if (stage >= CHAMPION_FIRST_STAGE && canBeChampion(shrimp) && Math.random() < CHAMPION_RESPAWN_CHANCE) makeChampion(shrimp);
}

// A champion was beaten (enemies/combat.js): pearls in Endless mode, and
// a splitter splits. Returns how many times the points are worth.
function championBeaten(shrimp) {
  if (!shrimp.champion) return 1;
  stats.champions += 1;
  const c = centerOf(shrimp);
  if (endlessMode) { // core/endless.js
    pearls += CHAMPION_PEARLS; // ui/shop.js
    floatText(c.x, c.y - 30, "+" + CHAMPION_PEARLS + " PEARLS", "#aee6ff");
  }
  if (shrimp.champion === "splitter") splitChampion(shrimp);
  return CHAMPION_POINTS;
}

// Two little shrimp pop out, one each way.
function splitChampion(shrimp) {
  const { col, row } = tileOf(shrimp);
  if (!map[row] || isSolid(map[row][col])) return; // (in a wall? nowhere to go)
  for (const side of [-1, 1]) {
    const baby = makeShrimp(col, row, side < 0 ? "H" : "V"); // enemies/shrimp.js
    baby.size = SPLIT_SIZE;
    baby.small = true;
    baby.extra = true;           // enemies/respawn.js: they don't come back
    baby.maxHp = baby.hp = 1;
    placeOnTile(baby, col, row); // shared/grid.js
    if (!hitsWall(baby.x + side * 7, baby.y, baby.size)) baby.x += side * 7;
    baby.hitFlash = 12;
    enemies.push(baby);
  }
  const c = centerOf(shrimp);
  burst(c.x, c.y, CHAMPIONS.splitter.color, 12, 2.5);
  floatText(c.x, c.y - 44, "SPLIT!", CHAMPIONS.splitter.color);
}

// How much bigger or smaller to draw a shrimp (mini bosses are big, split ones small). (2D and 3D)
function shrimpDrawScale(shrimp) {
  return (kindOf(shrimp).drawScale || 1) * (shrimp.small ? SPLIT_SCALE : 1);
}

// The glow under a champion (2D). It pulses gently.
function drawChampionGlow(shrimp) {
  const glow = CHAMPIONS[shrimp.champion];
  if (!glow || shrimp.state === "cooked") return;
  const c = centerOf(shrimp);
  const pulse = 0.5 + 0.5 * Math.sin(frameCount * 0.12 + c.x * 0.05);
  ctx.globalAlpha = 0.18 + pulse * 0.17;
  ctx.fillStyle = glow.color;
  drawEllipse(c.x, c.y, 18 + pulse * 2, 18 + pulse * 2);
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = glow.color;
  ctx.lineWidth = 2;
  strokeCircle(c.x, c.y, 17 + pulse * 2);
  ctx.globalAlpha = 1;
}
