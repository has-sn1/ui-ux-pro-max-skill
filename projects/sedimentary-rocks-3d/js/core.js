/* Core: renderer, camera orbit, labels, scene switching and shared 3D helpers. */
(() => {
  const T = window.THREE;
  const S = window.S = { defs: {}, ok: false };
  S.def = (n, f) => { S.defs[n] = f; };
  S.go = S.act = S.range = () => {};
  const stage = document.getElementById('stage');
  const canvas = document.getElementById('gl');
  const labelsEl = document.getElementById('labels');
  const load = document.getElementById('load');
  S.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fail = (msg) => { load.hidden = false; load.textContent = msg; canvas.style.display = 'none'; };
  if (!T) { fail('تعذر تحميل مكتبة العرض ثلاثي الأبعاد. يمكنك متابعة الدرس والاختبار.'); return; }
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (e) { fail('المتصفح لا يدعم العرض ثلاثي الأبعاد. يمكنك متابعة الدرس والاختبار.'); return; }
  S.ok = true; S.T = T;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(36, 1, 0.1, 300);
  S.scene = scene; S.cam = cam; S.renderer = renderer;

  const hemi = new T.HemisphereLight(0xfff3dc, 0x6a4a35, 0.52);
  const sun = new T.DirectionalLight(0xffefd8, 0.72);
  sun.position.set(-7, 13, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 50 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const fill = new T.DirectionalLight(0xcfe2ff, 0.18);
  fill.position.set(8, 5, -7);
  scene.add(hemi, sun, sun.target, fill);

  const theme = () => {
    const r = document.documentElement.dataset.theme;
    const dark = r === 'dark' || (r !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    S.dark = dark;
    hemi.intensity = dark ? 0.44 : 0.52;
    hemi.color.setHex(dark ? 0xc9d6ff : 0xfff3dc);
    sun.intensity = dark ? 0.66 : 0.72;
    sun.color.setHex(dark ? 0xffd6b0 : 0xffefd8);
  };
  theme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
  const themeObs = new MutationObserver(theme);
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---------- small helpers ---------- */
  S.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  S.lerp = (a, b, t) => a + (b - a) * t;
  S.sstep = (a, b, v) => { const t = S.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  S.ease = { io: t => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2), out: t => 1 - (1 - t) ** 3, inq: t => t * t };
  S.rng = (seed) => () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  S.noise = (x, y, z, s = 0) => Math.sin(x * 1.7 + z * 0.9 + s) * 0.5 + Math.sin(z * 2.3 - x * 0.7 + s * 2.1 + y) * 0.3 + Math.sin((x + z) * 4.1 + y * 3 + s * 3.3) * 0.15;
  S.css = (hex) => '#' + hex.toString(16).padStart(6, '0');
  S.mat = (c, p) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.9, metalness: 0 }, p || {}));
  S.mesh = (g, m, parent, pos, o) => {
    const x = new T.Mesh(g, m);
    x.castShadow = !(o && o.cast === false);
    x.receiveShadow = !(o && o.recv === false);
    if (pos) x.position.set(pos[0], pos[1], pos[2]);
    if (parent) parent.add(x);
    return x;
  };
  S.tex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new T.CanvasTexture(c); t.anisotropy = 4;
    return t;
  };
  S.stoneTex = (base, seed, o = {}) => S.tex(o.w || 256, o.h || 256, (g, w, h) => {
    const r = S.rng(seed);
    g.fillStyle = typeof base === 'number' ? S.css(base) : base; g.fillRect(0, 0, w, h);
    const n = o.n || 900;
    for (let i = 0; i < n; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(255,250,235,${0.05 + r() * 0.14})` : `rgba(45,22,8,${0.05 + r() * 0.13})`;
      const s = 0.7 + r() * (o.s || 2.2);
      g.fillRect(r() * w, r() * h, s, s);
    }
    for (let i = 0; i < (o.lines || 0); i++) {
      g.strokeStyle = `rgba(45,22,8,${0.07 + r() * 0.09})`; g.lineWidth = 0.6 + r() * 1.4;
      const y = r() * h; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 2 + (r() - 0.5) * 1.5);
      g.stroke();
    }
  });
  let blobT, dotT;
  S.blob = () => blobT || (blobT = S.tex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(40,20,8,.5)'); gr.addColorStop(0.62, 'rgba(40,20,8,.22)'); gr.addColorStop(1, 'rgba(40,20,8,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  }));
  S.dot = () => dotT || (dotT = S.tex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }));
  S.points = (n, color, size, opacity = 1) => {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
    const m = new T.PointsMaterial({ color, size, map: S.dot(), transparent: true, opacity, depthWrite: false });
    const p = new T.Points(geo, m); p.frustumCulled = false;
    return p;
  };
  S.inst = (geo, mat, n, parent) => {
    const m = new T.InstancedMesh(geo, mat, n);
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if (parent) parent.add(m);
    return m;
  };
  const _o = new T.Object3D();
  S.setInst = (m, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => {
    _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz);
    if (typeof s === 'number') _o.scale.setScalar(s); else _o.scale.set(s[0], s[1], s[2]);
    _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
  };

  /* angular rock that can be rounded: k=0 sharp edges, k=1 smooth pebble */
  S.rock = (seed, o = {}) => {
    const r = S.rng(seed);
    const geo = new T.IcosahedronGeometry(1, o.detail ?? 2);
    const p = geo.attributes.position, n = p.count;
    const planes = [];
    for (let i = 0; i < (o.planes ?? 10); i++) {
      const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      planes.push([s * Math.cos(th), u, s * Math.sin(th), 0.6 + r() * 0.32]);
    }
    const sx = o.sx ?? (0.85 + r() * 0.35), sy = o.sy ?? (0.7 + r() * 0.3), sz = o.sz ?? (0.85 + r() * 0.35);
    const cut = new Float32Array(n * 3), rnd = new Float32Array(n * 3);
    let mean = 0;
    for (let i = 0; i < n; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
      let rad = 1;
      for (const q of planes) { const d = x * q[0] + y * q[1] + z * q[2]; if (d > 1e-3) rad = Math.min(rad, q[3] / d); }
      rad = Math.max(rad, 0.42); mean += rad;
      cut[i * 3] = x * rad * sx; cut[i * 3 + 1] = y * rad * sy; cut[i * 3 + 2] = z * rad * sz;
      rnd[i * 3] = x * sx; rnd[i * 3 + 1] = y * sy; rnd[i * 3 + 2] = z * sz;
    }
    mean /= n;
    for (let i = 0; i < n * 3; i++) rnd[i] *= mean * 1.04;
    geo.userData = { cut, rnd, sx, sy, sz };
    S.round(geo, o.round || 0);
    return geo;
  };
  S.round = (geo, k) => {
    const { cut, rnd, sx, sy, sz } = geo.userData, a = geo.attributes.position.array;
    for (let i = 0; i < a.length; i++) a[i] = cut[i] + (rnd[i] - cut[i]) * k;
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    const w = k * k;
    if (w > 0) {
      const nr = geo.attributes.normal.array;
      for (let i = 0; i < nr.length; i += 3) {
        let x = a[i] / (sx * sx), y = a[i + 1] / (sy * sy), z = a[i + 2] / (sz * sz);
        const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
        let nx = nr[i] + (x - nr[i]) * w, ny = nr[i + 1] + (y - nr[i + 1]) * w, nz = nr[i + 2] + (z - nr[i + 2]) * w;
        const m = Math.hypot(nx, ny, nz) || 1;
        nr[i] = nx / m; nr[i + 1] = ny / m; nr[i + 2] = nz / m;
      }
      geo.attributes.normal.needsUpdate = true;
    }
    geo.computeBoundingSphere();
  };

  /* layered box with wobbly sides; o.top(x,z) bends the top face */
  S.slab = (w, h, d, o = {}) => {
    const sx = o.seg ?? Math.max(2, Math.ceil(w * 6)), sz = o.segz ?? Math.max(2, Math.ceil(d * 6));
    const g = new T.BoxGeometry(w, h, d, sx, o.segy || 1, sz);
    const p = g.attributes.position, j = o.jit ?? 0.05, s = o.seed ?? 1;
    const ys = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x0 = p.getX(i), y0 = p.getY(i), z0 = p.getZ(i);
      ys[i] = y0;
      let y = y0;
      if (o.top) y += o.top(x0, z0) * S.clamp((y0 + h / 2) / h, 0, 1);
      p.setXYZ(i, x0 + S.noise(x0 * 0.9, y0 * 2, z0 * 0.9, s) * j, y, z0 + S.noise(z0 * 0.9 + 5, y0 * 2, x0 * 0.9, s + 3) * j);
    }
    g.userData.y0 = ys;
    g.computeVertexNormals();
    return g;
  };

  /* round diorama base with sandstone bands */
  S.plinth = (parent, R = 5, o = {}) => {
    const g = new T.Group();
    const cols = o.cols || [0xD9B377, 0xB5532F, 0xEAD7B0, 0x9C6A45];
    const hs = o.hs || [0.24, 0.16, 0.1, 0.32];
    let y = 0;
    cols.forEach((c, i) => {
      const h = hs[i];
      const tex = S.stoneTex(c, 11 + i, { w: 512, h: 64, n: 520, s: 1.6 });
      S.mesh(new T.CylinderGeometry(R * (1 - i * 0.006), R * (1 - (i + 1) * 0.006), h, 72, 1), S.mat(c, { map: tex }), g, [0, y - h / 2, 0]);
      y -= h;
    });
    const sh = new T.Mesh(new T.CircleGeometry(R * 1.4, 48), new T.MeshBasicMaterial({ map: S.blob(), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = y - 0.02; g.add(sh);
    parent.add(g);
    return g;
  };

  S.arrow = (len, color, o = {}) => {
    const g = new T.Group();
    const m = S.mat(color, { roughness: 0.55, emissive: color, emissiveIntensity: 0.3, transparent: true });
    const r = o.r || 0.07, head = o.head || 0.3, two = !!o.double;
    const shaft = S.mesh(new T.CylinderGeometry(r, r, len - head * (two ? 2 : 1), 12), m, g, null, { cast: false });
    shaft.rotation.z = Math.PI / 2; shaft.position.x = two ? 0 : -head / 2;
    const c1 = S.mesh(new T.ConeGeometry(r * 2.6, head, 18), m, g, null, { cast: false });
    c1.rotation.z = -Math.PI / 2; c1.position.x = len / 2 - head / 2;
    if (two) { const c2 = S.mesh(new T.ConeGeometry(r * 2.6, head, 18), m, g, null, { cast: false }); c2.rotation.z = Math.PI / 2; c2.position.x = -len / 2 + head / 2; }
    g.userData.mat = m;
    return g;
  };

  /* ---------- size & camera orbit ---------- */
  let W = 1, H = 1, pad = 0;
  const resize = () => {
    const r = stage.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    const c = stage.querySelector('.ctl.on');
    pad = c ? Math.min(H * 0.4, c.offsetHeight * 0.85) : 0;
    renderer.setSize(W, H, false);
    cam.aspect = W / (H + pad);
    if (pad > 0) cam.setViewOffset(W, H + pad, 0, pad, W, H); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  };
  S.resize = resize;
  const stageObs = new ResizeObserver(resize);
  stageObs.observe(stage);
  resize();

  const O = { az: 0, pol: 1.1, dist: 12, t: new T.Vector3(), gAz: 0, gPol: 1.1, gDist: 12, gt: new T.Vector3(0, 1, 0), minPol: 0.3, maxPol: 1.48, minDist: 4, maxDist: 30, auto: 0, fit: 0, base: 12, azC: null, azR: Infinity };
  let idle = 0;
  S.view = (v, instant) => {
    if (!v) return;
    O.gAz = v.az ?? 0; O.gPol = v.pol ?? 1.1; O.gDist = O.base = v.dist ?? 12;
    O.gt.fromArray(v.target || [0, 1, 0]);
    O.minPol = v.minPol ?? 0.3; O.maxPol = v.maxPol ?? 1.45;
    O.minDist = v.minDist ?? O.gDist * 0.55; O.maxDist = v.maxDist ?? O.gDist * 1.7;
    O.auto = v.auto || 0; O.fit = v.fit || 0;
    O.azC = v.azR ? O.gAz : null; O.azR = v.azR || Infinity;
    if (instant) { O.az = O.gAz; O.pol = O.gPol; O.dist = O.gDist; O.t.copy(O.gt); }
    idle = 0;
  };
  const stepCam = (dt) => {
    const k = 1 - Math.exp(-dt * 5);
    if (O.auto && !S.reduce && idle > 3 && ptrs.size === 0) O.gAz += dt * O.auto;
    if (O.azC !== null) O.gAz = S.clamp(O.gAz, O.azC - O.azR, O.azC + O.azR);
    O.az += (O.gAz - O.az) * k; O.pol += (O.gPol - O.pol) * k; O.dist += (O.gDist - O.dist) * k;
    O.t.lerp(O.gt, k);
    let d = O.dist;
    if (O.fit) {
      const hf = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect);
      d *= Math.max(1, (O.fit / Math.tan(hf / 2)) / O.base);
    }
    const sp = Math.sin(O.pol);
    cam.position.set(O.t.x + d * sp * Math.sin(O.az), O.t.y + d * Math.cos(O.pol), O.t.z + d * sp * Math.cos(O.az));
    cam.lookAt(O.t);
  };

  /* ---------- pointer: orbit, pick, brush ---------- */
  const ptrs = new Map();
  let downAt = null, moved = false, captured = false, pinch = 0;
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  const pick = (e) => {
    if (!active || !active.pick.length) return null;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const hits = ray.intersectObjects(active.pick, true);
    return hits[0] || null;
  };
  S.pick = pick;
  const pDist = () => { const a = [...ptrs.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
  canvas.addEventListener('pointerdown', (e) => {
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    idle = 0;
    if (ptrs.size === 1) {
      downAt = { x: e.clientX, y: e.clientY }; moved = false; captured = false;
      if (active && active.capture) { const h = pick(e); if (h && active.capture(h, e)) captured = true; }
    } else if (ptrs.size === 2) { captured = false; pinch = pDist(); }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId);
    if (!p) {
      if (active && active.hover) { const h = pick(e); canvas.style.cursor = active.hover(h) ? 'pointer' : (active.cursor || 'grab'); }
      else canvas.style.cursor = active && active.cursor ? active.cursor : 'grab';
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY; idle = 0;
    if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) moved = true;
    if (captured) { if (active && active.drag) active.drag(pick(e), e); return; }
    if (ptrs.size === 2) {
      const d = pDist();
      if (pinch > 0) O.gDist = S.clamp(O.gDist * pinch / d, O.minDist, O.maxDist);
      pinch = d; return;
    }
    O.gAz -= dx * 0.0085;
    O.gPol = S.clamp(O.gPol - dy * 0.0065, O.minPol, O.maxPol);
    canvas.style.cursor = 'grabbing';
  });
  const up = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 0) {
      if (!moved && !captured && downAt && active && active.click) active.click(pick(e), e);
      if (captured && active && active.release) active.release();
      captured = false; downAt = null; pinch = 0;
      canvas.style.cursor = active && active.cursor ? active.cursor : 'grab';
    }
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault(); idle = 0;
    O.gDist = S.clamp(O.gDist * (1 + Math.sign(e.deltaY) * 0.09), O.minDist, O.maxDist);
  }, { passive: false });

  /* ---------- labels ---------- */
  S.label = (sc, text, pos, o = {}) => {
    const el = document.createElement('div');
    el.className = 'lbl' + (o.cls ? ' ' + o.cls : '');
    el.textContent = text; el.hidden = true;
    labelsEl.appendChild(el);
    const L = { el, pos: new T.Vector3().fromArray(pos), obj: o.obj || null, show: o.show !== false, dn: /\bdn\b/.test(o.cls || ''), set(t) { el.textContent = t; } };
    sc.labels.push(L);
    return L;
  };
  const v3 = new T.Vector3();
  const placeLabels = (sc) => {
    for (const L of sc.labels) {
      if (!L.show) { if (!L.el.hidden) L.el.hidden = true; continue; }
      v3.copy(L.pos);
      (L.obj || sc.root).localToWorld(v3);
      v3.project(cam);
      if (v3.z > 1 || Math.abs(v3.x) > 1.15 || Math.abs(v3.y) > 1.15) { L.el.hidden = true; continue; }
      L.el.hidden = false;
      const x = (v3.x * 0.5 + 0.5) * W, y = (-v3.y * 0.5 + 0.5) * H;
      L.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) ${L.dn ? 'translate(-50%,8px)' : 'translate(-50%,calc(-100% - 8px))'}`;
    }
  };

  /* ---------- tweens ---------- */
  const anims = new Set();
  S.anim = (dur, fn, done) => {
    if (S.reduce || dur <= 0) { fn(1); if (done) done(); return { stop() {} }; }
    const a = { t: 0, dur, fn, done };
    anims.add(a); fn(0);
    return { stop() { anims.delete(a); } };
  };

  /* ---------- scenes ---------- */
  const built = {};
  let active = null, swapT = 0, first = true;
  const build = (name) => {
    if (built[name]) return built[name];
    const sc = { name, root: new T.Group(), labels: [], pick: [], views: {}, t: 0 };
    sc.root.visible = false; scene.add(sc.root);
    try { if (S.defs[name]) S.defs[name](sc, S, T); } catch (err) { console.error('scene ' + name, err); }
    built[name] = sc;
    return sc;
  };
  S.go = (name, view) => {
    const next = build(name), v = view || 'main';
    if (next === active) { if (next.enter) next.enter(v); S.view(next.views[v] || next.views.main); return; }
    const swap = () => {
      if (active) {
        active.root.visible = false;
        for (const L of active.labels) L.el.hidden = true;
        if (active.leave) active.leave();
      }
      active = next; next.root.visible = true;
      try { if (next.enter) next.enter(v); } catch (err) { console.error(err); }
      S.view(next.views[v] || next.views.main, true);
      canvas.style.cursor = next.cursor || 'grab';
      resize();
      canvas.classList.remove('fade'); labelsEl.classList.remove('fade');
      load.hidden = true;
    };
    clearTimeout(swapT);
    if (first || S.reduce) { first = false; swap(); }
    else { canvas.classList.add('fade'); labelsEl.classList.add('fade'); swapT = setTimeout(swap, 200); }
  };
  S.act = (a, el) => { if (active && active.act) active.act(a, el); };
  S.range = (n, v, el) => { if (active && active.range) active.range(n, v, el); };
  S.cur = () => active;
  S.prebuild = (names) => { for (const n of names) build(n); };

  let last = performance.now();
  const loop = (now) => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; idle += dt;
    for (const a of anims) {
      a.t += dt; const p = Math.min(1, a.t / a.dur);
      a.fn(p);
      if (p >= 1) { anims.delete(a); if (a.done) a.done(); }
    }
    if (active && active.update) {
      active.t += dt;
      try { active.update(dt, active.t); } catch (err) { console.error(err); active.update = null; }
    }
    stepCam(dt);
    renderer.render(scene, cam);
    if (active) placeLabels(active);
  };
  requestAnimationFrame(loop);
})();
