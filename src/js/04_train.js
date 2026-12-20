/* ============================================================================
   3. Rolling stock — R142-inspired stainless five-car... here four-car set
   Built at local coordinates: x=0 is the cab nose (faces -X), z=0 is track centre.
   ========================================================================== */
const LC = []; // local car centres
for (let i = 0; i < DIM.train.cars; i++) LC.push(DIM.train.carLen / 2 + i * (DIM.train.carLen + DIM.train.gap));

function archRoofGeo(len, halfW, rise, baseY, cx) {
  const segZ = 10, segX = 2, pos = [], uv = [], idx = [];
  for (let ix = 0; ix <= segX; ix++) {
    const px = cx - len / 2 + ix * len / segX;
    for (let iz = 0; iz <= segZ; iz++) {
      const t = iz / segZ * 2 - 1, z = t * halfW, y = baseY + rise * Math.sqrt(Math.max(0, 1 - t * t));
      pos.push(px, y, z); uv.push(ix / segX * len / 3, iz / segZ);
    }
  }
  for (let ix = 0; ix < segX; ix++) for (let iz = 0; iz < segZ; iz++) {
    const a = ix * (segZ + 1) + iz, b = (ix + 1) * (segZ + 1) + iz, c = ix * (segZ + 1) + iz + 1, d = (ix + 1) * (segZ + 1) + iz + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function canvasMat(w, h, draw, { emissive = 0.9, rough = 0.4, transparent = false, basic = false } = {}) {
  const c = mkCanvas(w, h), x = c.getContext('2d'); draw(x, w, h);
  const t = canvasTex(c, { srgb: true, aniso: 8 });
  if (basic) return new THREE.MeshBasicMaterial({ map: t, transparent, depthWrite: !transparent, toneMapped: false });
  return new THREE.MeshStandardMaterial({ map: t, transparent, roughness: rough, metalness: 0.05, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: emissive, envMapIntensity: 0.5 });
}

function buildTrains() {
  const T = DIM.train, half = T.carLen / 2, floorY = T.floorY, halfW = 1.33;
  const mats = {
    door: stdMat({ map: TEX.steel, color: 0xe6eaee, roughness: 0.2, metalness: 0.95, envMapIntensity: 1.35 }),
    tube: stdMat({ color: 0xffffff, emissive: 0xeaf2ff, emissiveIntensity: 4.4, roughness: 0.35 }),
    roof: stdMat({ map: TEX.steel, color: 0xaeb6be, roughness: 0.32, metalness: 0.9, envMapIntensity: 1.1, side: THREE.DoubleSide }),
    head: stdMat({ color: 0xffffff, emissive: 0xfff1d0, emissiveIntensity: 10, roughness: 0.2 }),
    grab: stdMat({ color: 0xdba81b, roughness: 0.42, metalness: 0.3, envMapIntensity: 0.75 }),
    paper: stdMat({ map: SIG._papers[0].map, roughness: 0.86, envMapIntensity: 0.25 }),
    cup: stdMat({ color: 0xefe9dc, roughness: 0.7, envMapIntensity: 0.35 }),
  };
  const destMat = canvasMat(1100, 190, (x, w, h) => {
    x.fillStyle = '#050505'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ff9d1e'; x.beginPath(); x.arc(86, h / 2, 54, 0, 6.3); x.fill();
    x.fillStyle = '#111'; x.font = `700 78px ${COND}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('2', 86, h / 2 + 4);
    x.fillStyle = '#ffb33a'; x.font = `600 104px ${COND}`; x.textAlign = 'left'; x.fillText('UPTOWN & THE BRONX', 168, h / 2 - 12);
    x.fillStyle = '#ffd27a'; x.font = `500 38px ${MONO}`; x.fillText('WAKEFIELD–241 ST · LOCAL', 172, h / 2 + 56);
    // LED dot mask
    x.fillStyle = 'rgba(0,0,0,0.28)'; for (let yy = 0; yy < h; yy += 4) x.fillRect(0, yy, w, 1.4);
  }, { emissive: 1.35, rough: 0.3 });

  const mkNumDecal = (num, line) => canvasMat(360, 150, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#d8dadd'; x.font = `600 78px ${COND}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(num, 4, 62);
    x.fillStyle = line === '2' ? '#c53024' : '#111'; x.beginPath(); x.arc(268, 54, 46, 0, 6.3); x.fill();
    x.fillStyle = '#fff'; x.font = `700 64px ${COND}`; x.textAlign = 'center'; x.fillText(line, 268, 58);
    x.fillStyle = 'rgba(40,44,48,0.8)'; x.font = `500 19px ${MONO}`; x.fillText('MTA · NYCT', 180, 128);
  }, { emissive: 0.08, rough: 0.35, transparent: true });

  const nums = ['6366', '6367', '6368', '6369'];
  const numMats = nums.map(n => mkNumDecal(n, '2'));

  const hero = new THREE.Group(); hero.name = 'R142-uptown';
  const heroDoors = [];

  // merged leaf geometry (panels in leaf-local coords, x=0 at leaf centre)
  const leafPanels = [];
  const addLB = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); leafPanels.push(g); };
  addLB(0.70, 1.0, 0.045, 0, -5.08, 0);
  addLB(0.70, 0.12, 0.045, 0, -3.66, 0);
  addLB(0.10, 0.86, 0.045, -0.30, -4.15, 0);
  addLB(0.10, 0.86, 0.045, 0.30, -4.15, 0);
  const leafGeoMat = BufferGeometryUtils.mergeGeometries(leafPanels, false);
  const leafGlassGeo = new THREE.BoxGeometry(0.50, 0.84, 0.018); leafGlassGeo.translate(0, -4.15, 0);

  // ---------- per-car builder ----------
  for (let ci = 0; ci < T.cars; ci++) {
    const cx = LC[ci];
    const carGroup = new THREE.Group(); carGroup.name = 'car' + ci; hero.add(carGroup);
    const cb = new Batch('carBody'), cn = new Batch('carEmit'), cg = new Batch('carGlass');

    // side walls
    const fullSeg = [[-7.7, -7.075], [-6.025, -5.4], [-4.0, -3.225], [-1.475, -0.7], [0.7, 1.475], [3.225, 4.0], [5.4, 6.025], [7.075, 7.7]];
    const winSeg = [[-7.075, -6.025], [-3.225, -1.475], [1.475, 3.225], [6.025, 7.075]];
    const doorSeg = [[-5.4, -4.0], [-0.7, 0.7], [4.0, 5.4]];
    const flutedPanels = [[-7.7, -5.4], [-4.0, -0.7], [0.7, 4.0], [5.4, 7.7]];
    for (const sz of [-1, 1]) {
      const zE = sz * 1.294, zI = sz * 1.254, zF = sz * 1.333, zG = sz * 1.30;
      const addExt = (u0, u1, y0, y1) => cb.box(MAT.trainUpper, u1 - u0, y1 - y0, 0.06, cx + (u0 + u1) / 2, (y0 + y1) / 2, zE);
      const addInt = (u0, u1, y0, y1) => cb.box(MAT.trainInner, u1 - u0, y1 - y0, 0.02, cx + (u0 + u1) / 2, (y0 + y1) / 2, zI);
      for (const [a, b] of fullSeg) { addExt(a, b, -6.22, -2.82); addInt(a, b, -5.56, -2.9); }
      for (const [a, b] of winSeg) { addExt(a, b, -6.22, -4.62); addInt(a, b, -5.56, -4.62); addExt(a, b, -3.56, -2.82); addInt(a, b, -3.56, -2.9); }
      for (const [a, b] of doorSeg) { addExt(a, b, -3.6, -2.82); addInt(a, b, -3.6, -2.9); }
      // fluted lower cladding
      for (const [a, b] of flutedPanels) cb.box(MAT.fluted, b - a, 1.58, 0.028, cx + (a + b) / 2, -5.43, zF);
      cb.box(MAT.fluted, 15.4, 0.58, 0.03, cx, -5.93, zF + sz * 0.004);
      // windows: glass + gaskets
      for (const [a, b] of winSeg) {
        cg.plane(MAT.trainGlass, b - a, 1.06, cx + (a + b) / 2, -4.09, zG, { ry: sz > 0 ? 0 : Math.PI });
        // gasket frame
        const zR = sz * 1.318, mid = cx + (a + b) / 2, ww = b - a;
        cb.box(MAT.rubber, ww + 0.1, 0.055, 0.085, mid, -4.62 + 0.02, zR);
        cb.box(MAT.rubber, ww + 0.1, 0.055, 0.085, mid, -3.56 - 0.02, zR);
        cb.box(MAT.rubber, 0.055, 1.13, 0.085, cx + a + 0.025, -4.09, zR);
        cb.box(MAT.rubber, 0.055, 1.13, 0.085, cx + b - 0.025, -4.09, zR);
        // centre split of sliding window
        cb.box(MAT.steelDark, 0.028, 1.05, 0.09, mid, -4.09, zR);
      }
      // doors on tunnel side: closed and static; platform side: animated leaves + frame
      for (const [a, b] of doorSeg) {
        const du = (a + b) / 2 + cx;
        if (sz < 0) {
          cb.box(mats.door, 1.39, 1.98, 0.055, du, -4.58, sz * 1.30);
          cg.plane(MAT.trainGlass, 0.62, 0.82, du, -4.15, sz * 1.334, { ry: Math.PI });
          cb.box(MAT.rubber, 0.055, 2.02, 0.075, du - 0.72, -4.58, sz * 1.31);
          cb.box(MAT.rubber, 0.055, 2.02, 0.075, du + 0.72, -4.58, sz * 1.31);
        } else {
          cb.box(MAT.rubber, 0.07, 2.04, 0.085, du - 0.73, -4.58, 1.31);
          cb.box(MAT.rubber, 0.07, 2.04, 0.085, du + 0.73, -4.58, 1.31);
          cb.box(MAT.rubber, 1.52, 0.055, 0.085, du, -3.585, 1.31);
          cb.box(MAT.steel, 1.7, 0.055, 0.09, du, -3.52, 1.345);
          cb.box(MAT.steelDark, 1.42, 0.03, 0.16, du, -5.545, 1.36);
          for (const side of [-1, 1]) {
            const leaf = new THREE.Group();
            const body = new THREE.Mesh(leafGeoMat, mats.door); body.castShadow = true; leaf.add(body);
            const gl = new THREE.Mesh(leafGlassGeo, MAT.trainGlass); leaf.add(gl);
            // vertical rubber edge at the meeting stile
            const edge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.98, 0.02), MAT.rubber); edge.position.set(side * 0.335, -4.58, 0.032); leaf.add(edge);
            leaf.position.set(du + side * 0.35, 0, 1.30);
            carGroup.add(leaf);
            heroDoors.push({ mesh: leaf, baseX: du + side * 0.35, dir: side, open: 0, target: 0, car: ci });
          }
        }
      }
    }
    // thresholds & floor
    cb.plane(MAT.trainFloor, 15.2, 2.5, cx, floorY + 0.008, 0, { rx: -Math.PI / 2, uRep: 15.2 / 1.4, vRep: 2.5 / 1.4 });
    cb.box(MAT.trainFloor, 2.5, 0.07, 15.2, cx, floorY - 0.035, 0);
    // ceiling
    cb.plane(MAT.trainCeil, 15.05, 2.5, cx, -3.145, 0, { rx: Math.PI / 2, uRep: 9, vRep: 2 });
    // ceiling cove lighting strips & lamp housings
    for (const zz of [-0.58, 0.58]) {
      cn.box(mats.tube, 9.2, 0.026, 0.105, cx, -3.158, zz);
      cb.box(MAT.trainCeil, 9.5, 0.04, 0.17, cx, -3.13, zz);
    }
    for (const xx of [-4.9, 4.9]) { cn.box(mats.tube, 0.08, 0.024, 1.0, cx + xx, -3.16, 0); cb.box(MAT.trainCeil, 0.18, 0.04, 1.2, cx + xx, -3.132, 0); }
    // roof arch
    cb.add(mats.roof, archRoofGeo(15.3, 1.31, 0.33, -2.86, cx));
    // roof AC units & vents
    for (const ux of [-3.4, 3.3]) {
      cb.box(MAT.paintedCream, 2.5, 0.17, 1.55, cx + ux, -2.47, 0);
      cb.box(MAT.steelDark, 2.2, 0.05, 1.25, cx + ux, -2.37, 0);
      for (let g = 0; g < 5; g++) cb.box(MAT.paintedBlack, 0.25, 0.03, 0.06, cx + ux - 0.8 + g * 0.4, -2.345, 0.4);
    }
    // underframe, bogies, wheels
    cb.box(MAT.paintedBlack, 14.6, 0.3, 2.2, cx, -6.42, 0);
    for (const bx of [-4.65, 4.65]) {
      cb.box(MAT.paintedBlack, 2.4, 0.34, 1.75, cx + bx, -6.22, 0);
      cb.box(MAT.steelDark, 2.0, 0.18, 1.95, cx + bx, -6.36, 0);
      for (const wx of [-0.82, 0.82]) for (const wz of [-0.72, 0.72]) {
        cb.cyl(MAT.steelDark, 0.41, 0.41, 0.15, 16, cx + bx + wx, -6.13, wz, { rx: Math.PI / 2 });
        cb.cyl(MAT.steel, 0.25, 0.25, 0.17, 12, cx + bx + wx, -6.13, wz, { rx: Math.PI / 2 });
        cb.box(MAT.steelDark, 0.34, 0.25, 0.2, cx + bx + wx - 0.55, -6.2, wz); // brake shoe / axle box
      }
    }
    // underfloor equipment boxes
    for (const ux of [-1.9, 1.2, 2.8]) cb.box(MAT.steelDark, 1.6, 0.34, 1.8, cx + ux, -6.28, 0.02);

    // ---- seats & benches
    const benches = [[-7.38, -5.55], [-3.85, -0.85], [0.85, 3.85], [5.55, 7.38]];
    for (const sz of [-1, 1]) {
      for (const [u0, u1] of benches) {
        const len = u1 - u0, uc = cx + (u0 + u1) / 2;
        cb.box(MAT.seatShell, len, 0.34, 0.5, uc, -5.24, sz * 1.0);
        cb.box(MAT.steelDark, len * 0.82, 0.12, 0.09, uc, -5.36, sz * 0.76);
        const n = Math.max(2, Math.round(len / 0.5)), sw = len / n - 0.022;
        for (let k = 0; k < n; k++) {
          const sx = cx + u0 + (k + 0.5) * len / n;
          const sag = [0.012, 0.0, 0.02, 0.006][(k + ci + (sz > 0 ? 1 : 0)) % 4];
          cb.box(MAT.seat, sw, 0.09, 0.47, sx, -5.005 - sag, sz * 0.98);
          cb.box(MAT.seat, sw, 0.5, 0.075, sx, -4.75, sz * 1.205, { rx: sz * 0.115 });
          cb.box(MAT.seatDark, sw * 0.86, 0.14, 0.07, sx, -4.49, sz * 1.265, { rx: sz * 0.115 });
          // seat edge piping
          cb.box(MAT.seatDark, sw, 0.02, 0.03, sx, -4.962 - sag, sz * 0.76);
        }
        // grab rail at bench ends
        cb.cyl(MAT.steel, 0.02, 0.02, len - 0.08, 8, uc, -4.37, sz * 1.2, { rz: Math.PI / 2 });
        for (const ux of [u0 + 0.08, u1 - 0.08]) cb.box(MAT.steelDark, 0.045, 0.32, 0.045, cx + ux, -4.22, sz * 1.2);
      }
    }
    // poles & overhead rails & yellow handles
    for (const u of [-5.52, -3.94, -0.8, 0.8, 3.94, 5.52]) for (const sz of [-1, 1]) {
      cb.cyl(MAT.steel, 0.028, 0.028, 2.42, 10, cx + u, -4.35, sz * 0.73);
      cb.cyl(MAT.steelDark, 0.04, 0.04, 0.08, 10, cx + u, -5.52, sz * 0.73);
      cb.cyl(MAT.steelDark, 0.04, 0.04, 0.07, 10, cx + u, -3.18, sz * 0.73);
    }
    for (const sz of [-1, 1]) {
      cb.cyl(MAT.steel, 0.022, 0.022, 14.5, 8, cx, -3.66, sz * 0.76, { rz: Math.PI / 2 });
      for (let u = -6.85; u <= 6.86; u += 0.685) cb.torus(mats.grab, 0.052, 0.0125, cx + u, -3.75, sz * 0.76, { ts: 12, rs: 5 });
      for (let u = -6.0; u <= 6.1; u += 3.0) cb.box(MAT.steelDark, 0.035, 0.5, 0.035, cx + u, -3.4, sz * 0.76);
    }
    // litter & traces of people
    if (ci === 3) {
      cb.plane(mats.paper, 0.3, 0.42, cx - 1.55, -4.955, 0.98, { rx: -Math.PI / 2, rz: 0.35 });
      cb.sphere(mats.cup, 0.035, cx + 2.6, -5.52, 0.25, { sy: 0.9, ws: 8, hs: 6 });
    }
    if (ci === 2) { cb.plane(mats.paper, 0.28, 0.4, cx - 2.4, -4.957, -0.98, { rx: -Math.PI / 2, rz: -0.4 }); cb.sphere(mats.cup, 0.04, cx + 4.9, -5.5, 0.5, { sy: 0.6, ws: 7, hs: 5 }); }
    if (ci === 0) cb.plane(mats.paper, 0.28, 0.4, cx + 2.1, -4.957, 0.98, { rx: -Math.PI / 2, rz: 0.15 });

    // ---- interior signage planes (separate, shared materials)
    for (const sz of [-1, 1]) {
      const ryIn = sz > 0 ? Math.PI : 0, zAds = sz * 1.238, zStrip = sz * 1.23;
      for (let k = 0; k < 3; k++) {
        const du = cx + T.doorU[k];
        signPlane(SIG._stripMap[(ci + k) % 2], 1.94, 0.218, du, -3.4, zStrip, ryIn, { parent: carGroup });
        cn.box(MAT.neonRed, 0.34, 0.042, 0.018, du, -3.56, sz * 1.228);
      }
      const cardU = [-6.55, -2.35, 2.35, 6.55];
      cardU.forEach((u, k) => {
        signPlane(SIG._ads[(ci * 3 + k + (sz > 0 ? 2 : 0)) % 6], 1.2, 0.26, cx + u, -3.32, zAds, ryIn, { parent: carGroup });
      });
    }
    // ceiling ad strip
    signPlane(SIG._ads[(ci * 2 + 2) % 6], 2.5, 0.32, cx, -3.155, 0, 0, { rx: Math.PI / 2, parent: carGroup });

    // interior end walls with doorway opening (apart from nose & tail)
    for (const e of [-1, 1]) {
      if ((ci === 0 && e === -1) || (ci === T.cars - 1 && e === 1)) continue;
      const px = cx + e * 7.7, thick = 0.09;
      cb.box(MAT.trainInner, thick, 3.42, 0.82, px, -4.52, 0.9);
      cb.box(MAT.trainInner, thick, 3.42, 0.82, px, -4.52, -0.9);
      cb.box(MAT.trainInner, thick, 0.68, 0.96, px, -3.16, 0);
      // stainless door frame
      cb.box(MAT.steel, thick + 0.03, 2.08, 0.055, px, -4.55, 0.485);
      cb.box(MAT.steel, thick + 0.03, 2.08, 0.055, px, -4.55, -0.485);
      cb.box(MAT.steel, thick + 0.03, 0.06, 1.02, px, -3.49, 0);
      // end door handle on interior side
      cb.box(MAT.steel, 0.035, 0.3, 0.035, px - e * 0.06, -4.4, 0.36);
    }

    // gangway bellows between cars
    if (ci < T.cars - 1) {
      const gx = cx + 7.7 + T.gap / 2;
      cb.box(MAT.rubber, T.gap + 0.06, 0.17, 1.88, gx, -3.44, 0);
      cb.box(MAT.rubber, T.gap + 0.06, 2.2, 0.11, gx, -4.52, 0.56);
      cb.box(MAT.rubber, T.gap + 0.06, 2.2, 0.11, gx, -4.52, -0.56);
      cb.box(MAT.steelDark, T.gap + 0.08, 0.05, 1.05, gx, -5.585, 0);
      cb.box(MAT.steelDark, T.gap + 0.1, 0.06, 1.86, gx, -5.6, 0);
      // bellows ribs
      for (let r = 0; r < 3; r++) { cb.box(MAT.steelDark, 0.025, 2.2, 1.95, cx + 7.72 + r * 0.15, -4.5, 0); }
    }

    // ---- exterior decals (stainless car number + red 2 bullet) both sides
    for (const sz of [-1, 1]) {
      for (const e of [-1, 1]) {
        signPlane(numMats[ci], 0.42, 0.175, cx + e * 7.3, -5.05, sz * 1.352, sz > 0 ? 0 : Math.PI, { parent: carGroup });
      }
    }

    // ---- build merged batches of this car
    cb.build(carGroup, { cast: true, receive: true, name: 'carBody' + ci });
    cn.build(carGroup, { cast: false, receive: false, name: 'carEmit' + ci });
    cg.build(carGroup, { cast: false, receive: false, name: 'carGlass' + ci });
    cb.buckets.clear(); cn.buckets.clear(); cg.buckets.clear();
  }

  // ---------- nose (cab at local x=0, facing -X) ----------
  const nb = new Batch('nose'), nn = new Batch('noseEmit');
  nb.plane(MAT.trainUpper, 2.68, 3.42, -0.012, -4.51, 0, { ry: -Math.PI / 2, uRep: 2.2, vRep: 2.2 });
  nb.plane(MAT.trainLower || MAT.fluted, 2.68, 0.6, -0.016, -5.93, 0, { ry: -Math.PI / 2, uRep: 2.2, vRep: 0.5 });
  // windshield framing
  nb.plane(MAT.darkGlass, 1.98, 0.78, -0.026, -3.86, 0, { ry: -Math.PI / 2 });
  nb.box(MAT.rubber, 0.05, 0.075, 2.1, -0.03, -3.45, 0);
  nb.box(MAT.rubber, 0.05, 0.075, 2.1, -0.03, -4.27, 0);
  nb.box(MAT.rubber, 0.05, 0.86, 0.075, -0.03, -3.86, 1.02);
  nb.box(MAT.rubber, 0.05, 0.86, 0.075, -0.03, -3.86, -1.02);
  // wipers
  nb.box(MAT.paintedBlack, 0.025, 0.03, 0.58, -0.06, -4.1, 0.42, { rx: 0.6 });
  nb.box(MAT.paintedBlack, 0.025, 0.03, 0.58, -0.06, -4.1, -0.42, { rx: -0.6 });
  // headlight housings & marker lights
  for (const hz of [-0.86, 0.86]) {
    nb.box(MAT.steelDark, 0.05, 0.38, 0.52, -0.035, -4.68, hz);
    nb.torus(MAT.chrome, 0.155, 0.03, -0.07, -4.68, hz, { ry: Math.PI / 2, ts: 20, rs: 6 });
    nn.cyl(mats.head, 0.14, 0.14, 0.03, 18, -0.062, -4.68, hz, { rz: Math.PI / 2 });
    nb.plane(MAT.neonRed, 0.18, 0.07, -0.035, -5.35, hz, 0, { ry: -Math.PI / 2 });
  }
  // armored belt / anti-climber
  nb.box(MAT.steelDark, 0.1, 0.16, 2.62, -0.06, -5.52, 0);
  nb.box(MAT.paintedBlack, 0.06, 0.26, 2.5, -0.04, -5.78, 0);
  for (let k = 0; k < 7; k++) nb.box(MAT.steelDark, 0.14, 0.09, 0.16, -0.1, -5.72, -1.05 + k * 0.35);
  // coupler & hoses
  nb.box(MAT.paintedBlack, 0.46, 0.2, 0.28, -0.28, -6.02, 0);
  nb.cyl(MAT.rubber, 0.035, 0.035, 0.34, 7, -0.24, -5.92, 0.22, { rz: 0.9 });
  nb.cyl(MAT.rubber, 0.035, 0.035, 0.34, 7, -0.24, -5.92, -0.22, { rz: 0.9 });
  nb.box(MAT.steelDark, 0.36, 0.05, 0.7, -0.09, -6.38, 0, { rz: 0.3 });
  nb.build(hero, { cast: true, receive: true, name: 'cabNose' });
  nn.build(hero, { cast: false, receive: false, name: 'cabNoseEmit' });
  // destination sign & number (separate)
  signPlane(destMat, 1.72, 0.3, -0.04, -3.19, 0, -Math.PI / 2, { parent: hero });
  const noseNum = mkNumDecal('6366', '2');
  signPlane(noseNum, 0.5, 0.21, -0.036, -5.08, 0, -Math.PI / 2, { parent: hero });

  // ---------- tail (rear of last car at x=62.95, facing +X) ----------
  const tb = new Batch('tail'), tn = new Batch('tailEmit');
  const tailX = 2 * T.carLen + (T.cars - 1) * T.gap - 0.012; // 62.95 - 0.012
  tb.plane(MAT.trainUpper, 2.68, 3.42, 62.962, -4.51, 0, { ry: Math.PI / 2, uRep: 2.2, vRep: 2.2 });
  tb.plane(MAT.darkGlass, 1.5, 0.66, 62.975, -3.95, 0, { ry: Math.PI / 2 });
  tb.box(MAT.steelDark, 0.08, 0.16, 2.62, 62.99, -5.52, 0);
  tb.box(MAT.paintedBlack, 0.1, 0.26, 2.5, 62.99, -5.78, 0);
  for (const hz of [-0.9, 0.9]) tn.plane(MAT.neonRed, 0.2, 0.11, 62.975, -4.72, hz, Math.PI / 2);
  tb.build(hero, { cast: true, receive: true, name: 'tail' });
  tn.build(hero, { cast: false, receive: false, name: 'tailEmit' });
  signPlane(numMats[3], 0.46, 0.19, 62.99, -5.05, 0, Math.PI / 2, { parent: hero });

  // headlight glow sprite (shared with clone)
  const glowMat = new THREE.SpriteMaterial({ map: TEX.softDisc, color: 0xffe9c4, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glow = new THREE.Sprite(glowMat); glow.position.set(-0.35, -4.62, 0); glow.scale.set(4.6, 3.2, 1); hero.add(glow);

  hero.position.set(0, 0, T.laneZ);
  hero.visible = false; scene.add(hero);

  // ---------- flyby clone (downtown local, no extra lights) ----------
  const flyby = hero.clone(true); flyby.name = 'R142-downtown'; flyby.visible = false; flyby.position.set(0, 0, -T.laneZ); scene.add(flyby);

  return { hero, flyby, doors: heroDoors, length: DIM.train.tailX - DIM.train.noseX, glow };
}

function applyDoorOpen(doors, amount) {
  for (const d of doors) {
    const a = clamp(amount, 0, 1), ease = a * a * (3 - 2 * a);
    d.open = ease;
    d.mesh.position.x = d.baseX + d.dir * 0.675 * ease;
  }
}
