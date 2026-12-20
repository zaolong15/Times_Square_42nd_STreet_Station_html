/* ============================================================================
   2b. World — platform, tracks, tunnels, props, lights, atmosphere
   ========================================================================== */
worldRef.lights = {}; worldRef.optionalLights = []; worldRef.flicker = []; worldRef.mementoDefs = []; worldRef.interactables = [];
const ATMO = { dust: [], fans: [], papers: [], rings: [], drops: [], rats: [], wind: 0, steam: null };
const PLAT = DIM.plat;

/* ---------------------------------------------------------------------------
   Small prop builders (all metric, merged into batches where possible)
   --------------------------------------------------------------------------- */
function addBench(x, z, ry = 0, len = 1.95, baseY = 0) {
  const bp = B.props, s = Math.abs(ry) > 1 ? -1 : 1;
  const seatY = baseY + 0.455, backZ = z + s * 0.265;
  for (let i = 0; i < 5; i++) bp.box(MAT.wood, len, 0.036, 0.084, x, seatY, z + s * (-0.22 + i * 0.11));
  for (let i = 0; i < 4; i++) bp.box(MAT.wood, len, 0.092, 0.034, x, seatY + 0.155 + i * 0.122, backZ + s * (0.045 + i * 0.024), { rx: s * 0.14 });
  // steel seat frame under slats
  bp.box(MAT.paintedBlack, len - 0.12, 0.045, 0.04, x, seatY - 0.04, z + s * 0.2);
  bp.box(MAT.paintedBlack, len - 0.12, 0.045, 0.04, x, seatY - 0.04, z - s * 0.2);
  for (const ex of [x - len / 2 + 0.05, x + len / 2 - 0.05]) {
    for (const lz of [-0.25, 0.27]) bp.box(MAT.paintedBlack, 0.065, 0.46, 0.065, ex, baseY + 0.23, z + s * lz);
    bp.box(MAT.paintedBlack, 0.075, 0.055, 0.66, ex, baseY + 0.675, z + s * 0.02);
    bp.box(MAT.paintedBlack, 0.07, 0.23, 0.06, ex, baseY + 0.56, z - s * 0.25);
    bp.box(MAT.paintedBlack, 0.065, 0.58, 0.065, ex, baseY + 0.72, backZ + s * 0.06, { rx: s * 0.14 });
    // curling armrest end
    bp.cyl(MAT.paintedBlack, 0.04, 0.04, 0.1, 8, ex, baseY + 0.69, z - s * 0.3, { rz: Math.PI / 2 });
  }
  bp.box(MAT.paintedBlack, 0.06, 0.06, 0.6, x, baseY + 0.665, z + s * 0.02);
  bp.box(MAT.paintedBlack, 0.06, 0.22, 0.06, x, baseY + 0.56, z - s * 0.25);
}

function addTrashCan(x, z, fill = 0.6, baseY = 0) {
  const bp = B.props;
  bp.cyl(MAT.paintedBlack, 0.3, 0.34, 0.84, 16, x, baseY + 0.42, z, { open: true });
  bp.torus(MAT.steelDark, 0.3, 0.03, x, baseY + 0.84, z, { rx: Math.PI / 2, ts: 20, rs: 6 });
  bp.cyl(MAT.steelDark, 0.35, 0.35, 0.06, 16, x, baseY + 0.03, z);
  // wire grid hint
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; bp.box(MAT.steelDark, 0.022, 0.78, 0.022, x + Math.cos(a) * 0.325, baseY + 0.43, z + Math.sin(a) * 0.325, { ry: -a }); }
  // black bag
  bp.sphere(MAT.trashBag, 0.29, x, baseY + 0.72 + fill * 0.06, z, { sy: 0.62 + fill * 0.2, ws: 12, hs: 8 });
  if (fill > 0.65) {
    for (let i = 0; i < 4; i++) bp.sphere(MAT.paper, 0.07 + (i % 2) * 0.025, x + Math.cos(i * 2.1) * 0.17, baseY + 0.9 + (i % 2) * 0.05, z + Math.sin(i * 2.1) * 0.17, { ws: 6, hs: 5 });
    bp.cyl(MAT.paper, 0.03, 0.038, 0.11, 8, x - 0.14, baseY + 1.0, z + 0.12, { rz: 1.2 });
  }
}

function addCoffeeCup(x, y, z, rot = 0) {
  const bp = B.props;
  bp.cyl(sm(0xf0ece2, 0.7, 0, 0.4), 0.041, 0.031, 0.11, 12, x, y + 0.055, z);
  bp.cyl(sm(0x9b6b45, 0.85, 0, 0.3), 0.037, 0.035, 0.042, 12, x, y + 0.06, z);
  bp.cyl(MAT.blackPlastic, 0.043, 0.043, 0.02, 12, x, y + 0.12, z);
  bp.cyl(MAT.blackPlastic, 0.014, 0.014, 0.012, 8, x + 0.022, y + 0.135, z + 0.008);
}
function addFallenCup(x, y, z, rot) {
  const g = new THREE.Group();
  const paper = new Mesh3(sm(0xf0ece2, 0.7, 0, 0.4), new THREE.CylinderGeometry(0.041, 0.031, 0.11, 12));
  const sleeve = new Mesh3(sm(0x9b6b45, 0.85, 0, 0.3), new THREE.CylinderGeometry(0.038, 0.036, 0.042, 12)); sleeve.position.y = 0.005;
  const lid = new Mesh3(MAT.blackPlastic, new THREE.CylinderGeometry(0.043, 0.043, 0.02, 12)); lid.position.y = 0.064;
  g.add(paper, sleeve, lid); g.rotation.z = Math.PI / 2 - 0.08; g.rotation.y = rot; g.position.set(x, y + 0.042, z); scene.add(g); SIGN_MESHES.push(g);
}
function Mesh3(mat, geo) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }

function addSodaCan(x, y, z, rot = 0.4) {
  const g = new THREE.Group();
  g.add(new Mesh3(sm(0xb8bfc6, 0.28, 0.9, 1.1), new THREE.CylinderGeometry(0.033, 0.033, 0.12, 12)));
  const band = Mesh3(sm(0xb23a2c, 0.45, 0.5, 0.8), new THREE.CylinderGeometry(0.0335, 0.0335, 0.065, 12));
  g.add(band);
  g.rotation.z = Math.PI / 2; g.rotation.y = rot; g.position.set(x, y + 0.033, z); scene.add(g); SIGN_MESHES.push(g);
}

function addNewsplane(x, y, z, rot = 0, kind = 0) {
  const mat = new THREE.MeshStandardMaterial({ map: SIG._papers[kind].map, roughness: 0.86, metalness: 0, emissive: 0xffffff, emissiveMap: SIG._papers[kind].map, emissiveIntensity: 0.06, envMapIntensity: 0.25, side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.52), mat);
  m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, y + 0.005, z); m.receiveShadow = true; scene.add(m); SIGN_MESHES.push(m); return m;
}

function addBoxes(x, y0, z, rot = 0) {
  const bp = B.props;
  bp.box(MAT.cardboard, 0.62, 0.44, 0.46, x, y0 + 0.22, z, { ry: rot });
  bp.box(MAT.cardboard, 0.5, 0.34, 0.42, x + 0.06, y0 + 0.61, z + 0.02, { ry: rot + 0.25 });
  bp.box(sm(0xb59a6e, 0.5, 0), 0.5, 0.012, 0.42, x + 0.06, y0 + 0.785, z + 0.02, { ry: rot + 0.25 });
  bp.box(sm(0xc7b089, 0.6, 0), 0.62, 0.012, 0.07, x, y0 + 0.445, z, { ry: rot });
  // packing tape gloss
  bp.box(sm(0xd8c08c, 0.25, 0.05), 0.63, 0.014, 0.06, x, y0 + 0.447, z, { ry: rot });
  // opened flap
  bp.box(MAT.cardboard, 0.5, 0.012, 0.24, x + 0.05, y0 + 0.79, z + 0.24, { rx: 0.5, ry: rot + 0.1 });
}

