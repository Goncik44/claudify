// Wylaczona domyslnie: po wlaczeniu (lub starcie Spotify z wlaczona funkcja) pauzuje muzyke po N minutach
Mod.playerReady.then((p) => {
  let timer;
  Mod.addFeature({
    id: 'sleep',
    name: 'Wyłącznik czasowy',
    desc: 'Pauza po upływie czasu od włączenia funkcji',
    default: false,
    options: [{ key: 'minutes', label: 'Minuty', default: 30, min: 1, max: 720 }],
    enable: (opts) => { timer = setTimeout(() => p.pause().catch((e) => Mod.log('sleep:', e.message)), opts.minutes * 60000); },
    disable: () => clearTimeout(timer),
  });
});
