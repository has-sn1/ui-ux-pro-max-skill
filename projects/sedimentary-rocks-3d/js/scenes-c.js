/* Scenes: compaction, cementation, horizontal bedding (mesa) and the two bedding types. */
(() => {
  const S = window.S;
  if (!S || !S.ok) return;

  /* ---------------- lithification / compaction ---------------- */
  S.def('lithify', (sc, S, T) => {
    const R = sc.root;
    S.plinth(R, 4.4);
    const CW = 2.3, CD = 1.8, gap = 0.6, base = 0.3;
    const cxC = -(CW / 2 + gap / 2), cxS = CW / 2 + gap / 2;
    S.mesh(S.slab(CW * 2 + gap + 0.4, base, CD + 0.3, { seed: 4, jit: 0.03 }), S.mat(0x7A4B30, { map: S.stoneTex(0x7A4B30, 3) }), R, [0, base / 2, 0]);
    const nP = 7, plates = [], films = [];
    const clayM = S.mat(0x8C6A55, { map: S.stoneTex(0x8C6A55, 20, { n: 600 }) });
    for (let i = 0; i < nP; i++) {
      plates.push(S.mesh(new T.BoxGeometry(CW, 1, CD), clayM, R));
      films.push(S.mesh(new T.BoxGeometry(CW - 0.04, 1, CD - 0.04), S.mat(0x5AB0D6, { transparent: true, opacity: 0.8, roughness: 0.2 }), R, null, { cast: false }));
    }
    const rnd = S.rng(17), gr = 0.22, grains = [];
    const sandM = S.mat(0xE3BE6A, { flatShading: true, roughness: 0.8 });
    const gGeo = S.rock(5, { detail: 2, round: 0.75 });
    for (let j = 0; j < 3; j++) for (let b = 0; b < 4; b++) for (let a = 0; a < 5; a++) {
      const m = S.mesh(gGeo, sandM, R); m.scale.setScalar(gr);
      m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      grains.push({ m, a, b, j, jx: (rnd() - 0.5) * 0.12, jz: (rnd() - 0.5) * 0.12, jy: (rnd() - 0.5) * 0.1 });
    }
    const cols = [0xC98B3E, 0xE6C990, 0xB5532F, 0xD8A867];
    const over = [];
    for (let i = 0; i < 4; i++) {
      const m2 = S.mat(cols[i], { map: S.stoneTex(cols[i], 30 + i, { n: 500, lines: 2 }) });
      over.push({ a: 0, c: S.mesh(S.slab(CW, 0.32, CD, { seed: i + 7, jit: 0.03 }), m2, R), s: S.mesh(S.slab(CW, 0.32, CD, { seed: i + 11, jit: 0.03 }), m2, R) });
    }
    const arrows = [S.arrow(0.9, 0xA63E1D), S.arrow(0.9, 0xA63E1D)];
    arrows.forEach((a, i) => { a.rotation.z = -Math.PI / 2; a.position.x = i ? cxS : cxC; R.add(a); });

    const Lw = S.label(sc, 'طين: \u206650–60% H₂O\u2069', [cxC, base + 0.6, CD / 2], { cls: 'b' });
    const Ls = S.label(sc, 'رمل', [cxS + CW / 2 - 0.3, base + 0.05, CD / 2]);
    const Lt = S.label(sc, 'تتلامس الحبيبات إلى حد يمنع المزيد من التراص', [cxS, 2, CD / 2], { show: false, cls: 'b' });
    const Lp = S.label(sc, 'يزداد الضغط على الطبقات السفلى', [0, 3, 0], { show: false, cls: 'on' });
    const Lh = S.label(sc, 'فتزداد درجة حرارتها', [0, 0.02, CD / 2 + 0.75], { show: false, cls: 'on' });
    const out = document.getElementById('lwo');
    const words = ['لا شيء', 'طبقة واحدة', 'طبقتان', '3 طبقات', '4 طبقات'];
    let n = 1, k = 0.25;
    over[0].a = 1;
    sc.range = (name, v) => {
      if (name !== 'load') return;
      n = v; if (out) out.textContent = words[v];
    };
    sc.views.main = { az: 0.3, pol: 1.2, dist: 12.5, target: [0, 1.5, 0], fit: 5, azR: 1.1 };
    const hot = new T.Color(0xff5a1a);
    sc.update = (dt) => {
      k += (n / 4 - k) * Math.min(1, dt * 1.5);
      const e = k;
      const ph = S.lerp(0.1, 0.085, e), fg = S.lerp(0.075, 0.012, e);
      let y = base;
      for (let i = 0; i < nP; i++) {
        films[i].scale.y = Math.max(0.001, fg * 0.95); films[i].position.set(cxC, y + fg / 2, 0);
        films[i].material.opacity = S.lerp(0.85, 0.35, e);
        y += fg;
        plates[i].scale.y = ph; plates[i].position.set(cxC, y + ph / 2, 0);
        y += ph;
      }
      const topC = y;
      const sy = S.lerp(0.62, 0.44, e), sxz = S.lerp(0.47, 0.445, e);
      for (const g of grains) {
        const jit = 1 - e;
        g.m.position.set(cxS - CW / 2 + gr + 0.02 + g.a * sxz + g.jx * jit, base + gr + g.j * sy + g.jy * jit, -CD / 2 + gr + 0.02 + g.b * sxz + g.jz * jit);
      }
      const topS = base + gr * 2 + 2 * sy;
      let hc = topC, hs = topS;
      over.forEach((o, i) => {
        o.a += ((i < n ? 1 : 0) - o.a) * Math.min(1, dt * 3);
        const vis = o.a > 0.01, lift = (1 - S.ease.out(o.a)) * 3;
        o.c.visible = o.s.visible = vis;
        o.c.position.set(cxC, hc + 0.16 + lift, 0); o.s.position.set(cxS, hs + 0.16 + lift, 0);
        if (i < n) { hc += 0.32; hs += 0.32; }
      });
      arrows[0].position.y = hc + 0.75; arrows[1].position.y = hs + 0.75;
      arrows.forEach((a) => { a.visible = n > 0; a.scale.set(0.5 + n * 0.2, 1, 1); });
      clayM.emissive.copy(hot).multiplyScalar(e * 0.35); sandM.emissive.copy(hot).multiplyScalar(e * 0.3);
      Lw.pos.y = base + (topC - base) * 0.5;
      Lw.set(e > 0.92 ? 'طين: \u206610–20% H₂O\u2069' : e < 0.3 ? 'طين: \u206650–60% H₂O\u2069' : 'طين');
      Lt.pos.y = topS + 0.05; Lt.show = e > 0.92;
      Lp.pos.y = Math.max(hc, hs) + 1.3; Lp.show = n > 0;
      Lh.show = e > 0.45;
    };
  });

  /* ---------------- cementation ---------------- */
  S.def('cement', (sc, S, T) => {
    const R = sc.root;
    S.plinth(R, 3.4);
    const grp = new T.Group(); grp.position.y = 1.55; R.add(grp);
    const BX = 2.0, BY = 1.25, BZ = 1.0;
    const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(BX * 2 + 0.62, BY * 2 + 0.62, BZ * 2 + 1.0)), new T.LineBasicMaterial({ color: 0xf6efe0, transparent: true, opacity: 0.65 }));
    grp.add(edges);
    const water = S.mesh(new T.BoxGeometry(BX * 2 + 0.58, BY * 2 + 0.58, BZ * 2 + 0.96), S.mat(0x4FA3C7, { transparent: true, opacity: 0.22, roughness: 0.15, depthWrite: false }), grp, null, { cast: false, recv: false });
    water.renderOrder = 1;
    const rnd = S.rng(77), G = [];
    for (let tries = 0; tries < 4000 && G.length < 26; tries++) {
      const r = 0.42 + rnd() * 0.14;
      const p = new T.Vector3((rnd() * 2 - 1) * (BX - r * 0.7), (rnd() * 2 - 1) * (BY - r * 0.7), (rnd() * 2 - 1) * (BZ - r * 0.6));
      if (G.every((g) => g.p.distanceTo(p) > (g.r + r) * 0.93)) G.push({ p, r });
    }
    const yel = [0xE6BE55, 0xEBC866, 0xDDB24A, 0xE9C35C];
    G.forEach((g, i) => {
      g.m = S.mesh(S.rock(200 + i, { detail: 4, round: 0.86 }), S.mat(yel[i % 4], { roughness: 0.72, envMapIntensity: 0.8 }), grp);
      g.m.position.copy(g.p); g.m.scale.setScalar(g.r); g.m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      g.v = new T.Vector3((rnd() - 0.5), (rnd() - 0.5), (rnd() - 0.5)).normalize();
    });
    const cemM = S.mat(0xF1F3F6, { flatShading: true, roughness: 0.22, metalness: 0.05, envMapIntensity: 1.2 });
    const bridges = [];
    for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) {
      const a = G[i], b = G[j], d = a.p.distanceTo(b.p);
      if (d < (a.r + b.r) * 1.22) {
        const m = S.mesh(S.rock(400 + bridges.length, { detail: 1 }), cemM, grp);
        m.position.copy(a.p).lerp(b.p, a.r / (a.r + b.r)); m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
        bridges.push({ m, s: 0.16 + rnd() * 0.1, d: rnd() * 0.55, a, b });
      }
    }
    for (let tries = 0; tries < 3000 && bridges.length < 110; tries++) {
      const p = new T.Vector3((rnd() * 2 - 1) * BX, (rnd() * 2 - 1) * BY, (rnd() * 2 - 1) * BZ);
      if (G.every((g) => g.p.distanceTo(p) > g.r * 0.95 + 0.06) && G.some((g) => g.p.distanceTo(p) < g.r + 0.18)) {
        const m = S.mesh(S.rock(600 + tries, { detail: 0 }), cemM, grp);
        m.position.copy(p); m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
        bridges.push({ m, s: 0.07 + rnd() * 0.07, d: 0.2 + rnd() * 0.6 });
      }
    }
    const flow = S.points(140, 0xffffff, 0.06, 0.9);
    const fp = flow.geometry.attributes.position.array;
    const FT = Array.from({ length: 140 }, () => ({ x: rnd() * 2 * BX - BX, y: (rnd() * 2 - 1) * BY, z: (rnd() * 2 - 1) * BZ, v: 0.25 + rnd() * 0.3 }));
    grp.add(flow);
    const front = G.slice().sort((a, b) => b.p.z + b.p.y * 0.2 - (a.p.z + a.p.y * 0.2))[0];
    const fb = bridges.filter((b) => b.a).sort((a, b) => b.m.position.z - a.m.position.z)[0] || bridges[0];
    const Lw = S.label(sc, 'المياه الجوفية', [BX - 0.2, BY + 0.3, BZ + 0.48], { obj: grp, cls: 'b' });
    const Lg = S.label(sc, 'حبيبات رسوبية', [front.p.x, front.p.y + front.r, front.p.z], { obj: grp });
    const Lc = S.label(sc, 'تتكون مادة لاحمة بين الحبيبات', [fb.m.position.x, fb.m.position.y + 0.1, fb.m.position.z], { obj: grp, show: false, cls: 'on' });
    const Lr = S.label(sc, 'صخر صلب', [0, BY + 0.35, 0], { obj: grp, show: false, cls: 'on' });
    let cp = 0, tw = null, shake = 0, solidShake = false;
    const apply = () => {
      for (const b of bridges) {
        const q = S.ease.out(S.clamp((cp - b.d) / 0.42, 0, 1));
        b.m.scale.setScalar(Math.max(0.0001, b.s * q)); b.m.visible = q > 0.001;
      }
      water.material.opacity = S.lerp(0.22, 0.09, cp);
      flow.material.opacity = S.lerp(0.9, 0.15, cp);
      Lc.show = cp > 0.85; Lw.show = cp < 0.5; Lg.show = cp < 0.85;
    };
    apply();
    sc.act = (a) => {
      if (a === 'cement') { if (tw) tw.stop(); const c0 = cp; tw = S.anim(3.6 * (1 - c0) + 0.01, (t) => { cp = c0 + (1 - c0) * t; apply(); }); }
      if (a === 'reset') { if (tw) tw.stop(); const c0 = cp; tw = S.anim(0.8, (t) => { cp = c0 * (1 - t); apply(); }); Lr.show = false; }
      if (a === 'shake') { shake = 1.6; solidShake = cp > 0.95; Lr.show = false; }
    };
    sc.views.main = { az: 0.45, pol: 1.2, dist: 9.6, target: [0, 1.55, 0], fit: 3.8 };
    sc.update = (dt, t) => {
      for (let i = 0; i < FT.length; i++) {
        const f = FT[i]; f.x += dt * f.v; if (f.x > BX) f.x = -BX;
        fp[i * 3] = f.x; fp[i * 3 + 1] = f.y + Math.sin(t + i) * 0.05; fp[i * 3 + 2] = f.z;
      }
      flow.geometry.attributes.position.needsUpdate = true;
      if (shake > 0) {
        shake = Math.max(0, shake - dt);
        const amp = Math.sin((1.6 - shake) * 22) * (shake / 1.6);
        if (solidShake) {
          grp.rotation.z = amp * 0.12; grp.position.x = amp * 0.25;
          for (const g of G) g.m.position.copy(g.p);
          if (shake === 0) Lr.show = true;
        } else {
          grp.rotation.z = 0; grp.position.x = 0;
          G.forEach((g, i) => {
            const w = Math.sin((1.6 - shake) * (14 + i % 5) + i) * (shake / 1.6) * 0.35;
            g.m.position.copy(g.p).addScaledVector(g.v, w);
          });
        }
      }
    };
  });

  /* ---------------- horizontal bedding: mesa ---------------- */
  S.def('bedding', (sc, S, T) => {
    const R = sc.root;
    S.plinth(R, 5.5);
    const outline = (r0, s) => {
      const sh = new T.Shape(), n = 64;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2;
        const r = r0 * (1 + 0.1 * Math.sin(3 * a + s) + 0.06 * Math.sin(5 * a + s * 2) + 0.035 * Math.sin(11 * a + s * 3));
        const x = Math.cos(a) * r * 1.3, y = Math.sin(a) * r * 0.78;
        if (i) sh.lineTo(x, y); else sh.moveTo(x, y);
      }
      sh.closePath();
      return sh;
    };
    const L = [[0.5, 0xB5532F], [0.1, 0xEBD8B8], [0.32, 0xD98A4E], [0.08, 0x9E3B22], [0.42, 0xC0583A], [0.12, 0xEBD8B8], [0.06, 0xB5532F], [0.36, 0xD98A4E], [0.18, 0xEFE3CC], [0.3, 0xA84A2E], [0.22, 0xE8DCC6]];
    const build = (parent, scale, pale, seed) => {
      const ms = []; let y = 0;
      L.forEach(([h, c], i) => {
        const hard = c === 0xEBD8B8 || c === 0xEFE3CC || c === 0xE8DCC6;
        const r0 = 2.5 - i * 0.1 + (hard ? 0.06 : -0.02);
        const g = new T.ExtrudeGeometry(outline(r0, seed + i * 0.04), { depth: h, bevelEnabled: false, curveSegments: 1 });
        g.rotateX(-Math.PI / 2);
        const col = new T.Color(c);
        if (pale) col.lerp(new T.Color(0xC9D7DC), 0.45);
        const m = S.mesh(g, S.mat(col, { map: S.stoneTex(0xffffff, 300 + i, { n: 400, w: 128, h: 128 }), flatShading: true }), parent, [0, y, 0]);
        m.scale.set(scale, scale, scale); m.position.y = y * scale;
        m.userData = { i, mid: y + h / 2, r0 };
        ms.push(m); y += h;
      });
      return ms;
    };
    const layers = build(R, 1, false, 1.3);
    const far = new T.Group(); far.position.set(-3.6, 0, -3.4); far.rotation.y = 0.6; R.add(far);
    build(far, 0.42, true, 4.1);
    const rnd = S.rng(41);
    for (let i = 0; i < 34; i++) {
      const a = rnd() * Math.PI * 2, rr = 3.2 + rnd() * 1.6, s = 0.08 + rnd() * 0.16;
      const m = S.mesh(S.rock(500 + i, { detail: 1 }), S.mat(L[i % L.length][1], { flatShading: true }), R, [Math.cos(a) * rr * 1.1, s * 0.5, Math.sin(a) * rr * 0.75]);
      m.scale.setScalar(s); m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    }
    sc.pick = layers;
    const lab = S.label(sc, 'طبقة أفقية', [0, 1, 2], { cls: 'on' });
    let sel = 4, hov = -1;
    const paint = () => {
      layers.forEach((m, i) => { m.material.emissive.setHex(i === sel ? 0x5a2410 : i === hov ? 0x2a160a : 0x000000); });
      const m = layers[sel];
      const s = 1 + 0.1 * Math.sin(3 * (Math.PI * 1.5) + 1.3 + sel * 0.04) + 0.06 * Math.sin(5 * (Math.PI * 1.5) + (1.3 + sel * 0.04) * 2);
      lab.pos.set(0, m.userData.mid, m.userData.r0 * s * 0.78 * 0.98);
    };
    paint();
    sc.hover = (h) => { const i = h ? layers.indexOf(h.object) : -1; if (i !== hov) { hov = i; paint(); } return i >= 0; };
    sc.click = (h) => { if (!h) return; const i = layers.indexOf(h.object); if (i >= 0) { sel = i; paint(); } };
    sc.views.main = { az: 0.45, pol: 1.22, dist: 13, target: [0, 1.3, 0], fit: 6.3, auto: 0.08 };
  });

  /* ---------------- bedding types: graded vs cross ---------------- */
  S.def('btypes', (sc, S, T) => {
    const R = sc.root;
    S.plinth(R, 5.0);
    const GX = -2.5, CX = 2.6, GW = 2.4, GD = 1.4, GH = 3.2;
    const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(GW, GH, GD)), new T.LineBasicMaterial({ color: 0xf6efe0, transparent: true, opacity: 0.7 }));
    edges.position.set(GX, GH / 2, 0); R.add(edges);
    const water = S.mesh(new T.BoxGeometry(GW - 0.04, GH * 0.9, GD - 0.04), S.mat(0x4FA3C7, { transparent: true, opacity: 0.26, roughness: 0.2, depthWrite: false }), R, [GX, GH * 0.45, 0], { cast: false, recv: false });
    water.renderOrder = 1;
    S.mesh(new T.BoxGeometry(GW, 0.06, GD), S.mat(0xB9905E), R, [GX, 0.03, 0]);
    const rnd = S.rng(91);
    const sizes = [{ r: 0.15, n: 44, c: 0x8F969A, t0: 0, dur: 0.2 }, { r: 0.085, n: 120, c: 0xC9A36A, t0: 0.2, dur: 0.27 }, { r: 0.045, n: 330, c: 0xE8C35A, t0: 0.4, dur: 0.34 }];
    const G = [];
    let ly = 0.06;
    sizes.forEach((sz, k) => {
      sz.mesh = S.inst(S.rock(70 + k, { detail: 1, round: 0.7 }), S.mat(sz.c, { flatShading: true, roughness: 0.8 }), sz.n, R);
      const cols = Math.floor((GW - 0.2) / (sz.r * 2.05)), rows = Math.max(1, Math.floor((GD - 0.2) / (sz.r * 2.3))), per = cols * rows;
      const perm = Array.from({ length: per }, (_, q) => q);
      for (let q = per - 1; q > 0; q--) { const w = Math.floor(rnd() * (q + 1)); [perm[q], perm[w]] = [perm[w], perm[q]]; }
      for (let i = 0; i < sz.n; i++) {
        const layer = Math.floor(i / per), j = perm[i % per];
        const tx = GX - GW / 2 + 0.1 + sz.r + (j % cols) * sz.r * 2.05;
        const tz = -GD / 2 + 0.1 + sz.r + Math.floor(j / cols) * ((GD - 0.2 - sz.r * 2) / Math.max(1, rows - 1));
        const tgt = new T.Vector3(tx + (rnd() - 0.5) * sz.r * 0.3, ly + sz.r + layer * sz.r * 1.75, tz + (rnd() - 0.5) * sz.r * 0.3);
        G.push({ k, i, r: sz.r, tgt, st: new T.Vector3(S.clamp(tgt.x - 0.3 - rnd() * 0.4, GX - GW / 2 + 0.15, GX + GW / 2 - 0.15), GH * 0.84, tgt.z), ts: sz.t0 + rnd() * 0.28, dur: sz.dur, rot: rnd() * 6 });
      }
      ly += Math.ceil(sz.n / per) * sz.r * 1.75 + 0.01;
    });
    const arrow = S.arrow(1.8, 0x2F7FA8);
    arrow.position.set(GX, GH + 0.35, 0); R.add(arrow);

    const crossTex = (w, h, sl, seed) => S.tex(1024, Math.round(1024 * h / w), (g, cw, ch) => {
      const r = S.rng(seed);
      g.fillStyle = '#D8A867'; g.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,248,230,.16)' : 'rgba(60,28,10,.12)'; g.fillRect(r() * cw, r() * ch, 2, 2); }
      g.strokeStyle = 'rgba(85,40,14,.55)'; g.lineWidth = 2.6;
      for (let x = -ch * 3; x < cw + ch * 3; x += 24) { g.beginPath(); g.moveTo(x, ch); g.quadraticCurveTo(x + sl * ch * 0.9, ch * 0.92, x + sl * ch, 0); g.stroke(); }
      g.strokeStyle = 'rgba(60,26,8,.85)'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(0, 2); g.lineTo(cw, 2); g.stroke();
    });
    const sets = [[0.62, 1.6], [0.5, -1.25], [0.66, 2.1]];
    const setM = [];
    let sy = 0;
    sets.forEach(([h, sl], i) => {
      const f = crossTex(2.6, h, sl, 7 + i), sd = crossTex(1.4, h, -sl * 0.4, 17 + i);
      const top = S.stoneTex(0xD8A867, 27 + i);
      const m = S.mesh(new T.BoxGeometry(2.6, h, 1.4), [sd, sd, top, top, f, f].map((x) => S.mat(0xffffff, { map: x })), R, [CX, sy + h / 2, 0]);
      setM.push({ m, y0: sy, h });
      sy += h;
    });
    const Lg = S.label(sc, 'التطبق المتدرج', [GX, GH + 1.0, 0], { cls: 'big' });
    const Lcur = S.label(sc, 'انخفاض سرعة التيارات', [GX + 0.2, GH + 0.45, GD / 2], { cls: 'b' });
    const Lbig = S.label(sc, 'الأكبر حجماً في الأسفل', [GX - GW / 2 + 0.6, 0.25, GD / 2], { show: false });
    const Lc = S.label(sc, 'التطبق المتقاطع', [CX, sy + 0.5, 0], { cls: 'big' });
    const Lt = S.label(sc, 'طبقات مائلة نسبة إلى بعضها', [CX + 0.6, sy * 0.55, 0.7], { show: false, cls: 'on' });
    let pg = 1, pc = 1, twg = null, twc = null;
    const playG = () => { if (twg) twg.stop(); twg = S.anim(6, (t) => { pg = t; }); };
    const playC = () => { if (twc) twc.stop(); twc = S.anim(4.5, (t) => { pc = t; }); };
    const views = {
      main: { az: 0, pol: 1.22, dist: 13.5, target: [0, 1.6, 0], fit: 5.8 },
      graded: { az: -0.25, pol: 1.2, dist: 8.2, target: [GX, 1.6, 0] },
      cross: { az: 0.35, pol: 1.18, dist: 7.6, target: [CX, 1.0, 0] },
    };
    sc.views = views;
    sc.act = (a) => {
      if (a === 'graded') { S.view(views.graded); playG(); }
      if (a === 'cross') { S.view(views.cross); playC(); }
      if (a === 'replay') { S.view(views.main); playG(); playC(); }
    };
    let started = false;
    sc.enter = () => { if (!started) { started = true; pg = 0; pc = 0; setTimeout(() => { playG(); playC(); }, 500); } };
    const v = new T.Vector3();
    sc.update = () => {
      for (const g of G) {
        const q = S.clamp((pg - g.ts) / g.dur, 0, 1);
        const sz = sizes[g.k];
        if (q <= 0) { S.setInst(sz.mesh, g.i, g.st.x, g.st.y, g.st.z, 0.0001); continue; }
        v.copy(g.st).lerp(g.tgt, S.ease.inq(q));
        v.x += Math.sin(q * Math.PI) * 0.15;
        S.setInst(sz.mesh, g.i, v.x, v.y, v.z, g.r * Math.min(1, q * 6), g.rot, g.rot * 2, q * 2);
      }
      for (const sz of sizes) sz.mesh.instanceMatrix.needsUpdate = true;
      arrow.scale.set(Math.max(0.15, 1 - pg), 1, 1);
      arrow.userData.mat.opacity = 0.3 + 0.7 * (1 - pg);
      Lbig.show = pg > 0.95; Lcur.show = pg < 0.9;
      setM.forEach((s, i) => {
        const q = S.ease.out(S.clamp(pc * 3 - i, 0, 1));
        s.m.visible = q > 0.001; s.m.scale.y = Math.max(0.001, q); s.m.position.y = s.y0 + s.h * q / 2;
      });
      Lt.show = pc > 0.97;
    };
  });
})();