function addMopBucket(x, z, rot = 0, baseY = 0) {
  const bp = B.props, y = baseY;
  bp.cyl(sm(0xd9a316, 0.45, 0.1, 0.6), 0.24, 0.2, 0.36, 16, x, y + 0.2, z, { open: true });
  bp.cyl(sm(0xb58a14, 0.5, 0.15, 0.5), 0.235, 0.235, 0.02, 16, x, y + 0.3, z);
  bp.cyl(sm(0x1c2226, 0.08, 0.2, 1.2), 0.215, 0.215, 0.015, 16, x, y + 0.32, z);
  // wringer
  const c = Math.cos(rot), s = Math.sin(rot);
  bp.box(sm(0xd9a316, 0.45, 0.1, 0.6), 0.2, 0.15, 0.26, x - s * 0.1, y + 0.48, z + c * 0.1, { ry: rot });
  bp.box(MAT.paintedBlack, 0.05, 0.2, 0.05, x - s * 0.22, y + 0.12, z + c * 0.22, { ry: rot });
  // casters
  for (const [dx, dz] of [[0.16, 0.14], [-0.16, 0.14], [0.16, -0.14], [-0.16, -0.14]]) bp.cyl(MAT.rubber, 0.045, 0.045, 0.03, 8, x + dx, y + 0.045, z + dz, { rz: Math.PI / 2 });
  // mop handle & head
  bp.cyl(MAT.wood, 0.018, 0.02, 1.35, 8, x + 0.3, y + 0.72, z + 0.12, { rz: -0.38, rx: 0.18 });
  bp.sphere(sm(0x6b5b4a, 0.95, 0, 0.2), 0.14, x + 0.55, y + 0.12, z + 0.2, { sy: 0.55, sx: 1.1, ws: 10, hs: 7 });
  for (let i = 0; i < 6; i++) bp.box(sm(0x8b7b66, 0.98, 0, 0.15), 0.045, 0.028, 0.3, x + 0.5 + i * 0.03, y + 0.05, z + 0.14 + (i % 2) * 0.07, { ry: i * 0.18 });
}
function addWetFloorSign(x, z, rot = 0, baseY = 0) {
  const mat = SIG.wetFloor.clone(); mat.side = THREE.DoubleSide;
  const g = new THREE.Group(); g.position.set(x, baseY, z); g.rotation.y = rot;
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.45), mat); p1.position.set(0, 0.225, -0.055); p1.rotation.x = -0.25; g.add(p1);
  const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.45), mat); p2.position.set(0, 0.225, 0.055); p2.rotation.x = 0.25; p2.rotation.y = Math.PI; g.add(p2);
  const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.035, 0.06), MAT.yellowPaint); hinge.position.y = 0.445; g.add(hinge);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(g); SIGN_MESHES.push(g); return g;
}

function addWallFan(x, y, z, ry = 0, speed = 2.4) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.016, 8, 26), MAT.steelDark); g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.01, 6, 22), MAT.steelDark); g.add(ring2);
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 6, 18), MAT.steelDark); g.add(ring3);
  for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.6, 0.01), MAT.steelDark); sp.rotation.z = i * Math.PI / 8; sp.position.z = 0.025; g.add(sp); }
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.14, 14).rotateX(Math.PI / 2), MAT.paintedGreen); motor.position.z = -0.08; g.add(motor);
  const rods = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.04), MAT.steelDark); rods.position.set(0, 0.35, -0.12); g.add(rods);
  const blades = new THREE.Group(); blades.position.z = -0.015;
  for (let k = 0; k < 3; k++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.095, 0.014), MAT.steelDark);
    b.position.set(Math.cos(k * 2.094) * 0.15, Math.sin(k * 2.094) * 0.15, 0); b.rotation.z = k * 2.094; b.rotation.y = 0.35; blades.add(b);
  }
  g.add(blades); g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  scene.add(g); ATMO.fans.push({ group: g, blades, speed, baseY: ry });
  return g;
}

/* columns — riveted steel, glazed tile base */
function addColumn(cx, cz) {
  const bp = B.props, y0 = -5.6;
  bp.box(MAT.paintedBlack, 0.66, 0.16, 0.66, cx, y0 + 0.08, cz);
  bp.box(MAT.wallGreen, 0.5, 0.98, 0.5, cx, y0 + 0.65, cz);
  bp.box(MAT.brass, 0.56, 0.045, 0.56, cx, y0 + 1.16, cz);
  bp.box(MAT.paintedGreen, 0.4, 0.08, 0.4, cx, y0 + 1.2, cz);
  bp.box(MAT.paintedGreen, 0.36, 2.92, 0.36, cx, y0 + 2.7, cz);
  // flanges (I-beam silhouette)
  bp.box(MAT.paintedGreen, 0.5, 2.9, 0.07, cx, y0 + 2.7, cz);
  bp.box(MAT.paintedGreen, 0.07, 2.9, 0.5, cx, y0 + 2.7, cz);
  // rivets
  for (let k = 0; k < 8; k++) {
    const ry = y0 + 1.5 + k * 0.36;
    for (const [dx, dz] of [[-0.255, -0.255], [0.255, -0.255], [-0.255, 0.255], [0.255, 0.255]]) bp.sphere(MAT.paintedGreen, 0.027, cx + dx, ry, cz + dz, { ws: 6, hs: 4 });
  }
  // capital
  bp.box(MAT.paintedGreen, 0.56, 0.16, 0.56, cx, y0 + 4.18, cz);
  bp.box(MAT.paintedGreen, 0.72, 0.22, 0.72, cx, y0 + 4.33, cz);
  bp.box(MAT.paintedGreen, 0.9, 0.14, 0.9, cx, y0 + 4.46, cz);
  addColCircle(cx, cz, 0.36);
}

/* ---------------------------------------------------------------------------
   Tracks + tunnel
   --------------------------------------------------------------------------- */
function buildTrack(trackZ, x0, x1, extL = 24, extR = 0) {
  const bp = B.props, bs = B.struct;
  const len = x1 - x0, cx = (x0 + x1) / 2, ty = -6.9;
  const side = trackZ < 0 ? -1 : 1; // outer side (away from platform)
  // ballast bed
  bs.plane(MAT.concreteDark, len, 3.65, cx, ty, trackZ + side * 0.375, { rx: -Math.PI / 2, uRep: len / 2.2, vRep: 3.65 / 2.2 });
  // ties
  for (let x = x0 - extL; x <= x1 + extR + 0.4; x += 0.62) {
    bp.box(MAT.woodDark, 0.24, 0.12, 2.5, x, ty + 0.085, trackZ, { ry: (Math.sin(x * 3.1) * 0.012) });
  }
  // rails
  const rx0 = x0 - extL, rx1 = x1 + extR, rlen = rx1 - rx0, rcx = (rx0 + rx1) / 2;
  for (const off of [-0.7175, 0.7175]) {
    bp.box(MAT.steelDark, rlen, 0.12, 0.075, rcx, ty + 0.28, trackZ + off);
    bp.box(MAT.steel, rlen, 0.028, 0.066, rcx, ty + 0.354, trackZ + off);
    for (let x = Math.ceil(rx0 / 2.48) * 2.48; x <= rx1; x += 2.48) bp.box(MAT.paintedBlack, 0.16, 0.03, 0.19, x, ty + 0.16, trackZ + off);
  }
  // third rail + protection board
  const thirdZ = trackZ + side * 1.58;
  bp.box(MAT.steelDark, rlen, 0.11, 0.1, rcx, ty + 0.62, thirdZ);
  bp.box(MAT.paintedBlack, rlen, 0.035, 0.27, rcx, ty + 0.74, thirdZ - side * 0.02);
  for (let x = Math.ceil(rx0 / 2.48) * 2.48; x <= rx1; x += 2.48) bp.box(sm(0x6f5a43, 0.8, 0.1), 0.11, 0.1, 0.32, x, ty + 0.65, thirdZ);
  // cables along wall
  bp.cyl(MAT.rubber, 0.032, 0.032, len, 6, cx, ty + 1.1, trackZ + side * 1.95, { rz: Math.PI / 2 });
  bp.cyl(sm(0x5a2a22, 0.7, 0.2), 0.022, 0.022, len, 6, cx, ty + 1.2, trackZ + side * 1.95, { rz: Math.PI / 2 });
  // puddles in track bed
  addFloorDecal(decalMat('puddle', 0.75), 3.6, 1.5, x0 + 12, ty + 0.008, trackZ + 0.2, 0.1);
  addFloorDecal(decalMat('puddle', 0.65), 2.8, 1.2, x0 + 42, ty + 0.008, trackZ - 0.3, 0.4);
  // trash in track bed
  addFallenCup(x0 + 20, ty + 0.15, trackZ + 1.2, 0.8);
  addFallenCup(x0 + 31, ty + 0.15, trackZ - 0.8, 2.1);
  bp.box(MAT.paper, 0.3, 0.008, 0.4, x0 + 16, ty + 0.04, trackZ - 1.25, { ry: 0.5 });
  bp.box(MAT.paper, 0.26, 0.008, 0.36, x0 + 48, ty + 0.04, trackZ + 1.15, { ry: -0.8 });
  bp.sphere(MAT.paper, 0.08, x0 + 24, ty + 0.16, trackZ + 0.9, { sy: 0.7, ws: 6, hs: 5 });
}

