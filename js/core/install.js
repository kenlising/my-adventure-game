// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  INSTALL AS AN APP, AND PLAY OFFLINE:
//    - manifest.webmanifest tells phones and computers the game's name,
//      icon (icons/) and that it wants the whole screen, sideways. Then
//      the browser offers "Install app" / "Add to Home Screen".
//    - sw.js (the "service worker") saves the game's files on this
//      device, so it works with no internet.
//  The helper only starts on a real website (https://, or this computer
//  while testing): not when the game is opened straight from a folder.
//  Nothing is sent anywhere.
// =====================================================================

function startOfflineHelper() {
  if (typeof navigator === "undefined" || !navigator.serviceWorker || typeof location === "undefined") return;
  const testing = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if (location.protocol !== "https:" && !testing) return;
  try {
    navigator.serviceWorker.register("sw.js").catch(() => {}); // (if it can't, the game still works online)
  } catch (e) {}
}
startOfflineHelper();
