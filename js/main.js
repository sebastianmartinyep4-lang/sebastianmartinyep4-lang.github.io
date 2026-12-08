// Portafolio EL AMON · prueba v1
// Las animaciones salen siempre (muchas PC con Windows tienen "efectos de animación" apagado y se perdía todo).
// Con "reducir movimiento" activo solo se frena el giro automático de la espiral. ?quieto apaga todo (para pruebas).
const reducir = location.search.includes('quieto');
const suave = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const colores = ['var(--lima)', 'var(--rosa)', 'var(--amarillo)', 'var(--cian)'];
const coloresHex = ['#C6F432', '#FF3D8B', '#FFD23F', '#3EC6E0', '#E2A23B'];
const hayGsap = typeof gsap !== 'undefined';
if (hayGsap) gsap.registerPlugin(ScrollTrigger);

fetch('./assets/fotos.json')
  .then(r => r.json())
  .then(iniciar)
  .catch(err => console.error('No se pudo leer fotos.json', err));

function iniciar(categorias) {
  categorias.forEach((c, i) => { c.color = coloresHex[i % coloresHex.length]; });
  armarEspiral(categorias);
  armarGaleria(categorias);
  armarMazo(categorias);
  const fondo = categorias.find(c => c.id === 'deporte') || categorias[0];
  document.getElementById('autoridadFondo').style.backgroundImage = `url(${fondo.fotos[0].src})`;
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

  if (reducir) { marcarActiva(); return; }

  // Arrastre con el dedo o el mouse
  let arrastrando = false, x0 = 0;
  const hero = document.querySelector('.hero');
  hero.addEventListener('pointerdown', e => { arrastrando = true; x0 = e.clientX; });
  window.addEventListener('pointerup', () => { arrastrando = false; });
  window.addEventListener('pointermove', e => {
    if (!arrastrando) return;
    extra += (e.clientX - x0) * 0.25; x0 = e.clientX;
  });

  function cuadro() {
    angulo -= suave ? 0.08 : 0.12;
    const scrollGiro = window.scrollY * 0.15;
    const a = angulo + extra - scrollGiro;
    giro.style.transform = `rotateX(-8deg) rotateY(${a}deg) translateY(${-window.scrollY * 0.2}px)`;
    const guardado = angulo; angulo = a; marcarActiva(); angulo = guardado;
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
}

/* ---------- Galería con filtros ---------- */
function armarGaleria(categorias) {
  const filtros = document.getElementById('filtros');
  const galeria = document.getElementById('galeria');
  const todo = { categoria: 'Todo', id: 'todo', color: '#C6F432', fotos: [] };
  categorias.forEach(c => c.fotos.slice(0, 2).forEach(f => todo.fotos.push({ ...f, color: c.color })));
  const lista = [todo, ...categorias];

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

  function mostrar(c) {
    galeria.innerHTML = '';
    c.fotos.forEach(f => {
      const fig = document.createElement('figure');
      fig.className = 'foto';
      fig.style.setProperty('--c', f.color || c.color);
      const img = document.createElement('img');
      img.src = f.mini; img.loading = 'lazy'; img.alt = `Foto de ${c.categoria} por EL AMON`;
      img.width = f.ancho; img.height = f.alto;
      fig.appendChild(img);
      fig.addEventListener('click', () => abrirVisor(f.src));
      galeria.appendChild(fig);
    });
    if (hayGsap && !reducir) {
      gsap.from(galeria.children, { y: 60, opacity: 0, rotate: () => gsap.utils.random(-4, 4), duration: .7, stagger: .05, ease: 'power3.out' });
    }
    if (hayGsap) ScrollTrigger.refresh();
  }
  mostrar(todo);
}

/* ---------- Visor ---------- */
const visor = document.getElementById('visor');
function abrirVisor(src) { document.getElementById('visorImg').src = src; visor.hidden = false; }
visor.addEventListener('click', e => { if (e.target !== document.getElementById('visorImg')) visor.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') visor.hidden = true; });

/* ---------- Tarjetas apiladas ---------- */
function armarMazo(categorias) {
  const mazo = document.getElementById('mazo');
  const cartas = categorias.map((c, i) => {
    const d = document.createElement('div');
    d.className = 'carta';
    d.style.backgroundImage = `url(${c.fotos[0].src})`;
    d.innerHTML = `<span class="carta__etiqueta" style="--c:${c.color}">${c.categoria}</span>`;
    mazo.appendChild(d);
    return d;
  });
  if (!hayGsap) return;
  if (reducir) {
    cartas.forEach((d, i) => gsap.set(d, { rotate: (i - 2) * 5, x: (i - 2) * 18 }));
    return;
  }
  cartas.forEach((d, i) => gsap.set(d, { rotate: (i - 2) * 3, y: i * -6 }));
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#apiladas', start: 'top top', end: 'bottom bottom', scrub: 1 } });
  cartas.slice().reverse().forEach((d, i) => {
    if (i === cartas.length - 1) return;
    const lado = i % 2 ? 1 : -1;
    tl.to(d, { x: lado * window.innerWidth * 0.55, y: -80, rotate: lado * 24, duration: 1, ease: 'power2.in' }, i * 0.8);
  });
}

/* ---------- Textos cinéticos y números ---------- */
function animarTextos() {
  // Frase palabra por palabra
  const frase = document.getElementById('fraseTexto');
  frase.innerHTML = frase.innerHTML.replace(/(<em>.*?<\/em>|[^\s<]+)/g, '<span class="palabra">$1</span>');
  const palabras = frase.querySelectorAll('.palabra');
  const numeros = document.querySelectorAll('.vidrio__num');
  const ponerNumero = (el, v) => { el.textContent = el.dataset.dec ? v.toFixed(1) : Math.round(v); };

  if (!hayGsap || reducir) {
    palabras.forEach(p => p.style.opacity = 1);
    numeros.forEach(el => ponerNumero(el, +el.dataset.num));
    return;
  }

  gsap.from('.hero__titulo .linea', { yPercent: 110, opacity: 0, duration: 1.1, stagger: .12, ease: 'expo.out', delay: .2 });
  gsap.from('.hero__pre, .hero__activa', { y: 20, opacity: 0, duration: .8, delay: .7, stagger: .1 });
  gsap.from('.menu', { y: -40, opacity: 0, duration: .8, delay: .4 });

  gsap.to(palabras, { opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: frase, start: 'top 80%', end: 'bottom 40%', scrub: true } });

  document.querySelectorAll('.gigante').forEach(g => {
    gsap.from(g, { xPercent: -12, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: g, start: 'top 85%' } });
  });

  numeros.forEach(el => {
    const o = { v: 0 };
    gsap.to(o, { v: +el.dataset.num, duration: 1.6, ease: 'power2.out',
      onUpdate: () => ponerNumero(el, o.v), scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  gsap.from('.vidrio', { y: 60, opacity: 0, stagger: .1, duration: .8, scrollTrigger: { trigger: '.vidrios', start: 'top 85%' } });
  gsap.to('#autoridadFondo', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.autoridad', scrub: true } });
  gsap.from('.servicio', { y: 80, rotate: () => gsap.utils.random(-6, 6), opacity: 0, stagger: .12, duration: .8, ease: 'back.out(1.6)',
    scrollTrigger: { trigger: '.servicios__lista', start: 'top 85%' } });
  gsap.from('.contacto__titulo span', { yPercent: 100, opacity: 0, stagger: .12, duration: 1, ease: 'expo.out',
    scrollTrigger: { trigger: '.contacto', start: 'top 70%' } });
}
