/* ============================================================================
   2a. World — unpaid hall, paid hall, stairwell, rainy street entrance
   ========================================================================== */
let SIG = null;
const COL = [];              // colliders: {x0,x1,z0,z1} or {cx,cz,r}
const SIGN_MESHES = [];      // static signage (for optional shadow exclusion)
const B = {};                // geometry batches

function addColBox(x0, x1, z0, z1) { COL.push({ x0, x1, z0, z1 }); }
function addColCircle(cx, cz, r) { COL.push({ cx, cz, r }); }

function signPlane(mat, w, h, x, y, z, ry = 0, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.set(o.rx || 0, ry, o.rz || 0);
  m.castShadow = false; m.receiveShadow = false;
  if (o.order !== undefined) m.renderOrder = o.order;
  (o.parent || scene).add(m); SIGN_MESHES.push(m);
  return m;
}
function hangingSign(mat, w, h, x, y, z, ry = 0, o = {}) {
  const m = signPlane(mat, w, h, x, y, z, ry, o);
  return m;
}
// inward normal of a plane rotated by ry around Y
function inward(ry) { return { x: Math.sin(ry), z: Math.cos(ry) }; }

function tileWall(batch, mat, cx, cz, y0, y1, width, ry, o = {}) {
  const { wain = 1.15, green = true, repU = 1.2, repV = 1.2, trim = true } = o;
  const n = inward(ry);
  if (green && (y1 - y0) > wain + 0.1) {
    batch.plane(MAT.wallGreen, width, wain, cx, y0 + wain / 2, cz, { ry, uRep: width / 1.0, vRep: wain / 1.0 });
    batch.plane(mat, width, y1 - y0 - wain, cx, (y0 + wain + y1) / 2, cz, { ry, uRep: width / repU, vRep: (y1 - y0 - wain) / repV });
    if (trim) {
      const alongX = Math.abs(n.z) > 0.5;
      batch.box(MAT.paintedGreen, alongX ? width + 0.02 : 0.07, 0.075, alongX ? 0.07 : width + 0.02, cx + n.x * 0.035, y0 + wain + 0.01, cz + n.z * 0.035);
      batch.box(MAT.brass, alongX ? width + 0.02 : 0.045, 0.022, alongX ? 0.045 : width + 0.02, cx + n.x * 0.06, y0 + wain + 0.058, cz + n.z * 0.06);
    }
  } else {
    batch.plane(mat, width, y1 - y0, cx, (y0 + y1) / 2, cz, { ry, uRep: width / repU, vRep: (y1 - y0) / repV });
  }
  // skirting
  if (green) {
    const alongX = Math.abs(n.z) > 0.5;
    batch.box(MAT.paintedBlack, alongX ? width + 0.02 : 0.05, 0.16, alongX ? 0.05 : width + 0.02, cx + n.x * 0.025, y0 + 0.08, cz + n.z * 0.025);
  }
}

/* local materials for props */
const _smCache = new Map();
function sm(hex, rough = 0.6, metal = 0.0, env = 0.5) {
  const k = hex + '_' + rough + '_' + metal + '_' + env;
  if (!_smCache.has(k)) _smCache.set(k, stdMat({ color: hex, roughness: rough, metalness: metal, envMapIntensity: env }));
  return _smCache.get(k);
}

/* ---------------------------------------------------------------------------
   Floor medallion & small decal textures
   --------------------------------------------------------------------------- */
function makeFloorMedallion() {
  const S = 760, art = mkCanvas(S, S), x = art.getContext('2d');
  x.clearRect(0, 0, S, S);
  x.fillStyle = '#d3c5a5'; x.beginPath(); x.arc(S / 2, S / 2, S * 0.47, 0, 6.3); x.fill();
  x.strokeStyle = '#1e3a5d'; x.lineWidth = 34; x.beginPath(); x.arc(S / 2, S / 2, S * 0.43, 0, 6.3); x.stroke();
  x.strokeStyle = '#b5944c'; x.lineWidth = 16; x.beginPath(); x.arc(S / 2, S / 2, S * 0.385, 0, 6.3); x.stroke();
  x.strokeStyle = '#3d6850'; x.lineWidth = 12; x.beginPath(); x.arc(S / 2, S / 2, S * 0.34, 0, 6.3); x.stroke();
  // compass star
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, len = i % 4 === 0 ? S * 0.32 : i % 2 === 0 ? S * 0.23 : S * 0.17;
    x.fillStyle = i % 2 === 0 ? '#1e3a5d' : '#3d6850';
    x.beginPath(); x.moveTo(S / 2 + Math.cos(a) * len, S / 2 + Math.sin(a) * len); x.lineTo(S / 2 + Math.cos(a + 0.16) * 90, S / 2 + Math.sin(a + 0.16) * 90); x.lineTo(S / 2 + Math.cos(a - 0.16) * 90, S / 2 + Math.sin(a - 0.16) * 90); x.closePath(); x.fill();
  }
  x.fillStyle = '#d9cba9'; x.beginPath(); x.arc(S / 2, S / 2, S * 0.2, 0, 6.3); x.fill();
  x.strokeStyle = '#b5944c'; x.lineWidth = 12; x.beginPath(); x.arc(S / 2, S / 2, S * 0.2, 0, 6.3); x.stroke();
  x.fillStyle = '#1e3a5d'; x.font = `700 148px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('42', S / 2, S / 2 + 6);
  x.font = `600 26px ${COND}`; spacedText(x, 'TIMES SQUARE', S / 2, S * 0.115, 7);
  const mos = mosaicFromArt(art, 9, 771, { grout: '#3e362a', variation: 0.08, highlight: 0.22 });
  const out = mkCanvas(mos.width, mos.height), ox = out.getContext('2d');
  ox.beginPath(); ox.arc(out.width / 2, out.height / 2, out.width * 0.468, 0, 6.3); ox.clip(); ox.drawImage(mos, 0, 0);
  return out;
}
function makeDecalTexture(kind) {
  const c = mkCanvas(512, 512), x = c.getContext('2d'), r = mulberry32(kind * 71 + 5);
  if (kind === 'puddle') {
    x.clearRect(0, 0, 512, 512);
    for (let i = 0; i < 26; i++) { const cx = 256 + (r() - 0.5) * 190, cy = 256 + (r() - 0.5) * 130, rad = 45 + r() * 80; const g = x.createRadialGradient(cx, cy, rad * 0.2, cx, cy, rad); g.addColorStop(0, 'rgba(8,12,16,0.85)'); g.addColorStop(0.75, 'rgba(8,12,16,0.62)'); g.addColorStop(1, 'rgba(8,12,16,0)'); x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
  } else if (kind === 'wet') {
    // damp sheen with footprints
    x.clearRect(0, 0, 512, 512);
    const g = x.createLinearGradient(0, 0, 512, 512); g.addColorStop(0, 'rgba(150,180,215,0.0)'); g.addColorStop(0.5, 'rgba(150,180,215,0.35)'); g.addColorStop(1, 'rgba(150,180,215,0)'); x.fillStyle = g; x.fillRect(40, 360, 430, 150);
    x.fillStyle = 'rgba(8,12,16,0.5)';
    for (let i = 0; i < 7; i++) { // sole prints
      const px = 80 + i * 52 + (r() - 0.5) * 22, py = 430 - i * 42, a = (r() - 0.5) * 0.5; x.save(); x.translate(px, py); x.rotate(a);
      x.beginPath(); x.ellipse(0, 0, 13, 30, 0, 0, 6.3); x.fill(); x.beginPath(); x.ellipse(0, -46, 10, 16, 0, 0, 6.3); x.fill(); x.restore();
    }
  } else if (kind === 'grime') {
    x.clearRect(0, 0, 512, 512);
    for (let i = 0; i < 22; i++) { const cx = r() * 512, cy = r() * 512, rad = 30 + r() * 130; const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, `rgba(10,9,7,${0.2 + r() * 0.25})`); g.addColorStop(1, 'rgba(10,9,7,0)'); x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
  } else if (kind === 'gum') {
    x.clearRect(0, 0, 512, 512);
    for (let i = 0; i < 48; i++) { const cx = r() * 512, cy = r() * 512, rad = 2.5 + r() * 5; x.fillStyle = `rgba(18,17,15,${0.3 + r() * 0.3})`; x.beginPath(); x.ellipse(cx, cy, rad, rad * (0.6 + r() * 0.5), r() * 3, 0, 6.3); x.fill(); x.fillStyle = 'rgba(200,195,180,0.12)'; x.beginPath(); x.ellipse(cx - rad * 0.3, cy - rad * 0.3, rad * 0.4, rad * 0.25, 0, 0, 6.3); x.fill(); }
  }
  return c;
}
function decalMat(kind, opacity = 1, additive = false) {
  const t = canvasTex(makeDecalTexture(kind), { srgb: true, aniso: 4 });
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
function addFloorDecal(mat, w, d, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2; m.rotation.z = ry; m.position.set(x, y, z); m.renderOrder = 2; scene.add(m); return m;
}
function makeTagTexture(text, color = '#d6d2c4', seed = 1) {
  const w = 640, h = 300, c = mkCanvas(w, h), x = c.getContext('2d'), r = mulberry32(seed);
  x.clearRect(0, 0, w, h); x.save(); x.translate(w / 2, h / 2); x.rotate(-0.09);
  x.font = `italic 700 150px ${COND}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = color; x.shadowBlur = 26; x.fillStyle = color; x.fillText(text, 0, 0); x.shadowBlur = 6; x.fillText(text, 0, 0);
  // paint drips
  x.shadowBlur = 0; for (let i = 0; i < 8; i++) { const px = -220 + i * 62 + r() * 20; const len = 14 + r() * 44; x.fillRect(px, 44, 5 + r() * 4, len); }
  x.restore(); return c;
}
function addTag(text, color, w, h, x, y, z, ry, seed = 1) {
  const t = canvasTex(makeTagTexture(text, color, seed), { srgb: true });
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.86 });
  return signPlane(m, w, h, x, y, z, ry);
}

/* ---------------------------------------------------------------------------
   UNPAID HALL  (x 50..72, z -9..9, y 0..4.5)
   --------------------------------------------------------------------------- */
