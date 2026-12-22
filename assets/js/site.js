/* Leaders Towers: motion and interaction. GSAP + ScrollTrigger + SplitText + Lenis, Three.js on the home page. */
(() => {
  const doc = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rtl = doc.dir === 'rtl', dir = rtl ? -1 : 1, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = JSON.parse($('#i18n')?.textContent || '{}');
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
  CustomEase.create('rise', '.22,.8,.18,1');
  gsap.defaults({ ease: 'rise', duration: 1 });
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (still) doc.classList.add('still');

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!still) {
    lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  }
  const scrollToY = (y, now) => lenis ? lenis.scrollTo(y, { immediate: now, duration: 1.3 }) : scrollTo(0, y);

  /* ---------- page change: nine columns rise like the skyline ---------- */
  const pt = $('.pt'), cols = $$('.pt i'), order = [3, 5, 1, 7, 0, 8, 2, 6, 4], ss = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } }, del: k => { try { sessionStorage.removeItem(k); } catch { } } };
  const clearPt = () => { doc.classList.remove('pt-in'); gsap.set(pt, { visibility: 'hidden' }); gsap.set(cols, { scaleY: 0 }); };
  let arriving = 0;
  if (doc.classList.contains('pt-in') && !still) {
    arriving = 0.45; gsap.set(pt, { visibility: 'visible' }); gsap.set(cols, { scaleY: 1, transformOrigin: 'top' });
    gsap.timeline({ onComplete: clearPt }).to('.pt .mk', { opacity: 0, duration: .25 }).to(cols, { scaleY: 0, duration: .8, ease: 'power3.inOut', stagger: i => order[i] * .035 }, .05);
  } else doc.classList.remove('pt-in');
  addEventListener('pageshow', e => { if (e.persisted) { clearPt(); ss.del('pt'); } });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return;
    if (u.pathname === location.pathname && u.search === location.search) { if (u.hash) { const t = $(u.hash); if (t) { e.preventDefault(); scrollToY(t.getBoundingClientRect().top + scrollY); t.focus({ preventScroll: true }); } } return; }
    if (still) return;
    e.preventDefault(); ss.set('pt', '1');
    gsap.set(pt, { visibility: 'visible' }); gsap.set(cols, { transformOrigin: 'bottom' });
    gsap.timeline({ onComplete: () => { location.href = a.href; } }).to(cols, { scaleY: 1, duration: .6, ease: 'power3.inOut', stagger: i => order[i] * .03 }).to('.pt .mk', { opacity: 1, duration: .2 }, .45);
  });

  /* ---------- header + menu ---------- */
  const hd = $('.hd'), burger = $('.burger'), menu = $('.menu'); let last = scrollY;
  const onScroll = () => { const y = scrollY; hd.classList.toggle('solid', y > innerHeight * .4 && y < last); if (Math.abs(y - last) > 6 || y < 10) { hd.classList.toggle('up', y > last && y > 160); last = y; } if (y < 10) hd.classList.remove('solid'); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  hd.addEventListener('focusin', () => hd.classList.remove('up'));
  const setMenu = o => { doc.classList.toggle('menu-open', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? T.close : T.menu); menu.inert = !o; o ? lenis?.stop() : lenis?.start(); if (o && !still) gsap.from('.menu li', { yPercent: 60, opacity: 0, duration: .7, stagger: .05, delay: .15 }); };
  menu.inert = true; burger.addEventListener('click', () => setMenu(!doc.classList.contains('menu-open')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && doc.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
  matchMedia('(min-width:1181px)').addEventListener('change', e => e.matches && setMenu(false));

  /* ---------- reveals ---------- */
  function reveals() {
    if (still) return;
    $$('[data-split]').forEach(el => SplitText.create(el, {
      type: 'lines', autoSplit: true, onSplit: s => {
        gsap.set(el, { opacity: 1 });
        return gsap.from(s.lines, { yPercent: 70, opacity: 0, duration: 1.15, stagger: .09, delay: el.closest('.op,.city-copy') ? arriving : 0, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
      }
    }));
    ScrollTrigger.batch('[data-r]', { start: 'top 92%', once: true, onEnter: b => gsap.fromTo(b, { y: 36, opacity: 0 }, { y: 0, opacity: 1, stagger: .08, duration: 1, delay: scrollY < 40 ? arriving : 0, overwrite: true }) });
    $$('[data-img]').forEach(el => { const im = $('img,video', el); const tl = gsap.timeline({ scrollTrigger: { trigger: el.parentElement, start: 'top 85%', once: true } }); tl.to(el, { clipPath: 'inset(0% 0 0)', duration: 1.3 }); if (im) tl.from(im, { scale: 1.25, duration: 1.6 }, 0); });
    $$('[data-par]').forEach(el => gsap.fromTo(el, { yPercent: 0 }, { yPercent: -12, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
    $$('[data-n]').forEach(el => { const n = +el.dataset.n, o = { v: 0 }; ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(o, { v: n, duration: 1.8, ease: 'power2.out', onUpdate: () => { el.firstChild.nodeValue = Math.round(o.v); } }) }); });
    $$('.ft-m .mk').forEach(m => gsap.from($$('path', m), { yPercent: 115, duration: 1.2, stagger: { each: .05, from: 'end' }, scrollTrigger: { trigger: m, start: 'top 95%', once: true } }));
  }

  /* ---------- hero: plan to city ---------- */
  async function city() {
    const el = $('.city'); if (!el) return;
    const flat = () => { el.classList.add('flat'); ScrollTrigger.refresh(); };
    if (still) return flat();
    let c; try {
      const t = document.createElement('canvas'); if (!t.getContext('webgl2')) throw 0;
      const m = await import(new URL('city.js' + el.dataset.v, document.querySelector('script[data-site]').src).href);
      c = m.createCity($('canvas', el), JSON.parse(el.dataset.boxes), { rtl });
    } catch (e) { return flat(); }
    const s = c.state; let on = true;
    const slot = () => { const a = hd.offsetHeight, h = $('.city-copy h1', el); let t = 0, n = h; while (n && n !== el) { t += n.offsetTop; n = n.offsetParent; } s.slot = { cy: a + (t - a) / 2, h: Math.max(80, t - a) }; }; slot();
    window.__city = c;
    gsap.to(s, { intro: 1, duration: 2.6, delay: arriving, ease: 'none' });
    new IntersectionObserver(([e]) => { on = e.isIntersecting; }).observe(el);
    gsap.ticker.add(() => { if (on && !document.hidden) c.render(); });
    let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw || matchMedia('(hover:hover)').matches) { rw = innerWidth; c.resize(); slot(); } });
    if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { s.mx = e.clientX / innerWidth * 2 - 1; s.my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: .6 } });
    const show = (q, a, b, end) => { tl.fromTo(q, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .06 }, a); if (!end) tl.to(q, { autoAlpha: 0, y: -40, duration: .05 }, b); };
    tl.to(s, { p: 1, duration: 1 }, 0).to('.city-copy', { autoAlpha: 0, y: -70, duration: .1 }, .03).to('.cue', { autoAlpha: 0, duration: .04 }, .01);
    show('.cap.a', .19, .36); show('.cap.b', .5, .68); show('.cap.c', .82, 0, true);
    tl.fromTo('.city-scrim', { opacity: 0 }, { opacity: 1, duration: .1 }, .44).to('.city-fade', { opacity: .5, duration: .1 }, .78).to('.city-fade', { opacity: 1, duration: .04 }, .96);
    ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom top', onUpdate: t => hd.classList.toggle('on-night', t.progress > .42) });
  }

  /* ---------- statement lights up as you read ---------- */
  function say() {
    const el = $('.say'); if (!el || still) return;
    SplitText.create(el, { type: 'words', autoSplit: true, onSplit: s => gsap.fromTo([...s.words, ...$$('.pic', el)].sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1), { opacity: .16 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 55%', scrub: .4 } }) });
  }

  /* ---------- three ways ---------- */
  function ways() {
    const w = $$('.way'); if (!w.length) return;
    const set = x => w.forEach(y => { y.classList.toggle('on', y === x); });
    w.forEach(x => { x.addEventListener('pointerenter', e => e.pointerType === 'mouse' && set(x)); x.addEventListener('focus', () => set(x)); x.addEventListener('click', e => { if (!x.classList.contains('on')) { e.preventDefault(); set(x); } }, true); });
  }

  /* ---------- the lift ---------- */
  function lift() {
    const el = $('.lift'); if (!el) return;
    const stops = $$('.stop', el), pics = $$('.car-in>img', el), btns = $$('.panel button', el), no = $('.lift-no', el), n = stops.length; let cur = -1;
    const at = i => {
      if (i === cur) return; const up = i > cur; cur = i; no.textContent = stops[i].dataset.f;
      btns.forEach((b, k) => { b.classList.toggle('on', k === i); k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
      stops.forEach((s, k) => gsap.to(s, { autoAlpha: k === i ? 1 : 0, y: k === i ? 0 : (k < i ? -30 : 30), duration: still ? 0 : .45, overwrite: true }));
      pics.forEach((p, k) => gsap.set(p, { opacity: k === i ? 1 : 0 }));
      gsap.set('.car-top svg:first-child', { opacity: up ? 1 : .25 }); gsap.set('.car-top svg:last-child', { opacity: up ? .25 : 1 });
      if (!still) gsap.fromTo(no, { yPercent: up ? 22 : -22, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, overwrite: true });
    };
    const L = $('.door.l', el), R = $('.door.r', el);
    /* one floor = closed, open, hold, closed. The first arrives half open, the last stays open. */
    const open = p => { const f = p * n, i = Math.min(n - 1, Math.floor(f)), t = f - i; let o = t < .28 ? t / .28 : t > .8 ? (1 - t) / .2 : 1; if (i === 0 && t < .28) o = .35 + .65 * o; if (i === n - 1 && t > .28) o = 1; o = o * o * (3 - 2 * o); return [i, o, t]; };
    ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: s => draw(s.progress), onRefresh: s => draw(s.progress) });
    function draw(p) { const [i, o, t] = open(p); at(i); gsap.set(L, { xPercent: -100 * o }); gsap.set(R, { xPercent: 100 * o }); gsap.set(pics[i], { scale: still ? 1 : 1.14 - .12 * t }); }
    draw(0);
    btns.forEach((b, i) => b.addEventListener('click', () => { const top = el.getBoundingClientRect().top + scrollY, len = el.offsetHeight - innerHeight; scrollToY(top + len * (i + .5) / n); }));
  }

  /* ---------- gallery walk ---------- */
  function walk() {
    const el = $('.walk'); if (!el) return; const t = $('.walk-t', el);
    gsap.matchMedia().add('(min-width:901px) and (prefers-reduced-motion:no-preference)', () => {
      const dist = () => t.scrollWidth - innerWidth;
      const im = $$('.shot img', t), drift = () => im.forEach(m => { const r = m.parentElement.getBoundingClientRect(), c = (r.left + r.width / 2) / innerWidth - .5; if (c > -1 && c < 1) gsap.set(m, { xPercent: c * -9 }); });
      gsap.to(t, { x: () => -dir * dist(), ease: 'none', onUpdate: drift, scrollTrigger: { trigger: el, start: 'top top', end: () => '+=' + dist() * .9, pin: true, scrub: .5, invalidateOnRefresh: true, anticipatePin: 1 } }); drift();
    });
    gsap.matchMedia().add('(min-width:901px) and (prefers-reduced-motion:reduce)', () => { el.style.overflowX = 'auto'; });
  }

  /* ---------- lightbox ---------- */
  function lightbox() {
    const b = $$('[data-lb]'), d = $('.lb'); if (!b.length || !d) return; const im = $('img', d), cap = $('.lb-c', d); let i = 0;
    const go = k => { i = (k + b.length) % b.length; im.src = b[i].dataset.lb; im.alt = b[i].dataset.c; cap.textContent = b[i].dataset.c + '  ' + (i + 1) + ' / ' + b.length; if (!still) gsap.fromTo(im, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: .5 }); };
    b.forEach((x, k) => x.addEventListener('click', () => { go(k); d.showModal(); lenis?.stop(); }));
    d.addEventListener('close', () => { lenis?.start(); b[i].focus({ preventScroll: true }); });
    d.addEventListener('click', e => { const a = e.target.closest('button')?.dataset.a; if (a === 'x' || e.target.classList.contains('lb-f')) d.close(); if (a === 'n') go(i + 1); if (a === 'p') go(i - 1); });
    d.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(i + dir); if (e.key === 'ArrowLeft') go(i - dir); });
  }

  /* ---------- map ---------- */
  function map() {
    const pins = $$('.pin'), pl = $$('.place'); if (!pins.length) return;
    const set = id => { pins.forEach(p => p.classList.toggle('on', p.dataset.id === id)); pl.forEach(p => { const o = p.dataset.id === id; p.classList.toggle('on', o); $('button', p).setAttribute('aria-expanded', o); }); setTimeout(() => ScrollTrigger.refresh(), 750); };
    pins.forEach(p => p.addEventListener('click', () => set(p.dataset.id))); pl.forEach(p => $('button', p).addEventListener('click', () => set(p.dataset.id)));
    if (!still) $$('.rd').forEach((r, i) => { const l = r.getTotalLength() + 20; gsap.fromTo(r, { strokeDasharray: l, strokeDashoffset: l }, { strokeDashoffset: 0, duration: 1.6, delay: i * .1, ease: 'power2.inOut', scrollTrigger: { trigger: '.map-s', start: 'top 78%', once: true }, onComplete: () => r.removeAttribute('style') }); });
  }

  /* ---------- about: through the letters ---------- */
  function gate() {
    const g = $('.gate'); if (!g) return; const hole = $('.gm g', g), sheet = $('.gm .sheet', g);
    if (still) { g.style.height = 'auto'; $('.gm', g).remove(); return; }
    /* scale around the solid stroke of the lam, so the last thing to pass the camera is glass, not paper */
    const o = { k: 1 }, cx = 500, cy = 350, fx = 25.75, fy = 13, base = 13;
    const set = () => { const k = base * o.k, t = Math.min(1, (o.k - 1) / 6), px = cx + (fx - 15.25) * base * (1 - t) - fx * k, py = cy + (fy - 10) * base * (1 - t) - fy * k; hole.setAttribute('transform', `translate(${px} ${py}) scale(${k})`); }; set();
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: g, start: 'top top', end: 'bottom bottom', scrub: .4 } })
      .to(o, { k: 60, duration: .72, ease: 'power3.in', onUpdate: set }, 0).to(sheet, { opacity: 0, duration: .05 }, .7).from('.gate-pin>img', { scale: 1.18, duration: 1 }, 0).from('.gate-c', { autoAlpha: 0, y: 60, duration: .2 }, .76);
  }
  /* ---------- about: six trades stack into one tower ---------- */
  function build() {
    const s = $$('.slab'), st = $$('.step'); if (!s.length || still) return;
    st.forEach((x, i) => gsap.from(s[i], { y: () => -innerHeight * .7, opacity: 0, ease: 'power2.in', scrollTrigger: { trigger: x, start: i ? 'top 78%' : 'top 95%', end: i ? 'top 38%' : 'top 50%', scrub: .4 } }));
  }

  /* ---------- services filter ---------- */
  function filt() {
    const b = $$('.filt button'), t = $$('.tile'); if (!b.length) return; const live = $('.filt-n');
    b.forEach(x => x.addEventListener('click', () => { const k = x.dataset.k; b.forEach(y => y.setAttribute('aria-pressed', y === x)); let n = 0; t.forEach(y => { const on = k === 'all' || y.dataset.k === k; n += on; y.classList.toggle('off', !on); y.classList.toggle('lit', on && k !== 'all'); }); live.textContent = T.shown.replace('#', n); }));
  }

  /* ---------- office planner ---------- */
  function planner() {
    const f = $('.mad'); if (!f) return; const q = n => f.elements[n], k = $$('.plan-k rect'), note = $('.plan-n'), a = $('.plan-go'), base = a.getAttribute('href');
    const up = () => {
      const t = q('type').value, term = q('term'), place = q('place');
      if (t === 'open') { term.value = 'year'; } term.disabled = t === 'open'; if (t !== 'open' && term.dataset.f) { term.value = term.dataset.f; }
      [...place.options].forEach(o => { o.hidden = o.disabled = t !== 'show' && o.value === 'complex'; }); if (place.selectedOptions[0]?.disabled) place.value = 'any';
      const n = { s: 4, m: 14, l: 30, x: 54 }[q('size').value]; k.forEach(r => r.classList.toggle('on', +r.dataset.o < n));
      note.textContent = T.plan[t];
      a.href = base + '?' + new URLSearchParams({ type: t, size: q('size').value, term: term.value, place: place.value, start: q('start').value });
    };
    q('term').addEventListener('change', e => { e.target.dataset.f = e.target.value; }); f.addEventListener('change', up); f.addEventListener('submit', e => e.preventDefault()); up();
  }

  /* ---------- video tours ---------- */
  function tours() {
    $$('.tour figure').forEach(g => { const v = $('video', g), b = $('button', g); const lab = () => { b.textContent = v.paused ? T.play : T.pause; }; let hold = still; v.addEventListener('play', lab); v.addEventListener('pause', lab); lab(); b.addEventListener('click', () => { hold = !v.paused; v.paused ? v.play() : v.pause(); }); new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!hold) v.play().catch(() => { }); } else v.pause(); }, { threshold: .35 }).observe(g); });
  }

  /* ---------- contact: composes an email, nothing is stored or sent by the page ---------- */
  function form() {
    const f = $('.form'); if (!f) return; const p = new URLSearchParams(location.search), o = T.opts, m = f.elements.message;
    if (p.get('type') && o.type[p.get('type')]) m.value = T.prefill.replace('{type}', o.type[p.get('type')]).replace('{size}', o.size[p.get('size')] || '').replace('{term}', o.term[p.get('term')] || '').replace('{place}', o.place[p.get('place')] || '').replace('{start}', o.start[p.get('start')] || '');
    const bad = (i, t) => { i.setAttribute('aria-invalid', !!t); $('#' + i.id + '-e').textContent = t; return !!t; };
    const test = i => { const v = i.value.trim(); if (!v) return bad(i, T.need); if (i.type === 'email' && !/^\S+@\S+\.\S{2,}$/.test(v)) return bad(i, T.mail); if (i.type === 'tel' && v.replace(/\D/g, '').length < 9) return bad(i, T.tel); return bad(i, ''); };
    const all = [...f.elements].filter(i => i.name); all.forEach(i => i.addEventListener('blur', () => i.value && test(i)));
    f.addEventListener('submit', e => { e.preventDefault(); const no = all.filter(test); if (no.length) return no[0].focus(); const g = n => f.elements[n].value.trim(); location.href = `mailto:${f.dataset.to}?subject=${encodeURIComponent(T.subject + ' - ' + g('name'))}&body=${encodeURIComponent(`${g('message')}\n\n${g('name')}\n${g('phone')}\n${g('email')}`)}`; $('.form-ok').textContent = T.sent; });
  }

  /* ---------- go ---------- */
  ways(); filt(); planner(); tours(); form(); lightbox(); map();
  const start = () => { doc.classList.add('ready'); city(); walk(); lift(); gate(); build(); say(); reveals(); ScrollTrigger.sort(); ScrollTrigger.refresh(); if (location.hash) { const t = $(location.hash); if (t) scrollToY(t.getBoundingClientRect().top + scrollY, true); } };
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1400))]).then(start);
  addEventListener('load', () => ScrollTrigger.refresh());
})();
