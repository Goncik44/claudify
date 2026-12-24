// spotmod: biblioteka po lewej chowa sie i wysuwa po najechaniu na lewa krawedz
(() => {
  document.getElementById('sm-autohide-css')?.remove();
  document.head.append(Object.assign(document.createElement('style'), { id: 'sm-autohide-css', textContent: `
    /* paski przewijania: cienka pigulka w kolorze motywu, grubsza po najechaniu */
    .os-scrollbar.os-theme-spotify.os-scrollbar-vertical{width:14px!important}
    .os-scrollbar.os-theme-spotify .os-scrollbar-track{background:transparent!important}
    .os-scrollbar.os-theme-spotify .os-scrollbar-handle{background:transparent!important;position:relative;will-change:transform;transition:transform .12s linear,height .2s ease!important}
    .os-scrollbar-handle:active{transition:none!important}
    .os-scrollbar.os-theme-spotify .os-scrollbar-handle::after{content:'';position:absolute;border-radius:99px;opacity:.55;
      background:linear-gradient(180deg,color-mix(in srgb,var(--sm-accent,#1db954) 45%,#fff),var(--sm-accent,#1db954));
      transition:width .22s ease,height .22s ease,opacity .22s,box-shadow .22s}
    .os-scrollbar-vertical .os-scrollbar-handle::after{top:4px;bottom:4px;right:5px;width:4px}
    .os-scrollbar-horizontal .os-scrollbar-handle::after{left:4px;right:4px;bottom:3px;height:4px}
    .os-scrollbar:hover .os-scrollbar-handle::after,.os-scrollbar-handle:active::after{opacity:1;box-shadow:0 0 10px var(--sm-accent,#1db954)}
    .os-scrollbar-vertical:hover .os-scrollbar-handle::after{width:7px;right:4px}
    .os-scrollbar-horizontal:hover .os-scrollbar-handle::after{height:7px}
    /* bez dzwonka i aktywnosci znajomych */
    [data-testid=whats-new-feed-button],[data-testid=friend-activity-button],[data-testid=pip-toggle-button],[data-testid=fullscreen-mode-button],#sm-vis,[data-testid=action-bar-row] button[role=combobox]:has([data-sortbox-label]){display:none!important}
    /* widok glowny zajmuje tez miejsce po bibliotece */
    [data-testid=root]>div>div:has(>#main-view),[data-testid=root]>div>#main-view{grid-column:1/3!important}
    /* po lewej jest na stale miejsce na dok, wiec waska biblioteka niczego nie przesuwa.
       Rozwinieta (szeroka) odsuwa strone w prawo w normalnym rozmiarze (nic sie nie zmniejsza ani nie
       uklada od nowa). To sama transformacja na karcie graficznej, wiec nie przycina */
    /* przesuwa sie sama zawartosc, a #main-view (ma overflow:hidden) stoi i przycina ja z prawej:
       nic nie trzeba malowac od nowa w trakcie ruchu */
    #main-view{margin-left:80px!important;width:auto!important;min-width:0}
    #main-view>.main-view-container{transition:translate .26s cubic-bezier(.4,0,.2,1)}
    html.sm-side.sm-wide #main-view>.main-view-container{translate:var(--sm-shift,263px) 0;
      transition:translate .6s var(--sm-soft,cubic-bezier(.22,1,.36,1))}
    @media (prefers-reduced-motion:reduce){html #main-view>.main-view-container{transition:none!important}}

    /* biblioteka: calkiem przezroczysta, widac tylko okladki */
    #Desktop_LeftSidebar_Id{position:absolute!important;left:6px;top:0;bottom:6px;width:calc(var(--left-sidebar-width,72)*1px);z-index:50;overflow:hidden;
      transform:translate3d(calc(-100% - 20px),0,0) scale(.94);transform-origin:left center;opacity:0;will-change:transform,opacity;
      transition:transform .26s cubic-bezier(.4,0,.2,1),opacity .22s ease}
    html.sm-side #Desktop_LeftSidebar_Id{transform:none;opacity:1;
      transition:transform .6s var(--sm-soft,cubic-bezier(.22,1,.36,1)),opacity .3s ease}
    html #Desktop_LeftSidebar_Id#Desktop_LeftSidebar_Id,
    #Desktop_LeftSidebar_Id#Desktop_LeftSidebar_Id :is(nav,.YourLibraryX,div:has(>.YourLibraryX),header){background:transparent!important;box-shadow:none!important}
    #Desktop_LeftSidebar_Id header button{background:transparent!important;border-radius:15px!important;transition:background .2s,scale .35s var(--sm-bounce,ease)!important}
    #Desktop_LeftSidebar_Id header button:hover{background:color-mix(in srgb,var(--sm-accent,#1db954) 45%,transparent)!important;scale:1.1}
    /* okragle przyciski naglowka z poswiata */
    #Desktop_LeftSidebar_Id header button{border-radius:999px!important}
    #Desktop_LeftSidebar_Id header button:hover{box-shadow:0 0 18px color-mix(in srgb,var(--sm-accent,#1db954) 55%,transparent)!important}
    /* "Biblioteka": Spotify wsuwa ikone i napis przy najechaniu, przez co tlo nie obejmowalo tekstu.
       Tu ikona i napis stoja w miejscu w jednej pigulce */
    html #Desktop_LeftSidebar_Id header button:is([aria-label^="Zwiń"],[aria-label^="Collapse"]){display:flex!important;align-items:center;gap:9px;width:auto!important;flex-shrink:0;transform:none!important;padding:8px 15px 8px 14px!important;margin:-4px 0!important;scale:1!important}
    html #Desktop_LeftSidebar_Id header button:is([aria-label^="Zwiń"],[aria-label^="Collapse"])>*{transform:none!important;opacity:1!important;margin:0!important}
    /* zwinieta: sama ikona biblioteki w kolku (druga ikona nakladala sie na pierwsza) */
    html #Desktop_LeftSidebar_Id header button:is([aria-label^="Otwórz"],[aria-label^="Open"]){display:grid!important;place-content:center;place-items:center;width:44px!important;height:44px!important;padding:0!important;margin:-3px auto!important;transform:none!important;translate:-2px 0}
    html #Desktop_LeftSidebar_Id header button:is([aria-label^="Otwórz"],[aria-label^="Open"])>span:first-child{transform:none!important;margin:0!important}
    html #Desktop_LeftSidebar_Id header button:is([aria-label^="Otwórz"],[aria-label^="Open"])>span:first-child~span:not(:last-child){display:none!important}
    /* dymek "Zwiń Bibliotekę" zaslanial gorny pasek, a przycisk i tak ma napis */
    html:has(#Desktop_LeftSidebar_Id header button:is([aria-label^="Zwiń"],[aria-label^="Collapse"]):hover) [data-tippy-root]:has([role=tooltip],[data-encore-id=tooltip]){display:none!important}
    html:not(.sm-wide) #Desktop_LeftSidebar_Id .os-scrollbar{display:none!important}
    html:not(.sm-wide) #Desktop_LeftSidebar_Id .YourLibraryX>div+div{-webkit-mask-image:linear-gradient(transparent,#000 14px,#000 calc(100% - 44px),transparent);mask-image:linear-gradient(transparent,#000 14px,#000 calc(100% - 44px),transparent)}
    /* najechanie na okladke: sama cienka obwodka, bez kwadratowej poswiaty i podswietlenia wiersza */
    html:not(.sm-wide) #Desktop_LeftSidebar_Id :is([role=row],[role=row] [role=group],[role=row] [role=gridcell]),
    html:not(.sm-wide) #Desktop_LeftSidebar_Id [role=row] *::before,html:not(.sm-wide) #Desktop_LeftSidebar_Id [role=row] *::after{background:transparent!important;box-shadow:none!important}
    #Desktop_LeftSidebar_Id [role=row] :is(img,div:has(>img)){border-radius:14px!important}
    #Desktop_LeftSidebar_Id [role=row] [aria-labelledby*=":artist:"] :is(img,div:has(>img)){border-radius:50%!important}
    #Desktop_LeftSidebar_Id [role=row] img{outline:2px solid transparent;outline-offset:2px;transition:scale .4s var(--sm-bounce,ease),outline-color .25s!important}
    #Desktop_LeftSidebar_Id [role=row]:hover img{scale:1.13;outline-color:var(--sm-accent,#1db954)}
    html:not(.sm-wide) #Desktop_LeftSidebar_Id [role=row]:hover div:has(>img){overflow:visible!important}

    /* lista utworow: zaokraglone okladki, spokojniejsze kolumny poboczne */
    #main-view [data-testid=tracklist-row] img{border-radius:9px!important;box-shadow:0 5px 14px rgba(0,0,0,.45)}
    #main-view [data-testid=tracklist-row]>[aria-colindex]:not([aria-colindex="2"]){opacity:.7;transition:opacity .2s}
    #main-view [data-testid=tracklist-row]:hover>[aria-colindex]{opacity:1}
  ` }));

  // zamiast pelnego ekranu Spotify: przycisk na dolnym pasku odpalajacy nasz odtwarzacz (wizualizator)
  clearInterval(window.__smPlayerBtn);
  document.getElementById('sm-player-btn')?.remove();
  const mountPlayer = () => {
    const full = document.querySelector('[data-testid=fullscreen-mode-button]');
    if (!full || !document.getElementById('sm-vis') || document.getElementById('sm-player-btn')) return;
    const b = Object.assign(document.createElement('button'), { id: 'sm-player-btn', className: full.className, title: 'Odtwarzacz' });
    b.setAttribute('aria-label', 'Odtwarzacz');
    b.innerHTML = full.innerHTML; // ta sama ikona, co w Spotify
    b.onclick = () => { window.Mod?.lyrics?.open(false); document.getElementById('sm-vis')?.click(); };
    full.after(b);
  };
  window.__smPlayerBtn = setInterval(mountPlayer, 1000);
  mountPlayer();

  // jedno klikniecie w piosenke ja puszcza (linki, przyciski i zaznaczanie z Ctrl/Shift dzialaja jak dawniej)
  if (window.__smRow) removeEventListener('click', window.__smRow, true);
  window.__smRow = (e) => {
    if (e.button || e.detail !== 1 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
    const row = e.target.closest?.('[data-testid="tracklist-row"]');
    const own = e.target.closest?.('a, button, input, label, [role=checkbox]');
    if (!row || (own && row.contains(own))) return;
    const play = row.querySelector('[aria-colindex="1"] button');
    // "Wstrzymaj" = ta piosenka juz gra, klikniecie jej nie zatrzymuje
    if (play && /^(Odtwórz|Play)/.test(play.getAttribute('aria-label') || '')) play.click();
  };
  addEventListener('click', window.__smRow, true);
  document.getElementById('sm-rowclick')?.remove();
  document.head.append(Object.assign(document.createElement('style'), { id: 'sm-rowclick', textContent: '[data-testid="tracklist-row"]{cursor:pointer}' }));

  // prawy panel "Teraz odtwarzane" zawsze zwiniety, chyba ze otworzysz go sam (strzalka, kolejka, urzadzenia)
  if (window.__smNpv) { clearInterval(window.__smNpv.timer); window.__smNpv.observer?.disconnect(); removeEventListener('pointerdown', window.__smNpv.click, true); }
  const SHOW = 'button[aria-label="Pokaż widok Teraz odtwarzane"], button[aria-label="Show Now Playing view"]';
  const OPENERS = SHOW + ', button[aria-label="Widok Teraz odtwarzane"], button[aria-label="Now Playing view"], [data-testid=control-button-queue], button[aria-label="Podłącz do urządzenia"], button[aria-label="Connect to a device"]';
  let asked = -Infinity, wasOpen = false, hidAt = 0;
  // zwykle klikniecie (np. start piosenki) sie nie liczy, tylko przyciski, ktore otwieraja panel
  const click = (e) => { if (e.target.closest?.(OPENERS)) asked = performance.now(); };
  // kolumna "Data dodania" znika z list, a jej miejsce przejmuje kolumna obok
  document.getElementById('sm-nodate')?.remove();
  document.head.append(Object.assign(document.createElement('style'), { id: 'sm-nodate', textContent: [2, 3, 4, 5, 6, 7, 8].map((k) =>
    `[data-sm-nodate="${k}"] :is([role=columnheader],[data-testid=tracklist-row]>*)[aria-colindex="${k}"]{display:none!important}
     [data-sm-nodate="${k}"] :is([role=columnheader],[data-testid=tracklist-row]>*)[aria-colindex="${k - 1}"]{grid-column-end:span 2}`).join('')
    // rzad z gatunkami nad "Polubionymi" (Gry, Rap, Trap...)
    + '#main-view [data-testid=playlist-page] .contentSpacing:has(>div>[data-testid=carousel-scroller] [role=listbox]){display:none!important}' }));
  const noDate = () => {
    for (const grid of document.querySelectorAll('#main-view [role=grid]')) {
      const k = [...grid.querySelectorAll('[role=columnheader]')].find((h) => /Data dodania|Date added/.test(h.textContent))?.getAttribute('aria-colindex');
      if (!k) delete grid.dataset.smNodate;
      else if (grid.dataset.smNodate !== k) grid.dataset.smNodate = k;
    }
  };
  const tidy = () => {
    noDate();
    const hide = document.querySelector('button[aria-label="Ukryj widok Teraz odtwarzane"], button[aria-label="Hide Now Playing view"]');
    const panel = document.getElementById('Desktop_PanelContainer_Id'); // otwarty = wjechal na ekran
    const open = !!hide && !!panel && panel.getBoundingClientRect().x < innerWidth - 100;
    if (open && !wasOpen && performance.now() - asked > 2000) {
      if (performance.now() - hidAt > 150) { hidAt = performance.now(); hide.click(); }
    } else wasOpen = open;
  };
  addEventListener('pointerdown', click, true);
  let queued = 0;
  const observer = new MutationObserver(() => { queued ||= setTimeout(() => { queued = 0; tidy(); }, 30); }); // od razu, zeby panel nie zdazyl wyjechac
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'inert', 'aria-hidden'] });
  window.__smNpv = { click, observer, timer: setInterval(tidy, 400) };

  if (window.__smSide) { removeEventListener('mousemove', window.__smSide.move); removeEventListener('mouseout', window.__smSide.out); window.__smSide.sizes?.disconnect(); }
  let timer;
  // prawdziwa szerokosc biblioteki (zwinieta albo rozwinieta) i o ile odsunac strone
  const fit = (side) => {
    const main = document.getElementById('main-view'), w = side.offsetWidth;
    document.documentElement.classList.toggle('sm-wide', w > 120);
    const shift = `${Math.max(0, w + 14 - 80)}px`;
    if (main && main.style.getPropertyValue('--sm-shift') !== shift) main.style.setProperty('--sm-shift', shift);
  };
  // szerokosc zmienia sie tez bez ruchu myszki (klik w "Rozwin"), wiec pilnujemy samej biblioteki
  let watched = null, width = 0;
  const sizes = new ResizeObserver(() => {
    if (!watched) return;
    const grown = watched.offsetWidth - width;
    width = watched.offsetWidth;
    fit(watched);
    // rozwinieta odslania sie w tym samym tempie, w jakim strona robi jej miejsce
    if (grown > 40 && document.documentElement.classList.contains('sm-side')) {
      watched.animate([{ clipPath: `inset(0 ${grown}px 0 0)` }, { clipPath: 'inset(0 0 0 0)' }], { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
  });
  const watch = (side) => { if (side !== watched) { sizes.disconnect(); width = side.offsetWidth; sizes.observe((watched = side)); } };
  const show = (on) => {
    clearTimeout(timer); timer = null;
    const root = document.documentElement;
    if (root.classList.contains('sm-side') === on) return;
    const side = document.getElementById('Desktop_LeftSidebar_Id');
    if (side) { watch(side); fit(side); }
    root.classList.toggle('sm-side', on); // wysuniecie doku robi CSS
  };
  const hideSoon = () => { timer ||= setTimeout(() => show(false), 60); };
  const move = (e) => {
    const side = document.getElementById('Desktop_LeftSidebar_Id');
    if (!side) return;
    const open = document.documentElement.classList.contains('sm-side');
    const area = side.parentElement.getBoundingClientRect();
    const top = area.top + side.offsetTop, inRow = e.clientY >= top && e.clientY <= top + side.offsetHeight;
    if (!open) { if (inRow && e.clientX <= 14) show(true); return; }
    watch(side); // Spotify potrafi zbudowac biblioteke od nowa
    // przy otwartym menu (np. prawy klik na playliscie) biblioteka zostaje
    if (e.target.closest('#context-menu, [data-tippy-root], [role=menu]') || (inRow && e.clientX <= side.offsetWidth + 16)) { clearTimeout(timer); timer = null; }
    else hideSoon();
  };
  const out = (e) => { if (!e.relatedTarget) hideSoon(); }; // kursor wyszedl poza okno
  window.__smSide = { move, out, sizes };
  addEventListener('mousemove', move, { passive: true });
  addEventListener('mouseout', out);
})();