function buildHall() {
  const bs = B.struct, bp = B.props, bn = B.noShadow;
  const H = DIM.hall, yT = H.h;

  // floors
  bs.plane(MAT.floorHall, 22, 18, 61, 0, 0, { rx: -Math.PI / 2, uRep: 22 / 2.4, vRep: 18 / 2.4 });
  bs.plane(MAT.floorPaid, 8.05, 14, 45.98, 0.001, 0, { rx: -Math.PI / 2, uRep: 8 / 2.4, vRep: 14 / 2.4 });

  // hall ceiling (plaster, facing down) + beams
  bs.plane(MAT.plaster, 22, 18, 61, yT, 0, { rx: Math.PI / 2, uRep: 22 / 2.4, vRep: 18 / 2.4 });
  for (const bx of [54, 58, 62, 66, 70]) bp.box(MAT.ceilingSteel, 0.34, 0.36, 18, bx, yT - 0.18, 0);
  for (const bz of [-4.5, 4.5]) bp.box(MAT.ceilingSteel, 22, 0.26, 0.28, 61, yT - 0.15, bz);
  // ceiling medallions (round plaster vents)
  for (const bx of [56, 60, 64, 68]) {
    bp.cyl(MAT.plaster, 0.62, 0.7, 0.07, 24, bx, yT - 0.05, 0);
    bp.torus(MAT.paintedCream, 0.6, 0.045, bx, yT - 0.09, 0, { rx: Math.PI / 2, ts: 28 });
    for (let k = 0; k < 8; k++) bn.box(MAT.paintedCream, 0.5, 0.02, 0.035, bx + Math.cos(k * 0.785) * 0.28, yT - 0.09, Math.sin(k * 0.785) * 0.28, { ry: -k * 0.785 });
  }

  // ---- walls
  // north wall z=-9 (faces +Z)
  tileWall(bs, MAT.wallCreamHall, 61, -9, 0, yT, 22, 0);
  // south wall z=9 (faces -Z)
  tileWall(bs, MAT.wallCreamHall, 61, 9, 0, yT, 22, Math.PI);
  // west side walls (x=50) flanking fare line, face +X
  tileWall(bs, MAT.wallCream, 50, 7.15, 0, yT, 3.7, Math.PI / 2);
  tileWall(bs, MAT.wallCream, 50, -7.15, 0, yT, 3.7, Math.PI / 2);
  // west header above gates (y 2.55..4.5)
  bs.plane(MAT.wallCream, 10.6, 1.95, 50, 3.525, 0, { ry: Math.PI / 2, uRep: 10.6 / 1.2, vRep: 1.95 / 1.2 });
  bp.box(MAT.paintedGreen, 0.22, 0.34, 10.7, 50.02, 2.56, 0);
  // east wall x=72 flanking portal (faces -X)
  tileWall(bs, MAT.wallCreamHall, 72, -6.15, 0, yT, 5.7, -Math.PI / 2);
  tileWall(bs, MAT.wallCreamHall, 72, 6.15, 0, yT, 5.7, -Math.PI / 2);
  bs.plane(MAT.wallCream, 6.6, 0.78, 72, yT - 0.39, 0, { ry: -Math.PI / 2, uRep: 6.6 / 1.2, vRep: 0.78 / 1.2 });
  // portal trim
  bp.box(MAT.paintedGreen, 0.38, 3.78, 0.36, 71.85, 1.89, -3.35);
  bp.box(MAT.paintedGreen, 0.38, 3.78, 0.36, 71.85, 1.89, 3.35);
  bp.box(MAT.paintedGreen, 0.38, 0.36, 6.9, 71.85, 3.79, 0);
  bp.box(MAT.brass, 0.06, 3.45, 0.07, 71.62, 1.82, -3.15);
  bp.box(MAT.brass, 0.06, 3.45, 0.07, 71.62, 1.82, 3.15);

  // cornice band around hall
  bp.box(MAT.paintedGreen, 22, 0.22, 0.14, 61, yT - 0.26, -8.92);
  bp.box(MAT.paintedGreen, 22, 0.22, 0.14, 61, yT - 0.26, 8.92);
  bp.box(MAT.brass, 22, 0.045, 0.18, 61, yT - 0.38, -8.9);
  bp.box(MAT.brass, 22, 0.045, 0.18, 61, yT - 0.38, 8.9);
  bp.box(MAT.paintedGreen, 0.14, 0.22, 11.2, 71.9, yT - 0.26, -3.4 - 2.9 + 2.9); // visual filler
  // pilasters (false columns) along hall walls
  for (const px of [53.4, 58.2, 63.0, 67.8]) {
    for (const sgn of [-1, 1]) {
      bp.box(MAT.paintedGreen, 0.42, yT - 0.5, 0.16, px, (yT - 0.5) / 2, sgn * 8.9);
      bp.box(MAT.wallCream, 0.34, 1.15, 0.1, px, 0.62, sgn * 8.82);
      bp.box(MAT.brass, 0.5, 0.07, 0.2, px, 1.21, sgn * 8.88);
      bp.box(MAT.paintedGreen, 0.56, 0.2, 0.24, px, yT - 0.48, sgn * 8.86);
    }
  }

  // skirting shadow line at left of kiosk wall etc. handled by tileWall

  /* ---------- FARE CONTROL GATES at x=50 ---------- */
  buildFareGates();
  // overhead header signs (facing +X, visible from hall side)
  signPlane(SIG.fareControl, 2.5, 0.39, 50.15, 2.86, 0, Math.PI / 2);
  // lane indicator for player's lane (material swapped when opened)
  const indMesh = signPlane(SIG.laneX, 0.44, 0.27, 50.16, 2.42, 0, Math.PI / 2);
  worldRef.gateIndicator = indMesh;
  // OMNY readers on cabinets
  for (const cz of [-1.05, 1.05]) {
    bn.box(MAT.blackPlastic, 0.2, 0.05, 0.26, 49.93, 1.07, cz);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.058, 20), MAT.neonGreen.clone());
    ring.rotation.x = -Math.PI / 2; ring.position.set(49.93, 1.098, cz); scene.add(ring);
  }

  /* ---------- CEILING LIGHT FIXTURES (hall) ---------- */
  const fixtures = [
    { x: 54.2, z: 0, m: MAT.tubeCool, l: worldRef.lights.hall1 }, { x: 58.8, z: 0, m: MAT.tubeLit, l: worldRef.lights.hall2 },
    { x: 63.4, z: 0, m: MAT.tubeCool, l: null }, { x: 67.8, z: 0, m: MAT.tubeLit, l: worldRef.lights.hall3 },
  ];
  for (const f of fixtures) addFluorFixture(bp, bn, f.x, yT - 0.12, f.z, 1.7, 0, f.m, true);
  // one dead fixture hanging by a wire near kiosk
  addFluorFixture(bp, bn, 61.4, yT - 0.36, -5.4, 1.6, 0.03, MAT.tubeDead, false);
  bp.cyl(MAT.rubber, 0.012, 0.012, 0.5, 6, 60.8, yT - 0.3, -5.4, { rz: 0.3 });
  bp.cyl(MAT.rubber, 0.012, 0.012, 0.3, 6, 62.0, yT - 0.26, -5.4, { rz: -0.25 });
  // extra dead fixtures
  addFluorFixture(bp, bn, 52.6, yT - 0.12, 4.6, 1.5, 0.01, MAT.tubeDead, true);
  addFluorFixture(bp, bn, 67.4, yT - 0.12, -4.6, 1.5, 0, MAT.tubeDead, true);

  /* ---------- signage : walls ---------- */
  // exit sign over portal
  signPlane(SIG.exitBroadway, 4.7, 0.69, 71.9, 4.14, 0, -Math.PI / 2);
  // station tablet on east wall north segment + poster
  signPlane(SIG._tileTabMain[0], 4.5, 1.15, 71.93, 2.95, -6.15, -Math.PI / 2);
  addAdFrameLightbox(71.9, 1.72, -6.15, -Math.PI / 2, 1.32, 1.92, 0, { castShadow: false });
  // east wall south segment: exit to 42 St & 7 Av, poster, roundel
  signPlane(SIG.exit42, 2.9, 0.58, 71.93, 3.55, 6.15, -Math.PI / 2);
  signPlane(SIG._tileTabMain[2], 2.6, 0.88, 71.93, 2.72, 6.15, -Math.PI / 2);
  addAdFrameLightbox(71.88, 1.68, 6.15, -Math.PI / 2, 1.3, 1.9, 4, { castShadow: false });

  // south wall z=8.93 : TVM header, tablet, poster west, mural east
  signPlane(SIG.metroHeader, 2.9, 0.63, 55.0, 2.72, 8.94, Math.PI);
  signPlane(SIG._tileTabMain[3], 3.9, 1.22, 55.0, 3.78, 8.94, Math.PI);
  signPlane(SIG._roundel[0], 1.22, 1.22, 52.15, 3.65, 8.94, Math.PI);
  addAdFrameLightbox(52.15, 1.7, 8.92, Math.PI, 1.34, 1.95, 2, { castShadow: false });
  // Cave mosaic
  addMural('cave', 5.9, 2.07, 66.85, 2.92, 8.9, Math.PI, '“Each One, Every One, Equal All” — after Nick Cave · glass mosaic, 2022');
  // poster frame between booth & mural
  addAdFrameLightbox(64.2, 2.2, 8.92, Math.PI, 1.05, 1.74, 3, { castShadow: false });
  signPlane(SIG._roundel[1], 1.0, 1.0, 64.2, 3.6, 8.92, Math.PI);

  // north wall z=-8.93
  signPlane(SIG.kioskSign, 6.35, 0.95, 58.25, 3.62, -8.94, 0);
  // price board (right of kiosk)
  signPlane(SIG._priceBoard, 1.52, 0.945, 62.78, 2.42, -8.94, 0);
  // clock right of price board
  addWallClock(62.78, 3.55, -8.92, 0.44);
  // Pop mural
  addMural('pop', 5.15, 1.8, 68.85, 2.95, -8.9, 0, '“Times Square Mural” — after Roy Lichtenstein · porcelain enamel, 2002');
  // tablet above kiosk? use tablet on left wall over shutter
  signPlane(SIG._tileTabMain[1], 3.5, 0.9, 52.2, 3.72, -8.94, 0);
  // employee door + sign
  buildEmployeeDoor(64.86, -8.86);
  signPlane(SIG.employees, 0.92, 0.28, 64.86, 2.46, -8.93, 0);

  // rolling shutter (x 50.5..54.0) with graffiti
  shutter(52.2, -8.88, 3.55, 2.86);
  addTag('LAST LOCAL', '#d9d4c2', 2.5, 1.2, 52.1, 1.42, -8.77, 0, 11);
  addTag('42', '#c24332', 1.0, 0.7, 53.4, 2.34, -8.76, 0, 12);

  /* ---------- KIOSK ---------- */
  buildKiosk();

  /* ---------- TVMs ---------- */
  buildTVM(54.42); buildTVM(55.68);
  // floor mat / tactile strip in front of machines
  bp.box(MAT.rubber, 1.5, 0.02, 0.85, 55.05, 0.011, 7.62);

  /* ---------- INFO BOOTH ---------- */
  buildInfoBooth(61.6, 7.82);

  /* ---------- BENCH + MEMENTO (south-east) ---------- */
  addBench(67.8, 8.42, 0, 2.5);
  addColBox(66.4, 69.2, 8.02, 9.0);
  // a left-behind coffee cup on bench
  addCoffeeCup(66.82, 0.47, 8.38, 0.3);
  addColBox(66.55, 67.1, 8.15, 8.6);

  /* ---------- hall trash cans & clutter ---------- */
  addTrashCan(53.0, 4.4, 0.8); addColCircle(53.0, 4.4, 0.36);
  addTrashCan(63.55, -8.25, 1.0); addColCircle(63.55, -8.25, 0.38);
  addTrashCan(70.6, -8.2, 0.5); addColCircle(70.6, -8.2, 0.36);
  // cardboard boxes by kiosk & near shutter
  addBoxes(53.7, 0.34, -8.2, 0);
  // newspaper bundle
  for (let i = 0; i < 5; i++) bp.box(MAT.paper, 0.46, 0.02, 0.32, 62.35, 0.04 + i * 0.022, -7.92, { ry: 0.08 * i - 0.1 });
  // dropped newspaper & cup near bench
  addNewsplane(66.2, 0.012, 6.9, 0.5, 1);
  addNewsplane(63.2, 0.013, 1.8, 2.2, 0);
  addCoffeeCup(64.0, 0.04, 2.4, 1.1, true);
  addSodaCan(60.6, 0.035, 4.3, 0.4);

  /* ---------- hall floor dressing ---------- */
  addFloorDecal(decalMat('wet', 0.85), 3.4, 3.4, 70.2, 0.008, 0.0, 0.5);
  addFloorDecal(decalMat('wet', 0.6), 3.0, 3.0, 68.4, 0.008, -0.5, 0.65);
  addFloorDecal(decalMat('gum', 0.8), 5.5, 5.5, 62.5, 0.007, 1.5, 0.2);
  addFloorDecal(decalMat('gum', 0.7), 5.0, 5.0, 56.5, 0.007, -2.4, 1.1);
  addFloorDecal(decalMat('grime', 0.8), 4.5, 4.0, 53.2, 0.006, -6.2, 0.3);
  addFloorDecal(decalMat('grime', 0.65), 4.0, 4.5, 66.0, 0.006, 6.0, 1.3);
  // floor mosaic medallion
  const medTex = canvasTex(makeFloorMedallion(), { srgb: true, aniso: 8 });
  const med = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), physMat({ map: medTex, transparent: true, roughness: 0.3, metalness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.15, envMapIntensity: 0.9, polygonOffset: true, polygonOffsetFactor: -1 }));
  med.rotation.x = -Math.PI / 2; med.position.set(60.9, 0.012, 0.2); scene.add(med);

  // PAID HALL extras
  buildPaidHall();
}

