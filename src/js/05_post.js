/* ============================================================================
   4. Cinematic post-processing, wet-floor planar reflection, quality manager
   ========================================================================== */
const HALF = THREE.HalfFloatType;

const QUALITY = {
  cinematic: { name: 'cinematic', dpr: Math.min(window.devicePixelRatio || 1, 1.6), msaa: 4, shadows: true, shadowSize: 1536, reflect: true, reflectRes: [896, 512], dof: true, bloom: true, bloomScale: 1.0, afterimage: true, film: true, optionalLights: true, fogDensity: 0.0118, exposure: 1.08, particles: true },
  balanced: { name: 'balanced', dpr: Math.min(window.devicePixelRatio || 1, 1.25), msaa: 2, shadows: true, shadowSize: 1024, reflect: true, reflectRes: [576, 324], dof: false, bloom: true, bloomScale: 0.75, afterimage: false, film: true, optionalLights: true, fogDensity: 0.0122, exposure: 1.1, particles: true },
  performance: { name: 'performance', dpr: 1.0, msaa: 0, shadows: false, shadowSize: 512, reflect: false, reflectRes: [256, 256], dof: false, bloom: true, bloomScale: 0.5, afterimage: false, film: true, optionalLights: false, fogDensity: 0.0128, exposure: 1.14, particles: true },
};
const activeQ = { name: 'balanced', cfg: QUALITY.balanced };

/* ---------------- wet floor reflector shader ---------------- */
const WetReflectorShader = {
  name: 'WetReflectorShader',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, opacity: { value: 0.55 } },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 vUv; varying vec3 vWorld;
    void main(){
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorld = wp.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 color; uniform sampler2D tDiffuse; uniform float opacity;
    varying vec4 vUv; varying vec3 vWorld;
    float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(hash21(i), hash21(i+vec2(1,0)), f.x), mix(hash21(i+vec2(0,1)), hash21(i+vec2(1,1)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<4;i++){ s += a*vnoise(p); p = p*2.03 + vec2(11.3,7.1); a *= 0.5; } return s; }
    vec3 samp(vec2 off){ return texture2D(tDiffuse, vUv.xy / vUv.w + off).rgb; }
    void main(){
      vec2 uv = vUv.xy / vUv.w;
      float wet = smoothstep(0.4, 0.7, fbm(vWorld.xz * 0.3 + vec2(3.1, 7.7)));
      float micro = fbm(vWorld.xz * 1.9 + 2.0);
      float blur = 0.0011 + (1.0 - wet) * 0.0012;
      vec3 refl = texture2D(tDiffuse, uv).rgb * 0.28;
      refl += samp(vec2(blur, 0.0)) * 0.12 + samp(vec2(-blur, 0.0)) * 0.12 + samp(vec2(0.0, blur * 1.5)) * 0.12 + samp(vec2(0.0, -blur * 1.5)) * 0.12;
      refl += samp(vec2(blur * 0.7, blur * 1.5)) * 0.06 + samp(vec2(-blur * 0.7, blur * 1.5)) * 0.06 + samp(vec2(blur * 0.7, -blur * 1.5)) * 0.06 + samp(vec2(-blur * 0.7, -blur * 1.5)) * 0.06;
      float alpha = opacity * (0.3 + 0.7 * wet) * (0.68 + 0.32 * micro);
      gl_FragColor = vec4(refl * vec3(0.84, 0.89, 0.97), alpha);
    }`
};

let floorReflector = null;

/* ---------------- final film grade pass ---------------- */
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1.6 }, uVignette: { value: 0.78 }, uGrain: { value: 0.052 }, uCA: { value: 0.0012 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uAspect, uVignette, uGrain, uCA;
    varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    void main(){
      vec2 uv = vUv; vec2 d = uv - 0.5; float r2 = dot(d, d);
      vec2 off = d * r2 * uCA * 4.0;
      vec3 col = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, 1.045);
      // filmic split-tone: cool shadows, warm highlights
      col += vec3(-0.012, 0.004, 0.026) * (1.0 - smoothstep(0.0, 0.48, l));
      col += vec3(0.022, 0.010, -0.018) * smoothstep(0.55, 1.0, l);
      col = (col - 0.5) * 1.05 + 0.5;
      // subtle halation (soft low-res warm bloom is handled by bloom pass; add darker corners)
      vec2 q = vec2((uv.x - 0.5) * uAspect, uv.y - 0.5);
      float vr = length(q) / length(vec2(0.5 * uAspect, 0.5));
      float vig = smoothstep(1.02, 0.36, vr);
      col *= mix(1.0, vig, uVignette);
      // organic grain
      float g = hash(gl_FragCoord.xy * 0.7 + vec2(uTime * 71.3, uTime * 37.1)) - 0.5;
      col += g * uGrain * (0.5 + 0.7 * (1.0 - l));
      col += (hash(gl_FragCoord.xy * 0.31 + uTime * 0.7) - 0.5) * 0.012;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`
};

let composer = null, renderPass = null, afterimagePass = null, bokehPass = null, bloomPass = null, outputPass = null, gradePass = null;

function createReflector() {
  if (floorReflector) return;
  const geo = new THREE.PlaneGeometry(1, 1);
  floorReflector = new Reflector(geo, {
    textureWidth: 640, textureHeight: 384, clipBias: 0.003, shader: WetReflectorShader, multisample: 0, color: 0xffffff,
  });
  floorReflector.material.transparent = true;
  floorReflector.material.depthWrite = false;
  floorReflector.material.uniforms.opacity.value = 0.55;
  floorReflector.rotation.x = -Math.PI / 2;
  floorReflector.position.set(58.1, 0.014, 0);
  floorReflector.scale.set(31.8, 18, 1);
  floorReflector.renderOrder = 1;
  floorReflector.frustumCulled = false;
  scene.add(floorReflector);
}