function buildTunnel(trackZ, length, originX = -38, dir = -1) {
  const bn = B.noShadow, bp = B.props;
  const x1 = originX, x0 = originX + dir * length, cx = (x0 + x1) / 2;
  const zA = trackZ + 2.02, zB = trackZ - 2.02, yFloor = -6.98, yCeil = -2.02;
  // interior surfaces
  bn.plane(MAT.brickTunnel, length, 4.98, cx, (yFloor + yCeil) / 2, zA, { ry: Math.PI, uRep: length / 2.2, vRep: 4.98 / 2.2 });
  bn.plane(MAT.brickTunnel, length, 4.98, cx, (yFloor + yCeil) / 2, zB, { ry: 0, uRep: length / 2.2, vRep: 4.98 / 2.2 });
  bn.plane(MAT.concreteDark, length, 4.04, cx, yCeil, trackZ, { rx: Math.PI / 2, uRep: length / 2.2, vRep: 4.04 / 2.2 });
  bn.plane(MAT.concreteDark, length, 4.04, cx, yFloor, trackZ, { rx: -Math.PI / 2, uRep: length / 2.2, vRep: 4.04 / 2.2 });
  const nRib = Math.floor(length / 4);
  for (let k = 0; k < nRib; k++) {
    const x = originX + dir * (2 + k * 4);
    bp.box(MAT.paintedBlack, 0.24, 4.98, 0.14, x, (yFloor + yCeil) / 2, zA - 0.06);
    bp.box(MAT.paintedBlack, 0.24, 4.98, 0.14, x, (yFloor + yCeil) / 2, zB + 0.06);
    bp.box(MAT.paintedBlack, 0.24, 0.16, 4.1, x, yCeil - 0.06, trackZ);
    bp.box(MAT.steelDark, 0.07, 0.06, 0.3, x, -3.1, zA - 0.16);
    bp.box(MAT.steelDark, 0.07, 0.06, 0.3, x, -3.1, zB + 0.16);
  }
  bp.cyl(MAT.rubber, 0.04, 0.04, length, 6, cx, -3.12, zA - 0.2, { rz: Math.PI / 2 });
  for (let k = 0, x = originX + dir * 7; k * 8 < length - 12; k++, x += dir * 8) {
    const wOnA = k % 2 === 0;
    bp.box(MAT.paintedBlack, 0.75, 0.1, 0.12, x, -2.22, wOnA ? zA - 0.08 : zB + 0.08);
    const m = k % 5 === 3 ? MAT.tubeDead : k % 3 === 0 ? MAT.tubeWarm : MAT.tubeCool;
    bn.box(m, 0.62, 0.035, 0.06, x, -2.28, wOnA ? zA - 0.1 : zB + 0.1);
  }
}

/* small signals */
function addSignal(x, y, z, ry, mat) {
  const bp = B.props, bn = B.noShadow;
  bp.cyl(MAT.steelDark, 0.035, 0.045, 1.1, 8, x, y - 0.55, z);
  bp.box(MAT.paintedBlack, 0.12, 0.42, 0.24, x, y, z, { ry });
  const nx = Math.sin(ry), nz = Math.cos(ry);
  bn.cyl(mat, 0.065, 0.065, 0.03, 12, x + nx * 0.07, y + 0.08, z + nz * 0.07, { rx: Math.PI / 2, ry });
  bn.cyl(MAT.blackPlastic, 0.065, 0.065, 0.03, 12, x + nx * 0.07, y - 0.08, z + nz * 0.07, { rx: Math.PI / 2, ry });
  bp.box(MAT.paintedBlack, 0.26, 0.04, 0.14, x + nx * 0.09, y + 0.2, z + nz * 0.09, { ry });
}

/* ---------------------------------------------------------------------------
   PLATFORM
   --------------------------------------------------------------------------- */