/* ---------- fluorescent fixture builder ---------- */
function addFluorFixture(batch, bn, x, y, z, len = 1.6, tiltZ = 0, tubeMat = MAT.tubeCool, withHousing = true) {
  const grp = new THREE.Group(); // geometry is merged in batches; tilt by manual coords for simplicity: tiny tilts handled by boxes rotated around Z at center
  if (withHousing) {
    batch.box(MAT.paintedCream, len + 0.08, 0.085, 0.34, x, y + 0.06, z, { rz: tiltZ });
    batch.box(MAT.paintedCream, len + 0.14, 0.03, 0.07, x, y + 0.12, z - 0.16, { rz: tiltZ });
    batch.box(MAT.paintedCream, len + 0.14, 0.03, 0.07, x, y + 0.12, z + 0.16, { rz: tiltZ });
  }
  bn.cyl(tubeMat, 0.028, 0.028, len, 8, x, y - 0.02, z - 0.08, { rz: Math.PI / 2 + tiltZ });
  bn.cyl(tubeMat, 0.028, 0.028, len, 8, x, y - 0.02, z + 0.08, { rz: Math.PI / 2 + tiltZ });
  // end caps
  batch.box(MAT.steelDark, 0.06, 0.36, 0.04, x - len / 2 - 0.04, y + 0.03, z, { rz: tiltZ });
  batch.box(MAT.steelDark, 0.06, 0.36, 0.04, x + len / 2 + 0.04, y + 0.03, z, { rz: tiltZ });
  // suspension rods
  if (withHousing) {
    batch.cyl(MAT.steelDark, 0.01, 0.01, 0.26, 5, x - len * 0.32, y + 0.22, z);
    batch.cyl(MAT.steelDark, 0.01, 0.01, 0.26, 5, x + len * 0.32, y + 0.22, z);
  }
}

/* ---------- wall clock ---------- */
function addWallClock(x, y, z, r) {
  bpSafe().cyl(MAT.paintedGreen, r * 1.16, r * 1.16, 0.09, 28, x, y, z + 0.02, { rx: Math.PI / 2 });
  bpSafe().cyl(MAT.whitePlastic, r, r, 0.03, 28, x, y, z + 0.075, { rx: Math.PI / 2 });
  // hands (23:47)
  bpSafe().box(MAT.blackPlastic, 0.035, r * 0.55, 0.015, x - r * 0.11, y + r * 0.16, z + 0.098, { rz: 0.55 });
  bpSafe().box(MAT.blackPlastic, 0.024, r * 0.8, 0.015, x - r * 0.36, y - r * 0.12, z + 0.1, { rz: 1.25 });
  bpSafe().cyl(MAT.brass, 0.035, 0.035, 0.03, 10, x, y, z + 0.11, { rx: Math.PI / 2 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; bpSafe().box(MAT.blackPlastic, i % 3 === 0 ? 0.035 : 0.02, 0.07, 0.012, x + Math.sin(a) * r * 0.82, y + Math.cos(a) * r * 0.82, z + 0.098, { rz: -a }); }
}
function bpSafe() { return B.props; }

/* ---------- employee door (ajar, warm light leak) ---------- */
function buildEmployeeDoor(cx, wallZ) {
  const bp = B.props, bn = B.noShadow;
  // frame
  bp.box(MAT.paintedGreen, 1.12, 2.32, 0.16, cx, 1.16, wallZ + 0.02);
  // dark recess behind
  bn.box(sm(0x060504, 1, 0, 0.1), 0.94, 2.14, 0.06, cx, 1.07, wallZ + 0.1);
  bn.box(emissiveMat(0xffa24a, 0.55), 0.5, 1.9, 0.02, cx + 0.12, 1.05, wallZ + 0.125);
  // door leaf ajar (rotated)
  const dg = new THREE.Group(); dg.position.set(cx - 0.46, 0, wallZ + 0.06); dg.rotation.y = -0.62;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.12, 0.06), MAT.paintedGreen.clone());
  leaf.material.map = TEX.paintedGreen; leaf.position.set(0.46, 1.08, 0); leaf.castShadow = true; dg.add(leaf);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.55), MAT.darkGlass); win.position.set(0.46, 1.55, 0.034); dg.add(win);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.02), MAT.brass); plate.position.set(0.84, 1.05, 0.04); dg.add(plate);
  const kick = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 0.068), MAT.steelDark); kick.position.set(0.46, 0.18, 0); dg.add(kick);
  scene.add(dg); SIGN_MESHES.push(dg);
  addColBox(cx - 0.6, cx + 0.6, wallZ - 0.2, wallZ + 0.25);
}

/* ---------- roll shutter ---------- */
function shutter(cx, z, w, h) {
  const bp = B.props;
  bp.plane(MAT.fluted, w, h, cx, h / 2 + 0.02, z, { uRep: 1.1, vRep: h / 1.3 });
  bp.box(MAT.paintedBlack, w + 0.14, 0.34, 0.32, cx, h + 0.16, z + 0.04);
  for (const sx of [-1, 1]) bp.box(MAT.paintedBlack, 0.12, h + 0.2, 0.14, cx + sx * (w / 2 + 0.06), (h + 0.2) / 2, z + 0.02);
  bp.box(MAT.rubber, w + 0.02, 0.05, 0.08, cx, 0.035, z + 0.03);
}

/* ---------- ad lightbox ---------- */
function addAdFrameLightbox(x, y, z, ry, w, h, adIndex = 0, o = {}) {
  const n = inward(ry);
  const bp = o.castShadow === false ? B.noShadow : B.props;
  // frame
  bp.box(o.frameMat || MAT.paintedBlack, Math.abs(n.x) > 0.5 ? 0.09 : w + 0.14, h + 0.14, Math.abs(n.x) > 0.5 ? w + 0.14 : 0.09, x - n.x * 0.045, y, z - n.z * 0.045);
  bp.box(MAT.brassDark, Math.abs(n.x) > 0.5 ? 0.02 : 0.035, h + 0.05, Math.abs(n.x) > 0.5 ? 0.035 : 0.035, x + n.x * 0.015, y + h / 2 + 0.05, z + n.z * 0.015);
  bp.box(MAT.brassDark, Math.abs(n.x) > 0.5 ? 0.02 : w + 0.05, 0.035, Math.abs(n.x) > 0.5 ? w + 0.05 : 0.035, x + n.x * 0.015, y - h / 2 - 0.05, z + n.z * 0.015);
  const mat = (o.dim ? SIG._adsDim : SIG._ads)[adIndex % 6];
  return signPlane(mat, w, h, x + n.x * 0.004, y, z + n.z * 0.004, ry);
}
function addMural(kind, w, h, x, y, z, ry, label) {
  const mat = kind === 'lawrence' ? SIG._muralLawrence : kind === 'cave' ? SIG._muralCave : SIG._muralPop;
  const n = inward(ry);
  // brass frame
  const alongX = Math.abs(n.z) > 0.5;
  const bp = B.props;
  bp.box(MAT.brassDark, alongX ? w + 0.18 : 0.08, 0.09, alongX ? 0.08 : w + 0.18, x - n.x * 0.03, y + h / 2 + 0.06, z - n.z * 0.03);
  bp.box(MAT.brassDark, alongX ? w + 0.18 : 0.08, 0.09, alongX ? 0.08 : w + 0.18, x - n.x * 0.03, y - h / 2 - 0.06, z - n.z * 0.03);
  bp.box(MAT.brassDark, alongX ? 0.09 : 0.08, h + 0.2, alongX ? 0.08 : 0.09, x - n.x * 0.03 + (alongX ? (w / 2 + 0.06) : 0), y, z - n.z * 0.03 + (alongX ? 0 : (w / 2 + 0.06)));
  bp.box(MAT.brassDark, alongX ? 0.09 : 0.08, h + 0.2, alongX ? 0.08 : 0.09, x - n.x * 0.03 - (alongX ? (w / 2 + 0.06) : 0), y, z - n.z * 0.03 - (alongX ? 0 : (w / 2 + 0.06)));
  // picture lights
  for (const t of [-0.3, 0.3]) {
    const lx = x + (alongX ? w * t : 0), lz = z + (alongX ? 0 : w * t);
    bp.box(MAT.brassDark, alongX ? 0.72 : 0.07, 0.06, alongX ? 0.07 : 0.72, lx + n.x * 0.06, y + h / 2 + 0.28, lz + n.z * 0.06);
    bp.box(emissiveMat(0xffdfae, 1.6), alongX ? 0.62 : 0.035, 0.025, alongX ? 0.035 : 0.62, lx + n.x * 0.09, y + h / 2 + 0.245, lz + n.z * 0.09);
  }
  const m = signPlane(mat, w, h, x, y, z + n.z * 0.008, ry);
  // label plaque
  const lc = mkCanvas(900, 130), lx = lc.getContext('2d'); lx.fillStyle = '#1b1a17'; lx.fillRect(0, 0, 900, 130); lx.strokeStyle = '#9a7d46'; lx.lineWidth = 6; lx.strokeRect(6, 6, 888, 118); lx.fillStyle = '#e4d6b4'; lx.font = `500 25px ${SERIF}`; lx.textAlign = 'center'; lx.textBaseline = 'middle'; lx.fillText(label, 450, 50); lx.font = `500 16px ${MONO}`; lx.fillStyle = '#a99b7e'; lx.fillText('MTA ARTS & DESIGN · PERMANENT INSTALLATION · ARTIST’S HOMAGE', 450, 92);
  signPlane(signTexFrom(lc, { emissive: 0.25 }), 1.5, 0.217, x + n.x * 0.012, y - h / 2 - 0.26, z + n.z * 0.012, ry);
  return m;
}

