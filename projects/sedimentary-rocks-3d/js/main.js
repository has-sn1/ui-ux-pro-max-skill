/* The stacked lesson page, the separate quiz page, the section rail and stage controls. */
(() => {
  const S = window.S || {};
  const $ = (id) => document.getElementById(id);
  const app = $('app'), deck = $('deck'), slides = [...deck.querySelectorAll('.slide')], rail = $('rail');
  const quizPage = $('quizpage'), toQuiz = $('toquiz'), hint = $('hint'), stage = $('stage');
  const ctls = [...document.querySelectorAll('.ctl')];
  rail.innerHTML = slides.map((s, i) => `<button type="button" data-i="${i}" aria-label="${s.dataset.short}"><span aria-hidden="true">${s.dataset.short}</span></button>`).join('');
  const dots = [...rail.children];
  const idxOf = (n) => slides.findIndex((s) => s.dataset.name === n);
  const last = slides.length - 1;
  const phone = matchMedia('(max-width:599px)');
  const setHash = (h) => { try { history.replaceState(null, '', '#' + h); } catch (e) { /* sandboxed */ } };

  let mode = 'lesson', cur = -1, seen = 0, lock = -1, lockT = 0, pin = -1, pinY = 0, actT = 0;
  const setActive = (i) => {
    if (mode !== 'lesson' || i < 0 || i === cur) return;
    cur = seen = i;
    const s = slides[i];
    slides.forEach((x, j) => x.classList.toggle('cur', j === i));
    dots.forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false'));
    ctls.forEach((c) => c.classList.toggle('on', c.dataset.for === s.dataset.name));
    hint.textContent = s.dataset.hint || ''; hint.hidden = !s.dataset.hint;
    if (S.go) S.go(s.dataset.scene, s.dataset.view);
    setHash(s.dataset.name);
  };

  /* the section that crosses the reading line drives the 3D stage */
  const readY = () => {
    if (phone.matches) { const h = stage.offsetHeight; return h + (innerHeight - h) * 0.3; }
    return innerHeight * 0.42;
  };
  const measure = () => {
    if (mode !== 'lesson') return;
    if (pin >= 0) { if (Math.abs(scrollY - pinY) < 160) return; pin = -1; }
    const y = readY();
    let i = 0;
    for (let k = 0; k < slides.length; k++) if (slides[k].getBoundingClientRect().top <= y) i = k;
    if (lock >= 0) { if (i !== lock) return; lock = -1; }
    setActive(i);
  };
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; measure(); });
  }, { passive: true });
  addEventListener('scrollend', () => { if (lock >= 0) { lock = -1; measure(); } });
  addEventListener('resize', measure);

  const goTo = (i, smooth = true) => {
    i = Math.max(0, Math.min(last, i));
    pin = -1;
    lock = i; clearTimeout(lockT); lockT = setTimeout(() => { lock = -1; measure(); }, 1500);
    slides[i].scrollIntoView({ behavior: smooth && !S.reduce ? 'smooth' : 'auto', block: 'start' });
    setActive(i);
  };

  /* the lesson and the quiz are two separate pages */
  const openQuiz = () => {
    if (mode === 'quiz') return;
    mode = 'quiz'; app.dataset.mode = 'quiz';
    deck.hidden = true; quizPage.hidden = false; rail.hidden = true; toQuiz.hidden = true;
    slides.forEach((x) => x.classList.remove('cur'));
    ctls.forEach((c) => c.classList.remove('on'));
    hint.textContent = 'كل إجابة صحيحة تضيف طبقة إلى صخرك'; hint.hidden = false;
    if (S.go) S.go('quiz');
    setHash('quiz');
    scrollTo({ top: 0, behavior: 'auto' });
  };
  const openLesson = (i, smooth = true) => {
    if (mode !== 'lesson') {
      mode = 'lesson'; app.dataset.mode = 'lesson';
      quizPage.hidden = true; deck.hidden = false; rail.hidden = false; toQuiz.hidden = false;
      cur = -1; smooth = false;
    }
    goTo(i, smooth);
  };

  /* full screen, where the browser allows it */
  const fs = $('fs'), root = document.documentElement;
  if (fs && document.fullscreenEnabled && root.requestFullscreen) {
    fs.hidden = false;
    fs.addEventListener('click', () => {
      try {
        const p = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen();
        if (p && p.catch) p.catch(() => { fs.hidden = true; });
      } catch (err) { fs.hidden = true; }
    });
    document.addEventListener('fullscreenchange', () => {
      const on = !!document.fullscreenElement;
      fs.setAttribute('aria-pressed', String(on));
      fs.setAttribute('aria-label', on ? 'الخروج من ملء الشاشة' : 'ملء الشاشة');
    });
  }

  /* toggle groups: keep every control for the same action in step */
  const pressables = () => {
    const s = slides[cur];
    if (!s || mode !== 'lesson') return [];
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
    if (g) {
      e.preventDefault();
      const n = g.dataset.go;
      if (n === 'quiz') openQuiz();
      else openLesson(n === 'lesson' ? seen : Math.max(0, idxOf(n)));
      return;
    }
    const t = e.target.closest('#rail button');
    if (t) { openLesson(+t.dataset.i); return; }
    const a = e.target.closest('[data-act]');
    if (a) {
      const sec = a.closest('.slide'), k = sec ? slides.indexOf(sec) : -1;
      clearTimeout(actT);
      if (k >= 0 && k !== cur) {
        /* a card in a section that is not on the stage yet: bring its scene first, then act */
        lock = -1; pin = k; pinY = scrollY;
        setActive(k);
        actT = setTimeout(() => { if (S.act) S.act(a.dataset.act, a); press(a.dataset.act); }, 260);
        return;
      }
      if (S.act) S.act(a.dataset.act, a);
      press(a.dataset.act);
      return;
    }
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
    msg.textContent = score === qs.length ? 'ممتاز! أجبت عن جميع الأسئلة إجابة صحيحة.' : score >= 3 ? 'أحسنت. راجع ما فاتك في القائمة التالية.' : 'راجع الدرس ثم أعد المحاولة.';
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
    if (quizPage.getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: S.reduce ? 'auto' : 'smooth' });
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
    scrollTo({ top: 0, behavior: 'auto' });
  });
  showQ(0);

  /* ---------- start, and keep place across live reloads ---------- */
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ slide: slides[seen] ? slides[seen].dataset.name : 'cover', mode, answers: answers.slice(), qi }));
  const route = () => {
    const h = location.hash.slice(1);
    if (h === 'quiz') { openQuiz(); return; }
    const i = idxOf(h);
    if (i >= 0 && (mode !== 'lesson' || i !== cur)) openLesson(i);
  };
  const start = (data) => {
    data = data || {};
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (Array.isArray(data.answers) && data.answers.length) {
      if (S.prebuild) S.prebuild(['quiz']);
      data.answers.forEach((j, k) => { if (typeof j === 'number' && qs[k]) choose(k, j, true); });
      qi = Math.max(0, Math.min(qs.length - 1, data.qi || 0));
      showQ(qi);
    }
    const h = location.hash.slice(1);
    if (h === 'quiz' || (!h && data.mode === 'quiz')) openQuiz();
    else {
      let i = idxOf(h);
      if (i < 0 && data.slide) i = idxOf(data.slide);
      i = Math.max(0, i);
      if (i > 0) goTo(i, false); else { scrollTo(0, 0); setActive(0); }
    }
    if (S.prebuild) {
      const order = [...new Set(slides.map((s) => s.dataset.scene)), 'quiz'];
      let k = 0;
      const step = () => { if (k < order.length) { S.prebuild([order[k++]]); setTimeout(step, 260); } };
      setTimeout(step, 1600);
    }
  };
  window.addEventListener('hashchange', route);
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});
})();