function buildPlatform() {
  const bs = B.struct, bp = B.props, bn = B.noShadow;
  const y0 = -5.6, yC = -1.25;
  // floor
  bs.plane(MAT.floorPlat, 68, 8.4, -4, y0, 0, { rx: -Math.PI / 2, uRep: 68 / 2.4, vRep: 8.4 / 2.4 });
  // tactile edges
  bs.plane(MAT.tactile, 68, 0.5, -4, y0 + 0.007, -3.92, { rx: -Math.PI / 2, uRep: 68 / 0.5, vRep: 1 });
  bs.plane(MAT.tactile, 68, 0.5, -4, y0 + 0.007, 3.92, { rx: -Math.PI / 2, uRep: 68 / 0.5, vRep: 1 });
  // edge trims
  bp.box(MAT.concrete, 68, 0.3, 0.15, -4, y0 - 0.15, -4.19);
  bp.box(MAT.concrete, 68, 0.3, 0.15, -4, y0 - 0.15, 4.19);
  // platform end wall (x = -38, faces +X)
  bs.plane(MAT.wallPlat, 8.4, 4.35, -38, y0 + 2.175, 0, { ry: Math.PI / 2, uRep: 8.4 / 1.2, vRep: 4.35 / 1.2 });
  addSignPlaneSafe(SIG._roundel[0], 1.85, 1.85, -37.93, -3.7, 0, Math.PI / 2);
  addSignPlaneSafe(SIG._tileTabMain[3], 3.8, 1.19, -37.94, -2.04, 0, Math.PI / 2);
  addSignPlaneSafe(SIG.noExit, 1.35, 0.39, -37.94, -1.52, 2.7, Math.PI / 2);
  // ceiling
  bs.plane(MAT.ceilPlat, 68, 15.7, -4, yC, 0, { rx: Math.PI / 2, uRep: 68 / 2.4, vRep: 15.7 / 2.4 });
  // ribs across (every 4m) + longitudinal beams at column rows
  for (let x = -36; x <= 28; x += 4) bp.box(MAT.beamSteel, 0.28, 0.34, 15.5, x, yC - 0.18, 0);
  for (const cz of [-2.55, 2.55]) bp.box(MAT.beamSteel, 68, 0.34, 0.3, -4, yC - 0.4, cz);
  // pipes & conduits
  for (const [pz, py, pr, pm] of [[-1.95, yC - 0.26, 0.075, MAT.steelDark], [-1.72, yC - 0.24, 0.042, MAT.redPaint], [1.82, yC - 0.25, 0.062, MAT.steelDark], [2.06, yC - 0.22, 0.03, MAT.rubber], [-1.35, yC - 0.2, 0.05, MAT.brassDark]]) {
    bp.cyl(pm, pr, pr, 68, 10, -4, py, pz, { rz: Math.PI / 2 });
    for (let x = -34; x <= 28; x += 6) bp.cyl(pm === MAT.brassDark ? MAT.steelDark : MAT.steelDark, pr + 0.018, pr + 0.018, 0.1, 10, x, py, pz, { rz: Math.PI / 2 });
  }
  // cable tray
  bp.box(MAT.steelDark, 68, 0.05, 0.36, -4, yC - 0.12, 1.18);
  bp.box(MAT.rubber, 68, 0.06, 0.07, -4, yC - 0.07, 1.08);
  bp.box(MAT.rubber, 68, 0.05, 0.08, -4, yC - 0.08, 1.2);
  bp.box(MAT.rubber, 68, 0.045, 0.06, -4, yC - 0.075, 1.3);
  for (let x = -35; x <= 29; x += 6) {
    bp.box(MAT.paintedGreen, 0.34, 0.28, 0.24, x, yC - 0.44, -1.2); // junction boxes
    bp.cyl(MAT.redPaint, 0.025, 0.025, 0.1, 8, x + 0.12, yC - 0.58, -1.2);
  }

  // track walls
  for (const [wz, ry] of [[-7.85, 0], [7.85, Math.PI]]) {
    tileWall(bs, MAT.wallPlat, -4, wz, -6.95, yC, 68, ry, { wain: 1.15, repU: 1.2, repV: 1.2 });
    // mosaic frieze strips
    bs.plane(MAT.tileBlue, 68, 0.2, -4, -3.12, wz + (wz < 0 ? 0.02 : -0.02), { ry, uRep: 68 / 0.7, vRep: 1 });
    bs.plane(MAT.tileMaroon, 68, 0.075, -4, -3.31, wz + (wz < 0 ? 0.022 : -0.022), { ry, uRep: 68 / 0.35, vRep: 1 });
    // band above tablets
    bn.box(MAT.paintedGreen, 68, 0.2, 0.12, -4, yC - 0.18, wz + (wz < 0 ? 0.08 : -0.08));
    bp.box(MAT.brassDark, 68, 0.035, 0.05, -4, yC - 0.3, wz + (wz < 0 ? 0.14 : -0.14));
  }
  // tablets, roundels, ads on track walls
  const tabXs = [-30, -14, 2, 18];
  for (const wz of [-7.85, 7.85]) {
    const ry = wz < 0 ? 0 : Math.PI, zs = wz + (wz < 0 ? 0.065 : -0.065);
    tabXs.forEach((tx, i) => {
      bp.box(MAT.paintedGreen, 5.56, 1.42, 0.06, tx, -2.33, wz + (wz < 0 ? 0.03 : -0.03));
      addSignPlaneSafe(SIG._tileTabMain[(i + (wz > 0 ? 1 : 0)) % 4], 5.4, 1.38, tx, -2.33, zs, ry);
    });
    [-22, -6, 10, 26].forEach((tx, i) => addSignPlaneSafe(SIG._roundel[i % 2], 1.12, 1.12, tx, -2.33, zs, ry));
    const adXs = [-34.4, -18.4, -9.6, 7.4, 22.4];
    adXs.forEach((ax, i) => addAdFrameLightbox(ax, -4.47, wz + (wz < 0 ? 0.03 : -0.03), ry, 1.5, 2.2, i + (wz > 0 ? 3 : 0), { castShadow: false, dim: i === 2 }));
  }

  // columns
  for (let x = -33; x <= 27; x += 6) for (const z of [-2.55, 2.55]) addColumn(x, z);
  // column blade signs
  for (const cx of [-27, -15, -3, 9, 21]) for (const cz of [-2.55, 2.55]) {
    const s = cz < 0 ? 1 : -1;
    bp.box(MAT.blackPlastic, 1.16, 0.26, 0.025, cx, -2.95, cz + s * 0.27);
    addSignPlaneSafe(SIG.platformTimes, 1.13, 0.235, cx, -2.95, cz + s * 0.27 + s * 0.015, s > 0 ? 0 : Math.PI);
    bp.box(MAT.steelDark, 0.04, 0.04, 0.12, cx - 0.42, -2.95, cz + s * 0.2);
    bp.box(MAT.steelDark, 0.04, 0.04, 0.12, cx + 0.42, -2.95, cz + s * 0.2);
  }

  // ceiling lights (one flickering uses dedicated material)
  worldRef.tubeFlick = MAT.tubeCool.clone();
  const fix = [
    [-34, MAT.tubeCool], [-26, MAT.tubeDead], [-18, MAT.tubeWarm], [-10, worldRef.tubeFlick], [-2, MAT.tubeLit],
    [4.2, MAT.tubeCool], [10.4, MAT.tubeLit], [16.2, MAT.tubeWarm], [22, MAT.tubeCool], [27.4, MAT.tubeCool],
  ];
  for (const [fx, fm] of fix) addFluorFixture(bp, bn, fx, -1.6, 0, 1.65, 0, fm, true);
  // extra dangling dead tube near x=-14
  addFluorFixture(bp, bn, -14.6, -1.9, 0.0, 1.2, 0.06, MAT.tubeDead, true);

  // hanging directional boards facing +X (readable coming down the stairs)
  addPlatformBoard(21.2, -2.15, 0);
  addPlatformBoard(-7.5, -2.18, 0);
  addPlatformBoard(-29.0, -2.18, 0);

  // countdown screens (faces +X, toward arriving passengers)
  const addCountdown = (sx, sy, inHall) => {
    bp.box(MAT.blackPlastic, 0.1, 0.8, 2.76, sx - 0.07, sy, 0);
    signPlane(SIG._countdownMat, 2.58, 0.645, sx, sy, 0, Math.PI / 2);
    if (!inHall) for (const rz of [-0.95, 0.95]) bp.cyl(MAT.steelDark, 0.015, 0.015, 0.66, 6, sx - 0.055, sy + 0.71, rz);
  };
  addCountdown(15.6, -2.26, false);
  addCountdown(-12.2, -2.26, false);
  addCountdown(50.17, 3.42, true);

  // platform edge signs & safety placards
  for (const sx of [18.5, 25.2]) {
    bp.cyl(MAT.paintedBlack, 0.025, 0.025, 0.85, 6, sx, -2.46, -2.9);
    addSignPlaneSafe(SIG.standHere, 0.8, 0.185, sx, -2.02, -2.88, Math.PI / 2);
  }

  // benches
  addBench(-13.8, 1.62, 0, 2.0, y0); addColBox(-14.95, -12.65, 1.25, 2.05);
  addBench(3.1, 1.72, 0, 1.9, y0); addColBox(1.95, 4.25, 1.35, 2.15);
  addBench(-6.6, -1.72, Math.PI, 1.9, y0); addColBox(-7.75, -5.45, -2.15, -1.35);
  addBench(-26.2, -1.72, Math.PI, 1.9, y0); addColBox(-27.35, -25.05, -2.15, -1.35);
  addBench(9.9, 1.72, 0, 1.9, y0); addColBox(8.75, 11.05, 1.35, 2.15);

  // trash cans
  addTrashCan(27.35, 3.12, 0.7, y0); addColCircle(27.35, 3.12, 0.36);
  addTrashCan(-17.9, 3.12, 0.9, y0); addColCircle(-17.9, 3.12, 0.36);
  addTrashCan(-31.1, -3.15, 0.55, y0); addColCircle(-31.1, -3.15, 0.36);
  addTrashCan(1.4, -3.15, 0.65, y0); addColCircle(1.4, -3.15, 0.36);

  // wet floor sign + mop bucket around the ceiling leak
  addWetFloorSign(-5.1, 0.15, 0.35, y0); addColCircle(-5.1, 0.15, 0.25);
  addMopBucket(-7.9, 2.0, 0.5, y0); addColCircle(-7.9, 2.0, 0.34);
  // puddle
  const pud = new THREE.Mesh(new THREE.CircleGeometry(1, 28), MAT.puddle);
  pud.rotation.x = -Math.PI / 2; pud.scale.set(1.55, 0.62, 1); pud.position.set(-6.55, y0 + 0.012, 1.0); scene.add(pud);
  const pud2 = new THREE.Mesh(new THREE.CircleGeometry(1, 24), MAT.puddle);
  pud2.rotation.x = -Math.PI / 2; pud2.scale.set(0.9, 0.42, 1); pud2.position.set(28.1, y0 + 0.012, -1.5); scene.add(pud2);
  addFloorDecal(decalMat('grime', 0.75), 5.0, 3.4, 6.0, y0 + 0.006, 0.2, 0.4);
  addFloorDecal(decalMat('gum', 0.85), 6.0, 6.0, -4, y0 + 0.006, 0.8, 0.2);
  addFloorDecal(decalMat('gum', 0.7), 5.5, 5.5, -22, y0 + 0.006, -0.6, 1.3);
  addFloorDecal(decalMat('grime', 0.6), 4.4, 4.0, 22, y0 + 0.006, 1.2, 1.0);
  addFloorDecal(decalMat('wet', 0.8), 3.0, 3.0, 27.4, y0 + 0.008, -0.8, 0.6);

  // platform clutter: papers, cups, can, bag
  addNewsplane(-12.9, y0 + 0.004, 1.7, 0.25, 1);
  addNewsplane(5.2, y0 + 0.004, 0.6, -0.6, 0);
  addCoffeeCup(-13.2, y0 + 0.455, 1.76, 0);
  addCoffeeCup(-15.4, y0 + 0.004, 0.4, 0);
  addSodaCan(-4.7, y0 + 0.0, -0.9, 0.3);
  addSodaCan(18.8, y0 + 0.0, 2.6, 1.7);
  addFallenCup(-19.2, y0, 0.9, 0.5);
  addFallenCup(24.0, y0, 2.4, 2.2);
  for (const [px, pz, pr] of [[-11.6, 0.5, 0.08], [7.9, 2.7, 0.06], [-24.4, 0.2, 0.09], [20.2, -1.8, 0.07], [-2.4, 2.3, 0.065]]) {
    bn.sphere(MAT.paper, pr, px, y0 + pr * 0.7, pz, { sy: 0.72, ws: 6, hs: 5 });
  }
  // abandoned paper bag / plastic bag near bench
  bn.sphere(sm(0xd8d5cd, 0.7, 0, 0.3), 0.14, 2.1, y0 + 0.13, 2.9, { sy: 1.05, sx: 0.85, ws: 8, hs: 6 });
  bp.box(sm(0xc7c2b6, 0.8, 0, 0.2), 0.26, 0.3, 0.1, 2.12, y0 + 0.15, 2.9, { rz: 0.1 });

  // fans on columns
  addWallFan(9, -3.55, -2.31, 0, 2.6);
  addWallFan(-15, -3.55, 2.31, Math.PI, 2.3);
  addWallFan(21, -3.55, 2.31, Math.PI, 2.5);

  // keep-out corners at end walls (invisible safety)
  addColBox(-38, -37.6, -4.2, 4.2);
}

