// Textura LED del inicio: cuadrícula de puntos que se encienden con manchas de luz en movimiento.
// Referencia: "11_3.mp4" (Branding AMON) y pantalla de puntos neón. Colores de la línea revista: Caribbean y Sinopia sobre Vanilla.
(function () {
  const lienzo = document.getElementById('ledFondo');
  if (!lienzo) return;
  const ctx = lienzo.getContext('2d');
  const quieto = location.search.includes('quieto');

  // ---- Ruido suave (value noise 2D) ----
  const P = new Uint8Array(512);
  const base = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [base[i], base[j]] = [base[j], base[i]]; }
  for (let i = 0; i < 512; i++) P[i] = base[i & 255];
  const rnd = new Float32Array(256).map(() => Math.random());
  const suav = t => t * t * (3 - 2 * t);
  function ruido(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const a = rnd[P[(P[xi & 255] + yi) & 255]], b = rnd[P[(P[(xi + 1) & 255] + yi) & 255]];
    const c = rnd[P[(P[xi & 255] + yi + 1) & 255]], d = rnd[P[(P[(xi + 1) & 255] + yi + 1) & 255]];
    const u = suav(xf), v = suav(yf);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }

  // ---- Puntos con brillo (sprites) en lima y cian ----
  const colores = document.documentElement.classList.contains('verde')
    ? [[30, 77, 53], [170, 57, 13]]   // bosque y óxido (paleta verde)
    : [[92, 13, 16], [170, 57, 13]];  // vino y óxido (paleta Office)
  const NIV = 12, TAM = 32;
  const sprites = colores.map(([r, g, b]) => Array.from({ length: NIV }, (_, n) => {
    const c = document.createElement('canvas'); c.width = c.height = TAM;
    const x = c.getContext('2d'), k = (n + 1) / NIV, h = TAM / 2;
    const gr = x.createRadialGradient(h, h, 0, h, h, h);
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`);
    gr.addColorStop(0.42 + 0.1 * k, `rgba(${r},${g},${b},${0.85 * k + 0.15})`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr; x.beginPath(); x.arc(h, h, h, 0, Math.PI * 2); x.fill();
    return c;
  }));

  let ancho, alto, paso, cols, filas, dpr;
  function medir() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    ancho = lienzo.clientWidth; alto = lienzo.clientHeight;
    lienzo.width = Math.round(ancho * dpr); lienzo.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paso = ancho < 640 ? 11 : 14;
    cols = Math.ceil(ancho / paso) + 1; filas = Math.ceil(alto / paso) + 1;
  }

  function dibujar(t) {
    ctx.clearRect(0, 0, ancho, alto);
    const esc = ancho < 640 ? 0.09 : 0.065;
    const cx = cols / 2, cy = filas / 2;
    for (let j = 0; j < filas; j++) {
      for (let i = 0; i < cols; i++) {
        const x = i * paso, y = j * paso;
        // Dos capas de ruido que fluyen en direcciones distintas
        let n = ruido(i * esc + t * 0.18, j * esc + t * 0.11) * 0.65
              + ruido(i * esc * 2.1 - t * 0.16, j * esc * 2.1 + t * 0.07) * 0.35;
        let v = Math.min(1, Math.max(0, (n - 0.42) / 0.33));
        // Viñeta: más suave en los bordes de arriba
        const dx = (i - cx) / cx, dy = (j - cy) / cy;
        v *= 1 - Math.min(1, (dx * dx * 0.35 + dy * dy * 0.25));
        // Punto apagado (la rejilla LED siempre se nota un poco)
        ctx.globalAlpha = 0.09;
        ctx.drawImage(sprites[0][0], x - 3, y - 3, 6, 6);
        if (v < 0.04) continue;
        const nivel = Math.min(NIV - 1, Math.floor(v * NIV));
        const tono = ruido(i * 0.03 + 50, j * 0.03 + t * 0.05) > 0.62 ? 1 : 0;
        const r = paso * (0.32 + v * 0.48);
        ctx.globalAlpha = 0.35 + v * 0.65;
        ctx.drawImage(sprites[tono][nivel], x - r, y - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  // El lienzo es fijo, así que "visible" siempre era verdadero y se redibujaba toda la visita.
  // Ahora se congela cuando un panel opaco (Trabajo, Servicios, Comunidad, Contacto) tapa la pantalla
  // o cuando están abiertos el visor de fotos o la ficha de servicio: no se ve y en celular trababa todo.
  const tapa = new Map();
  const io = new IntersectionObserver(es => es.forEach(e => tapa.set(e.target, e.intersectionRect.height)),
    { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  document.querySelectorAll('.trabajo, .servicios, .autoridad, .contacto').forEach(s => io.observe(s));
  const visor = document.getElementById('visor');
  const html = document.documentElement;
  const congelado = () => (visor && !visor.hidden) || html.classList.contains('ficha-abierta')
    || [...tapa.values()].some(h => h >= window.innerHeight * 0.85);

  let visible = true, ultimo = 0, t = Math.random() * 100;
  function cuadro(ms) {
    if (visible && ms - ultimo > 33 && !congelado()) { // ~30 fps
      t += quieto ? 0 : (ms - ultimo > 200 ? 0.033 : (ms - ultimo) / 1000);
      ultimo = ms;
      dibujar(t);
    }
    requestAnimationFrame(cuadro);
  }

  medir();
  dibujar(t);
  window.addEventListener('resize', () => { medir(); dibujar(t); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(lienzo);
  if (!quieto) requestAnimationFrame(cuadro);
})();
