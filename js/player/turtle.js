// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SEA TURTLE (free it from the Giant Pistol Shrimp's cage, stage 13):
//  the toughest animal, but slow.
//  SKILL - SHELL SPIN: tuck into your shell and spin the way you aim,
//  bouncing off the walls. Nothing can hurt you while you spin, and:
//    - shrimp you hit get knocked away and hurt (frozen ones SHATTER)
//    - bubbles you hit bounce BACK, on your side now
//    - baby jellyfish pop, and cracked walls crumble
//    - the boss and mini bosses take a hit (once per spin)
// =====================================================================

const SHELL_SPIN_TIME = 45;        // frames of spinning
const SHELL_SPIN_SPEED = 5.5;      // pixels per frame
const SHELL_SPIN_DAMAGE = 1;       // to a shrimp
const SHELL_SPIN_BIG_DAMAGE = 2;   // to the boss or a mini boss
const SHELL_SPIN_PUSH = 36;        // how far shrimp get knocked away (pixels)

defineAnimal("turtle", {
  name: "Sea Turtle",
  cageStage: 13,         // the Giant Pistol Shrimp guards its cage (boss/cage.js)
  maxHp: 8,
  speed: 2.4,
  skillName: "Shell Spin",
  skillButton: "SPIN",
  skillText: "Spin, bounce, send bubbles back!",
  skillTime: SHELL_SPIN_TIME,
  skillCooldown: 300,    // 5 seconds
  waddle: 0.06,
  contactHits: true,     // spinning into a nest hits it (world/rooms.js)
  breaksWalls: true,     // and cracked walls crumble
  aimReach: 140,
  mouth: [15, -2],
  startSkill: startSpin,
  skillStep: spinStep,
  touchEnemy: spinHits,  // enemies/shrimp.js and boss/boss.js call this mid-spin
  drawShape: drawTurtleShape, // player/turtle-draw.js
  skillPose: drawSpinPose,
});

function startSpin() {
  const len = Math.hypot(player.aimX, player.aimY);
  player.spinDX = len ? (player.aimX / len) * SHELL_SPIN_SPEED : player.facing * SHELL_SPIN_SPEED;
  player.spinDY = len ? (player.aimY / len) * SHELL_SPIN_SPEED : 0;
  player.spinHits = new Set(); // each thing only gets hit once per spin
  playSound("dive", 0.5);
}

// Spinning: bounce off walls, and knock back any bubbles we touch.
function spinStep() {
  if (hitsWall(player.x + player.spinDX, player.y, player.size)) { player.spinDX *= -1; spinBonk(); }
  if (hitsWall(player.x, player.y + player.spinDY, player.size)) { player.spinDY *= -1; spinBonk(); }
  reflectBubbles();
  return { dx: player.spinDX, dy: player.spinDY };
}

function spinBonk() {
  const c = centerOf(player);
  burst(c.x, c.y, "#dddddd", 5, 2);
  beep("bonk");
}

// Bubbles bounce back the way they came: on your side now! (boss/bubbles.js)
function reflectBubbles() {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    if (b.friendly || !touching(player, b, 6)) continue;
    const c = centerOf(b);
    if (b.jelly) { // a baby jellyfish just pops
      bubbles.splice(i, 1);
      burst(c.x, c.y, "#f78fe0", 8, 2);
      continue;
    }
    // Straight back the way it came (a bit faster, if it was slow).
    const speed = Math.hypot(b.dx, b.dy) || 1;
    const boost = Math.max(1, 4 / speed);
    b.dx *= -boost;
    b.dy *= -boost;
    b.friendly = true;
    b.life = Math.max(b.life, 60);
    burst(c.x, c.y, "#bde8ff", 6, 1.5);
    beep("snap");
  }
}

// Spun into something. Returns true if the spin dealt with it.
function spinHits(target) {
  const big = target === boss || isMiniBoss(target); // enemies/giants.js
  if (!big && !isBadShrimp(target)) return false;    // friends and cooked shrimp: as usual
  if (player.spinHits.has(target)) return true;
  player.spinHits.add(target);
  const c = centerOf(target);
  if (target === boss) damageBoss(SHELL_SPIN_BIG_DAMAGE);           // boss/boss.js (double if dazed)
  else if (big) hurtMiniBoss(target, SHELL_SPIN_BIG_DAMAGE);
  else if (target.state === "frozen") shatterShrimp(target);  // enemies/combat.js: COMBO!
  else {
    resetSkills(target); // knocks a mantis out of its charge
    const dir = directionTo(player, target);
    pushAway(target, dir.x, dir.y, SHELL_SPIN_PUSH);
    damageShrimp(target, SHELL_SPIN_DAMAGE);
  }
  celebrate(c.x, c.y, { color: "#ffffff", particles: 10, speed: 3, shake: [3, 6], beep: "bonk" });
  return true;
}