/* ---------- KIOSK ---------- */
function buildKiosk() {
  const bp = B.props, bn = B.noShadow, bs = B.struct;
  const x0 = 54.8, x1 = 61.8, xc = 58.3, zf = -7.66, zb = -8.94, topY = 1.08;
  // counter body
  bp.box(MAT.paintedGreen, x1 - x0, topY, 0.1, xc, topY / 2, zf);
  bp.box(MAT.wood, x1 - x0 + 0.22, 0.07, 1.44, xc, topY + 0.02, -8.26);
  bp.box(MAT.brassDark, x1 - x0 + 0.24, 0.035, 0.03, xc, topY - 0.02, zf + 0.07);
  for (let i = 0; i < 6; i++) bp.box(MAT.woodDark, 0.79, 0.62, 0.03, 55.2 + i * 1.02, 0.5, zf + 0.06);
  bp.box(MAT.paintedGreen, 0.14, 2.55, 1.46, x0 - 0.04, 1.275, -8.28);
  bp.box(MAT.paintedGreen, 0.14, 2.55, 1.46, x1 + 0.04, 1.275, -8.28);
  // glass sneeze guard
  bn.box(MAT.glass, x1 - x0 - 0.3, 0.52, 0.025, xc, 1.48, zf + 0.1, { rx: -0.25 });
  bp.box(MAT.brass, x1 - x0 - 0.3, 0.035, 0.04, xc, 1.76, zf + 0.02);
  bp.box(MAT.brass, x1 - x0 - 0.3, 0.03, 0.04, xc, 1.2, zf + 0.16);
  // interior back shelves
  const shelfZ = -8.72;
  for (const sy of [1.35, 1.86, 2.37]) bp.box(MAT.wood, x1 - x0 - 0.2, 0.045, 0.36, xc, sy, shelfZ);
  bp.plane(sm(0x1d2b24, 0.88, 0.03, 0.22), x1 - x0 - 0.1, 2.5, xc, 1.25, zb + 0.02, 0);
  // product boxes & bottles, merged by colour
  const cols = ['#b63b2e', '#d7a32b', '#2f6b98', '#3f8552', '#d9d2c0', '#7e4696', '#d66a2c', '#222a33', '#c44a6b', '#e6d8aa'];
  const mats = cols.map(c => sm(c, 0.58, 0.02, 0.35));
  const r = mulberry32(313);
  for (const sy of [1.35, 1.86, 2.37]) {
    let px = x0 + 0.22;
    while (px < x1 - 0.25) {
      const kind = r(); const col = mats[Math.floor(r() * mats.length)];
      if (kind < 0.42) { // cereal / snack box
        const w = 0.13 + r() * 0.12, h = 0.24 + r() * 0.12, d = 0.1 + r() * 0.08;
        bp.box(col, w, h, d, px + w / 2, sy + 0.025 + h / 2, shelfZ + 0.02, { ry: (r() - 0.5) * 0.15 });
        // label band
        bp.box(mats[Math.floor(r() * mats.length)], w * 0.8, h * 0.28, 0.012, px + w / 2, sy + 0.025 + h * 0.6, shelfZ + 0.02 + d / 2 + 0.005);
        px += w + 0.035 + r() * 0.06;
      } else if (kind < 0.78) { // bottles / cans
        const n = 2 + Math.floor(r() * 2);
        for (let k = 0; k < n; k++) {
          const rad = 0.038 + r() * 0.018, h = 0.2 + r() * 0.12;
          bp.cyl(col, rad, rad, h, 9, px + rad, sy + 0.025 + h / 2, shelfZ + 0.02 + (r() - 0.5) * 0.12);
          bp.cyl(mats[Math.floor(r() * mats.length)], rad * 0.55, rad * 0.8, 0.06, 9, px + rad, sy + 0.025 + h + 0.03, shelfZ + 0.02 + (r() - 0.5) * 0.1);
          px += rad * 2 + 0.035;
        }
        px += 0.03;
      } else { // stacked cups / boxes
        const w = 0.2 + r() * 0.12, h = 0.12 + r() * 0.1;
        bp.box(col, w, h, 0.2, px + w / 2, sy + 0.025 + h / 2, shelfZ + 0.02);
        px += w + 0.045;
      }
    }
  }
  // hanging price tags along shelf edge
  const tags = [['$2.25', 57.2, 1.99], ['$1.75', 59.0, 1.99], ['$1.50', 60.7, 1.99], ['$3.50', 58.4, 1.47], ['$2.00', 60.6, 1.47]];
  const tagMats = {};
  for (const [t, tx, ty] of tags) {
    if (!tagMats[t]) tagMats[t] = signTexFrom(makePriceTag(t), { emissive: 0.3, rough: 0.6 });
    signPlane(tagMats[t], 0.2, 0.1, tx, ty - 0.05, shelfZ + 0.2, 0);
  }
  // counter items: magazine rack (left)
  for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
    const m = signPlane(SIG._magazines[(row * 3 + col) % 6], 0.24, 0.325, 55.32 + col * 0.27, 1.34 + row * 0.16, zf + 0.17 - row * 0.05, 0, { rx: -0.32 });
  }
  bp.box(MAT.woodDark, 0.95, 0.05, 0.26, 55.7, 1.18, zf + 0.15);
  // stack of newspapers on counter
  for (let i = 0; i < 7; i++) bp.box(MAT.paper, 0.36, 0.022, 0.46, 56.35, 1.12 + i * 0.023, -7.86, { ry: 0.06 * (i % 3 - 1) });
  bp.box(sm(0x2d3a4a, 0.8, 0), 0.37, 0.03, 0.47, 56.36, 1.3, -7.86);
  // sneeze guard & display: pretzel tray + hot dog roller + coffee urn + register
  // pretzel tray
  bp.box(MAT.steel, 0.72, 0.035, 0.42, 58.05, 1.135, -8.04);
  for (let i = 0; i < 5; i++) {
    const px = 57.78 + (i % 3) * 0.25, pz = -8.13 + Math.floor(i / 3) * 0.2;
    bp.torus(sm(0x8a4d1f, 0.55, 0.05, 0.6), 0.062, 0.026, px, 1.19, pz, { rx: Math.PI / 2, ts: 14 });
    bp.box(sm(0xe9dfc8, 0.9, 0), 0.012, 0.012, 0.05, px - 0.02, 1.2, pz + 0.02, { ry: 0.4 });
    bp.box(sm(0xe9dfc8, 0.9, 0), 0.012, 0.012, 0.05, px + 0.02, 1.2, pz - 0.02, { ry: 0.4 });
  }
  // hot dog roller
  bp.box(MAT.steel, 0.62, 0.1, 0.36, 59.02, 1.16, -8.02);
  for (let k = 0; k < 5; k++) {
    bp.cyl(MAT.steel, 0.022, 0.022, 0.46, 10, 59.02, 1.24 + k * 0.036, -8.17, { rz: Math.PI / 2 });
    bp.cyl(sm(0x9b4a22, 0.45, 0.05, 0.6), 0.024, 0.024, 0.3, 8, 59.02, 1.262 + k * 0.036, -8.055, { rz: Math.PI / 2 });
  }
  bn.box(MAT.glass, 0.64, 0.34, 0.36, 59.02, 1.36, -8.02);
  // coffee urn
  bp.cyl(MAT.steel, 0.19, 0.19, 0.46, 20, 60.32, 1.36, -8.18);
  bp.cyl(MAT.steelDark, 0.21, 0.21, 0.06, 20, 60.32, 1.6, -8.18);
  bp.cyl(MAT.blackPlastic, 0.055, 0.055, 0.05, 12, 60.32, 1.64, -8.18);
  bp.box(MAT.chrome, 0.06, 0.08, 0.12, 60.1, 1.22, -8.12);
  bp.cyl(MAT.blackPlastic, 0.02, 0.02, 0.08, 8, 60.14, 1.14, -8.12, { rz: 0.8 });
  for (let i = 0; i < 6; i++) bp.cyl(MAT.paper, 0.038, 0.03, 0.11, 10, 60.68, 1.2 + 0.055, -8.2 + (i % 2) * 0.02, {}), bp.cyl(MAT.steelDark, 0.028, 0.028, 0.112 + i * 0.0, 10, 60.68, 1.2 + 0.055 + i * 0.035, -8.2 + (i % 2) * 0.02);
  // register
  bp.box(MAT.paintedBlack, 0.36, 0.22, 0.34, 61.25, 1.21, -8.04);
  bp.box(MAT.paintedBlack, 0.34, 0.22, 0.06, 61.25, 1.4, -8.14, { rx: -0.3 });
  signPlane(emissiveMat(0x5fc0ff, 1.8, 0x0a1a2c), 0.27, 0.14, 61.25, 1.43, -8.095, 0, { rx: -0.3 });
  // extras: gum rack & candy strip on counter front
  for (let i = 0; i < 10; i++) bp.box(mats[(i * 3) % mats.length], 0.11, 0.16, 0.035, 56.4 + (i % 5) * 0.125, 0.86 + Math.floor(i / 5) * 0.2, zf + 0.075);
  // pendant lamps (lower emissive so the counter does not blow out)
  const kB = MAT.bulbWarm.clone(); kB.emissiveIntensity = 2.1; const kS = MAT.tubeWarm.clone(); kS.emissiveIntensity = 1.5;
  for (const lx of [57.1, 59.8]) {
    bp.cyl(MAT.brassDark, 0.01, 0.01, 1.3, 5, lx, 3.25, -8.06);
    bp.cyl(MAT.paintedGreen, 0.06, 0.23, 0.2, 16, lx, 2.56, -8.06, { open: true });
    bn.cyl(kB, 0.048, 0.048, 0.1, 10, lx, 2.5, -8.06);
  }
  // steam from urn & tray (visual particles handled in atmosphere)
  // sign lighting strip under header
  bn.box(kS, 5.6, 0.035, 0.06, xc, 2.84, -8.42);
  addColBox(x0 - 0.25, x1 + 0.25, -9.0, zf + 0.12);
}

/* ---------- TVM ---------- */
function buildTVM(cx) {
  const bp = B.props, bn = B.noShadow;
  const z = 8.42, front = 8.02;
  bp.box(MAT.paintedBlue, 1.06, 1.94, 0.78, cx, 0.97, z);
  bp.box(MAT.paintedBlack, 1.14, 0.1, 0.86, cx, 1.99, z - 0.02);
  bp.box(MAT.steelDark, 0.12, 0.16, 0.82, cx - 0.5, 0.08, z);
  bp.box(MAT.steelDark, 0.12, 0.16, 0.82, cx + 0.5, 0.08, z);
  signPlane(SIG._tvmFace, 0.94, 1.78, cx, 1.03, front - 0.012, Math.PI);
  signPlane(SIG._tvmScreen, 0.46, 0.35, cx, 1.43, front - 0.022, Math.PI, { order: -1 });
  // side trim & grab rail
  bp.box(MAT.steel, 0.035, 1.95, 0.06, cx - 0.5, 0.98, front + 0.02);
  bp.box(MAT.steel, 0.035, 1.95, 0.06, cx + 0.5, 0.98, front + 0.02);
  addColBox(cx - 0.6, cx + 0.6, front - 0.05, 9.0);
}

