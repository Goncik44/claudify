// spotmod: rejestr funkcji + panel ustawien (przycisk ⚙ na gornym pasku albo Alt+,)
// Plugin rejestruje funkcje tak:
//   Mod.addFeature({ id, name, desc, default: true, options: [{ key, label, default, min, max }],
//                    enable(opts) {...}, disable() {...} })
(() => {
  const { cfg } = Mod;
  const h = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  Mod.features = [];
  Mod.addFeature = (f) => {
    Mod.features.push(f);
    const c = ((cfg.features ||= {})[f.id] ||= {});
    c.on ??= f.default ?? true;
    c.opts = { ...Object.fromEntries((f.options || []).map((o) => [o.key, o.default])), ...c.opts };
    if (c.on) f.enable(c.opts);
  };
  const restart = (f) => { const c = cfg.features[f.id]; f.disable?.(); if (c.on) f.enable(c.opts); Mod.save(); };

  document.head.append(h('style', { textContent: `
    #sm-gear svg{width:16px;height:16px;fill:currentColor}
    #sm-overlay{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);backdrop-filter:blur(10px);display:none;align-items:center;justify-content:center;-webkit-app-region:no-drag}
    #sm-overlay.open{display:flex}
    #sm-panel{width:540px;max-height:80vh;overflow:auto;padding:24px;border-radius:12px;box-sizing:border-box;
      background:var(--background-elevated-base,#181818);backdrop-filter:blur(24px) saturate(160%);color:var(--text-base,#fff);font:14px/1.4 sans-serif}
    #sm-panel h2{margin:0 0 16px;font-size:20px;display:flex;justify-content:space-between}
    #sm-panel h3{margin:20px 0 10px;font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--text-subdued,#aaa)}
    #sm-panel button.x{background:none;border:0;color:inherit;font-size:20px;cursor:pointer}
    .sm-themes{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
    .sm-theme{position:relative;height:84px;padding:0;overflow:hidden;border:2px solid transparent;border-radius:10px;cursor:pointer;color:#fff;font-weight:700;text-shadow:0 1px 4px #000,0 0 8px #000}
    .sm-theme canvas{position:absolute;inset:0;width:100%;height:100%}.sm-theme span{position:absolute;left:10px;bottom:7px}
    .sm-theme.on{border-color:var(--essential-bright-accent,#1ed760)}
    .sm-feat{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--background-highlight,#333)}
    .sm-feat .t{flex:1}.sm-feat .d{color:var(--text-subdued,#aaa);font-size:12px}
    .sm-feat input[type=number]{width:60px;margin-left:8px;background:var(--background-highlight,#333);color:inherit;border:0;border-radius:4px;padding:4px}
    .sm-sw{position:relative;flex:none;width:38px;height:22px;border:0;border-radius:11px;cursor:pointer;background:var(--background-highlight,#444)}
    .sm-sw::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s}
    .sm-sw.on{background:var(--essential-bright-accent,#1ed760)}.sm-sw.on::after{left:19px}
    /* szklane okno: widac przez nie motyw */
    #sm-overlay{background:rgba(0,0,0,.18);backdrop-filter:none}
    #sm-panel{width:580px;padding:28px;border-radius:22px;border:1px solid rgba(255,255,255,.14);
      background:linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.02) 40%,rgba(0,0,0,.18)),color-mix(in srgb,var(--background-elevated-base,#181818) 42%,transparent);
      backdrop-filter:blur(16px) saturate(150%);box-shadow:0 30px 80px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.12);text-shadow:0 1px 3px rgba(0,0,0,.6);animation:sm-set-pop .28s cubic-bezier(.22,1,.36,1)}
    @keyframes sm-set-pop{from{opacity:0;transform:translateY(14px) scale(.97)}}
    #sm-panel h2{font:700 22px/1.2 "Segoe UI Variable Display","Segoe UI",sans-serif;align-items:center}
    #sm-panel h3{text-transform:none;letter-spacing:0;font-size:13px;margin:22px 0 12px;color:rgba(255,255,255,.7)}
    #sm-panel button.x{width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.09);font-size:15px;transition:background .2s,transform .2s}
    #sm-panel button.x:hover{background:rgba(255,255,255,.2);transform:rotate(90deg)}
    .sm-themes{gap:12px}
    .sm-theme{height:92px;border:1px solid rgba(255,255,255,.14);border-radius:14px;transition:transform .2s cubic-bezier(.3,1.5,.5,1),box-shadow .2s,border-color .2s}
    .sm-theme:hover{transform:translateY(-3px);box-shadow:0 10px 24px rgba(0,0,0,.5);border-color:rgba(255,255,255,.4)}
    .sm-theme.on{border:2px solid var(--essential-bright-accent,#1ed760);box-shadow:0 0 18px color-mix(in srgb,var(--essential-bright-accent,#1ed760) 55%,transparent)}
    .sm-feat{padding:14px;border:1px solid rgba(255,255,255,.1);border-radius:14px;background:rgba(255,255,255,.05)}
  ` }));

  const panel = h('div', { id: 'sm-panel' });
  const overlay = h('div', { id: 'sm-overlay', onclick: (e) => e.target === overlay && toggle(false) }, panel);

  // tryb Lekki: arkusz lite.css wylacza efekty Spotify
  const setLite = (on) => {
    document.getElementById('sm-lite')?.remove();
    if (on) document.head.append(h('link', { id: 'sm-lite', rel: 'stylesheet', href: '/mod/lite.css' }));
    cfg.lite = on;
    Mod.save();
  };
  // slaby sprzet: tryb Lekki wlacza sie sam (sprawdzane raz, potem decyduje przelacznik)
  const weak = () => {
    if ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4) return true;
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return true;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return /SwiftShader|Basic Render|Intel.*\b(HD|UHD) Graphics/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
  };
  if (!cfg.liteChecked) { cfg.liteChecked = true; if (weak()) cfg.lite = true; }
  setLite(!!cfg.lite);

  const render = () => {
    const themes = [{ id: null, name: 'Domyślny', colors: ['#121212', '#1ed760'] }, ...(Mod.manifest.themes || [])];
    panel.replaceChildren(
      h('h2', {}, 'Claudify', h('button', { className: 'x', textContent: '✕', onclick: () => toggle(false) })),
      h('h3', { textContent: 'Motyw' }),
      h('div', { className: 'sm-themes' }, ...themes.map((t) => {
        const art = h('canvas'), live = Mod.scene?.preview(t.id, art);
        return h('button', {
          className: 'sm-theme' + ((cfg.theme || null) === t.id ? ' on' : ''),
          style: live ? '' : `background:linear-gradient(135deg,${t.colors[0]} 55%,${t.colors[1]} 55%)`,
          onclick: () => { Mod.setTheme(t.id); render(); },
        }, ...(live ? [art] : []), h('span', { textContent: t.name }));
      })),
      h('h3', { textContent: 'Biblioteka' }),
      h('div', { className: 'sm-feat' },
        h('button', { className: 'sm-sw' + (cfg.pinLib ? ' on' : ''), title: cfg.pinLib ? 'Wyłącz' : 'Włącz', onclick: () => {
          cfg.pinLib = !cfg.pinLib; Mod.save();
          if (cfg.pinLib) window.__smSide?.pin(); else window.__smSide?.hide();
          render();
        } }),
        h('div', { className: 't' }, h('div', { textContent: 'Zawsze widoczna' }), h('div', { className: 'd', textContent: 'Lewy pasek z playlistami nie chowa się po zjechaniu myszką' }))),
      h('h3', { textContent: 'Wydajność' }),
      h('div', { className: 'sm-feat' },
        h('button', { className: 'sm-sw' + (cfg.lite ? ' on' : ''), title: cfg.lite ? 'Wyłącz' : 'Włącz', onclick: () => { setLite(!cfg.lite); location.reload(); } }),
        h('div', { className: 't' }, h('div', { textContent: 'Tryb Lekki' }), h('div', { className: 'd', textContent: 'Dla słabszych komputerów: bez ekranu ładowania, żywego tła, animacji i filmików przy utworach, do 90 FPS. Po przełączeniu aplikacja się przeładuje' }))),
      ...(Mod.features.length ? [h('h3', { textContent: 'Funkcje' })] : []), // bez pluginow sekcja znika
      // pluginy laduja sie asynchronicznie, wiec kolejnosc rejestracji jest przypadkowa: sortuj po id
      ...[...Mod.features].sort((a, b) => a.id.localeCompare(b.id)).map((f) => {
        const c = cfg.features[f.id];
        const apply = () => { restart(f); render(); };
        return h('div', { className: 'sm-feat' },
          // wlasny przelacznik: natywny checkbox nie dziala w Spotify (click jest anulowany)
          h('button', { className: 'sm-sw' + (c.on ? ' on' : ''), title: c.on ? 'Wyłącz' : 'Włącz', onclick: () => { c.on = !c.on; apply(); } }),
          h('div', { className: 't' }, h('div', { textContent: f.name }), h('div', { className: 'd', textContent: f.desc || '' })),
          ...(f.options || []).map((o) => h('label', { className: 'd' }, o.label,
            h('input', { type: 'number', min: o.min, max: o.max, value: c.opts[o.key],
              onchange: (e) => { c.opts[o.key] = Math.min(o.max, Math.max(o.min, +e.target.value || o.default)); apply(); } }))));
      }),
    );
  };

  const toggle = (open = !overlay.classList.contains('open')) => {
    if (open) render();
    overlay.classList.toggle('open', open);
  };
  document.body.append(overlay);

  // przycisk wbudowany w gorny pasek, obok dzwonka: bierze klase natywnego przycisku, wiec wyglada jak reszta
  // shortcut: kotwica to data-testid=whats-new-feed-button; jesli Spotify go zmieni, popraw selektor
  const GEAR = '<svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/></svg>';
  const mount = () => {
    const bell = document.querySelector('[data-testid=whats-new-feed-button]');
    if (!bell || document.getElementById('sm-gear')) return;
    const b = h('button', { id: 'sm-gear', className: bell.className, title: 'Claudify: ustawienia (Alt+,)', onclick: () => toggle() });
    b.innerHTML = GEAR;
    bell.parentElement.prepend(b);
  };
  let queued = false; // Spotify mutuje DOM bez przerwy: sprawdzaj najwyzej co 200 ms (timer, bo rAF stoi w tle)
  new MutationObserver(() => queued || (queued = setTimeout(() => { queued = false; mount(); }, 200))).observe(document.body, { childList: true, subtree: true });
  mount();
  window.addEventListener('keydown', (e) => {
    if (e.altKey && e.key === ',') { e.preventDefault(); toggle(); }
    else if (e.key === 'Escape') toggle(false);
  });
  Mod.openSettings = () => toggle(true);
})();
