// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  3D VIEW: switch between the normal 2D view and the 3D view.
//
//  THE TRICK: the game itself is still 2D. Every rule (moving, fighting,
//  items, bosses) runs on the same flat map as always. The 3D view is
//  just a different PICTURE of that map: each frame, view3d/scene3d.js
//  reads where everything is and moves its 3D models to match. So 2D and
//  3D play exactly the same, and the tests don't need any 3D at all.
//
//  The 3D drawing uses Three.js (a free library, in lib/three). It's
//  only downloaded when you switch to 3D, so the 2D game stays small.
//  If this device can't draw 3D, the game says so and stays in 2D.
//
//  Switch: V or the 3D VIEW button on the title screen, or "View" in
//  the pause menu. Your choice is remembered (penguinView).
// =====================================================================

const VIEW_KEY = "penguinView";
const THREE_URL = "lib/three/three.module.js";

let wants3D = false;        // did the player pick 3D?
let threeStatus = "off";    // "off", "loading", "ready" or "failed"
let failed3DFrames = 0;     // 3D frames that went wrong in a row (too many: back to 2D)

// Is the 3D view actually on right now?
function using3D() {
  return wants3D && threeStatus === "ready";
}

function toggleView() {
  setView(!wants3D);
  beep("select");
}

function setView(on, quietly = false) {
  wants3D = on;
  writeStorage(VIEW_KEY, on ? "3d" : null); // core/save.js
  if (on) {
    start3D(quietly);
  } else {
    show3DCanvas(false);
    if (!quietly) message = "2D view.";
  }
}

// Load Three.js (once), then build the 3D scene (view3d/scene3d.js).
function start3D(quietly) {
  if (threeStatus === "ready") {
    show3DCanvas(true);
    if (!quietly) message = "3D view! Same game, new look.";
    return;
  }
  if (threeStatus === "loading") return;
  threeStatus = "loading";
  if (!quietly) message = "Loading the 3D view...";
  Promise.resolve()
    .then(() => load3DLibrary())
    .then(library => {
      globalThis.THREE = library;
      setUp3D(); // view3d/scene3d.js
      threeStatus = "ready";
      failed3DFrames = 0;
      if (wants3D) {
        show3DCanvas(true);
        if (!quietly) message = "3D view! Same game, new look.";
      }
    })
    .catch(problem => giveUp3D(problem));
}

// Download Three.js. (The tests swap this for a pretend one.)
function load3DLibrary() {
  return import(new URL(THREE_URL, document.baseURI).href);
}

// No 3D on this device (or it broke): back to 2D, and say so.
function giveUp3D(problem) {
  if (problem) console.warn("The 3D view isn't working here:", problem);
  threeStatus = "failed";
  wants3D = false;
  writeStorage(VIEW_KEY, null);
  show3DCanvas(false);
  message = "Sorry, 3D doesn't work on this device. Back to 2D!";
}

// Draw one 3D frame (from core/draw.js). If 3D keeps going wrong, give
// up on it, so the game never stays broken.
function draw3DFrame() {
  try {
    draw3D(); // view3d/scene3d.js
    failed3DFrames = 0;
  } catch (problem) {
    failed3DFrames += 1;
    if (failed3DFrames >= 3) giveUp3D(problem);
    else throw problem;
  }
}

// Last time you picked 3D? Start in 3D again.
if (readStorage(VIEW_KEY) === "3d") setView(true, true);
