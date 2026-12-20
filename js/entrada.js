// Pantalla de entrada (2026-12-20): al abrir el sitio el cliente elige AMON, EVENTOS SOCIALES o SOY UNA MARCA
// y cae directo en lo que quiere cotizar. Fondo: rejilla de puntos que crecen y brillan alrededor del cursor
// (o del dedo en celular) y vuelven suavemente cuando se aleja.
// No sale si se entra con un enlace a una sección (#servicios, #sesiones...), con ?directo, o si ya eligió en esta visita.
// ?entrada la fuerza (para probar).
(function () {
  const raiz = document.documentElement;
  const entrada = document.getElementById('entrada');
  if (!entrada) return;
  if (!raiz.classList.contains('entrada-abierta')) { entrada.remove(); return; }

  const quieto = location.search.includes('quieto');

  /* ---------- Rejilla de puntos ---------- */
  const lienzo = entrada.querySelector('.entrada__puntos');
  const ctx = lienzo.getContext('2d');
  let ancho = 0, alto = 0, paso = 24, puntos = [], vivo = true;
  // Puntero: donde está y si está encima. "fantasma" pasea solo hasta que la persona toca o mueve el mouse.
  const puntero = { x: -9999, y: -9999, activo: false };
  let fantasma = !quieto, t0 = performance.now();

  function medir() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ancho = entrada.clientWidth; alto = entrada.clientHeight;
    lienzo.width = Math.round(ancho * dpr); lienzo.height = Math.round(alto * dpr);
    lienzo.style.width = ancho + 'px'; lienzo.style.height = alto + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paso = ancho < 640 ? 20 : 26;
    const cols = Math.ceil(ancho / paso) + 1, filas = Math.ceil(alto / paso) + 1;
    const offX = (ancho - (cols - 1) * paso) / 2, offY = (alto - (filas - 1) * paso) / 2;
    puntos = [];
    for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) puntos.push({ x: offX + i * paso, y: offY + j * paso, v: 0 });
  }

  function dibujar(ahora) {
    if (!vivo) return;
    // El fantasma dibuja una curva lenta (lissajous) para que la pantalla no se vea muerta en el celular
    let px = puntero.x, py = puntero.y, hay = puntero.activo;
    if (fantasma) {
      const t = (ahora - t0) / 1000;
      px = ancho * (0.5 + 0.34 * Math.sin(t * 0.55));
      py = alto * (0.5 + 0.3 * Math.sin(t * 0.8 + 1.2));
      hay = true;
    }
    const alcance = ancho < 640 ? 120 : 170;
    const a2 = alcance * alcance;
    ctx.clearRect(0, 0, ancho, alto);
    for (let k = 0; k < puntos.length; k++) {
      const p = puntos[k];
      let meta = 0;
      if (hay) {
        const dx = p.x - px, dy = p.y - py, d2 = dx * dx + dy * dy;
        if (d2 < a2) { const f = 1 - Math.sqrt(d2) / alcance; meta = f * f * (3 - 2 * f); }
      }
      // Sube rápido, baja despacio: así "vuelve suavemente" cuando el dedo se va
      p.v += (meta - p.v) * (meta > p.v ? 0.22 : 0.06);
      if (p.v < 0.002) p.v = 0;
      const v = p.v;
      const r = 1.1 + v * 3.6;
      if (v > 0.25) { // halo
        ctx.fillStyle = `rgba(254, 198, 1, ${(v - 0.25) * 0.22})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.6, 0, 6.2832); ctx.fill();
      }
      // De crema apagado a amarillo AMON
      const g = Math.round(246 - 48 * v), b = Math.round(211 - 210 * v);
      ctx.fillStyle = `rgba(${Math.round(251 + 3 * v)}, ${g}, ${b}, ${0.16 + v * 0.84})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.fill();
    }
    if (!quieto) requestAnimationFrame(dibujar);
  }

  const mover = (x, y) => { fantasma = false; puntero.x = x; puntero.y = y; puntero.activo = true; };
  const soltar = () => { puntero.activo = false; };
  entrada.addEventListener('pointermove', e => mover(e.clientX, e.clientY));
  entrada.addEventListener('pointerdown', e => mover(e.clientX, e.clientY));
  entrada.addEventListener('pointerleave', soltar);
  entrada.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') soltar(); });
  // En celular el navegador corta los pointer events cuando el dedo arrastra: touchmove sigue al dedo igual
  entrada.addEventListener('touchmove', e => { const t = e.touches[0]; if (t) mover(t.clientX, t.clientY); }, { passive: true });
  entrada.addEventListener('touchend', soltar, { passive: true });
  entrada.addEventListener('touchcancel', soltar, { passive: true });
  window.addEventListener('resize', medir);

  medir();
  requestAnimationFrame(dibujar);

  /* ---------- Opciones ---------- */
  const elegir = (nombre) => {
    const filtro = Array.from(document.querySelectorAll('#filtros .filtro')).find(b => b.textContent.trim() === nombre);
    if (filtro) filtro.click();
  };
  const abrirFicha = (nombre, plan) => {
    document.getElementById('servicios')?.scrollIntoView({ behavior: 'instant', block: 'start' });
    const tarjeta = document.querySelector(`.servicio[data-ficha="${nombre}"]`);
    if (!tarjeta) return;
    tarjeta.click();
    // Al cerrar la ficha se vuelve a la pantalla de entrada (no se queda en la página anterior)
    if (plan) { // en celular los planes van uno debajo del otro: se baja directo al que le interesa
      const p = Array.from(document.querySelectorAll(`.ficha__hoja[data-ficha="${nombre}"] .plan`))
        .find(a => a.querySelector('.plan__nombre')?.textContent.trim() === plan);
      p?.scrollIntoView({ behavior: 'instant', block: 'nearest' });
    }
  };
  const destinos = {
    // AMON: sesiones de fotos o video publicitario con su imagen → página amon.html
    amon: () => { location.href = './amon.html'; },
    // Solo eventos sociales → ficha Fotografía, plan Eventos sociales
    eventos: () => { location.href = './eventos.html'; },
    // Producción audiovisual sin la imagen de AMON, estrategia, menús, webs, asesoría → ficha 05
    marca: () => { location.href = './marca.html'; },
  };

  // La entrada NO se quita antes de ir a la página nueva: si se quitara, por un momento
  // se vería el portafolio viejo que está debajo (lo que AMON vio y pidió corregir).
  function cerrar(destino) {
    const ir = () => (destinos[destino] || destinos.amon)();
    if (quieto) ir(); else setTimeout(ir, 380); // tiempo para que se vea el relleno líquido
  }

  // El botón se llena de líquido (.opcion--llena) mientras la pantalla se va
  entrada.querySelectorAll('[data-destino]').forEach(b => b.addEventListener('click', () => { b.classList.add('opcion--llena'); cerrar(b.dataset.destino); }));
  // Esc: entra al portafolio normal
  document.addEventListener('keydown', function esc(e) {
    if (e.key === 'Escape' && document.getElementById('entrada')) { document.removeEventListener('keydown', esc); cerrar('amon'); }
  });
})();
