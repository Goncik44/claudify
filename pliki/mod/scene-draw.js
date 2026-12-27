// Rysunki zywych teł. Ten sam plik wczytuje watek tla (scene-worker.js) i panel ustawien (miniatury).
(() => {
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const list = (n, make) => Array.from({ length: Math.round(n) }, (_, i) => make(i));
  const layer = (w, h, draw) => {
    const c = self.document ? document.createElement('canvas') : new OffscreenCanvas(w, h);
    c.width = w; c.height = h;
    draw(c.getContext('2d'));
    return c;
  };
  const gradient = (g, x0, y0, x1, y1, stops) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([at, color]) => gr.addColorStop(at, color));
    return gr;
  };
  // miekka kropka swiatla: liczona raz na kolor
  const sprites = {};
  const glow = (g, color, x, y, r, a = 1) => {
    const s = (sprites[color] ||= layer(64, 64, (c) => {
      const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, `rgba(${color},1)`); gr.addColorStop(0.25, `rgba(${color},.45)`); gr.addColorStop(1, `rgba(${color},0)`);
      c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    }));
    g.globalAlpha = Math.max(0, Math.min(1, a));
    g.drawImage(s, x - r, y - r, r * 2, r * 2);
    g.globalAlpha = 1;
  };
  const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

  // --- Gwiazdy: czarne niebo i spadajace gwiazdy ---
  const stars = {
    init: (w, h) => ({
      sky: layer(w, h, (g) => {
        g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < (w * h) / 1900; i++) {
          g.fillStyle = `rgba(255,255,255,${rnd(0.15, 0.85)})`;
          dot(g, Math.random() * w, Math.random() * h, Math.random() < 0.93 ? rnd(0.3, 0.9) : rnd(1, 1.8));
        }
      }),
      twinkle: list((w * h) / 22000, () => ({ x: Math.random() * w, y: Math.random() * h, r: rnd(0.8, 2.2), f: rnd(0.6, 2.4), p: rnd(0, TAU) })),
      meteors: [], next: 0.4,
    }),
    draw(g, w, h, t, dt, s) {
      g.drawImage(s.sky, 0, 0);
      for (const p of s.twinkle) {
        const a = 0.25 + 0.75 * Math.abs(Math.sin(t * p.f + p.p));
        glow(g, '255,255,255', p.x, p.y, p.r * 4, a * 0.5);
        g.fillStyle = `rgba(255,255,255,${a})`; dot(g, p.x, p.y, p.r);
      }
      if (t > s.next) {
        s.next = t + rnd(0.5, 2.2);
        const speed = rnd(380, 760), angle = rnd(0.3, 0.4); // w dol i w lewo
        s.meteors.push({ x: rnd(w * 0.2, w * 1.15), y: rnd(-60, h * 0.6), dx: -Math.cos(angle), dy: Math.sin(angle), speed, len: rnd(180, 420), age: 0, life: rnd(1.1, 2.2), width: rnd(1.4, 2.8) });
      }
      s.meteors = s.meteors.filter((m) => (m.age += dt) < m.life);
      for (const m of s.meteors) {
        m.x += m.dx * m.speed * dt; m.y += m.dy * m.speed * dt;
        const a = Math.sin((Math.PI * m.age) / m.life), tail = m.len * Math.min(1, m.age * 2);
        const tx = m.x - m.dx * tail, ty = m.y - m.dy * tail;
        g.fillStyle = gradient(g, m.x, m.y, tx, ty, [[0, `rgba(255,255,255,${a})`], [0.35, `rgba(200,215,255,${a * 0.45})`], [1, 'rgba(200,215,255,0)']]);
        g.beginPath(); // cienki klin: szeroki przy glowie, ostry na koncu
        g.moveTo(m.x - m.dy * m.width * 0.5, m.y + m.dx * m.width * 0.5);
        g.lineTo(tx, ty);
        g.lineTo(m.x + m.dy * m.width * 0.5, m.y - m.dx * m.width * 0.5);
        g.fill();
        glow(g, '255,255,255', m.x, m.y, m.width * 6, a * 0.8);
      }
    },
  };

  // --- Miami Noc: wlasna nocna scena - wiezowce, neony, woda i helikopter z reflektorem ---
  const neon = {
    init(w, h) {
      const u = h / 1000, hz = h * 0.68, shore = h;
      const windows = [], beacons = [];
      const city = layer(w, Math.ceil(hz), (g) => {
        // daleka linia miasta
        g.fillStyle = '#140d2b';
        for (let x = 0; x < w; x += rnd(18, 46) * u) g.fillRect(x, hz - rnd(30, 110) * u, rnd(20, 48) * u, 120 * u);
        // wiezowce w dwoch skupiskach, srodek nizszy, zeby lista byla czytelna
        const tower = (x, bw, bh) => {
          g.fillStyle = '#070512'; g.fillRect(x, hz - bh, bw, bh);
          if (Math.random() < 0.45) g.fillRect(x + bw * 0.2, hz - bh - 16 * u, bw * 0.6, 16 * u);
          if (bh > 190 * u && Math.random() < 0.7) { g.fillRect(x + bw / 2 - 1, hz - bh - 42 * u, 2, 42 * u); beacons.push({ x: x + bw / 2, y: hz - bh - 42 * u, p: rnd(0, TAU) }); }
          const tint = ['255,196,120', '255,196,120', '120,220,255', '255,130,200'][Math.floor(rnd(0, 4))];
          for (let wy = hz - bh + 9 * u; wy < hz - 14 * u; wy += 11 * u) {
            for (let wx = x + 5 * u; wx < x + bw - 6 * u; wx += 10 * u) {
              if (Math.random() > 0.15) continue;
              g.fillStyle = `rgba(${tint},${rnd(0.22, 0.65)})`; g.fillRect(wx, wy, 3.5 * u, 4.5 * u);
              if (Math.random() < 0.05) windows.push({ x: wx, y: wy, c: tint, f: rnd(0.15, 0.7), p: rnd(0, TAU) });
            }
          }
        };
        for (let x = 0; x < w;) {
          const bw = rnd(34, 74) * u, mid = Math.abs((x + bw / 2) / w - 0.5) * 2; // 0 srodek, 1 bok
          tower(x, bw, rnd(45, 95) * u + Math.pow(Math.sin(Math.min(1, mid * 1.15) * Math.PI * 0.85), 2) * rnd(70, 240) * u);
          x += bw + rnd(3, 16) * u;
        }
      });
      // odbicie miasta w wodzie: obrocone i przygaszone
      const mirror = layer(w, Math.ceil(shore - hz), (g) => {
        g.save(); g.globalAlpha = 0.6; g.filter = 'blur(1.5px)'; g.scale(1, -0.85); g.drawImage(city, 0, -hz); g.restore();
        g.globalCompositeOperation = 'destination-in';
        g.fillStyle = gradient(g, 0, 0, 0, (shore - hz) * 0.85, [[0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,.2)']]);
        g.fillRect(0, 0, w, shore - hz);
      });
      const moon = { x: w * 0.76, y: h * 0.19, r: 30 * u };
      const sky = layer(w, h, (g) => {
        g.fillStyle = gradient(g, 0, 0, 0, hz, [[0, '#010208'], [0.5, '#070819'], [0.8, '#190c30'], [0.94, '#3a1541'], [1, '#672448']]);
        g.fillRect(0, 0, w, hz);
        for (let i = 0; i < (w * h) / 11000; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0.08, 0.55)})`; dot(g, Math.random() * w, Math.random() * hz * 0.7, rnd(0.3, 1.1)); }
        glow(g, '190,200,255', moon.x, moon.y, moon.r * 5, 0.28);
        g.fillStyle = '#e8e6f4'; dot(g, moon.x, moon.y, moon.r);
        g.fillStyle = 'rgba(150,145,185,.35)'; dot(g, moon.x - moon.r * 0.3, moon.y - moon.r * 0.15, moon.r * 0.24); dot(g, moon.x + moon.r * 0.28, moon.y + moon.r * 0.32, moon.r * 0.17);
        g.fillStyle = gradient(g, 0, hz, 0, shore, [[0, '#1c0d2c'], [1, '#03030b']]);
        g.fillRect(0, hz, w, shore - hz);
      });
      return { u, hz, shore, sky, city, mirror, moon, windows, beacons };
    },
    draw(g, w, h, t, dt, s) {
      const { u, hz, shore } = s;
      g.drawImage(s.sky, 0, 0);

      // helikopter z reflektorem (leci pod wiezowcami z tylu)
      const hx = ((t * 38 + w * 0.22) % (w + 500)) - 250, hy = h * 0.2 + Math.sin(t * 0.5) * 18 * u;
      const bx = hx + Math.sin(t * 0.6) * 190 * u, by = hz - 30 * u;
      g.save(); g.globalCompositeOperation = 'lighter';
      g.fillStyle = gradient(g, hx + 24 * u, hy + 14 * u, bx, by, [[0, 'rgba(180,200,255,.1)'], [1, 'rgba(180,200,255,0)']]);
      g.beginPath(); g.moveTo(hx + 24 * u, hy + 14 * u); g.lineTo(bx - 70 * u, by); g.lineTo(bx + 70 * u, by); g.fill();
      g.restore();
      g.drawImage(s.city, 0, 0);
      g.save(); g.translate(hx, hy); g.rotate(0.06); g.scale(u * 0.8, u * 0.8); g.globalAlpha = 0.72;
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = '#4a4278'; g.lineWidth = 2.4; // plozy
      g.beginPath(); g.moveTo(-2, 12); g.lineTo(-8, 23); g.moveTo(18, 12); g.lineTo(23, 23); g.moveTo(-18, 23); g.lineTo(31, 23); g.quadraticCurveTo(38, 23, 40, 18); g.stroke();
      g.fillStyle = '#2b2552'; // ogon i stateczniki
      g.beginPath(); g.moveTo(-14, -8); g.lineTo(-78, -6); g.lineTo(-80, -1); g.lineTo(-14, 8); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-68, -5); g.lineTo(-84, -26); g.lineTo(-76, -26); g.lineTo(-62, -5); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-72, -2); g.lineTo(-80, 11); g.lineTo(-74, 11); g.lineTo(-62, -2); g.closePath(); g.fill();
      const hull = () => { g.beginPath(); g.moveTo(-20, -9); g.bezierCurveTo(-8, -19, 20, -18, 32, -9); g.bezierCurveTo(46, 0, 40, 14, 20, 15); g.lineTo(-4, 14); g.bezierCurveTo(-16, 12, -24, 2, -20, -9); g.closePath(); };
      g.fillStyle = gradient(g, 0, -16, 0, 15, [[0, '#4b4084'], [0.55, '#2b2552'], [1, '#171332']]); hull(); g.fill();
      g.strokeStyle = 'rgba(255,135,200,.35)'; g.lineWidth = 1; hull(); g.stroke(); // delikatny blask neonow
      g.fillStyle = gradient(g, 12, -13, 36, 6, [[0, '#d8f4ff'], [0.45, '#5fb8e8'], [1, '#1d3f72']]); // szyba kokpitu
      g.beginPath(); g.moveTo(15, -12.5); g.bezierCurveTo(29, -11, 39, -3, 38.5, 3); g.quadraticCurveTo(27, 5, 16, 3); g.closePath(); g.fill();
      g.fillStyle = 'rgba(140,205,245,.55)';
      g.beginPath(); g.roundRect(-9, -9, 9, 10, 3); g.roundRect(3, -10, 9, 11, 3); g.fill();
      g.fillStyle = '#ff5fa8'; g.fillRect(-60, -4.5, 46, 1.6); g.fillRect(-12, 6, 40, 1.6); // pasek
      g.fillStyle = '#2b2552'; g.beginPath(); g.roundRect(-12, -21, 24, 8, 4); g.fill(); g.fillRect(-1.5, -27, 3, 7);
      g.fillStyle = 'rgba(180,200,255,.09)'; g.beginPath(); g.ellipse(0, -27, 70, 5, 0, 0, TAU); g.fill(); // rozmyty wirnik
      const spin = 70 * Math.cos(t * 19);
      g.strokeStyle = 'rgba(210,220,250,.7)'; g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(-spin, -27); g.lineTo(spin, -27); g.stroke();
      g.fillStyle = '#8d88ad'; dot(g, 0, -27, 2.4);
      g.fillStyle = 'rgba(180,200,255,.12)'; dot(g, -79, -13, 13); // wirnik ogonowy
      const c = Math.cos(t * 27) * 12, q = Math.sin(t * 27) * 12;
      g.lineWidth = 1.4; g.beginPath(); g.moveTo(-79 - c, -13 - q); g.lineTo(-79 + c, -13 + q); g.stroke();
      g.fillStyle = '#c9c4e6'; dot(g, -79, -13, 2);
      glow(g, '255,60,60', -81, -26, 10, Math.sin(t * 6) > 0.3 ? 1 : 0.15);
      glow(g, '90,255,170', 36, 9, 6, 0.9);
      glow(g, '225,238,255', 21, 16, 13, 0.95); // reflektor
      g.restore();

      for (const win of s.windows) {
        const on = Math.sin(t * win.f + win.p) > 0.2;
        g.fillStyle = on ? `rgba(${win.c},.95)` : '#070512'; g.fillRect(win.x, win.y, 3.5 * u, 4.5 * u);
      }
      for (const b of s.beacons) glow(g, '255,50,70', b.x, b.y, 8 * u, 0.25 + 0.75 * Math.max(0, Math.sin(t * 2 + b.p)));

      // woda: odbicie w paskach, kazdy lekko przesuniety
      const step = 3, deep = shore - hz;
      for (let y = 0; y < deep; y += step) {
        const k = y / deep;
        g.globalAlpha = 1 - k * 0.45;
        g.drawImage(s.mirror, 0, y, w, step, Math.sin(y * 0.23 - t * 1.7) * (1 + k * 7) * u, hz + y, w, step);
      }
      g.globalAlpha = 1;
      g.fillStyle = gradient(g, 0, h * 0.3, 0, h, [[0, 'rgba(3,3,11,0)'], [0.4, 'rgba(3,3,11,.2)'], [1, 'rgba(3,3,11,.48)']]);
      g.fillRect(0, h * 0.3, w, h * 0.7);

    },
  };

  // --- Granat: prawie czarny granat i spokojnie falujaca powierzchnia z punktow ---
  const ocean = {
    init: (w, h) => ({
      // miekka okragla kropka, rysowana raz i potem tylko kopiowana
      dot: layer(32, 32, (g) => {
        const f = g.createRadialGradient(16, 16, 0, 16, 16, 16);
        f.addColorStop(0, 'rgba(95,145,245,1)'); f.addColorStop(0.45, 'rgba(74,127,240,.85)'); f.addColorStop(1, 'rgba(74,127,240,0)');
        g.fillStyle = f; g.fillRect(0, 0, 32, 32);
      }),
      sky: layer(w, h, (g) => {
        g.fillStyle = gradient(g, 0, 0, 0, h, [[0, '#010206'], [1, '#02040b']]);
        g.fillRect(0, 0, w, h);
      }),
    }),
    draw(g, w, h, t, dt, s) {
      g.drawImage(s.sky, 0, 0);
      const rows = 34, cols = 90;
      for (let r = 0; r < rows; r++) {
        const z = r / (rows - 1), near = z * z; // 0 = horyzont, 1 = przy widzu
        const far = Math.min(1, z / 0.6), fade = far * far * (3 - 2 * far); // w oddali kropki plynnie gasna
        const base = h * (0.47 + 0.58 * near), span = w * (1.05 + 1.25 * near), amp = h * (0.008 + 0.06 * near);
        for (let c = 0; c <= cols; c++) {
          const u = c / cols - 0.5;
          const wave = Math.sin(u * 9 + t * 0.55 + z * 5) * 0.6 + Math.sin(u * 17 - t * 0.35 + z * 11) * 0.4;
          const alpha = fade * (0.25 + 0.5 * z) * (0.65 + 0.35 * wave) * Math.min(1, (0.5 - Math.abs(u)) * 6 + 0.25); // i przy bokach
          const d = 2 + 3.4 * near, x = w / 2 + u * span - d / 2, y = base + wave * amp - d / 2;
          if (alpha < 0.03 || x < -d || x > w || y > h) continue; // poza ekranem albo niewidoczne: nie rysuj
          g.globalAlpha = alpha;
          g.drawImage(s.dot, x, y, d, d);
        }
      }
      g.globalAlpha = 1;
    },
  };

  // --- Zachod: wielkie slonce, gory i klucz ptakow ---
  const ridge = (g, w, h, base, rough, color) => {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, h);
    const a = rnd(0, TAU), b = rnd(0, TAU);
    for (let x = 0; x <= w + 8; x += 8) {
      const u = x / w;
      g.lineTo(x, h * (base - rough * (0.6 * Math.abs(Math.sin(u * 5 + a)) + 0.3 * Math.abs(Math.sin(u * 13 + b)) + 0.1 * Math.sin(u * 47))));
    }
    g.lineTo(w, h); g.fill();
  };
  const sunset = {
    init: (w, h) => ({
      sky: layer(w, h, (g) => {
        g.fillStyle = gradient(g, 0, 0, 0, h * 0.8, [[0, '#1b0a2e'], [0.4, '#6a2150'], [0.72, '#e0563a'], [1, '#ffb457']]);
        g.fillRect(0, 0, w, h);
        const x = w * 0.5, y = h * 0.66, r = Math.min(w, h) * 0.19;
        glow(g, '255,190,100', x, y, r * 3.2, 0.7);
        g.fillStyle = gradient(g, x, y - r, x, y + r, [[0, '#fff1b8'], [1, '#ff7a3d']]);
        dot(g, x, y, r);
      }),
      land: layer(w, h, (g) => {
        ridge(g, w, h, 0.84, 0.17, '#6b2440');
        ridge(g, w, h, 0.91, 0.14, '#3a1230');
        ridge(g, w, h, 0.99, 0.11, '#14060f');
      }),
      clouds: list(7, () => ({ x: Math.random() * w, y: rnd(0.1, 0.55) * h, rx: rnd(0.1, 0.25) * w, v: rnd(4, 14) })),
      birds: list(9, (i) => ({ dx: -Math.ceil(i / 2) * 30 + rnd(-6, 6), dy: Math.ceil(i / 2) * (i % 2 ? 15 : -15) + rnd(-5, 5), p: rnd(0, TAU) })),
    }),
    draw(g, w, h, t, dt, s) {
      g.drawImage(s.sky, 0, 0);
      for (const c of s.clouds) {
        c.x += c.v * dt; if (c.x - c.rx > w) c.x = -c.rx;
        g.save(); g.translate(c.x, c.y); g.scale(1, 0.09); glow(g, '255,150,110', 0, 0, c.rx, 0.55); g.restore();
      }
      const bx = ((t * 34 + w * 0.3) % (w + 500)) - 150, by = h * 0.28 + Math.sin(t * 0.22) * h * 0.06;
      g.strokeStyle = '#1b0716'; g.lineWidth = 2.2; g.lineCap = 'round';
      for (const b of s.birds) {
        const x = bx + b.dx, y = by + b.dy, flap = Math.sin(t * 5 + b.p) * 6;
        g.beginPath(); g.moveTo(x - 10, y - flap); g.quadraticCurveTo(x - 4, y - 3, x, y); g.quadraticCurveTo(x + 4, y - 3, x + 10, y - flap); g.stroke();
      }
      g.drawImage(s.land, 0, 0);
    },
  };

  // --- Swietliki: czern i mrugajace swiatelka ---
  const amoled = {
    init: (w, h) => ({
      flies: list((w * h) / 24000, () => ({ x: Math.random() * w, y: Math.random() * h, a: rnd(0, TAU), v: rnd(10, 30), f: rnd(0.5, 1.4), p: rnd(0, TAU), r: rnd(9, 20) })),
    }),
    draw(g, w, h, t, dt, s) {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      for (const f of s.flies) {
        f.a += rnd(-1.6, 1.6) * dt * 2;
        f.x = (f.x + Math.cos(f.a) * f.v * dt + w) % w;
        f.y += Math.sin(f.a) * f.v * dt * 0.6;
        if (f.y < 0 || f.y > h) f.a = -f.a;
        const lit = Math.pow(Math.max(0, Math.sin(t * f.f + f.p)), 1.5);
        glow(g, '190,255,80', f.x, f.y, f.r * (0.7 + lit * 0.6), 0.12 + lit * 0.88);
        g.fillStyle = `rgba(240,255,190,${0.25 + lit * 0.75})`; dot(g, f.x, f.y, 1.5);
      }
    },
  };

  const scenes = { stars, neon, ocean, sunset, amoled };
  self.smScenes = { scenes, layer };
})();
