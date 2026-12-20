// Portafolio EL AMON · prueba v1
// Las animaciones salen siempre (muchas PC con Windows tienen "efectos de animación" apagado y se perdía todo).
// Con "reducir movimiento" activo solo se frena el giro automático de la espiral. ?quieto apaga todo (para pruebas).
const reducir = location.search.includes('quieto');
const suave = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const colores = ['var(--lima)', 'var(--rosa)', 'var(--amarillo)', 'var(--cian)'];
const coloresHex = document.documentElement.classList.contains('verde')
  ? ['#FEC601', '#AA390D', '#8FA36B', '#FFFCE8', '#2E6B4A']
  : ['#FEC601', '#AA390D', '#5C6E54', '#FFFCE8', '#7A1A1C'];
const hayGsap = typeof gsap !== 'undefined';
if (hayGsap) gsap.registerPlugin(ScrollTrigger);

fetch('./assets/fotos.json')
  .then(r => r.json())
  .then(iniciar)
  .catch(err => console.error('No se pudo leer fotos.json', err));

function iniciar(categorias) {
  const nombres = { 'xv-anos': 'XV Años' };
  categorias.forEach((c, i) => { c.color = coloresHex[i % coloresHex.length]; if (nombres[c.id]) c.categoria = nombres[c.id]; });
  armarEspiral(categorias);
  armarGaleria(categorias);
  // Fondo de Comunidad: la misma foto de lucha de siempre (ya no está en la selección de Deporte)
  document.getElementById('autoridadFondo').style.backgroundImage = 'url(./assets/img/deporte/01-dsc7135.webp)';
  animarTextos();
}

