/* ============================================================================
   6b. Collision, trains, player, input, main loop, boot
   ========================================================================== */
const T = DIM.train;

/* ------------------------------ collision ------------------------------ */
function nearestDoorLocal(lx) { let nd = 1e9; for (let i = 0; i < DOORS_LOCAL.length; i++) { const d = Math.abs(lx - DOORS_LOCAL[i]); if (d < nd) nd = d; } return nd; }
function trainWalkOK(lx, lz) {
  if (lx < 0.46 || lx > 62.48) return false;
  if (lz < -1.14 || lz > 1.08) return false;
  for (let i = 0; i < LC.length; i++) {
    const cx = LC[i], u = lx - cx, hb = 7.32;
    if (Math.abs(u) <= hb) {
      const nd = Math.min(Math.abs(u - T.doorU[0]), Math.abs(u - T.doorU[1]), Math.abs(u - T.doorU[2]));
      if (nd <= 0.85) return Math.abs(lz) <= 1.08;
      return Math.abs(lz) <= 0.62;
    }
    if (i < LC.length - 1) {
      const ncx = LC[i + 1], gs = cx + hb, ge = ncx - hb;
      if (lx > gs && lx < ge) return Math.abs(lz) <= 0.40;
    }
  }
  return false;
}
function isInteriorPos(x, z) {
  const ts = G.train;
  if (!(ts.state === 'dwell' || ts.state === 'departing' || G.mode === 'riding' || G.riding)) return false;
  if (x >= 29.97 || z > -4.2) return false;
  const lx = x - ts.x, lz = z - T.laneZ;
  return lx > 0.45 && lx < 62.5 && lz > -1.14 && lz < 1.08 && trainWalkOK(lx, lz);
}
function canStand(x, z) {
  const ts = G.train, p = G.player;
  // ---- platform edge / train doorway / interior
  if (z < -3.92 && x < 29.97) {
    if (!(ts.state === 'dwell' || G.mode === 'riding' || G.riding)) return false;
    const lx = x - ts.x, lz = z - T.laneZ;
    if (G.mode === 'riding' || G.riding) return trainWalkOK(lx, lz);
    const nd = nearestDoorLocal(lx);
    const curInside = p.inTrain || isInteriorPos(p.x, p.z);
    if (lz <= 1.08) {
      if (!trainWalkOK(lx, lz)) return false;
      if (curInside) return true;
      return ts.doors > 0.5 && nd <= 0.62;
    }
    if (lz <= 1.78) {
      if (curInside && ts.doors <= 0.32 && lz < 1.5) return false;
      return nd <= (ts.doors > 0.5 ? 0.62 : 0.66);
    }
    return false;
  }
  // ---- region topology
  let ok = false;
  if (x > 71.65) ok = (x <= 80.28 && Math.abs(z) <= 2.85);
  else if (x >= 50.45) ok = Math.abs(z) <= 8.5;
  else if (x > 49.55) ok = (Math.abs(z) <= 0.82 && G.gateOpen && G.gateAnim > 0.22);
  else if (x >= 42.35) ok = Math.abs(z) <= 6.5;
  else if (x >= 41.65) ok = Math.abs(z) <= 2.22;
  else if (x >= 29.97) ok = Math.abs(z) <= 2.22;
  else if (x >= -37.25) ok = Math.abs(z) <= 3.92;
  if (!ok) return false;
  // ---- props
  for (let i = 0; i < COL.length; i++) {
    const c = COL[i];
    if (c.r !== undefined) { const dx = x - c.cx, dz = z - c.cz, rr2 = c.r + 0.24; if (dx * dx + dz * dz < rr2 * rr2) return false; }
    else if (x > c.x0 - 0.24 && x < c.x1 + 0.24 && z > c.z0 - 0.24 && z < c.z1 + 0.24) return false;
  }
  return true;
}
function floorHeightAt(x, z) {
  const ts = G.train;
  if (x < 29.97 && z < -3.9 && (G.mode === 'riding' || G.riding || ts.state === 'dwell' || ts.state === 'arriving' || ts.state === 'departing')) {
    const lx = x - ts.x, lz = z - T.laneZ;
    if (trainWalkOK(lx, lz)) return T.floorY;
    if (ts.state === 'dwell' && ts.doors > 0.3 && lz > 1.08 && lz < 1.8 && nearestDoorLocal(lx) <= 0.66) return T.floorY - 0.025;
  }
  if (x > 72) return streetY(x);
  if (x >= 42) return 0;
  if (x >= 30) return stairY(x);
  return -5.6;
}
function tryMove(dx, dz) {
  const p = G.player;
  if (canStand(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; return true; }
  if (Math.abs(dx) > 1e-5 && canStand(p.x + dx, p.z)) { p.x += dx; return true; }
  if (Math.abs(dz) > 1e-5 && canStand(p.x, p.z + dz)) { p.z += dz; return true; }
  return false;
}

/* ------------------------------ train rig ------------------------------ */
function setupTrainRig() {
  for (let i = 0; i < LC.length; i++) {
    const l = new THREE.PointLight(0xf2f6ff, 0, 6.4, 2); l.position.set(0, -3.55, T.laneZ); scene.add(l); trainRig.interior.push(l);
  }
  const head = new THREE.SpotLight(0xfff1d6, 0, 52, 0.36, 0.68, 1.8); scene.add(head); scene.add(head.target); trainRig.head = head;
  const dl = new THREE.PointLight(0xffe8c4, 0, 16, 2); dl.position.set(0, -4.2, -T.laneZ); scene.add(dl); trainRig.downLight = dl;
  trainRig.ready = true;
}

function updateTrainVisuals(t) {
  const ts = G.train, ds = G.down, tl = T.laneZ;
  if (!heroTrain) return;
  heroTrain.position.set(ts.x, 0, tl); heroTrain.visible = ts.state !== 'hidden';
  flybyTrain.position.set(ds.x, 0, -tl); flybyTrain.visible = ds.state === 'passing';
  applyDoorOpen(heroDoors, ts.doors);
  // interior lights
  let inten = 0;
  if (ts.state === 'dwell') inten = 7.6; else if (ts.state === 'arriving') inten = 5.6; else if (ts.state === 'departing') inten = 7.4;
  if (G.mode === 'riding') inten = 8.0;
  const opt = activeQ.cfg.optionalLights;
  for (let i = 0; i < trainRig.interior.length; i++) {
    const l = trainRig.interior[i], on = heroTrain.visible;
    l.visible = on;
    if (on) { l.intensity = inten; l.position.set(ts.x + LC[i], -3.55, tl); }
  }
  // headlight
  const hs = trainRig.head; let hi = 0;
  if (ts.state === 'arriving') hi = 300; else if (ts.state === 'dwell') hi = 80; else if (ts.state === 'departing' || G.mode === 'riding') hi = 220;
  hs.visible = heroTrain.visible && hi > 0;
  if (hs.visible) { hs.intensity = hi; hs.position.set(ts.x - 0.4, -4.66, tl); hs.target.position.set(ts.x - 28, -5.6, tl); hs.target.updateMatrixWorld(); }
  // downtown flyby sweeping light
  const dl = trainRig.downLight; dl.visible = ds.state === 'passing';
  if (dl.visible) { dl.intensity = 64; dl.position.set(ds.x + 1.2, -3.9, -tl); }
}

/* ------------------------------ train logic ------------------------------ */
function setDoors(ts, target, dt, openRate = 4.6, closeRate = 1.65) {
  const diff = target - ts.doors;
  if (Math.abs(diff) < 0.002) { ts.doors = target; return; }
  ts.doors = clamp(ts.doors + Math.sign(diff) * Math.min(Math.abs(diff), dt * (diff > 0 ? openRate : closeRate)), 0, 1);
}

function beginRide() {
  G.riding = true; G.mode = 'riding'; G.rideT = 0; G.rideAnn = 0; G.rideDone = false; G.ridePrevX = G.train.x;
  G.everBoarded = true; G.player.inTrain = true;
  G.train.state = 'departing'; G.train.t = 0; G.train.doorsTarget = 0; G.train.nextTimer = rr(58, 68);
  announce('Doors closing. This train is now leaving Times Square–Forty-Second Street.', '车门关闭，本班列车驶离时报广场–42街站。', 3.2);
  AudioX.speak('Doors closing.', { rate: 0.95 });
  $('prompt').classList.add('hidden'); $('crosshair').classList.remove('hot');
  refreshObjective(true);
}

function updateTrains(dt, t) {
  const ts = G.train, ds = G.down, p = G.player;

  // ---------- downtown non-stop flyby ----------
  if (ds.state === 'hidden') {
    ds.timer -= dt;
    if (ds.timer <= 0) { ds.state = 'passing'; ds.t = 0; ds.x = 132; ds.prevX = 132; ds.speed = 22; AudioX.squeal(1.2, 0.4); }
  } else {
    ds.t += dt; ds.prevX = ds.x;
    const k = ds.t / 12.4; ds.x = 132 - 268 * k; ds.speed = 268 / 12.4;
    if (k >= 1) { ds.state = 'hidden'; ds.x = 128; ds.timer = rr(46, 64); }
  }

  // ---------- riding the 2 uptown ----------
  if (G.mode === 'riding') {
    G.rideT += dt; ts.t = G.rideT;
    const dur = 15.6, k = clamp(G.rideT / dur, 0, 1), e = k * k * (3 - 2 * k);
    ts.x = -35 - 196 * e;
    ts.doors = Math.max(0, ts.doors - dt * 2.6); ts.doorsTarget = 0; ts.state = 'departing';
    if (G.rideT > 6.4 && G.rideAnn === 0) {
      G.rideAnn = 1; AudioX.announceChime();
      setTimeout(() => { if (G.mode === 'riding') say('Next stop, 34th Street–Penn Station.', '下一站，34 街–宾夕法尼亚车站。', { dur: 3.0, chime: false }); }, 520);
    }
    if (G.rideT > 11.3 && G.rideAnn === 1) {
      G.rideAnn = 2;
      say('This is 34th Street–Penn Station. Stand clear of the closing doors.', '这里是 34 街–宾州车站。请准备下车。', 3.0);
    }
    if (k >= 1 && !G.rideDone) { G.rideDone = true; finishRide(); }
  } else {
    switch (ts.state) {
      case 'hidden': {
        ts.x = 40; ts.doors = 0; ts.doorsTarget = 0; ts.timer -= dt;
        if (ts.timer <= 0) {
          ts.state = 'arriving'; ts.t = 0; ts.prevX = 40; ts.x = 40;
          AudioX.squeal(1.5, 0.5); AudioX.brakeHiss();
          if (p.x < 33) say('The next uptown 2 local train is now arriving.', '开往上城方向的 2 号线慢车正在进站，请站在黄线以内。', { dur: 3.6, speak: false });
        }
        break;
      }
      case 'arriving': {
        ts.t += dt; ts.prevX = ts.x;
        const dur = 8.2, k = clamp(ts.t / dur, 0, 1), e = 1 - Math.pow(1 - k, 2.7);
        ts.x = 40 - 75 * e; ts.doorsTarget = 0; setDoors(ts, 0, dt);
        if (k >= 1) {
          ts.x = -35; ts.state = 'dwell'; ts.dwell = 0; ts.doors = 0; ts.doorsTarget = 1; ts.chime1 = false; ts.chime2 = false;
          AudioX.brakeHiss(); setTimeout(() => AudioX.hiss(), 650);
          setTimeout(() => { if (G.train.state === 'dwell') { AudioX.announceChime(); say('This is Times Square–Forty-Second Street. This is an uptown 2 local train to Wakefield–241st Street.', '这里是时报广场–42 街站。本班为开往上城、终点 Wakefield–241st Street 的 2 号线慢车。', { dur: 5.6, chime: false }); } }, 900);
          toast('2 号线进站', 'Uptown & The Bronx · 车门即将开启<small>从站台右侧上车 · 停站约 28 秒</small>', 3400);
          refreshObjective(true);
        }
        break;
      }
      case 'dwell': {
        ts.dwell += dt; ts.x = -35;
        const closing = ts.dwell > 22.2;
        if (closing && !ts.chime1) { ts.chime1 = true; AudioX.chime(); say('Stand clear of the closing doors, please.', '车门即将关闭，请勿抢上抢下。', { dur: 3.2, chime: false, rate: 0.96 }); }
        if (closing && ts.dwell > 25.2 && !ts.chime2) { ts.chime2 = true; AudioX.chime(); }
        setDoors(ts, closing ? 0 : 1, dt);
        if (ts.dwell >= 28) {
          if (p.inTrain && isInteriorPos(p.x, p.z)) beginRide();
          else {
            ts.state = 'departing'; ts.t = 0; ts.doorsTarget = 0; ts.nextTimer = rr(58, 68);
            if (p.x < 29.97 && p.z < -3.9) { p.z = -3.76; p.vx = p.vz = 0; }
            if (p.x < 32) say('Stand clear of the closing doors.', '车门关闭，列车即将离站。', 2.2);
          }
        }
        break;
      }
      case 'departing': {
        ts.t += dt; ts.prevX = ts.x;
        const dur = 7.4, k = clamp(ts.t / dur, 0, 1), e = k * k * (1.7 - 0.7 * k);
        ts.x = -35 - 128 * e; ts.doorsTarget = 0; setDoors(ts, 0, dt);
        if (k >= 1) { ts.state = 'hidden'; ts.timer = ts.nextTimer; ts.x = 40; ts.doors = 0; ts.doorsTarget = 0; refreshObjective(true); }
        break;
      }
    }
  }

  // ---------- wind & sound ----------
  let windT = 0, lvl = 0, spd = 0;
  const camX = G.mode === 'menu' ? 68 : (p.x - G.train.x + G.train.x); // player world x
  if (ts.state === 'arriving' || ts.state === 'departing') {
    const mid = ts.x + 31.5, d = Math.abs(mid - p.x), prox = clamp(1 - d / 56, 0, 1);
    const spn = ts.state === 'arriving' ? (0.25 + 0.75 * (1 - clamp(ts.t / 8.2, 0, 1))) : (0.25 + 0.75 * clamp(ts.t / 7.4, 0, 1));
    if (p.x < 34) windT = Math.max(windT, prox * 0.95);
    lvl = Math.max(lvl, prox * 0.85); spd = Math.max(spd, spn);
  }
  if (ts.state === 'dwell') lvl = Math.max(lvl, 0.2 * clamp(1 - Math.abs(-20 - p.x) / 55, 0, 1));
  if (G.mode === 'riding') { lvl = Math.max(lvl, 0.82); spd = Math.max(spd, Math.abs(Math.sin(clamp(G.rideT / 15.6, 0, 1) * Math.PI))); }
  if (ds.state === 'passing') {
    const mid = ds.x + 31.5, d = Math.abs(mid - p.x), prox = clamp(1 - d / 60, 0, 1);
    if (p.x < 34) windT = Math.max(windT, prox);
    lvl = Math.max(lvl, prox * 1.05); spd = Math.max(spd, 1);
  }
  G.windTarget = windT;
  G.wind = damp(G.wind, windT, windT > G.wind ? 2.4 : 1.2, dt);
  ATMO.wind = G.wind;
  if (G.mode !== 'menu') {
    AudioX.setTrain(lvl, spd);
    AudioX.setRain(clamp((p.x - 68.5) / 9.5, 0, 1) * 0.95 + (G.wind > 0.1 ? 0.12 : 0));
  }
}
function updateTrainAndRide(dt, t) {
  const prevX = G.train.x;
  updateTrains(dt, t);
  if (G.mode === 'riding') G.player.x += G.train.x - prevX;
}

/* ------------------------------ player update ------------------------------ */
function surfaceType() {
  const p = G.player;
  if (p.inTrain || G.mode === 'riding') return 'train';
  if (p.x > 72) return 'stairs';
  if (p.x >= 30 && p.x < 42.2) return 'stairs';
  if (p.x < 30) return 'platform';
  return 'hall';
}

function updatePlayer(dt, t, allowControl = true) {
  const p = G.player, ts = G.train;
  let f = 0, s = 0, sprint = false;
  if (allowControl) {
    const k = G.keys;
    if (k.KeyW || k.ArrowUp) f += 1; if (k.KeyS || k.ArrowDown) f -= 1;
    if (k.KeyD || k.ArrowRight) s += 1; if (k.KeyA || k.ArrowLeft) s -= 1;
    if (G.joy.active) { f += -G.joy.y; s += G.joy.x; }
    sprint = !!(k.ShiftLeft || k.ShiftRight || G.runTouch);
  }
  const mag = Math.hypot(f, s);
  let dx = 0, dz = 0;
  if (mag > 0.08) {
    f /= mag; s /= mag;
    const lim = Math.min(1, mag);
    const sinY = Math.sin(G.yaw), cosY = Math.cos(G.yaw);
    dx = (f * (-sinY) + s * cosY) * lim; dz = (f * (-cosY) + s * (-sinY)) * lim;
  }
  const inTrain = p.inTrain || G.mode === 'riding';
  const maxSp = inTrain ? (G.mode === 'riding' ? 1.9 : (sprint ? 3.2 : 2.3)) : (sprint ? 4.35 : 2.6);
  p.vx = damp(p.vx, dx * maxSp, 11, dt); p.vz = damp(p.vz, dz * maxSp, 11, dt);
  if (G.mode === 'riding') { p.vx *= 0.96; p.vz *= 0.96; }
  // sub-stepped collision slide
  const vlen = Math.hypot(p.vx, p.vz), total = vlen * dt;
  if (total > 1e-5) {
    const steps = Math.max(1, Math.ceil(total / 0.14));
    for (let i = 0; i < steps; i++) tryMove(p.vx * dt / steps, p.vz * dt / steps);
  }
  // recompute zone flags
  p.inTrain = isInteriorPos(p.x, p.z);
  const onPlatNow = (p.x < 30.04 && Math.abs(p.z) <= 3.98 && !p.inTrain && (G.mode !== 'riding')) || (p.inTrain && ts.state === 'dwell');
  if (onPlatNow) {
    if (!G.onPlatform && !G.paPlayed && ts.state !== 'dwell') {
      G.paPlayed = true; G.onPlatform = true;
      setTimeout(() => { if (G.mode === 'playing' && !G.overlay) { AudioX.announceChime(); say('Ladies and gentlemen, please stand away from the platform edge.', '各位乘客，请站在黄线以内，远离站台边缘。', { dur: 3.2, chime: false }); } }, 650);
    } else if (!G.paPlayed) G.onPlatform = true;
    G.onPlatform = true;
  }
  if (p.inTrain && ts.state === 'dwell') G.everBoarded = true;
  if (p.x < 49.6 && G.gateOpen) G.enteredPaid = true;
  // vertical / bob / footsteps
  const fy = floorHeightAt(p.x, p.z);
  if (Math.abs(G.camY - fy) > 1.4) G.camY = fy;
  G.camY = damp(G.camY, fy, 13, dt);
  const spd = Math.hypot(p.vx, p.vz);
  if (spd > 0.35 && allowControl) {
    p.stepDist += spd * dt;
    p.bob += dt * (sprint ? 11.6 : 8.8) * clamp(spd / 2.6, 0.55, 1.45);
    p.bobAmt = damp(p.bobAmt, sprint ? 0.046 : 0.03, 8, dt);
    const stride = (G.mode === 'riding' || p.inTrain) ? 0.62 : (surfaceType() === 'stairs' ? 0.62 : (sprint ? 1.08 : 0.82));
    if (p.stepDist >= stride) { p.stepDist = 0; if (G.mode !== 'riding' || true) AudioX.footstep(surfaceType(), sprint && p.inTrain); }
  } else {
    p.bobAmt = damp(p.bobAmt, 0, 7, dt);
  }
  // roll from strafing
  const sinY = Math.sin(G.yaw), cosY = Math.cos(G.yaw);
  const strafeLocal = (p.vx * cosY - p.vz * sinY) / Math.max(maxSp, 0.1);
  p.roll = damp(p.roll, -strafeLocal * 0.012, 6, dt);

  // riding clacks & sway
  let swayY = 0, swayRoll = 0, swayPitch = 0;
  if (G.mode === 'riding') {
    const k = clamp(G.rideT / 15.6, 0, 1), sp = Math.abs(Math.cos(k * Math.PI));
    swayY = Math.sin(t * 9.2) * 0.012 * sp + Math.sin(t * 2.1) * 0.01 * sp;
    swayRoll = Math.sin(t * 2.35) * 0.008 * sp + Math.sin(t * 7.3) * 0.003 * sp;
    swayPitch = Math.sin(t * 3.1 + 1.2) * 0.0035 * sp;
    G.clackT -= dt;
    if (G.clackT <= 0 && sp > 0.12) { AudioX.clack(0.35 + 0.55 * sp); G.clackT = 0.52 - 0.22 * sp + Math.random() * 0.08; }
  }
  // shake from flyby / riding
  let shP = 0, shY = 0;
  G.shake = damp(G.shake, G.shake > 0.01 ? G.shake * 0.92 : 0, 3, dt);
  if (G.shake > 0.002) { shP = Math.sin(t * 47.0) * 0.0016 * G.shake; shY = Math.sin(t * 39.0 + 1.3) * 0.0014 * G.shake; }

  const bobY = Math.sin(p.bob * 2) * p.bobAmt;
  const bobP = Math.sin(p.bob) * 0.0034 * p.bobAmt * 18;
  camera.position.set(p.x + Math.sin(t * 6.1) * 0.004 * (G.mode === 'riding' ? 1 : 0), G.camY + EYE + bobY + swayY, p.z + swayRoll * 0.4);
  camera.rotation.set(G.pitch + bobP + swayPitch + shP, G.yaw + shY, p.roll + swayRoll, 'YXZ');
  updateFocus(dt);
  const onStairs = (p.x >= 30.35 && p.x < 42.15);
  updateReflectorForPlayer(p.x, p.z, p.inTrain || G.mode === 'riding', onStairs);
  G.player.onPlatformNow = onPlatNow;
}

/* ------------------------------ title camera ------------------------------ */
function updateTitleCamera(dt, t) {
  G.titleT += dt;
  const k = 0.5 - 0.5 * Math.cos(G.titleT * 0.05);
  const x = lerp(70.6, 65.4, k), z = lerp(1.15, -0.35, k) + Math.sin(G.titleT * 0.11) * 0.3, y = 1.72 + Math.sin(G.titleT * 0.17) * 0.045;
  const yaw = Math.PI / 2 + lerp(0.035, -0.075, k) + Math.sin(G.titleT * 0.09) * 0.022;
  const pitch = -0.022 + Math.sin(G.titleT * 0.13) * 0.012;
  camera.fov = 60; camera.updateProjectionMatrix();
  camera.position.set(x, y, z); camera.rotation.set(pitch, yaw, Math.sin(G.titleT * 0.07) * 0.004, 'YXZ');
  updateReflectorForPlayer(x, z, false, false);
}

/* ------------------------------ flicker ------------------------------ */
function updateFlicker(t) {
  for (const f of worldRef.flicker) {
    let k = 1;
    if (f.type === 'buzz') {
      k = 1 - 0.07 * Math.max(0, Math.sin(t * 36.0 + 1.3) * Math.sin(t * 11.3 + 0.2)) - 0.24 * Math.pow(Math.max(0, Math.sin(t * 0.83 + f.seed)), 26);
      if (G.train.state === 'arriving' || G.train.state === 'departing' || G.mode === 'riding') k *= 0.94 + 0.06 * Math.sin(t * 19.0);
    } else {
      const n1 = Math.sin(t * 12.7 + 2.2) * Math.sin(t * 5.1 + 0.4) * Math.sin(t * 27.3 + 1.1);
      const drop = Math.sin(t * 0.61 + f.seed) > 0.955 ? 0.3 : 1.0;
      k = n1 > 0.42 ? (0.18 + 0.28 * (0.5 + 0.5 * Math.sin(t * 53.0))) : (0.92 + 0.08 * Math.sin(t * 43.0));
      k *= drop;
    }
    f.mat.emissiveIntensity = f.base * clamp(k, 0.05, 1.1);
    if (f.light) f.light.intensity = f.baseI * clamp(k, 0.05, 1.1);
  }
}

/* ------------------------------ countdown sign ------------------------------ */
let _cdTimer = 0;
function drawCountdown() {
  const c = SIG._countdownCanvas, x = c.getContext('2d'), w = c.width, h = c.height, ts = G.train;
  x.fillStyle = '#06080d'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#111a27'; x.fillRect(0, 0, w, 54);
  x.fillStyle = '#f2c078'; x.font = `600 28px ${COND}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('UPTOWN & THE BRONX  ·  TRAIN ARRIVALS', 24, 29);
  x.textAlign = 'right'; x.fillStyle = '#9db0c9'; x.font = `500 25px ${MONO}`; x.fillText(G.clockStr || '11:47 PM', w - 24, 29);
  let status = '', col = '#ffb43a';
  if (ts.state === 'dwell') { status = 'AT THIS STATION'; col = ts.dwell > 22.2 ? '#ff4f3e' : '#5df08c'; }
  else if (ts.state === 'arriving') status = 'ARRIVING';
  else if (ts.state === 'departing' && G.mode !== 'riding') status = 'DEPARTING';
  else if (G.mode === 'riding') { status = 'EN ROUTE'; col = '#8fd18a'; }
  else status = ts.timer < 26 ? 'DUE' : '1 min';
  drawBullet(x, 72, 134, 41, '2', '#EE352E', '#fff');
  x.textAlign = 'left'; x.fillStyle = '#f3f0e8'; x.font = `600 66px ${COND}`; x.fillText('Uptown & The Bronx', 136, 126);
  x.fillStyle = col; x.font = `700 56px ${COND}`; x.textAlign = 'right'; x.fillText(status, w - 26, 126);
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(24, 174, w - 48, 2);
  drawBullet(x, 50, 214, 21, '3', '#EE352E', '#fff'); x.fillStyle = '#cfd6df'; x.font = `500 31px ${COND}`; x.textAlign = 'left'; x.fillText('Uptown & The Bronx', 82, 215);
  x.fillStyle = '#93a4b8'; x.textAlign = 'right'; x.font = `500 29px ${MONO}`; x.fillText((G.mode === 'riding' ? '—' : '6 min'), w - 26, 215);
  drawBullet(x, 352, 214, 21, '1', '#EE352E', '#fff'); drawBullet(x, 396, 214, 21, '7', '#B933AD', '#fff'); x.fillStyle = '#93a4b8'; x.textAlign = 'left'; x.font = `500 27px ${MONO}`; x.fillText('1 · 11 min    7 · 4 min', 430, 215);
  SIG._countdownTex.needsUpdate = true;
}

/* ------------------------------ ending ------------------------------ */
function fmtDuration(sec) { const s = Math.max(0, Math.floor(sec)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
function populateEnding() {
  const fare = G.ticketUsed ? '$2.90' : '$0.00';
  $('end-fare').textContent = fare;
  $('end-mem').innerHTML = `${G.memCount}<small>/ 3</small>`;
  const kit = []; let total = 0;
  for (const k of Object.keys(G.items)) { if (G.items[k] > 0) { total += G.items[k]; } }
  if (!total) { $('end-kit').textContent = '轻装上车'; $('end-kit').style.fontSize = '22px'; }
  else {
    const names = Object.keys(G.items).filter(k => G.items[k] > 0).map(k => `${ITEM_SHORT[k]}×${G.items[k]}`);
    $('end-kit').textContent = total > 3 ? `${ITEM_SHORT[Object.keys(G.items).find(k => G.items[k] > 0)]} 等 ${total} 件` : names.join(' · ');
    $('end-kit').style.fontSize = total > 3 ? '20px' : (names.join(' · ').length > 12 ? '19px' : '22px');
  }
  $('end-time').textContent = fmtDuration(G.playSeconds);
  const m = G.gameMin % (24 * 60), hh = Math.floor(m / 60), mm = m % 60, suf = hh >= 12 ? 'PM' : 'AM', h12 = ((hh + 11) % 12) + 1;
  const arr = document.querySelector('#ending .end-top div:last-child'); if (arr) arr.textContent = `Arrived · ${h12}:${String(mm).padStart(2, '0')} ${suf}`;
}
function finishRide() {
  if (G.ended) return;
  G.ended = true; G.mode = 'ended'; G.overlay = null;
  AudioX.brakeHiss();
  const fadeEl = $('fade'); fadeEl.classList.remove('white'); fadeEl.classList.add('on');
  setTimeout(() => {
    $('hud').classList.add('hidden'); $('subtitle').classList.add('hidden'); $('prompt').classList.add('hidden'); $('crosshair').classList.remove('hot');
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) { } }
    populateEnding(); $('ending').classList.remove('hidden');
    setTimeout(() => fadeEl.classList.remove('on'), 80);
  }, 680);
}

/* ------------------------------ input & UI ------------------------------ */
function lockPointer(force = false) {
  if (IS_TOUCH) return;
  if (!canvasEl.requestPointerLock) return;
  if (document.pointerLockElement === canvasEl) return;
  try {
    const res = canvasEl.requestPointerLock({ unadjustedMovement: false });
    if (res && res.catch) res.catch(() => { });
  } catch (e) { }
}
function openPause() {
  if (G.mode === 'paused' || G.mode === 'ended' || G.mode === 'menu' || G.mode === 'boot') return;
  if (G.overlay) { G.overlay = null; $('modal').classList.add('hidden'); }
  G.look.id = null; G.mode = 'paused'; $('pause').classList.remove('hidden'); $('prompt').classList.add('hidden'); $('crosshair').classList.remove('hot');
  $('tbtn-use').classList.add('off');
  G.keys = {}; G.joy.active = false; G.joy.x = G.joy.y = 0; setJoyKnob(0, 0);
  if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) { } }
  AudioX.stopSpeech();
}
function resumeGame() {
  if (G.mode !== 'paused') return;
  $('pause').classList.add('hidden'); G.mode = G.riding ? 'riding' : 'playing';
  if (!IS_TOUCH) lockPointer();
}
function toggleMute() {
  G.muted = !G.muted; AudioX.setMuted(G.muted);
  toast('声音', G.muted ? '已静音<small>按 M 或在暂停菜单中恢复</small>' : '已恢复现场声与模拟广播', 2200);
}
function doInteract() {
  if (G.mode === 'menu' || G.mode === 'paused' || G.mode === 'ended' || G.overlay) return;
  if (G.near && G.near.enabled !== false) { AudioX.init(); G.near.action(); }
}
function setJoyKnob(dx, dy) { const k = $('joyKnob'); if (k) k.style.transform = `translate(${dx}px, ${dy}px)`; }

function setupInput() {
  const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyE' && !e.repeat) { doInteract(); return; }
    if (e.code === 'KeyM' && !e.repeat) { toggleMute(); return; }
    if (e.code === 'Escape') {
      if (G.overlay) { closeOverlay(); return; }
      if (G.mode === 'paused') { resumeGame(); return; }
      if (G.mode === 'playing' || G.mode === 'riding') { openPause(); return; }
    }
    if (MOVE_KEYS.includes(e.code)) {
      G.keys[e.code] = true;
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => { delete G.keys[e.code]; });
  window.addEventListener('blur', () => { G.keys = {}; if (G.mode === 'playing' || G.mode === 'riding') { if (!G.overlay) openPause(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && (G.mode === 'playing' || G.mode === 'riding') && !G.overlay) openPause(); });

  // desktop mouse look while locked
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== canvasEl) return;
    if (G.mode !== 'playing' && G.mode !== 'riding') return;
    if (G.overlay) return;
    G.yaw -= e.movementX * 0.0021 * G.sens;
    G.pitch -= e.movementY * 0.0019 * G.sens;
    G.pitch = clamp(G.pitch, -1.32, 1.32);
  });
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvasEl;
    if (!locked && (G.mode === 'playing' || G.mode === 'riding') && !G.overlay) openPause();
  });
  document.addEventListener('pointerlockerror', () => { });

  // canvas pointer: click to lock (desktop) / drag to look (touch)
  canvasEl.addEventListener('pointerdown', (e) => {
    if (G.mode !== 'playing' && G.mode !== 'riding') return;
    if (G.overlay) return;
    if (G.look.id === null || G.look.id === e.pointerId) {
      G.look.id = e.pointerId; G.look.x = e.clientX; G.look.y = e.clientY;
      try { canvasEl.setPointerCapture(e.pointerId); } catch (err) { }
    }
    if (e.pointerType === 'touch') e.preventDefault();
    else if (!document.pointerLockElement) lockPointer();
  });
  canvasEl.addEventListener('pointermove', (e) => {
    if (G.look.id !== e.pointerId) return;
    if (G.mode !== 'playing' && G.mode !== 'riding') return;
    if (document.pointerLockElement === canvasEl) return;
    const dx = e.clientX - G.look.x, dy = e.clientY - G.look.y; G.look.x = e.clientX; G.look.y = e.clientY;
    const k = (e.pointerType === 'touch' ? 0.0044 : 0.0036) * G.sens * (window.innerWidth < 700 ? 1.15 : 1.0);
    G.yaw -= dx * k; G.pitch = clamp(G.pitch - dy * k * 0.86, -1.3, 1.3);
  });
  const endLook = (e) => { if (e.pointerId === G.look.id) G.look.id = null; };
  canvasEl.addEventListener('pointerup', endLook); canvasEl.addEventListener('pointercancel', endLook);

  // joystick
  const joy = $('joy'), knob = $('joyKnob');
  const setJoy = (e) => {
    const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy; const max = 38, d = Math.hypot(dx, dy) || 1;
    if (d > max) { dx = dx / d * max; dy = dy / d * max; }
    G.joy.x = dx / max; G.joy.y = dy / max; setJoyKnob(dx, dy);
  };
  joy.addEventListener('pointerdown', (e) => { if (G.mode !== 'playing' && G.mode !== 'riding') return; G.joy.active = true; G.joy.id = e.pointerId; joy.classList.add('active'); try { joy.setPointerCapture(e.pointerId); } catch (err) { } setJoy(e); e.preventDefault(); e.stopPropagation(); });
  joy.addEventListener('pointermove', (e) => { if (!G.joy.active || e.pointerId !== G.joy.id) return; setJoy(e); e.preventDefault(); });
  const endJoy = (e) => { if (e.pointerId !== G.joy.id) return; G.joy.active = false; G.joy.id = null; G.joy.x = G.joy.y = 0; joy.classList.remove('active'); setJoyKnob(0, 0); };
  joy.addEventListener('pointerup', endJoy); joy.addEventListener('pointercancel', endJoy);

  // buttons
  $('btn-pause').addEventListener('click', () => openPause());
  $('btn-resume').addEventListener('click', () => resumeGame());
  $('btn-resume-x').addEventListener('click', () => resumeGame());
  $('btn-restart').addEventListener('click', () => location.reload());
  $('tbtn-use').addEventListener('click', (e) => { e.preventDefault(); doInteract(); });
  $('tbtn-run').addEventListener('click', (e) => { e.preventDefault(); G.runTouch = !G.runTouch; $('tbtn-run').classList.toggle('on', G.runTouch); });
  $('modal').addEventListener('pointerdown', (e) => { if (e.target === $('modal')) closeOverlay(); });
  $('sens').addEventListener('input', (e) => { G.sens = parseFloat(e.target.value); $('sens-val').textContent = G.sens.toFixed(2).replace(/0$/, '') + '×'; });
  window.addEventListener('resize', () => { resizePost(); });
  window.addEventListener('contextmenu', (e) => e.preventDefault());
}

function setQualityButtons() {
  document.querySelectorAll('.quality button').forEach(b => b.classList.toggle('on', b.dataset.q === activeQ.name));
}
function setupUI() {
  document.querySelectorAll('.quality button').forEach(b => {
    b.onclick = () => { applyQuality(b.dataset.q); G.qualityChangeAt = G.playSeconds; G.autoDowngrades = 0; toast('画质预设', { cinematic: '电影级：景深、动态模糊、全阴影与平面反射已开启。', balanced: '均衡：保留阴影与反射，关闭景深与动态模糊。', performance: '性能：关闭阴影与反射，适合移动设备。' }[b.dataset.q], 2600); };
  });
  $('btn-enter').addEventListener('click', () => {
    if (G.mode !== 'menu') return;
    AudioX.init();
    $('fade').classList.add('on');
    if (!IS_TOUCH) lockPointer();
    setTimeout(() => { startGame(); }, 380);
  });
  $('btn-again').addEventListener('click', () => { try { AudioX.stopSpeech(); } catch (e) { } location.reload(); });
  $('btn-stay').addEventListener('click', () => {
    $('ending').classList.add('hidden'); $('hud').classList.remove('hidden');
    G.ended = false; G.riding = false; G.freeRoam = true; G.mode = 'playing'; G.overlay = null; G.rideDone = false; G.look.id = null;
    try { AudioX.stopSpeech(); } catch (e) { }
    const p = G.player; p.x = 15.5; p.z = 1.2; p.inTrain = false; p.vx = p.vz = 0; G.camY = -5.6; G.yaw = Math.PI / 2 + 0.08; G.pitch = -0.02;
    const ts = G.train; ts.state = 'hidden'; ts.timer = 24; ts.x = 40; ts.doors = 0; ts.doorsTarget = 0; ts.t = 0; ts.nextTimer = rr(58, 68);
    G.down.state = 'hidden'; G.down.x = 128; G.down.timer = 18; G.wind = 0; ATMO.wind = 0;
    G.onPlatform = true; updateHudDynamic(); refreshObjective(true); drawCountdown();
    $('fade').classList.remove('on');
    if (!IS_TOUCH) lockPointer();
  });
  $('btn-enter').addEventListener('pointerdown', () => { AudioX.init(); }, { passive: true });
}

function startGame() {
  if (G.started) return;
  G.started = true; G.mode = 'playing'; G.overlay = null; G.ended = false; G.look.id = null;
  AudioX.init(); G.audioReady = true;
  $('menu').classList.add('hidden'); $('loading').classList.add('hidden'); $('hud').classList.remove('hidden');
  const p = G.player; p.x = 69.6; p.z = 0.7; p.y = 0; p.vx = p.vz = 0; p.inTrain = false; G.camY = 0; G.yaw = Math.PI / 2 + 0.04; G.pitch = -0.025; p.bob = 0; p.bobAmt = 0;
  resizePost();
  const ts = G.train; ts.state = 'hidden'; ts.timer = 33; ts.x = 40; ts.doors = 0; ts.doorsTarget = 0; ts.t = 0; ts.dwell = 0; ts.nextTimer = 62;
  G.down.state = 'hidden'; G.down.timer = 16; G.down.x = 128;
  G.playSeconds = 0; G.gameMin = 23 * 60 + 47; G.lastClockSec = -1; G.everBoarded = false; G.onPlatform = false; G.paPlayed = false; G.freeRoam = false; G.enteredPaid = false; G.autoDowngrades = 0; G.qualityChangeAt = 0; G.lastHudKey = '';
  updateHudDynamic(); updateInventory(); refreshObjective(true); drawCountdown();
  $('fade').classList.remove('on');
  setTimeout(() => { if (G.mode === 'playing' && !G.overlay) say('Good evening. The time is eleven forty-seven. This is Times Square–Forty-Second Street.', '晚上好。现在是 11 点 47 分，这里是时报广场–42 街站。', { dur: 4.8, rate: 0.9 }); }, 1300);
  setTimeout(() => { if (G.mode === 'playing' || G.mode === 'riding') toast('今晚的行程', '买一张单程票（$2.90），刷票进站，赶上开往上城的 2 号线。<small>报摊、售票机与马赛克壁画都值得慢慢看；三件失物散落在站内。</small>', 5200); }, 700);
  if (!IS_TOUCH) lockPointer();
  setQualityButtons();
}

/* ------------------------------ HUD live loop helpers ------------------------------ */
function updateUI(dt, t) {
  // dynamic clock & countdown
  const newMin = 23 * 60 + 47 + Math.floor(G.playSeconds / 5);
  if (newMin !== G.gameMin) { G.gameMin = newMin; updateHudDynamic(); }
  _cdTimer -= dt; if (_cdTimer <= 0) { _cdTimer = 0.4; drawCountdown(); }
  // nearest interactable
  const p = G.player, py = floorHeightAt(p.x, p.z);
  let best = null, bestD = 1e9;
  for (let i = 0; i < G.interactables.length; i++) {
    const it = G.interactables[i]; if (it.enabled && !it.enabled()) continue;
    const d = Math.hypot(p.x - it.x, p.z - it.z);
    if (d < it.r && Math.abs(py - (it.y === undefined ? py : it.y)) < 2.4) { if (d < bestD) { bestD = d; best = it; } }
  }
  G.near = best;
  const prompt = $('prompt'), useBtn = $('tbtn-use');
  if (best && !G.overlay && G.mode !== 'ended' && G.mode !== 'paused') {
    const lab = best.label(), sub = best.sub();
    if (G._promptKey !== lab + '|' + sub) {
      G._promptKey = lab + '|' + sub;
      $('prompt-text').textContent = lab; $('prompt-sub').textContent = '· ' + sub;
      $('prompt-key').textContent = IS_TOUCH ? 'USE' : 'E';
    }
    prompt.classList.remove('hidden'); $('crosshair').classList.add('hot'); if (useBtn) useBtn.classList.remove('off');
  } else {
    prompt.classList.add('hidden'); $('crosshair').classList.remove('hot'); if (useBtn) useBtn.classList.add('off');
  }
  refreshObjective(false);
  // live HUD location if changed
  const ln = locationName(); if (ln !== G._locName) { G._locName = ln; $('hud-location').textContent = ln; }
}

/* ------------------------------ main loop ------------------------------ */
let _lastNow = 0, _fpsT = 0, _fpsN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!_lastNow) _lastNow = now;
  let dt = (now - _lastNow) / 1000; _lastNow = now;
  if (!(dt > 0)) dt = 0.016; if (dt > 0.066) dt = 0.066;
  const t = now / 1000;

  _fpsT += dt; _fpsN++;
  if (_fpsT > 2.2) {
    const fps = _fpsN / _fpsT; _fpsT = 0; _fpsN = 0; G.fps = fps;
    if ((G.mode === 'playing' || G.mode === 'riding') && !G.overlay) {
      if (fps < 25 && activeQ.name !== 'performance' && G.playSeconds - G.qualityChangeAt > 6 && G.autoDowngrades < 2) {
        G.autoDowngrades++;
        const nq = activeQ.name === 'cinematic' ? 'balanced' : 'performance';
        applyQuality(nq); G.qualityChangeAt = G.playSeconds;
        toast('画质自动调整', `帧率偏低，已切换至「${nq === 'balanced' ? '均衡' : '性能'}」画质。<small>可在暂停菜单中手动切回；景深与动态模糊已关闭。</small>`, 4200);
      }
    }
  }

  if (G.mode === 'menu') {
    G.titleT += dt;
    updateTitleCamera(dt, t);
    updateAtmosphere(dt, t);
    updateTrainVisuals(t);
    // gentle title particles: no train sim
  } else if (G.mode === 'playing' || G.mode === 'riding') {
    const sim = !G.overlay;
    if (sim) {
      G.playSeconds += dt;
      updateTrainAndRide(dt, t);
      updateGateAnimation(dt);
      updatePlayer(dt, t, true);
      updateUI(dt, t);
      if (AudioX.ready) AudioX.update(dt, t);
    } else {
      // modal open — world holds its breath, camera stays put
      G.player.vx = 0; G.player.vz = 0;
      if (AudioX.ready) AudioX.update(dt * 0.2, t);
    }
    updateTrainVisuals(t);
    updateAtmosphere(dt, t);
  } else {
    if (AudioX.ready) AudioX.update(dt * 0.25, t);
    updateAtmosphere(dt, t);
    updateTrainVisuals(t);
  }
  updateFlicker(t);
  renderFrame(dt, t);
}

/* ------------------------------ boot ------------------------------ */
async function boot() {
  try {
    const params = new URLSearchParams(location.search);
    const paramQ = params.get('q');
    G.autoStart = params.get('autostart') === '1';
    const defaultQ = (paramQ && QUALITY[paramQ]) ? paramQ : (IS_TOUCH ? 'balanced' : 'cinematic');
    activeQ.name = defaultQ; activeQ.cfg = QUALITY[defaultQ];

    setLoad('正在调亮站台灯光…'); await nextFrame();
    scene.environment = buildEnvironment();
    await nextFrame();
    setLoad('正在烧制釉面瓷砖与赤陶地面…'); await nextFrame();
    buildMaterials();
    await nextFrame();
    setLoad('正在镶嵌站名马赛克与线路牌…'); await nextFrame();
    SIG = buildSignLibrary();
    await nextFrame();
    setLoad('正在架设站厅、楼梯、站台与雨夜街口…'); await nextFrame();
    buildWorld();
    await nextFrame();
    setLoad('正在编组 R142 不锈钢列车…'); await nextFrame();
    const tr = buildTrains(); heroTrain = tr.hero; flybyTrain = tr.flyby; heroDoors = tr.doors;
    setupTrainRig();
    await nextFrame();
    setLoad('正在校准镜头、反射与胶片颗粒…'); await nextFrame();
    createReflector();
    applyQuality(defaultQ);
    setupInteractables();
    setupInput();
    setupUI();
    updateHudDynamic(); updateInventory();
    drawCountdown();
    await nextFrame();

    G.mode = 'menu'; G.titleT = 0;
    updateTitleCamera(0.016, performance.now() / 1000);
    updateTrainVisuals(0);
    drawCountdown();
    renderFrame(0.016, 0);
    $('loading').classList.add('hidden');
    $('menu').classList.remove('hidden');
    setQualityButtons();
    if (G.autoStart) startGame();
    requestAnimationFrame(frame);
  } catch (err) {
    console.error(err);
    const l = $('loading');
    l.innerHTML = `<div class="load-k" style="color:#ee6a5e">SIGNAL FAILURE</div><div class="load-t">无法启动三维场景</div><div class="load-s">${String((err && err.message) || err).replace(/</g, '&lt;')}<br><br>请使用支持 WebGL2 的现代浏览器（Chrome / Edge / Safari / Firefox），关闭省电模式后刷新重试。</div>`;
  }
}

(async () => {
  try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1900))]); } catch (e) { }
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
  boot();
})();

// debugging / automation hook (also powers optional guided screenshots)
window.__LL = {
  G, THREE, SIG, MAT, TEX, COLOR: COL, hero: () => heroTrain, camera, scene, renderer, activeQ, applyQuality, updateTrains, updatePlayer, startGame, openShop, openTVM, tryGate, finishRide, startRide: beginRide, drawCountdown, refreshObjective, updateHudDynamic, canStand, floorHeightAt, trainWalkOK, isInteriorPos, nearestDoorLocal, DOORS_LOCAL, LC,
  teleport(x, z, yaw, pitch) {
    const p = G.player; p.x = x; p.z = z; p.vx = p.vz = 0; if (yaw !== undefined) G.yaw = yaw; if (pitch !== undefined) G.pitch = pitch;
    p.inTrain = isInteriorPos(x, z); G.camY = floorHeightAt(x, z); updatePlayer(0.016, performance.now() / 1000, false);
  },
  setTrain(state, x, opts = {}) { const ts = G.train; ts.state = state; if (x !== undefined) ts.x = x; if (opts.timer !== undefined) ts.timer = opts.timer; if (opts.doors !== undefined) { ts.doors = opts.doors; ts.doorsTarget = opts.doors; } if (opts.dwell !== undefined) ts.dwell = opts.dwell; },
  get player() { return G.player; }, get near() { return G.near; },
  get info() { return { mode: G.mode, overlay: G.overlay, money: G.money, ticket: G.ticket, gateOpen: G.gateOpen, train: { ...G.train }, down: { ...G.down }, player: { ...G.player }, mem: G.memCount, q: activeQ.name, fps: G.fps }; },
};
