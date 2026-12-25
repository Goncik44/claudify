// powiadomienie o nowej wersji: porownuje VERSION z najnowszym wydaniem na GitHubie
// Przed kazdym wydaniem podnies VERSION tak, zeby zgadzalo sie z tagiem (v1.3 -> '1.3').
(() => {
  const VERSION = '1.3';
  const REPO = 'Goncik44/claudify';
  window.__smUpdate?.stop();

  const newer = (a, b) => {
    const x = a.split('.').map(Number), y = b.split('.').map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
    return false;
  };

  const css = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
    #sm-update{position:fixed;right:18px;bottom:108px;z-index:9500;width:300px;padding:16px 18px;border-radius:18px;color:#fff;
      font:13px/1.45 "Segoe UI Variable Text","Segoe UI",sans-serif;border:1px solid rgba(255,255,255,.14);
      background:color-mix(in srgb,var(--sm-bg,#121212) 78%,transparent);backdrop-filter:blur(16px);
      box-shadow:0 18px 48px rgba(0,0,0,.55);animation:sm-upd .45s cubic-bezier(.22,1.3,.36,1) both;-webkit-app-region:no-drag}
    #sm-update b{display:block;font-size:15px;margin-bottom:2px}
    #sm-update p{margin:0 0 12px;opacity:.75}
    #sm-update div{display:flex;gap:8px}
    #sm-update button{border:0;border-radius:999px;padding:8px 16px;font:600 13px "Segoe UI",sans-serif;cursor:pointer;color:#fff;background:rgba(255,255,255,.1)}
    #sm-update button.go{background:var(--sm-accent,#1db954);color:#04060c}
    #sm-update button:hover{filter:brightness(1.15)}
    @keyframes sm-upd{from{opacity:0;transform:translateY(24px) scale(.95)}}
  ` }));

  const show = (version) => {
    if (document.getElementById('sm-update')) return;
    const box = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'sm-update' }));
    box.innerHTML = `<b>Nowa wersja Claudify</b><p></p><div><button class="go">Zaktualizuj</button><button class="later">Później</button></div>`;
    box.querySelector('p').textContent = `Jest wersja ${version}. Aplikacja sama ją pobierze i uruchomi się ponownie.`;
    box.querySelector('.go').onclick = () => update(box);
    // "Pozniej" wycisza te jedna wersje; nastepna pokaze sie znowu
    box.querySelector('.later').onclick = () => { localStorage.setItem('sm-update-skip', version); box.remove(); };
  };

  // pobiera i instaluje pomocnik (update.ps1); Spotify zamknie sie i wstanie juz w nowej wersji
  const update = (box) => {
    const text = box.querySelector('p'), buttons = box.querySelector('div');
    const fail = () => { text.textContent = 'Nie udało się zaktualizować. Uruchom Claudify ze skrótu i spróbuj jeszcze raz.'; buttons.style.display = ''; };
    buttons.style.display = 'none';
    text.textContent = 'Pobieram i instaluję… aplikacja zaraz uruchomi się ponownie.';
    const socket = new WebSocket('ws://127.0.0.1:47800');
    // z aktualna glosnoscia: zamkniety na sile Spotify wstalby z dawna, cichsza
    const volume = Math.round(100 * (document.querySelector('[data-testid=volume-bar] input')?.value ?? -1));
    socket.onopen = () => socket.send(`update ${volume}`);
    socket.onerror = fail;
    setTimeout(fail, 60000); // normalnie Spotify znika duzo wczesniej
  };

  const check = () => fetch(`https://api.github.com/repos/${REPO}/releases/latest`)
    .then((r) => (r.ok ? r.json() : null))
    .then((release) => {
      const version = String(release?.tag_name || '').replace(/^v/, '');
      if (/^\d+(\.\d+)*$/.test(version) && newer(version, VERSION) && localStorage.getItem('sm-update-skip') !== version) show(version);
    })
    .catch(() => {}); // brak sieci: sprobujemy przy nastepnym sprawdzeniu

  const first = setTimeout(check, 6000), timer = setInterval(check, 60 * 60 * 1000);
  window.__smUpdate = { version: VERSION, check, show, stop: () => { clearTimeout(first); clearInterval(timer); css.remove(); document.getElementById('sm-update')?.remove(); } };
})();
