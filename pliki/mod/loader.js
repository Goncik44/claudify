// spotmod loader: window.Mod (config, theme, player) + laduje settings.js i pluginy z /mod/manifest.json
(() => {
  const Mod = (window.Mod = {
    req: null,
    log: (...a) => console.log('[mod]', ...a),
    cfg: JSON.parse(localStorage.getItem('spotmod') || '{}'), // { theme, features: { id: { on, opts } } }
  });
  Mod.save = () => localStorage.setItem('spotmod', JSON.stringify(Mod.cfg));
  if (Mod.cfg.theme === undefined) Mod.cfg.theme = 'ocean'; // pierwsze uruchomienie: Granat (null = motyw domyslny)

  // motyw: <link> do /mod/themes/<id>.css; id=null -> domyslny wyglad Spotify
  Mod.setTheme = (id) => {
    let l = document.getElementById('spotmod-theme');
    if (!id) l?.remove();
    else {
      if (!l) document.head.append((l = Object.assign(document.createElement('link'), { id: 'spotmod-theme', rel: 'stylesheet' })));
      l.href = `/mod/themes/${encodeURIComponent(id)}.css`;
    }
    Mod.cfg.theme = id || null;
    Mod.save();
    Mod.scene?.set(Mod.cfg.theme); // zywe tlo (mod/scenes.js)
  };
  if (Mod.cfg.theme === 'violet') Mod.cfg.theme = 'stars'; // Fiolet zastapiony Gwiazdami
  Mod.setTheme(Mod.cfg.theme); // jak najwczesniej, zeby nie bylo migniecia

  // tryb Lekki: filmiki Canvas przy utworach sa zatrzymywane (ukrywa je lite.css); dzwiek gra poza strona
  if (Mod.cfg.lite) document.addEventListener('play', (e) => { if (/canvaz/.test(e.target.currentSrc || '')) e.target.pause(); }, true);

  // rspack runtime: push chunku z callbackiem daje nam require()
  (self.rspackChunk ||= []).push([[Symbol('mod')], {}, (r) => (Mod.req = r)]);

  // rozwiazuje fn() gdy zwroci prawde (aplikacja startuje po naszym skrypcie)
  Mod.waitFor = (fn, ms = 250) =>
    new Promise((ok) => { const t = setInterval(() => { const v = fn(); if (v) { clearInterval(t); ok(v); } }, ms); });

  // PlayerAPI trafia do komponentow Reacta jako prop `playerAPI`: przejdz drzewo fiberow.
  // shortcut: zalezy od tego, ze jakis komponent dalej dostaje ten prop; po zmianie w Spotify popraw tutaj.
  const findPlayer = () => {
    const root = document.querySelector('#main');
    const key = root && Object.keys(root).find((k) => k.startsWith('__reactContainer'));
    const stack = [root?.[key]];
    for (const seen = new Set(); stack.length; ) {
      const f = stack.pop();
      if (!f || seen.has(f)) continue;
      seen.add(f);
      if (f.memoizedProps?.playerAPI) return f.memoizedProps.playerAPI;
      stack.push(f.child, f.sibling);
    }
  };
  const startPlayerSearch = () => (Mod.playerReady = Mod.waitFor(findPlayer, 500).then((p) => (Mod.player = p)));

  const load = (src) => new Promise((ok) => {
    const s = Object.assign(document.createElement('script'), { src, onload: ok, onerror: () => { Mod.log('nie zaladowano', src); ok(); } });
    document.head.append(s);
  });

  fetch('/mod/manifest.json').then((r) => r.json()).then(async (m) => {
    Mod.manifest = m;
    const lite = !!Mod.cfg.lite; // tryb Lekki: bez rysunkow tel i animacji
    if (!lite) await load('/mod/scene-draw.js'); // rysunki teł (dla miniatur; na zywo rysuje je osobny watek)
    await load('/mod/scenes.js'); // przed ustawieniami: panel rysuje z niego miniatury
    await load('/mod/lyrics.js'); // wlasny ekran tekstu
    await load('/mod/autohide.js'); // chowana biblioteka
    await load('/mod/playbar.js'); // dolny pasek
    if (!lite) await load('/mod/anim.js'); // animacje
    await load('/mod/settings.js'); // rejestr funkcji musi istniec zanim ruszą pluginy
    load('/mod/update.js'); // powiadomienie o nowej wersji
    load('/mod/tray.js'); // okladka dla panelu przy zegarze
    if (m.plugins.length) startPlayerSearch(); // bez pluginow nie ma po co co 500 ms przeszukiwac drzewa Reacta
    m.plugins.forEach((p) => load(`/mod/plugins/${p}`));
  });
})();
