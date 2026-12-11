/* Slides, navigation, stage controls and the quiz. */
(() => {
  const S = window.S || {};
  const $ = (id) => document.getElementById(id);
  const deck = $('deck'), slides = [...deck.querySelectorAll('.slide')], toc = $('toc');
  const hint = $('hint'), pg = $('pg'), ct = $('ct'), pf = $('pf'), prev = $('prev'), next = $('next');
  const ctls = [...document.querySelectorAll('.ctl')];
  toc.innerHTML = slides.map((s, i) => `<button type="button" data-i="${i}">${s.dataset.short}</button>`).join('');
  const idxOf = (n) => slides.findIndex((s) => s.dataset.name === n);

  let cur = -1, lock = -1, lockT = 0;
  const setActive = (i) => {
    if (i === cur || i < 0) return;
    cur = i;
    const s = slides[i], page = s.dataset.page;
    pg.textContent = (page.includes('–') ? 'الصفحات ' : 'صفحة ') + page;
    ct.textContent = `${i + 1} / ${slides.length}`;
    pf.style.width = ((i + 1) / slides.length * 100) + '%';
    prev.disabled = i === 0; next.disabled = i === slides.length - 1;
    [...toc.children].forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false'));
    const tb = toc.children[i];
    if (tb && toc.offsetParent) toc.scrollTo({ left: tb.offsetLeft - toc.clientWidth / 2 + tb.clientWidth / 2, behavior: S.reduce ? 'auto' : 'smooth' });
    ctls.forEach((c) => c.classList.toggle('on', c.dataset.for === s.dataset.name));
    hint.textContent = s.dataset.hint || ''; hint.hidden = !s.dataset.hint;
    if (S.go) S.go(s.dataset.scene, s.dataset.view);
    try { history.replaceState(null, '', '#' + s.dataset.name); } catch (e) { /* sandboxed */ }
  };
  const slideObs = new IntersectionObserver((es) => {
    for (const e of es) {
      if (!e.isIntersecting || e.intersectionRatio < 0.6) continue;
      const i = slides.indexOf(e.target);
      if (lock >= 0) { if (i !== lock) continue; lock = -1; }
      setActive(i);
    }
  }, { root: deck, threshold: [0.6] });
  slides.forEach((s) => slideObs.observe(s));
  const goTo = (i, smooth = true) => {
    i = Math.max(0, Math.min(slides.length - 1, i));
    lock = i; clearTimeout(lockT); lockT = setTimeout(() => { lock = -1; }, 1400);
    slides[i].scrollIntoView({ behavior: smooth && !S.reduce ? 'smooth' : 'auto', block: 'nearest', inline: 'start' });
    slides[i].scrollTop = 0;
    setActive(i);
  };
  prev.addEventListener('click', () => goTo(cur - 1));
  next.addEventListener('click', () => goTo(cur + 1));
  document.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(cur + 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(cur - 1); }
  });

  /* toggle groups: keep every control for the same action in step */
  const pressables = () => {
    const s = slides[cur];
    if (!s) return [];
    return [...s.querySelectorAll('[data-act][aria-pressed]'), ...document.querySelectorAll(`.ctl[data-for="${s.dataset.name}"] [data-act][aria-pressed]`)];
  };
  const press = (act) => {
    const els = pressables();
    if (act === 'reset') { els.forEach((b) => b.setAttribute('aria-pressed', 'false')); return; }
    if (!els.some((b) => b.dataset.act === act)) return;
    els.forEach((b) => b.setAttribute('aria-pressed', b.dataset.act === act ? 'true' : 'false'));
  };
  S.press = press;

  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); const i = idxOf(g.dataset.go); if (i >= 0) goTo(i); return; }
    const t = e.target.closest('#toc button');
    if (t) { goTo(+t.dataset.i); return; }
    const a = e.target.closest('[data-act]');
    if (a) { if (S.act) S.act(a.dataset.act, a); press(a.dataset.act); return; }
    const u = e.target.closest('[data-ui]');
    if (!u) return;
    if (u.dataset.ui === 'next') goTo(cur + 1);
    if (u.dataset.ui === 'answer') {
      const ans = $('ans'), open = ans.hidden;
      ans.hidden = !open; u.setAttribute('aria-expanded', String(open));
      u.textContent = open ? 'أخفِ الإجابة' : 'اعرض الإجابة';
    }
  });
  document.addEventListener('input', (e) => {
    const r = e.target.closest && e.target.closest('input[data-range]');
    if (r && S.range) S.range(r.dataset.range, +r.value, r);
  });

  /* ---------- quiz ---------- */
  const qs = [...document.querySelectorAll('#qz .qq')];
  const qn = $('qn'), qsc = $('qs'), qb = $('qb'), qnext = $('qnext'), res = $('res'), sc = $('sc'), msg = $('msg'), rev = $('rev');
  let qi = 0, score = 0, answers = [];
  const showQ = (i) => {
    qs.forEach((q, j) => { q.hidden = j !== i; });
    qn.textContent = `السؤال ${i + 1} من ${qs.length}`;
    qb.style.width = (i / qs.length * 100) + '%';
    qnext.hidden = !qs[i].dataset.done; res.hidden = true;
  };
  const choose = (i, j, quiet) => {
    const q = qs[i];
    if (q.dataset.done) return;
    q.dataset.done = '1';
    const c = +q.dataset.c, opts = [...q.querySelectorAll('.opt')], ok = j === c, fb = q.querySelector('.fbt');
    answers[i] = j;
    if (ok) score++;
    opts.forEach((x, k) => { x.disabled = true; if (k === c) x.classList.add('ok'); else if (k === j) x.classList.add('bad'); });
    fb.hidden = false; fb.className = 'fbt ' + (ok ? 'ok' : 'bad');
    fb.querySelector('b').textContent = ok ? 'إجابة صحيحة' : 'إجابة غير صحيحة. الصحيح: ' + opts[c].querySelector('span').textContent;
    qsc.textContent = 'الطبقات: ' + score;
    qb.style.width = ((i + 1) / qs.length * 100) + '%';
    qnext.hidden = false;
    qnext.textContent = i === qs.length - 1 ? 'اعرض النتيجة' : 'السؤال التالي';
    if (S.quiz) S.quiz.add(ok);
    if (!quiet) qnext.focus({ preventScroll: true });
  };
  qs.forEach((q, i) => q.querySelectorAll('.opt').forEach((o, j) => o.addEventListener('click', () => choose(i, j))));
  const finish = () => {
    qs.forEach((q) => { q.hidden = true; });
    qnext.hidden = true; res.hidden = false;
    qn.textContent = 'انتهى الاختبار'; qb.style.width = '100%';
    sc.textContent = String(score);
    msg.textContent = score === qs.length ? 'ممتاز! أجبت عن جميع الأسئلة إجابة صحيحة.' : score >= 3 ? 'أحسنت. راجع ما فاتك في القائمة التالية.' : 'راجع شرائح الدرس ثم أعد المحاولة.';
    rev.textContent = '';
    qs.forEach((q, i) => {
      const c = +q.dataset.c, ok = answers[i] === c;
      const li = document.createElement('li'); li.className = ok ? 'ok' : 'bad';
      const b = document.createElement('b'); b.textContent = (ok ? 'صحيحة: ' : 'راجعها: ');
      const t = document.createElement('span'); t.textContent = q.querySelector('.qt').textContent + ' ';
      const a = document.createElement('span'); a.textContent = '← ' + q.querySelectorAll('.opt span')[c].textContent;
      li.append(b, t, a); rev.append(li);
    });
    if (S.quiz) S.quiz.done(score);
  };
  qnext.addEventListener('click', () => { if (qi < qs.length - 1) { qi++; showQ(qi); qs[qi].querySelector('.opt').focus({ preventScroll: true }); } else finish(); });
  $('qre').addEventListener('click', () => {
    qi = 0; score = 0; answers = [];
    qs.forEach((q) => {
      delete q.dataset.done;
      q.querySelectorAll('.opt').forEach((o) => { o.disabled = false; o.classList.remove('ok', 'bad'); });
      q.querySelector('.fbt').hidden = true;
    });
    qsc.textContent = 'الطبقات: 0';
    if (S.quiz) S.quiz.reset();
    showQ(0);
  });
  showQ(0);

  /* ---------- start, and keep place across live reloads ---------- */
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ slide: slides[cur] ? slides[cur].dataset.name : 'cover', answers: answers.slice(), qi }));
  const start = (data) => {
    data = data || {};
    const h = location.hash.slice(1);
    let i = idxOf(h);
    if (i < 0 && data.slide) i = idxOf(data.slide);
    goTo(Math.max(0, i), false);
    if (Array.isArray(data.answers) && data.answers.length) {
      const tryRestore = () => {
        data.answers.forEach((j, k) => { if (typeof j === 'number') choose(k, j, true); });
        qi = Math.min(qs.length - 1, data.qi || 0);
        if (answers.length === qs.length && qs.every((q) => q.dataset.done) && data.qi === qs.length - 1) showQ(qi); else showQ(qi);
      };
      tryRestore();
    }
    if (S.prebuild) {
      const order = [...new Set(slides.map((s) => s.dataset.scene))];
      let k = 0;
      const step = () => { if (k < order.length) { S.prebuild([order[k++]]); setTimeout(step, 260); } };
      setTimeout(step, 1600);
    }
  };
  window.addEventListener('hashchange', () => { const i = idxOf(location.hash.slice(1)); if (i >= 0 && i !== cur) goTo(i); });
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});
})();
