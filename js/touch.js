// =====================================================================
//  TOUCH: play on a phone or tablet!
//    Left thumb  - drag anywhere on the left half to move (a joystick
//                  appears where your thumb lands)
//    Right thumb - buttons: USE (weapon), DIVE, SWAP (switch weapon)
//    Top middle  - II (pause) and the sound button
//    Menus       - just tap
//
//  The buttons press the same "keys" as the keyboard (see input.js),
//  so the rest of the game works exactly the same.
//
//  It also asks you to turn the phone sideways if it's held upright.
//  (Fitting the game to the screen is in screen-fit.js.)
// =====================================================================

// Is this a touch screen? We guess from the device at the start, and
// switch on for sure the first time someone touches the screen.
let isTouch = typeof window !== "undefined" && !!window.matchMedia &&
              window.matchMedia("(pointer: coarse)").matches;

const JOYSTICK_RADIUS = 55;   // how far the knob can move from the center (pixels)
const JOYSTICK_DEADZONE = 0.35; // ignore tiny thumb wiggles (0 to 1)

// The on-screen buttons. pos() works out where each one goes, so they
// stay in the corners whatever the screen size.
const TOUCH_BUTTONS = [
  { key: " ",     label: "USE",  r: 50, pos: () => ({ x: view.width - 85,  y: view.height - 100 }) },
  { key: "shift", label: "DIVE", r: 38, pos: () => ({ x: view.width - 205, y: view.height - 60 }) },
  { key: "q",     label: "SWAP", r: 28, pos: () => ({ x: view.width - 190, y: view.height - 165 }) },
  { key: "p",     label: "II",   r: 22, pos: () => ({ x: view.width / 2 - 32, y: 30 }) },
  { key: "m",     label: "",     r: 22, pos: () => ({ x: view.width / 2 + 32, y: 30 }) },
];

// The joystick: which finger is on it, where it started, and where the knob is.
const joystick = { touchId: null, baseX: 0, baseY: 0, knobX: 0, knobY: 0 };

// Which finger is holding which button.
const buttonTouches = new Map();


// Is a phone being held upright? (Then we ask you to turn it.)
function isPortraitPhone() {
  return isTouch && typeof window !== "undefined" && window.innerHeight > window.innerWidth;
}

// Turn a finger's position on the screen into game pixels.
function touchToCanvas(touch) {
  const box = canvas.getBoundingClientRect();
  return {
    x: ((touch.clientX - box.left) / box.width) * view.width,
    y: ((touch.clientY - box.top) / box.height) * view.height,
  };
}

// Try to go full screen and lock to landscape (works on Android;
// iPhones say no, which is fine).
function tryFullscreen() {
  const page = document.documentElement;
  if (!document.fullscreenElement && page.requestFullscreen) {
    page.requestFullscreen()
      .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape"))
      .catch(() => {});
  }
}


// ---------------------------------------------------------------------
// TOUCH EVENTS
// ---------------------------------------------------------------------

function handleTouchStart(e) {
  e.preventDefault(); // stop the browser from scrolling or zooming
  if (!isTouch) {
    isTouch = true;
    fitScreen(); // screen-fit.js: switch to the full-screen phone layout
  }
  unlockAudio(); // shared/sound.js

  for (const touch of e.changedTouches) {
    const p = touchToCanvas(touch);

    // Menus: a tap does the "ENTER" thing.
    if (gameState === "title" || gameState === "gameover") {
      tryFullscreen();
      pressKey("enter");
      continue;
    }
    if (gameState === "choosing") {
      const cards = chestCardRects(); // stage.js
      cards.forEach((card, i) => {
        if (p.x >= card.x && p.x <= card.x + card.w && p.y >= card.y - 10 && p.y <= card.y + card.h) {
          chestSelected = i;
          pressKey("enter");
        }
      });
      continue;
    }

    // Did we hit a button?
    const button = buttonAt(p);
    if (button) {
      buttonTouches.set(touch.identifier, button);
      pressKey(button.key);
      continue;
    }

    // Paused: tapping anywhere else keeps playing.
    if (gameState === "paused") {
      pressKey("p");
      releaseKey("p");
      continue;
    }

    // Left half of the screen: start the joystick right where the thumb is.
    if (p.x < view.width / 2 && joystick.touchId === null) {
      joystick.touchId = touch.identifier;
      joystick.baseX = p.x;
      joystick.baseY = p.y;
      joystick.knobX = p.x;
      joystick.knobY = p.y;
    }
  }
}

function handleTouchMove(e) {
  e.preventDefault();
  for (const touch of e.changedTouches) {
    if (touch.identifier === joystick.touchId) {
      const p = touchToCanvas(touch);
      moveJoystick(p.x, p.y);
    }
  }
}

function handleTouchEnd(e) {
  e.preventDefault();
  for (const touch of e.changedTouches) {
    if (touch.identifier === joystick.touchId) {
      joystick.touchId = null;
      setJoystickKeys(0, 0); // let go: stop moving
    }
    const button = buttonTouches.get(touch.identifier);
    if (button) {
      releaseKey(button.key);
      buttonTouches.delete(touch.identifier);
    }
  }
  // Menus pressed "enter" on touch start; let go of it now.
  releaseKey("enter");
}

