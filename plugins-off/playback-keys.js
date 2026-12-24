// Skroty: Alt+<-/-> przewijanie, Alt+S shuffle, Alt+R repeat (wyl -> playlista -> utwor)
Mod.playerReady.then((p) => {
  let onKey;
  Mod.addFeature({
    id: 'keys',
    name: 'Skróty klawiszowe',
    desc: 'Alt+←/→ przewijanie, Alt+S shuffle, Alt+R powtarzanie',
    options: [{ key: 'seekStep', label: 'Przewijanie (s)', default: 10, min: 1, max: 60 }],
    enable(opts) {
      const keys = {
        arrowright: () => p.seekBy(opts.seekStep * 1000),
        arrowleft: () => p.seekBy(-opts.seekStep * 1000),
        s: () => p.setShuffle(!p.getState().shuffle),
        r: () => p.setRepeat((p.getState().repeat + 1) % 3),
      };
      onKey = (e) => {
        const run = e.altKey && keys[e.key.toLowerCase()];
        if (!run) return;
        e.preventDefault();
        run().catch((err) => Mod.log('keys:', err.message));
      };
      window.addEventListener('keydown', onKey);
    },
    disable: () => window.removeEventListener('keydown', onKey),
  });
});
