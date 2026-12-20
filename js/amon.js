// Páginas AMON, Eventos y Marca (2026-12-20): galería (assets/fotos.json, categorías en data-cats) junto a los precios.
(function () {
  const galeria = document.getElementById('galeria');
  const cuenta = document.getElementById('galeriaCuenta');
  const visor = document.getElementById('visor');
  const visorImg = document.getElementById('visorImg');
  let fotos = [];

  // Retratos primero, luego Sesiones
  fetch('./assets/fotos.json')
    .then(r => r.json())
    .then(cats => {
      // data-cats="retratos,sesiones:1" → categorías en orden; ":N" limita cuántas fotos
      (galeria.dataset.cats || 'retratos').split(',').forEach(parte => {
        const [id, n] = parte.trim().split(':');
        const c = cats.find(x => x.id === id);
        if (c) fotos.push(...(n ? c.fotos.slice(0, +n) : c.fotos));
      });
      fotos.forEach((f, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'galeria__foto';
        b.setAttribute('aria-label', `Ver foto ${i + 1} de ${fotos.length}`);
        const img = document.createElement('img');
        img.src = f.media || f.src;
        img.alt = `Foto hecha por AMON, ${i + 1}`;
        img.loading = i < 2 ? 'eager' : 'lazy';
        // Cada foto con su proporción real (vertical u horizontal), sin recortes
        if (f.ancho && f.alto) b.style.setProperty('--r', `${f.ancho} / ${f.alto}`);
        img.addEventListener('load', () => b.style.setProperty('--r', `${img.naturalWidth} / ${img.naturalHeight}`), { once: true });
        b.appendChild(img);
        b.addEventListener('click', () => abrir(f));
        galeria.appendChild(b);
      });
      marcar();
    })
    .catch(err => console.error('No se pudo leer fotos.json', err));

  // Flechas y contador
  const paso = () => (galeria.firstElementChild?.offsetWidth || 300) + 12;
  const actual = () => Math.round(galeria.scrollLeft / paso());
  function marcar() { if (fotos.length) cuenta.textContent = `${Math.min(actual() + 1, fotos.length)} / ${fotos.length}`; }
  document.getElementById('galeriaAtras').addEventListener('click', () => galeria.scrollBy({ left: -paso(), behavior: 'smooth' }));
  document.getElementById('galeriaAdelante').addEventListener('click', () => galeria.scrollBy({ left: paso(), behavior: 'smooth' }));
  galeria.addEventListener('scroll', marcar, { passive: true });
  galeria.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') galeria.scrollBy({ left: paso(), behavior: 'smooth' });
    if (e.key === 'ArrowLeft') galeria.scrollBy({ left: -paso(), behavior: 'smooth' });
  });

  // Ver más retratos: todas las fotos (assets/retratos.json) en una grilla
  const todas = document.getElementById('todas');
  const grilla = document.getElementById('todasGrilla');
  let todasFotos = null;
  fetch(document.getElementById('verMas').dataset.lista || './assets/retratos.json').then(r => r.json()).then(l => {
    todasFotos = l;
    document.getElementById('verMasN').textContent = `(${l.length})`;
  }).catch(() => {});
  document.getElementById('verMas').addEventListener('click', () => {
    if (todasFotos && !grilla.childElementCount) todasFotos.forEach((f, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Ver foto ${i + 1} de ${todasFotos.length}`);
      const img = document.createElement('img');
      img.src = f.media || f.mini || f.src;
      img.alt = `Foto hecha por AMON, ${i + 1}`;
      b.dataset.r = f.ancho && f.alto ? f.ancho / f.alto : 2 / 3;
      img.addEventListener('load', () => { b.dataset.r = img.naturalWidth / img.naturalHeight; acomodar(); }, { once: true });
      b.appendChild(img);
      b.addEventListener('click', () => abrir(f));
      grilla.appendChild(b);
    });
    requestAnimationFrame(acomodar);
    todas.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    document.getElementById('todasCerrar').focus();
  });
  // Bento grid que respeta la proporción de cada foto: las horizontales ocupan 2 columnas,
  // las verticales 1, y la altura sale de la proporción real (sin recortar)
  const FILA = 4, ESPACIO = 10;
  function acomodar() {
    if (todas.hidden && !grilla.childElementCount) return;
    const cols = getComputedStyle(grilla).gridTemplateColumns.split(' ').length;
    const ancho = (grilla.clientWidth - ESPACIO * (cols - 1)) / cols;
    [...grilla.children].forEach(b => {
      const r = +b.dataset.r || 2 / 3;
      let span = 1;
      if (r > 1.05) span = Math.min(2, cols);
      const alto = (ancho * span + ESPACIO * (span - 1)) / r;
      b.style.gridColumn = `span ${span}`;
      b.style.height = `${alto}px`;
      b.style.gridRow = `span ${Math.ceil((alto + ESPACIO) / FILA)}`;
    });
  }
  window.addEventListener('resize', () => { if (!todas.hidden) acomodar(); });
  function cerrarTodas() { todas.hidden = true; document.documentElement.style.overflow = ''; }
  document.getElementById('todasCerrar').addEventListener('click', cerrarTodas);
  document.getElementById('todasReservar').addEventListener('click', e => { e.preventDefault(); cerrarTodas(); document.querySelector('.sesiones__precios').scrollIntoView({ behavior: 'smooth' }); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && visor.hidden && !todas.hidden) cerrarTodas(); });

  // Visor: un toque abre la foto grande
  function abrir(f) { visorImg.src = f.src; visor.hidden = false; document.getElementById('visorCerrar').focus(); }
  function cerrar() { visor.hidden = true; visorImg.removeAttribute('src'); }
  document.getElementById('visorCerrar').addEventListener('click', cerrar);
  visor.addEventListener('click', e => { if (e.target === visor) cerrar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !visor.hidden) cerrar(); });

  // Las opciones se llenan de líquido al tocarlas antes de ir a su destino
  document.querySelectorAll('.opcion').forEach(o => o.addEventListener('click', e => {
    if (o.classList.contains('opcion--llena')) return;
    e.preventDefault();
    o.classList.add('opcion--llena');
    setTimeout(() => {
      const href = o.getAttribute('href');
      if (href.startsWith('#')) { document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' }); setTimeout(() => o.classList.remove('opcion--llena'), 900); }
      else location.href = href;
    }, 420);
  }));

  // Marcas: al tocar un logo se abre su video en grande
  const visorVideo = document.getElementById('visorVideo');
  if (visorVideo) {
    const tag = document.getElementById('visorVideoTag');
    const cerrarVideo = () => { tag.pause(); tag.removeAttribute('src'); tag.load(); visorVideo.hidden = true; };
    document.querySelectorAll('.marca[data-video]').forEach(m => m.addEventListener('click', () => {
      tag.poster = m.dataset.poster || '';
      tag.src = m.dataset.video;
      document.getElementById('visorVideoTitulo').textContent = m.dataset.titulo || '';
      visorVideo.hidden = false;
      tag.play().catch(() => {});
      document.getElementById('visorVideoCerrar').focus();
    }));
    document.getElementById('visorVideoCerrar').addEventListener('click', cerrarVideo);
    visorVideo.addEventListener('click', e => { if (e.target === visorVideo) cerrarVideo(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !visorVideo.hidden) cerrarVideo(); });
  }

  // Bastidor en 3D: gira siguiendo el dedo o el mouse
  const bastidor = document.querySelector('.bastidor__escena');
  if (bastidor) {
    const caja = bastidor.querySelector('.bastidor__caja');
    let volver;
    const mover = (x, y) => {
      const r = bastidor.getBoundingClientRect();
      const nx = (x - r.left) / r.width - .5, ny = (y - r.top) / r.height - .5;
      bastidor.parentElement.classList.add('bastidor--manual');
      caja.style.transform = `rotateX(${(-ny * 30).toFixed(1)}deg) rotateY(${(nx * 80).toFixed(1)}deg)`;
      clearTimeout(volver);
      volver = setTimeout(() => { bastidor.parentElement.classList.remove('bastidor--manual'); caja.style.transform = ''; }, 2500);
    };
    bastidor.addEventListener('pointermove', e => mover(e.clientX, e.clientY));
    bastidor.addEventListener('pointerdown', e => mover(e.clientX, e.clientY));
  }

  // Formulario corto de cotización: arma un mensaje ordenado y abre WhatsApp
  const formCotizar = document.getElementById('formCotizar');
  if (formCotizar) {
    const hoy = new Date(); hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
    formCotizar.fecha.min = hoy.toISOString().slice(0, 10);
    formCotizar.addEventListener('input', () => { document.getElementById('cotizarError').hidden = true; });
    formCotizar.addEventListener('submit', e => {
      e.preventDefault();
      const f = formCotizar, error = document.getElementById('cotizarError');
      const nombre = f.nombre.value.trim(), servicio = f.servicio.value;
      if (!nombre || !servicio) { error.hidden = false; (nombre ? f.servicio : f.nombre).focus(); return; }
      error.hidden = true;
      let fecha = 'Por definir';
      if (f.fecha.value) {
        const [a, m, d] = f.fecha.value.split('-').map(Number);
        fecha = new Date(a, m - 1, d).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      }
      const lineas = [
        `Hola AMON, soy ${nombre}. Quiero cotizar (${f.dataset.pagina}):`,
        `• Servicio: ${servicio}`,
        `• Fecha: ${fecha}`,
        `• Presupuesto: ${f.presupuesto.value || 'Por definir'}`
      ];
      if (f.detalle.value.trim()) lineas.push(`• Detalles: ${f.detalle.value.trim()}`);
      window.open('https://wa.me/593999453495?text=' + encodeURIComponent(lineas.join('\n')), '_blank', 'noopener');
    });
  }
})();
