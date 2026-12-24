// Claudify: ekran startowy. Wstrzykniety na poczatek <body>, wiec widac go zanim ruszy aplikacja.
// Wazne: animowane sa tylko transform i opacity na elementach HTML. Liczy je karta graficzna,
// wiec ruch nie przycina, kiedy glowny watek laduje Spotify.
(() => {
  // Skrypty aplikacji (w index.html oznaczone type="sm/later") rusza dopiero po pierwszej klatce:
  // inaczej wykonuja sie przed nia i przez ten czas okno jest puste.
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    document.querySelectorAll('script[type="sm/later"]').forEach((old) => {
      document.body.append(Object.assign(document.createElement('script'), { src: old.getAttribute('src'), async: false }));
    });
  };
  const soon = () => { requestAnimationFrame(() => requestAnimationFrame(start)); setTimeout(start, 250); }; // timeout: ukryte okno nie rysuje klatek
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', soon); else soon();

  const cfg = JSON.parse(localStorage.getItem('spotmod') || '{}');
  // akcent, tlo i niebo wybranego motywu (te same kolory, co w themes/*.css i mod/scenes.js)
  const [accent, bg, sky] = {
    ocean: ['#4a7ff0', '#030818', '#010206,#02040b'],
    stars: ['#dfe6ff', '#000000', '#000,#000'],
    sunset: ['#ffa14a', '#16090f', '#1b0a2e,#6a2150 32%,#e0563a 58%,#ffb457 80%'],
    neon: ['#ff5fa8', '#07081a', '#010208,#070819 50%,#190c30 80%,#3a1541 94%,#672448'],
    amoled: ['#c6ff4d', '#000000', '#000,#000'],
  }[cfg.theme === undefined ? 'ocean' : cfg.theme] || ['#1ed760', '#121212', '#121212,#121212'];
  // juz pierwsza klatka (przed animacja) ma kolor motywu
  const pre = document.getElementById('sm-pre');
  if (pre) pre.textContent = `html,body{background:${bg}!important}`;
  const still = cfg.lite || matchMedia('(prefers-reduced-motion: reduce)').matches;

  const css = `
    #sm-boot{--a:${accent};--b:${bg};position:fixed;inset:0;z-index:2147483000;overflow:hidden;color:#fff;-webkit-app-region:drag;animation:smb-giveup 0s linear 14s forwards}
    #sm-boot *{box-sizing:border-box}
    /* tlo z dziewieciu slupkow: na koniec unosza sie jak korektor i odslaniaja aplikacje */
    #sm-boot .col{position:absolute;top:0;bottom:-70px;left:calc(var(--i) * 100% / 9 - 1px);width:calc(100% / 9 + 2px);border-radius:0 0 34px 34px;background:linear-gradient(${sky});will-change:transform}
    #sm-boot .col::after{content:'';position:absolute;left:14px;right:14px;bottom:0;height:4px;border-radius:4px;background:var(--a);box-shadow:0 0 26px 6px var(--a)}
    #sm-boot .sky{position:absolute;inset:0;pointer-events:none}
    #sm-boot .blob{position:absolute;width:74vmax;height:74vmax;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--a) 30%,transparent),transparent 64%);animation:smb-drift 6s ease-in-out infinite alternate;will-change:transform}
    #sm-boot .blob:nth-child(1){left:-26vmax;top:-34vmax}
    #sm-boot .blob:nth-child(2){right:-28vmax;bottom:-36vmax;animation-delay:-3s;background:radial-gradient(circle,color-mix(in srgb,var(--a) 16%,transparent),transparent 64%)}
    #sm-boot .stage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:42px}
    #sm-boot .logo{position:relative;width:208px;height:208px;animation:smb-logo .9s cubic-bezier(.22,1.3,.36,1) both;will-change:transform}
    #sm-boot .logo>*{position:absolute;inset:0;border-radius:50%}
    #sm-boot .glow{inset:-110px!important;background:radial-gradient(circle,color-mix(in srgb,var(--a) 55%,transparent),transparent 62%);animation:smb-breathe 1.5s ease-in-out infinite alternate;will-change:transform,opacity}
    #sm-boot .wave{border:3px solid var(--a);opacity:0;animation:smb-wave 2.2s cubic-bezier(.16,1,.3,1) .45s infinite;will-change:transform,opacity}
    #sm-boot .wave.two{animation-delay:1.55s}
    #sm-boot .orbit{inset:-34px!important;animation:smb-turn 2.6s linear infinite;will-change:transform}
    #sm-boot .orbit.two{inset:-62px!important;animation:smb-turn 4.2s linear infinite reverse}
    #sm-boot .orbit::after{content:'';position:absolute;left:calc(50% - 7px);top:-7px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 0 18px 6px var(--a)}
    #sm-boot .orbit.two::after{width:9px;height:9px;left:calc(50% - 4px);top:-4px}
    #sm-boot .tile{border-radius:58px!important;background:linear-gradient(150deg,color-mix(in srgb,var(--a) 62%,var(--b)),color-mix(in srgb,var(--a) 14%,var(--b)) 52%,var(--b));box-shadow:inset 0 1.5px 0 rgba(255,255,255,.4),inset 0 0 0 1px rgba(255,255,255,.12),0 30px 70px rgba(0,0,0,.55);overflow:hidden}
    #sm-boot .tile::after{content:'';position:absolute;top:-60%;bottom:-60%;width:46%;left:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.3),transparent);transform:translateX(-160%) rotate(20deg);animation:smb-gloss 2.4s cubic-bezier(.6,0,.3,1) .8s infinite;will-change:transform}
    #sm-boot .ring{position:absolute;inset:26px;animation:smb-ring 1.1s cubic-bezier(.22,1,.36,1) both;will-change:transform}
    #sm-boot .ring svg{display:block;width:100%;height:100%;overflow:visible}
    #sm-boot .eq{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:9px}
    #sm-boot .slot{animation:smb-slot .7s cubic-bezier(.22,1.4,.36,1) both;animation-delay:calc(.16s + var(--i) * 60ms);will-change:transform}
    #sm-boot .bar{width:13px;height:var(--h);border-radius:13px;background:linear-gradient(#fff,color-mix(in srgb,var(--a) 45%,#fff));animation:smb-bar .62s cubic-bezier(.45,0,.35,1) infinite alternate;animation-delay:var(--d);will-change:transform}
    #sm-boot .word{display:flex;font:800 68px/1.15 SpotifyMixUITitle,"Segoe UI Variable Display","Segoe UI",sans-serif;letter-spacing:-.025em;filter:drop-shadow(0 3px 18px rgba(0,0,0,.45))}
    #sm-boot .word span{padding-bottom:8px;background:linear-gradient(#fff 45%,color-mix(in srgb,var(--a) 70%,#fff));-webkit-background-clip:text;background-clip:text;color:transparent;animation:smb-letter .9s cubic-bezier(.2,1.25,.36,1) both;animation-delay:calc(.28s + var(--i) * 38ms);will-change:transform,opacity}
    #sm-boot .track{width:260px;height:6px;border-radius:9px;background:rgba(255,255,255,.1);overflow:hidden;animation:smb-letter .8s cubic-bezier(.34,1.6,.5,1) .8s both}
    #sm-boot .fill{height:100%;border-radius:9px;background:linear-gradient(90deg,var(--a),#fff);transform-origin:0 50%;transform:scaleX(.92);animation:smb-fill 5s cubic-bezier(.12,.7,.2,1) both;will-change:transform}
    #sm-boot.ready .fill{animation:none;transform:scaleX(1);transition:transform .25s ease-out}

    #sm-boot.out{-webkit-app-region:no-drag;pointer-events:none}
    #sm-boot.out .col{animation:smb-lift .8s cubic-bezier(.74,0,.22,1) both;animation-delay:calc(.24s + var(--far) * 45ms)}
    #sm-boot.out .logo{animation:smb-leave .26s cubic-bezier(.5,0,.75,0) both}
    #sm-boot.out .word{animation:smb-drop .18s ease-in both}
    #sm-boot.out .track{animation:smb-drop .14s ease-in both}
    #sm-boot.out .sky{opacity:0;transition:opacity .22s}

    #sm-boot.still *,#sm-boot.still *::before,#sm-boot.still *::after{animation:none!important}
    #sm-boot.still.out{opacity:0;transition:opacity .25s}
    @keyframes smb-giveup{to{visibility:hidden}}
    @keyframes smb-drift{to{transform:translate(9vmax,7vmax) scale(1.16)}}
    @keyframes smb-logo{from{opacity:0;transform:scale(.6) rotate(-10deg)}40%{opacity:1}}
    @keyframes smb-breathe{from{opacity:.55;transform:scale(.86)}to{opacity:1;transform:scale(1.12)}}
    @keyframes smb-wave{0%{opacity:.6;transform:scale(.86)}100%{opacity:0;transform:scale(2.3)}}
    @keyframes smb-turn{to{transform:rotate(360deg)}}
    @keyframes smb-gloss{0%{transform:translateX(-160%) rotate(20deg)}55%,100%{transform:translateX(330%) rotate(20deg)}}
    @keyframes smb-ring{from{opacity:0;transform:rotate(-200deg) scale(.6)}30%{opacity:1}}
    @keyframes smb-slot{from{opacity:0;transform:scale(.2)}}
    @keyframes smb-bar{from{transform:scaleY(.38)}to{transform:scaleY(1.12)}}
    @keyframes smb-letter{from{opacity:0;transform:translateY(30px) scale(.9)}60%{opacity:1}}
    @keyframes smb-fill{from{transform:scaleX(0)}}
    @keyframes smb-lift{to{transform:translateY(calc(-100% - 40px))}}
    @keyframes smb-leave{to{opacity:0;transform:scale(.6)}}
    @keyframes smb-drop{to{opacity:0;transform:translateY(22px)}}
  `;
  const many = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join('');
  const html = `${many(9, (i) => `<div class="col" style="--i:${i};--far:${Math.abs(i - 4)}"></div>`)}
    <div class="sky"><div class="blob"></div><div class="blob"></div></div>
    <div class="stage">
      <div class="logo">
        <div class="glow"></div><div class="wave"></div><div class="wave two"></div>
        <div class="orbit"></div><div class="orbit two"></div>
        <div class="tile">
          <div class="ring"><svg viewBox="0 0 120 120">
            <defs><linearGradient id="sm-boot-g" x1="0" y1="0" x2="1" y2="1"><stop offset=".1" stop-color="#fff"/><stop offset=".9" stop-color="${accent}"/></linearGradient></defs>
            <path fill="none" stroke="url(#sm-boot-g)" stroke-width="12" stroke-linecap="round" d="M97.5 22.5A53 53 0 1 0 97.5 97.5"/>
          </svg></div>
          <div class="eq">${[[36, -0.2], [66, -0.5], [50, -0.05], [30, -0.38]].map(([h, d], i) => `<div class="slot" style="--i:${i}"><div class="bar" style="--h:${h}px;--d:${d}s"></div></div>`).join('')}</div>
        </div>
      </div>
      <div class="word">${many(8, (i) => `<span style="--i:${i}">${'Claudify'[i]}</span>`)}</div>
      <div class="track"><div class="fill"></div></div>
    </div>`;

  // gotowe = mod zaladowany, na stronie jest tresc i pierwsze okladki sa wczytane
  const loaded = () => window.__smAnim
    && document.querySelector('#main-view [data-encore-id=card], #main-view [data-testid=tracklist-row], #main-view .CcRlyOo0u4fhd31I7iZq')
    && [...document.querySelectorAll('#main-view img')].slice(0, 12).every((img) => img.complete);

  const show = () => {
    document.getElementById('sm-boot')?.remove();
    const style = Object.assign(document.createElement('style'), { textContent: css });
    const boot = Object.assign(document.createElement('div'), { id: 'sm-boot', className: still ? 'still' : '', innerHTML: html });
    document.head.append(style);
    document.body.append(boot);
    const start = performance.now();
    const done = () => { boot.remove(); style.remove(); document.getElementById('sm-pre')?.remove(); };
    let opened = false, last = start, calm = 0;
    const open = () => {
      if (opened) return;
      opened = true;
      if (document.hidden) return done(); // okno schowane: nie ma komu pokazywac animacji
      boot.classList.add('ready');
      setTimeout(() => {
        boot.classList.add('out');
        // strona wskakuje sprezyscie dokladnie wtedy, gdy slupki ja odslaniaja
        document.getElementById('sm-pre')?.remove(); // tlo motywu wraca, zanim slupki cos odslonia
        if (!still) setTimeout(() => window.__smAnim?.enter?.(), 330);
        setTimeout(done, 1350);
      }, 260);
    };
    // przejscie rusza dopiero, gdy aplikacja skonczy sie mielic (pol sekundy rownych klatek), wiec nie przycina
    const tick = (now) => {
      if (opened || !boot.isConnected) return;
      const gap = now - last;
      last = now;
      const age = now - start;
      calm = age > 1600 && gap < 40 && loaded() ? calm + 1 : 0;
      if ((age > 2300 && calm > 30) || age > 9000) return open();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(open, 9500); // w schowanym oknie klatki stoja
  };
  window.Claudify = { boot: show };
  show();
})();