/* ---------- INFO BOOTH ---------- */
function buildInfoBooth(cx, cz) {
  const bp = B.props, bn = B.noShadow;
  const w = 2.8, d = 2.1, x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const base = 1.02, top = 3.05, roof = 3.78;
  // base
  bp.box(MAT.paintedGreen, w, base, d, cx, base / 2, cz);
  for (const sx of [-1, 1]) {
    bp.box(MAT.paintedGreen, 0.12, top - base, 0.12, cx + sx * (w / 2 - 0.06), base + (top - base) / 2, z0 + 0.06);
    bp.box(MAT.paintedGreen, 0.12, top - base, 0.12, cx + sx * (w / 2 - 0.06), base + (top - base) / 2, z1 - 0.06);
  }
  // glass front & sides (lower counter glass + upper)
  bn.box(MAT.glassBlue, w - 0.28, top - base - 0.1, 0.03, cx, base + (top - base) / 2, z0 + 0.05);
  bn.box(MAT.glassBlue, 0.03, top - base - 0.1, d - 0.28, x0 + 0.05, base + (top - base) / 2, cz);
  bn.box(MAT.glassBlue, 0.03, top - base - 0.1, d - 0.28, x1 - 0.05, base + (top - base) / 2, cz);
  // brass mullions on front
  for (const mz of [-0.92, 0, 0.92]) bp.box(MAT.brass, 0.045, top - base, 0.05, cx + mz, base + (top - base) / 2, z0 + 0.055);
  bp.box(MAT.brass, w + 0.02, 0.07, 0.08, cx, base + 0.02, z0 + 0.06);
  // counter ledge & speaking hole
  bp.box(MAT.wood, w - 0.3, 0.055, 0.34, cx, base + 0.03, z0 + 0.15);
  bp.box(MAT.brass, 0.6, 0.04, 0.035, cx, base + 0.22, z0 + 0.05);
  for (let i = 0; i < 9; i++) bp.torus(MAT.brass, 0.022, 0.008, cx - 0.28 + i * 0.07, base + 0.14, z0 + 0.045, { rx: 0, ts: 8, rs: 4 }).rotateZ ? 0 : 0;
  // header / roof
  bp.box(MAT.paintedGreen, w + 0.14, roof - top, d + 0.16, cx, (top + roof) / 2, cz);
  bp.box(MAT.paintedGreen, w + 0.3, 0.14, d + 0.34, cx, roof + 0.05, cz);
  bp.box(MAT.paintedGreen, w + 0.1, 0.1, d + 0.12, cx, top, cz);
  bp.box(MAT.brass, w + 0.32, 0.045, d + 0.36, cx, roof - 0.02, cz);
  // interior: desk, lamp, radio, fan, clipboard, timetables, token tray
  bp.box(MAT.wood, w - 0.3, 0.05, d - 0.3, cx, base + 0.02, cz + 0.04);
  // back wall panel inside
  bp.box(sm(0x27362d, 0.8, 0.05, 0.3), w - 0.3, top - base - 0.1, 0.05, cx, base + (top - base) / 2, z1 - 0.1);
  // desk lamp
  bp.cyl(MAT.brassDark, 0.08, 0.11, 0.03, 14, cx - 0.62, base + 0.07, cz + 0.3);
  bp.cyl(MAT.brassDark, 0.012, 0.012, 0.34, 6, cx - 0.62, base + 0.24, cz + 0.3, { rz: 0.25 });
  bp.cyl(MAT.paintedGreen, 0.04, 0.12, 0.13, 14, cx - 0.55, base + 0.41, cz + 0.22, { open: true, rx: 0.5 });
  bn.cyl(MAT.bulbWarm, 0.045, 0.045, 0.05, 8, cx - 0.55, base + 0.365, cz + 0.18);
  // radio & clipboard
  bp.box(MAT.blackPlastic, 0.28, 0.15, 0.14, cx + 0.5, base + 0.125, cz + 0.34);
  bp.cyl(MAT.steelDark, 0.045, 0.045, 0.02, 10, cx + 0.42, base + 0.13, cz + 0.265, { rx: Math.PI / 2 });
  bp.box(MAT.paper, 0.22, 0.012, 0.3, cx - 0.05, base + 0.065, cz + 0.22, { ry: 0.25 });
  bp.box(MAT.brassDark, 0.24, 0.02, 0.07, cx - 0.05, base + 0.076, cz + 0.07, { ry: 0.25 });
  // stacks of timetables
  for (let i = 0; i < 4; i++) bp.box(sm(i % 2 ? 0xc8b88e : 0xd8cfb8, 0.9, 0, 0.3), 0.28, 0.02, 0.22, cx + 0.28 + (i % 2) * 0.03, base + 0.06 + i * 0.022, cz - 0.05, { ry: -0.1 + i * 0.04 });
  // small desk fan (static blades) inside
  bp.cyl(MAT.steelDark, 0.1, 0.12, 0.03, 14, cx + 0.72, base + 0.06, cz + 0.42);
  bp.cyl(MAT.steelDark, 0.018, 0.018, 0.34, 6, cx + 0.72, base + 0.23, cz + 0.42);
  bp.torus(MAT.steel, 0.19, 0.014, cx + 0.72, base + 0.5, cz + 0.35, { ts: 22, rs: 6 });
  for (let k = 0; k < 3; k++) bp.box(MAT.steelDark, 0.34, 0.05, 0.008, cx + 0.72, base + 0.5, cz + 0.35, { rz: k * 2.094 + 0.4 });
  bp.cyl(MAT.steel, 0.04, 0.04, 0.03, 10, cx + 0.72, base + 0.5, cz + 0.35, { rx: Math.PI / 2 });
  // sign panels on header (front and sides)
  const sY = (top + roof) / 2 + 0.05;
  signPlane(SIG.infoSign, w - 0.08, 0.62, cx, sY, z0 - 0.018, Math.PI);
  signPlane(SIG.infoSign, d - 0.06, 0.62, x0 - 0.01, sY, cz, -Math.PI / 2);
  // marquee of warm glass bulbs framing the INFORMATION sign
  const marq = MAT.bulbWarm.clone(); marq.emissiveIntensity = 3.4;
  for (let i = 0; i < 10; i++) {
    const bx = cx - (w - 0.3) / 2 + i * (w - 0.3) / 9;
    for (const by of [sY - 0.365, sY + 0.365]) bn.sphere(marq, 0.03, bx, by, z0 - 0.04, { ws: 8, hs: 6 });
  }
  for (let i = 0; i < 5; i++) {
    const bz = cz - 0.55 + i * 0.275;
    for (const bx of [x0 - 0.045, x1 + 0.0]) bn.sphere(marq, 0.028, bx, sY + 0.365, bz, { ws: 8, hs: 6 });
  }
  // little service light strip under roof
  bn.box(MAT.tubeWarm, w - 0.5, 0.03, 0.05, cx, top - 0.02, z0 + 0.28);
  addColBox(x0 - 0.1, x1 + 0.1, z0 - 0.18, 9.0);
}

/* ---------- FARE GATES ---------- */
function buildFareGates() {
  const bp = B.props, bn = B.noShadow;
  const laneZ = [-4.2, -2.1, 0, 2.1, 4.2];
  const cabZ = [-5.25, -3.15, -1.05, 1.05, 3.15, 5.25];
  const gx = 50;
  for (const cz of cabZ) {
    // cabinet
    bp.box(MAT.steel, 0.9, 0.92, 0.36, gx, 0.5, cz);
    bp.box(MAT.steelDark, 0.94, 0.1, 0.4, gx, 0.05, cz);
    bp.box(MAT.steelDark, 0.96, 0.06, 0.4, gx, 1.0, cz);
    bp.box(MAT.blackPlastic, 0.7, 0.035, 0.3, gx - 0.02, 1.035, cz);
    // vertical brushed highlight strip
    bp.box(MAT.chrome, 0.03, 0.8, 0.03, gx + 0.455, 0.5, cz - 0.13);
    // emergency arrow / instructions decal
    bp.box(MAT.yellowPaint, 0.22, 0.022, 0.045, gx + 0.458, 0.74, cz + 0.06);
    // OMNY panel
    bp.box(MAT.blackPlastic, 0.18, 0.035, 0.24, gx + 0.28, 1.065, cz);
    bp.torus(MAT.neonGreen, 0.055, 0.012, gx + 0.28, 1.088, cz, { rx: Math.PI / 2, ts: 16, rs: 5 });
    addColBox(gx - 0.5, gx + 0.5, cz - 0.22, cz + 0.22);
  }
  // static tripod arms in other lanes
  const armGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8); armGeo.rotateX(Math.PI / 2); // along Z
  for (let li = 0; li < laneZ.length; li++) {
    if (laneZ[li] === 0) continue;
    const z = laneZ[li];
    for (const sgn of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const g = armGeo.clone(), ang = k * 2.094 + (li % 2 ? 0.5 : 0.0) + 0.2;
        g.rotateX(ang); g.translate(gx, 0.96, z + sgn * 0.4);
        const mesh = new THREE.Mesh(g, MAT.steel); mesh.castShadow = true; scene.add(mesh); SIGN_MESHES.push(mesh);
      }
    }
    // closed glass barrier panel along x=50
    bn.box(MAT.glassBlue, 0.025, 0.72, 1.25, gx, 1.42, z);
    bp.box(MAT.steelDark, 0.055, 0.06, 1.34, gx, 1.8, z);
    bp.box(MAT.steelDark, 0.055, 0.05, 1.34, gx, 1.06, z);
    // lane indicator (red X)
    signPlane(SIG.laneX, 0.46, 0.29, gx - 0.06, 2.5, z, Math.PI / 2);
    // sign "use next lane"
    bp.box(MAT.blackPlastic, 0.03, 0.1, 0.8, gx - 0.07, 2.26, z);
  }
  // player lane: two facing tripod hubs that swing open together
  const gateGroups = [];
  for (const sgn of [-1, 1]) {
    const grp = new THREE.Group(); grp.position.set(gx, 0.96, sgn * 0.87);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 14).rotateZ(Math.PI / 2), MAT.chrome);
    hub.castShadow = true; grp.add(hub);
    const armGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.8, 8).rotateX(Math.PI / 2);
    const capGeo = new THREE.CylinderGeometry(0.027, 0.027, 0.1, 8).rotateX(Math.PI / 2);
    for (let k = 0; k < 3; k++) {
      const root = new THREE.Group();
      root.rotation.x = k * 2.094 + (sgn > 0 ? Math.PI / 3 : 0);
      const arm = new THREE.Mesh(armGeo, MAT.chrome); arm.position.set(0, 0, sgn * 0.43); arm.castShadow = true; root.add(arm);
      const cap = new THREE.Mesh(capGeo, sm(0xb83a2a, 0.5, 0.2)); cap.position.set(0, 0, sgn * 0.74); root.add(cap);
      grp.add(root);
    }
    scene.add(grp); gateGroups.push(grp); SIGN_MESHES.push(grp);
  }
  worldRef.gateArmGroups = gateGroups;
  // gate line collision is handled in walkable logic via state.gateOpen
}

