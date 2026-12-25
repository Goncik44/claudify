// okladka utworu dla panelu przy zegarze: adres leci do pomocnika (beat.ps1), ktory ja pobiera
(() => {
  clearInterval(window.__smTray);
  let sent = '', at = 0, busy = false;
  window.__smTray = setInterval(() => {
    const src = document.querySelector('[data-testid=now-playing-widget-v2] img')?.src || '';
    const id = src.match(/(?:i\.scdn\.co\/image\/|spotify:image:)([0-9a-f]+)/)?.[1];
    // co zmiane, a poza tym co 15 s (pomocnik mogl wstac pozniej)
    if (!id || busy || (id === sent && Date.now() - at < 15000)) return;
    busy = true;
    const socket = new WebSocket('ws://127.0.0.1:47800'); // krotkie polaczenie, zeby pomocnik nie liczyl bitu bez potrzeby
    socket.onopen = () => {
      socket.send(`cover:https://i.scdn.co/image/${id.replace(/^ab67616d.{8}/, 'ab67616d00001e02')}`); // 300 px w JPEG (miniatury bywaja w WebP)
      sent = id; at = Date.now();
      setTimeout(() => socket.close(), 300);
    };
    socket.onclose = () => (busy = false);
  }, 1500);
})();
