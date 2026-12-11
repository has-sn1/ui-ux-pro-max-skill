/* Scenes: ripple marks, rounding along a river, fossil brushing, and the quiz rock tower. */
(() => {
  const S = window.S;
  if (!S || !S.ok) return;

  /* ---------------- ripple marks ---------------- */
  S.def('ripples', (sc, S, T) => {
    const R = sc.root;
    S.plinth(R, 5.2);
    const BW = 7.6, BD = 3.0, BH = 0.7, lam = 0.62, A = 0.16, WH = 1.25;
    const symF = (x) => { const ph = (((x + BW / 2) / lam) % 1 + 1) % 1; return A * (0.5 - 0.5 * Math.cos(2 * Math.PI * ph)) ** 0.85; };
    const asymF = (x) => { const ph = (((x + BW / 2) / lam) % 1 + 1) % 1; return ph < 0.78 ? A * S.sstep(0, 1, ph / 0.78) : A * S.sstep(0, 1, (1 - ph) / 0.22); };
    const geo = new T.BoxGeometry(BW, BH, BD, 260, 1, 10);
    const P = geo.attributes.position, base = P.array.slice(), top = [];
    for (let i = 0; i < P.count; i++) if (base[i * 3 + 1] > BH / 2 - 1e-4) top.push(i);
    const side = S.stoneTex(0xE2C48C, 5, { w: 1024, h: 128, n: 1600, lines: 5 });
    const mats = [side, side, S.stoneTex(0xE6CB96, 6, { n: 1400 }), side, side, side].map((m) => S.mat(0xffffff, { map: m }));
    S.mesh(geo, mats, R, [0, BH / 2, 0]);
    let m = 0, mt = 0;
    const shape = () => {
      for (const i of top) P.array[i * 3 + 1] = BH / 2 + S.lerp(symF(base[i * 3]), asymF(base[i * 3]), m);
      P.needsUpdate = true; geo.computeVertexNormals();
    };
    shape();
    const water = S.mesh(new T.BoxGeometry(BW, WH, BD), S.mat(0x4FA3C7, { transparent: true, opacity: 0.24, roughness: 0.15, depthWrite: false }), R, [0, BH + WH / 2, 0], { cast: false, recv: false });
    water.renderOrder = 1;
    const sg = new T.PlaneGeometry(BW, BD, 80, 6); sg.rotateX(-Math.PI / 2);
    const surf = S.mesh(sg, S.mat(0x7CC3E0, { transparent: true, opacity: 0.5, roughness: 0.1, side: T.DoubleSide }), R, [0, BH + WH, 0], { cast: false, recv: false });
    const sp0 = sg.attributes.position.array.slice();
    const rnd = S.rng(3);
    const specks = S.points(180, 0xF4E3BC, 0.05, 0.95);
    const pp = specks.geometry.attributes.position.array;
    const PT = Array.from({ length: 180 }, () => ({ x: rnd() * BW - BW / 2, y: BH + 0.25 + rnd() * (WH - 0.4), z: rnd() * BD - BD / 2, ph: rnd() * 6, v: 0.4 + rnd() * 0.5 }));
    R.add(specks);
    const dbl = S.arrow(2.2, 0x2F7FA8, { double: true }), one = S.arrow(2.6, 0x2F7FA8);
    dbl.position.set(0, BH + WH + 0.55, 0); one.position.set(0, BH + WH + 0.55, 0);
    R.add(dbl, one);
    const Lt = S.label(sc, 'علامات نيم متناظرة', [0, BH + WH + 1.2, 0], { cls: 'big' });
    const Ld = S.label(sc, 'اتجاه التيار', [0.2, BH + WH + 0.75, 0.2], { cls: 'b', show: false });
    let tw = null;
    sc.act = (a) => {
      if (a !== 'sym' && a !== 'asym') return;
      mt = a === 'asym' ? 1 : 0;
      Lt.set(a === 'asym' ? 'علامات نيم غير متناظرة' : 'علامات نيم متناظرة');
      if (tw) tw.stop();
      const m0 = m;
      tw = S.anim(1.2, (t) => { m = S.lerp(m0, mt, S.ease.io(t)); shape(); });
    };
    sc.enter = () => { if (S.press) S.press(mt ? 'asym' : 'sym'); };
    sc.views.main = { az: 0.5, pol: 1.12, dist: 10.5, target: [0, 0.9, 0], fit: 4.6 };
    sc.update = (dt, t) => {
      const sa = sg.attributes.position.array;
      for (let i = 0; i < sa.length; i += 3) {
        const x = sp0[i];
        sa[i + 1] = (1 - m) * 0.06 * Math.sin(x * 2.2) * Math.cos(t * 1.6) + m * 0.03 * Math.sin(x * 3 - t * 3);
      }
      sg.attributes.position.needsUpdate = true; sg.computeVertexNormals();
      for (let i = 0; i < PT.length; i++) {
        const p = PT[i];
        p.x += dt * p.v * m * 0.9;
        if (p.x > BW / 2) p.x = -BW / 2;
        pp[i * 3] = S.clamp(p.x + (1 - m) * 0.35 * Math.sin(t * 1.6 + p.ph * 0.2), -BW / 2, BW / 2);
        pp[i * 3 + 1] = p.y + Math.sin(t + p.ph) * 0.04; pp[i * 3 + 2] = p.z;
      }
      specks.geometry.attributes.position.needsUpdate = true;
      dbl.visible = m < 0.5; one.visible = m >= 0.5; Ld.show = m >= 0.5;
      dbl.position.x = 0.45 * Math.sin(t * 1.6);
      one.position.x = ((t * 0.6) % 1) * 0.6 - 0.3;
    };
  });

  /* ---------------- rounding along a river ---------------- */
  S.def('rounding', (sc, S, T) => {
    const R = sc.root;
    S.plinth(R, 6.6);
    const BW = 11.4, BD = 3.6, BH = 0.9;
    const rz = (x) => 0.45 * Math.sin(x * 0.9);
    const hf = (x, z) => {
      let h = 1.7 * S.sstep(-2.0, -4.8, x) * (0.75 + 0.25 * Math.sin(z * 2.1 + x * 1.3)) + 0.12 * S.noise(x * 1.4, 0, z * 1.4, 3) * S.sstep(-1.5, -3.5, x);
      h += S.lerp(0.4, 0.05, S.sstep(-2.6, 3.4, x));
      h -= 0.35 * S.sstep(3.4, 4.3, x);
      h -= 0.14 * Math.exp(-((z - rz(x)) ** 2) / 0.09) * (x > -3.4 && x < 3.8 ? 1 : 0);
      return h;
    };
    const geo = S.slab(BW, BH, BD, { seg: 230, segz: 60, segy: 6, jit: 0.02, seed: 9, top: hf });
    const pa = geo.attributes.position, ca = new Float32Array(pa.count * 3), c = new T.Color();
    const band = [0x8A5A3B, 0xB5532F, 0xE6C990, 0xC98B3E, 0xD8A867];
    const Y0 = geo.userData.y0;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i), y0 = Y0[i];
      if (y0 > BH / 2 - 1e-4) {
        const h = y - BH / 2;
        c.setHex(h > 0.75 ? 0x9C8470 : x > 3.5 ? 0xD9C08E : h > 0.45 ? 0xB89A74 : 0xD8B57E);
      } else c.setHex(band[S.clamp(Math.floor(((y0 + BH / 2) / BH) * 5), 0, 4)]);
      c.offsetHSL(0, 0, 0.025 * S.noise(x * 5, y * 5, pa.getZ(i) * 5, 2));
      ca.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new T.BufferAttribute(ca, 3));
    const land = S.mesh(geo, S.mat(0xffffff, { vertexColors: true, flatShading: true }), R, [0, BH / 2, 0]);
    const yTop = BH;
    const sea = S.mesh(new T.BoxGeometry(BW / 2 - 3.55, 0.5, BD - 0.02), S.mat(0x3F8FB8, { transparent: true, opacity: 0.72, roughness: 0.2 }), R, [3.55 + (BW / 2 - 3.55) / 2, yTop + 0.02 - 0.25, 0], { cast: false });
    const P = [], UV = [], I = [];
    for (let i = 0; i <= 120; i++) {
      const x = -3.4 + i / 120 * 7.2, z = rz(x);
      for (const s of [-1, 1]) { P.push(x, yTop + hf(x, z + s * 0.17) + 0.04, z + s * 0.17); UV.push((s + 1) / 2, i / 30); }
      if (i < 120) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const rg = new T.BufferGeometry();
    rg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); rg.setAttribute('uv', new T.Float32BufferAttribute(UV, 2));
    rg.setIndex(I); rg.computeVertexNormals();
    S.mesh(rg, S.mat(0x4FA3C7, { transparent: true, opacity: 0.85, roughness: 0.2, side: T.DoubleSide }), R, null, { cast: false });
    sea.renderOrder = 1;

    const rnd = S.rng(12);
    const ST = [{ x: -2.7, k: 0, mix: true }, { x: 0.3, k: 0.5, mix: true }, { x: 3.0, k: 1, mix: false }];
    const rings = [];
    const pal = [0x9AA3A6, 0xE3C48E, 0xD9787A, 0xC9A06B];
    ST.forEach((st, si) => {
      const z0 = rz(st.x) + 0.75;
      for (let i = 0; i < 9; i++) {
        const s = st.mix ? 0.05 + rnd() * 0.08 : 0.06;
        const x = st.x + (rnd() - 0.5) * 0.6, z = z0 + (rnd() - 0.5) * 0.35;
        const m = S.mesh(S.rock(700 + si * 20 + i, { detail: 2, round: st.k }), S.mat(st.mix ? pal[i % 4] : 0xE8C35A, { flatShading: st.k < 1 }), R, [x, yTop + hf(x, z) + s * 0.7, z]);
        m.scale.setScalar(s); m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      }
      const ring = S.mesh(new T.TorusGeometry(0.55, 0.035, 10, 48), S.mat(0xF8E9C8, { emissive: 0x6a4a30, emissiveIntensity: 0.4 }), R, [st.x, yTop + hf(st.x, z0) + 0.08, z0], { cast: false });
      ring.rotation.x = -Math.PI / 2; ring.userData.st = si;
      rings.push(ring);
    });
    sc.pick = rings;
    ['زوايا حادة', 'تستدير الحواف نوعاً ما', 'حواف مستديرة'].forEach((t, i) => {
      const x = ST[i].x, z = rz(x) + 1.3;
      S.label(sc, t, [x, yTop + hf(x, z) + 0.04, z], { cls: 'dn' });
    });

    const pg = S.rock(901, { detail: 4, planes: 12, sx: 1.1, sy: 0.82, sz: 0.95 });
    const peb = S.mesh(pg, S.mat(0xDCC6A0, { roughness: 0.7 }), R);
    const PR = 0.5;
    const caps = ['عندما تتكسر الصخور يكون لحواف القطع في بادئ الأمر زوايا حادة', 'بعد فترة من الزمن ومع ظروف انتقال القطع تستدير الحواف نوعاً ما', 'مع الزمن تصبح القطع الصخرية ذات حواف مستديرة'];
    const cap = document.getElementById('rcap'), slider = document.getElementById('dist');
    let u = 0.12, shown = -1, tw = null, lastK = -1;
    const apply = () => {
      const x = -3.3 + u * 6.6, z = rz(x);
      peb.position.set(x, yTop + hf(x, z) + PR * 0.82, z);
      peb.rotation.set(0.3, 0.5, -x / PR);
      peb.scale.setScalar(PR);
      const k = S.sstep(0.04, 0.96, u);
      if (Math.abs(k - lastK) > 0.004) { S.round(pg, k); lastK = k; }
      const st = u < 0.34 ? 0 : u < 0.67 ? 1 : 2;
      if (st !== shown) {
        shown = st; if (cap) cap.textContent = caps[st]; if (S.press) S.press('s' + st);
        rings.forEach((r, i) => { r.material.emissive.setHex(i === st ? 0xA63E1D : 0x6a4a30); r.material.emissiveIntensity = i === st ? 0.9 : 0.4; });
      }
    };
    apply();
    const setU = (v, anim) => {
      if (tw) tw.stop();
      if (!anim) { u = v; apply(); if (slider) slider.value = Math.round(u * 100); return; }
      const u0 = u;
      tw = S.anim(Math.abs(v - u0) * 6 + 0.01, (t) => { u = S.lerp(u0, v, S.ease.io(t)); apply(); if (slider) slider.value = Math.round(u * 100); });
    };
    sc.range = (n, v) => { if (n === 'dist') setU(v / 100, false); };
    sc.act = (a) => {
      if (a === 'play') { if (u > 0.98) setU(0, false); setU(1, true); }
      if (a === 's0' || a === 's1' || a === 's2') setU([0.12, 0.5, 0.92][+a[1]], true);
    };
    sc.hover = (h) => !!h;
    sc.click = (h) => { if (h) setU([0.0, 0.54, 0.95][h.object.userData.st], true); };
    sc.enter = () => { shown = -1; apply(); };
    sc.views.main = { az: 0, pol: 1.08, dist: 14, target: [0, 1.0, 0.2], fit: 6.3 };
  });

  /* ---------------- fossil brushing ---------------- */
  S.def('fossil', (sc, S, T) => {
    const R = sc.root;
    S.plinth(R, 4.6);
    const cols = [0xB5532F, 0xE6C990, 0xC98B3E, 0xEFDDBA, 0x9C6A45];
    let y = 0;
    cols.forEach((c, i) => {
      const h = 0.38 + (i % 2) * 0.12;
      S.mesh(S.slab(7.2 - i * 0.25, h, 1.3, { seed: 20 + i, jit: 0.06 }), S.mat(c, { map: S.stoneTex(c, 90 + i, { lines: 2 }) }), R, [0, y + h / 2, -1.5]);
      y += h;
    });
    const TW = 4.4, TH = 2.8, CW = 1024, CH = Math.round(1024 * TH / TW);
    const tab = new T.Group(); tab.position.set(0, 1.62, 0.25); tab.rotation.x = -0.3; R.add(tab);
    const baseTex = S.tex(CW, CH, (g, w, h) => {
      const r = S.rng(4);
      g.fillStyle = '#E2CF9A'; g.fillRect(0, 0, w, h);
      S.mottle(g, w, h, r, [[4, 0.22], [12, 0.18], [40, 0.12], [140, 0.08]]);
      for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,250,235,.18)' : 'rgba(70,40,10,.1)'; const s = 1 + r() * 2.4; g.fillRect(r() * w, r() * h, s, s); }
      for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(120,80,30,.12)'; g.lineWidth = 3; const yy = r() * h; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + 8, w * 0.6, yy - 8, w, yy + 4); g.stroke(); }
      S.drawFish(g, w * 0.52, h * 0.5, w * 0.74, 'rgba(104,58,26,.95)', 9);
    });
    const stoneM = S.mat(0xD9C08E, { map: S.stoneTex(0xD9C08E, 8) });
    S.mesh(new T.BoxGeometry(TW, TH, 0.45), [stoneM, stoneM, stoneM, stoneM, S.mat(0xffffff, { map: baseTex }), stoneM], tab, [0, 0, 0]);
    const oc = document.createElement('canvas'); oc.width = CW; oc.height = CH;
    const og = oc.getContext('2d');
    const paintCover = () => {
      const r = S.rng(6);
      og.globalCompositeOperation = 'source-over';
      og.fillStyle = '#A97F4E'; og.fillRect(0, 0, CW, CH);
      S.mottle(og, CW, CH, r, [[5, 0.26], [16, 0.18], [60, 0.12]]);
      for (let i = 0; i < 14000; i++) { og.fillStyle = r() < 0.5 ? 'rgba(240,215,170,.18)' : 'rgba(60,35,12,.16)'; const s = 1 + r() * 3; og.fillRect(r() * CW, r() * CH, s, s); }
      for (let i = 0; i < 9; i++) { og.strokeStyle = 'rgba(70,40,14,.25)'; og.lineWidth = 2 + r() * 3; const yy = r() * CH; og.beginPath(); og.moveTo(0, yy); og.bezierCurveTo(CW * 0.3, yy + 10, CW * 0.6, yy - 10, CW, yy + 5); og.stroke(); }
    };
    paintCover();
    const otex = new T.CanvasTexture(oc);
    const cover = S.mesh(new T.PlaneGeometry(TW, TH), new T.MeshStandardMaterial({ map: otex, transparent: true, roughness: 1 }), tab, [0, 0, 0.231], { cast: false });
    sc.pick = [cover];
    sc.cursor = 'crosshair';
    const GX = 64, GY = Math.round(64 * CH / CW), grid = new Uint8Array(GX * GY);
    let cleared = 0, dirty = false;
    const fcap = document.getElementById('fcap');
    const dust = S.points(80, 0xC9A06B, 0.06, 0.9);
    const dp = dust.geometry.attributes.position.array;
    const DT = Array.from({ length: 80 }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
    let di = 0;
    R.add(dust);
    const Lf = S.label(sc, 'أحفورة', [0.2, 0.62, 0.3], { obj: tab, show: false, cls: 'on' });
    const report = () => {
      const pct = Math.round(cleared / grid.length * 100);
      if (fcap) fcap.textContent = pct >= 99 ? 'تم كشف الطبقة كاملة' : `تم كشف ${pct}% من الطبقة`;
      Lf.show = pct > 45;
    };
    const erase = (uv, world) => {
      const cx = uv.x * CW, cy = (1 - uv.y) * CH, rad = 46;
      og.globalCompositeOperation = 'destination-out';
      const gr = og.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gr.addColorStop(0, 'rgba(0,0,0,.9)'); gr.addColorStop(0.7, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      og.fillStyle = gr; og.beginPath(); og.arc(cx, cy, rad, 0, Math.PI * 2); og.fill();
      dirty = true;
      const gx0 = Math.floor((cx - rad * 0.7) / CW * GX), gx1 = Math.floor((cx + rad * 0.7) / CW * GX);
      const gy0 = Math.floor((cy - rad * 0.7) / CH * GY), gy1 = Math.floor((cy + rad * 0.7) / CH * GY);
      for (let gy = Math.max(0, gy0); gy <= Math.min(GY - 1, gy1); gy++) for (let gx = Math.max(0, gx0); gx <= Math.min(GX - 1, gx1); gx++) {
        const q = gy * GX + gx; if (!grid[q]) { grid[q] = 1; cleared++; }
      }
      report();
      if (world) for (let k = 0; k < 2; k++) {
        const d = DT[di]; di = (di + 1) % DT.length;
        d.life = 1; d.x = world.x; d.y = world.y; d.z = world.z + 0.05;
        d.vx = (Math.random() - 0.5) * 0.8; d.vy = Math.random() * 0.6; d.vz = 0.3 + Math.random() * 0.4;
      }
    };
    [[0.66, 0.5], [0.69, 0.56], [0.72, 0.47], [0.7, 0.42]].forEach(([u, v]) => erase({ x: u, y: v }, null));
    sc.capture = (h) => { if (h.object !== cover || !h.uv) return false; erase(h.uv, h.point); return true; };
    sc.drag = (h) => { if (h && h.object === cover && h.uv) erase(h.uv, h.point); };
    sc.hover = (h) => !!h;
    let tw = null;
    sc.act = (a) => {
      if (a === 'reveal') {
        if (tw) tw.stop();
        tw = S.anim(1.4, (t) => {
          og.globalCompositeOperation = 'destination-out'; og.fillStyle = 'rgba(0,0,0,.12)'; og.fillRect(0, 0, CW, CH); dirty = true;
          if (t >= 1) { og.clearRect(0, 0, CW, CH); grid.fill(1); cleared = grid.length; report(); }
        });
      }
      if (a === 'cover') { if (tw) tw.stop(); paintCover(); grid.fill(0); cleared = 0; dirty = true; report(); }
    };
    sc.views.main = { az: 0, pol: 1.3, dist: 8.6, target: [0, 1.45, 0], fit: 3.4, azR: 0.6, minPol: 0.95, maxPol: 1.5 };
    sc.update = (dt) => {
      if (dirty) { otex.needsUpdate = true; dirty = false; }
      for (let i = 0; i < DT.length; i++) {
        const d = DT[i];
        if (d.life > 0) { d.life -= dt * 1.2; d.vy -= dt * 3; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; }
        dp[i * 3] = d.x; dp[i * 3 + 1] = d.life > 0 ? d.y : -50; dp[i * 3 + 2] = d.z;
      }
      dust.geometry.attributes.position.needsUpdate = true;
    };
  });

  /* ---------------- quiz: a rock that grows one layer per right answer ---------------- */
  S.def('quiz', (sc, S, T) => {
    const R = sc.root;
    S.plinth(R, 3.2);
    const cols = [0xB5532F, 0xE6C990, 0xC98B3E, 0xEFDDBA, 0x8A5A3B];
    const LH = 0.42, layers = [], misses = [];
    const words = ['', 'طبقة واحدة', 'طبقتان', '3 طبقات', '4 طبقات', '5 طبقات'];
    const Lr = S.label(sc, '', [0, 0.9, 0], { cls: 'b', show: false });
    for (let i = 0; i < 5; i++) {
      const gg = new T.BoxGeometry(3.4 - i * 0.12, LH, 2.6 - i * 0.08);
      const ghost = new T.LineSegments(new T.EdgesGeometry(gg), new T.LineBasicMaterial({ color: 0xE2B95C, transparent: true, opacity: 0.7 }));
      ghost.position.y = i * LH + LH / 2; R.add(ghost);
    }
    const add = (ok) => {
      if (ok) {
        const i = layers.length, c = cols[i % cols.length];
        const g = S.slab(3.4 - i * 0.12, LH, 2.6 - i * 0.08, { seed: 30 + i, jit: 0.07 });
        const m = S.mesh(g, S.mat(c, { map: S.stoneTex(c, 50 + i, { lines: 2 }) }), R);
        const yT = i * LH + LH / 2;
        layers.push(m);
        S.anim(1, (t) => { const b = t < 0.75 ? S.ease.inq(t / 0.75) : 1 - Math.sin((t - 0.75) / 0.25 * Math.PI) * 0.06; m.position.y = yT + (1 - b) * 6; m.rotation.y = (1 - t) * 0.6; });
      } else {
        const m = S.mesh(S.rock(800 + misses.length, { detail: 2, round: 0.5 }), S.mat(0x9AA3A6, { roughness: 0.6 }), R);
        m.scale.setScalar(0.25); misses.push(m);
        const top = layers.length * LH + 0.25, dir = misses.length % 2 ? 1 : -1;
        S.anim(1.6, (t) => {
          const a = Math.min(1, t / 0.4);
          if (t < 0.4) m.position.set(0.3 * dir, top + (1 - S.ease.inq(a)) * 5, 0.4);
          else { const q = (t - 0.4) / 1.2; m.position.set(0.3 * dir + dir * q * 2.6, Math.max(0.25, top + Math.sin(q * Math.PI) * 0.8 - q * top * 1.1), 0.4 + q); m.rotation.z -= dir * 0.15; }
        }, () => { S.anim(0.5, (t) => { m.scale.setScalar(0.25 * (1 - t) + 0.0001); }, () => { R.remove(m); }); });
      }
      Lr.show = false;
    };
    const reset = () => {
      for (const m of layers) R.remove(m);
      for (const m of misses) R.remove(m);
      layers.length = 0; misses.length = 0;
      Lr.show = false;
    };
    const done = (n) => {
      Lr.set(n ? `صخرك الرسوبي: ${words[n]}` : 'لم تتكون طبقات بعد، أعد المحاولة');
      Lr.pos.y = n * LH + 0.4; Lr.show = true;
    };
    S.quiz = { add, reset, done };
    sc.views.main = { az: 0.6, pol: 1.13, dist: 11, target: [0, 1.4, 0], fit: 3.6, auto: 0.12 };
  });
})();
