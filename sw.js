// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  OFFLINE HELPER (a "service worker"): lets the game work with no
//  internet, once it's been opened (or installed as an app) one time.
//    - The first time, it saves a copy of every game file on this device.
//    - Online: it always fetches the newest files (so updates show up),
//      and keeps its copy up to date.
//    - Offline: it hands the game its saved copy instead.
//  PRIVACY: it only ever touches this game's own files on this website.
//  Nothing is sent anywhere. (Started by js/core/install.js.)
// =====================================================================

const CACHE = "my-adventure-game";

// Files the page doesn't list itself (it loads them later).
// (tests/run-tests.js checks these all exist.)
const EXTRA_FILES = [
  "./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png",
  "lib/three/three.module.js", "lib/three/three.core.js", // the 3D view
  "sounds/firey-woosh.mp3", "sounds/ice-magic.mp3", "sounds/nomnomnomnom.mp3", "sounds/whoosh-wind.mp3",
];

// Save one file (a fresh copy from the website). Failing is fine: we try again next time.
async function saveCopy(cache, file) {
  try {
    const response = await fetch(file, { cache: "no-cache" });
    if (response.ok && response.status === 200) await cache.put(file, response);
  } catch (e) {}
}

// First time: save every file the page loads (read from index.html, so a
// new game file is never missed), plus the extra ones.
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    let page = "";
    try { page = await (await fetch("index.html", { cache: "no-cache" })).text(); } catch (e) {}
    const listed = [...page.matchAll(/(?:src|href)="([\w./-]+)"/g)].map(m => m[1]);
    for (const file of new Set([...EXTRA_FILES, ...listed])) await saveCopy(cache, file);
    await self.skipWaiting();
  })());
});

// Tidy up copies from older versions of this helper.
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

// Every file the game asks for: the newest from the website, or the saved
// copy when there's no internet.
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return; // only our own files
  event.respondWith((async () => {
    try {
      const fresh = await fetch(request);
      if (fresh.status === 200 && fresh.type === "basic") {
        const copy = fresh.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
      }
      return fresh;
    } catch (e) {
      const saved = await caches.match(request, { ignoreSearch: true }); // ("index.html?play" is index.html)
      if (saved) return saved;
      if (request.mode === "navigate") return (await caches.match("index.html")) || Response.error();
      return Response.error();
    }
  })());
});