function addSignPlaneSafe(mat, w, h, x, y, z, ry) {
  const m = signPlane(mat, w, h, x, y, z, ry);
  m.castShadow = false; return m;
}

function addPlatformBoard(x, y, z) {
  const bp = B.props;
  bp.box(MAT.blackPlastic, 0.1, 0.56, 5.72, x, y, z);
  addSignPlaneSafe(SIG.dirDowntown, 2.72, 0.4, x + 0.054, y, z + 1.4, Math.PI / 2);
  addSignPlaneSafe(SIG.dirUptown, 2.72, 0.4, x + 0.054, y, z - 1.4, Math.PI / 2);
  for (const rz of [-2.1, 2.1]) bp.cyl(MAT.steelDark, 0.02, 0.02, 0.45, 6, x, y + 0.5, z + rz);
  bp.box(MAT.brass, 0.12, 0.03, 5.74, x, y - 0.3, z);
}

/* ---------------------------------------------------------------------------
   MEMENTOS
   --------------------------------------------------------------------------- */
function buildMementos() {
  // 1. Toy taxi in the hall (near bench / booth)
  const cab = new THREE.Group();
  const yel = sm(0xe4ae1c, 0.35, 0.25, 0.9);
  const b1 = Mesh3(yel, new THREE.BoxGeometry(0.2, 0.065, 0.4)); b1.position.y = 0.085; cab.add(b1);
  const b2 = Mesh3(yel, new THREE.BoxGeometry(0.17, 0.055, 0.2)); b2.position.set(0, 0.14, -0.02); cab.add(b2);
  const w1 = Mesh3(MAT.darkGlass, new THREE.BoxGeometry(0.172, 0.036, 0.15)); w1.position.set(0, 0.142, -0.02); cab.add(w1);
  const sign = Mesh3(sm(0x111111, 0.5, 0), new THREE.BoxGeometry(0.08, 0.025, 0.04)); sign.position.set(0, 0.178, -0.02); cab.add(sign);
  for (const [wx, wz] of [[-0.1, 0.12], [0.1, 0.12], [-0.1, -0.13], [0.1, -0.13]]) { const wg = Mesh3(MAT.rubber, new THREE.CylinderGeometry(0.033, 0.033, 0.025, 10).rotateZ(Math.PI / 2)); wg.position.set(wx, 0.035, wz); cab.add(wg); }
  cab.position.set(65.95, 0.0, 7.82); cab.rotation.y = 0.7; scene.add(cab);
  addMementoGlint(65.95, 0.3, 7.82);
  worldRef.mementoDefs.push({ id: 'toycab', label: '拾起 · 玩具出租车', sub: '有人把孩子最爱的车落在了长椅边', x: 65.95, z: 7.82, y: 0.35, radius: 1.5, group: cab, glint: worldRef._lastGlint, toast: '失物招领 1/3 · 玩具出租车 —— 后座还放着半块没吃完的糖。' });

  // 2. Paperback on paid-hall bench
  const cv = mkCanvas(300, 430), cx = cv.getContext('2d');
  cx.fillStyle = '#113b52'; cx.fillRect(0, 0, 300, 430);
  cx.fillStyle = '#0b2233'; cx.fillRect(0, 0, 300, 170);
  cx.fillStyle = '#f2c078'; cx.beginPath(); cx.arc(150, 84, 44, 0, 6.3); cx.fill(); cx.fillStyle = '#113b52'; cx.beginPath(); cx.arc(132, 74, 38, 0, 6.3); cx.fill();
  cx.fillStyle = '#e9c687'; for (let i = 0; i < 12; i++) cx.fillRect(150 + (i % 4) * 14, 100 + Math.floor(i / 4) * 16 + (i % 2) * 5, 8, 14);
  cx.fillStyle = '#f6ecd6'; cx.font = `700 56px ${SERIF}`; cx.textAlign = 'center'; cx.fillText('THE GREAT', 150, 248); cx.fillText('GATSBY', 150, 306);
  cx.fillStyle = '#f2c078'; cx.font = `500 21px ${MONO}`; cx.fillText('F. SCOTT FITZGERALD', 150, 356); cx.fillStyle = '#a8c3d4'; cx.font = `italic 500 17px ${SERIF}`; cx.fillText('“So we beat on…”', 150, 396);
  addGrime(cx, 300, 430, { seed: 16, drips: 0, blotches: 4, edges: 0.35, dripAlpha: 0.25 });
  const bookMat = new THREE.MeshStandardMaterial({ map: canvasTex(cv, { srgb: true }), roughness: 0.7, metalness: 0, envMapIntensity: 0.35 });
  const bk = new THREE.Group();
  const cover = Mesh3(bookMat, new THREE.BoxGeometry(0.145, 0.024, 0.21)); bk.add(cover);
  const pages = Mesh3(sm(0xe8e0cc, 0.9, 0, 0.2), new THREE.BoxGeometry(0.14, 0.018, 0.2)); pages.position.set(0.004, 0.002, 0.004); bk.add(pages);
  // book lies face-up on the seat
  cover.rotation.x = 0; cover.rotation.y = 0; cover.rotation.z = 0; cover.rotation.x = -Math.PI / 2; cover.position.y = 0.013;
  pages.rotation.x = -Math.PI / 2; pages.position.y = 0.026;
  // re-add a top cover plane to show artwork
  const topCover = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.21), bookMat); topCover.rotation.x = -Math.PI / 2; topCover.position.y = 0.031; bk.add(topCover);
  bk.position.set(48.07, 0.48, -6.42); bk.rotation.y = 0.25; scene.add(bk);
  addMementoGlint(48.07, 0.75, -6.42);
  worldRef.mementoDefs.push({ id: 'book', label: '拾起 · 旧平装书', sub: '《了不起的盖茨比》—— 夹着一张回程票根', x: 48.07, z: -6.42, y: 0.55, radius: 1.5, group: bk, glint: worldRef._lastGlint, toast: '失物招领 2/3 · 旧平装书 —— 扉页写着：“给每一个错过末班车的人。”' });

  // 3. Red umbrella leaning on platform bench
  const um = new THREE.Group();
  const red = sm(0xb42a24, 0.42, 0.05, 0.6);
  const body = Mesh3(red, new THREE.CylinderGeometry(0.036, 0.02, 0.74, 10)); body.position.y = 0.43; um.add(body);
  const fold = Mesh3(sm(0x8f1e1b, 0.5, 0.05, 0.5), new THREE.ConeGeometry(0.05, 0.12, 10)); fold.position.y = 0.84; um.add(fold);
  const strap = Mesh3(sm(0x1c1c1c, 0.7, 0.05), new THREE.CylinderGeometry(0.041, 0.041, 0.028, 10)); strap.position.y = 0.47; um.add(strap);
  const shaft = Mesh3(MAT.chrome, new THREE.CylinderGeometry(0.008, 0.008, 0.18, 8)); shaft.position.y = 0.95; um.add(shaft);
  const handle = Mesh3(sm(0x5c3b22, 0.45, 0.05, 0.6), new THREE.TorusGeometry(0.055, 0.017, 8, 14, Math.PI * 1.15)); handle.position.set(0.055, 1.02, 0); handle.rotation.z = -0.25; um.add(handle);
  um.position.set(-12.5, -5.6, 1.33); um.rotation.z = -0.22; um.rotation.x = 0.1; scene.add(um);
  addMementoGlint(-12.35, -4.75, 1.33);
  worldRef.mementoDefs.push({ id: 'umbrella', label: '拾起 · 红伞', sub: '靠在站台长椅旁，伞面还带着雨水', x: -12.5, z: 1.33, y: -5.2, radius: 1.5, group: um, glint: worldRef._lastGlint, toast: '失物招领 3/3 · 红伞 —— 伞柄上缠着一根长长的黑发，有人走得很急。' });
}
function addMementoGlint(x, y, z) {
  const mat = new THREE.SpriteMaterial({ map: TEX.softDisc, color: 0xffd9a0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const s = new THREE.Sprite(mat); s.position.set(x, y, z); s.scale.set(0.34, 0.34, 1); s.userData.baseY = y; s.userData.phase = Math.random() * 6; scene.add(s);
  worldRef._lastGlint = s; ATMO.glints = ATMO.glints || []; ATMO.glints.push(s);
}

/* ---------------------------------------------------------------------------
   ATMOSPHERE — dust, steam, rain, drip rings, paper in train wind
   --------------------------------------------------------------------------- */
function steamShaderMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    uniforms: { uTime: { value: 0 }, uMap: { value: TEX.softDisc }, uPixel: { value: 800 }, uOpacity: { value: 1 }, uWind: { value: new THREE.Vector2(0, 0) }, uTint: { value: new THREE.Color(0xc8d4e0) } },
    vertexShader: `
      uniform float uTime; uniform float uPixel;
      attribute vec3 aOrigin; attribute vec4 aParams; attribute vec2 aRiseWind;
      varying float vAlpha;
      void main(){
        float phase = fract(aParams.x + uTime * aParams.y);
        vec3 p = aOrigin;
        float sp = aParams.z;
        p.x += sin(phase*6.283 + aParams.x*23.0 + uTime*0.55)*sp*(0.25+phase) + aRiseWind.y*phase*phase;
        p.z += cos(phase*5.3 + aParams.x*13.0 + uTime*0.4)*sp*(0.25+phase);
        p.y += aRiseWind.x * phase;
        vAlpha = smoothstep(0.0,0.1,phase)*(1.0-smoothstep(0.55,1.0,phase));
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(230.0, aParams.w*(0.55+phase*1.9)*uPixel / max(0.6,-mv.z));
      }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform float uOpacity; uniform vec3 uTint;
      varying float vAlpha;
      void main(){
        vec4 t = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(uTint, t.a * vAlpha * uOpacity);
      }`
  });
}

