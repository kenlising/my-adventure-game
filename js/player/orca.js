// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  ORCA (beat the final boss to unlock it): the champion. Fast and strong.
//  SKILL - TIDAL WAVE: a slap of the tail sends a big wave the way you aim.
//    - shrimp it hits are hurt, pushed along, and STUNNED for 2 seconds
//    - frozen shrimp SHATTER; enemy bubbles and baby jellyfish pop
//    - the boss and mini bosses take a big hit
//    - where it crashes, cracked walls crumble and nests get hit
// =====================================================================

const WAVE_SPEED = 6;        // pixels per frame
const WAVE_LIFE = 36;        // frames it travels (about 7 tiles)
const WAVE_RADIUS = 34;      // how wide it is (half, pixels)
const WAVE_DAMAGE = 1;       // to a shrimp
const WAVE_BIG_DAMAGE = 3;   // to the boss or a mini boss
const WAVE_PUSH = 40;        // pixels shrimp get pushed along
const WAVE_STUN = 120;       // frames a hit shrimp is stunned (2 seconds)
const TAIL_SLAP_TIME = 12;   // frames the orca stops to slap its tail

const waves = []; // the waves rolling along right now

defineAnimal("orca", {
  name: "Orca",
  winReward: true,       // unlocked by beating the final boss (ui/screens.js)
  maxHp: 7,
  speed: 3.3,
  skillName: "Tidal Wave",
  skillButton: "WAVE",
  skillText: "A wave that stuns shrimp!",
  skillTime: TAIL_SLAP_TIME,
  skillCooldown: 300,    // 5 seconds
  waddle: 0.05,
  aimReach: WAVE_SPEED * WAVE_LIFE,
  mouth: [17, 1],
  startSkill: startWave,
  skillStep: () => ({ dx: 0, dy: 0 }), // stop for the tail slap
  drawShape: drawOrcaShape,  // player/orca-draw.js
  skillPose: drawTailSlapPose,
});

function startWave() {
  const len = Math.hypot(player.aimX, player.aimY);
  const dx = len ? player.aimX / len : player.facing;
  const dy = len ? player.aimY / len : 0;
  const c = centerOf(player);
  waves.push({ x: c.x + dx * 16, y: c.y + dy * 16, dx: dx * WAVE_SPEED, dy: dy * WAVE_SPEED, life: WAVE_LIFE, hits: new Set() });
  celebrate(c.x, c.y, { color: "#bde8ff", particles: 12, speed: 3, shake: [3, 6], beep: "bonk" });
}

// Every frame (from core/update.js): roll the waves along.
function updateWaves() {
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i];
    w.x += w.dx;
    w.y += w.dy;
    w.life -= 1;
    waveHits(w);
    const crashed = isSolid(tileAt(w.x, w.y)); // shared/collision.js
    if (crashed || w.life <= 0) {
      shockwaveRooms(w.x, w.y, WAVE_RADIUS); // world/rooms.js: cracked walls and nests
      burst(w.x, w.y, "#bde8ff", 14, 3);
      waves.splice(i, 1);
    }
  }
}

function waveTouches(w, thing) {
  const c = centerOf(thing);
  return Math.hypot(c.x - w.x, c.y - w.y) < WAVE_RADIUS + thing.size / 2;
}

function waveHits(w) {
  const pushX = w.dx / WAVE_SPEED;
  const pushY = w.dy / WAVE_SPEED;
  for (const s of enemies) {
    if (s.gone || w.hits.has(s) || !isBadShrimp(s) || !waveTouches(w, s)) continue; // enemies/shrimp.js
    w.hits.add(s);
    if (isMiniBoss(s)) hurtMiniBoss(s, WAVE_BIG_DAMAGE); // enemies/giants.js
    else if (s.state === "frozen") shatterShrimp(s);      // enemies/combat.js: COMBO!
    else {
      resetSkills(s);
      pushAway(s, pushX, pushY, WAVE_PUSH);
      damageShrimp(s, WAVE_DAMAGE);
      if (!s.gone) s.stunTime = WAVE_STUN; // enemies/shrimp.js: it can't move or attack
    }
  }
  if (bossAlive() && !w.hits.has(boss) && waveTouches(w, boss)) {
    w.hits.add(boss);
    damageBoss(WAVE_BIG_DAMAGE); // boss/boss.js
  }
  for (let i = bubbles.length - 1; i >= 0; i--) { // boss/bubbles.js
    const b = bubbles[i];
    if (!b.friendly && waveTouches(w, b)) {
      const c = centerOf(b);
      burst(c.x, c.y, "#bde8ff", 5, 1.5);
      bubbles.splice(i, 1);
    }
  }
}
