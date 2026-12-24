// spotmod: ladniejszy dolny pasek i postep utworu plynacy co klatke
(() => {
  const BAR = 'aside[data-testid=now-playing-bar]';
  const PB = `${BAR} [data-testid=playback-progressbar]`;
  const VOL = `${BAR} [data-testid=volume-bar]`;
  const track = '[data-testid=progress-bar-background]>div:first-child'; // tylko tor, nie kolko
  const fill = `${track}>div:last-child>div`;
  const accent = 'var(--sm-accent,#1ed760)';

  document.getElementById('sm-playbar-css')?.remove();
  document.head.append(Object.assign(document.createElement('style'), { id: 'sm-playbar-css', textContent: `
    /* tory: cienkie, gladkie, z jasniejaca koncowka */
    ${PB} ${track},${VOL} ${track}{height:5px!important;border-radius:99px!important;background:rgba(255,255,255,.11)!important;box-shadow:inset 0 1px 2px rgba(0,0,0,.5)}
    ${PB} ${track}>div:not([data-testid=progress-bar-handle]),${VOL} ${track}>div:not([data-testid=progress-bar-handle]){height:5px!important;border-radius:99px!important}
    ${PB} ${track}>div:last-child:not([data-testid=progress-bar-handle]),${VOL} ${track}>div:last-child:not([data-testid=progress-bar-handle]){overflow:hidden}
    ${PB} ${fill},${VOL} ${fill}{height:5px!important;border-radius:99px!important;background:linear-gradient(90deg,color-mix(in srgb,${accent} 45%,#000),${accent} 75%,color-mix(in srgb,${accent} 25%,#fff))!important}
    ${PB} [data-progress-tooltip-anchor]{opacity:0}
    ${PB} [data-testid=progress-bar-background],${VOL} [data-testid=progress-bar-background]{filter:drop-shadow(0 0 5px color-mix(in srgb,${accent} 45%,transparent))}
    ${BAR} [data-testid=progress-bar-handle]{display:block!important;position:absolute!important;top:50%!important;margin:-6px 0 0 -6px!important;transform:none!important;
      width:12px!important;height:12px!important;border-radius:50%!important;background:#fff!important;box-shadow:0 0 0 3px color-mix(in srgb,${accent} 30%,transparent),0 0 10px ${accent}!important}
    ${VOL} [data-testid=progress-bar-handle]{opacity:0;transition:opacity .2s}
    ${VOL}:hover [data-testid=progress-bar-handle]{opacity:1}
    ${VOL} ${fill}{transition:transform .12s linear}
    /* postep prowadzi mod (co klatke) */
    ${PB} [data-testid=progress-bar].sm-live ${fill}{transform:translateX(calc(-100% + var(--sm-p) * 1%))!important;transition:none!important}
    ${PB} [data-testid=progress-bar].sm-live [data-testid=progress-bar-handle]{left:calc(var(--sm-p) * 1%)!important;transition:none!important}
    ${BAR} [data-testid=playback-position],${BAR} [data-testid=playback-duration]{font-variant-numeric:tabular-nums;font-weight:600;color:#fff!important;opacity:.8}

    /* przyciski i okladka */
    ${BAR} button{transition:transform .18s cubic-bezier(.3,1.6,.5,1),filter .18s,color .18s}
    ${BAR} button:hover{transform:translateY(-1px) scale(1.12);filter:drop-shadow(0 0 7px ${accent})}
    ${BAR} button:active{transform:scale(.92)}
    ${BAR} [data-testid=control-button-playpause]{width:34px!important;height:34px!important;border-radius:50%;background:linear-gradient(145deg,#fff,${accent})!important;color:#000!important;
      box-shadow:0 0 14px color-mix(in srgb,${accent} 60%,transparent)}
    ${BAR} [data-testid=control-button-playpause]>*{background:transparent!important;color:#000!important;width:100%!important;height:100%!important;display:flex!important;align-items:center!important;justify-content:center!important}
    ${BAR} [data-testid=cover-art-button] img{border-radius:10px;box-shadow:0 6px 18px rgba(0,0,0,.55);transition:transform .25s}
    ${BAR} [data-testid=cover-art-button]:hover{filter:none}
    ${BAR} [data-testid=cover-art-button]:hover img{transform:scale(1.05)}
  ` }));

  window.__smPlaybar?.stop();
  // drag = procent pod myszka; hold = miejsce puszczenia, trzymane az Spotify zglosi nowa pozycje
  let raf, timer, shown = null, written = null, node = null, last = performance.now(), drag = null, hold = null;
  // nastepna klatka od razu tylko gdy cos sie naprawde rusza; zwykle granie: 10 razy na sekunde (i tak to pol piksela)
  const next = (fast) => {
    clearTimeout(timer); cancelAnimationFrame(raf);
    if (fast) raf = requestAnimationFrame(loop);
    else timer = setTimeout(() => { raf = requestAnimationFrame(loop); }, 100);
  };
  const percentAt = (e) => {
    const r = document.querySelector(`${PB} [data-testid=progress-bar-background]`)?.getBoundingClientRect();
    return r?.width ? Math.max(0, Math.min(100, ((e.clientX - r.x) / r.width) * 100)) : null;
  };
  const down = (e) => { if (e.button === 0 && e.target.closest?.('[data-testid=playback-progressbar]')) { drag = percentAt(e); hold = null; next(true); } };
  const move = (e) => { if (drag !== null) drag = percentAt(e) ?? drag; };
  const up = () => { if (drag !== null) hold = { to: drag, at: Date.now() }; drag = null; };
  addEventListener('pointerdown', down, true);
  addEventListener('pointermove', move, true);
  addEventListener('pointerup', up, true);
  addEventListener('pointercancel', up, true);
  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const bar = document.querySelector(`${PB} [data-testid=progress-bar]`);
    if (!bar) return next(false);
    const s = window.Mod?.player?.getState();
    const max = Number(document.querySelector(`${PB} input[type=range]`)?.max);
    if (!s?.item || !max) { bar.classList.remove('sm-live'); return next(false); }
    const pos = s.positionAsOfTimestamp + (s.isPaused ? 0 : (Date.now() - s.timestamp) * (s.speed || 1));
    let target = Math.max(0, Math.min(100, (pos / max) * 100));
    if (hold) {
      const since = Date.now() - hold.at;
      const expected = Math.min(100, hold.to + (s.isPaused ? 0 : (since / max) * 100));
      if (since > 2000 || (s.timestamp >= hold.at - 100 && Math.abs(target - expected) * max < 250000)) hold = null; // 2,5 s zapasu
      else target = expected;
    }
    if (drag !== null) target = drag;
    // skok (klik, nastepny utwor) dojezdza plynnie, zwykle odtwarzanie idzie 1:1
    shown = shown === null || Math.abs(target - shown) < 0.6 ? target : shown + (target - shown) * Math.min(1, dt * (drag !== null ? 25 : 12));
    // zapis (i przeliczenie ukladu) tylko gdy pasek przesunal sie o widoczny kawalek
    if (bar !== node || written === null || Math.abs(shown - written) >= 0.04 || !bar.classList.contains('sm-live')) {
      node = bar; written = shown;
      bar.style.setProperty('--sm-p', shown.toFixed(3));
      bar.classList.add('sm-live');
    }
    next(drag !== null || shown !== target);
  };
  next(true);
  window.__smPlaybar = { stop: () => { clearTimeout(timer); cancelAnimationFrame(raf); removeEventListener('pointerdown', down, true); removeEventListener('pointermove', move, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); } };
})();