function buildAtmosphere() {
  // ---- dust motes in hall & platform
  const addDust = (count, xr, yr, zr, size, opacity) => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { pos[i * 3] = rr(xr[0], xr[1]); pos[i * 3 + 1] = rr(yr[0], yr[1]); pos[i * 3 + 2] = rr(zr[0], zr[1]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ size, map: TEX.softDisc, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe8cc, sizeAttenuation: true });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); ATMO.dust.push({ pts, pos, count, phase: Math.random() * 9 });
  };
  addDust(420, [50.5, 71.5], [0.2, 4.3], [-8.5, 8.5], 0.022, 0.42);
  addDust(460, [-37, 29], [-5.2, -1.5], [-3.8, 3.8], 0.024, 0.4);
  addDust(140, [30, 42], [-5.4, 3.2], [-2.4, 2.4], 0.02, 0.32);

  // ---- steam
  const N = 224;
  const aOrigin = new Float32Array(N * 3), aParams = new Float32Array(N * 4), aRiseWind = new Float32Array(N * 2), pos = new Float32Array(N * 3);
  let i = 0;
  const emit = (n, fn) => { for (let k = 0; k < n && i < N; k++, i++) { const d = fn(); aOrigin[i * 3] = d.o[0]; aOrigin[i * 3 + 1] = d.o[1]; aOrigin[i * 3 + 2] = d.o[2]; aParams[i * 4] = Math.random(); aParams[i * 4 + 1] = d.speed; aParams[i * 4 + 2] = d.spread; aParams[i * 4 + 3] = d.size; aRiseWind[i * 2] = d.rise; aRiseWind[i * 2 + 1] = d.wind; pos[i * 3] = d.o[0]; pos[i * 3 + 1] = d.o[1]; pos[i * 3 + 2] = d.o[2]; } };
  emit(46, () => ({ o: [87.8 + rr(-0.38, 0.38), 4.48, 5.2 + rr(-0.4, 0.4)], speed: rr(0.055, 0.095), spread: rr(0.14, 0.34), size: rr(0.65, 1.05), rise: rr(2.4, 3.9), wind: rr(-0.55, 0.25) }));
  emit(18, () => ({ o: [86.0 + rr(-0.26, 0.26), 4.46, -5.6 + rr(-0.26, 0.26)], speed: rr(0.05, 0.09), spread: rr(0.12, 0.28), size: rr(0.6, 0.95), rise: rr(2.2, 3.6), wind: rr(-0.4, 0.3) }));
  emit(30, () => ({ o: [rr(58.3, 60.5), 1.92 + rr(0, 0.2), -8.15 + rr(-0.15, 0.15)], speed: rr(0.14, 0.26), spread: rr(0.1, 0.24), size: rr(0.22, 0.4), rise: rr(0.8, 1.4), wind: rr(-0.08, 0.12) }));
  emit(28, () => ({ o: [-27 + rr(-0.7, 0.7), -6.35, -5.45 + rr(-0.35, 0.35)], speed: rr(0.07, 0.12), spread: rr(0.3, 0.6), size: rr(1.1, 1.8), rise: rr(3.0, 4.1), wind: rr(0.3, 0.8) }));
  emit(22, () => ({ o: [-36.5 + rr(-0.4, 0.4), -6.4, -5.65 + rr(-0.3, 0.3)], speed: rr(0.07, 0.11), spread: rr(0.3, 0.55), size: rr(1.0, 1.7), rise: rr(2.8, 3.8), wind: rr(0.8, 1.5) }));
  while (i < N) { emit(1, () => ({ o: [58.4 + rr(-0.2, 0.2), 1.14, -8.2 + rr(-0.15, 0.15)], speed: rr(0.2, 0.3), spread: rr(0.08, 0.18), size: rr(0.16, 0.28), rise: rr(0.6, 1.0), wind: rr(-0.05, 0.06) })); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aOrigin', new THREE.BufferAttribute(aOrigin, 3)); g.setAttribute('aParams', new THREE.BufferAttribute(aParams, 4)); g.setAttribute('aRiseWind', new THREE.BufferAttribute(aRiseWind, 2));
  const steamMat = steamShaderMaterial(); steamMat.uniforms.uOpacity.value = 0.5;
  const steam = new THREE.Points(g, steamMat); steam.frustumCulled = false; steam.renderOrder = 6; scene.add(steam);
  ATMO.steam = { mat: steamMat, pts: steam };

  // ---- drip rings at the platform leak
  const rx = -6.55, rz = 1.0, ry = -5.586;
  for (let k = 0; k < 3; k++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.068, 26), new THREE.MeshBasicMaterial({ color: 0xcfe2f5, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(rx, ry, rz); m.renderOrder = 4; scene.add(m);
    ATMO.rings.push({ mesh: m, phase: k / 3 });
  }
  // falling droplet
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8ecff, transparent: true, opacity: 0.85 }));
  drop.position.set(rx, -2.2, rz); scene.add(drop); ATMO.drop = { mesh: drop, t: 0 };

  // ---- low mist sheets above platform floor
  const mistMat = new THREE.MeshBasicMaterial({ color: 0x9db6c9, transparent: true, opacity: 0.045, depthWrite: false, map: TEX.softDisc, blending: THREE.AdditiveBlending });
  for (const [mx, mz, mw, md] of [[-18, 0.5, 16, 5], [8, -0.4, 14, 5], [22, 1.2, 9, 4]]) {
    const mm = new THREE.Mesh(new THREE.PlaneGeometry(mw, md), mistMat); mm.rotation.x = -Math.PI / 2; mm.position.set(mx, -5.48, mz); mm.renderOrder = 3; scene.add(mm);
  }

  // ---- newspapers that lift in the train wind
  for (const [px, pz, kind, seed] of [[-1.5, -3.2, 0, 1], [8.6, -3.4, 1, 2], [16.4, -2.9, 0, 3], [21.5, -3.3, 1, 4], [-12.5, -3.3, 0, 5]]) {
    const mat = new THREE.MeshStandardMaterial({ map: SIG._papers[kind].map, roughness: 0.86, metalness: 0, emissive: 0xffffff, emissiveMap: SIG._papers[kind].map, emissiveIntensity: 0.05, envMapIntensity: 0.25, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.33), mat); m.position.set(px, -5.586, pz); m.rotation.x = -Math.PI / 2; m.rotation.z = seed * 1.1; m.castShadow = false; scene.add(m);
    ATMO.papers.push({ mesh: m, x: px, z: pz, y: -5.586, seed, kind });
  }

  // ---- a rat that patrols the far end of the platform
  const rat = new THREE.Group();
  const rb = Mesh3(sm(0x2c2824, 0.8, 0.05, 0.35), new THREE.SphereGeometry(0.075, 10, 7)); rb.scale.set(1.5, 0.75, 0.8); rb.position.y = 0.05; rat.add(rb);
  const rh = Mesh3(sm(0x2c2824, 0.8, 0.05, 0.35), new THREE.SphereGeometry(0.045, 8, 6)); rh.position.set(0.11, 0.068, 0); rat.add(rh);
  const re1 = Mesh3(sm(0x8a6a58, 0.75, 0, 0.3), new THREE.SphereGeometry(0.024, 6, 5)); re1.position.set(0.09, 0.11, -0.025); rat.add(re1);
  const re2 = re1.clone(); re2.position.z = 0.025; rat.add(re2);
  const tail = Mesh3(sm(0x8f7160, 0.75, 0, 0.3), new THREE.CylinderGeometry(0.007, 0.015, 0.24, 6)); tail.rotation.z = Math.PI / 2 - 0.25; tail.position.set(-0.18, 0.035, 0.03); rat.add(tail);
  rat.position.set(-29, -5.6, 3.55); scene.add(rat);
  ATMO.rats.push({ group: rat, x: -29, z: 3.55, dir: 1, speed: 1.15, pause: 0, baseY: -5.6 });
}

