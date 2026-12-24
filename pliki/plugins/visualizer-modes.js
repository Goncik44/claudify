// Tryby wizualizatora. draw(c): c = { g, w, h, cx, cy, size, t, dt, level, beat, bands, treble, colors, target, cover }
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

  // --- Okrag: jeden pierscien slupkow sterowanych prawdziwymi pasmami ---
  const bokeh = Array.from({ length: 100 }, () => ({ x: Math.random(), y: Math.random(), v: rnd(0.008, 0.035), s: rnd(7, 27), c: (Math.random() * 3) | 0 }));
  const ring = {
    id: 'ring', name: 'Okrąg', art: 1.05, round: true,
    draw({ g, w, h, cx, cy, size, t, dt, level, beat, bands, colors }) {
      const d = size * 1.05, r = d / 2 + 16, N = 120;
      g.globalCompositeOperation = 'lighter';
      haze(g, colors[1], w * (0.18 + Math.sin(t * 0.17) * 0.08), h * (0.3 + Math.cos(t * 0.13) * 0.1), w * 0.38, 0.2);
      haze(g, colors[2], w * (0.82 + Math.cos(t * 0.15) * 0.08), h * (0.65 + Math.sin(t * 0.19) * 0.1), w * 0.38, 0.2);
      for (const p of bokeh) {
        p.y -= dt * p.v * level * (1 + beat);
        if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
        g.globalAlpha = 0.42 + 0.38 * Math.abs(Math.sin(t * 0.8 + p.x * 20));
        glow(g, colors[p.c], p.x * w, p.y * h, p.s);
      }
      g.globalAlpha = 1;
      haze(g, colors[0], cx, cy, size * 1.35, 0.2 + beat * 0.12 * level);
      const grad = g.createLinearGradient(cx, cy - r * 1.6, cx, cy + r * 1.6);
      grad.addColorStop(0, col(colors[1])); grad.addColorStop(0.5, col(colors[0])); grad.addColorStop(1, col(colors[2]));
      g.strokeStyle = grad; g.lineCap = 'round'; g.lineWidth = Math.max(3, (Math.PI * 2 * r) / N * 0.52);
      g.beginPath();
      for (let i = 0; i < N; i++) {
        const a = ((i + 0.5) / N) * TAU - Math.PI / 2;
        const f = (Math.min(i, N - 1 - i) / (N / 2 - 1)) * (bands.length - 1), lo = f | 0;
        const v = bands[lo] + (bands[Math.min(lo + 1, bands.length - 1)] - bands[lo]) * (f - lo);
        const len = 2 + size * (Math.min(1, beat * 1.7) * 0.18 + v * v * 0.02); // rowny okrag
        g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        g.lineTo(cx + Math.cos(a) * (r + len), cy + Math.sin(a) * (r + len));
      }
      g.stroke();
    },
  };

  // --- Galaktyka ---
  const TEX = 1400;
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
      if (chunk < 6) { // mglawica w ramionach
        for (let i = 0; i < 260; i++) {
          const [px, py, r] = arm(0.55), s = 30 + Math.random() * 90 * (1.2 - r);
          x.globalAlpha = 0.055 * (1.25 - r);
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
        for (let i = 0; i < 1500; i++) {
          const [px, py, r] = arm(Math.random() < 0.25 ? 1.6 : 0.5), s = Math.random() < 0.03 ? 3 : 1.4;
          x.globalAlpha = (0.35 + Math.random() * 0.65) * (1.1 - r);
          x.fillStyle = Math.random() < 0.3 ? '#fff' : col(colors[(Math.random() * 3) | 0]);
          x.fillRect(px, py, s, s);
        }
      } else { // jadro
        x.globalAlpha = 1;
        haze(x, colors[0], mid, mid, R * 0.55, 0.8);
        haze(x, [255, 250, 240], mid, mid, R * 0.2, 0.75);
      }
      return ++chunk > 14;
    };
    return { canvas: cv, step };
  };

  let disk = null, oldDisk = null, job = null, diskKey = '', diskMix = 1, spin = 0, comet = null, nextComet = 3;
  const layers = [[520, 1.25, 0.55, 1.3], [260, 0.95, 1, 2], [110, 0.7, 1.55, 3]].map(([n, spread, speed, sz]) => ({
    speed, sz, stars: Array.from({ length: n }, () => ({ r: Math.pow(Math.random(), 0.75) * spread, a: rnd(0, TAU), p: rnd(0, TAU), c: (Math.random() * 3) | 0 })),
  }));
  const galaxy = {
    id: 'galaxy', name: 'Galaktyka', art: 0.55,
    draw({ g, w, h, cx, cy, size, t, dt, level, beat, treble, colors, target }) {
      const key = target.join();
      if (key !== diskKey && !job) { diskKey = key; job = buildDisk(target); }
      if (job && job.step()) { oldDisk = disk; disk = job.canvas; job = null; diskMix = oldDisk ? 0 : 0.01; }
      diskMix = Math.min(1, diskMix + dt / 1.2);
      const R = Math.max(w * 0.46, size * 1.5), tilt = -0.2 + Math.sin(t * 0.09) * 0.05, pulse = beat * level;
      spin += dt * 0.055 * level;
      g.globalCompositeOperation = 'lighter';
      haze(g, colors[1], cx - w * 0.3, cy - h * 0.18, w * 0.3, 0.1);
      haze(g, colors[2], cx + w * 0.3, cy + h * 0.2, w * 0.32, 0.1);

      g.save();
      g.translate(cx, cy); g.rotate(tilt);
      g.save();
      g.scale(1 + pulse * 0.02, (1 + pulse * 0.02) * 0.46); g.rotate(spin);
      for (const [tex, a] of [[oldDisk, 1 - diskMix], [disk, oldDisk ? diskMix : Math.min(1, diskMix)]]) {
        if (!tex || a <= 0.01) continue;
        g.globalAlpha = a * (0.85 + pulse * 0.15);
        g.drawImage(tex, -R, -R, R * 2, R * 2);
      }
      g.restore();

      for (const l of layers) {
        for (let i = 0; i < l.stars.length; i++) {
          const s = l.stars[i];
          s.a += dt * 0.11 * l.speed * (1.15 - Math.min(1, s.r) * 0.7) * level;
          const x = Math.cos(s.a) * (s.r * R + size * 0.2), y = Math.sin(s.a) * (s.r * R + size * 0.2) * 0.46 + Math.sin(s.p) * 14 * l.speed;
          const tw = 0.55 + 0.45 * Math.sin(t * (1.6 + (i % 5) * 0.4) + s.p);
          g.globalAlpha = Math.min(1, tw * (0.55 + treble * 0.6));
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
      haze(g, colors[0], cx, cy, size * (0.85 + pulse * 0.2), 0.3 + pulse * 0.25);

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

  // --- Czasteczki (id zostaje 'warp', zeby zapisany tryb dzialal) ---
  // chmura w ksztalcie widma: kazdy kierunek ma swoje pasmo; uderzenie wyrzuca czasteczki na sprezynie i sypie iskrami
  const dust = Array.from({ length: 800 }, (_, i) => ({ a: rnd(0, TAU), r: Math.pow(Math.random(), 1.6), o: 0, v: 0, s: rnd(1.2, 3.6), w: rnd(0.05, 0.3), c: i % 3 }));
  let shots = [];
  const warp = {
    id: 'warp', name: 'Cząsteczki', art: 0.75,
    draw({ g, w, h, cx, cy, size, t, dt, level, beat, hit, bands, colors }) {
      const R = Math.min(w, h) * 0.5, inner = size * 0.45;
      g.globalCompositeOperation = 'lighter';
      haze(g, colors[0], cx, cy, size * (1.1 + beat * 0.5 * level), 0.2 + beat * 0.3 * level);
      if (hit) {
        for (const p of dust) p.v += rnd(120, 520) * (1 - p.r * 0.5);
        for (let i = 0; i < 40; i++) shots.push({ a: rnd(0, TAU), d: inner, v: rnd(500, 1300), life: 1, c: i % 3 });
      }
      const tails = [new Path2D(), new Path2D(), new Path2D()];
      dust.forEach((p, i) => {
        p.a += dt * p.w * level * (1.3 - p.r) * (1 + beat * 2);
        p.v += (-p.o * 38 - p.v * 6) * dt; // sprezyna z tlumieniem
        p.o += p.v * dt;
        const mirrored = Math.abs(((p.a % TAU) + TAU) % TAU - Math.PI) / Math.PI;
        const band = bands[Math.min(bands.length - 1, (mirrored * (bands.length - 1)) | 0)];
        const d = inner + p.r * R + p.o + band * band * size * 0.45 * (1 - p.r * 0.6);
        const x = cx + Math.cos(p.a) * d * 1.35, y = cy + Math.sin(p.a) * d * 0.85;
        const k = Math.max(0, p.v) * 0.09;
        if (k > 2) { tails[p.c].moveTo(x, y); tails[p.c].lineTo(x - Math.cos(p.a) * k * 1.35, y - Math.sin(p.a) * k * 0.85); }
        g.globalAlpha = Math.min(1, 0.45 + 0.35 * Math.abs(Math.sin(t * 2 + i)) + band * 0.5);
        const r = p.s * (1 + beat * 0.8 * level + band * 0.8);
        if (i % 6 === 0) glow(g, colors[p.c], x, y, r * 3.5);
        else { g.fillStyle = i % 7 ? col(colors[p.c]) : '#fff'; g.fillRect(x - r / 2, y - r / 2, r, r); }
      });
      g.globalAlpha = 0.6; g.lineWidth = 1.5;
      tails.forEach((path, i) => { g.strokeStyle = col(colors[i]); g.stroke(path); });
      shots = shots.filter((s) => (s.life -= dt * 1.6) > 0);
      for (const s of shots) {
        s.d += s.v * dt;
        g.globalAlpha = s.life;
        glow(g, colors[s.c], cx + Math.cos(s.a) * s.d * 1.2, cy + Math.sin(s.a) * s.d * 0.85, 4 + s.life * 9);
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
    draw({ g, w, h, cx, cy, t, dt, level, beat, colors }) {
      if (rainW !== w) {
        rainW = w;
        rain = LAYERS.map((l, n) => Array.from({ length: Math.ceil(w / (l.cell * (n === 2 ? 2.2 : 1.5))) }, () => drop(l, h, rnd(-h, h))));
      }
      haze(g, colors[0], cx, cy, Math.max(w, h) * 0.45, 0.16 + beat * 0.06 * level);
      const tinted = colors.map(atlas);
      rain.forEach((cols, n) => {
        const l = LAYERS[n], step = w / cols.length;
        const box = l.cell * 1.15;
        cols.forEach((c, i) => {
          c.y += dt * c.v * level * (1 + beat * 0.5);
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

  window.VizModes = [ring, galaxy, warp, matrix];
})();
