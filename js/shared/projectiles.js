// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SHARED: PROJECTILES - things that fly: ice cubes, flames, bubbles.
//  A projectile is { x, y, size, dx, dy } plus, optionally:
//    life  - frames until it fades away (no life = flies until a wall)
//    drag  - slow down by this much each frame (0.95 = lose 5%)
// =====================================================================

// Move one projectile one frame. Returns true when it's finished
// (ran out of life, or hit a wall).
function stepProjectile(p) {
  p.x += p.dx;
  p.y += p.dy;
  if (p.drag) {
    p.dx *= p.drag;
    p.dy *= p.drag;
  }
  if (p.life !== undefined) p.life -= 1;
  return (p.life !== undefined && p.life <= 0) || hitsWall(p.x, p.y, p.size);
}

// Move every projectile in a list, removing the finished ones.
//   onEnd(p)  - called when one runs out or hits a wall (e.g. a "pop")
//   onFly(p)  - called for each one still flying; return true to remove
//               it (because it hit something)
function updateProjectiles(list, onEnd, onFly) {
  for (let i = list.length - 1; i >= 0; i--) { // backwards, since we remove as we go
    const p = list[i];
    if (stepProjectile(p)) {
      if (onEnd) onEnd(p);
      list.splice(i, 1);
    } else if (onFly && onFly(p)) {
      list.splice(i, 1);
    }
  }
}
