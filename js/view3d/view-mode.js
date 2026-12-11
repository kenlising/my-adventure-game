// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  VIEWS: three ways to see the same game.
//    2D            the map from above (the normal view)
//    3D            the camera floats above and behind you
//    FIRST PERSON  through your animal's eyes (view3d/first-person.js)
//
//  THE TRICK: the game itself is still 2D. Every rule (moving, fighting,
//  items, bosses) runs on the same flat map as always. The 3D views are
//  just a different PICTURE of that map: each frame, view3d/scene3d.js
//  reads where everything is and moves its 3D models to match. So all
//  the views play the same, and the tests don't need any 3D at all.
//
//  The 3D drawing uses Three.js (a free library, in lib/three). It's
//  only downloaded when you switch to 3D, so the 2D game stays small.
//  If this device can't draw 3D, the game says so and stays in 2D.
//
//  Switch: V (2D -> 3D -> first person -> 2D), the VIEW button on the
//  title screen, or "View" in the pause menu. Your choice is
//  remembered (penguinView).
// =====================================================================

const VIEW_KEY = "penguinView";
const THREE_URL = "lib/three/three.module.js";
const VIEWS = ["2d", "3d", "fp"];
const VIEW_NAMES = { "2d": "2D", "3d": "3D", fp: "1ST PERSON" };

let viewChoice = "2d";      // the view the player picked
let threeStatus = "off";    // "off", "loading", "ready" or "failed"
let failed3DFrames = 0;     // 3D frames that went wrong in a row (too many: back to 2D)

// Is a 3D view actually on right now?
function using3D() {
  return viewChoice !== "2d" && threeStatus === "ready";
}

// Is it first person, right now?
function usingFirstPerson() {
  return viewChoice === "fp" && using3D();
}

// The view's name, for the buttons ("2D", "3D", "1ST PERSON").
function viewName() {
  if (viewChoice !== "2d" && threeStatus === "loading") return "LOADING 3D...";
  return VIEW_NAMES[using3D() ? viewChoice : "2d"];
}

// V: the next view.
function toggleView() {
  const next = VIEWS[(VIEWS.indexOf(viewChoice) + 1) % VIEWS.length];
  setView(next);
  beep("select");
}

function setView(choice, quietly = false) {
  if (!VIEWS.includes(choice)) choice = "2d";
  viewChoice = choice;
  if (choice !== "fp" && mouseLooking()) document.exitPointerLock(); // view3d/first-person.js: give the mouse back
  writeStorage(VIEW_KEY, choice === "2d" ? null : choice); // core/save.js
  if (choice === "2d") {
    show3DCanvas(false);
    if (!quietly) message = "2D view.";
  } else {
    start3D(quietly);
  }
}

// What to say when a 3D view starts.
function announceView() {
  message = viewChoice === "fp"
    ? (isTouch ? "First person! Left thumb: walk. Right thumb: drag to look (or slide on USE / SKILL to aim and shoot). Shots lock onto shrimp near the middle."
               : "First person! Click the game to look with the mouse, or use the arrow keys. Shots lock onto shrimp near the middle.")
    : "3D view! Same game, new look.";
}

// Load Three.js (once), then build the 3D scene (view3d/scene3d.js).
function start3D(quietly) {
  if (threeStatus === "ready") {
    show3DCanvas(true);
    if (viewChoice === "fp") startFirstPerson(); // view3d/first-person.js
    if (!quietly) announceView();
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
      if (viewChoice !== "2d") {
        show3DCanvas(true);
        if (viewChoice === "fp") startFirstPerson();
        if (!quietly) announceView();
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
  viewChoice = "2d";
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

// The view you picked last time.
const savedView = readStorage(VIEW_KEY);
if (savedView === "3d" || savedView === "fp") setView(savedView, true);
