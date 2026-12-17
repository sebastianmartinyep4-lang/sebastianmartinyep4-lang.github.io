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

  function abrir(nombre, tarjeta) {
    origen = tarjeta;
    hojas.forEach(h => {
      const activa = h.dataset.ficha === nombre;
      h.hidden = !activa;
      h.querySelector('.ficha__titulo').id = activa ? 'fichaTitulo' : '';
    });
    ficha.style.setProperty('--c', getComputedStyle(tarjeta).getPropertyValue('--c'));
    ficha.showModal();
    document.documentElement.classList.add('ficha-abierta');
  }
  function cerrar() { ficha.close(); }

  ficha.addEventListener('close', () => {
    document.documentElement.classList.remove('ficha-abierta');
    if (origen) origen.focus({ preventScroll: true });
  });
  ficha.querySelector('.ficha__cerrar').addEventListener('click', cerrar);
  // Tocar fuera de la hoja también cierra
  ficha.addEventListener('click', e => { if (e.target === ficha) cerrar(); });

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
    cerrar();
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