/* ---------- Espiral 3D del inicio ---------- */
function armarEspiral(categorias) {
  const giro = document.getElementById('espiral');
  const fotos = [];
  // Mezcla: 3 primeras de cada categoría, intercaladas
  for (let n = 0; n < 3; n++) categorias.forEach(c => { if (c.fotos[n]) fotos.push({ ...c.fotos[n], cat: c }); });
  const total = fotos.length;
  const radio = window.innerWidth < 640 ? 260 : 460;
  const paso = 360 / Math.min(total, 10);
  fotos.forEach((f, i) => {
    const t = document.createElement('div');
    t.className = 'tarjeta3d';
    t.style.backgroundImage = `url(${f.mini})`;
    t.style.setProperty('--c', colores[i % colores.length]);
    const y = (i - total / 2) * (window.innerWidth < 640 ? 34 : 52);
    t.style.transform = `rotateY(${i * paso}deg) translateZ(${radio}px) translateY(${y}px)`;
    t.dataset.cat = f.cat.categoria;
    t.dataset.color = f.cat.color;
    t.dataset.angulo = i * paso;
    giro.appendChild(t);
  });
  giro.style.transform = 'rotateX(-8deg)';

  const nombre = document.getElementById('categoriaActiva');
  const punto = document.getElementById('puntoActivo');
  const tarjetas = [...giro.children];
  let angulo = 0, extra = 0, ultimaCat = '';

  function marcarActiva() {
    // La tarjeta más de frente es la que tiene el ángulo más cercano a -angulo
    let mejor = tarjetas[0], max = -2;
    tarjetas.forEach(t => {
      const frente = Math.cos((+t.dataset.angulo + angulo) * Math.PI / 180);
      if (frente > max) { max = frente; mejor = t; }
    });
    if (mejor.dataset.cat !== ultimaCat) {
      ultimaCat = mejor.dataset.cat;
      nombre.textContent = ultimaCat;
      punto.style.background = mejor.dataset.color;
    }
  }

  const heroEl = document.querySelector('.hero');
  const espiralEl = document.querySelector('.espiral');
  if (reducir) { espiralEl.style.setProperty('--aparece', 1); marcarActiva(); return; }
  armarGuino();

  // Avance del inicio: 0 arriba, 1 cuando termina la zona fija. Las fotos aparecen girando detrás de AMON.
  const avanceHero = () => {
    const largo = Math.max(1, heroEl.offsetHeight - window.innerHeight);
    return Math.min(1, Math.max(0, window.scrollY / largo));
  };

  // Arrastre con el dedo o el mouse
  let arrastrando = false, x0 = 0;
  const hero = document.querySelector('.hero');
  hero.addEventListener('pointerdown', e => { arrastrando = true; x0 = e.clientX; });
  window.addEventListener('pointerup', () => { arrastrando = false; });
  window.addEventListener('pointermove', e => {
    if (!arrastrando) return;
    extra += (e.clientX - x0) * 0.25; x0 = e.clientX;
  });

  // La espiral solo gira mientras la portada está a la vista. Antes seguía moviendo 27 tarjetas 3D
  // 60 veces por segundo durante toda la visita, y en celular eso trababa la galería.
  let enVista = true, girando = true;
  new IntersectionObserver(([e]) => {
    enVista = e.isIntersecting;
    if (enVista && !girando) { girando = true; requestAnimationFrame(cuadro); }
  }).observe(heroEl);

  function cuadro() {
    if (!enVista) { girando = false; return; }
    angulo -= suave ? 0.08 : 0.12;
    const p = avanceHero();
    const aparece = 1 - Math.pow(1 - Math.min(1, p * 1.4), 3);
    espiralEl.style.setProperty('--aparece', aparece.toFixed(3));
    const scrollGiro = window.scrollY * 0.3;
    const a = angulo + extra - scrollGiro;
    giro.style.transform = `rotateX(-8deg) rotateY(${a}deg)`;
    const guardado = angulo; angulo = a; marcarActiva(); angulo = guardado;
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
}

/* ---------- El gato del logo guiña cuando se hace scroll ---------- */
function armarGuino() {
  const logo = document.getElementById('heroLogo');
  if (!logo) return;
  let cerrado = false, ultimoY = window.scrollY;
  const guinar = () => {
    if (cerrado) return;
    cerrado = true; logo.classList.add('guino');
    setTimeout(() => { logo.classList.remove('guino'); setTimeout(() => { cerrado = false; }, 250); }, 380);
  };
  window.addEventListener('scroll', () => {
    if (Math.abs(window.scrollY - ultimoY) > 40) { ultimoY = window.scrollY; guinar(); }
  }, { passive: true });
  setTimeout(guinar, 1600); // un guiño de bienvenida
}

/* ---------- El gato del pie guiña una vez al aparecer y al pasar el mouse o tocarlo ---------- */
(function () {
  const gato = document.getElementById('pieLogo');
  if (!gato || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const guinar = () => { gato.classList.add('guino'); setTimeout(() => gato.classList.remove('guino'), 380); };
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { setTimeout(guinar, 500); o.disconnect(); } }, { threshold: 0.8 }).observe(gato);
  gato.addEventListener('mouseenter', guinar);
  gato.addEventListener('touchstart', guinar, { passive: true });
})();

const ICONOS = {
  corazon: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>',
  comentario: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M20.7 16.6A9 9 0 1 0 17 20.3L21.5 21.5z"/></svg>',
  enviar: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M22 3 9.2 10.1M22 3l-6.6 18-4.2-8.5L2.6 8.3z"/></svg>',
  guardar: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M19 21 12 16 5 21V3h14z"/></svg>'
};

// Fotos del carrusel: en celular nunca baja la de 1600 px (solo la de 600 o la de 1000).
// Antes el celular bajaba y decodificaba la foto grande de cada tarjeta (unas 40 fotos, ~5 MB,
// ~70 megapíxeles en memoria) al pasar por las categorías y la página se colgaba.
function imgSrcset(f) {
  if (!f.media) return `sizes="${Math.round(640 * f.ancho / f.alto)}px" srcset="${f.mini} 600w, ${f.src} ${f.ancho}w"`;
  const lado = Math.max(f.ancho, f.alto);
  const w = n => Math.round(f.ancho * Math.min(1, n / lado));
  const movil = window.innerWidth <= 640;
  const alto = movil ? Math.min(window.innerHeight * 0.58, window.innerWidth * 1.22) : Math.min(window.innerHeight * 0.64, 640);
  const ancho = Math.min(Math.round(alto * f.ancho / f.alto), Math.round(window.innerWidth * 0.82));
  const lista = [`${f.mini} ${w(600)}w`, `${f.media} ${w(1000)}w`];
  if (!movil) lista.push(`${f.src} ${f.ancho}w`);
  return `sizes="${ancho}px" srcset="${lista.join(', ')}"`;
}