/* ---------- PAID HALL x 42..50 z -7..7 ---------- */
function buildPaidHall() {
  const bs = B.struct, bp = B.props;
  const yT = DIM.paid.h;
  // ceiling
  bs.plane(MAT.plaster, 8.05, 14, 46, yT, 0, { rx: Math.PI / 2, uRep: 8.05 / 2.4, vRep: 14 / 2.4 });
  for (const bx of [44.4, 47.6]) bp.box(MAT.ceilingSteel, 0.3, 0.32, 14, bx, yT - 0.16, 0);
  bp.box(MAT.ceilingSteel, 8, 0.24, 0.26, 46, yT - 0.13, 0);
  // side walls
  tileWall(bs, MAT.wallCream, 46, -7, 0, yT, 8, 0);
  tileWall(bs, MAT.wallCream, 46, 7, 0, yT, 8, Math.PI);
  // west wall x=42 faces +X, opening z -2.6..2.6 y 0..3.22
  tileWall(bs, MAT.wallCream, 42, 4.8, 0, yT, 4.4, Math.PI / 2);
  tileWall(bs, MAT.wallCream, 42, -4.8, 0, yT, 4.4, Math.PI / 2);
  bs.plane(MAT.wallCream, 5.2, yT - 3.22, 42, (3.22 + yT) / 2, 0, { ry: Math.PI / 2, uRep: 5.2 / 1.2, vRep: (yT - 3.22) / 1.2 });
  bp.box(MAT.paintedGreen, 0.24, 0.28, 5.5, 42.0, 3.24, 0);
  bp.box(MAT.paintedGreen, 0.3, 3.4, 0.28, 42.05, 1.7, -2.72);
  bp.box(MAT.paintedGreen, 0.3, 3.4, 0.28, 42.05, 1.7, 2.72);
  bp.box(MAT.brass, 0.04, 3.1, 0.06, 41.88, 1.58, -2.5);
  bp.box(MAT.brass, 0.04, 3.1, 0.06, 41.88, 1.58, 2.5);
  // east wall segments x=50 z 5.3..7 & -7..-5.3 face -X
  tileWall(bs, MAT.wallCream, 50, 6.15, 0, yT, 1.7, -Math.PI / 2);
  tileWall(bs, MAT.wallCream, 50, -6.15, 0, yT, 1.7, -Math.PI / 2);
  // cornice
  bp.box(MAT.paintedGreen, 8, 0.2, 0.13, 46, yT - 0.24, -6.93);
  bp.box(MAT.paintedGreen, 8, 0.2, 0.13, 46, yT - 0.24, 6.93);

  // ceilings lights
  addFluorFixture(B.props, B.noShadow, 44.8, yT - 0.1, 0, 1.5, 0, MAT.tubeWarm, true);
  addFluorFixture(B.props, B.noShadow, 48.2, yT - 0.1, 0, 1.2, 0.01, MAT.tubeDead, true);
  addFluorFixture(B.props, B.noShadow, 46.0, yT - 0.1, -4.4, 1.2, 0, MAT.tubeLit, true);
  addFluorFixture(B.props, B.noShadow, 46.0, yT - 0.1, 4.4, 1.2, 0, MAT.tubeCool, true);

  // signs & art
  addMural('lawrence', 6.0, 2.1, 46.2, 2.82, 6.9, Math.PI, '“New York in Transit” — after Jacob Lawrence · glass mosaic, 2001');
  signPlane(SIG._routeMap, 4.1, 2.62, 45.15, 2.68, -6.9, 0);
  bp.box(MAT.paintedBlack, 4.26, 2.78, 0.08, 45.15, 2.68, -6.94);
  signPlane(SIG._roundel[1], 1.2, 1.2, 43.0, 2.85, -6.9, 0);
  signPlane(SIG._tileTabMain[1], 3.0, 0.77, 48.25, 3.62, -6.9, 0);
  signPlane(SIG.dirTransfers, 2.75, 0.40, 42.06, 2.72, -4.72, Math.PI / 2);
  // in-system transfer to 42 St–Port Authority (A · C · E) on the gate wall, paid side
  for (const zz of [-6.15, 6.15]) {
    bp.box(MAT.blackPlastic, 0.035, 0.31, 1.74, 49.952, 2.72, zz);
    signPlane(SIG.dirAce, 1.66, 0.228, 49.932, 2.72, zz, -Math.PI / 2);
  }
  signPlane(SIG.watchStair, 1.25, 0.39, 42.06, 2.13, -4.72, Math.PI / 2);
  signPlane(SIG.exit42, 2.55, 0.51, 42.06, 2.6, 4.72, Math.PI / 2);
  signPlane(SIG._roundel[0], 1.1, 1.1, 42.06, 1.65, 4.72, Math.PI / 2);
  signPlane(SIG.dirTrainsDown, 2.7, 0.67, 42.08, 3.82, 0, Math.PI / 2);
  // hanging sign near entrance to stairs
  const hang = new THREE.Group(); hang.position.set(44.3, 3.55, 0.0); scene.add(hang); SIGN_MESHES.push(hang);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 2.3), MAT.paintedBlack); hang.add(hb);
  for (const ry of [Math.PI / 2, -Math.PI / 2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.31), SIG.dirUptown); m.rotation.y = ry; m.position.x = ry > 0 ? 0.045 : -0.045; hang.add(m); }
  for (const s of [-0.85, 0.85]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5), MAT.steelDark); rod.position.set(0, 0.43, s); hang.add(rod); }

  // bench along north wall with memento book
  addBench(48.55, -6.42, Math.PI, 1.9);
  addColBox(47.55, 49.55, -6.85, -6.05);
  // mop bucket & wet floor sign
  addMopBucket(42.72, 5.15, 0.7);
  addColCircle(42.72, 5.15, 0.34);
  addWetFloorSign(43.42, 3.38, 0.7);
  addColCircle(43.42, 3.38, 0.26);
  // trash can & floor clutter
  addTrashCan(49.2, -6.15, 0.45); addColCircle(49.2, -6.15, 0.34);
  addNewsplane(47.2, 0.012, 2.4, 1.1, 1);
  addFloorDecal(decalMat('grime', 0.7), 3.2, 3.0, 47.6, 0.006, 3.4, 0.8);
  addFloorDecal(decalMat('gum', 0.75), 4.2, 4.2, 46.2, 0.007, -1.6, 0.3);
  addFloorDecal(decalMat('wet', 0.8), 2.8, 2.8, 43.6, 0.008, 4.9, 0.3);
}

/* ---------------------------------------------------------------------------
   STAIRWELL  x 30..42, z -2.6..2.6  (platform -5.6 → paid hall 0)
   --------------------------------------------------------------------------- */
function buildStairwell() {
  const bs = B.struct, bp = B.props, bn = B.noShadow;
  const drop = 5.6;
  // steps: two flights of 14 steps each
  const flight = (xTop, xBot, yTop, yBot, side) => {
    const n = 14, dx = (xTop - xBot) / n, dy = (yTop - yBot) / n;
    for (let i = 0; i < n; i++) {
      const top = yTop - (i + 1) * dy, cx = xTop - (i + 0.5) * dx;
      bp.box(MAT.concrete, dx + 0.035, 0.26, 5.12, cx, top - 0.13, 0);
      // dark nosing bar
      bp.box(MAT.steelDark, 0.045, 0.022, 5.0, xTop - (i + 1) * dx + 0.022, top + 0.002, 0);
      // yellow anti-slip strip near both outer edges
      bp.box(MAT.yellowPaint, 0.055, 0.012, 0.5, xTop - (i + 0.76) * dx, top + 0.007, -2.18);
      bp.box(MAT.yellowPaint, 0.055, 0.012, 0.5, xTop - (i + 0.76) * dx, top + 0.007, 2.18);
    }
  };
  flight(42.0, 36.8, 0, -2.8, 1);
  flight(35.2, 30.0, -2.8, -5.6, 2);
  // landing
  bp.box(MAT.concrete, 1.6, 0.3, 5.12, 36.0, -2.95, 0);
  bp.box(MAT.steelDark, 0.04, 0.02, 5.0, 35.26, -2.79, 0);
  // tactile warning strips at top & bottom
  bs.plane(MAT.tactile, 0.6, 4.9, 41.62, 0.009, 0, { rx: -Math.PI / 2, uRep: 0.6 / 0.5, vRep: 4.9 / 0.5 });
  bs.plane(MAT.tactile, 0.6, 4.9, 30.38, -5.592, 0, { rx: -Math.PI / 2, uRep: 0.6 / 0.5, vRep: 4.9 / 0.5 });
  // side walls (over-sized rectangles; steps & ceiling hide excess)
  tileWall(bs, MAT.wallCream, 36, -2.6, -5.9, 3.55, 12, 0, { green: false, repU: 1.2, repV: 1.2 });
  tileWall(bs, MAT.wallCream, 36, 2.6, -5.9, 3.55, 12, Math.PI, { green: false, repU: 1.2, repV: 1.2 });
  // green tile wainscot following the slope (three tilted strips)
  const slope = Math.atan2(2.8, 5.2);
  for (const zz of [-2.555, 2.555]) {
    const ry = zz < 0 ? 0 : Math.PI;
    // flight 1 strip
    let g = new THREE.PlaneGeometry(Math.hypot(5.2, 2.8), 1.15);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5.95, uv.getY(i) * 1.15);
    g.rotateZ(slope); g.rotateY(ry); g.translate(39.4, -1.4 + 0.62, zz + (zz < 0 ? 0.008 : -0.008)); bs.add(MAT.wallGreen, g);
    g = new THREE.PlaneGeometry(1.6, 1.15); { const u2 = g.attributes.uv; for (let i = 0; i < u2.count; i++) u2.setXY(i, u2.getX(i) * 1.6, u2.getY(i) * 1.15); }
    g.rotateY(ry); g.translate(36.0, -2.8 + 0.62, zz + (zz < 0 ? 0.008 : -0.008)); bs.add(MAT.wallGreen, g);
    g = new THREE.PlaneGeometry(Math.hypot(5.2, 2.8), 1.15); { const u3 = g.attributes.uv; for (let i = 0; i < u3.count; i++) u3.setXY(i, u3.getX(i) * 5.95, u3.getY(i) * 1.15); }
    g.rotateZ(slope); g.rotateY(ry); g.translate(32.6, -4.2 + 0.62, zz + (zz < 0 ? 0.008 : -0.008)); bs.add(MAT.wallGreen, g);
  }
  // sloped ceiling
  const cl = Math.hypot(12, 5.45), a = Math.atan2(5.45, 12);
  bs.plane(MAT.ceilPlat, cl, 5.2, 36, (3.5 - 1.95) / 2, 0, { rx: Math.PI / 2, rz: a, uRep: cl / 2.4, vRep: 5.2 / 2.4 });
  // ceiling light strips + bulkheads
  const stairTube = MAT.tubeWarm.clone(); stairTube.emissiveIntensity = 2.2;
  for (const lx of [39.3, 32.8]) {
    const cy = stairCeilY(lx);
    addFluorFixture(bp, bn, lx, cy - 0.11, 0, 1.15, 0, stairTube, true);
  }
  // handrails both sides
  const railLen = Math.hypot(5.2, 2.8);
  for (const zz of [-2.34, 2.34]) {
    bp.cyl(MAT.paintedGreen, 0.036, 0.036, railLen, 10, 39.4, -0.45, zz, { rz: slope - Math.PI / 2 });
    bp.cyl(MAT.paintedGreen, 0.036, 0.036, 1.6, 10, 36.0, -1.85, zz, { rz: Math.PI / 2 });
    bp.cyl(MAT.paintedGreen, 0.036, 0.036, railLen, 10, 32.6, -3.25, zz, { rz: slope - Math.PI / 2 });
    for (const px of [41.85, 39.4, 37.05, 35.05, 32.6, 30.15]) {
      const fy = stairY(px) + 0.95, ceil = stairCeilY(px);
      bp.cyl(MAT.paintedGreen, 0.022, 0.022, 0.72, 6, px, fy - 0.36, zz + (zz > 0 ? 0.12 : -0.12), { rx: (zz > 0 ? -1 : 1) * 0.45 });
    }
  }
  // wall art & signs
  signPlane(SIG._roundel[0], 1.25, 1.25, 39.5, 0.95, -2.52, 0);
  signPlane(SIG._roundel[1], 1.1, 1.1, 33.6, -3.1, 2.52, Math.PI);
  signPlane(SIG.watchStair, 1.45, 0.45, 40.35, 1.55, 2.51, Math.PI);
  signPlane(SIG.exitOnly, 1.9, 0.46, 33.2, -2.3, -2.52, 0);
  addAdFrameLightbox(39.2, 0.7, 2.5, Math.PI, 1.15, 1.7, 1, { castShadow: false });
  addAdFrameLightbox(34.0, -3.9, -2.5, 0, 1.15, 1.7, 3, { castShadow: false });
}

/* ---------------------------------------------------------------------------
   STREET ENTRANCE  x 72..106 — the rainy night above
   --------------------------------------------------------------------------- */
