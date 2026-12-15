// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  3D SKY AND SURROUNDINGS: what you see beyond the walls.
//    - the sky: a huge ball around the camera, colored from deep water
//      high up to a lighter color near the ground (each theme has its
//      own: world/themes.js "sky"). The fog fades far-away things into
//      that same color, so the world melts into the sky.
//    - light rays shining down from above, slowly swaying (warm glows
//      in the Volcano)
//    - scenery all around the map: rock spires and boulders, ice spires,
//      tall kelp, or smoking peaks with glowing tops ("scenery")
//  All of it is only for looks.
// =====================================================================

const SKY_SIZE = 90;        // how big the sky ball is (tiles; the camera sees up to 120)
const RAY_COUNT = 7;        // light rays around you
const SCENERY_BAND = 14;    // scenery stands up to this many tiles past the map's edge

const sky3D = { dome: null, rays: [], look: "" };

function setUpSky3D(scene) {
  // The sky: colors painted on the inside of a big ball (one color per point).
  const geometry = new THREE.SphereGeometry(SKY_SIZE, 24, 16);
  geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3));
  const dome = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  dome.renderOrder = -1; // behind everything
  scene.add(dome);
  sky3D.dome = dome;

  // Light rays: tall see-through cones, narrow at the top, glowing softly.
  for (let i = 0; i < RAY_COUNT; i++) {
    const material = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.06,
                                                   blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const ray = new THREE.Mesh(new THREE.ConeGeometry(1.8, 16, 12, 1, true), material);
    ray.userData.seed = i;
    scene.add(ray);
    sky3D.rays.push(ray);
  }
  sky3D.look = "";
}

// Paint the sky for this theme (only when the theme changes).
function paintSky3D() {
  const look = theme.sky.join(",");
  if (look === sky3D.look) return;
  sky3D.look = look;
  const high = new THREE.Color(theme.sky[0]), low = new THREE.Color(theme.sky[1]), c = new THREE.Color();
  const positions = sky3D.dome.geometry.attributes.position, colors = sky3D.dome.geometry.attributes.color;
  for (let i = 0; i < positions.count; i++) {
    const up = clamp(positions.getY(i) / SKY_SIZE, -0.2, 1); // -0.2 (below) .. 1 (straight up)
    c.copy(low).lerp(high, Math.pow(clamp(up + 0.1, 0, 1), 0.6));
    colors.setXYZ(i, c.r, c.g, c.b);
  }
  colors.needsUpdate = true;
  for (const ray of sky3D.rays) ray.material.color.set(theme.rays);
}

// Every frame (from view3d/scene3d.js): the sky follows the camera, and
// the rays drift around you and shimmer.
function updateSky3D(camera, scene) {
  paintSky3D();
  sky3D.dome.position.copy(camera.position);
  scene.fog.color.set(theme.sky[1]).lerp(new THREE.Color(theme.rock), 0.35); // far away melts into the sky
  const c = centerOf(player);
  sky3D.rays.forEach((ray, i) => {
    ray.visible = !settings.lowDetail; // core/settings.js: Low detail 3D: no light rays
    const a = i * 2.4 + frameCount * 0.0015;
    const reach = (usingFirstPerson() ? 3 : 7) + (i % 3) * 3; // (the 3D camera is up high: keep them away from it)
    ray.position.set(c.x * PX + Math.cos(a) * reach, 8, c.y * PX + Math.sin(a) * reach);
    ray.rotation.set(0.12 * Math.sin(frameCount * 0.004 + i), 0, 0.15 + 0.1 * Math.cos(frameCount * 0.005 + i));
    const strength = usingFirstPerson() ? 1 : 0.45; // fainter from up high, so they don't cover the picture
    ray.material.opacity = (0.04 + 0.03 * (0.5 + 0.5 * Math.sin(frameCount * 0.02 + i * 1.7))) * strength;
  });
}

// The scenery all around the map (from view3d/world3d.js, when the map is built).
function addScenery3D(root, cols, rows) {
  const spires = [], lumps = [], glows = [], stalks = [];
  const outside = (x, z) => x < -0.5 || z < -0.5 || x > cols + 0.5 || z > rows + 0.5;
  const rockColor = new THREE.Color(theme.wall).multiplyScalar(0.6);
  for (let i = 0; i < 260; i++) {
    // Somewhere in the band around the map (worked out from i, so it's the same every time).
    const side = Math.floor(tileNoise(i, 1, 50) * 4);
    const along = tileNoise(i, 2, 50), out = 2.5 + tileNoise(i, 3, 50) * SCENERY_BAND; // (not right against the wall)
    const x = side === 0 ? -out : side === 1 ? cols + out : along * (cols + 2 * SCENERY_BAND) - SCENERY_BAND;
    const z = side === 2 ? -out : side === 3 ? rows + out : along * (rows + 2 * SCENERY_BAND) - SCENERY_BAND;
    if (!outside(x, z)) continue;
    const big = 0.5 + tileNoise(i, 4, 50);              // 0.5 .. 1.5
    const shade = 0.75 + tileNoise(i, 5, 50) * 0.5;
    const look = theme.scenery;
    if (look === "kelp") {                               // tall swaying kelp
      stalks.push({ x, y: 40 * big, z, sx: 2.2, sy: 80 * big, sz: 2.2, rz: (tileNoise(i, 6, 50) - 0.5) * 0.3,
                    color: "#" + new THREE.Color("#2e8b57").multiplyScalar(shade).getHexString() });
      if (i % 3 === 0) lumps.push({ x, y: 4, z, sx: 30 * big, sy: 10 * big, sz: 26 * big, color: "#" + rockColor.clone().multiplyScalar(shade).getHexString() });
    } else if (i % 2 === 0) {                            // a tall spire / peak
      const h = (look === "peaks" ? 120 : 90) * big;
      const color = look === "ice" ? "#" + new THREE.Color("#bfe6f7").multiplyScalar(shade).getHexString()
                                   : "#" + rockColor.clone().multiplyScalar(shade).getHexString();
      spires.push({ x, y: h / 2, z, sx: (look === "peaks" ? 34 : 18) * big, sy: h, sz: (look === "peaks" ? 34 : 18) * big, color });
      if (look === "peaks" && i % 4 === 0) glows.push({ x, y: h, z, sx: 6 * big, sy: 4 * big, sz: 6 * big, color: "#ff7a1a" });
    } else {                                             // a boulder
      lumps.push({ x, y: 6 * big, z, sx: 26 * big, sy: 18 * big, sz: 22 * big, ry: tileNoise(i, 7, 50) * 3,
                   color: "#" + rockColor.clone().multiplyScalar(shade).getHexString() });
    }
  }
  const flat = paint("#ffffff", { flat: true });
  addInstanced3D(root, kit.cone, flat, spires);    // view3d/decor3d.js
  addInstanced3D(root, kit.sphere, flat, lumps);
  addInstanced3D(root, kit.cylinder, paint("#ffffff", { see: 0.9 }), stalks);
  addInstanced3D(root, kit.sphere, paint("#ffffff", { glow: true }), glows);
}
