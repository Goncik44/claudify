// spotmod: zywe sceny motywow, rysowane na canvasie ZA interfejsem Spotify
(() => {
  // ---------- animacja "dodano" od Spotify (zielona) - wylaczona ----------
  // Zielen jest wpisana w plik animacji, ktorego CSS nie siega. Przycisk pobiera ten plik przez fetch,
  // wiec dostaje pusta, jednoklatkowa animacje i od razu pokazuje ikone motywu; efekt robi anim.js.
  const nativeFetch = window.__smFetch || (window.__smFetch = window.fetch.bind(window));
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input?.url || String(input);
    if (!/plus-(de)?selected-confetti[^/]*\.json/.test(url)) return nativeFetch(input, init);
    window.__smSwapped = (window.__smSwapped || 0) + 1;
    return Promise.resolve(new Response('{"v":"5.7.4","fr":60,"ip":0,"op":1,"w":24,"h":24,"layers":[]}', { headers: { 'Content-Type': 'application/json' } }));
  };
  const { cfg } = Mod;
  const { scenes = {}, layer } = window.smScenes || {}; // w trybie Lekkim brak rysunki teł: mod/scene-draw.js

  // panele Spotify przepuszczaja scene; --sm-glass (przezroczystosc) definiuje kazdy motyw
  // shortcut: czesc selektorow opiera sie na strukturze Spotify; po aktualizacji sprawdz, czy tlo widac
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
    #sm-cap{position:fixed;right:0;top:0;z-index:-1;pointer-events:none}
    #sm-scene{position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:-1;pointer-events:none}
    /* panele w 100% przezroczyste */
    html.sm-scene,html.sm-scene .encore-dark-theme{--sm-glass:transparent!important}
    /* bez cienia po lewej; bez tla pod napisami ratuje je jasniejszy szary i cien liter */
    html.sm-scene .L4ULnrZfqED8dnsf1kRt{background-image:none!important}
    /* strona wykonawcy i albumu: bez szarych paneli, baner znika miekko w tlo */
    html.sm-scene #main-view [data-testid=overscroll-background],html.sm-scene #main-view .GfTKUTxvt__lBLQKmG9m::after{display:none!important}
    html.sm-scene #main-view .r8bczAWCEgb9_L0iyIcc{background:none!important}
    html.sm-scene #main-view .GfTKUTxvt__lBLQKmG9m{-webkit-mask-image:linear-gradient(#000 62%,transparent 100%);mask-image:linear-gradient(#000 62%,transparent 100%)}
    html.sm-scene #Desktop_LeftSidebar_Id *,html.sm-scene [data-testid=entity-header] *{box-shadow:none!important}
    html.sm-scene,html.sm-scene .encore-dark-theme{--text-subdued:rgba(255,255,255,.85)!important}
    html.sm-scene #main-view,html.sm-scene #Desktop_PanelContainer_Id{text-shadow:0 1px 3px rgba(0,0,0,.75)}
    html.sm-scene [data-testid=root]>div,html.sm-scene #global-nav-bar,html.sm-scene #Desktop_LeftSidebar_Id,
    html.sm-scene .sm-col-panel:not(#_){background:transparent!important}
    html.sm-scene [data-testid=root]>div>.sm-col-bar{background:var(--sm-glass)!important}
    html.sm-scene :is(#main-view,#Desktop_PanelContainer_Id,.YourLibraryX),
    html.sm-scene :is(#main-view,#Desktop_PanelContainer_Id,.YourLibraryX) .encore-dark-theme{--background-base:var(--sm-glass)!important}
    html.sm-scene :is(#main-view,#Desktop_PanelContainer_Id){background:var(--sm-glass)!important}
    html.sm-scene .sm-lib-wrap{background:transparent!important}
    html.sm-scene .YourLibraryX{background:var(--sm-glass)!important}
    html.sm-scene #Desktop_PanelContainer_Id>div,html.sm-scene #Desktop_PanelContainer_Id::before{background:transparent!important}
    html.sm-scene .sm-panel-wrap:not(#_){background:transparent!important}
    /* zwiniety panel "teraz odtwarzane": bez wystajacej krawedzi i czarnego paska, zostaje sama strzalka */
    html.sm-scene .OtWH14qKagO8aqT0HtsO #Desktop_PanelContainer_Id{visibility:hidden!important}
    html.sm-scene .OtWH14qKagO8aqT0HtsO .tRMFUuDQM_PhKjLva9eK{background:transparent!important}
    /* kolorowe tla naglowkow (playlista, album, start): przezroczyste */
    html.sm-scene [data-testid=entity-header]>div:empty,
    html.sm-scene #main-view .IfBZ5VdI_2nwDMl4H6Yh,
    html.sm-scene #main-view .kMaYBahSBLOnErF7DLR2{opacity:0!important}
    /* po przewinieciu: pelne tlo, zeby utwory nie przeswitywaly pod naglowkami */
    /* bez przyklejanego paska po przewinieciu: naglowek tabeli jedzie razem z lista, wiec nic sie nie naklada */
    html.sm-scene #main-view [data-testid=topbar]{display:none!important}
    html.sm-scene #main-view .rrn0EjHTu7eCxn9G0Rrc{position:static!important;background:transparent!important}
    /* szklane wyszukiwanie: pole i lista podpowiedzi */
    html.sm-scene #global-nav-bar input[data-testid=search-input]{background:color-mix(in srgb,var(--sm-accent,#888) 12%,transparent)!important;border-radius:999px}
    html.sm-scene #global-nav-bar :is(.ATzSlFakPhgCcp6m2wgQ,.qL3G2YNAFXRYA0LQpliN){
      background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.015) 40%,rgba(0,0,0,.2)),color-mix(in srgb,var(--background-elevated-base,#181818) 55%,transparent)!important;
      backdrop-filter:blur(22px) saturate(150%);border:1px solid rgba(255,255,255,.12);border-radius:20px!important;box-shadow:0 24px 60px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.1)!important}
    html.sm-scene [data-testid=search-dropdown] :is(.JhOTA2pevTUzQPJ7GJG0,.mpICfsij5OtOnUA3OExg){background:rgba(255,255,255,.07)!important}
    html.sm-scene [data-testid=search-dropdown] [role=option]{border-radius:12px;transition:background .15s}
    html.sm-scene [data-testid=search-dropdown] [role=option]:hover{background:rgba(255,255,255,.09)!important}
    /* bez szarego tla pod karta najlepszego wyniku */
    html.sm-scene #main-view .e-101111-legacy-box--tinted{background:transparent!important}
    html.sm-scene #main-view .e-101111-legacy-box--tinted:hover{background:rgba(255,255,255,.07)!important}
    /* zielone przyciski play na kartach w kolorze motywu */
    html.sm-scene #main-view .encore-bright-accent-set{background-color:var(--sm-accent,#1ed760)!important}
    /* tytul playlisty: Segoe Display i przejscie z bieli w jasny kolor motywu */
    html.sm-scene [data-testid=entityTitle] h1{font-family:"Segoe UI Variable Display","Segoe UI",sans-serif!important;font-weight:800!important;letter-spacing:-.025em!important;
      background:linear-gradient(175deg,color-mix(in srgb,var(--sm-accent,#1ed760) 18%,#fff) 22%,color-mix(in srgb,var(--sm-accent,#1ed760) 65%,#fff) 48%,var(--sm-accent,#1ed760) 70%,color-mix(in srgb,var(--sm-accent,#1ed760) 85%,#000) 95%);-webkit-background-clip:text;background-clip:text;
      color:transparent!important;text-shadow:none!important;box-shadow:none!important;filter:none!important;width:fit-content;max-width:100%;padding-right:.08em}
    html.sm-scene [data-testid=entity-header]{font-family:"Segoe UI Variable Text","Segoe UI",sans-serif}
    /* avatar bez kolka dookola */
    html.sm-scene [data-testid=user-widget-link]{background:transparent!important}
    html.sm-scene [data-testid=topbar] .EJTHIv1RyutH0yibEwgn{opacity:0!important}
  ` }));

  // tekst piosenki jak w Apple Music: do lewej, duzy, aktualna linijka ostra, reszta rozmyta tym mocniej, im dalej
  // shortcut: nazwy klas z xpui-snapshot.css; po aktualizacji Spotify moga sie zmienic
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
    [style*="--lyrics-color-active"]{--lyrics-color-active:#fff!important;--lyrics-color-inactive:#fff!important;--lyrics-color-passed:#fff!important}
    html.sm-scene [style*="--lyrics-color-active"]{--lyrics-color-background:rgba(0,0,0,0)!important}
    html.sm-scene .pDYh0zFb7QjZraY2dACF{background:rgba(255,255,255,.07)!important}
    .u42Yq3ZaAiFZXbkvIpwy .z5jGVvMKwt3RUCcmlwby{font-family:"Segoe UI Variable Display","Segoe UI",sans-serif;font-size:clamp(26px,2.9vw,54px)!important;line-height:1.2;letter-spacing:-.015em;align-items:flex-start;text-align:left}
    .u42Yq3ZaAiFZXbkvIpwy .J4_kkGYm5hjbZlztykxr{opacity:.34!important;filter:blur(3.5px);transform:scale(.95);transform-origin:left center;transition:transform .5s cubic-bezier(.25,.8,.25,1),opacity .5s ease,filter .5s ease!important}
    .u42Yq3ZaAiFZXbkvIpwy .J4_kkGYm5hjbZlztykxr:has(+.J4_kkGYm5hjbZlztykxr+.J4_kkGYm5hjbZlztykxr.SOT5gG00YqnGQ4uR7PwQ),.u42Yq3ZaAiFZXbkvIpwy .J4_kkGYm5hjbZlztykxr.SOT5gG00YqnGQ4uR7PwQ+.J4_kkGYm5hjbZlztykxr+.J4_kkGYm5hjbZlztykxr{filter:blur(2.2px)}
    .u42Yq3ZaAiFZXbkvIpwy .J4_kkGYm5hjbZlztykxr:has(+.J4_kkGYm5hjbZlztykxr.SOT5gG00YqnGQ4uR7PwQ),.u42Yq3ZaAiFZXbkvIpwy .J4_kkGYm5hjbZlztykxr.SOT5gG00YqnGQ4uR7PwQ+.J4_kkGYm5hjbZlztykxr{filter:blur(1.1px);opacity:.46!important}
    .u42Yq3ZaAiFZXbkvIpwy .J4_kkGYm5hjbZlztykxr.SOT5gG00YqnGQ4uR7PwQ{opacity:1!important;filter:none;transform:none}
    .u42Yq3ZaAiFZXbkvIpwy .J4_kkGYm5hjbZlztykxr:hover{opacity:.85!important;filter:none;text-decoration:none!important}

    /* przyciski pod playlista bez jaskrawych kolorow */
    html.sm-scene #main-view [data-testid=carousel-scroller] .e-101111-legacy-chip__inner{background:rgba(255,255,255,.08)!important;color:#fff!important}
    html.sm-scene #main-view [data-testid=carousel-scroller] [aria-selected=true] .e-101111-legacy-chip__inner{background:rgba(255,255,255,.9)!important;color:#000!important}
    html.sm-scene #main-view [aria-expanded=true] .e-101111-button-primary__inner{background:rgba(255,255,255,.18)!important;color:#fff!important}
    /* strona wykonawcy: pas koloru za przyciskami i naglowkiem */
    html.sm-scene #main-view :is(.r8bczAWCEgb9_L0iyIcc,.hbNOZbHD3bPL3OcHQWNn,.qX9fArJh2KKOBVrXzuuH,.nfBy1HoO33kgPOyEc3WZ,.venMPE3QitySGonlITLf,.AE3dcjFNJ9068_vrnLB6){background:transparent!important}
    html.sm-scene #main-view :is(.venMPE3QitySGonlITLf,.AE3dcjFNJ9068_vrnLB6)::after{display:none!important}
    /* strona glowna: kolorowy pas za filtrami (bral kolor z kafelka pod mysza) */
    html.sm-scene #main-view .kMaYBahSBLOnErF7DLR2{background:transparent!important}
    html.sm-scene #main-view .dtglbjFWIMhmwHwayh7P{background:rgba(2,6,18,.94)!important}
    /* kafelki na stronie glownej */
    html.sm-scene #main-view .CcRlyOo0u4fhd31I7iZq{background:rgba(255,255,255,.05)!important;border-radius:10px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}
    html.sm-scene #main-view .CcRlyOo0u4fhd31I7iZq:is(:hover,:focus-within,[data-context-menu-open=true]){background:rgba(255,255,255,.13)!important}
    /* menu pod prawym przyciskiem */
    /* czarny pasek obok zwinietego prawego panelu: odstep miedzy kolumnami i 8-pikselowa ramka */
    html.sm-scene .Jf6kv8z09csesxPTgPP4{background:transparent!important}
    html.sm-scene .vVF0gCDG9l8RCOK3_2kw::after{box-shadow:none!important}
    /* dymki (nazwa wykonawcy, playlisty, opisy przyciskow): pigulka w kolorze motywu z poswiata, wyskakuje sprezyscie */
    html.sm-scene [data-tippy-root] :is(.sm-tipbox,[data-encore-id=tooltip]){background:linear-gradient(135deg,color-mix(in srgb,var(--sm-accent,#1db954) 30%,var(--sm-bg,#121212)),color-mix(in srgb,var(--sm-accent,#1db954) 8%,var(--sm-bg,#121212)) 70%)!important;border:1px solid color-mix(in srgb,var(--sm-accent,#1db954) 55%,transparent);border-radius:19px!important;padding:9px 16px!important;box-shadow:0 12px 30px rgba(0,0,0,.55),0 0 20px color-mix(in srgb,var(--sm-accent,#1db954) 34%,transparent)!important;color:#fff!important;font-weight:700!important;animation:sm-tip .42s var(--sm-bounce,ease) both}
    html.sm-scene [data-tippy-root] [role=tooltip]{font-weight:700!important}
    @keyframes sm-tip{from{opacity:0;scale:.6;translate:0 8px}}
    html.sm-scene [data-tippy-root] [data-encore-id=listRowTitle]{font-weight:800!important;font-size:15px!important;color:#fff!important}
    html.sm-scene [data-tippy-root] [data-encore-id=listRowSubtitle]{color:color-mix(in srgb,var(--sm-accent,#1db954) 40%,#fff)!important}
    html.sm-scene #context-menu [role=menu]{background:transparent!important;backdrop-filter:blur(30px) saturate(1.4) brightness(.72);border:1px solid color-mix(in srgb,var(--sm-accent,#1db954) 34%,transparent);border-radius:22px!important;padding:8px!important;box-shadow:none!important}
    html.sm-scene #context-menu [role=menu]::before,html.sm-scene #context-menu [role=menu]::after{display:none!important}
    html.sm-scene #context-menu,html.sm-scene #context-menu *{scrollbar-width:none!important}
    html.sm-scene #context-menu [role=menuitem]{border-radius:14px!important;transition:background .2s,translate .35s var(--sm-bounce,ease)}
    html.sm-scene #context-menu [role=menuitem]:is(:hover,:focus-visible,[aria-expanded=true]){background-color:color-mix(in srgb,var(--sm-accent,#1db954) 32%,transparent)!important;translate:3px 0}
    /* "Dodaj do playlisty": jeden panel w motywie, a nie szklana ramka w srodku granatowego prostokata */
    html.sm-scene #context-menu form:has(>#curation-sheet-list){background:linear-gradient(165deg,color-mix(in srgb,var(--sm-accent,#1db954) 20%,var(--sm-bg,#121212)),var(--sm-bg,#121212) 55%)!important;border:1px solid color-mix(in srgb,var(--sm-accent,#1db954) 45%,transparent);border-radius:26px!important;box-shadow:0 26px 70px rgba(0,0,0,.65),0 0 44px color-mix(in srgb,var(--sm-accent,#1db954) 22%,transparent)!important;overflow:hidden;padding:6px 4px 2px;transform-origin:var(--sm-origin,bottom left);min-height:min(492px,70vh);display:flex;flex-direction:column;animation:sm-sheet .34s cubic-bezier(.22,.8,.24,1) both}
    @keyframes sm-sheet{from{opacity:0;scale:.94;translate:0 10px}}
    /* bez animowania wysokosci i bez wjezdzajacych osobno wierszy: okienko pojawia sie jako calosc */
    html.sm-scene #context-menu form:has(>#curation-sheet-list),html.sm-scene #context-menu form:has(>#curation-sheet-list) :is(div,ul,li){transition-property:background-color,color,opacity!important}
    html.sm-scene #context-menu #curation-sheet-list>*{animation:none!important}
    html.sm-scene #context-menu form:has(>#curation-sheet-list)>div:last-child{margin-top:auto}
    html.sm-scene #context-menu form:has(>#curation-sheet-list)>div{background:transparent!important}
    html.sm-scene #context-menu #curation-sheet-list{background:transparent!important;backdrop-filter:none!important;border:0!important;border-radius:0!important;padding:4px!important;box-shadow:none!important}
    html.sm-scene #context-menu form:has(>#curation-sheet-list)>div:first-child span{font-size:15px;font-weight:800;color:#fff}
    html.sm-scene #context-menu form:has(>#curation-sheet-list) input[role=searchbox]{border-radius:999px!important;background:color-mix(in srgb,var(--sm-accent,#1db954) 16%,transparent)!important;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--sm-accent,#1db954) 34%,transparent)!important;transition:box-shadow .25s}
    html.sm-scene #context-menu form:has(>#curation-sheet-list) input[role=searchbox]:focus{box-shadow:inset 0 0 0 2px var(--sm-accent,#1db954),0 0 18px color-mix(in srgb,var(--sm-accent,#1db954) 40%,transparent)!important}
    html.sm-scene #context-menu #curation-sheet-list [role^=menuitem]{border-radius:16px!important}
    /* wiersze menu i listy playlist nie powiekaszaja sie pod mysza (wystawaly poza okienko i przycinaly okladki) */
    html.sm-scene #context-menu [role^=menuitem]{scale:1!important}
    html.sm-scene #context-menu #curation-sheet-list [role=group]{border-radius:16px!important}
    html.sm-scene #context-menu #curation-sheet-list [role=group]:hover{background-color:color-mix(in srgb,var(--sm-accent,#1db954) 22%,transparent)!important}
    html.sm-scene #context-menu #curation-sheet-list img{border-radius:12px!important}
    html.sm-scene #context-menu #curation-sheet-list hr{border-color:color-mix(in srgb,var(--sm-accent,#1db954) 22%,transparent)!important}
    html.sm-scene #context-menu form:has(>#curation-sheet-list)>div:last-child button{border-radius:999px!important;transition:background .2s,scale .35s var(--sm-bounce,ease)}
    html.sm-scene #context-menu form:has(>#curation-sheet-list)>div:last-child button:hover{background:color-mix(in srgb,var(--sm-accent,#1db954) 24%,transparent)!important;scale:1.06}
    /* glowne przyciski okienek ("Gotowe") sa u Spotify biale: daje im kolor motywu */
    html.sm-scene :is(#context-menu,[role=dialog]) [data-encore-id=buttonPrimary]>span{background-color:var(--sm-accent,#1db954)!important;color:#fff!important}
    /* kazde wyskakujace okienko Spotify (okna, listy, dymki pomocy, komunikaty) w kolorze motywu:
       bez bialych i szarych prostokatow */
    html.sm-scene .encore-dark-theme,html.sm-scene .encore-dark-theme .encore-base-set{--background-elevated-base:color-mix(in srgb,var(--sm-accent,#1db954) 12%,var(--sm-bg,#121212))!important;--background-elevated-highlight:color-mix(in srgb,var(--sm-accent,#1db954) 22%,var(--sm-bg,#121212))!important}
    html.sm-scene :is(.ChtUhQsUo9e7nR9TQLSS,.S6sRjp8smDAqeCley9oL,.zVVQoLXVesEPh0kGdUSS,.VYYKBwWhU4OwIBv0wbd0,.w3ZKsZqmWIEYbad3RN9N,.JTpBBb7NYKlURCn5Zo8m,.vJz0CAbTf4eTFGKhoGAd,.lYaHTagyY6ldz_DLumwG,.lJwqcwvczs1JNSgWXm8A,.avlK3OgPNO3fVhqmSYGD>div,.ydmqlNwJphVm2Us7zs8r>div,.zHYBBhaaGi_aOBeJ9P5g,.yp9K_GG6MgsoxKPtPMPE,.e-101111-dialog-confirmation,.e-101111-dialog-alert,.e-101111-popover-onboarding,.e-101111-legacy-popover){background:linear-gradient(165deg,color-mix(in srgb,var(--sm-accent,#1db954) 20%,var(--sm-bg,#121212)),var(--sm-bg,#121212) 60%)!important;color:#fff!important;--text-base:#fff;--text-subdued:#cfd6e6;border:1px solid color-mix(in srgb,var(--sm-accent,#1db954) 42%,transparent);border-radius:22px!important;box-shadow:0 22px 60px rgba(0,0,0,.6),0 0 34px color-mix(in srgb,var(--sm-accent,#1db954) 20%,transparent)!important}
    html.sm-scene :is([data-encore-id=snackbar],.e-101111-snackbar){background:linear-gradient(135deg,color-mix(in srgb,var(--sm-accent,#1db954) 32%,var(--sm-bg,#121212)),color-mix(in srgb,var(--sm-accent,#1db954) 9%,var(--sm-bg,#121212)) 75%)!important;color:#fff!important;--text-base:#fff;border:1px solid color-mix(in srgb,var(--sm-accent,#1db954) 55%,transparent);border-radius:999px!important;padding:10px 22px 10px 14px!important;box-shadow:0 14px 36px rgba(0,0,0,.55),0 0 26px color-mix(in srgb,var(--sm-accent,#1db954) 36%,transparent)!important;font-weight:700;inset-block-end:118px!important;max-width:520px}
    html.sm-scene :is([data-encore-id=snackbar],.e-101111-snackbar) *:not(img,button,button *){background-color:transparent!important;color:#fff!important}
    html.sm-scene :is([data-encore-id=snackbar],.e-101111-snackbar) img{border-radius:10px!important}
    html.sm-scene :is([data-encore-id=snackbar],.e-101111-snackbar).e-101111-snackbar--visible{animation:sm-toast .6s var(--sm-bounce,ease) both}
    @keyframes sm-toast{from{opacity:0;scale:.6;translate:0 46px}}
    /* zieleni Spotify ma nie byc nigdzie: czesc elementow (np. fajka "zapisane") ustawia ja sobie sama,
       wiec zmienne i sztywne kolory sa podmieniane u zrodla (lista z arkuszy stylow Spotify) */
    html.sm-scene,html.sm-scene :is(.encore-dark-theme,.encore-base-set,.encore-app-frame-set,.encore-inverted-set,.encore-inverted-dark-set,.encore-inverted-light-set,.encore-muted-accent-set,.encore-over-media-set,.j8oFhNN4kf7WmRXv9rNf,.Dp67DkYRVOS3ZCA0741a,.cTfeWNpV4GIh_VnNJhgv){--text-bright-accent:var(--sm-accent,#1ed760)!important;--essential-bright-accent:var(--sm-accent,#1ed760)!important;--text-positive:var(--sm-accent,#1ed760)!important;--essential-positive:var(--sm-accent,#1ed760)!important}
    html.sm-scene :is(.encore-bright-accent-set,.encore-positive-set){--background-base:var(--sm-accent,#1ed760)!important;--background-highlight:var(--sm-accent,#1ed760)!important;--background-press:var(--sm-accent,#1ed760)!important;--background-elevated-base:var(--sm-accent,#1ed760)!important;--background-tinted-base:color-mix(in srgb,var(--sm-accent,#1ed760) 22%,transparent)!important;--decorative-subdued:var(--sm-accent,#1ed760)!important}
    html.sm-scene .encore-bright-accent-set{background-color:var(--sm-accent,#1ed760)!important}
    html.sm-scene .KGLeC07fonh81Z2MeCMY,html.sm-scene .LG6DAKWydhvZuZ7HhHfL,html.sm-scene .LG6DAKWydhvZuZ7HhHfL:active,html.sm-scene .LG6DAKWydhvZuZ7HhHfL:hover,html.sm-scene .O4nOeARG2f4ThnHC5zX1 .cVEwXx8MP4bruicj2OLj,html.sm-scene ._TG8k3eXXLkGbQ0UvRsu:after,html.sm-scene ._TG8k3eXXLkGbQ0UvRsu:focus-visible:after,html.sm-scene .d1OekHbtrOgyuAV6E5U9.pKI15pBUd31t0xpR9bub,html.sm-scene .d1OekHbtrOgyuAV6E5U9[aria-checked=true],html.sm-scene .gpCYVSooVl6Jo7VWniPJ,html.sm-scene .hJaHs3y_Xq6JdoHwJDZA,html.sm-scene .hJaHs3y_Xq6JdoHwJDZA:active,html.sm-scene .hJaHs3y_Xq6JdoHwJDZA:hover,html.sm-scene .wwpHnf5b7b0XB8cTEg_W:active,html.sm-scene input:checked:hover:not([disabled],:active)~.fICBTMMAmQGUNqShZ4F3,html.sm-scene input:checked~.fICBTMMAmQGUNqShZ4F3{background-color:var(--sm-accent,#1ed760)!important}
    html.sm-scene .CDEzy64vbiIOxCrXhaK6.Sz5qb6J6p7kdGajxuIzD .DCIAhExFiXeTsHrcU1IL,html.sm-scene .DnhKh2qtZDhHWpkXpKwM,html.sm-scene .FgDXOXUPNW52mviPfMEp.Zb4Exze4HiVZ2jMxA4zh,html.sm-scene .H1DiWdN8wxz7SJd6u0qB button>svg,html.sm-scene .Lh8zwGVBO7koPfxXCZ3e,html.sm-scene ._TG8k3eXXLkGbQ0UvRsu,html.sm-scene ._TG8k3eXXLkGbQ0UvRsu:focus-visible,html.sm-scene .bottom-link.bottom-link.bottom-link:hover,html.sm-scene .cQ6_F8DdHO2G58RcKiAC,html.sm-scene .c_8w9jylJC6S7QGXxVtP:hover,html.sm-scene .djHabNgMkDasfPP8z5yw[data-selected=true],html.sm-scene .eMkQVswe35l1UMepo4DZ[role=menuitemradio][aria-checked=true],html.sm-scene .footer--full .bottom-button.bottom-button.bottom-button span:hover,html.sm-scene .footer--full .bottom-button.bottom-button.bottom-button:hover,html.sm-scene .footer--full .bottom-link--small.bottom-link--small.bottom-link--small:hover,html.sm-scene .gCrpEv9v4Ys5hFfpLSzj:hover,html.sm-scene .iM9i0_UuOL3gO1EdOUXv,html.sm-scene .jbXAJSMf8x8AAsj1HGlD,html.sm-scene .ll8yckc2gXgpmL3jyAnc .dw8OGm5aUYYy8i0MtVly,html.sm-scene .nav-link.nav-link.nav-link:focus,html.sm-scene .nav-link.nav-link.nav-link:hover,html.sm-scene .oBOm_zADJabz8t7cxZKa,html.sm-scene .oBOm_zADJabz8t7cxZKa:hover,html.sm-scene .oiXDXjOV8uGz9xqtXOX0,html.sm-scene .sodBS5DwlenOKgjOJ6yN,html.sm-scene .srWjKiIJaRkt41AsZluQ.NS0ylkbcmzfCwaHiPs_q .X9kLmfBS4n9c4182e7dO{color:var(--sm-accent,#1ed760)!important}
    html.sm-scene .edyCYLLD3o0YQ_YXHRTw:hover .l_Ln8e98xI7ljn8H5sxF{fill:var(--sm-accent,#1ed760)!important}
    html.sm-scene .V_vCWglT6t2SBC1_Cu4a{stroke:var(--sm-accent,#1ed760)!important}
    /* zaznaczony utwor (np. pod otwartym menu): kolor motywu zamiast szarego paska */
    html.sm-scene #main-view [role=row][aria-selected=true]{background:transparent!important}
    html.sm-scene #main-view [role=row][aria-selected=true]>[data-testid=tracklist-row]{background-color:color-mix(in srgb,var(--sm-accent,#1db954) 20%,transparent)!important;border-radius:12px}
  ` }));

  // duzy przycisk odtwarzania: kolor motywu, gdy gra - skaczace slupki i rozchodzace sie pierscienie (po najechaniu wraca pauza)
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
    [data-testid=action-bar-row] [data-testid=play-button]{position:relative;border-radius:50%;transition:transform .2s ease}
    [data-testid=action-bar-row] [data-testid=play-button]>span{background:var(--sm-accent,#1ed760)!important;position:relative;z-index:1}
    [data-testid=action-bar-row] [data-testid=play-button]:hover{transform:scale(1.07)}
    [data-testid=action-bar-row] [data-testid=play-button]:active{transform:scale(.94)}
    [data-testid=action-bar-row] [data-testid=play-button]:is([aria-label^="Pauza"],[aria-label^="Wstrzymaj"],[aria-label^="Zatrzym"],[aria-label^="Pause"])::before,[data-testid=action-bar-row] [data-testid=play-button]:is([aria-label^="Pauza"],[aria-label^="Wstrzymaj"],[aria-label^="Pause"])::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid var(--sm-accent,#1ed760);animation:sm-ring 2s ease-out infinite;pointer-events:none}
    [data-testid=action-bar-row] [data-testid=play-button]:is([aria-label^="Pauza"],[aria-label^="Wstrzymaj"],[aria-label^="Zatrzym"],[aria-label^="Pause"])::after{animation-delay:1s}
    [data-testid=action-bar-row] [data-testid=play-button]:is([aria-label^="Pauza"],[aria-label^="Wstrzymaj"],[aria-label^="Zatrzym"],[aria-label^="Pause"]):not(:hover) svg{opacity:0}
    [data-testid=action-bar-row] [data-testid=play-button]:is([aria-label^="Pauza"],[aria-label^="Wstrzymaj"],[aria-label^="Zatrzym"],[aria-label^="Pause"]):not(:hover)>span::after{content:"";position:absolute;left:50%;top:50%;width:22px;height:20px;transform:translate(-50%,-50%);
      background:linear-gradient(#000,#000) 0 100%,linear-gradient(#000,#000) 6px 100%,linear-gradient(#000,#000) 12px 100%,linear-gradient(#000,#000) 18px 100%;
      background-repeat:no-repeat;background-size:4px 40%,4px 90%,4px 60%,4px 75%;animation:sm-eq .9s ease-in-out infinite alternate}
    @keyframes sm-ring{from{transform:scale(1);opacity:.7}to{transform:scale(1.6);opacity:0}}
    @keyframes sm-eq{0%{background-size:4px 40%,4px 90%,4px 60%,4px 75%}33%{background-size:4px 95%,4px 45%,4px 100%,4px 35%}66%{background-size:4px 60%,4px 75%,4px 35%,4px 95%}100%{background-size:4px 85%,4px 30%,4px 80%,4px 55%}}
    @media (prefers-reduced-motion:reduce){[data-testid=action-bar-row] [data-testid=play-button]::before,[data-testid=action-bar-row] [data-testid=play-button]::after,[data-testid=action-bar-row] [data-testid=play-button]>span::after{animation:none!important}}
  ` }));

  // wlasna okladka "Polubionych": serce z poswiata w kolorze motywu
  const liked = document.head.appendChild(document.createElement('style'));
  const likedIcon = (id) => {
    const [bg, accent] = Mod.manifest.themes.find((x) => x.id === id)?.colors || ['#0c0720', '#8f74ff'];
    // kolor motywu dla przycisku (zmienne Spotify w srodku przycisku znacza co innego)
    document.documentElement.style.setProperty('--sm-accent', id ? accent : '#1ed760');
    document.documentElement.style.setProperty('--sm-bg', id ? bg : '#121212');
    const heart = 'M50 76C47.500 76 22 59.500 22 42.500C22 33 29 26.500 37.500 26.500C43 26.500 47.500 29.500 50 34C52.500 29.500 57 26.500 62.500 26.500C71 26.500 78 33 78 42.500C78 59.500 52.500 76 50 76Z';
    const spark = (x, y, r) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#fff" opacity=".85"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 100 100">
      <defs>
        <radialGradient id="b" cx="50%" cy="52%" r="68%"><stop offset="0" stop-color="${accent}" stop-opacity=".42"/><stop offset=".55" stop-color="${accent}" stop-opacity=".12"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
        <linearGradient id="h" x1=".15" y1="0" x2=".75" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".38" stop-color="${accent}"/><stop offset="1" stop-color="${accent}" stop-opacity=".72"/></linearGradient>
        <filter id="f" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5.500"/></filter>
      </defs>
      <rect width="100" height="100" fill="${bg}"/><rect width="100" height="100" fill="url(#b)"/>
      <path d="${heart}" fill="${accent}" filter="url(#f)" opacity=".9"/>
      <path d="${heart}" fill="url(#h)"/>
      <path d="M29.500 41C30 36 33.500 33 38 32.800" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".75"/>
      ${spark(79, 22, 6)}${spark(19, 70, 4)}${spark(71, 80, 2.500)}
    </svg>`;
    // grajacy utwor na liscie: 5 zaokraglonych slupkow plynnie falujacych od srodka, w kolorze motywu
    const color = id ? accent : '#1ed760';
    const bar = (x, heights, dur) => {
      // 20 klatek na sekunde zamiast kazdej klatki ekranu: na tej wielkosci nie widac roznicy, a procesor ma duzo mniej pracy
      const steps = (values) => Array.from({ length: Math.round(dur * 20) }, (_, i) => {
        const at = (i / Math.round(dur * 20)) * 4, k = Math.floor(at), x = at - k, ease = x * x * (3 - 2 * x);
        return +(values[k] + (values[k + 1] - values[k]) * ease).toFixed(2);
      }).join(';');
      const anim = (name, values) => cfg.lite ? '' : `<animate attributeName="${name}" values="${steps(values)}" dur="${dur}s" repeatCount="indefinite" calcMode="discrete"/>`;
      const hs = [...heights, heights[0]];
      return `<rect x="${x}" width="2.6" rx="1.3" y="${10 - heights[0] / 2}" height="${heights[0]}" fill="url(#c)">${anim('height', hs)}${anim('y', hs.map((v) => 10 - v / 2))}</rect>`;
    };
    const eq = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 20 20">
      <defs><linearGradient id="c" x1="0" y1="2" x2="0" y2="18" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${color}"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="${color}"/></linearGradient></defs>
      ${bar(0.6, [5, 12, 7, 10], 1.25)}${bar(4.65, [11, 6, 16, 8], 1.05)}${bar(8.7, [16, 9, 12, 18], 1.15)}${bar(12.75, [8, 15, 5, 13], 0.95)}${bar(16.8, [6, 10, 13, 4], 1.35)}
    </svg>`;
    liked.textContent = `img[src*="/liked-songs/"]{content:url("data:image/svg+xml,${encodeURIComponent(svg)}")}`
      + `img[src*="/equaliser"]{content:url("data:image/svg+xml,${encodeURIComponent(eq)}");width:20px!important;height:20px!important;filter:drop-shadow(0 0 4px ${color})}`;
  };

  // Tlo rysuje osobny watek (scene-worker.js): glowny watek zostaje w calosci dla klikniec i przewijania.
  // Pod przyciskami okna (_ [] X) Windows kladzie polprzezroczysta czern, wiec #sm-cap ma tam kopie tla 2,1x jasniejsza.
  const worker = cfg.lite ? { postMessage() {} } : (window.__smSceneWorker ||= new Worker('/mod/scene-worker.js'));
  // tryb Lekki: zamiast zywego tla jednolity kolor motywu
  if (cfg.lite) document.head.append(Object.assign(document.createElement('style'), { textContent: 'html.sm-scene{background:var(--sm-bg,#121212)!important}html.sm-scene body{background:transparent!important}' }));
  const still = () => cfg.lite || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let canvas, cap, current = null;
  const capSize = () => {
    const zoom = outerWidth / innerWidth, k = Math.round((devicePixelRatio / (zoom > 0.9 && zoom < 1.6 ? zoom : 1)) * 4) / 4;
    const width = Math.floor(134 * k) + 2, height = Math.ceil(69 * k) + 1; // piksele ekranu (przy 125%: 169x88)
    cap.style.width = `${width / devicePixelRatio}px`; cap.style.height = `${height / devicePixelRatio}px`;
    return { width, height, cssWidth: width / devicePixelRatio, cssHeight: height / devicePixelRatio };
  };
  const resize = () => {
    if (!canvas) return;
    const scale = Math.min(devicePixelRatio, 1.25); // ostre wystarczajaco, a tansze niz pelna rozdzielczosc
    worker.postMessage({ scene: current, w: innerWidth, h: innerHeight, scale, cap: capSize() });
  };
  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 150); });
  document.addEventListener('fullscreenchange', () => cap && (cap.style.display = document.fullscreenElement ? 'none' : ''));
  // tlo stoi, kiedy i tak je cos zakrywa (wizualizator, ekran startowy) oraz w trybie Lekkim
  let told = '';
  clearInterval(window.__smScenePause);
  if (!cfg.lite) window.__smScenePause = setInterval(() => {
    const state = { paused: !!document.querySelector('#sm-viz.open, #sm-boot:not(.out)'), still: !!still() };
    if (told !== (told = JSON.stringify(state))) worker.postMessage(state);
  }, 250);

  Mod.scene = {
    set(id) {
      current = scenes[id] ? id : null;
      likedIcon(id);
      // w trybie Lekkim scen nie ma, ale kolory motywu (klasa sm-scene) zostaja
      document.documentElement.classList.toggle('sm-scene', cfg.lite ? !!id : !!current);
      if (!current) { canvas?.remove(); cap?.remove(); canvas = cap = null; worker.postMessage({ scene: null }); return; }
      if (!canvas) {
        document.getElementById('sm-scene')?.remove();
        document.getElementById('sm-cap')?.remove();
        canvas = Object.assign(document.createElement('canvas'), { id: 'sm-scene' });
        document.body.prepend(canvas);
        cap = Object.assign(document.createElement('canvas'), { id: 'sm-cap' });
        canvas.after(cap);
        const off = canvas.transferControlToOffscreen(), offCap = cap.transferControlToOffscreen();
        worker.postMessage({ canvas: off, capCanvas: offCap }, [off, offCap]);
      }
      resize();
    },
    // miniatura do panelu ustawien: ta sama scena po kilku sekundach zycia
    preview(id, out) {
      const s = scenes[id];
      if (!s) return false;
      const w = 720, h = 360;
      const full = layer(w, h, (c) => {
        const st = s.init(w, h);
        for (let i = 1; i <= 90; i++) s.draw(c, w, h, i / 20, 1 / 20, st);
      });
      out.width = 360; out.height = 180;
      out.getContext('2d').drawImage(full, 0, 0, 360, 180);
      return true;
    },
    refresh() { worker.postMessage({ redraw: true }); },
  };
  Mod.scene.set(cfg.theme);
})();