const STREET = { drops: null, dropData: null };
function buildStreet() {
  const bs = B.struct, bp = B.props, bn = B.noShadow;
  const zW = 3.6;
  // street stairs from x=72 (y0) to 82 (y=4.4): 22 steps rise 0.2
  const steps = 22, dx = 10 / steps;
  for (let i = 0; i < steps; i++) {
    const top = (i + 1) * 0.2, cx = 72 + (i + 0.5) * dx;
    bp.box(MAT.concrete, dx + 0.03, 0.27, 2 * zW - 0.2, cx, top - 0.135, 0);
    bp.box(MAT.steelDark, 0.04, 0.022, 2 * zW - 0.4, 72 + (i + 1) * dx - 0.02, top + 0.002, 0);
    // wet sheen strips
    bn.box(MAT.puddle, 0.3, 0.004, (1.2 + (i % 3) * 0.4), cx + 0.05, top + 0.004, ((i % 2) ? -1 : 1) * (0.7 + (i % 4) * 0.3));
  }
  bs.plane(MAT.tactile, 0.55, 5.6, 81.55, 4.406, 0, { rx: -Math.PI / 2, uRep: 0.55 / 0.5, vRep: 5.6 / 0.5 });
  // stairwell walls z=±3.6 (inside faces)
  tileWall(bs, MAT.wallCream, 76.45, -zW, 0, 5.22, 8.9, 0, { green: false, repU: 1.2, repV: 1.2 });
  tileWall(bs, MAT.wallCream, 76.45, zW, 0, 5.22, 8.9, Math.PI, { green: false, repU: 1.2, repV: 1.2 });
  // short concrete end piers where the stairwell opens to the sidewalk
  bp.box(MAT.concreteDark, 0.34, 1.0, 0.62, 80.92, 4.75, -zW);
  bp.box(MAT.concreteDark, 0.34, 1.0, 0.62, 80.92, 4.75, zW);
  // wall caps
  bp.box(MAT.concreteDark, 9.2, 0.2, 0.46, 76.5, 5.3, -zW);
  bp.box(MAT.concreteDark, 9.2, 0.2, 0.46, 76.5, 5.3, zW);
  // wall handrails
  const slope = Math.atan2(3.916, 8.9), rl = Math.hypot(8.9, 3.916);
  for (const zz of [-3.22, 3.22]) {
    bp.cyl(MAT.paintedGreen, 0.04, 0.04, rl, 10, 76.45, 2.908, zz, { rz: slope - Math.PI / 2 });
    for (const rx of [74.2, 76.45, 78.7]) bp.cyl(MAT.paintedGreen, 0.02, 0.02, 0.3, 6, rx, streetY(rx) + 0.83, zz, { rx: (zz > 0 ? -1 : 1) * 0.4 });
  }
  // a strip light on wall
  addFluorFixture(bp, bn, 74.9, 3.95, 3.25, 1.1, 0, MAT.tubeWarm, false);
  // top cap wall across at x=82? (open to sidewalk) small side piers at street level
  bp.box(MAT.concreteDark, 0.5, 0.84, 0.6, 81.9, 4.82, -3.55);
  bp.box(MAT.concreteDark, 0.5, 0.84, 0.6, 81.9, 4.82, 3.55);

  // sidewalk & road
  bs.plane(MAT.concrete, 3.1, 7.6, 82.2, 4.405, 0, { rx: -Math.PI / 2, uRep: 3.1 / 2.2, vRep: 7.6 / 2.2 });
  bs.plane(MAT.street, 21.4, 24, 93.2, 4.4, 0, { rx: -Math.PI / 2, uRep: 21.4 / 4, vRep: 24 / 4 });
  // expansion joints & damp patches on the upper landing
  for (const jx of [81.9, 82.9, 83.6]) { bp.box(MAT.paintedBlack, 0.035, 0.03, 7.2, jx, 4.404, 0); bp.box(MAT.steelDark, 0.07, 0.012, 7.25, jx, 4.418, 0); }
  addFloorDecal(decalMat('puddle', 0.45), 2.6, 2.0, 82.6, 4.414, 1.2, 0.4);
  addFloorDecal(decalMat('grime', 0.6), 2.4, 3.2, 81.4, 4.413, -1.4, 0.2);
  // road strip slightly lower
  bs.plane(MAT.streetDark || (MAT.streetDark = physMat({ map: TEX.street, roughness: 0.34, metalness: 0.12, clearcoat: 0.55, clearcoatRoughness: 0.2, envMapIntensity: 0.5, color: 0x56616d })), 12, 24, 91.5, 4.375, 0, { rx: -Math.PI / 2, uRep: 12 / 4, vRep: 24 / 4 });
  // curb
  bp.box(MAT.concrete, 0.28, 0.14, 24, 85.4, 4.36, 0);
  bp.box(MAT.concrete, 0.28, 0.14, 24, 97.6, 4.36, 0);
  // crosswalk stripes on road (worn white paint)
  for (let i = 0; i < 11; i++) bp.box(sm(0xcfd3d4, 0.55, 0.05, 0.5), 0.55, 0.008, 2.6, 86.2 + i * 1.05, 4.386, (i % 2 ? 0.15 : -0.1));

  // facade materials
  const facadeTex = canvasTex(makeFacadeTexture(1304, 0x12161d, 0.2), { srgb: true, repeat: true });
  const facadeMat = stdMat({ map: facadeTex, emissive: 0xffffff, emissiveMap: facadeTex, emissiveIntensity: 0.5, roughness: 0.72, metalness: 0.1, envMapIntensity: 0.35 });
  bs.plane(facadeMat, 26, 18, 106, 13.2, 0, { ry: -Math.PI / 2, uRep: 1.0, vRep: 1.0 });
  bs.plane(facadeMat, 25, 15, 94, 12.5, -12.5, { ry: 0, uRep: 1.0, vRep: 1.0 });
  bs.plane(facadeMat, 25, 15, 94, 12.5, 12.5, { ry: Math.PI, uRep: 1.0, vRep: 1.0 });
  // sky backdrop above
  const skyG = bs.plane(new THREE.MeshBasicMaterial({ color: 0x0a1220, fog: true }), 40, 40, 108, 26, 0, { ry: -Math.PI / 2 });
  // billboards on far facade
  const bbs = [[0, -5.7, 11.3, 8.6, 4.7], [1, 5.2, 12.1, 8.8, 4.8], [2, -5.2, 6.9, 7.2, 3.4], [3, 5.5, 7.2, 7.6, 3.2]];
  for (const [i, z, y, w, h] of bbs) {
    signPlane(SIG._billboards[i], w, h, 105.6, y, z, -Math.PI / 2);
    bp.box(MAT.paintedBlack, 0.5, h + 0.5, w + 0.5, 105.9, y, z);
  }
  // ticker strip
  addTicker(105.55, 9.1, 0, 15.5, 0.55);
  // neon shop signs on side walls
  addNeonText('PIZZA', 0xf25a2a, 87.6, 6.6, -12.2, 0, 4.2, 1.2);
  addNeonText('BAR · 24 H', 0x53c2ff, 87.4, 6.4, 12.2, Math.PI, 4.4, 1.1);
  addNeonText('ONE TIMES SQUARE', 0xf2c078, 105.3, 15.4, -2.5, -Math.PI / 2, 9.0, 0.9);
  // steam vent glow / subway grate in sidewalk
  bp.box(MAT.paintedBlack, 1.4, 0.03, 2.2, 87.8, 4.41, 5.2);
  for (let i = 0; i < 7; i++) bp.box(MAT.steelDark, 0.06, 0.035, 2.1, 87.3 + i * 0.17, 4.43, 5.2);

  // yellow cab
  buildTaxi(91.2, 4.39, -3.45);
  // NYPD barrier across stairwell at x=79.35
  addPoliceBarrier(80.55);

  // street furniture: hydrant, trash, hydrant? 
  bp.cyl(MAT.redPaint, 0.16, 0.2, 0.72, 12, 84.4, 4.76, 4.9);
  bp.cyl(MAT.redPaint, 0.22, 0.22, 0.1, 12, 84.4, 4.86, 4.9);
  bp.sphere(MAT.redPaint, 0.16, 84.4, 5.12, 4.9, {});
  bp.cyl(MAT.steelDark, 0.28, 0.25, 0.95, 14, 83.6, 4.88, -5.3);
  // streetlight pole
  bp.cyl(MAT.steelDark, 0.09, 0.13, 7.2, 10, 84.7, 8.0, -6.4);
  bp.box(MAT.steelDark, 1.6, 0.08, 0.1, 85.4, 11.55, -6.4);
  bn.box(MAT.bulbWarm, 0.5, 0.05, 0.22, 86.0, 11.5, -6.4);
  // sign on stair wall
  signPlane(SIG.streetSign, 2.7, 0.38, 79.2, 4.82, 3.535, Math.PI);
  signPlane(SIG.oneWay, 1.0, 0.3, 77.9, 4.86, -3.535, 0);
  addTag('NYC', '#e9e4d6', 1.6, 0.85, 74.8, 3.4, 3.53, Math.PI, 21);
  addTag('42', '#d24a35', 1.5, 1.1, 75.2, 2.5, -3.53, 0, 22);

  // rain: line segments
  const N = 560, pos = new Float32Array(N * 2 * 3), data = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    const x = 73 + Math.random() * 27, y = 4.3 + Math.random() * 11, z = -11 + Math.random() * 22, sp = 11 + Math.random() * 7, len = 0.34 + Math.random() * 0.45;
    data[i * 4] = x; data[i * 4 + 1] = y; data[i * 4 + 2] = z; data[i * 4 + 3] = sp;
    pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z; pos[i * 6 + 3] = x - 0.05; pos[i * 6 + 4] = y - len; pos[i * 6 + 5] = z - 0.03;
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rm = new THREE.LineBasicMaterial({ color: 0xa9c4e2, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending });
  const rain = new THREE.LineSegments(rg, rm); rain.frustumCulled = false; scene.add(rain);
  STREET.drops = rain; STREET.dropData = data;
}