/* ---------- Trabajo: carrusel deslizable con vidrio líquido ---------- */
function armarGaleria(categorias) {
  const filtros = document.getElementById('filtros');
  const pista = document.getElementById('galeria');
  const carrusel = document.getElementById('carrusel');
  const ambiente = document.getElementById('trabajoAmbiente');
  const cuenta = document.getElementById('carruselCuenta');
  const progreso = document.getElementById('carruselProgreso');
  const todo = { categoria: 'Todo', id: 'todo', color: '#FEC601', fotos: [] };
  // "Todo": primero los famosos (Retratos 1 y 2), luego 2 fotos por categoría.
  // En Retratos esas 2 son la chica de vestido blanco y el retrato de calle.
  // Antes que todo, 2 fotos de Sesiones (lo que AMON más quiere vender).
  // Cada categoría tiene 4 fotos elegidas (2026-12-17).
  const enTodo = c => c.id === 'retratos'
    ? { famosos: c.fotos.slice(0, 2), resto: c.fotos.slice(2, 4) }
    : c.id === 'sesiones' ? { famosos: [], resto: [] } : { famosos: [], resto: c.fotos.slice(0, 2) };
  const sumar = (c, f) => todo.fotos.push({ ...f, color: c.color, cat: c.categoria });
  categorias.filter(c => c.id === 'sesiones').forEach(c => c.fotos.slice(0, 2).forEach(f => sumar(c, f)));
  categorias.forEach(c => enTodo(c).famosos.forEach(f => sumar(c, f)));
  categorias.forEach(c => enTodo(c).resto.forEach(f => sumar(c, f)));
  const lista = [todo, ...categorias];
  let actual = 0, fotos = [];

  lista.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'filtro';
    b.role = 'tab';
    b.textContent = c.categoria;
    b.style.setProperty('--c', c.color);
    b.setAttribute('aria-selected', i === 0);
    b.addEventListener('click', () => {
      filtros.querySelectorAll('.filtro').forEach(x => x.setAttribute('aria-selected', x === b));
      mostrar(c);
    });
    filtros.appendChild(b);
  });

  function marcar(i) {
    actual = Math.max(0, Math.min(fotos.length - 1, i));
    fotos.forEach((el, n) => el.classList.toggle('activa', n === actual));
    cuenta.textContent = `${actual + 1} / ${fotos.length}`;
    progreso.style.width = `${((actual + 1) / fotos.length) * 100}%`;
    const el = fotos[actual];
    if (el) { ambiente.style.backgroundImage = `url(${el.dataset.mini})`; progreso.style.background = el.dataset.color; }
  }

  function irA(i, suaveScroll = true) {
    const el = fotos[Math.max(0, Math.min(fotos.length - 1, i))];
    if (!el) return;
    carrusel.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - carrusel.clientWidth / 2, behavior: suaveScroll ? 'smooth' : 'auto' });
  }

  function mostrar(c) {
    pista.innerHTML = '';
    c.fotos.forEach((f, i) => {
      const fig = document.createElement('figure');
      fig.className = 'foto';
      const color = f.color || c.color;
      fig.style.setProperty('--c', color);
      fig.dataset.mini = f.mini; fig.dataset.color = color;
      const cat = f.cat || c.categoria;
      const etiqueta = cat.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '');
      fig.classList.add('vidrio-liquido');
      fig.innerHTML = `
        <header class="ig__cabecera">
          <span class="ig__avatar"><img src="./assets/img/perfil/amon-${(i % 5) + 1}.jpg" alt=""></span>
          <span class="ig__quien"><strong>amoon.ec</strong><small>Riobamba, Ecuador</small></span>
          <span class="ig__mas" aria-hidden="true">•••</span>
        </header>
        <div class="ig__media">
          <img src="${f.media || f.mini}" ${imgSrcset(f)} loading="lazy" decoding="async" alt="Foto de ${cat} por EL AMON" width="${f.ancho}" height="${f.alto}" draggable="false">
          <span class="ig__corazon" aria-hidden="true">${ICONOS.corazon}</span>
        </div>
        <div class="ig__acciones">
          <button class="ig__boton ig__like" aria-label="Me gusta">${ICONOS.corazon}</button>
          <span class="ig__icono" aria-hidden="true">${ICONOS.comentario}</span>
          <span class="ig__icono" aria-hidden="true">${ICONOS.enviar}</span>
          <span class="ig__icono ig__guardar" aria-hidden="true">${ICONOS.guardar}</span>
        </div>
        <figcaption class="ig__texto"><strong>amoon.ec</strong> ${cat} por EL AMON 📸 <span class="ig__tags">#${etiqueta} #Riobamba #ElAmon</span></figcaption>`;
      const darLike = () => {
        fig.classList.add('ig--like');
        const cor = fig.querySelector('.ig__corazon');
        cor.classList.remove('late'); void cor.offsetWidth; cor.classList.add('late');
      };
      fig.querySelector('.ig__like').addEventListener('click', e => { e.stopPropagation(); fig.classList.toggle('ig--like'); });
      fig.querySelector('.ig__media').addEventListener('dblclick', e => { e.stopPropagation(); darLike(); });
      fig.querySelector('.ig__media').addEventListener('click', () => {
        if (movido) return;
        // Un solo toque abre la foto; si no estaba al centro, el carrusel la centra detrás del visor
        if (!fig.classList.contains('activa')) irA(fotos.indexOf(fig));
        abrirVisor(f.src);
      });
      pista.appendChild(fig);
    });
    fotos = [...pista.children];
    carrusel.scrollLeft = 0;
    marcar(0);
    requestAnimationFrame(() => irA(0, false));
    if (hayGsap && !reducir) {
      gsap.from(fotos.slice(0, 4), { x: 120, opacity: 0, duration: .8, stagger: .08, ease: 'power3.out', clearProps: 'transform,opacity' });
    }
    if (hayGsap) ScrollTrigger.refresh();
  }

  // Foto activa = la más cercana al centro
  let espera;
  carrusel.addEventListener('scroll', () => {
    cancelAnimationFrame(espera);
    espera = requestAnimationFrame(() => {
      const centro = carrusel.scrollLeft + carrusel.clientWidth / 2;
      let mejor = 0, dist = Infinity;
      fotos.forEach((el, n) => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - centro); if (d < dist) { dist = d; mejor = n; } });
      if (mejor !== actual) marcar(mejor);
    });
  }, { passive: true });

  document.getElementById('carruselAtras').addEventListener('click', () => irA(actual - 1));
  document.getElementById('carruselAdelante').addEventListener('click', () => irA(actual + 1));
  carrusel.tabIndex = 0;
  carrusel.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); irA(actual + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); irA(actual - 1); }
  });

  // Arrastrar con el mouse en computadora (en el celular se desliza con el dedo)
  let abajo = false, x0 = 0, s0 = 0, movido = false;
  carrusel.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    abajo = true; movido = false; x0 = e.clientX; s0 = carrusel.scrollLeft;
  });
  window.addEventListener('pointermove', e => {
    if (!abajo) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 5) { movido = true; carrusel.classList.add('arrastrando'); }
    carrusel.scrollLeft = s0 - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!abajo) return;
    abajo = false; carrusel.classList.remove('arrastrando');
    if (movido) { irA(actual); setTimeout(() => { movido = false; }, 50); }
  });

  mostrar(todo);
}
/* ---------- Visor ---------- */
const visor = document.getElementById('visor');
const visorImg = document.getElementById('visorImg');
visorImg.decoding = 'async';
function abrirVisor(src) { visorImg.src = src; visor.hidden = false; }
// Al cerrar se suelta la foto grande para liberar memoria del celular
function cerrarVisor() { if (visor.hidden) return; visor.hidden = true; visorImg.removeAttribute('src'); }
visor.addEventListener('click', e => { if (e.target !== visorImg) cerrarVisor(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarVisor(); });
// En iPhone, :active (el "hundido" al tocar) solo funciona si hay un escucha de toque
document.addEventListener('touchstart', () => {}, { passive: true });

/* ---------- Textos cinéticos y números ---------- */
function animarTextos() {
  // Frase palabra por palabra
  const frase = document.getElementById('fraseTexto');
  frase.innerHTML = frase.innerHTML.replace(/(<em>.*?<\/em>|[^\s<]+)/g, '<span class="palabra">$1</span>');
  const palabras = frase.querySelectorAll('.palabra');
  const numeros = document.querySelectorAll('.vidrio__num');
  const ponerNumero = (el, v) => { el.textContent = el.dataset.dec ? v.toFixed(1).replace('.', ',') : Math.round(v); };

  if (!hayGsap || reducir) {
    palabras.forEach(p => p.style.opacity = 1);
    numeros.forEach(el => ponerNumero(el, +el.dataset.num));
    return;
  }

  gsap.from('.hero__pre, .hero__activa', { y: 20, opacity: 0, duration: .8, delay: .7, stagger: .1 });
  gsap.from('.menu', { y: -40, opacity: 0, duration: .8, delay: .4 });
  gsap.from('.hero__yo', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', delay: .1, clearProps: 'transform,opacity' });
  gsap.from('#heroLogo', { scale: 0, rotate: -40, duration: .9, ease: 'back.out(2)', delay: .8, clearProps: 'transform' });

  gsap.to(palabras, { opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: frase, start: 'top 80%', end: 'bottom 40%', scrub: true } });

  document.querySelectorAll('.gigante').forEach(g => {
    gsap.from(g, { xPercent: -12, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: g, start: 'top 85%' } });
  });

  // El número real ya viene escrito en el HTML. La cuenta desde 0 solo empieza cuando la animación
  // de verdad corre (primer cuadro); si no corre, se queda el número real.
  numeros.forEach(el => {
    if (el.getBoundingClientRect().top < window.innerHeight) return; // ya visible al cargar: no se toca
    const o = { v: 0 };
    gsap.to(o, { v: +el.dataset.num, duration: 1.6, ease: 'power2.out',
      onUpdate: () => ponerNumero(el, o.v), onComplete: () => ponerNumero(el, +el.dataset.num),
      scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  gsap.from('.vidrio', { y: 60, opacity: 0, stagger: .1, duration: .8, scrollTrigger: { trigger: '.vidrios', start: 'top 85%' } });
  gsap.to('#autoridadFondo', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.autoridad', scrub: true } });
  gsap.from('.servicio', { y: 80, rotate: () => gsap.utils.random(-6, 6), opacity: 0, stagger: .12, duration: .8, ease: 'back.out(1.6)',
    scrollTrigger: { trigger: '.servicios__lista', start: 'top 85%' } });
  gsap.from('.sobre__foto', { y: 140, scale: .8, opacity: 0, stagger: .15, duration: 1, ease: 'back.out(1.4)', clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '.sobre__fotos', start: 'top 80%' } });
  gsap.from('.sobre__texto p', { y: 30, opacity: 0, stagger: .1, duration: .8, ease: 'power3.out',
    scrollTrigger: { trigger: '.sobre__texto', start: 'top 80%' } });
  gsap.from('.video', { y: 90, rotate: () => gsap.utils.random(-5, 5), opacity: 0, stagger: .15, duration: .9, ease: 'back.out(1.5)',
    scrollTrigger: { trigger: '.videos__lista', start: 'top 85%' } });
  gsap.from('.contacto__titulo span', { yPercent: 100, opacity: 0, stagger: .12, duration: 1, ease: 'expo.out',
    scrollTrigger: { trigger: '.contacto', start: 'top 70%' } });
}
