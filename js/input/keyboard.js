// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  INPUT: keep track of the keyboard
//    keys["a"]         is true the whole time A is HELD down
//    justPressed("q")  is true only on the ONE frame Q was first pressed
//                      (good for things like switching weapons, so one
//                       press = one switch)
//  The touch controls (input/touch.js) use pressKey / releaseKey too, so the
//  rest of the game doesn't care if you're on a keyboard or a phone.
// =====================================================================

const keys = {};
const pressed = {};

// Hold a key down.
function pressKey(k) {
  if (!keys[k]) pressed[k] = true; // it wasn't held before, so it's a new press
  keys[k] = true;
}

// Let go of a key.
function releaseKey(k) {
  keys[k] = false;
}

window.addEventListener("keydown", e => {
  pressKey(e.key.toLowerCase());
  unlockAudio(); // shared/sound.js: browsers only allow sound after you press something
  // stop arrow keys and space from scrolling the web page
  if (e.key.startsWith("Arrow") || e.key === " ") e.preventDefault();
});

window.addEventListener("keyup", e => {
  releaseKey(e.key.toLowerCase());
});

// Let go of every key. If the window loses focus (you switch to another
// app or tab), we never hear the keys being let go, so without this the
// penguin would keep walking by itself.
function releaseAllKeys() {
  for (const k in keys) keys[k] = false;
}
window.addEventListener("blur", releaseAllKeys);

// A quick press, for tapping menu buttons on phones: pressed for this one
// frame (justPressed), but not held down.
function tapKey(k) {
  pressKey(k);
  releaseKey(k);
}

function justPressed(k) {
  return pressed[k] === true;
}

// Called at the end of every frame (in core/main.js) so "just pressed"
// only lasts one frame.
function clearPressed() {
  for (const k in pressed) delete pressed[k];
}
