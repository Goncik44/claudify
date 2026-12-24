// Mala plakietka z tytulem przy kazdej zmianie utworu
Mod.playerReady.then((p) => {
  const events = p.getEvents();
  let onUpdate, toast, timer;
  Mod.addFeature({
    id: 'toast',
    name: 'Powiadomienie o utworze',
    desc: 'Pokazuje tytuł i wykonawcę po zmianie utworu',
    options: [{ key: 'seconds', label: 'Czas (s)', default: 3, min: 1, max: 15 }],
    enable(opts) {
      let last = p.getState().item?.uri; // pierwszy stan nie liczy sie jako zmiana
      onUpdate = ({ data }) => {
        const item = data?.item;
        if (!item || item.uri === last) return;
        last = item.uri;
        toast ??= document.body.appendChild(Object.assign(document.createElement('div'), {
          style: 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:9997;padding:10px 18px;border-radius:999px;' +
            'background:var(--background-elevated-highlight,#333);color:var(--text-base,#fff);font:600 13px sans-serif;pointer-events:none;transition:opacity .3s',
        }));
        toast.textContent = `♪ ${item.name} — ${item.artists?.map((a) => a.name).join(', ') ?? ''}`;
        toast.style.opacity = 1;
        clearTimeout(timer);
        timer = setTimeout(() => (toast.style.opacity = 0), opts.seconds * 1000);
      };
      events.addListener('update', onUpdate);
    },
    disable() {
      events.removeListener('update', onUpdate);
      clearTimeout(timer);
      toast?.remove();
      toast = null;
    },
  });
});
