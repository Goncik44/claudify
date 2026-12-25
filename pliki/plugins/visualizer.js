// Wizualizator: ikona obok ⚙. Pelny ekran, wlasny pasek, tryby z visualizer-modes.js.
// Zamykanie ✕/Esc, ← → zmiana trybu, rolka = glosnosc.
// Bit: mapa uderzen z analizy Spotify; bez niej dzwiek z beat.ps1, a w ostatecznosci sztuczne 120 BPM.
Mod.playerReady.then((p) => {
  const svg = (d) => `<svg viewBox="0 0 24 24" fill="currentColor"><path d="${d}"/></svg>`;
  const ICON = {
    prev: svg('M6 5h2v14H6zM19 5v14L9 12z'),
    next: svg('M16 5h2v14h-2zM5 5l10 7-10 7z'),
    play: svg('M7 4v16l13-8z'),
    pause: svg('M7 4h4v16H7zM13 4h4v16h-4z'),
    shuffle: svg('M16 3h5v5l-1.8-1.8-12.5 12.5-1.4-1.4L17.8 4.8zM4.7 5.3l5 5-1.4 1.4-5-5zM15 13.6l4.2 4.2L21 16v5h-5l1.8-1.8-4.2-4.2z'),
    repeat: svg('M7 7h10v3l4-4-4-4v3H5v6h2zM17 17H7v-3l-4 4 4 4v-3h12v-6h-2z'),
    vol: svg('M4 9v6h4l5 5V4L8 9zM16 8v8a4.5 4.5 0 0 0 0-8z'),
    mute: svg('M4 9v6h4l5 5V4L8 9zM15.5 9.5l1.4-1.4 2.1 2.5 2.1-2.5 1.4 1.4-2.3 2.5 2.3 2.5-1.4 1.4-2.1-2.5-2.1 2.5-1.4-1.4 2.3-2.5z'),
    full: svg('M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z'),
    tune: svg('M3 6h10v2H3zM17 6h4v2h-4zM14 4h2v6h-2zM3 16h4v2H3zM11 16h10v2H11zM8 14h2v6H8z'),
    back: svg('M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z'),
    close: svg('M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z'),
  };

  const cfg = (Mod.cfg.viz ||= {});
  cfg.fps ??= 60;
  cfg.mode ??= 'ring';

  const root = document.createElement('div');
  root.id = 'sm-viz';
  root.innerHTML = `
    <style>
      #sm-viz{position:fixed;inset:0;z-index:99999;background:#000;color:#fff;font-family:inherit;overflow:hidden;user-select:none;
        opacity:0;visibility:hidden;transform:scale(1.12);filter:blur(24px);-webkit-app-region:no-drag;
        transition:opacity .45s,visibility .45s,transform .6s cubic-bezier(.2,.9,.2,1),filter .5s}
      #sm-viz.open{opacity:1;visibility:visible;transform:none;filter:none}
      #sm-viz.idle{cursor:none}
      #sm-viz .bg{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.2s ease}
      #sm-viz .bg.show{opacity:1}
      #sm-viz .dim{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none}
      #sm-viz .fx{position:absolute;inset:0;width:100%;height:100%}
      #sm-viz button{background:none;border:0;color:#fff;cursor:pointer;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;padding:0;opacity:.75;
        transition:transform .35s cubic-bezier(.3,2.2,.5,1),background .2s,opacity .2s,color .2s,box-shadow .3s}
      #sm-viz button:hover{opacity:1;background:rgba(255,255,255,.12);transform:scale(1.18)}
      #sm-viz button:active{transform:scale(.85)}
      #sm-viz button svg{width:22px;height:22px}
      #sm-viz button.on{opacity:1;color:var(--sm-accent)}
      #sm-viz .play{width:58px;height:58px;background:#fff;color:#000;opacity:1}
      #sm-viz .play:hover{background:#fff;box-shadow:0 0 30px var(--sm-accent)}
      /* Windows rysuje pod min/max/close czarne pole 53% (134x69 px ekranu): ta sama czern na reszcie gory,
         z wycieciem na to pole, wiec nie widac krawedzi; nizej lagodne zejscie do zera */
      #sm-viz::after{content:"";position:absolute;left:0;right:0;top:0;height:calc(var(--cap-h) + 130px);z-index:1;pointer-events:none;
        background:linear-gradient(rgba(0,0,0,.53) var(--cap-h),rgba(0,0,0,.47) calc(var(--cap-h) + 22px),rgba(0,0,0,.34) calc(var(--cap-h) + 46px),
          rgba(0,0,0,.19) calc(var(--cap-h) + 72px),rgba(0,0,0,.07) calc(var(--cap-h) + 100px),transparent);
        clip-path:polygon(0 0,calc(100% - var(--cap-w)) 0,calc(100% - var(--cap-w)) var(--cap-cut),100% var(--cap-cut),100% 100%,0 100%)}
      #sm-viz:fullscreen::after{display:none}
      #sm-viz .top{position:absolute;top:76px;right:24px;display:flex;gap:8px;z-index:3;transition:opacity .4s,transform .4s}
      /* w oknie: pas u gory do przeciagania okna (dwuklik maksymalizuje) */
      #sm-viz .drag{position:absolute;left:0;right:0;top:0;height:64px;z-index:2;-webkit-app-region:drag}
      #sm-viz:fullscreen .drag{display:none}
      #sm-viz.idle:not(:fullscreen) .top{transform:none}
      /* przycisk "Wroc": w oknie w jednym rzedzie z systemowymi (po lewej), w pelnym ekranie w rogu */
      #sm-viz .top .x{width:auto;height:34px;padding:0 16px 0 12px;display:flex;align-items:center;gap:7px;border-radius:17px;font-size:13px;font-weight:700;
        background:none;border:0;opacity:.6;-webkit-app-region:no-drag}
      #sm-viz .top .x:hover{background:rgba(255,255,255,.1);opacity:1}
      #sm-viz .top .x svg{width:16px;height:16px;fill:currentColor}
      #sm-viz:not(:fullscreen) .top{top:16px;right:150px}
      #sm-viz:fullscreen .top{top:20px}
      #sm-viz .meta{position:absolute;left:0;right:0;bottom:176px;text-align:center;z-index:2;pointer-events:none;text-shadow:0 2px 14px #000;transition:bottom .5s cubic-bezier(.2,.9,.2,1)}
      #sm-viz .meta b{display:block;font-size:28px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 8vw}
      #sm-viz .meta span{font-size:15px;opacity:.7}
      #sm-viz .bar{position:absolute;left:50%;bottom:28px;transform:translate(-50%,160%);width:min(900px,92vw);z-index:2;box-sizing:border-box;
        padding:14px 26px 12px;border-radius:24px;background:rgba(18,18,18,.55);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(30px);
        box-shadow:0 20px 60px rgba(0,0,0,.5);transition:transform .6s cubic-bezier(.2,1.2,.3,1),opacity .4s}
      #sm-viz.open .bar{transform:translate(-50%,0)}
      #sm-viz.idle .bar{transform:translate(-50%,140%);opacity:0}
      #sm-viz.idle .top{opacity:0;transform:translateY(-30px)}
      #sm-viz.idle .meta{bottom:48px}
      #sm-viz .row{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;margin-top:6px}
      #sm-viz .mid{display:flex;gap:14px;align-items:center}
      #sm-viz .extra{justify-self:start;display:flex;gap:6px}
      #sm-viz .volbox{justify-self:end;display:flex;align-items:center;gap:6px}
      #sm-viz .time{display:flex;align-items:center;gap:12px;font-size:12px;opacity:.9;font-variant-numeric:tabular-nums}
      #sm-viz input[type=range]{-webkit-appearance:none;appearance:none;background:none;height:20px;margin:0;cursor:pointer}
      #sm-viz input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:5px;transition:height .2s;
        background:linear-gradient(90deg,var(--sm-accent) var(--v,0%),rgba(255,255,255,.2) var(--v,0%))}
      #sm-viz input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:13px;height:13px;margin-top:-4px;border-radius:50%;background:#fff;
        box-shadow:0 0 12px var(--sm-accent);transition:transform .3s cubic-bezier(.3,2.2,.5,1)}
      #sm-viz input[type=range]:hover::-webkit-slider-runnable-track{height:8px}
      #sm-viz input[type=range]:hover::-webkit-slider-thumb{transform:scale(1.4);margin-top:-2.5px}
      #sm-viz .seek{flex:1}#sm-viz .vol{width:120px}
      #sm-viz .panel{max-height:calc(100% - 240px);overflow:auto;position:absolute;bottom:162px;left:calc(50% - min(450px,46vw));width:330px;z-index:3;padding:18px;border-radius:18px;background:rgba(18,18,18,.78);
        border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(30px);transform-origin:bottom left;transform:scale(.6);opacity:0;visibility:hidden;
        transition:transform .4s cubic-bezier(.2,1.5,.4,1),opacity .25s,visibility .25s}
      #sm-viz .panel.open{transform:none;opacity:1;visibility:visible}
      #sm-viz .panel h4{margin:0 0 10px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;opacity:.6}
      #sm-viz .modes{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:18px}
      #sm-viz .modes button{width:auto;height:38px;border-radius:10px;background:rgba(255,255,255,.07);font-size:13px}
      #sm-viz .modes button.on{background:var(--sm-accent);color:#000;font-weight:700}
      #sm-viz .panel .fps,#sm-viz .panel .bright,#sm-viz .panel .sync,#sm-viz .panel .force{width:100%}
      #sm-viz .panel small{opacity:.6}
    </style>
    <canvas class="bg"></canvas><canvas class="bg"></canvas><canvas class="fx"></canvas><div class="dim"></div><div class="drag"></div>
    <div class="top">
      <button class="x" title="Wróć (Esc)">${ICON.back}<span>Wróć</span></button>
    </div>
    <div class="panel">
      <h4>Wizualizacja</h4><div class="modes"></div>
      <h4>Jasność: <span class="brightval"></span></h4>
      <input class="bright" type="range" min="20" max="100" step="1" aria-label="Jasność">
      <h4>Siła ruchu: <span class="forceval"></span></h4>
      <input class="force" type="range" min="0" max="150" step="5" aria-label="Siła ruchu w rytm">
      <h4>Synchronizacja: <span class="syncval"></span></h4>
      <input class="sync" type="range" min="-500" max="500" step="5" aria-label="Synchronizacja z bitem">
      <small>Efekty spóźnione: w lewo. Za wcześnie: w prawo.</small>
      <h4>FPS: <span class="fpsval"></span></h4>
      <input class="fps" type="range" min="30" max="240" step="1" aria-label="Limit FPS">
      <small>Teraz: <span class="real">–</span> FPS (nie więcej niż odświeżanie monitora)</small><br><small class="live"></small>
    </div>
    <div class="meta"><b></b><span></span></div>
    <div class="bar">
      <div class="time"><span class="cur"></span><input class="seek" type="range" min="0" max="1" step="any" aria-label="Pozycja"><span class="dur"></span></div>
      <div class="row"><div class="extra">
          <button class="tune" title="Ustawienia wizualizacji" aria-label="Ustawienia wizualizacji">${ICON.tune}</button>
          <button class="full" title="Pełny ekran (F)" aria-label="Pełny ekran">${ICON.full}</button>
        </div>
        <div class="mid">
          <button class="shuffle" title="Losowo" aria-label="Losowo">${ICON.shuffle}</button>
          <button class="prev" title="Poprzedni" aria-label="Poprzedni">${ICON.prev}</button>
          <button class="play" aria-label="Odtwarzaj lub pauza"></button>
          <button class="next" title="Następny" aria-label="Następny">${ICON.next}</button>
          <button class="repeat" title="Powtarzanie" aria-label="Powtarzanie">${ICON.repeat}</button>
        </div>
        <div class="volbox"><button class="mute" title="Wycisz" aria-label="Wycisz"></button><input class="vol" type="range" min="0" max="1" step="any" aria-label="Głośność"></div>
      </div>
    </div>`;
  document.body.append(root);
  // pole ma staly rozmiar 134x69 w jednostkach okna; skala Windows = devicePixelRatio / zoom strony,
  // zaokraglona do krokow 25% (zminimalizowane okno podaje bledny outerWidth)
  const capSize = () => {
    const zoom = outerWidth / innerWidth, scale = Math.round((devicePixelRatio / (zoom > 0.9 && zoom < 1.6 ? zoom : 1)) * 4) / 4;
    // +2 i +1: okno Spotify ucina tyle ze strony przy prawej i gornej krawedzi (zmierzone na zrzutach ekranu)
    const w = (Math.floor(134 * scale) + 2) / devicePixelRatio, h = (Math.ceil(69 * scale) + 1) / devicePixelRatio;
    for (const [name, size] of [['w', w], ['h', h], ['cut', h]]) root.style.setProperty(`--cap-${name}`, `${size}px`);
  };
  capSize();
  window.addEventListener('resize', capSize);

  const $ = (s) => root.querySelector(s);
  const canvas = $('.fx'), g = canvas.getContext('2d');
  const ghost = document.createElement('canvas'); // ostatnia klatka poprzedniego trybu, do przenikania
  const seek = $('.seek'), vol = $('.vol'), playBtn = $('.play'), panel = $('.panel'), fpsIn = $('.fps'), meta = $('.meta');
  const run = (fn) => () => fn().catch((e) => Mod.log('visualizer:', e.message));
  const fill = (el) => el.style.setProperty('--v', `${(el.value / el.max) * 100}%`);
  const time = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
  // po kliknieciu w pasek Spotify jeszcze przez chwile podaje stara pozycje - do potwierdzenia liczymy od celu
  let jump = null;
  const position = (s) => {
    const elapsed = (since) => (s.isPaused ? 0 : Date.now() - since);
    const real = Math.min(s.duration, s.positionAsOfTimestamp + elapsed(s.timestamp));
    if (!jump) return real;
    const want = Math.min(s.duration, jump.to + elapsed(jump.at));
    const confirmed = s.timestamp >= jump.at - 500 && Math.abs(real - want) < 700;
    if (confirmed || s.item?.uri !== jump.uri || Date.now() - jump.at > 3000) { jump = null; return real; }
    return want;
  };
  const modes = () => window.VizModes || [];
  const mode = () => modes().find((m) => m.id === cfg.mode) || modes()[0];

  // glosnosc: PlayerAPI jej nie ma, wiec sterujemy natywnym suwakiem Spotify (lezy pod nakladka)
  const nativeVol = () => document.querySelector('[data-testid=volume-bar] input[type=range]');
  const setNativeVol = (fraction) => {
    const n = nativeVol();
    if (!n) return;
    n.step = 'any'; // domyslny krok 0.1 robi skoki
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(n, Math.min(1, Math.max(0, fraction)) * (+n.max || 1));
    n.dispatchEvent(new Event('input', { bubbles: true }));
    n.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const getVol = () => { const n = nativeVol(); return n ? +n.value / (+n.max || 1) : 0; };

  $('.prev').onclick = run(() => p.skipToPrevious());
  $('.next').onclick = run(() => p.skipToNext());
  playBtn.onclick = run(() => (p.getState().isPaused ? p.resume() : p.pause()));
  $('.shuffle').onclick = run(() => p.setShuffle(!p.getState().shuffle));
  $('.repeat').onclick = run(() => p.setRepeat((p.getState().repeat + 1) % 3));

  // pasek rysujemy sami: klikniecie ustawia tylko cel (aim), a kropka do niego dojezdza
  let seeking = false, shownPos = 0, aim = 0, gliding = false;
  const commitSeek = () => {
    if (!seeking) return;
    seeking = false; gliding = true;
    const st = p.getState(), to = Math.round(aim * st.duration);
    jump = { to, at: Date.now(), uri: st.item?.uri };
    run(() => p.seekTo(to))();
  };
  seek.oninput = () => { aim = +seek.value; seeking = true; seek.value = shownPos; };
  seek.onchange = seek.onpointerup = seek.onpointercancel = seek.onkeyup = commitSeek;
  // docelowa glosnosc z suwaka/rolki; po chwili bezczynnosci wracamy do odczytu z Spotify
  let volTarget = null, volUntil = 0, shownVol = getVol(), beforeMute = 0.5;
  const wantVol = (v) => { volTarget = Math.min(1, Math.max(0, v)); volUntil = performance.now() + 600; setNativeVol(volTarget); };
  vol.oninput = () => wantVol(+vol.value);
  root.addEventListener('wheel', (e) => { e.preventDefault(); wantVol((volTarget ?? getVol()) - Math.sign(e.deltaY) * 0.05); wake(); }, { passive: false });
  $('.mute').onclick = () => { const v = getVol(); if (v > 0) beforeMute = v; wantVol(v > 0 ? 0 : beforeMute); };

  // --- ustawienia ---
  let fade = 0;
  const setMode = (id) => {
    if (id === cfg.mode) return;
    ghost.width = canvas.width; ghost.height = canvas.height;
    ghost.getContext('2d').drawImage(canvas, 0, 0);
    fade = 1; cfg.mode = id; Mod.save(); renderModes();
  };
  const step = (d) => { const all = modes(); setMode(all[(all.indexOf(mode()) + d + all.length) % all.length].id); };
  const renderModes = () => $('.modes').replaceChildren(...modes().map((m) => Object.assign(document.createElement('button'),
    { textContent: m.name, className: m === mode() ? 'on' : '', onclick: () => setMode(m.id) })));
  fpsIn.value = cfg.fps; $('.fpsval').textContent = cfg.fps; fill2();
  function fill2() { fpsIn.style.setProperty('--v', `${((fpsIn.value - 30) / 210) * 100}%`); }
  fpsIn.oninput = () => { cfg.fps = +fpsIn.value; $('.fpsval').textContent = cfg.fps; fill2(); };
  fpsIn.onchange = () => Mod.save();
  const brightIn = $('.bright');
  const applyBright = () => {
    $('.dim').style.opacity = 1 - cfg.bright / 100;
    $('.brightval').textContent = `${cfg.bright}%`;
    brightIn.style.setProperty('--v', `${((cfg.bright - 20) / 80) * 100}%`);
  };
  cfg.bright ??= 100;
  brightIn.value = cfg.bright; applyBright();
  brightIn.oninput = () => { cfg.bright = +brightIn.value; applyBright(); };
  brightIn.onchange = () => Mod.save();
  const syncIn = $('.sync');
  const applySync = () => {
    $('.syncval').textContent = `${cfg.sync > 0 ? '+' : ''}${cfg.sync} ms`;
    syncIn.style.setProperty('--v', `${((cfg.sync + 500) / 1000) * 100}%`);
  };
  cfg.sync ??= 0;
  if (cfg.syncVersion !== 3) { cfg.sync = 0; cfg.syncVersion = 3; } // stare wartosci byly dobierane przy blednym planowaniu
  syncIn.value = cfg.sync; applySync();
  syncIn.oninput = () => { cfg.sync = +syncIn.value; applySync(); };
  syncIn.onchange = () => Mod.save();
  const forceIn = $('.force');
  const applyForce = () => {
    $('.forceval').textContent = `${cfg.force}%`;
    forceIn.style.setProperty('--v', `${(cfg.force / 150) * 100}%`);
  };
  cfg.force ??= 100;
  forceIn.value = cfg.force; applyForce();
  forceIn.oninput = () => { cfg.force = +forceIn.value; applyForce(); };
  forceIn.onchange = () => Mod.save();
  // panel ustawien znika sam: po kliknieciu obok albo po 3 s bez ruchu poza nim
  root.addEventListener('mousedown', (e) => { if (!panel.contains(e.target) && !e.target.closest('.tune')) panel.classList.remove('open'); });
  $('.tune').onclick = () => { renderModes(); panel.classList.toggle('open'); };

  // --- chowanie paska po 3 s bezczynnosci ---
  let idleTimer;
  function wake() {
    root.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (!panel.matches(':hover') && !root.querySelector('.bar:hover')) { panel.classList.remove('open'); root.classList.add('idle'); } else wake(); }, 3000);
  }
  root.addEventListener('mousemove', wake);
  root.addEventListener('mousedown', wake);

  // --- kolory z okladki ---
  const GREYS = [[240, 240, 240], [185, 196, 210], [150, 156, 168]]; // okladka czarno-biala
  const hsl = (h, sat, l) => {
    const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - sat * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
    return [f(0), f(8), f(4)];
  };
  const sample = document.createElement('canvas');
  sample.width = sample.height = 32;
  const sg = sample.getContext('2d', { willReadFrequently: true });
  const extract = (img) => {
    sg.drawImage(img, 0, 0, 32, 32);
    const d = sg.getImageData(0, 0, 32, 32).data;
    const bins = Array.from({ length: 24 }, () => ({ w: 0, x: 0, y: 0, s: 0, l: 0 }));
    let total = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, gr = d[i + 1] / 255, b = d[i + 2] / 255;
      const max = Math.max(r, gr, b), min = Math.min(r, gr, b), c = max - min;
      if (c < 0.12 || max < 0.18) continue; // szarosci i czern nie niosa koloru
      const hue = (60 * (max === r ? (gr - b) / c : max === gr ? (b - r) / c + 2 : (r - gr) / c + 4) + 360) % 360;
      const l = (max + min) / 2, sat = c / (1 - Math.abs(2 * l - 1)), weight = c * max;
      const bin = bins[(hue / 15) | 0];
      bin.w += weight; bin.x += Math.cos((hue * Math.PI) / 180) * weight; bin.y += Math.sin((hue * Math.PI) / 180) * weight;
      bin.s += sat * weight; bin.l += l * weight; total += weight;
    }
    if (total < 6) return GREYS;
    const picked = [];
    for (const b of bins.filter((x) => x.w > total * 0.04).sort((a, z) => z.w - a.w)) {
      const hue = ((Math.atan2(b.y, b.x) * 180) / Math.PI + 360) % 360;
      if (picked.some((o) => Math.min(Math.abs(o.hue - hue), 360 - Math.abs(o.hue - hue)) < 28)) continue;
      picked.push({ hue, s: Math.min(1, Math.max(0.55, b.s / b.w)), l: Math.min(0.72, Math.max(0.56, b.l / b.w)) });
      if (picked.length === 3) break;
    }
    if (!picked.length) return GREYS;
    const main = picked[0];
    while (picked.length < 3) { // okladka jednokolorowa: odcienie tego samego koloru
      const n = picked.length;
      picked.push({ hue: (main.hue + (n === 1 ? 20 : 340)) % 360, s: main.s * 0.9, l: n === 1 ? 0.76 : 0.48 });
    }
    return picked.map((o) => hsl(o.hue, o.s, o.l));
  };
  // --- przejscie miedzy utworami: kolory i okladka przenikaja sie przez 1,2 s ---
  let art = null, oldArt = null, mix = 1, shades = GREYS, oldShades = GREYS, goal = GREYS, shown = '';
  const paint = () => {
    const k = Math.round(mix * 12) / 12; // skokowo, zeby nie przebudowywac sprite'ow co klatke
    const next = goal.map((c, i) => c.map((v, j) => Math.round(oldShades[i][j] + (v - oldShades[i][j]) * k)));
    if (next.join() === shown) return;
    shown = next.join(); shades = next;
    root.style.setProperty('--sm-accent', `rgb(${next[0].join(',')})`);
  };
  paint();
  // tlo: rozmycie liczone raz na utwor na malym canvasie, zamiast filter:blur w kazdej klatce
  let bgIndex = 0;
  const paintBg = (img, colors) => {
    const b = root.querySelectorAll('.bg')[(bgIndex ^= 1)], x = b.getContext('2d');
    b.width = 640; b.height = 360; // 96x96 rozciagane na ekran 1440p dawalo pasy i kanciaste przejscia
    x.filter = 'blur(48px) brightness(.3) saturate(1.6)';
    x.drawImage(img, -107, -60, 854, 480);
    x.filter = 'none';
    x.setTransform(640 / 96, 0, 0, 360 / 96, 0, 0); // plamy kolorow we wspolrzednych 96x96
    [[14, 82], [84, 18], [50, 45]].forEach(([px, py], i) => {
      const gr = x.createRadialGradient(px, py, 0, px, py, 62);
      gr.addColorStop(0, `rgba(${colors[i].join(',')},.2)`); gr.addColorStop(1, `rgba(${colors[i].join(',')},0)`);
      x.fillStyle = gr; x.fillRect(0, 0, 96, 96);
    });
  };
  const showBg = () => root.querySelectorAll('.bg').forEach((b, i) => b.classList.toggle('show', i === bgIndex));
  const nextFrame = () => new Promise(requestAnimationFrame);

  // --- petla ---
  // nowa okladka jest przygotowywana po kawalku (osobne klatki) i pokazywana dopiero gotowa
  const loadCover = async (src) => {
    const big = src.replace(/ab67616d0000[0-9a-f]{4}/, 'ab67616d0000b273');
    const original = src.replace(/ab67616d0000[0-9a-f]{4}/, 'ab67616d000082c1'); // pelna rozdzielczosc, jesli istnieje
    for (const [url, cors] of [[original, true], [big, true], [src, true], [src, false]]) {
      const img = new Image();
      if (cors) img.crossOrigin = 'anonymous'; // bez tego nie da sie odczytac pikseli
      img.src = url;
      try { await img.decode(); } catch { continue; }
      await nextFrame();
      let colors = goal;
      try { colors = extract(img); } catch (e) { Mod.log('visualizer: brak kolorow z okladki:', e.message); }
      await nextFrame();
      if (src !== coverSrc) return; // w miedzyczasie zmieniono utwor
      paintBg(img, colors);
      await nextFrame();
      const sharp = img.naturalWidth > 1000 ? await createImageBitmap(img, { resizeWidth: 1000, resizeHeight: 1000, resizeQuality: 'high' }) : img;
      if (src !== coverSrc) return;
      oldArt = art; art = sharp; oldShades = shades; goal = colors; mix = 0;
      showBg();
      return;
    }
  };

  // --- mapa uderzen Spotify (analiza utworu) ---
  // prosimy wlasnym mechanizmem zapytan aplikacji: logowanie dolacza ona sama, tokenu nie czytamy
  let api;
  const findApi = () => {
    const main = document.querySelector('#main');
    const stack = [main?.[Object.keys(main).find((k) => k.startsWith('__reactContainer'))]];
    while (stack.length) {
      const f = stack.pop();
      if (!f) continue;
      const v = f.memoizedProps?.instance;
      if (v?.build && v?.resetPendingRequests) return v;
      stack.push(f.child, f.sibling);
    }
  };
  const maps = new Map(); // uri -> mapa albo null (brak analizy)
  const loadMap = async (id) => {
    if (maps.has(id) || !id?.startsWith('spotify:track:')) return;
    maps.set(id, null);
    if (maps.size > 30) maps.delete(maps.keys().next().value);
    try {
      api ||= findApi();
      const { body } = await api.build().withHost('https://spclient.wg.spotify.com')
        .withPath(`/audio-attributes/v1/audio-analysis/${id.split(':')[2]}`).withQueryParameters({ format: 'json' }).send();
      if (!body?.beats?.length) return;
      const segs = body.segments || [], clamp = (v) => Math.max(0, Math.min(1, v));
      const loudness = body.track?.loudness ?? -10;
      maps.set(id, {
        bpm: Math.round(body.track?.tempo || 0),
        beats: body.beats.map((b) => b.start * 1000),
        // sila: glosny fragment i ostry atak dokladnie na uderzeniu; cicha gadka wychodzi blisko zera
        hits: body.beats.map((b) => {
          const from = passed(segs, b.start - 0.08, (x) => x.start), near = [];
          for (let i = from; i < segs.length && segs[i].start < b.start + 0.08; i++) near.push(segs[i]);
          const x = near.sort((a, c) => c.loudness_max - a.loudness_max)[0] || segs[passed(segs, b.start, (y) => y.start) - 1];
          if (!x) return { power: 0, pitches: [] };
          const loud = clamp((x.loudness_max - loudness + 8) / 8);
          const attack = near.length ? clamp((x.loudness_max - x.loudness_start - 3) / 10) : 0.15;
          return { power: loud * (0.55 + 0.45 * attack), pitches: x.pitches };
        }),
      });
    } catch (e) { maps.delete(id); Mod.log('visualizer: brak mapy uderzen:', e.message); }
  };
  // ile elementow tablicy zaczyna sie nie pozniej niz t
  const passed = (arr, t, at = (x) => x) => {
    let lo = 0, hi = arr.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (at(arr[m]) <= t) lo = m + 1; else hi = m; }
    return lo;
  };
  let beatIndex = 0, warmed;
  // kazdy odtwarzany utwor (i nastepny z kolejki) dostaje mape od razu, takze przy zamknietym wizualizatorze
  setInterval(() => {
    const st = p.getState();
    loadMap(st?.item?.uri);
    loadMap(st?.nextItems?.[0]?.uri);
    const next = coverUrl(st?.nextItems?.[0]);
    if (next && next !== warmed) { warmed = next; const img = new Image(); img.crossOrigin = 'anonymous'; img.src = next.replace(/ab67616d0000[0-9a-f]{4}/, 'ab67616d000082c1'); }
  }, 1000);

  // --- prawdziwy dzwiek z pomocnika beat.ps1; bez niego udawany puls ---
  const sound = { at: 0, bass: 0, kick: false, raw: [] };
  let ws = null, wsRetry = 0;
  const connect = () => {
    if (ws || performance.now() < wsRetry) return;
    wsRetry = performance.now() + 3000;
    ws = new WebSocket('ws://127.0.0.1:47800');
    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);
      sound.at = performance.now(); sound.bass = d.b / 100; sound.raw = d.s; sound.bpm = d.bpm;
      // przy znanym tempie uderzenie planujemy sami (z przesunieciem z suwaka, takze do przodu)
      sound.period = d.n >= 0 ? d.p : 0;
      if (sound.period) {
        let at = sound.at + d.n + cfg.sync;
        // liczy sie tylko faza: najblizsza przyszla chwila w siatce (40 ms zapasu na spozniona wiadomosc)
        while (at < sound.at - 40) at += sound.period;
        while (at >= sound.at - 40 + sound.period) at -= sound.period;
        while (at < sound.lastHit + sound.period * 0.5) at += sound.period; // to uderzenie juz bylo
        sound.nextAt = at;
      }
      sound.kick ||= !!d.k;
    };
    ws.onclose = () => { ws = null; };
  };
  sound.lastHit = 0; sound.nextAt = 0; sound.period = 0;
  const bands = new Array(32).fill(0);
  let kickEnv = 0, bassEnv = 0, lastFake = 0;
  const coverUrl = (item) => {
    const u = (item?.images || item?.album?.images || []).at(-1)?.url;
    return u?.startsWith('spotify:image:') ? `https://i.scdn.co/image/${u.slice(14)}` : null;
  };
  // tytul: stary odplywa w gore, nowy wplywa od dolu
  let leaving;
  const showTitle = async (name, artists) => {
    leaving?.cancel();
    const out = leaving = meta.animate([{ opacity: 0, transform: 'translateY(-12px)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
    try { await out.finished; } catch { return; } // w miedzyczasie kolejny utwor
    meta.querySelector('b').textContent = name;
    meta.querySelector('span').textContent = artists;
    out.cancel();
    meta.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  let coverSrc, raf, last = 0, prev = 0, clock = 0, level = 0, uri, frames = 0, counted = 0;
  const icon = (el, name) => { if (el.dataset.icon !== name) { el.dataset.icon = name; el.innerHTML = ICON[name]; } };

  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const lite = window.Mod?.cfg?.lite; // tryb Lekki: 30 klatek i mniejsze plotno
    const interval = 1000 / (lite ? Math.min(cfg.fps, 30) : cfg.fps);
    if (now - last < interval - 0.5) return;
    last = now - ((now - last) % interval);
    const dt = Math.min(0.1, (now - prev) / 1000);
    prev = now;
    frames++;
    if (now - counted >= 1000) { $('.real').textContent = Math.round((frames * 1000) / (now - counted)); frames = 0; counted = now; }

    const s = p.getState(), pos = position(s), ease = (rate) => 1 - Math.exp(-dt * rate);

    // okladka prosto ze stanu odtwarzacza, zeby zmieniala sie razem z tytulem
    const src = coverUrl(s.item) || document.querySelector('[data-testid=now-playing-widget-v2] img')?.src;
    if (src && src !== coverSrc) {
      coverSrc = src;
      loadCover(src);
    }
    if (s.item?.uri !== uri) {
      uri = s.item?.uri; gliding = true; beatIndex = 0; // pasek zjezdza na poczatek zamiast skakac
      loadMap(uri);
      showTitle(s.item?.name ?? '', s.item?.artists?.map((x) => x.name).join(', ') ?? '');
    }

    mix = Math.min(1, mix + dt / 1.2);
    paint();
    const colors = shades, accent = `rgb(${colors[0].join(',')})`;

    const dpr = lite ? Math.min(devicePixelRatio, 1) * 0.75 : devicePixelRatio, w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = w * dpr; canvas.height = h * dpr; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingQuality = 'high'; // domyslna 'low' postrzepia pomniejszana okladke
    g.clearRect(0, 0, w, h);

    level += ((s.isPaused ? 0 : 1) - level) * ease(8);
    if (s.isPaused && level < 0.02) level = 0; // pauza: wszystko staje
    clock += dt * level;
    if (isOpen() && !document.hidden) connect();
    const live = now - sound.at < 500;
    if (s.isPaused) { sound.kick = false; sound.raw = []; sound.bass = 0; } // inne dzwieki z komputera nie ruszaja efektow
    const fake = Math.pow(1 - ((pos / 1000) * 2 % 1), 3); // bez pomocnika: sztuczne 120 BPM
    const map = maps.get(uri), songAt = pos - cfg.sync + dt * 500; // pol klatki zapasu
    const force = (cfg.force ?? 100) / 100, struck = map?.hits[beatIndex - 1];
    bands.forEach((v, i) => {
      // z mapa slupki skacza tylko na uderzeniach; glos i melodia ich nie ruszaja
      const want = map ? (struck && !s.isPaused ? Math.sqrt(kickEnv) * (0.7 + 0.5 * (struck.pitches[(i * 12 / 32) | 0] ?? 0)) * (0.85 + 0.15 * Math.sin(i * 2.7 + beatIndex)) : 0)
        : live ? (sound.raw[i] || 0) / 100 : Math.abs(Math.sin(clock * 3.1 + i * 0.23) * 0.5 + Math.sin(clock * 5.7 - i * 0.41) * 0.3) * level;
      const to = Math.min(1, want * force);
      bands[i] = v + (to - v) * ease(to > v ? 40 : 12); // szybki atak, wolne opadanie
    });
    // uderzenie w tej klatce: z planu (pol klatki zapasu), bez tempa prosto z pomocnika
    let hit = !s.isPaused && !live && !map && fake > 0.8 && lastFake <= 0.8;
    if (map) { // gotowa mapa wygrywa ze zgadywaniem z dzwieku; skok po utworze nie odpala uderzenia
      const i = passed(map.beats, songAt);
      hit = !s.isPaused && i > beatIndex && i - beatIndex <= 2 && map.hits[i - 1].power > 0.2;
      beatIndex = i;
    } else if (live && !s.isPaused) {
      if (!sound.period) hit = sound.kick;
      else if (now >= sound.nextAt - dt * 500) { hit = true; sound.lastHit = sound.nextAt; sound.nextAt += sound.period; }
    }
    lastFake = fake;
    kickEnv = hit ? (map ? map.hits[beatIndex - 1].power : 1) : kickEnv * Math.exp(-dt * (map ? 5 : 7));
    sound.kick = false;
    bassEnv += ((live ? sound.bass : 0) - bassEnv) * ease(sound.bass > bassEnv ? 25 : 8);
    if (s.isPaused) kickEnv = bassEnv = 0;
    const beat = s.isPaused ? 0 : Math.min(1, force * (map ? kickEnv : live ? Math.max(kickEnv, bassEnv * bassEnv * 0.25) : fake));
    if (!force) hit = false;
    if (panel.classList.contains('open')) $('.live').textContent = map ? `Bit: mapa Spotify, ${map.bpm} BPM` : live ? `Dźwięk: na żywo${sound.bpm ? `, ${sound.bpm} BPM` : ''}` : 'Dźwięk: brak pomocnika (puls udawany)';
    const treble = bands.slice(20).reduce((a, b) => a + b, 0) / 12;

    const m = mode();
    if (!m) return;
    const cx = w / 2, cy = (h - 240) / 2 + 30;
    const size = Math.max(150, Math.min(w * 0.34, (h - 240) * 0.5));
    g.save();
    m.draw({ g, w, h, cx, cy, size, t: clock, dt, level, beat, hit, bands, treble, colors, target: goal, cover: art });
    g.restore();

    if (m.art) {
      const d = size * m.art, y = cy + size * (m.artY || 0); // okladka stoi w miejscu
      g.save();
      g.translate(cx, y);
      g.shadowColor = accent; g.shadowBlur = 40;
      g.fillStyle = '#111';
      g.beginPath(); g.roundRect(-d / 2, -d / 2, d, d, m.round ? d / 2 : 18); g.fill();
      g.shadowBlur = 0; g.clip();
      // miekkie przenikanie; nowa okladka lekko "osiada" w nieruchomej ramce
      const k = mix * mix * (3 - 2 * mix), in_ = d * (1 + 0.08 * (1 - k));
      if (oldArt && mix < 1) g.drawImage(oldArt, -d / 2, -d / 2, d, d);
      if (art) { g.globalAlpha = oldArt ? k : 1; g.drawImage(art, -in_ / 2, -in_ / 2, in_, in_); }
      g.restore();
    }
    if (fade > 0.02) {
      const grow = 1 + (1 - fade) * 0.25;
      g.globalAlpha = fade * fade;
      g.drawImage(ghost, cx - cx * grow, cy - cy * grow, w * grow, h * grow);
      g.globalAlpha = 1;
      fade *= Math.exp(-dt * 5);
    }

    // paski: plynny dojazd do celu
    const dest = seeking ? aim : s.duration ? pos / s.duration : 0, diff = dest - shownPos;
    const behind = -diff * s.duration; // ms; drobne cofniecie przeczekujemy zamiast szarpac paskiem
    if (Math.abs(diff) < 0.0015) gliding = false;
    if (seeking || gliding) shownPos += diff * ease(seeking ? 18 : 10);
    else if (!(behind > 0 && behind < 1000)) shownPos += diff * (Math.abs(diff) < 0.005 ? 1 : ease(10));
    seek.value = shownPos; fill(seek);
    $('.cur').textContent = time(seeking ? aim * s.duration : pos);
    $('.dur').textContent = time(s.duration || 0);
    if (now > volUntil) volTarget = null;
    const volume = volTarget ?? getVol();
    shownVol += (volume - shownVol) * ease(18);
    vol.value = shownVol; fill(vol);

    // ikony podmieniamy tylko przy zmianie, inaczej klik trafialby w usuwany element
    icon(playBtn, s.isPaused ? 'play' : 'pause');
    icon($('.mute'), volume > 0 ? 'vol' : 'mute');
    $('.shuffle').classList.toggle('on', !!s.shuffle);
    $('.repeat').classList.toggle('on', s.repeat > 0);
    $('.repeat').title = ['Powtarzanie: wyłączone', 'Powtarzanie: wszystko', 'Powtarzanie: utwór'][s.repeat] ?? 'Powtarzanie';
  };

  let stopTimer;
  const isOpen = () => root.classList.contains('open');
  const open = () => {
    clearTimeout(stopTimer); cancelAnimationFrame(raf);
    root.classList.add('open');
    capSize();
    uri = undefined; prev = counted = performance.now(); frames = 0;
    raf = requestAnimationFrame(loop);
    wake();
  };
  const close = () => {
    if (!isOpen()) return;
    root.classList.remove('open', 'idle'); panel.classList.remove('open');
    ws?.close(); wsRetry = 0;
    clearTimeout(idleTimer);
    stopTimer = setTimeout(() => cancelAnimationFrame(raf), 500); // po animacji wyjscia
    if (document.fullscreenElement === root) document.exitFullscreen();
  };
  $('.x').onclick = close;
  // zminimalizowane okno: pomocnik audio nie ma dla kogo liczyc
  document.addEventListener('visibilitychange', () => { if (document.hidden) { ws?.close(); wsRetry = 0; } });
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch((e) => Mod.log('visualizer:', e.message));
  $('.full').onclick = toggleFull;
  window.addEventListener('keydown', (e) => {
    if (!isOpen() || e.altKey || e.ctrlKey) return;
    if (e.key === 'Escape') close(); // w pelnym ekranie pierwszy Esc tylko z niego wychodzi
    else if (e.key.toLowerCase() === 'f') toggleFull();
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); }
  });

  // przycisk tuz przy ⚙; interwal wystarcza, bo React rzadko przebudowuje pasek
  const mount = () => {
    const gear = document.getElementById('sm-gear');
    if (!gear || document.getElementById('sm-vis')) return;
    const b = document.createElement('button');
    b.id = 'sm-vis';
    b.className = gear.className;
    b.title = 'Wizualizator';
    b.setAttribute('aria-label', 'Wizualizator');
    b.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M1 6h2v4H1zM5 3h2v10H5zM9 1h2v14H9zM13 5h2v6h-2z"/></svg>';
    b.onclick = open;
    gear.before(b);
  };
  setInterval(mount, 1000);
  mount();
});