/* ---------------------------------------------------------------------------
   LIGHTS
   --------------------------------------------------------------------------- */
function buildLights() {
  const L = worldRef.lights;
  const hemi = new THREE.HemisphereLight(0xa3bfdf, 0x34281c, 0.72); scene.add(hemi); L.hemi = hemi;
  const amb = new THREE.AmbientLight(0x66748a, 0.44); scene.add(amb); L.amb = amb;

  const P = (key, color, intensity, dist, x, y, z, optional = false) => {
    const l = new THREE.PointLight(color, intensity, dist, 2);
    l.position.set(x, y, z); scene.add(l); L[key] = l; if (optional) worldRef.optionalLights.push(l); return l;
  };
  // unpaid hall
  P('hall1', 0xdbe8ff, 42, 19, 57.4, 3.86, 0.8);
  P('hall2', 0xffe4bd, 38, 18, 63.2, 3.86, -0.8);
  P('hall3', 0xd6e4ff, 32, 16, 68.4, 3.86, 1.0, true);
  P('kioskWarm', 0xffb062, 5.5, 6.5, 58.3, 2.35, -6.7);
  P('boothWarm', 0xffd9a2, 2.2, 4.0, 61.55, 2.2, 7.45);
  // paid hall
  P('paid1', 0xffe7c8, 46, 18, 45.8, 3.7, 0.4);
  // stairs
  P('stair', 0xffd8ac, 8.5, 10, 36.0, 0.25, 0);
  // platform
  P('plat1', 0xffe0b6, 54, 20, -28.5, -1.9, 0.2);
  P('plat2', 0xd7e7ff, 58, 20, -13.0, -1.9, 0.2);
  P('plat3', 0xffdfb8, 52, 21, 4.2, -1.9, 0.0);
  P('plat4', 0xd7e7ff, 54, 20, 20.5, -1.9, 0.2);
  P('platW', 0xffd9b0, 17, 11, -23.5, -2.2, 2.8, true);
  P('platE', 0xd9e6ff, 17, 11, 25.0, -2.2, -2.8, true);
  // tunnels / tracks
  P('tunnelRed', 0xff2e1f, 9, 8, -36.3, -4.25, -6.55);
  P('tunnelCool', 0x9fc6ff, 16, 14, -50, -3.2, -5.65, true);
  // street
  P('streetBlue', 0x7faefc, 48, 28, 96.5, 7.2, 0);
  P('streetWarm', 0xffbd76, 26, 14, 89.2, 4.85, 0.5, true);
  P('streetStep', 0xffd2a0, 8, 8, 80.2, 4.75, 0.0, true);

  // spots
  const mkSpot = (key, color, intensity, dist, pos, target, angle, penumbra, shadow, optional = false) => {
    const s = new THREE.SpotLight(color, intensity, dist, angle, penumbra, 2);
    s.position.set(...pos); s.target.position.set(...target); scene.add(s); scene.add(s.target);
    if (shadow) {
      s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.camera.near = 0.4; s.shadow.camera.far = dist; s.shadow.bias = -0.0008; s.shadow.normalBias = 0.025;
    }
    L[key] = s; if (optional) worldRef.optionalLights.push(s); return s;
  };
  mkSpot('hallSpot', 0xe8f1ff, 34, 16, [56.2, 4.2, 0.8], [56.2, 0, 0.8], 1.0, 0.8, true);
  mkSpot('platSpot', 0xfff0da, 200, 15, [2.6, -1.36, 0], [2.6, -5.6, 0], 0.98, 0.75, true);

  // registration for flicker
  worldRef.flicker.push({ mat: MAT.tubeLit, base: MAT.tubeLit.emissiveIntensity, light: L.hall2, baseI: L.hall2.intensity, type: 'buzz', seed: 1.7 });
  if (worldRef.tubeFlick) worldRef.flicker.push({ mat: worldRef.tubeFlick, base: worldRef.tubeFlick.emissiveIntensity, light: L.plat2, baseI: L.plat2.intensity, type: 'flicker', seed: 4.2 });
}

/* ---------------------------------------------------------------------------
   Atmosphere update
   --------------------------------------------------------------------------- */
