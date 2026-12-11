/* Scenes: summary block (cover + lesson map) and weathering rock. */
(() => {
  const S = window.S;
  if (!S || !S.ok) return;

  /* fossil fish skeleton, head to the left, pressed into the stone (embossed bones) */
  S.drawFish = (g, cx, cy, L, col, lw) => {
    const h = L * 0.27;
    g.save(); g.translate(cx, cy);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const body = () => {
      g.beginPath(); g.moveTo(-L * 0.5, 0);
      g.bezierCurveTo(-L * 0.42, -h * 1.05, -L * 0.05, -h * 1.15, L * 0.3, -h * 0.35);
      g.lineTo(L * 0.36, -h * 0.12); g.lineTo(L * 0.36, h * 0.12); g.lineTo(L * 0.3, h * 0.35);
      g.bezierCurveTo(-L * 0.05, h * 1.1, -L * 0.42, h * 0.95, -L * 0.5, 0);
      g.closePath();
    };
    /* organic stain around the body */
    const st = g.createRadialGradient(-L * 0.05, 0, h * 0.2, -L * 0.05, 0, L * 0.55);
    st.addColorStop(0, 'rgba(96,58,30,.34)'); st.addColorStop(1, 'rgba(96,58,30,0)');
    body(); g.fillStyle = st; g.fill();
    /* raised bones: light edge up-left, shadow down-right */
    const emboss = (draw, w) => {
      g.lineWidth = w;
      g.strokeStyle = 'rgba(255,246,226,.55)'; g.save(); g.translate(-w * 0.45, -w * 0.45); draw(); g.restore();
      g.strokeStyle = 'rgba(40,20,8,.45)'; g.save(); g.translate(w * 0.4, w * 0.4); draw(); g.restore();
      g.strokeStyle = col; draw();
    };
    const line = (pts) => () => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
    const curve = (x0, y0, x1, y1, x2, y2) => () => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke(); };
    emboss(() => { body(); g.stroke(); }, lw * 0.55);
    /* tail fin rays */
    for (let i = -5; i <= 5; i++) emboss(curve(L * 0.37, i * h * 0.02, L * 0.45, i * h * 0.1, L * 0.53, i * h * 0.16 + (Math.abs(i) === 5 ? 0 : 0)), lw * (0.32 - Math.abs(i) * 0.02));
    /* ribs, thicker near the spine */
    for (let i = 0; i < 18; i++) {
      const t = i / 17, x = -L * 0.25 + t * L * 0.56, yb = -h * 0.08 * (1 - t), hh = h * (0.86 - 0.58 * t);
      emboss(curve(x, yb, x + L * 0.028, yb - hh * 0.5, x + L * 0.05, yb - hh), lw * (0.42 - t * 0.14));
      emboss(curve(x, yb, x + L * 0.028, yb + hh * 0.5, x + L * 0.05, yb + hh * 0.95), lw * (0.42 - t * 0.14));
    }
    /* spine as a chain of vertebrae */
    for (let i = 0; i < 26; i++) {
      const t = i / 25, x = -L * 0.29 + t * L * 0.64, y = -h * 0.06 * (1 - t) + Math.sin(t * 3) * h * 0.02;
      const r = lw * (0.75 - t * 0.35);
      g.fillStyle = 'rgba(255,246,226,.5)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.3, r * 1.2, r * 0.85, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r * 1.15, r * 0.8, 0, 0, Math.PI * 2); g.fill();
    }
    /* dorsal and anal fin rays */
    for (let i = 0; i < 9; i++) { const x = -L * 0.04 + i * L * 0.03; emboss(line([x, -h * 0.92 + i * h * 0.05, x + L * 0.05, -h * 1.38 + i * h * 0.09]), lw * 0.26); }
    for (let i = 0; i < 7; i++) { const x = L * 0.08 + i * L * 0.03; emboss(line([x, h * 0.78 - i * h * 0.04, x + L * 0.045, h * 1.2 - i * h * 0.07]), lw * 0.26); }
    for (let i = 0; i < 5; i++) emboss(line([-L * 0.25, h * 0.32, -L * 0.15 + i * L * 0.014, h * 0.68 + i * h * 0.06]), lw * 0.24);
    /* skull: gill cover, eye socket and jaw */
    g.fillStyle = 'rgba(70,36,16,.22)';
    g.beginPath(); g.moveTo(-L * 0.5, 0); g.quadraticCurveTo(-L * 0.42, -h * 0.85, -L * 0.29, -h * 0.78); g.quadraticCurveTo(-L * 0.25, 0, -L * 0.29, h * 0.78); g.quadraticCurveTo(-L * 0.42, h * 0.8, -L * 0.5, 0); g.fill();
    emboss(curve(-L * 0.3, -h * 0.8, -L * 0.25, 0, -L * 0.3, h * 0.8), lw * 0.7);
    emboss(curve(-L * 0.36, -h * 0.6, -L * 0.33, 0, -L * 0.36, h * 0.55), lw * 0.35);
    emboss(() => { g.beginPath(); g.arc(-L * 0.405, -h * 0.2, h * 0.15, 0, Math.PI * 2); g.stroke(); }, lw * 0.55);
    emboss(line([-L * 0.5, h * 0.04, -L * 0.42, h * 0.24, -L * 0.33, h * 0.3]), lw * 0.45);
    g.restore();
  };

  /* stone face texture sized to a face, with an optional drawing on top */
  const faceTex = (c, seed, fw, fh, draw) => S.tex(1536, Math.max(64, Math.round(1536 * fh / fw)), (g, w, h) => {
    const r = S.rng(seed);
    g.fillStyle = S.css(c); g.fillRect(0, 0, w, h);
    S.mottle(g, w, h, r, [[5, 0.24], [16, 0.18], [48, 0.12], [160, 0.08]]);
    for (let i = 0; i < w * h / 160; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(255,250,235,${0.05 + r() * 0.14})` : `rgba(45,22,8,${0.05 + r() * 0.12})`;
      const s = 1 + r() * 2.6; g.fillRect(r() * w, r() * h, s, s);
    }
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = `rgba(45,22,8,${0.06 + r() * 0.06})`; g.lineWidth = 1 + r() * 2;
      const y = r() * h; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 24) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 3);
      g.stroke();
    }
    if (draw) draw(g, w, h, r);
  });

  /* ---------------- summary block ---------------- */
  S.def('block', (sc, S, T) => {
    const R = sc.root;
    S.plinth(R, 4.9);
    const W = 6.2, D = 3.6, lam = 0.58;
    const ripple = (x) => 0.085 * (0.5 - 0.5 * Math.cos(2 * Math.PI * (x + W / 2) / lam));
    const layers = [
      { h: 0.75, c: 0x8A5A3B, k: 'graded' },
      { h: 0.42, c: 0xB5532F },
      { h: 0.24, c: 0xEFDDBA },
      { h: 0.62, c: 0xD8A867, k: 'cross' },
      { h: 0.6, c: 0xC98B3E, k: 'fossil' },
      { h: 0.34, c: 0xE6C990, k: 'ripple' },
    ];
    const blk = new T.Group(); R.add(blk);
    const mid = {};
    let y = 0;
    layers.forEach((L, i) => {
      const w = W - (i % 2) * 0.14 - (i === 5 ? 0.1 : 0), d = D - (i % 3) * 0.08;
      const geo = S.slab(w, L.h, d, { seed: i * 3 + 1, jit: 0.05, seg: L.k === 'ripple' ? 170 : 40, segz: 10, top: L.k === 'ripple' ? ripple : null });
      const draw = {
        graded: (g, cw, ch, r) => {
          for (let n = 0; n < 1100; n++) {
            const t = r(), rad = S.lerp(13, 2.2, t) * (0.75 + r() * 0.5);
            const yy = ch - (t * 0.94 + 0.03) * ch, xx = r() * cw;
            g.fillStyle = ['#E3C48E', '#C9A06B', '#9AA3A6', '#D8B97F'][n % 4];
            g.beginPath(); g.ellipse(xx, yy, rad * 1.15, rad, r() * 3, 0, Math.PI * 2); g.fill();
            g.strokeStyle = 'rgba(50,25,10,.35)'; g.lineWidth = 1; g.stroke();
          }
        },
        cross: (g, cw, ch) => {
          const sets = [[0, 0.38, 1.7], [0.38, 0.7, -1.3], [0.7, 1, 2.1]];
          sets.forEach(([a, b, sl]) => {
            const y0 = ch * (1 - a), y1 = ch * (1 - b);
            g.save(); g.beginPath(); g.rect(0, y1, cw, y0 - y1); g.clip();
            g.strokeStyle = 'rgba(70,35,12,.45)'; g.lineWidth = 2.2;
            for (let x = -ch * 3; x < cw + ch * 3; x += 26) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x + sl * (y0 - y1), y1); g.stroke(); }
            g.restore();
            g.strokeStyle = 'rgba(60,30,10,.6)'; g.lineWidth = 3;
            g.beginPath(); g.moveTo(0, y1); for (let x = 0; x <= cw; x += 30) g.lineTo(x, y1 + Math.sin(x * 0.02) * 2); g.stroke();
          });
        },
        fossil: (g, cw, ch) => S.drawFish(g, cw * 0.64, ch * 0.52, ch * 1.2, 'rgba(92,40,16,.9)', 4.5),
      }[L.k];
      const front = faceTex(L.c, 40 + i, w, L.h, draw);
      const side = faceTex(L.c, 60 + i, d, L.h);
      const top = S.stoneTex(L.c, 80 + i, { n: 700 });
      const mats = [side, side, top, top, front, side].map((m) => S.mat(0xffffff, { map: m }));
      const m = S.mesh(geo, mats, blk, [0, y + L.h / 2, 0]);
      m.userData.k = L.k;
      mid[L.k || 'l' + i] = y + L.h / 2;
      y += L.h;
    });
    const yTop = y;

    const rnd = S.rng(5);
    const pebbles = [];
    for (let i = 0; i < 9; i++) {
      const round = i < 6 ? 1 : 0, s = 0.13 + rnd() * 0.1;
      const g = S.rock(100 + i, { detail: 3, round });
      const x = -2.4 + rnd() * 1.6, z = 0.2 + rnd() * 1.2;
      const p = S.mesh(g, S.mat([0xE9D2A6, 0xC7A57A, 0x9AA3A6, 0xD9B377][i % 4], { flatShading: !round }), blk, [x, yTop + ripple(x) + s * 0.6, z]);
      p.scale.setScalar(s); p.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      pebbles.push(p);
    }

    const dust = S.points(150, 0xE9D2A6, 0.07, 0.8);
    const dp = dust.geometry.attributes.position.array;
    for (let i = 0; i < 150; i++) { dp[i * 3] = rnd() * 16 - 8; dp[i * 3 + 1] = rnd() * 4.5 + 0.2; dp[i * 3 + 2] = rnd() * 9 - 4.5; }
    R.add(dust);

    const lab = [
      S.label(sc, 'علامات النيم', [1.7, yTop + 0.2, 0.4]),
      S.label(sc, 'الفرز والاستدارة', [-1.6, yTop + 0.35, 1.0]),
      S.label(sc, 'الأحافير', [W * 0.14, mid.fossil + 0.15, D / 2]),
      S.label(sc, 'التطبق المتقاطع', [-1.9, mid.cross, D / 2]),
      S.label(sc, 'التطبق المتدرج', [1.9, mid.graded, D / 2]),
      S.label(sc, 'التطبق', [W / 2, mid.l1, 0.6], { cls: 'on' }),
    ];
    sc.views = {
      cover: { az: 0.62, pol: 1.17, dist: 13.5, target: [0, 1.35, 0], fit: 6.6, auto: 0.1 },
      map: { az: -0.42, pol: 1.22, dist: 12.5, target: [0, 1.45, 0], fit: 7 },
    };
    sc.views.main = sc.views.cover;
    sc.enter = (v) => { for (const L of lab) L.show = v === 'map'; };
    sc.update = (dt, t) => {
      for (let i = 0; i < 150; i++) {
        dp[i * 3] += dt * (0.35 + (i % 5) * 0.08);
        dp[i * 3 + 1] += Math.sin(t * 0.8 + i) * dt * 0.05;
        if (dp[i * 3] > 8) dp[i * 3] = -8;
      }
      dust.geometry.attributes.position.needsUpdate = true;
    };
  });

  /* ---------------- weathering ---------------- */
  S.def('weathering', (sc, S, T) => {
    const R = sc.root;
    S.plinth(R, 3.5);
    const rnd = S.rng(21);
    const ex = 1.85, ey = 1.3, ez = 1.45, cy = 1.32, step = 0.4;
    const C = [];
    for (let x = -ex; x <= ex + 1e-6; x += step) for (let y = -ey; y <= ey + 1e-6; y += step) for (let z = -ez; z <= ez + 1e-6; z += step) {
      const px = x + (rnd() - 0.5) * 0.16, py = y + (rnd() - 0.5) * 0.16, pz = z + (rnd() - 0.5) * 0.16;
      const q = (px / ex) ** 2 + (py / ey) ** 2 + (pz / ez) ** 2;
      if (q > 1) continue;
      const pink = rnd() < 0.42, mica = !pink && rnd() < 0.2;
      C.push({ p: new T.Vector3(px, py + cy, pz), q, s: mica ? [0.36, 0.14, 0.32] : [0.34 + rnd() * 0.22, 0.3 + rnd() * 0.24, 0.32 + rnd() * 0.22], r: new T.Euler(rnd() * 3, rnd() * 3, rnd() * 3), pink, mica, d: rnd() });
    }
    const cg = S.rock(31, { detail: 1, planes: 11, sx: 1, sy: 1, sz: 1 });
    cg.scale(0.66, 0.66, 0.66);
    const im = S.inst(cg, S.mat(0xffffff, { roughness: 0.42, flatShading: true, envMapIntensity: 1 }), C.length, R);
    const pinkC = new T.Color(0xDE8F82), whiteC = new T.Color(0xEDE9E1), micaC = new T.Color(0x2E2A2E), brownC = new T.Color(0x8A5A3B), col = new T.Color();
    const center = new T.Vector3(0, cy, 0);
    const cuts = [new T.Vector3(1, 0.2, 0.3).normalize(), new T.Vector3(-0.2, 1, 0.4).normalize(), new T.Vector3(0.3, -0.1, 1).normalize()];
    const chunks = {};
    for (const c of C) {
      const rel = c.p.clone().sub(center); let id = 0;
      cuts.forEach((n, i) => { if (rel.dot(n) > 0) id |= 1 << i; });
      c.ch = id;
      const k = chunks[id] || (chunks[id] = { sum: new T.Vector3(), n: 0 });
      k.sum.add(c.p); k.n++;
    }
    for (const k of Object.values(chunks)) {
      k.c = k.sum.divideScalar(k.n);
      const dir = k.c.clone().sub(center); dir.y = 0; dir.normalize();
      k.off = new T.Vector3(dir.x * 0.8, -Math.max(0, k.c.y - cy) * 0.3 - 0.05, dir.z * 0.8);
      k.q = new T.Quaternion().setFromEuler(new T.Euler((rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.5));
    }
    for (const c of C) {
      c.grain = c.q > 0.6 && rnd() < 0.3;
      if (c.grain) {
        const a = Math.atan2(c.p.z, c.p.x) + (rnd() - 0.5) * 0.6, rr = 2.4 + rnd() * 1.3;
        c.gs = 0.45 + rnd() * 0.25;
        c.gp = new T.Vector3(Math.cos(a) * rr, 0.16 * c.gs * 2, Math.sin(a) * rr);
      }
    }
    const pk = C.filter((c) => c.pink).sort((a, b) => (b.p.z + b.p.y * 0.3) - (a.p.z + a.p.y * 0.3))[0];
    const wh = C.filter((c) => !c.pink && !c.mica).sort((a, b) => (b.p.z + b.p.y * 0.5) - (a.p.z + a.p.y * 0.5))[0];
    const L1 = S.label(sc, 'قطع وحبيبات أصغر', [0.4, 0.35, 2.9], { show: false });
    const L2 = S.label(sc, 'معادن أقل استقراراً كيميائياً', [pk.p.x, pk.p.y + 0.3, pk.p.z], { show: false, cls: 'on' });
    const L3 = S.label(sc, 'الحبيبات المتبقية', [wh.p.x, wh.p.y + 0.3, wh.p.z], { show: false, cls: 'b' });

    const o = new T.Object3D(), qq = new T.Quaternion(), idQ = new T.Quaternion(), v = new T.Vector3();
    let mode = 'none', p = 0, tw = null, auto = true;
    const layout = () => {
      for (let i = 0; i < C.length; i++) {
        const c = C[i]; let s = 1;
        v.copy(c.p); o.quaternion.setFromEuler(c.r);
        col.copy(c.pink ? pinkC : c.mica ? micaC : whiteC);
        if (mode === 'phys' && p > 0) {
          const k = chunks[c.ch], e = S.ease.io(S.clamp(p / 0.6, 0, 1));
          qq.copy(idQ).slerp(k.q, e);
          v.sub(k.c).applyQuaternion(qq).add(k.c).addScaledVector(k.off, e);
          o.quaternion.premultiply(qq);
          if (c.grain) {
            const g = S.ease.io(S.clamp((p - 0.45) / 0.55, 0, 1));
            if (g > 0) { v.lerp(c.gp, g); v.y += Math.sin(g * Math.PI) * 0.6; s = S.lerp(1, c.gs, g); }
          }
        } else if (mode === 'chem' && p > 0) {
          if (c.pink) {
            const t = S.clamp((p - (1 - c.q) * 0.45 - c.d * 0.15) / 0.4, 0, 1);
            s = 1 - S.ease.io(t); col.lerp(brownC, Math.min(1, t * 1.6));
          } else v.y -= 0.06 * S.ease.io(p);
        }
        o.position.copy(v); o.scale.set(c.s[0] * s, c.s[1] * s, c.s[2] * s);
        o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col);
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      L1.show = mode === 'phys' && p > 0.7;
      L2.show = mode === 'chem' && p > 0.02 && p < 0.5;
      L3.show = mode === 'chem' && p > 0.75;
    };
    layout();
    const run = (m) => {
      auto = false;
      if (tw) tw.stop();
      const go = () => { mode = m; tw = S.anim(2.8, (t) => { p = t; layout(); }); };
      if (p > 0) { const p0 = p; tw = S.anim(0.6, (t) => { p = p0 * (1 - t); layout(); }, go); }
      else go();
    };
    sc.act = (a) => {
      if (a === 'phys' || a === 'chem') run(a);
      if (a === 'reset') {
        auto = false; if (tw) tw.stop();
        const p0 = p;
        tw = S.anim(0.7, (t) => { p = p0 * (1 - t); layout(); }, () => { mode = 'none'; layout(); });
      }
    };
    sc.enter = () => {
      if (!auto) return;
      setTimeout(() => { if (auto && sc.root.visible) { run('phys'); if (S.press) S.press('phys'); } }, 900);
    };
    sc.views.main = { az: 0.5, pol: 1.15, dist: 10.5, target: [0, 1.15, 0], fit: 4.8, auto: 0.12 };
  });
})();