// Which button (if any) is at this point? Buttons are a bit bigger than
// they look, so they're easy to hit with a thumb.
function buttonAt(p) {
  // Only the pause and sound buttons work while paused.
  const usable = gameState === "paused"
    ? TOUCH_BUTTONS.filter(b => b.key === "p" || b.key === "m")
    : TOUCH_BUTTONS;
  for (const button of usable) {
    const c = button.pos();
    if (Math.hypot(p.x - c.x, p.y - c.y) <= button.r + 12) return button;
  }
  return null;
}

// Move the knob toward the thumb (but no further than the edge of the
// joystick), then work out which direction keys that means.
function moveJoystick(x, y) {
  let dx = x - joystick.baseX;
  let dy = y - joystick.baseY;
  const dist = Math.hypot(dx, dy);
  if (dist > JOYSTICK_RADIUS) {
    dx = (dx / dist) * JOYSTICK_RADIUS;
    dy = (dy / dist) * JOYSTICK_RADIUS;
  }
  joystick.knobX = joystick.baseX + dx;
  joystick.knobY = joystick.baseY + dy;
  setJoystickKeys(dx / JOYSTICK_RADIUS, dy / JOYSTICK_RADIUS);
}

// Turn a joystick direction (each from -1 to 1) into arrow "keys".
// Pushing diagonally holds two arrows at once, just like on a keyboard.
function setJoystickKeys(nx, ny) {
  const set = (k, on) => (on ? pressKey(k) : releaseKey(k));
  set("arrowleft",  nx < -JOYSTICK_DEADZONE);
  set("arrowright", nx >  JOYSTICK_DEADZONE);
  set("arrowup",    ny < -JOYSTICK_DEADZONE);
  set("arrowdown",  ny >  JOYSTICK_DEADZONE);
}

if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("touchstart", handleTouchStart, { passive: false });
  window.addEventListener("touchmove", handleTouchMove, { passive: false });
  window.addEventListener("touchend", handleTouchEnd, { passive: false });
  window.addEventListener("touchcancel", handleTouchEnd, { passive: false });
}


// ---------------------------------------------------------------------
// DRAW: the joystick and buttons (called from draw/draw.js)
// ---------------------------------------------------------------------
function drawTouchControls() {
  if (!isTouch) return;

  if (gameState === "playing") {
    // Joystick: where your thumb is, or a faint hint where to put it.
    const active = joystick.touchId !== null;
    const baseX = active ? joystick.baseX : 110;
    const baseY = active ? joystick.baseY : view.height - 110;
    ctx.fillStyle = active ? "rgba(255, 255, 255, 0.15)" : "rgba(255, 255, 255, 0.07)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = 2;
    outlinedEllipse(baseX, baseY, JOYSTICK_RADIUS, JOYSTICK_RADIUS);
    ctx.fillStyle = active ? "rgba(255, 255, 255, 0.5)" : "rgba(255, 255, 255, 0.2)";
    drawEllipse(active ? joystick.knobX : baseX, active ? joystick.knobY : baseY, 24, 24);
  }

  for (const button of TOUCH_BUTTONS) {
    // While paused, only show pause and sound.
    if (gameState !== "playing" && !(gameState === "paused" && (button.key === "p" || button.key === "m"))) continue;
    drawTouchButton(button);
  }
}

function drawTouchButton(button) {
  const c = button.pos();
  const held = keys[button.key];

  // Is the button useful right now? (Greyed out if not.)
  let ready = true;
  if (button.key === " ") ready = player.weapon !== "none";
  if (button.key === "shift") ready = player.diveCooldown === 0;
  if (button.key === "q") ready = (player.iceCubes > 0) && (player.spicyTime > 0);

  ctx.fillStyle = held ? "rgba(255, 255, 255, 0.45)" : ready ? "rgba(0, 0, 0, 0.45)" : "rgba(0, 0, 0, 0.25)";
  ctx.strokeStyle = ready ? "rgba(255, 255, 255, 0.75)" : "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 2;
  outlinedEllipse(c.x, c.y, button.r, button.r);

  // The dive button fills up like a clock while it recharges.
  if (button.key === "shift" && player.diveCooldown > 0) {
    const done = 1 - player.diveCooldown / player.diveCooldownMax;
    ctx.strokeStyle = "#aee6ff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(c.x, c.y, button.r - 3, -Math.PI / 2, -Math.PI / 2 + done * Math.PI * 2);
    ctx.stroke();
  }

  // The USE button shows what weapon you'll use.
  if (button.key === " " && player.weapon === "ice") {
    drawIcePickup(c.x + 1, c.y - 4);    // pickups.js
  } else if (button.key === " " && player.weapon === "fire") {
    drawChiliPickup(c.x, c.y - 6);      // pickups.js
  }

  // Label
  ctx.fillStyle = ready ? "#ffffff" : "rgba(255, 255, 255, 0.4)";
  ctx.font = "bold " + (button.r > 30 ? 15 : 12) + "px sans-serif";
  ctx.textAlign = "center";
  const label = button.key === "m" ? (muted ? "OFF" : "SND") : button.label;
  const labelY = button.key === " " && player.weapon !== "none" ? c.y + 26 : c.y + 5;
  ctx.fillText(label, c.x, labelY);
}

// Shown when a phone is held upright.
function drawRotateHint() {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.fillStyle = "#ffd700";
  ctx.font = "bold 44px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Please turn your phone sideways", view.width / 2, view.height / 2);
  ctx.fillStyle = "#cccccc";
  ctx.font = "28px sans-serif";
  ctx.fillText("This game is played in landscape", view.width / 2, view.height / 2 + 50);
}