function updateAtmosphere(dt, t) {
  // dust
  for (const d of ATMO.dust) {
    const p = d.pts.geometry.attributes.position;
    for (let i = 0; i < d.count; i++) {
      const b = d.pos;
      p.array[i * 3] = b[i * 3] + Math.sin(t * 0.13 + i * 1.7 + d.phase) * 0.35;
      p.array[i * 3 + 1] = b[i * 3 + 1] + Math.sin(t * 0.21 + i * 0.61 + d.phase) * 0.22;
      p.array[i * 3 + 2] = b[i * 3 + 2] + Math.cos(t * 0.11 + i * 2.3) * 0.35;
    }
    p.needsUpdate = true;
  }
  // steam uniforms
  if (ATMO.steam) {
    ATMO.steam.mat.uniforms.uTime.value = t;
    ATMO.steam.mat.uniforms.uPixel.value = renderer.domElement.height * 0.5 * camera.projectionMatrix.elements[5] * 0.5;
    ATMO.steam.mat.uniforms.uWind.value.set(0.0, ATMO.wind * 0.6);
  }
  // drip rings + droplet
  for (const r of ATMO.rings) {
    const ph = mod(t * 0.42 + r.phase, 1);
    r.mesh.scale.setScalar(0.3 + ph * 3.6); r.mesh.material.opacity = (1 - ph) * smoothstep(0, 0.08, ph) * 0.5;
  }
  if (ATMO.drop) {
    const cyc = mod(t * 0.42, 1), fallStart = 0.82;
    if (cyc > fallStart) { const k = (cyc - fallStart) / (1 - fallStart); ATMO.drop.mesh.position.y = lerp(-2.35, -5.57, k * k); ATMO.drop.mesh.visible = true; }
    else ATMO.drop.mesh.visible = false;
  }
  // fans
  for (const f of ATMO.fans) { f.blades.rotation.z += f.speed * dt * (0.75 + 0.25 * Math.sin(t * 0.7 + f.baseY)); f.group.rotation.y = f.baseY + Math.sin(t * 0.33 + f.baseY) * 0.32; }
  // papers in wind
  const w = ATMO.wind;
  for (const p of ATMO.papers) {
    const s = p.seed, ph = t * (2.2 + s * 0.3) + s;
    if (w > 0.03) {
      const lift = clamp(w, 0, 1);
      p.mesh.position.set(p.x + Math.sin(ph * 1.3) * 0.7 * lift, p.y + 0.03 + lift * (0.35 + 1.6 * Math.abs(Math.sin(ph * 0.8 + s))), p.z + 0.55 * lift + Math.cos(ph) * 0.45 * lift);
      p.mesh.rotation.set(-Math.PI / 2 + Math.sin(ph * 2.1) * 1.9 * lift, Math.cos(ph * 1.4) * 1.4 * lift, s + ph * 0.8 * lift);
    } else {
      p.mesh.position.set(p.x, p.y + Math.sin(t * 0.7 + s) * 0.004, p.z);
      p.mesh.rotation.set(-Math.PI / 2, 0, s * 1.1);
    }
  }
  // glints
  if (ATMO.glints) for (const g of ATMO.glints) { if (g.visible) { g.material.opacity = 0.35 + 0.3 * Math.sin(t * 2.2 + g.userData.phase); g.position.y = g.userData.baseY + Math.sin(t * 1.1 + g.userData.phase) * 0.03; } }
  // rats
  for (const r of ATMO.rats) {
    const dPlayer = Math.hypot(camera.position.x - r.x, camera.position.z - r.z);
    if (dPlayer < 3.6) r.dir = camera.position.x > r.x ? -1 : 1;
    if (r.pause > 0) { r.pause -= dt; }
    else {
      const sp = (dPlayer < 5 ? 2.6 : r.speed) * dt;
      r.x += r.dir * sp;
      if (r.x < -36.2) { r.x = -36.2; r.dir = 1; r.pause = rr(0.4, 1.4); }
      if (r.x > -22.8) { r.x = -22.8; r.dir = -1; r.pause = rr(0.6, 2.2); }
      if (Math.random() < dt * 0.15) r.pause = rr(0.3, 1.1);
    }
    r.group.position.set(r.x, r.baseY + 0.004 + Math.abs(Math.sin(t * 19)) * 0.008, r.z);
    r.group.rotation.y = r.dir > 0 ? 0 : Math.PI;
  }
  // rain
  if (STREET.drops) {
    const arr = STREET.drops.geometry.attributes.position.array, data = STREET.dropData;
    for (let i = 0; i < data.length / 4; i++) {
      data[i * 4 + 1] -= data[i * 4 + 3] * dt;
      data[i * 4] -= dt * 0.55;
      if (data[i * 4 + 1] < 4.3) { data[i * 4 + 1] = 4.6 + Math.random() * 11; data[i * 4] = 73 + Math.random() * 26; }
      const x = data[i * 4], y = data[i * 4 + 1], z = data[i * 4 + 2], len = 0.38 + (data[i * 4 + 3] % 1) * 0.4;
      arr[i * 6] = x; arr[i * 6 + 1] = y; arr[i * 6 + 2] = z; arr[i * 6 + 3] = x - 0.045; arr[i * 6 + 4] = y - len; arr[i * 6 + 5] = z - 0.025;
    }
    STREET.drops.geometry.attributes.position.needsUpdate = true;
  }
  // ticker scroll (canvas texture offset)
  if (STREET.ticker) { STREET.ticker.tex.offset.x = mod(t * 0.035, 1); }
}

/* ---------------------------------------------------------------------------
   ROOT build
   --------------------------------------------------------------------------- */
function buildWorld() {
  if (!SIG) SIG = buildSignLibrary();
  B.struct = new Batch('structure'); B.props = new Batch('props'); B.noShadow = new Batch('noShadow');
  buildHall();
  buildStairwell();
  buildStreet();
  buildPlatform();
  buildTrack(-5.65, -38, 30, 24, 0);
  buildTrack(5.65, -38, 30, 24, 0);
  // east continuations of both tracks, vanishing under the mezzanine
  buildTrack(-5.65, 30, 112, 0, 24);
  buildTrack(5.65, 30, 122, 0, 24);
  buildTunnel(-5.65, 330, -38, -1);
  buildTunnel(5.65, 120, -38, -1);
  buildTunnel(-5.65, 88, 30, 1);
  buildTunnel(5.65, 98, 30, 1);
  // west portal headers above tunnel mouths on platform end wall
  for (const tz of [-6.02, 6.02]) {
    B.struct.plane(MAT.wallPlat, 3.68, 0.72, -38, -1.61, tz, { ry: Math.PI / 2, uRep: 3.68 / 1.2, vRep: 0.72 / 1.2 });
  }
  // visible brackets on west portal mouths
  for (const sgn of [-1, 1]) {
    B.props.box(MAT.paintedGreen, 0.3, 4.95, 0.34, -37.9, -4.46, sgn * 3.92);
    B.props.box(MAT.paintedGreen, 0.3, 0.4, 4.1, -37.9, -1.99, sgn * 6.02);
  }
  // east portal framing at x=30 (under the stairs / mezzanine)
  for (const sgn of [-1, 1]) {
    // return walls sealing the platform corners beside the stair mouth
    const zc = sgn * (2.6 + 0.8);
    tileWall(B.struct, MAT.wallPlat, 30.02, zc, -5.6, -1.25, 1.6, -Math.PI / 2, { wain: 1.15, repU: 1.2, repV: 1.2 });
    B.props.box(MAT.paintedGreen, 0.3, 4.95, 0.34, 30.04, -4.46, sgn * 4.12);
    B.props.box(MAT.paintedGreen, 0.3, 0.4, 4.1, 30.04, -1.99, sgn * 6.02);
    B.struct.plane(MAT.wallPlat, 3.68, 0.72, 30.05, -1.61, sgn * 6.02, { ry: -Math.PI / 2, uRep: 3.68 / 1.2, vRep: 0.72 / 1.2 });
  }
  // portal warning lights
  addSignal(-36.6, -4.35, -7.35, Math.PI / 2, MAT.signalRed);
  addSignal(-37.3, -4.35, 7.35, Math.PI / 2, MAT.signalGreen);
  addSignal(29.2, -4.35, 7.35, -Math.PI / 2, MAT.signalRed);
  addSignal(29.2, -4.35, -7.35, -Math.PI / 2, MAT.signalGreen);
  B.struct.build(scene, { cast: false, receive: true, name: 'static-architecture' });
  B.props.build(scene, { cast: true, receive: true, name: 'static-props' });
  B.noShadow.build(scene, { cast: false, receive: false, name: 'emissive-and-detail' });
  buildMementos();
  buildAtmosphere();
  buildLights();
}
