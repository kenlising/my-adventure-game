// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  BANNER: a wide band across the screen with a big title and a smaller
//  line under it, like "TRAP ROOM!!!" / "Kill all enemies to escape".
//  Used for each new stage (world/stage.js) and the special rooms
//  (world/rooms.js). It sits a bit above the middle of the screen, so it
//  never covers you, and fades out after a couple of seconds.
//  Banners take turns: a new one waits until the one showing is done,
//  unless it's urgent ({ now: true }, like a trap slamming shut).
// =====================================================================

const BANNER_TIME = 150; // frames a banner shows (2.5 seconds)

const banner = { title: "", subtitle: "", color: "#ffd700", time: 0 };
const bannerQueue = []; // banners waiting for their turn

// Show a banner. It waits its turn, unless now = true (then it shows
// straight away, replacing the one showing).
function showBanner(title, subtitle = "", color = "#ffd700", { now = false } = {}) {
  const next = { title, subtitle, color, time: BANNER_TIME };
  if (now || banner.time <= 0) Object.assign(banner, next);
  else bannerQueue.push(next);
}

// Forget any waiting banners (a new stage: they're about the old one).
function clearBanners() {
  bannerQueue.length = 0;
}

// Called every frame from core/update.js.
function updateBanner() {
  tick(banner, "time"); // shared/math.js
  if (banner.time <= 0 && bannerQueue.length > 0) Object.assign(banner, bannerQueue.shift());
}

function drawBanner() {
  if (banner.time <= 0 || gameState !== "playing") return;
  const middle = Math.round(view.height * 0.3);
  ctx.globalAlpha = Math.min(1, banner.time / 30); // fade out at the end
  ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
  ctx.fillRect(0, middle - 48, view.width, banner.subtitle ? 100 : 76);
  ctx.textAlign = "center";
  ctx.fillStyle = banner.color;
  ctx.font = "bold 48px sans-serif";
  ctx.fillText(banner.title, view.width / 2, middle + 8);
  if (banner.subtitle) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "22px sans-serif";
    ctx.fillText(banner.subtitle, view.width / 2, middle + 40);
  }
  ctx.globalAlpha = 1;
}