function buildComposer(q) {
  if (composer) { try { composer.dispose(); } catch (e) { } }
  const w = window.innerWidth, h = window.innerHeight, dpr = q.dpr;
  const rt = new THREE.WebGLRenderTarget(Math.max(2, Math.floor(w * dpr)), Math.max(2, Math.floor(h * dpr)), { type: HALF, samples: q.msaa });
  composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
  renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  afterimagePass = new AfterimagePass(0.45);
  afterimagePass.enabled = q.afterimage;
  composer.addPass(afterimagePass);
  bokehPass = new BokehPass(scene, camera, { focus: 4.5, aperture: 0.00048, maxblur: 0.0023 });
  bokehPass.enabled = q.dof;
  if (!BokehPass.prototype.__llHooked) {
    const orig = BokehPass.prototype.render;
    BokehPass.prototype.render = function (r, wb, rb, dt, mask) {
      const rv = floorReflector ? floorReflector.visible : false;
      if (floorReflector) floorReflector.visible = false;
      orig.call(this, r, wb, rb, dt, mask);
      if (floorReflector) floorReflector.visible = rv;
    };
    BokehPass.prototype.__llHooked = true;
  }
  composer.addPass(bokehPass);
  bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.4, 0.6, 1.35);
  bloomPass.enabled = q.bloom;
  composer.addPass(bloomPass);
  outputPass = new OutputPass();
  composer.addPass(outputPass);
  gradePass = new ShaderPass(GradeShader);
  gradePass.material.uniforms.uAspect.value = w / h;
  gradePass.material.uniforms.uGrain.value = 0.052;
  composer.addPass(gradePass);
}

function resizePost() {
  const w = window.innerWidth, h = window.innerHeight, q = activeQ.cfg;
  renderer.setPixelRatio(q.dpr);
  renderer.setSize(w, h, false);
  if (composer) {
    composer.setPixelRatio(q.dpr);
    composer.setSize(w, h);
    if (bloomPass) bloomPass.resolution.set(w * q.bloomScale * 0.6, h * q.bloomScale * 0.6);
    if (gradePass) gradePass.material.uniforms.uAspect.value = w / h;
  }
  camera.aspect = w / h;
  camera.fov = w / h < 0.9 ? 76 : w / h < 1.25 ? 72 : 68;
  camera.updateProjectionMatrix();
}

function applyQuality(name, silent = true) {
  const q = QUALITY[name] || QUALITY.balanced;
  activeQ.name = q.name; activeQ.cfg = q;
  renderer.shadowMap.enabled = q.shadows;
  renderer.toneMappingExposure = q.exposure;
  scene.fog.density = q.fogDensity;
  // lights optional
  if (worldRef.optionalLights) for (const l of worldRef.optionalLights) { l.visible = q.optionalLights; }
  // shadow casting spots
  if (worldRef.lights) {
    for (const key of ['hallSpot', 'platSpot']) {
      const s = worldRef.lights[key]; if (!s) continue;
      s.castShadow = q.shadows && q.name !== 'performance';
      if (s.shadow) {
        if (s.shadow.mapSize.x !== q.shadowSize) { s.shadow.mapSize.set(q.shadowSize, q.shadowSize); if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } }
        s.shadow.needsUpdate = true;
      }
    }
  }
  // reflector resolution
  if (floorReflector) {
    const rt = floorReflector.getRenderTarget();
    if (rt.width !== q.reflectRes[0]) rt.setSize(q.reflectRes[0], q.reflectRes[1]);
    floorReflector.visible = q.reflect;
  }
  buildComposer(q);
  resizePost();
  // force material recompilation for shadow/light changes
  scene.traverse(o => {
    if (o.isMesh && o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) { if (m && m.isMeshStandardMaterial) m.needsUpdate = true; }
    }
  });
  document.querySelectorAll('.quality button').forEach(b => b.classList.toggle('on', b.dataset.q === q.name));
}

function updateReflectorForPlayer(x, z, inTrain, onStairs) {
  if (!floorReflector) return;
  const q = activeQ.cfg;
  if (!q.reflect || inTrain || onStairs) { floorReflector.visible = false; return; }
  floorReflector.visible = true;
  if (x >= 42.15) {
    floorReflector.position.set(58.1, 0.014, 0);
    floorReflector.scale.set(31.8, 18, 1);
  } else if (x < 30.35) {
    floorReflector.position.set(-4, -5.586, 0);
    floorReflector.scale.set(68.0, 8.4, 1);
  } else {
    floorReflector.visible = false;
  }
}

const _focusRay = new THREE.Raycaster();
const _focusCenter = new THREE.Vector2(0, 0);
let _focusTimer = 0, _focusDist = 5;
function updateFocus(dt) {
  _focusTimer -= dt;
  if (_focusTimer > 0) return;
  _focusTimer = 0.14;
  _focusRay.setFromCamera(_focusCenter, camera);
  _focusRay.far = 32;
  try {
    const hits = _focusRay.intersectObjects(scene.children, true);
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      if (h.object === floorReflector) continue;
      if (h.object.isSprite) continue;
      if (h.distance > 0.35) { _focusDist = h.distance; break; }
    }
  } catch (e) { }
  if (bokehPass) {
    const target = clamp(_focusDist, 1.2, 22);
    bokehPass.uniforms['focus'].value = damp(bokehPass.uniforms['focus'].value, target, 4.0, 0.14);
  }
}

function renderFrame(dt, t) {
  if (floorReflector && floorReflector.visible) {
    floorReflector.material.uniforms.opacity.value = 0.54;
  }
  if (gradePass) gradePass.material.uniforms.uTime.value = t;
  composer.render(dt);
}
