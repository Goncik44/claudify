// spotmod: ruch calego interfejsu. Trzy zasady: sprezyny zamiast zwyklych krzywych (wszystko lekko odbija),
// elastyczna reakcja pod palcem (scisniecie i odskok) i swiatlo, ktore idzie za kursorem.
// Wylaczone w Trybie Lekkim i przy ograniczonym ruchu w systemie.
(() => {
  window.__smAnim?.stop();
  const root = document.documentElement;

  // sprezyna tlumiona zapisana jako easing linear(): mniejsze zeta = mocniejsze odbicie
  const spring = (zeta) => {
    if (!CSS.supports('animation-timing-function', 'linear(0, 1)')) return `cubic-bezier(.34,${(2.4 - zeta * 1.4).toFixed(2)},.5,1)`;
    const w = Math.log(500) / zeta, wd = w * Math.sqrt(1 - zeta * zeta);
    const points = Array.from({ length: 61 }, (_, i) => {
      const t = i / 60;
      return i === 60 ? 1 : +(1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta * w / wd) * Math.sin(wd * t))).toFixed(4);
    });
    return `linear(${points.join(',')})`;
  };
  const BOUNCE = spring(0.46), SOFT = spring(0.66), CALM = spring(0.84);
  // inne moduly (biblioteka, tekst piosenki) biora te same sprezyny z CSS
  root.style.setProperty('--sm-bounce', BOUNCE);
  root.style.setProperty('--sm-soft', SOFT);
  root.style.setProperty('--sm-calm', CALM);

  const still = () => window.Mod?.cfg?.lite || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const off = () => still() || document.getElementById('sm-viz')?.classList.contains('open');
  const flag = () => root.classList.toggle('sm-motion', !still());
  flag();
  const flagTimer = setInterval(flag, 1500);

  // ---------- style: dotyk, najechanie, swiatlo, wyskakujace okienka, ladowanie ----------
  const M = 'html.sm-motion';
  const BTN = ':is(#global-nav-bar,#main-view,[data-testid=now-playing-bar],#context-menu,#sm-panel,#Desktop_LeftSidebar_Id) button:not([data-testid=entity-header] button,[data-testid=entityTitle] button,[role=columnheader] button)';
  const TILE = '#main-view :is([data-encore-id=card],.CcRlyOo0u4fhd31I7iZq)';
  const ROW = '#main-view [data-testid=tracklist-row]';
  const LIB = '#Desktop_LeftSidebar_Id :is([role=row],[role=listitem])';
  const stagger = Array.from({ length: 16 }, (_, i) => `${M} #context-menu [role=menu]>*:nth-child(${i + 1}){animation-delay:${30 + i * 26}ms}`).join('');
  const css = Object.assign(document.createElement('style'), { id: 'sm-anim-css', textContent: `
    ${M} ${BTN},${M} ${TILE},${M} ${ROW},${M} ${LIB}{transition:scale .7s var(--sm-bounce),translate .7s var(--sm-soft),background-color .25s,color .25s,box-shadow .5s var(--sm-calm),filter .25s,opacity .25s}
    ${M} ${BTN}:hover{scale:1.12;transform:none!important}
    ${M} ${TILE}:hover{translate:0 -9px;scale:1.035;box-shadow:0 22px 44px rgba(0,0,0,.45)}
    ${M} ${ROW}:hover{translate:7px 0;box-shadow:-3px 0 0 var(--sm-accent,#1db954),0 10px 26px rgba(0,0,0,.3)}
    ${M} ${BTN}:active{scale:.8;transform:none!important;transition-duration:.1s;transition-timing-function:ease-out}
    ${M} #main-view .CcRlyOo0u4fhd31I7iZq:hover{translate:0 -4px;scale:1.012}
    ${M} #main-view .CcRlyOo0u4fhd31I7iZq:active{translate:0 0;scale:.97}
    ${M} ${TILE}:active{scale:.93;translate:0 0;transition-duration:.12s;transition-timing-function:ease-out}
    ${M} ${ROW}:active,${M} ${LIB}:active{scale:.965;transition-duration:.12s;transition-timing-function:ease-out}
    ${M} :is(${ROW},${TILE},${LIB},[data-testid=entity-header]) img{transition:scale .7s var(--sm-bounce),box-shadow .4s}
    ${M} ${ROW}:hover img:not([src*=equaliser]),${M} ${LIB}:hover img{scale:1.14}
    ${M} ${TILE}:hover img{scale:1.06}
    ${M} #sm-gear svg{transition:rotate .9s var(--sm-bounce)}${M} #sm-gear:hover svg{rotate:120deg}
    ${M} .sm-scrolling :is([data-testid=tracklist-row],[data-encore-id=card]):hover{translate:0 0;scale:1;box-shadow:none;transition:none}
    ${M} .sm-scrolling :is([data-testid=tracklist-row],[data-encore-id=card]):hover img{scale:1;transition:none}
    ${M} .sm-lit{background-image:radial-gradient(260px circle at var(--lx) var(--ly),color-mix(in srgb,var(--sm-accent,#1db954) 28%,transparent),transparent 72%)!important}

    ${M} #context-menu [role=menu]:not(#curation-sheet-list){animation:sm-menu .62s var(--sm-bounce) backwards;transform-origin:var(--sm-origin,top left)}
    ${M} #context-menu [role=menu]>*{animation:sm-item .6s var(--sm-soft) backwards}
    ${stagger}
    ${M} [data-tippy-root]>*:not(#context-menu){animation:sm-pop .55s var(--sm-bounce) backwards}
    ${M} #global-nav-bar .qL3G2YNAFXRYA0LQpliN{animation:sm-drop .7s var(--sm-soft) backwards;transform-origin:top center}
    ${M} #sm-panel{animation:sm-pop .7s var(--sm-bounce) backwards}
    ${M} #global-nav-bar input[data-testid=search-input]{transition:scale .6s var(--sm-bounce),background-color .3s}
    ${M} #global-nav-bar input[data-testid=search-input]:focus{scale:1.025}
    @keyframes sm-menu{from{opacity:0;scale:.45}}
    @keyframes sm-item{from{opacity:0;translate:0 -12px}}
    @keyframes sm-pop{from{opacity:0;scale:.65;translate:0 16px}}
    @keyframes sm-drop{from{opacity:0;scale:.92;translate:0 -22px}}

    .sm-fx{position:fixed;pointer-events:none;z-index:60}
    /* przejscie miedzy stronami to to samo co na starcie: slupki korektora i kafelek Claudify (tylko transform/opacity) */
    .sm-load{position:fixed;inset:0;z-index:9000;pointer-events:none;overflow:hidden}
    .sm-load .col{position:absolute;top:-44px;bottom:-44px;left:calc(var(--i) * 100% / 9);width:calc(100% / 9 + 1px);border-radius:34px;background:var(--sm-bg,#121212);animation:sm-up .24s cubic-bezier(.22,.9,.3,1) both;animation-delay:calc(.25s + var(--far) * 16ms);will-change:transform}
    .sm-load .col canvas{position:absolute;left:0;top:44px;width:100%;height:calc(100% - 88px);display:block}
    .sm-load .col::before,.sm-load .col::after{content:'';position:absolute;left:14px;right:14px;height:4px;border-radius:4px;background:var(--sm-accent,#1db954);box-shadow:0 0 26px 6px var(--sm-accent,#1db954)}
    .sm-load .col::before{top:0}.sm-load .col::after{bottom:0}
    .sm-load .mark{position:absolute;left:50%;top:50%;width:136px;height:136px;margin:-68px 0 0 -68px;animation:sm-markin .48s var(--sm-bounce) .3s both;will-change:transform}
    .sm-load .mark>div{position:absolute;inset:0;border-radius:50%}
    .sm-load .glow{inset:-100px!important;background:radial-gradient(circle,color-mix(in srgb,var(--sm-accent,#1db954) 50%,transparent),transparent 64%);animation:sm-breathe .7s ease-in-out infinite alternate;will-change:transform,opacity}
    .sm-load .rip{border:3px solid var(--sm-accent,#1db954);opacity:0;animation:sm-rip 1.2s cubic-bezier(.16,1,.3,1) .1s infinite;will-change:transform,opacity}
    .sm-load .rip.two{animation-delay:.7s}
    .sm-load .tile{border-radius:38px!important;background:linear-gradient(150deg,color-mix(in srgb,var(--sm-accent,#1db954) 62%,var(--sm-bg,#121212)),color-mix(in srgb,var(--sm-accent,#1db954) 14%,var(--sm-bg,#121212)) 52%,var(--sm-bg,#121212));box-shadow:inset 0 1.5px 0 rgba(255,255,255,.4),inset 0 0 0 1px rgba(255,255,255,.12),0 24px 60px rgba(0,0,0,.55)}
    .sm-load .ring{position:absolute;inset:20px;animation:sm-spin 1s cubic-bezier(.6,.2,.35,.85) infinite;will-change:transform}
    .sm-load .ring svg{display:block;width:100%;height:100%}
    .sm-load .eq{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:6px}
    .sm-load .eq div{width:8px;height:var(--h);border-radius:8px;background:linear-gradient(#fff,color-mix(in srgb,var(--sm-accent,#1db954) 55%,#fff));animation:sm-eqb .4s cubic-bezier(.45,0,.35,1) infinite alternate;animation-delay:var(--d);will-change:transform}
    .sm-load.go .col{animation:sm-away .44s cubic-bezier(.7,0,.22,1) both;animation-delay:calc(var(--far) * 34ms)}
    .sm-load.go .mark{animation:sm-bye .16s ease-in both}
    .sm-load.go .col{animation-delay:calc(90ms + var(--far) * 30ms)}
    @keyframes sm-up{from{transform:translateY(105%)}}
    @keyframes sm-away{to{transform:translateY(-108%)}}
    @keyframes sm-markin{from{opacity:0;transform:translateY(70px) scale(.25) rotate(-30deg)}}
    @keyframes sm-bye{to{opacity:0;transform:scale(.6)}}
    @keyframes sm-breathe{from{opacity:.55;transform:scale(.85)}to{opacity:1;transform:scale(1.15)}}
    @keyframes sm-rip{0%{opacity:.75;transform:scale(.85)}100%{opacity:0;transform:scale(2.3)}}
    @keyframes sm-spin{to{transform:rotate(360deg)}}
    @keyframes sm-eqb{from{transform:scaleY(.35)}to{transform:scaleY(1.2)}}
  ` });
  document.head.append(css);

  const play = (el, frames, duration, delay = 0, easing = SOFT) => {
    if (el && !off()) return el.animate(frames, { duration, delay, easing, fill: 'backwards' });
  };
  // jednorazowy element na wierzchu, sam sie sprzata
  const fx = (style, frames, duration, easing = SOFT, delay = 0) => {
    const el = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'sm-fx' }));
    el.style.cssText += style;
    const a = el.animate(frames, { duration, easing, delay, fill: 'both' });
    a.finished.then(() => el.remove(), () => el.remove());
    return el;
  };
  const gone = (el, frames, duration, delay = 0) => el.animate(frames, { duration, delay, easing: 'ease-in', fill: 'both' }).finished.then(() => el.remove(), () => el.remove());

  const headerImage = (page) => page?.querySelector('[data-testid=entity-header] img, [data-testid=entity-image] img, [data-testid=playlist-image] img');

  // ---------- zmiana strony ----------
  // Klik dziala od razu: w trakcie wczytywania widac szkielet strony i skaczace kropki,
  // a gotowa tresc wyskakuje sprezyscie od gory do dolu.
  const findHistory = () => {
    const main = document.querySelector('#main');
    if (!main) return;
    const stack = [main[Object.keys(main).find((k) => k.startsWith('__reactContainer'))]];
    while (stack.length) {
      const f = stack.pop();
      if (!f) continue;
      const p = f.memoizedProps;
      for (const v of [p?.history, p?.value?.history, p?.value, p?.navigator]) if (v?.push && v?.listen && v?.goBack) return v;
      stack.push(f.child, f.sibling);
    }
  };
  const current = () => document.querySelector('#main-view section[data-testid], #main-view [data-testid$=-page]');
  const pageKey = () => {
    const page = current();
    return page ? `${page.dataset.testid}|${page.dataset.testUri || ''}|${page.querySelector('[data-testid=entityTitle], h1')?.textContent || ''}` : '';
  };

  let pending = null, revealedAt = 0;
  // rodzaj strony z adresu; adresy bywaja z przedrostkiem jezyka (/intl-pl/artist/...)
  const kindOf = (path) => (path || '').replace(/^\/intl-[a-z-]+/i, '').split('/')[1] || '';
  const settle = (animate) => {
    const p = pending;
    if (!p) return;
    // slupki widac dopiero po 250 ms; jesli juz ruszyly, musza zdazyc sie zejsc, zanim zaczna odslaniac
    const age = performance.now() - p.at, shown = age >= 250;
    const wait = animate && shown ? 430 - age : 0;
    if (wait > 0) { clearTimeout(p.opening); p.opening = setTimeout(() => settle(true), Math.ceil(wait) + 1); return; }
    pending = null;
    p.watch.disconnect(); p.timers.forEach(clearTimeout); clearTimeout(p.orphan); clearTimeout(p.opening); p.out.cancel();
    if (!animate) { p.loader.remove(); return; }
    if (!shown) { p.loader.remove(); return reveal(1); } // strona gotowa szybko: sama animacja wejscia
    p.loader.classList.add('go');
    setTimeout(() => p.loader.remove(), 780);
    reveal();
  };
  const reveal = (from = 0) => {
    revealedAt = performance.now();
    const view = document.getElementById('main-view'), page = current();
    play(view, [{ opacity: from }, { opacity: 1 }], 90, 0, 'ease-out');
    if (!page) return;
    // ruszaja sie tylko elementy widoczne na ekranie; najpierw wszystkie pomiary, potem animacje
    const jobs = [];
    const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
    const each = (selector, max, frames, duration, delay, step, easing) =>
      [...page.querySelectorAll(selector)].slice(0, max * 2).filter(onScreen).slice(0, max)
        .forEach((el, i) => jobs.push([el, frames, duration * 0.36, delay * 0.15 + i * step * 0.15, easing]));
    const up = (y, s = 1) => [{ opacity: 0.4, translate: `0 ${y}px`, scale: s }, { opacity: 1, translate: '0 0', scale: 1 }];
    const pop = (s, y = 0) => [{ opacity: 0.4, scale: s, translate: `0 ${y}px` }, { opacity: 1, scale: 1, translate: '0 0' }];
    play(headerImage(page), pop(0.8, 16), 320, 0, BOUNCE);
    play(page.querySelector('[data-testid=entityTitle], h1'), up(18, 0.96), 280);
    each('[data-testid=action-bar-row] button', 8, pop(0.1), 820, 140, 60, BOUNCE);
    each('[class*=chip__inner]', 22, pop(0.4), 700, 160, 24, BOUNCE); // bez przesuniecia: pasek chipow nie pomysli, ze sie przewinal
    each('h2', 6, [{ opacity: 0.4, translate: '-34px 0' }, { opacity: 1, translate: '0 0' }], 760, 70, 90);
    each('[data-testid=tracklist-row]', 16, up(52, 0.94), 820, 170, 36);
    each('.CcRlyOo0u4fhd31I7iZq', 8, pop(0.92, 30), 820, 30, 42, SOFT); // szerokie kafelki: male odbicie, zeby nie nachodzily
    each('[data-encore-id=card]', 26, pop(0.76, 44), 880, 90, 34, BOUNCE);
    jobs.forEach((job) => play(...job));
  };

  const loading = () => {
    const box = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'sm-load' }));
    const bars = [[30, -0.1], [52, -0.3], [40, -0.02], [24, -0.22]].map(([h, d]) => `<div style="--h:${h}px;--d:${d}s"></div>`).join('');
    const cols = Array.from({ length: 9 }, (_, i) => `<div class="col" style="--i:${i};--far:${Math.abs(i - 4)}"></div>`).join('');
    box.innerHTML = `${cols}<div class="mark"><div class="glow"></div><div class="rip"></div><div class="rip two"></div>
      <div class="tile"><div class="ring"><svg viewBox="0 0 132 132"><defs><linearGradient id="sm-load-g" x1="0" y1="0" x2="1" y2="1"><stop offset=".1" stop-color="#fff"/><stop offset=".9" style="stop-color:var(--sm-accent,#1db954)"/></linearGradient></defs>
      <path fill="none" stroke="url(#sm-load-g)" stroke-width="12" stroke-linecap="round" d="M104 28A54 54 0 1 0 104 104"/></svg></div>
      <div class="eq">${bars}</div></div></div>`;
    // w spoczynku slupki skladaja sie dokladnie w tlo motywu, wiec nic spod spodu nie przeswituje
    const scene = document.getElementById('sm-scene');
    if (scene?.width) {
      const w = scene.width / 9;
      box.querySelectorAll('.col').forEach((col, i) => {
        const slice = col.appendChild(Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: scene.height }));
        slice.getContext('2d').drawImage(scene, i * w, 0, w, scene.height, 0, 0, slice.width, slice.height);
      });
    }
    return box;
  };

  // Ladowanie zaczyna sie ZANIM Spotify zbuduje nowa strone: budowanie blokuje watek na pare setnych sekundy,
  // a animacje transform/opacity, ktore juz sa na ekranie, plyna dalej.
  const begin = () => {
    const before = pending?.before ?? pageKey();
    settle(false);
    const view = document.getElementById('main-view');
    if (!view || off() || document.hidden) return false;
    // strona zostaje nietknieta; gasnie po 250 ms, dopiero razem ze slupkami
    const out = view.animate([
      { opacity: 1, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1)', offset: 0.625 },
      { opacity: 0, transform: 'scale(.95)' },
    ], { duration: 400, easing: 'linear', fill: 'forwards' });
    const p = (pending = { before, out, timers: [], loader: loading(), at: performance.now() });
    let soft = false;
    // gotowe = nowa strona z tytulem i pierwszymi wierszami/kafelkami (albo 250 ms po tytule)
    p.check = () => {
      if (pending !== p) return;
      const key = pageKey();
      if (!key || key === before || key.endsWith('|') && /playlist|album|artist/.test(key)) return;
      if (view.querySelector('[data-testid=tracklist-row], [data-encore-id=card]')) settle(true);
      else if (!soft) { soft = true; p.timers.push(setTimeout(() => settle(true), 250)); }
    };
    p.watch = new MutationObserver(p.check);
    p.watch.observe(view, { childList: true, subtree: true, characterData: true });
    p.timers.push(setTimeout(() => settle(true), 2500)); // nigdy nie zostawiamy pustego widoku
    return true;
  };
  // aplikacja montuje sie PO zaladowaniu moda, wiec czekamy, az pojawi sie historia przejsc
  let history, path, unlisten;
  const real = {};
  let later = [], passing = false;
  const flush = () => { const jobs = later; later = []; jobs.forEach((job) => job()); };
  const hook = () => {
  history = findHistory();
  if (!history) return false;
  path = history.location.pathname;
  unlisten = history.listen((a) => {
    const to = (a.location || a).pathname, was = path;
    path = to;
    // wpisywanie w wyszukiwarce zmienia adres co litere: tego nie animujemy
    if (to === was || (kindOf(to) === 'search' && kindOf(was) === 'search')) return;
    if (!pending?.early && !begin()) return;
    pending.early = pending.clicked = false;
    clearTimeout(pending.orphan);
    queueMicrotask(pending.check); // strona z pamieci bywa gotowa od razu
  });
  // przechwytujemy przejscie: najpierw ladowanie na ekran (jedna klatka), dopiero potem Spotify buduje strone
  ['push', 'replace', 'go', 'goBack', 'goForward'].forEach((name) => {
    const fn = history[name];
    if (!fn) return;
    real[name] = fn;
    history[name] = (...args) => {
      const run = () => { passing = true; try { return fn.apply(history, args); } finally { passing = false; } };
      if (passing) return run();
      if (later.length) return void later.push(run); // kolejnosc przejsc zostaje
      if (name === 'replace' || off() || document.hidden) return run();
      let to = '';
      if (name === 'push') {
        const now = history.location.pathname;
        to = (typeof args[0] === 'string' ? args[0] : args[0]?.pathname || '').split(/[?#]/)[0];
        if (!to || to === now || (kindOf(to) === 'search' && kindOf(now) === 'search')) return run();
      }
      if (!pending?.clicked && !begin()) return run(); // klik mogl juz pokazac ladowanie
      pending.early = true;
      pending.clicked = false;
      clearTimeout(pending.orphan);
      later.push(run);
      requestAnimationFrame(() => setTimeout(flush, 0));
    };
  });
  return true;
  };

  // okladki wczytywane z opoznieniem (przewijanie, dalsze kafelki) wyskakuja zamiast sie pojawiac skokiem
  const seen = new Set();
  const loaded = (e) => {
    const img = e.target;
    if (img.tagName !== 'IMG' || seen.has(img.src) || !img.closest('#main-view, #Desktop_LeftSidebar_Id')) return;
    if (seen.size > 3000) seen.clear();
    seen.add(img.src);
    if (!pending && !scroller && performance.now() - revealedAt > 1200) play(img, [{ opacity: 0.5, scale: 0.92 }, { opacity: 1, scale: 1 }], 220);
  };
  document.addEventListener('load', loaded, true);

  // ---------- zmiana utworu ----------
  let back = 0, shown = null, ghosts = [], button = '';
  const read = () => {
    const w = document.querySelector('[data-testid^=now-playing-widget]');
    const img = w?.querySelector('[data-testid=cover-art-button] img, img[data-testid=cover-art-image]');
    const title = w?.querySelector('[data-testid=context-item-link]');
    const sub = w?.querySelector('[data-testid$=widget-v2-byline], [data-testid=context-item-info-subtitles]');
    return img && title ? { img, title, sub, key: title.textContent + '|' + sub?.textContent } : null;
  };
  const snap = (el, text) => {
    if (!el) return null;
    const r = el.getBoundingClientRect(), c = getComputedStyle(el.querySelector('a') || el);
    return { text, src: el.currentSrc || el.src, x: r.x, y: r.y, w: Math.min(r.width, 320), h: r.height, font: c.font, color: c.color, radius: c.borderRadius };
  };
  const take = (now) => ({ at: performance.now(), key: now.key, parts: [snap(now.img), snap(now.title, now.title.textContent), snap(now.sub, now.sub?.textContent)].filter(Boolean) });
  const ghost = (p) => {
    const el = document.createElement(p.text === undefined ? 'img' : 'div');
    if (p.text === undefined) el.src = p.src; else el.textContent = p.text;
    el.style.cssText = `position:fixed;left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;margin:0;pointer-events:none;z-index:50;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:${p.font};color:${p.color};border-radius:${p.radius};object-fit:cover`;
    document.body.append(el); ghosts.push(el);
    return el;
  };
  // galaretka przycisku odtwarzania
  const jelly = () => play(document.querySelector('[data-testid=control-button-playpause]'),
    [{ scale: '1' }, { scale: '.7 .7', offset: 0.14 }, { scale: '1.28 1.12', offset: 0.38 }, { scale: '.92 1.07', offset: 0.6 }, { scale: '1.05 .97', offset: 0.8 }, { scale: '1' }], 720, 0, 'linear');
  const change = async () => {
    const label = document.querySelector('[data-testid=control-button-playpause]')?.getAttribute('aria-label') || '';
    if (label !== button) { if (button) jelly(); button = label; }
    const now = read();
    if (!now) return;
    // pomiar paska kosztuje, a zmienia sie on co sekunde (licznik czasu): ten sam utwor mierzymy rzadko
    if (shown && now.key === shown.key && performance.now() - shown.at < 3000) return;
    if (!shown || now.key === shown.key) { shown = take(now); return; }
    const old = shown; shown = take(now);
    if (off() || document.hidden) return;
    ghosts.splice(0).forEach((g) => g.remove());
    const dir = performance.now() - back < 1500 ? -1 : 1;
    const out = old.parts.map(ghost);
    const fresh = [now.img, now.title, now.sub].filter(Boolean);
    const hold = fresh.map((el) => el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 900, fill: 'forwards' }));
    await Promise.race([now.img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 450))]);
    hold.forEach((a) => a.cancel());
    const r = now.img.getBoundingClientRect();
    // swiatlo rozlewa sie od okladki
    fx(`left:${r.x + r.width / 2 - 240}px;top:${r.y + r.height / 2 - 240}px;width:480px;height:480px;border-radius:50%;background:radial-gradient(circle,var(--sm-accent,#1db954) 0%,transparent 62%);mix-blend-mode:screen`,
      [{ transform: 'scale(.15)', opacity: 0.75 }, { transform: 'scale(1.3)', opacity: 0 }], 1100, 'cubic-bezier(.16,1,.3,1)');
    out.forEach((el, i) => gone(el, [{ opacity: 1, translate: '0 0', scale: 1, rotate: '0deg' },
      { opacity: 0, translate: `0 ${-26 * dir}px`, scale: i ? 1 : 0.4, rotate: `${i ? 0 : -18 * dir}deg` }], 280, i * 40));
    play(now.img, [{ opacity: 0, scale: 0.25, rotate: `${22 * dir}deg` }, { opacity: 1, scale: 1, rotate: '0deg' }], 900, 90, BOUNCE);
    fresh.slice(1).forEach((el, i) => play(el, [{ opacity: 0, translate: `0 ${30 * dir}px` }, { opacity: 1, translate: '0 0' }], 800, 150 + i * 70, BOUNCE));
    const name = now.title.textContent;
    const row = [...document.querySelectorAll(ROW)].find((x) => x.querySelector('[data-testid=internal-track-link]')?.textContent === name);
    play(row, [{ scale: 1 }, { scale: 1.035, offset: 0.25 }, { scale: 1 }], 800, 150);
  };
  const barObserver = new MutationObserver(() => change());
  let barSeen = false;
  const watchBar = () => {
    const bar = document.querySelector('[data-testid=now-playing-bar]');
    if (!bar) return false;
    barObserver.observe(bar, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['src', 'aria-label'] });
    change();
    return (barSeen = true);
  };
  // historia i dolny pasek moga jeszcze nie istniec przy starcie: probuj, az beda
  let hooked = false;
  const attach = () => { hooked ||= hook(); if (!barSeen) watchBar(); return hooked && barSeen; };
  const attachTimer = attach() ? 0 : setInterval(() => attach() && clearInterval(attachTimer), 200);

  // ---------- biblioteka: okladki wyskakuja jedna po drugiej ----------
  let sideOpen = root.classList.contains('sm-side');
  const sideObserver = new MutationObserver(() => {
    const open = root.classList.contains('sm-side');
    if (open && !sideOpen) {
      [...document.querySelectorAll('#Desktop_LeftSidebar_Id img')].slice(0, 14)
        .forEach((img, i) => play(img, [{ opacity: 0, scale: 0.2, translate: '-26px 0' }, { opacity: 1, scale: 1, translate: '0 0' }], 820, 50 + i * 34, BOUNCE));
    }
    sideOpen = open;
  });
  sideObserver.observe(root, { attributes: true, attributeFilter: ['class'] });

  // ---------- dotyk i swiatlo ----------
  const press = (e) => {
    if (e.target.closest?.('[data-testid=control-button-skip-back]')) back = performance.now();
    root.style.setProperty('--sm-origin', `${e.clientY > innerHeight / 2 ? 'bottom' : 'top'} ${e.clientX > innerWidth / 2 ? 'right' : 'left'}`);
    const t = e.target.closest?.(`button, ${ROW}, ${TILE}, ${LIB}`);
    if (!t || off() || t.querySelector('h1') || t.closest('[data-testid=entity-header]')) return;
    // rozblysk swiatla spod palca
    const r = t.getBoundingClientRect(), size = Math.min(Math.max(r.width, r.height) * 1.7, 560);
    const box = fx(`left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px;overflow:hidden;border-radius:${getComputedStyle(t).borderRadius}`, [{ opacity: 1 }, { opacity: 1 }], 760);
    const dot = box.appendChild(document.createElement('div'));
    dot.style.cssText = `position:absolute;left:${e.clientX - r.x - size / 2}px;top:${e.clientY - r.y - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.34),var(--sm-accent,#1db954) 42%,transparent 70%)`;
    dot.animate([{ transform: 'scale(0)', opacity: 0.8 }, { transform: 'scale(1)', opacity: 0 }], { duration: 720, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
  };
  let lit = null, tilted = null;
  const dim = () => { lit?.classList.remove('sm-lit'); lit = null; };
  const flat = () => { if (tilted) tilted.style.transform = ''; tilted = null; };
  const hover = (e) => {
    const glow = e.target.closest?.(`${ROW}, ${TILE}, ${LIB}, #context-menu [role=menuitem]`);
    if (glow !== lit) dim();
    const card = e.target.closest?.('#main-view [data-testid=entity-header] img, #main-view [data-encore-id=card]');
    if (card !== tilted) flat();
    if (off()) return;
    if (glow) {
      const r = glow.getBoundingClientRect();
      lit = glow;
      glow.classList.add('sm-lit');
      glow.style.setProperty('--lx', `${e.clientX - r.x}px`);
      glow.style.setProperty('--ly', `${e.clientY - r.y}px`);
    }
    if (card) {
      tilted = card;
      const r = card.getBoundingClientRect(), x = (e.clientX - r.x) / r.width - 0.5, y = (e.clientY - r.y) / r.height - 0.5;
      const deg = card.tagName === 'IMG' ? 22 : 13;
      card.style.transform = `perspective(700px) rotateY(${x * deg}deg) rotateX(${-y * deg}deg)`;
    }
  };

  // ---------- dodanie do polubionych / playlisty: ikona odskakuje, pierscien, 8 rownych kropek i male serce ----------
  const HEART = 'M12 21S3 15.400 3 8.800C3 5.400 5.400 3 8.300 3c1.600 0 3 .800 3.700 2 .700-1.200 2.100-2 3.700-2C18.600 3 21 5.400 21 8.800 21 15.400 12 21 12 21Z';
  const CHECK = 'M9.500 19 2.800 12.300l2.700-2.700 4 4 9-9 2.700 2.700Z';
  const shape = (path, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="display:block;fill:currentColor"><path d="${path}"/></svg>`;
  const OUT = 'cubic-bezier(.16,1,.3,1)';
  let burstAt = 0, picked = false;
  const celebrate = (x, y, like) => {
    if (off() || performance.now() - burstAt < 350) return;
    burstAt = performance.now();
    const tone = 'var(--sm-accent,#1db954)';
    const box = (size) => `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;z-index:10000;color:${tone};border-radius:50%;`;
    fx(`${box(30)}border:2px solid ${tone}`,
      [{ transform: 'scale(.4)', opacity: 0.9 }, { transform: 'scale(2.2)', opacity: 0 }], 620, OUT, 60);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 - Math.PI / 2, at = (far) => `translate(${Math.cos(angle) * far}px,${Math.sin(angle) * far}px)`;
      fx(`${box(i % 2 ? 4 : 6)}background:${i % 2 ? '#fff' : tone}`,
        [{ transform: `${at(8)} scale(1)`, opacity: 0 }, { transform: `${at(24)} scale(1)`, opacity: 1, offset: 0.4 }, { transform: `${at(32)} scale(0)`, opacity: 0 }], 620, OUT, 90);
    }
    fx(`${box(22)}filter:drop-shadow(0 0 8px ${tone})`, [{ transform: 'translateY(0) scale(.3)', opacity: 0 },
      { transform: 'translateY(-34px) scale(1.15)', opacity: 1, offset: 0.35 },
      { transform: 'translateY(-40px) scale(1)', opacity: 1, offset: 0.65 },
      { transform: 'translateY(-58px) scale(.9)', opacity: 0 }], 950, OUT, 80).innerHTML = shape(like ? HEART : CHECK, 22);
  };
  // sama ikona w przycisku odskakuje sprezyscie
  const celebrateOn = (el, like) => {
    const r = el.getBoundingClientRect();
    celebrate(r.x + r.width / 2, r.y + r.height / 2, like);
    play(el, [{ scale: '1' }, { scale: '.72', offset: 0.18 }, { scale: '1.28', offset: 0.48 }, { scale: '.95', offset: 0.74 }, { scale: '1' }], 640, 0, 'ease-in-out');
  };
  const added = (e) => {
    const t = e.target;
    const button = t.closest?.('button[aria-checked="false"]:is([aria-label*="olubion"],[aria-label*="Liked"],[data-testid=add-button])');
    if (button) return celebrateOn(button, true);
    const save = t.closest?.('#context-menu form button[type=submit]');
    if (save) { if (picked) celebrateOn(save, false); picked = false; return; }
    const item = t.closest?.('#context-menu [role=menuitemcheckbox], #context-menu [role=menuitem]');
    if (!item) return;
    const r = item.getBoundingClientRect();
    if (item.getAttribute('role') === 'menuitemcheckbox') {
      if (item.getAttribute('aria-checked') === 'true') return;
      picked = true;
      celebrate(r.right - 24, r.y + r.height / 2, false);
      play(item, [{ scale: 1 }, { scale: 1.05, offset: 0.3 }, { scale: 1 }], 620, 0, BOUNCE);
    } else if (/^(Dodaj|Zapisz|Add|Save).*(olubion|Liked)/i.test(item.textContent.trim())) celebrate(r.x + 24, r.y + r.height / 2, true);
  };
  addEventListener('click', added, true);

  // ---------- przewijanie ----------
  // Sama lista przewija sie natywnie (plynie na osobnym watku), skrypt jej nie rusza.
  // W trakcie przewijania wiersze i kafelki nie odskakuja pod kursorem, a na koncu listy jest elastyczne odbicie.
  let scroller = null, calm = 0;
  const scrolling = (e) => {
    const view = e.target;
    if (!view.closest?.('#main-view, #Desktop_LeftSidebar_Id')) return;
    if (scroller !== view) {
      scroller?.classList.remove('sm-scrolling');
      (scroller = view).classList.add('sm-scrolling');
      dim(); flat();
    }
    clearTimeout(calm);
    calm = setTimeout(() => { scroller?.classList.remove('sm-scrolling'); scroller = null; }, 140);
  };
  let pull = 0, release = 0, rubber = null, clean = 0;
  const stretch = (view, step) => {
    const body = view.firstElementChild;
    if (!body) return;
    if (rubber !== body) { pull = 0; rubber = body; }
    clearTimeout(release); clearTimeout(clean);
    pull = Math.max(-110, Math.min(110, pull - Math.sign(step) * Math.min(Math.abs(step), 100) * 0.34 * (1 - Math.abs(pull) / 110)));
    body.style.transition = 'translate .14s ease-out';
    body.style.translate = `0 ${pull.toFixed(1)}px`;
    release = setTimeout(() => {
      pull = 0;
      body.style.transition = 'translate .9s var(--sm-bounce)';
      body.style.translate = '0 0';
      clean = setTimeout(() => { body.style.transition = ''; body.style.translate = ''; }, 950);
    }, 140);
  };
  const scrolls = (el) => el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY);
  let asked = false;
  const wheel = (e) => {
    if (asked || off() || e.ctrlKey || e.shiftKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const target = e.target, step = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
    asked = true;
    // pomiar dopiero w nastepnej klatce, zeby nie wymuszac przeliczania strony w trakcie przewijania
    requestAnimationFrame(() => {
      asked = false;
      let first = null;
      for (let el = target; el instanceof Element && el !== document.body && el !== root; el = el.parentElement) {
        if (!scrolls(el)) continue;
        first ||= el;
        if (step < 0 ? el.scrollTop > 0.5 : el.scrollTop < el.scrollHeight - el.clientHeight - 1) return;
      }
      if (first) stretch(first, step);
    });
  };

  // Home i linki: ladowanie rusza w chwili klikniecia, zanim Spotify zacznie cokolwiek liczyc
  const click = (e) => {
    if (!history || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || off()) return;
    const link = e.target.closest?.('[data-testid=home-button], a[href^="/"]');
    if (!link || e.target.closest('[data-testid=play-button]')) return;
    const to = (link.getAttribute('href') || '/').split(/[?#]/)[0];
    const bare = (p) => p.replace(/^\/intl-[a-z-]+/i, '') || '/';
    if (bare(to) === bare(history.location.pathname) || !begin()) return;
    pending.early = pending.clicked = true;
    pending.orphan = setTimeout(() => settle(true), 900); // klik bez przejscia: oddaj strone
  };
  addEventListener('click', click, true);
  addEventListener('pointerdown', press, true);
  addEventListener('pointermove', hover, { passive: true });
  addEventListener('wheel', wheel, { passive: true });
  addEventListener('scroll', scrolling, { passive: true, capture: true });

  window.__smAnim = { preview: loading, enter: () => reveal(), stop: () => {
    clearInterval(attachTimer); flush(); Object.entries(real).forEach(([name, fn]) => { history[name] = fn; });
    settle(false); unlisten?.(); barObserver.disconnect(); sideObserver.disconnect(); clearInterval(flagTimer); dim(); flat();
    removeEventListener('click', click, true); removeEventListener('click', added, true); removeEventListener('pointerdown', press, true); removeEventListener('pointermove', hover);
    removeEventListener('wheel', wheel); removeEventListener('scroll', scrolling, true); scroller?.classList.remove('sm-scrolling'); document.removeEventListener('load', loaded, true);
    ghosts.forEach((g) => g.remove()); document.querySelectorAll('.sm-fx, .sm-load').forEach((e) => e.remove()); css.remove();
    root.classList.remove('sm-motion');
  } };
})();