function makeFacadeTexture(seed = 1, base = 0x12161d, lit = 0.2) {
  const w = 1024, h = 1024, c = mkCanvas(w, h), x = c.getContext('2d'), r = mulberry32(seed);
  x.fillStyle = '#' + base.toString(16).padStart(6, '0'); x.fillRect(0, 0, w, h);
  addNoise(x, w, h, 0.28, 77);
  // masonry piers & spandrels
  for (let cx = 0; cx <= 6; cx++) { x.fillStyle = `rgba(${34 + (cx % 2) * 8},${38 + (cx % 2) * 8},${46 + (cx % 2) * 6},0.9)`; x.fillRect(cx * w / 6 - 12, 0, 24, h); }
  for (let ry = 0; ry <= 9; ry++) { const g = x.createLinearGradient(0, ry * h / 9 - 10, 0, ry * h / 9 + 34); g.addColorStop(0, 'rgba(42,46,54,0.95)'); g.addColorStop(1, 'rgba(12,14,18,0.95)'); x.fillStyle = g; x.fillRect(0, ry * h / 9 - 8, w, 40); }
  const cols = 6, rows = 9, cw = w / cols, ch = h / rows;
  for (let ry = 0; ry < rows; ry++) for (let cx = 0; cx < cols; cx++) {
    const x0 = cx * cw + cw * 0.27, y0 = ry * ch + ch * 0.24, ww = cw * 0.46, hh = ch * 0.48;
    const on = r() < lit, warm = r() > 0.42;
    x.fillStyle = on ? (warm ? `rgba(255,${180 + r() * 40},${100 + r() * 45},${0.5 + r() * 0.45})` : `rgba(${140 + r() * 40},${180 + r() * 30},250,${0.42 + r() * 0.4})`) : `rgb(${9 + r() * 12},${12 + r() * 14},${18 + r() * 16})`;
    x.fillRect(x0, y0, ww, hh);
    x.fillStyle = 'rgba(0,0,0,0.42)'; x.fillRect(x0 + ww / 2 - 2, y0, 4, hh); x.fillRect(x0, y0 + hh * 0.46, ww, 3);
    x.strokeStyle = 'rgba(0,0,0,0.7)'; x.lineWidth = 4; x.strokeRect(x0, y0, ww, hh);
    x.fillStyle = 'rgba(80,88,100,0.35)'; x.fillRect(x0 - 5, y0 + hh + 4, ww + 10, 7);
  }
  for (let i = 0; i < 26; i++) { const px = r() * w, y0 = r() * h * 0.3, len = h * (0.2 + r() * 0.6); const g = x.createLinearGradient(0, y0, 0, y0 + len); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px, y0, 4 + r() * 20, len); }
  return c;
}
function addNeonText(text, color, x, y, z, ry, w, h) {
  const cw = 1024, ch2 = Math.round(1024 * h / w), c = mkCanvas(cw, ch2), ctx = c.getContext('2d');
  ctx.clearRect(0, 0, cw, ch2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const font = `italic 700 ${Math.round(ch2 * 0.62)}px ${COND}`; ctx.font = font;
  const col = '#' + color.toString(16).padStart(6, '0'); ctx.shadowColor = col; ctx.shadowBlur = 34; ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.strokeText(text, cw / 2, ch2 / 2 + 4); ctx.shadowBlur = 12; ctx.fillStyle = '#fff8ea'; ctx.fillText(text, cw / 2, ch2 / 2 + 4); ctx.shadowBlur = 0; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.strokeText(text, cw / 2, ch2 / 2 + 4);
  const tx = canvasTex(c, { srgb: true });
  const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: new THREE.Color(1.8, 1.8, 1.8) });
  return signPlane(mat, w, h, x, y, z, ry);
}
function addTicker(x, y, z, w, h) {
  const cw = 2048, ch = 96, c = mkCanvas(cw, ch), ctx = c.getContext('2d');
  ctx.fillStyle = '#080604'; ctx.fillRect(0, 0, cw, ch);
  ctx.font = `600 56px ${COND}`; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffb53c'; ctx.textAlign = 'left';
  const txt = 'LATE NIGHT SERVICE RUNS ON TIME  ·  UPTOWN 2 LOCAL — BOARDING AT TIMES SQUARE  ·  STAND CLEAR OF THE CLOSING DOORS  ·  RAIN TONIGHT, LOW 54°F  ·  ';
  ctx.fillText(txt, 10, ch / 2 + 4); ctx.fillStyle = '#ffdf9a'; ctx.fillText(txt, 10 + 1010, ch / 2 + 4);
  const mat = new THREE.MeshBasicMaterial({ map: canvasTex(c, { srgb: true }), color: new THREE.Color(1.7, 1.6, 1.3), toneMapped: false });
  const geo = new THREE.PlaneGeometry(w, h); geo.attributes.uv.array.forEach((v, i) => { if (i % 2 === 0) geo.attributes.uv.array[i] = v * 1; });
  const m = signPlane(mat, w, h, x, y, z, -Math.PI / 2);
  STREET.ticker = { mesh: m, mat, tex: mat.map };
}

function buildTaxi(x, y, z) {
  const bp = B.props, bn = B.noShadow;
  const yellow = sm(0xe0a51a, 0.3, 0.42, 1.15), yellowD = sm(0xb98512, 0.4, 0.35, 0.8);
  const headM = MAT.bulbWarm.clone(); headM.emissiveIntensity = 2.3;
  // main body shell
  bp.box(yellow, 1.82, 0.46, 4.55, x, y + 0.62, z);
  bp.box(yellowD, 1.84, 0.16, 4.58, x, y + 0.39, z);
  // hood & trunk decks
  bp.box(yellow, 1.72, 0.13, 1.38, x, y + 0.9, z + 1.52, { rx: 0.03 });
  bp.box(yellow, 1.72, 0.13, 0.96, x, y + 0.91, z - 1.72);
  // greenhouse: dark glass core with yellow roof & pillars
  bn.box(MAT.darkGlass, 1.66, 0.42, 1.95, x, y + 1.19, z - 0.16);
  bp.box(yellow, 1.48, 0.08, 1.72, x, y + 1.43, z - 0.18);
  bp.box(yellowD, 1.3, 0.035, 1.45, x, y + 1.475, z - 0.2);
  for (const sx of [-0.82, 0.82]) for (const pz of [-1.08, 0.74]) bp.box(yellow, 0.07, 0.46, 0.09, x + sx, y + 1.19, z + pz, { rx: pz > 0 ? 0.28 : -0.2 });
  for (const sx of [-0.82, 0.82]) bp.box(yellow, 0.07, 0.44, 0.12, x + sx, y + 1.19, z - 0.16);
  // windshields
  bn.plane(MAT.darkGlass, 1.56, 0.46, x, y + 1.19, z + 0.855, 0, { rx: -0.48 });
  bn.plane(MAT.darkGlass, 1.52, 0.4, x, y + 1.19, z - 1.165, Math.PI, { rx: -0.32 });
  // bumpers, grille, plates
  bp.box(MAT.steelDark, 1.88, 0.15, 0.18, x, y + 0.40, z + 2.33);
  bp.box(MAT.steelDark, 1.88, 0.15, 0.18, x, y + 0.40, z - 2.33);
  bp.box(MAT.blackPlastic, 0.86, 0.17, 0.05, x, y + 0.64, z + 2.31);
  for (let i = 0; i < 5; i++) bp.box(MAT.chrome, 0.045, 0.16, 0.02, x - 0.3 + i * 0.15, y + 0.64, z + 2.345);
  bp.box(sm(0xd9cf9a, 0.5, 0.1), 0.34, 0.12, 0.02, x, y + 0.47, z + 2.43);
  // wheels
  for (const wx of [-0.87, 0.87]) for (const wz of [-1.42, 1.42]) {
    bp.cyl(MAT.rubber, 0.33, 0.33, 0.22, 18, x + wx, y + 0.33, z + wz, { rz: Math.PI / 2 });
    bp.cyl(MAT.steel, 0.19, 0.19, 0.235, 12, x + wx, y + 0.33, z + wz, { rz: Math.PI / 2 });
    bp.cyl(MAT.chrome, 0.07, 0.07, 0.25, 10, x + wx, y + 0.33, z + wz, { rz: Math.PI / 2 });
    // dark wheel arch hint
    bp.box(MAT.blackPlastic, 0.03, 0.2, 0.86, x + wx * 1.04, y + 0.52, z + wz);
  }
  // lights
  for (const hx of [-0.6, 0.6]) {
    bp.cyl(MAT.chrome, 0.115, 0.115, 0.04, 14, x + hx, y + 0.69, z + 2.3, { rx: Math.PI / 2 });
    bn.cyl(headM, 0.09, 0.09, 0.05, 14, x + hx, y + 0.69, z + 2.325, { rx: Math.PI / 2 });
    bn.box(MAT.neonRed, 0.28, 0.1, 0.04, x + hx * 1.05, y + 0.73, z - 2.29);
    bn.box(emissiveMat(0xffa62e, 1.2), 0.08, 0.06, 0.03, x + hx * 1.22, y + 0.69, z + 2.3);
  }
  // roof medallion light & door checker stripe
  bp.box(MAT.steelDark, 0.17, 0.06, 0.52, x, y + 1.51, z - 0.12);
  signPlane(SIG._taxiSign, 0.6, 0.22, x, y + 1.62, z + 0.04, 0);
  signPlane(SIG._taxiSign, 0.6, 0.22, x, y + 1.62, z - 0.28, Math.PI);
  for (let i = 0; i < 12; i++) for (const sx of [-1, 1]) bp.box(i % 2 ? MAT.blackPlastic : MAT.whitePlastic, 0.014, 0.065, 0.13, x + sx * 0.918, y + 0.76, z - 0.82 + i * 0.14);
  // medallion number on doors
  const medMat = canvasMat(256, 96, (c, w, h) => { c.fillStyle = '#e0a51a'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = `700 60px ${COND}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NYC TAXI', w / 2, h / 2 + 4); c.strokeStyle = '#111'; c.lineWidth = 4; c.strokeRect(4, 4, w - 8, h - 8); }, { emissive: 0.1, rough: 0.4 });
  signPlane(medMat, 0.62, 0.23, x - 0.921, y + 0.62, z - 0.1, Math.PI);
  signPlane(medMat, 0.62, 0.23, x + 0.921, y + 0.62, z - 0.1, 0);
}

function addPoliceBarrier(x) {
  const bp = B.props, bn = B.noShadow;
  const gy = streetY(x) + 0.02;
  // two weighted A-frame posts
  for (const pz of [-2.55, 2.55]) {
    for (const sx of [-0.26, 0.26]) bp.box(MAT.steelDark, 0.05, 1.12, 0.05, x + sx, gy + 0.52, pz, { rz: sx > 0 ? -0.07 : 0.07 });
    bp.box(MAT.yellowPaint, 0.62, 0.12, 0.16, x, gy + 0.07, pz);
    bn.cyl(emissiveMat(0xffa62e, 1.8), 0.05, 0.058, 0.085, 10, x, gy + 1.13, pz);
    bp.cyl(MAT.blackPlastic, 0.064, 0.064, 0.032, 10, x, gy + 1.08, pz);
  }
  // one sagging ribbon of yellow police tape across the stairwell
  const span = [-2.55, -1.28, 0, 1.28, 2.55], baseY = 0.93, sag = 0.05;
  for (let i = 0; i < span.length - 1; i++) {
    const za = span[i], zb = span[i + 1], zc = (za + zb) / 2, len = Math.hypot(1.27, zb - za) + 0.015;
    const yc = gy + baseY - sag * (1 - Math.pow(Math.abs(zc) / 2.55, 2));
    const tilt = Math.atan2((zb - za), 1.27) * (za < 0 && zb > 0 ? 0 : (zb > 0 ? -1 : 1));
    // front face toward the stairs (-X), back face toward the street (+X)
    signPlane(SIG.policeTape, len, 0.15, x - 0.022, yc, zc, -Math.PI / 2, { rz: (zb - za) / 1.27 * -1 * 0 });
    signPlane(SIG.policeTape, len, 0.15, x + 0.022, yc, zc, Math.PI / 2);
  }
  // warning sign hanging from the tape at centre
  const c = mkCanvas(420, 520), ctx = c.getContext('2d'); ctx.fillStyle = '#f0ede4'; ctx.fillRect(0, 0, 420, 520); ctx.fillStyle = '#16264a'; ctx.fillRect(0, 0, 420, 150); ctx.fillStyle = '#fff'; ctx.font = `700 96px ${COND}`; ctx.textAlign = 'center'; ctx.fillText('POLICE', 210, 112); ctx.fillStyle = '#16264a'; ctx.font = `700 62px ${COND}`; ctx.fillText('LINE', 210, 212); ctx.fillStyle = '#b22d24'; ctx.fillText('DO NOT CROSS', 210, 284); ctx.fillStyle = '#16264a'; ctx.font = `600 40px ${COND}`; ctx.fillText('NYPD · 42 ST', 210, 356); ctx.font = `600 30px ${MONO}`; ctx.fillText('SCENE HELD FOR FILMING', 210, 416); ctx.font = `500 25px ${MONO}`; ctx.fillText('NYPD · MIDTOWN SOUTH', 210, 466);
  addGrime(ctx, 420, 520, { seed: 9, drips: 4, blotches: 3, edges: 0.3 });
  const signMatP = signTexFrom(c, { emissive: 0.15, rough: 0.55 });
  // front sign faces -X, back sign is a mirrored copy with matching orientation
  const front = signPlane(signMatP, 0.46, 0.57, 80.55 - 0.045, gy + 0.605, 0, -Math.PI / 2);
  const backC = mkCanvas(420, 520), bc = backC.getContext('2d'); bc.translate(420, 0); bc.scale(-1, 1); bc.drawImage(c, 0, 0);
  signPlane(signTexFrom(backC, { emissive: 0.15, rough: 0.55 }), 0.46, 0.57, 80.55 + 0.045, gy + 0.605, 0, Math.PI / 2);
}
