// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  ENEMY KINDS: every kind of enemy describes itself here, in one place.
//  The rest of the code asks "what does this kind do?" instead of
//  checking each kind by name. To add a new enemy, make a file like
//  enemies/mantis.js that calls defineKind(...) and add it to index.html.
//
//  A kind can have:
//    firstStage, maxCount  how many appear: none before firstStage, then
//                          one more each stage, up to maxCount
//    hp                    starting health (default SHRIMP_MAX_HP)
//    colors                body/outline colors for each state (kindColors)
//    minimapColor          its dot on the minimap
//    armor                 damage taken from shrimp attacks (0.5 = half)
//    iceProof              ice cubes bounce off it
//    iceBounceMessage      what to say when they do
//    act(shrimp, target, friendly)
//                          its special skill. Returns true while busy with
//                          it (so it doesn't patrol or hunt that frame).
//                          target = the penguin, or for a buttered one an
//                          enemy shrimp / the boss (friendly = true).
//    drawBody(shrimp, body, outline, swim)  replaces the normal shrimp body
//    drawExtras(shrimp)    extra parts drawn on top of the body
//    drawCooked(shrimp)    extra parts on its chili-shrimp plate
// =====================================================================

const SHRIMP_MAX_HP = 3; // health of a plain shrimp

const ENEMY_KINDS = {};

function defineKind(name, settings) {
  ENEMY_KINDS[name] = Object.assign(
    { name: name, firstStage: 1, maxCount: 0, hp: SHRIMP_MAX_HP, armor: 1, iceProof: false },
    settings
  );
}

function kindOf(shrimp) {
  return ENEMY_KINDS[shrimp.kind];
}

// Every kind except plain shrimp, in the order they were defined.
function specialKinds() {
  return Object.values(ENEMY_KINDS).filter(kind => kind.name !== "normal");
}

// Every kind looks the same when buttered (gold) or cooked (chili red),
// so only the normal colors are different.
const BUTTERED_COLORS = ["#f4d03f", "#b7950b"];
const COOKED_COLORS = ["#e8452c", "#962d1c"];

function kindColors(body, outline) {
  return {
    normal: [body, outline],
    frozen: [body, outline],
    buttered: BUTTERED_COLORS,
    cooked: COOKED_COLORS,
  };
}

// The plain orange shrimp.
defineKind("normal", {
  colors: kindColors("#ff8f70", "#c4502f"),
  minimapColor: "#ff8f70",
});
