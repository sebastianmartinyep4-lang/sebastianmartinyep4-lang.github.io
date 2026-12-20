// Fichas de Servicios: al tocar una tarjeta se abre su ficha (qué incluye y botón a WhatsApp).
// Talleres trae un registro de correo que se guarda en la hoja de Google de AMON.
(function () {
  // Formulario de Google "Talleres AMON - Registro" (cuenta de AMON). Las respuestas caen en la hoja
  // "Talleres AMON - Registros". Ver E:\AMON\PORTAFOLIO WEB\TALLERES\LEEME.md.
  const REGISTRO_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScLp9fDgS43hv96C1dBHkPW0HQEE7BjB9EAxMNJ33hnypWwnA/formResponse';
  const CAMPO_CORREO = 'entry.2012004721';

  const ficha = document.getElementById('ficha');
  if (!ficha) return;
  const hojas = ficha.querySelectorAll('.ficha__hoja');
  let origen = null;

  // Cada ficha tiene su enlace para mandarlo por WhatsApp (ej. .../#sesiones).
  // "videos" y "talleres" ya son secciones de la página, por eso su enlace es distinto.
  const HASH = { sesiones: 'sesiones', fotografia: 'fotografia', videos: 'videos-marcas', talleres: 'talleres-info', marca: 'para-marcas' };
  const nombreDeHash = h => Object.keys(HASH).find(n => '#' + HASH[n] === h);
  const base = () => location.pathname + location.search;
  const tarjetaDe = n => document.querySelector(`.servicio[data-ficha="${n}"]`);

  function mostrar(nombre, tarjeta) {
    hojas.forEach(h => {
      const activa = h.dataset.ficha === nombre;
      h.hidden = !activa;
      h.querySelector('.ficha__titulo').id = activa ? 'fichaTitulo' : '';
    });
    ficha.style.setProperty('--c', getComputedStyle(tarjeta).getPropertyValue('--c'));
    if (!ficha.open) ficha.showModal();
    ficha.scrollTop = 0;
    document.documentElement.classList.add('ficha-abierta');
  }

  function abrir(nombre, tarjeta) {
    origen = tarjeta;
    // Se agrega una entrada al historial: el botón atrás del celular cierra la ficha
    if (location.hash !== '#' + HASH[nombre]) history.pushState({ ficha: nombre }, '', base() + '#' + HASH[nombre]);
    mostrar(nombre, tarjeta);
  }

  function cerrar() {
    if (!ficha.open) return;
    if (history.state && history.state.ficha) history.back(); // popstate la cierra
    else { history.replaceState(null, '', base()); ficha.close(); }
  }

  window.addEventListener('popstate', () => {
    const n = nombreDeHash(location.hash);
    if (n && tarjetaDe(n)) mostrar(n, tarjetaDe(n)); // adelante: vuelve a abrir
    else if (ficha.open) ficha.close();
  });

  ficha.addEventListener('close', () => {
    document.documentElement.classList.remove('ficha-abierta');
    if (origen) origen.focus({ preventScroll: true });
  });
  // Esc: cerrar por el mismo camino para que el historial quede limpio
  ficha.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
  ficha.querySelector('.ficha__cerrar').addEventListener('click', cerrar);
  // Tocar fuera de la hoja también cierra
  ficha.addEventListener('click', e => { if (e.target === ficha) cerrar(); });

  // Si alguien entra con el enlace de una ficha, se abre sola. Se deja la página limpia debajo
  // en el historial para que "atrás" cierre la ficha en vez de salir del sitio.
  const alEntrar = nombreDeHash(location.hash);
  if (alEntrar && tarjetaDe(alEntrar)) {
    history.replaceState(null, '', base());
    abrir(alEntrar, tarjetaDe(alEntrar));
  }

  document.querySelectorAll('.servicio[data-ficha]').forEach(t => {
    t.addEventListener('click', () => abrir(t.dataset.ficha, t));
    t.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(t.dataset.ficha, t); }
    });
  });

  // Botones de otras partes (ej. "Reserva tu sesión" de la portada) que abren una ficha
  document.querySelectorAll('[data-abre-ficha]').forEach(b => b.addEventListener('click', e => {
    const tarjeta = document.querySelector(`.servicio[data-ficha="${b.dataset.abreFicha}"]`);
    if (!tarjeta) return;
    e.preventDefault();
    abrir(b.dataset.abreFicha, tarjeta);
  }));

  // Desde la ficha de Talleres: cerrar y bajar al bloque de Talleres (ahí está el registro)
  ficha.querySelectorAll('[data-ir-talleres]').forEach(a => a.addEventListener('click', e => {
    const destino = document.getElementById('talleres');
    if (!destino) return;
    e.preventDefault();
    origen = null;
    // Se cambia la entrada de la ficha por #talleres (sin history.back, que podría devolver el scroll)
    history.replaceState(null, '', base() + '#talleres');
    ficha.close();
    destino.scrollIntoView({ block: 'start' });
    document.getElementById('registroCorreo')?.focus({ preventScroll: true });
  }));

  // ---- Registro de correo para Talleres (bloque #talleres, después de Sobre mí) ----
  const form = document.getElementById('registroTalleres');
  if (!form) return;
  const campo = form.querySelector('#registroCorreo');
  const estado = form.querySelector('#registroEstado');
  const boton = form.querySelector('button[type="submit"]');
  const valido = c => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c);

  function avisar(texto, tipo) {
    estado.textContent = texto;
    estado.dataset.tipo = tipo || '';
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const correo = campo.value.trim().toLowerCase();
    if (form.sitio_web.value) return; // trampa para robots
    if (!valido(correo)) { avisar('Revisa tu correo, parece que falta algo.', 'error'); campo.focus(); return; }

    // Mientras la hoja de Google no esté conectada, el registro llega por WhatsApp.
    if (!REGISTRO_URL) {
      const texto = encodeURIComponent(`Hola AMON, quiero que me avises de los próximos talleres. Mi correo es ${correo}`);
      window.open(`https://wa.me/593999453495?text=${texto}`, '_blank', 'noopener');
      avisar('Listo. Envía el mensaje de WhatsApp y quedas en la lista.', 'ok');
      return;
    }

    boton.disabled = true;
    avisar('Guardando…');
    try {
      const datos = new URLSearchParams({ [CAMPO_CORREO]: correo });
      // no-cors: Google Forms no devuelve cabeceras CORS; la respuesta llega igual.
      await fetch(REGISTRO_URL, { method: 'POST', mode: 'no-cors', body: datos });
      form.classList.add('registro--listo');
      avisar('¡Estás dentro! Te escribo apenas abra la próxima fecha.', 'ok');
      campo.value = '';
    } catch (err) {
      avisar('No se pudo guardar. Revisa tu internet e intenta otra vez.', 'error');
    } finally {
      boton.disabled = false;
    }
  });
})();
