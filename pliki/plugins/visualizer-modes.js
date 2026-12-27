// Tryby wizualizatora. draw(c): c = { g, w, h, cx, cy, size, t, dt, level, colors, target, cover }
// `t` to zegar animacji (zwalnia na pauzie), `dt` sekundy od poprzedniej klatki: ruch nie zalezy od FPS.
// `colors` = 3 kolory [r,g,b] z okladki. `art` = rozmiar okladki rysowanej na srodku przez visualizer.js.
(() => {
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const col = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  // poswiata jako gotowy sprite: duzo tansza niz shadowBlur. Kolor zaokraglony, zeby cache nie rosl przy przejsciach.
  const sprites = new Map();
  const sprite = (c) => {
    const q = c.map((v) => v & 0xf0), key = q.join();
    let s = sprites.get(key);
    if (s) return s;
    if (sprites.size > 60) sprites.clear();
    s = document.createElement('canvas');
    s.width = s.height = 64;
    const x = s.getContext('2d'), grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, '#fff'); grad.addColorStop(0.18, col(q)); grad.addColorStop(0.45, col(q, 0.3)); grad.addColorStop(1, col(q, 0));
    x.fillStyle = grad; x.fillRect(0, 0, 64, 64);
    sprites.set(key, s);
    return s;
  };
  const glow = (g, c, x, y, r) => g.drawImage(sprite(c), x - r, y - r, r * 2, r * 2);
  // miekka plama swiatla (bez bialego srodka)
  const haze = (g, c, x, y, r, a) => {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, col(c, a)); grad.addColorStop(1, col(c, 0));
    g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2);
  };

  // --- Galaktyka ---
  const TEX = 2048;
  // tekstura dysku powstaje po kawalku (jeden kawalek na klatke), zeby zmiana utworu nie przycinala
  const buildDisk = (colors) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = TEX;
    const x = cv.getContext('2d'), mid = TEX / 2, R = TEX * 0.47;
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
    const soft = colors.map((c) => {
      const s = document.createElement('canvas');
      s.width = s.height = 64;
      const y = s.getContext('2d'), gr = y.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, col(c)); gr.addColorStop(1, col(c, 0));
      y.fillStyle = gr; y.fillRect(0, 0, 64, 64);
      return s;
    });
    const arm = (spread) => {
      const r = Math.pow(Math.random(), 0.85), a = ((Math.random() * 2) | 0) * Math.PI + r * 4.6 + gauss() * spread * (1.3 - r);
      return [mid + Math.cos(a) * r * R, mid + Math.sin(a) * r * R, r, a];
    };
    let chunk = 0;
    const step = () => {
      x.globalCompositeOperation = chunk >= 6 && chunk < 8 ? 'source-over' : 'lighter';
      if (chunk === 0) { // miekka poswiata calego dysku
        haze(x, colors[1], mid, mid, R * 1.05, 0.07);
        haze(x, colors[0], mid, mid, R * 0.55, 0.07);
      }
      if (chunk < 6) { // mglawica w ramionach
        for (let i = 0; i < 420; i++) {
          const [px, py, r] = arm(0.45), s = 36 + Math.random() * 120 * (1.2 - r);
          x.globalAlpha = 0.012 + 0.026 * r * (1.2 - r);
          x.drawImage(soft[r < 0.35 ? 0 : (Math.random() * 3) | 0], px - s, py - s, s * 2, s * 2);
        }
      } else if (chunk < 8) { // ciemne pasma pylu
        x.fillStyle = '#000';
        for (let i = 0; i < 350; i++) {
          const [px, py, r] = arm(0.18);
          x.globalAlpha = 0.09 * (1 - r);
          x.beginPath(); x.arc(px + 22, py + 14, 3 + Math.random() * 12, 0, TAU); x.fill();
        }
      } else if (chunk < 14) { // tysiace drobnych gwiazd
        for (let i = 0; i < 2600; i++) {
          const [px, py, r] = arm(Math.random() < 0.25 ? 1.6 : 0.38), s = Math.random() < 0.02 ? 3.4 : Math.random() < 0.2 ? 2 : 1.3;
          x.globalAlpha = (0.3 + Math.random() * 0.7) * (0.25 + r * (1.05 - r) * 2.4);
          x.fillStyle = Math.random() < 0.3 ? '#fff' : col(colors[(Math.random() * 3) | 0]);
          x.fillRect(px, py, s, s);
        }
      } else if (chunk < 16) { // jasne gromady wzdluz ramion
        for (let i = 0; i < 90; i++) {
          const [px, py, r] = arm(0.16);
          x.globalAlpha = 0.7 * r * (1.2 - r);
          glow(x, i % 3 ? colors[(Math.random() * 3) | 0] : [255, 150, 200], px, py, 6 + Math.random() * 16);
        }
      } else { // jadro
        x.globalAlpha = 1;
        haze(x, colors[0], mid, mid, R * 0.32, 0.3);
        haze(x, [255, 222, 170], mid, mid, R * 0.15, 0.3);
        haze(x, [255, 250, 240], mid, mid, R * 0.07, 0.6);
      }
      return ++chunk > 16;
    };
    return { canvas: cv, step };
  };

  let disk = null, oldDisk = null, job = null, diskKey = '', diskMix = 1, spin = 0, comet = null, nextComet = 3;
  const layers = [[900, 1.3, 0.55, 1.2], [380, 1, 1, 1.9], [120, 0.75, 1.55, 3]].map(([n, spread, speed, sz]) => ({
    speed, sz, stars: Array.from({ length: n }, () => ({ r: Math.pow(Math.random(), 0.75) * spread, a: rnd(0, TAU), p: rnd(0, TAU), c: (Math.random() * 3) | 0 })),
  }));
  // nieruchome, dalekie gwiazdy na calym ekranie
  const far = Array.from({ length: 450 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(0.6, 1.8), a: rnd(0.2, 0.7) }));
  const galaxy = {
    id: 'galaxy', name: 'Galaktyka', art: 0.42,
    draw({ g, w, h, cx, cy, size, t, dt, level, colors, target }) {
      const key = target.join();
      if (key !== diskKey && !job) { diskKey = key; job = buildDisk(target); }
      if (job && job.step()) { oldDisk = disk; disk = job.canvas; job = null; diskMix = oldDisk ? 0 : 0.01; }
      diskMix = Math.min(1, diskMix + dt / 1.2);
      const R = Math.max(w * 0.66, size * 2.3), tilt = -0.24 + Math.sin(t * 0.07) * 0.04, FLAT = 0.5;
      spin += dt * 0.038 * level;
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = '#fff';
      for (const p of far) { g.globalAlpha = p.a; g.fillRect(p.x * w, p.y * h, p.s, p.s); }
      g.globalAlpha = 1;
      haze(g, colors[1], cx - w * 0.3, cy - h * 0.18, w * 0.3, 0.1);
      haze(g, colors[2], cx + w * 0.3, cy + h * 0.2, w * 0.32, 0.1);

      g.save();
      g.translate(cx, cy); g.rotate(tilt);
      g.save();
      g.scale(1, FLAT); g.rotate(spin);
      for (const [tex, a] of [[oldDisk, 1 - diskMix], [disk, oldDisk ? diskMix : Math.min(1, diskMix)]]) {
        if (!tex || a <= 0.01) continue;
        g.globalAlpha = a * 0.68; // przygaszona, zeby srodek nie razil
        g.drawImage(tex, -R, -R, R * 2, R * 2);
      }
      g.restore();

      for (const l of layers) {
        for (let i = 0; i < l.stars.length; i++) {
          const s = l.stars[i];
          s.a += dt * 0.11 * l.speed * (1.15 - Math.min(1, s.r) * 0.7) * level;
          const x = Math.cos(s.a) * (s.r * R + size * 0.2), y = Math.sin(s.a) * (s.r * R + size * 0.2) * FLAT + Math.sin(s.p) * 14 * l.speed;
          const tw = 0.82 + 0.18 * Math.sin(t * (0.5 + (i % 5) * 0.12) + s.p); // bardzo lagodnie, bez migania
          g.globalAlpha = 0.75 * tw;
          if (l.sz > 2.5 && i % 4 === 0) {
            const rr = 6 + tw * 7;
            glow(g, colors[s.c], x, y, rr);
            g.fillStyle = '#fff'; // krzyzowy blysk
            g.fillRect(x - rr * 1.6, y - 0.5, rr * 3.2, 1); g.fillRect(x - 0.5, y - rr * 1.6, 1, rr * 3.2);
          } else {
            const px = l.sz;
            g.fillStyle = i % 4 ? col(colors[s.c]) : '#fff';
            g.fillRect(x - px / 2, y - px / 2, px, px);
          }
        }
      }
      g.restore();

      g.globalAlpha = 1;
      haze(g, colors[0], cx, cy, size * 0.8, 0.12);
      haze(g, [255, 236, 210], cx, cy, size * 0.4, 0.14);

      nextComet -= dt * level;
      if (nextComet <= 0) { comet = { x: rnd(0.1, 0.9) * w, y: rnd(0.08, 0.35) * h, vx: rnd(500, 900) * (Math.random() < 0.5 ? -1 : 1), vy: rnd(150, 320), life: 1 }; nextComet = rnd(3, 8); }
      if (comet && (comet.life -= dt * 1.1) > 0) {
        comet.x += comet.vx * dt; comet.y += comet.vy * dt;
        const gr = g.createLinearGradient(comet.x, comet.y, comet.x - comet.vx * 0.22, comet.y - comet.vy * 0.22);
        gr.addColorStop(0, col([255, 255, 255], comet.life)); gr.addColorStop(1, col(colors[1], 0));
        g.strokeStyle = gr; g.lineWidth = 2; g.lineCap = 'round';
        g.beginPath(); g.moveTo(comet.x, comet.y); g.lineTo(comet.x - comet.vx * 0.22, comet.y - comet.vy * 0.22); g.stroke();
        glow(g, colors[1], comet.x, comet.y, 9);
      }
    },
  };

  // --- Matrix ---
  const GLYPHS = 'アイウエオカキクケコサシスセソタチツテト0123456789♪♫';
  const LAYERS = [{ cell: 13, speed: 0.55, alpha: 0.3 }, { cell: 19, speed: 0.85, alpha: 0.6 }, { cell: 27, speed: 1.25, alpha: 1 }];
  let rain = [], rainW = 0;
  const atlases = new Map();
  const atlas = (c) => {
    const q = c.map((v) => v & 0xf8), key = q.join();
    let a = atlases.get(key);
    if (a) return a;
    if (atlases.size > 24) atlases.clear();
    a = document.createElement('canvas');
    a.width = GLYPHS.length * 32; a.height = 32;
    const x = a.getContext('2d');
    x.font = 'bold 28px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col(q);
    for (let i = 0; i < GLYPHS.length; i++) x.fillText(GLYPHS[i], i * 32 + 16, 16);
    atlases.set(key, a);
    return a;
  };
  const drop = (l, h, y) => ({ y: y ?? rnd(-h * 0.6, 0), v: rnd(130, 340) * l.speed, len: rnd(8, 22) | 0, n: (Math.random() * 999) | 0, c: (Math.random() * 3) | 0 });
  const matrix = {
    id: 'matrix', name: 'Matrix', art: 0.75,
    draw({ g, w, h, cx, cy, t, dt, level, colors }) {
      if (rainW !== w) {
        rainW = w;
        rain = LAYERS.map((l, n) => Array.from({ length: Math.ceil(w / (l.cell * (n === 2 ? 2.2 : 1.5))) }, () => drop(l, h, rnd(-h, h))));
      }
      haze(g, colors[0], cx, cy, Math.max(w, h) * 0.45, 0.16);
      const tinted = colors.map(atlas);
      rain.forEach((cols, n) => {
        const l = LAYERS[n], step = w / cols.length;
        const box = l.cell * 1.15;
        cols.forEach((c, i) => {
          c.y += dt * c.v * level;
          if (c.y - c.len * l.cell > h) Object.assign(c, drop(l, h));
          const x = (i + 0.5) * step;
          for (let k = 0; k < c.len; k++) {
            const y = c.y - k * l.cell;
            if (y < 0 || y > h + l.cell) continue;
            g.globalAlpha = (1 - k / c.len) * l.alpha;
            const glyph = (c.n + k * 17) % GLYPHS.length; // stale znaki, w kolorze okladki: nic nie miga
            g.drawImage(tinted[c.c], glyph * 32, 0, 32, 32, x - box / 2, y - box * 0.8, box, box);
          }
          if (n && c.y > 0 && c.y < h) {
            g.globalAlpha = l.alpha; g.globalCompositeOperation = 'lighter';
            haze(g, colors[c.c], x, c.y - l.cell * 0.35, l.cell * 1.5, 0.35); // poswiata bez bialego srodka
            g.globalCompositeOperation = 'source-over';
          }
        });
      });
    },
  };

  window.VizModes = [galaxy, matrix];
})();
