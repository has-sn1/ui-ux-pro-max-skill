/* Scenes: erosion diorama (four agents) and deposition basin (sorting by transport agent). */
(() => {
  const S = window.S;
  if (!S || !S.ok) return;

  /* ---------------- erosion ---------------- */
  S.def('erosion', (sc, S, T) => {
    const R = sc.root, RAD = 6;
    S.plinth(R, RAD, { cols: [0xC9A06B, 0xB5532F, 0xEAD7B0, 0x9C6A45] }).position.y = -0.45;
    const M = [-2.4, -2.2], CL = [2.6, -2.0], DU = [2.5, 2.3];
    const river = [[-1.0, -0.9], [-1.5, 0.4], [-0.9, 1.8], [-2.0, 3.3], [-2.5, 4.7]];
    const glac = [[-2.4, -2.2], [-1.9, -1.6], [-1.4, -1.15], [-1.05, -0.9]];
    const segDist = (x, z, pts) => {
      let best = 1e9;
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
        const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz;
        const t = S.clamp(((x - ax) * vx + (z - az) * vz) / l2, 0, 1);
        best = Math.min(best, Math.hypot(x - ax - vx * t, z - az - vz * t));
      }
      return best;
    };
    const hf = (x, z) => {
      const r = Math.hypot(x, z), fall = 1 - S.sstep(4.7, 5.9, r);
      const dm = Math.hypot(x - M[0], z - M[1]);
      let h = 3.3 * Math.exp(-(dm * dm) / 2.3) * (1 + 0.12 * S.noise(x * 2, 0, z * 2, 1));
      const dc = Math.hypot(x - CL[0], z - CL[1]);
      h = Math.max(h, 1.8 * (1 - S.sstep(1.25, 1.65, dc + 0.12 * S.noise(x * 3, 0, z * 3, 4))));
      const dd = Math.hypot(x - DU[0], z - DU[1]);
      h += 0.42 * Math.max(0, Math.sin((x * 0.9 + z * 0.35) * 2.3)) ** 1.5 * (1 - S.sstep(1.4, 2.4, dd));
      h -= 0.32 * Math.exp(-(segDist(x, z, river) ** 2) / 0.2);
      h += 0.06 * S.noise(x * 1.3, 0, z * 1.3, 2);
      return h * fall;
    };
    const N = 110, geo = new T.PlaneGeometry(RAD * 2, RAD * 2, N, N);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, colA = new Float32Array(pos.count * 3), c = new T.Color();
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), z = pos.getZ(i);
      const r = Math.hypot(x, z), rim = r > RAD - 0.02;
      if (rim) { x *= (RAD - 0.02) / r; z *= (RAD - 0.02) / r; }
      const h = rim ? -0.45 : hf(x, z);
      pos.setXYZ(i, x, h, z);
      const dg = segDist(x, z, glac), dr = segDist(x, z, river);
      if (rim) c.setHex(0xC9A06B);
      else if (h > 2.5 || (dg < 0.42 && h > 0.25)) c.setHex(0xEEF5F8);
      else if (h > 1.2) c.setHex(0x9C7A5E);
      else if (dr < 0.42) c.setHex(0x8C6B4F);
      else if (Math.hypot(x - DU[0], z - DU[1]) < 2.4) c.setHex(0xE9C98C);
      else c.setHex(0xD3B07A);
      c.offsetHSL(0, 0, 0.03 * S.noise(x * 4, 0, z * 4, 7));
      colA.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new T.BufferAttribute(colA, 3));
    geo.computeVertexNormals();
    S.mesh(geo, S.mat(0xffffff, { vertexColors: true, flatShading: true }), R);

    const curveOf = (pts, lift) => new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, hf(x, z) + lift, z)));
    const rc = curveOf(river, 0.06);
    const wTex = S.tex(64, 256, (g, w, h) => {
      g.fillStyle = '#3F8FB8'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${0.12 + (i % 3) * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 10, 2); }
    });
    wTex.wrapS = wTex.wrapT = T.RepeatWrapping; wTex.repeat.set(1, 4);
    const ribbonGeo = (curve, w, segs) => {
      const P = [], UV = [], I = [], p = new T.Vector3(), tg = new T.Vector3();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs; curve.getPoint(u, p); curve.getTangent(u, tg);
        const l = Math.hypot(tg.x, tg.z) || 1, sx = -tg.z / l, sz = tg.x / l;
        for (const s of [-1, 1]) { const x = p.x + sx * w * s, z = p.z + sz * w * s; P.push(x, hf(x, z) + 0.05, z); UV.push((s + 1) / 2, u * 4); }
        if (i < segs) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2));
      g.setIndex(I); g.computeVertexNormals();
      return g;
    };
    S.mesh(ribbonGeo(rc, 0.24, 90), S.mat(0xffffff, { map: wTex, transparent: true, opacity: 0.9, roughness: 0.25, side: T.DoubleSide }), R, null, { cast: false });

    const gc = curveOf(glac, 0.08);
    const rnd = S.rng(9);
    const sedR = S.inst(new T.IcosahedronGeometry(0.06, 0), S.mat(0x8A6A4A, { flatShading: true }), 36, R);
    const sedRT = Array.from({ length: 36 }, () => ({ u: rnd(), o: (rnd() - 0.5) * 0.2 }));
    const debG = S.inst(S.rock(3, { detail: 1 }), S.mat(0x6E5644, { flatShading: true }), 12, R);
    const debT = Array.from({ length: 12 }, () => ({ u: rnd(), o: (rnd() - 0.5) * 0.35, s: 0.07 + rnd() * 0.06 }));
    const fall = S.inst(S.rock(8, { detail: 1 }), S.mat(0x8B6A52, { flatShading: true }), 7, R);
    const fallT = Array.from({ length: 7 }, (_, i) => {
      const a = -0.5 + i * 0.32 + rnd() * 0.1;
      const x0 = CL[0] + Math.cos(a + Math.PI * 0.55) * 1.3, z0 = CL[1] + Math.sin(a + Math.PI * 0.55) * 1.3;
      const dx = Math.cos(a + Math.PI * 0.55), dz = Math.sin(a + Math.PI * 0.55);
      return { x0, z0, dx, dz, t: rnd() * 3, s: 0.1 + rnd() * 0.08 };
    });
    const sand = S.points(260, 0xF0D9A8, 0.07, 0.9);
    const sp = sand.geometry.attributes.position.array;
    const sandT = Array.from({ length: 260 }, () => ({ x: rnd() * 4.2 - 2.1, z: rnd() * 3.4 - 1.7, y: rnd() * 0.9, v: 0.6 + rnd() * 0.8 }));
    R.add(sand);

    const L = {
      wind: S.label(sc, 'الرياح', [DU[0], 1.3, DU[1]]),
      water: S.label(sc, 'المياه الجارية', [-1.4, 0.75, 1.9]),
      gravity: S.label(sc, 'الجاذبية', [CL[0] + 0.3, 2.45, CL[1] + 0.9]),
      glacier: S.label(sc, 'الجليديات', [-2.0, 3.25, -1.7]),
    };
    let sel = 'all';
    const views = {
      all: { az: 0, pol: 0.96, dist: 16.5, target: [0, 0.6, 0.3], fit: 6.8 },
      wind: { az: 0.55, pol: 1.05, dist: 8.2, target: [DU[0], 0.4, DU[1]] },
      water: { az: -0.45, pol: 1.0, dist: 8.6, target: [-1.4, 0.2, 1.8] },
      gravity: { az: 0.35, pol: 1.08, dist: 8.2, target: [CL[0], 0.9, CL[1] + 0.4] },
      glacier: { az: -0.35, pol: 1.05, dist: 9.2, target: [-1.9, 1.5, -1.6] },
    };
    sc.views.main = views.all;
    sc.act = (a) => {
      if (!views[a]) return;
      sel = a;
      for (const k in L) L[k].el.classList.toggle('on', k === a);
      S.view(views[a]);
    };
    sc.enter = () => { sel = 'all'; for (const k in L) L[k].el.classList.remove('on'); if (S.press) S.press('all'); };

    const v = new T.Vector3();
    sc.update = (dt, t) => {
      const boost = (k) => (sel === k ? 1.8 : 1);
      wTex.offset.y -= dt * 0.35 * boost('water');
      for (let i = 0; i < 36; i++) {
        const s = sedRT[i]; s.u = (s.u + dt * 0.06 * boost('water')) % 1;
        rc.getPoint(s.u, v); const sx = v.x + s.o, sz = v.z + s.o * 0.6; S.setInst(sedR, i, sx, hf(sx, sz) + 0.1 + Math.sin(t * 3 + i) * 0.025, sz, 1, t + i, i, 0);
      }
      sedR.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 12; i++) {
        const s = debT[i]; s.u = (s.u + dt * 0.025 * boost('glacier')) % 1;
        gc.getPoint(s.u, v); const gx = v.x + s.o, gz = v.z - s.o * 0.5; S.setInst(debG, i, gx, hf(gx, gz) + s.s * 0.6, gz, s.s * (s.u < 0.06 ? s.u / 0.06 : s.u > 0.94 ? (1 - s.u) / 0.06 : 1), i, i * 2, 0);
      }
      debG.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 7; i++) {
        const f = fallT[i]; f.t += dt * boost('gravity');
        const ph = (f.t % 3.2) / 3.2;
        let d = 0, y = 1.82 + f.s;
        if (ph < 0.18) { d = 0; }
        else if (ph < 0.5) { const q = (ph - 0.18) / 0.32; d = q * 0.75; y = 1.82 + f.s - 1.8 * q * q; }
        else { const q = Math.min(1, (ph - 0.5) / 0.3); d = 0.75 + q * 0.6; y = f.s + Math.abs(Math.sin(q * Math.PI * 2)) * 0.18 * (1 - q); }
        const sc0 = ph > 0.92 ? (1 - ph) / 0.08 : ph < 0.06 ? ph / 0.06 : 1;
        const fx = f.x0 + f.dx * d, fz = f.z0 + f.dz * d; S.setInst(fall, i, fx, Math.max(hf(fx, fz) + f.s * 0.7, y), fz, f.s * sc0, d * 4, i, d * 3);
      }
      fall.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 260; i++) {
        const s = sandT[i]; s.x += dt * s.v * boost('wind');
        if (s.x > 2.1) s.x = -2.1;
        const x = DU[0] + s.x, z = DU[1] + s.z;
        sp[i * 3] = x; sp[i * 3 + 1] = hf(x, z) + 0.05 + s.y * (0.6 + 0.4 * Math.sin(t * 2 + i)); sp[i * 3 + 2] = z;
      }
      sand.geometry.attributes.position.needsUpdate = true;
    };
  });

  /* ---------------- deposition ---------------- */
  S.def('deposition', (sc, S, T) => {
    const R = sc.root;
    S.plinth(R, 5.0);
    const BW = 8, BD = 1.4, BH = 3.2, x0 = -BW / 2;
    const glass = S.mesh(new T.BoxGeometry(BW, BH, BD), S.mat(0xdff3ff, { transparent: true, opacity: 0.1, roughness: 0.1, depthWrite: false }), R, [0, BH / 2, 0], { cast: false, recv: false });
    glass.renderOrder = 2;
    const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(BW, BH, BD)), new T.LineBasicMaterial({ color: 0xf6efe0, transparent: true, opacity: 0.7 }));
    edges.position.y = BH / 2; R.add(edges);
    S.mesh(new T.BoxGeometry(BW, 0.08, BD), S.mat(0xB9905E), R, [0, 0.04, 0]);
    const water = S.mesh(new T.BoxGeometry(BW - 0.04, BH * 0.86, BD - 0.04), S.mat(0x4FA3C7, { transparent: true, opacity: 0.28, roughness: 0.2, depthWrite: false }), R, [0, BH * 0.43, 0], { cast: false, recv: false });
    water.renderOrder = 1;
    const ice = S.mesh(new T.BoxGeometry(3.2, 1.6, BD - 0.3), S.mat(0xE4F4FB, { transparent: true, opacity: 0.55, roughness: 0.15, depthWrite: false }), R, [0, 0.9, 0], { cast: false });
    ice.renderOrder = 1;

    const sizes = [{ r: 0.2, n: 60, c: 0x8F969A }, { r: 0.11, n: 160, c: 0xC9A36A }, { r: 0.055, n: 420, c: 0xE8C35A }];
    const rnd = S.rng(31);
    const G = [];
    let layerY = 0.08;
    sizes.forEach((sz, k) => {
      const m = S.inst(S.rock(50 + k, { detail: 1, round: 0.7 }), S.mat(sz.c, { flatShading: true, roughness: 0.8 }), sz.n, R);
      sz.mesh = m;
      const cols = Math.floor((BW - 0.3) / (sz.r * 2.05)), rows = Math.max(1, Math.floor((BD - 0.3) / (sz.r * 2.3)));
      const per = cols * rows, thick = Math.ceil(sz.n / per);
      const perm = Array.from({ length: per }, (_, q) => q);
      for (let q = per - 1; q > 0; q--) { const w = Math.floor(rnd() * (q + 1)); [perm[q], perm[w]] = [perm[w], perm[q]]; }
      for (let i = 0; i < sz.n; i++) {
        const layer = Math.floor(i / per), j = perm[i % per];
        const cx = x0 + 0.15 + sz.r + (j % cols) * sz.r * 2.05 + (rnd() - 0.5) * sz.r * 0.3;
        const cz = -BD / 2 + 0.15 + sz.r + Math.floor(j / cols) * ((BD - 0.3 - sz.r * 2) / Math.max(1, rows - 1)) + (rnd() - 0.5) * sz.r * 0.4;
        G.push({
          k, i, r: sz.r,
          tw: new T.Vector3(cx, layerY + sz.r + layer * sz.r * 1.8, cz),
          ph: rnd() * 10, sp: 0.7 + rnd() * 0.6, yy: 0.35 + rnd() * 2.2, zz: (rnd() - 0.5) * (BD - 0.5), xo: rnd() * BW,
          ix: (rnd() - 0.5) * 2.8, iy: 0.3 + rnd() * 1.1, iz: (rnd() - 0.5) * (BD - 0.6),
          mx: x0 + 0.3 + rnd() * 2.6, mz: (rnd() - 0.5) * (BD - 0.5), rot: rnd() * 6,
          s: 0, w: 0,
        });
      }
      layerY += thick * sz.r * 1.8 + 0.02;
    });
    const smalls = G.filter((g) => g.k === 2);
    smalls.forEach((g, n) => {
      const u = n / smalls.length, x = 0.6 + u * 3.0;
      const top = 0.08 + 1.05 * Math.sin(Math.PI * Math.min(1, (x - 0.6) / 3.0)) ** 1.3;
      g.dw = new T.Vector3(x + (rnd() - 0.5) * 0.25, 0.1 + rnd() * Math.max(0.02, top - 0.12), (rnd() - 0.5) * (BD - 0.5));
    });
    const thr = [0.68, 0.42, 0.16];
    const big = G[0], small = smalls[0];
    let mode = 'water', speed = 0.55, iceX = -1.6, icePh = 0, mix = 1, pmode = 'water';

    const arrow = S.arrow(2.6, 0x2F7FA8);
    arrow.position.set(0, BH + 0.45, 0); R.add(arrow);
    const La = S.label(sc, 'المياه الجارية', [0, BH + 0.75, 0], { cls: 'b' });
    const Lb = S.label(sc, 'الأكبر حجماً في الأسفل', [x0 + 1.2, 0.35, BD / 2], { show: false });
    const Lt = S.label(sc, 'الأصغر حجماً في الأعلى', [x0 + 3.4, layerY + 0.05, BD / 2], { show: false });
    const Ld = S.label(sc, 'كثبان رملية من فتات ناعم', [2.1, 1.35, 0.3], { show: false });
    const Li = S.label(sc, 'جميع الحجوم بالقدر نفسه', [0, 1.95, 0], { show: false });
    const out = document.getElementById('spdo');
    const names = { water: 'المياه الجارية', wind: 'الرياح', ice: 'الثلاجات' };
    const colors = { water: 0x2F7FA8, wind: 0xC98B3E, ice: 0xA9D4E6 };

    sc.act = (a) => {
      if (!names[a] || a === mode) return;
      pmode = mode; mode = a; mix = 0;
      La.set(names[a]); arrow.userData.mat.color.setHex(colors[a]); arrow.userData.mat.emissive.setHex(colors[a]);
    };
    sc.range = (n, v) => {
      if (n !== 'speed') return;
      speed = v / 100;
      if (out) out.textContent = speed > 0.66 ? 'سريعة' : speed > 0.33 ? 'متوسطة' : speed > 0.02 ? 'بطيئة' : 'متوقفة';
    };
    sc.views.main = { az: 0, pol: 1.25, dist: 13, target: [0, 1.4, 0], fit: 5.4, azR: 0.95 };

    const v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
    const place = (g, m, t, out) => {
      if (m === 'water') {
        const susp = a.set(x0 + 0.2 + ((g.xo + t * speed * 1.6 * g.sp) % (BW - 0.4)), g.yy + Math.sin(t * 1.7 + g.ph) * 0.18, g.zz + Math.cos(t + g.ph) * 0.1);
        const e = S.ease.io(g.s);
        return out.copy(susp).lerp(g.tw, e);
      }
      if (m === 'wind') {
        if (g.k < 2) return out.set(g.mx, g.r + 0.08, g.mz);
        const fly = a.set(x0 + 0.2 + ((g.xo + t * speed * 2.4 * g.sp) % (BW - 0.4)), 0.4 + g.yy * 0.55 + Math.sin(t * 2.3 + g.ph) * 0.2, g.zz);
        return out.copy(fly).lerp(g.dw, S.ease.io(g.w));
      }
      return out.set(iceX + g.ix, g.iy, g.iz);
    };
    sc.update = (dt, t) => {
      const kk = Math.min(1, dt * 1.6);
      for (const g of G) {
        g.s += ((speed < thr[g.k] ? 1 : 0) - g.s) * kk;
        g.w += ((speed < 0.3 ? 1 : 0) - g.w) * kk;
      }
      if (mode === 'ice') { icePh += dt * speed * 0.9; iceX = -1.6 + 3.2 * (0.5 - 0.5 * Math.cos(icePh)); }
      mix = Math.min(1, mix + dt * 1.1);
      const e = S.ease.io(mix);
      for (const g of G) {
        place(g, mode, t, v);
        if (e < 1) { place(g, pmode, t, b); v.lerp(b, 1 - e); }
        S.setInst(sizes[g.k].mesh, g.i, v.x, v.y, v.z, g.r, g.rot, g.rot * 2, 0);
      }
      for (const sz of sizes) sz.mesh.instanceMatrix.needsUpdate = true;
      water.material.opacity = 0.28 * (mode === 'water' ? e : pmode === 'water' ? 1 - e : 0);
      water.visible = water.material.opacity > 0.01;
      ice.material.opacity = 0.55 * (mode === 'ice' ? e : pmode === 'ice' ? 1 - e : 0);
      ice.visible = ice.material.opacity > 0.01;
      ice.position.x = iceX;
      arrow.scale.set(0.35 + speed * 0.75, 1, 1);
      arrow.userData.mat.opacity = 0.35 + speed * 0.65;
      arrow.position.x = Math.sin(t * 2) * 0.08 * speed;
      Lb.show = mode === 'water' && big.s > 0.85;
      Lt.show = mode === 'water' && small.s > 0.85;
      Ld.show = mode === 'wind' && small.w > 0.85;
      Li.show = mode === 'ice' && e > 0.9;
    };
  });
})();
