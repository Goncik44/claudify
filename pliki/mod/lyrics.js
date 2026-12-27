// spotmod: wlasny ekran tekstu na tle motywu, wypelniany plynnie przesuwajaca sie krawedzia
// Spotify podaje tylko czasy linijek, wiec wypelnienie rozkladamy rowno w czasie linijki (przyblizenie).
(() => {
  document.getElementById('sm-lyrics')?.remove();
  const root = Object.assign(document.createElement('div'), { id: 'sm-lyrics' });
  root.innerHTML = '<canvas class="bg"></canvas><div class="view"><div class="col"></div></div><button class="x" title="Zamknij (Esc)">✕</button>';
  const col = root.querySelector('.col'), view = root.querySelector('.view');
  const bg = root.querySelector('.bg'), bgx = bg.getContext('2d');
  document.body.append(root);
  document.getElementById('sm-lyrics-css')?.remove();
  document.head.append(Object.assign(document.createElement('style'), { id: 'sm-lyrics-css', textContent: `
    #sm-lyrics{position:fixed;left:0;right:0;top:var(--sm-top,64px);bottom:var(--sm-bottom,90px);z-index:9001;display:none;overflow:hidden;color:#fff;
      font:800 clamp(26px,3vw,56px)/1.24 "Segoe UI Variable Display","Segoe UI",sans-serif;letter-spacing:-.015em;background:#000}
    #sm-lyrics .bg{position:absolute;inset:0;width:100%;height:100%}
    #sm-lyrics .view{position:absolute;inset:0;overflow:hidden;-webkit-mask-image:linear-gradient(transparent,#000 14%,#000 82%,transparent)}
    html.sm-lyrics-open #sm-lyrics{display:block;animation:sm-screen .8s var(--sm-soft,cubic-bezier(.22,1,.36,1))}
    @keyframes sm-screen{from{opacity:0;transform:translateY(60px) scale(.94)}}
    #sm-lyrics .sm-wait{display:block;position:relative;overflow:hidden;height:.72em;margin:0 0 1.15em;border-radius:99px;background:rgba(255,255,255,.09)}
    #sm-lyrics .sm-wait:first-child{margin-top:22vh}
    #sm-lyrics .sm-wait::after{content:'';position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(100deg,transparent 15%,color-mix(in srgb,var(--sm-accent,#fff) 45%,transparent) 50%,transparent 85%);animation:sm-wait 1.15s ease-in-out infinite;animation-delay:inherit}
    @keyframes sm-wait{to{transform:translateX(100%)}}
    #sm-lyrics .col{position:absolute;left:12%;right:12%;top:0}
    #sm-lyrics .line{margin:0 0 .7em;cursor:pointer;transform-origin:left center;opacity:.3;text-wrap:balance;
      transform:translateY(var(--y,0px)) scale(.94);filter:blur(2.6px) drop-shadow(0 0 0 transparent);
      transition:transform .95s var(--sm-soft,cubic-bezier(.22,1,.36,1)),opacity .5s ease,filter .5s ease;transition-delay:var(--dl,0s),0s,0s}
    #sm-lyrics .line.d1{opacity:.46;filter:blur(.8px) drop-shadow(0 0 0 transparent)}
    #sm-lyrics .line.d2{filter:blur(1.7px) drop-shadow(0 0 0 transparent)}
    #sm-lyrics .line.on{opacity:1;transform:translateY(var(--y,0px));
      filter:blur(0px) drop-shadow(0 0 .32em color-mix(in srgb,var(--sm-accent,#fff) 42%,transparent))}
    #sm-lyrics .line:hover{opacity:.85;filter:blur(0px) drop-shadow(0 0 0 transparent)}
    #sm-lyrics .w{display:inline-block;white-space:pre;padding:0 .04em;margin:0 -.04em}
    #sm-lyrics:not(.plain) .on .w{color:transparent;-webkit-background-clip:text;background-clip:text;
      background-image:linear-gradient(90deg,#fff calc(var(--p,-99px) - .6em),rgba(255,255,255,.32) calc(var(--p,-99px) + .6em))}
    #sm-lyrics.plain .view{overflow-y:auto}
    #sm-lyrics.plain .col{position:static;margin:80px 12%}
    #sm-lyrics.plain .line{opacity:.9;filter:none;transform:none;cursor:default}
    #sm-lyrics .msg{opacity:.6}
    #sm-lyrics .x:hover{scale:1.15;rotate:90deg}#sm-lyrics .x:active{scale:.8}
    #sm-lyrics .x{transition:scale .6s var(--sm-bounce,ease),rotate .6s var(--sm-bounce,ease);position:absolute;top:14px;right:22px;width:36px;height:36px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;font-size:15px;cursor:pointer}
  ` }));

  // zapytanie idzie mechanizmem samej aplikacji (jak mapa bitu): logowanie dolacza ona, tokenu nie czytamy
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
  const load = async (uri) => {
    if (!uri?.startsWith('spotify:track:')) return null;
    api ||= findApi();
    const { body } = await api.build().withHost('https://spclient.wg.spotify.com')
      .withPath(`/color-lyrics/v2/track/${uri.split(':')[2]}`).withQueryParameters({ format: 'json' }).send();
    return body?.lyrics || null;
  };

  let uri, lines = [], synced = false, active = -2, raf, jump = null, clock = null, last = 0;
  const position = (s) => {
    const elapsed = (since) => (s.isPaused ? 0 : Date.now() - since);
    if (jump && (Date.now() - jump.at > 1500 || s.timestamp >= jump.at)) jump = null;
    return jump ? jump.to + elapsed(jump.at) : s.positionAsOfTimestamp + elapsed(s.timestamp);
  };
  const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text ?? '' });

  const show = (data) => {
    col.textContent = '';
    col.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
    col.style.removeProperty('--y');
    active = -2;
    clock = null;
    synced = data?.syncType === 'LINE_SYNCED';
    root.classList.toggle('plain', !synced);
    if (!data?.lines?.length) { lines = []; col.append(el('p', 'line on msg', 'Brak tekstu dla tego utworu')); return; }
    lines = data.lines.map((l) => ({ start: Number(l.startTimeMs) || 0, text: l.words || '♪' }));
    lines.forEach((l, i) => {
      l.el = el('p', 'line');
      // cale slowa (nie pojedyncze litery): rowna linia bazowa i normalne odstepy miedzy literami
      l.words = l.text.split(/(?<= )/).map((word) => el('span', 'w', word));
      l.el.append(...l.words);
      // czas spiewania: do nastepnej linijki, ale bez rozciagania na przerwy instrumentalne
      const gap = (lines[i + 1]?.start ?? l.start + 4000) - l.start;
      l.dur = Math.max(300, Math.min(gap * 0.95, 600 + l.text.length * 110));
      l.el.onclick = () => {
        if (!synced) return;
        jump = { to: l.start, at: Date.now() };
        Mod.player.seekTo(l.start);
      };
      col.append(l.el);
    });
  };

  let drawn = 0;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (window.Mod?.cfg?.lite) { const now = performance.now(); if (now - drawn < 1000 / 90 - 0.5) return; drawn = now; } // tryb Lekki: 90 klatek
    // tlo motywu: kopia tego samego plotna, ktore lezy za Spotify (paski na gorze i dole zostaja bez zmian)
    const scene = document.getElementById('sm-scene');
    if (bg.width !== root.clientWidth || bg.height !== root.clientHeight) { bg.width = root.clientWidth; bg.height = root.clientHeight; }
    if (scene && bg.width) {
      const k = scene.width / innerWidth;
      bgx.drawImage(scene, 0, root.offsetTop * k, scene.width, bg.height * k, 0, 0, bg.width, bg.height);
      bgx.fillStyle = 'rgba(0,0,0,.28)'; bgx.fillRect(0, 0, bg.width, bg.height); // czytelnosc na jasnych motywach
    } else bgx.clearRect(0, 0, bg.width, bg.height);
    const s = Mod.player?.getState();
    if (!s?.item) return;
    if (s.item.uri !== uri) {
      const want = (uri = s.item.uri);
      lines = []; col.textContent = ''; col.style.removeProperty('--y');
      for (const [k, w] of [62, 78, 54, 70, 46].entries()) col.appendChild(el('i', 'sm-wait')).style.cssText = `width:${w}%;animation-delay:${k * 70}ms`;
      load(want).catch((e) => { Mod.log('lyrics:', e.message); return null; }).then((d) => { if (uri === want) show(d); });
      return;
    }
    if (!synced || !lines.length) return;
    // wlasny zegar: drobne poprawki czasu ze Spotify rozkladamy na klatki, zeby wypelnianie nie cofalo sie ani nie skakalo
    const target = position(s), now = performance.now(), dt = Math.min(100, now - last);
    last = now;
    if (clock === null || s.isPaused || Math.abs(target - clock) > 600) clock = target;
    else clock += Math.max(0, dt + (target - clock) * 0.06);
    const pos = clock;
    let i = -1;
    while (i + 1 < lines.length && lines[i + 1].start <= pos) i++;
    if (i !== active) {
      active = i;
      lines.forEach((l, k) => {
        const d = Math.abs(k - Math.max(i, 0));
        l.el.className = 'line' + (k === i ? ' on' : d === 1 ? ' d1' : d === 2 ? ' d2' : '');
        // kolejne linijki ruszaja z lekkim opoznieniem, jedna po drugiej
        l.el.style.setProperty('--dl', `${Math.max(0, Math.min(7, k - Math.max(i, 0) + 1)) * 40}ms`);
      });
      const cur = lines[Math.max(i, 0)].el;
      col.style.setProperty('--y', `${Math.round(root.clientHeight * 0.4 - cur.offsetTop - cur.offsetHeight / 2)}px`);
      const at = lines[Math.max(i, 0)];
      at.widths = at.words.map((w) => w.offsetWidth);
      at.total = at.widths.reduce((a, b) => a + b, 0);
      at.edge = parseFloat(getComputedStyle(at.el).fontSize) * 0.6;
    }
    const l = lines[i];
    if (!l) return;
    // jedna miekka krawedz jedzie ze stala predkoscia (w pikselach) przez wszystkie slowa linijki
    let x = Math.max(0, Math.min(1, (pos - l.start) / l.dur)) * (l.total + 2 * l.edge) - l.edge;
    l.words.forEach((w, k) => { w.style.setProperty('--p', `${x.toFixed(1)}px`); x -= l.widths[k]; });
  };

  const open = (on) => {
    cancelAnimationFrame(raf);
    document.documentElement.classList.toggle('sm-lyrics-open', on);
    if (!on) return;
    // miejsce miedzy gornym paskiem a paskiem odtwarzania: oba zostaja uzywalne
    const top = document.querySelector('#global-nav-bar')?.getBoundingClientRect().bottom ?? 64;
    const bar = document.querySelector('aside[data-testid=now-playing-bar]')?.getBoundingClientRect().top ?? innerHeight - 90;
    document.documentElement.style.setProperty('--sm-top', `${top}px`);
    document.documentElement.style.setProperty('--sm-bottom', `${innerHeight - bar}px`);
    uri = null; // pobierz i ustaw od nowa (rozmiar okna mogl sie zmienic)
    frame();
  };
  const isOpen = () => document.documentElement.classList.contains('sm-lyrics-open');
  root.querySelector('.x').onclick = () => open(false);
  Mod.lyrics = { open, isOpen };

  // przycisk tekstu Spotify otwiera nasz ekran; inne przyciski nawigacji go zamykaja
  if (window.__smLyricsClick) removeEventListener('click', window.__smLyricsClick, true);
  if (window.__smLyricsKey) removeEventListener('keydown', window.__smLyricsKey, true);
  window.__smLyricsClick = (e) => {
    if (e.target.closest('[data-testid=lyrics-button]')) { e.preventDefault(); e.stopPropagation(); open(!isOpen()); }
    else if (isOpen() && !e.target.closest('#sm-lyrics') && e.target.closest('#global-nav-bar, a[href]')) open(false);
  };
  window.__smLyricsKey = (e) => { if (e.key === 'Escape' && isOpen()) open(false); };
  addEventListener('click', window.__smLyricsClick, true);
  addEventListener('keydown', window.__smLyricsKey, true);
})();
