// Watek zywego tla: rysuje scene i jej rozjasniona kopie pod przyciski okna. Sterowany z mod/scenes.js.
importScripts('/mod/scene-draw.js');
const { scenes } = self.smScenes;
let canvas, g, capCanvas, capG, id = null, size, scene, state, raf, last = 0, due = 0, t = 0, dirty = true, paused = false, still = false;

const paintCap = () => {
  const { cap, w } = size, k = canvas.width / w;
  const copy = () => capG.drawImage(canvas, canvas.width - cap.cssWidth * k, 0, cap.cssWidth * k, cap.cssHeight * k, 0, 0, cap.width, cap.height);
  capG.globalCompositeOperation = 'source-over'; capG.globalAlpha = 1; copy();
  capG.globalCompositeOperation = 'lighter'; copy(); // 2x
  capG.globalAlpha = 0.1; copy(); // 2,1x
};
const loop = (now) => {
  raf = requestAnimationFrame(loop);
  if (now < due) return; // gwiazdy 44 klatki, reszta 30 (tlo nie potrzebuje wiecej)
  due = Math.max(due + 1000 / (id === 'stars' ? 44 : 30), now); // srednio rowno przy kazdym odswiezaniu ekranu
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!dirty && (paused || still)) return;
  dirty = false;
  t += dt;
  scene.draw(g, size.w, size.h, t, dt, state);
  paintCap();
};

onmessage = ({ data }) => {
  if (data.canvas) {
    canvas = data.canvas; capCanvas = data.capCanvas;
    g = canvas.getContext('2d'); capG = capCanvas.getContext('2d');
    return;
  }
  if ('paused' in data) { paused = data.paused; still = data.still; return; }
  if (data.redraw) { dirty = true; return; }
  cancelAnimationFrame(raf);
  id = data.scene; scene = scenes[id];
  if (!scene || !canvas) return;
  size = data;
  canvas.width = Math.round(data.w * data.scale); canvas.height = Math.round(data.h * data.scale);
  capCanvas.width = data.cap.width; capCanvas.height = data.cap.height;
  g.setTransform(data.scale, 0, 0, data.scale, 0, 0);
  state = scene.init(data.w, data.h); // warstwy sceny liczone w jednostkach CSS
  dirty = true;
  raf = requestAnimationFrame(loop);
};
