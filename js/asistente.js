// Asistente de cotización: botón flotante que abre un chat guiado.
// Pregunta qué quiere el cliente, calcula un precio aproximado con las tarifas de AMON
// y abre WhatsApp con el pedido ya escrito. Precios en E:\AMON\PRECIOS AMON.md (todos + IVA).
(function () {
  const WA = 'https://wa.me/593999453495?text=';
  const VIATICOS = 'Fuera de Riobamba, el transporte y los viáticos se cubren aparte.';

  // ---- Armar la interfaz ----
  const boton = document.createElement('button');
  boton.className = 'asis__boton';
  boton.type = 'button';
  boton.setAttribute('aria-expanded', 'false');
  boton.setAttribute('aria-controls', 'asistente');
  boton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg><span>Cotiza</span>';

  const panel = document.createElement('section');
  panel.className = 'asis';
  panel.id = 'asistente';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Asistente de cotización de AMON');
  panel.innerHTML = `
    <header class="asis__cabecera">
      <img src="./assets/img/perfil/amon-1.jpg" alt="" class="asis__foto">
      <div><strong>Asistente de AMON</strong><small>Cotiza en un minuto</small></div>
      <button type="button" class="asis__reiniciar" aria-label="Empezar de nuevo" title="Empezar de nuevo">↺</button>
      <button type="button" class="asis__cerrar" aria-label="Cerrar">×</button>
    </header>
    <div class="asis__chat" aria-live="polite"></div>
    <div class="asis__respuestas"></div>`;
  document.body.append(boton, panel);

  const chat = panel.querySelector('.asis__chat');
  const zona = panel.querySelector('.asis__respuestas');
  let datos = {};

  function abrir() {
    panel.hidden = false;
    boton.setAttribute('aria-expanded', 'true');
    boton.classList.add('asis__boton--abierto');
    if (!chat.children.length) empezar();
  }
  function cerrar() {
    panel.hidden = true;
    boton.setAttribute('aria-expanded', 'false');
    boton.classList.remove('asis__boton--abierto');
    boton.focus();
  }
  boton.addEventListener('click', () => (panel.hidden ? abrir() : cerrar()));
  panel.querySelector('.asis__cerrar').addEventListener('click', cerrar);
  panel.querySelector('.asis__reiniciar').addEventListener('click', empezar);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) cerrar(); });
  // Cualquier enlace con data-asistente abre el chat
  document.querySelectorAll('[data-asistente]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); abrir(); }));

  // ---- Piezas del chat ----
  function burbuja(texto, quien) {
    const p = document.createElement('p');
    p.className = `asis__msj asis__msj--${quien}`;
    p.innerHTML = texto;
    chat.append(p);
    // Mensajes largos (el resumen) se muestran desde arriba; los cortos, al fondo como en un chat
    chat.scrollTop = p.offsetHeight > chat.clientHeight * 0.5 ? p.offsetTop - chat.offsetTop - 8 : chat.scrollHeight;
  }
  const bot = t => burbuja(t, 'bot');
  const yo = t => burbuja(t.replace(/[<>&]/g, ''), 'yo');

  function opciones(lista) {
    zona.innerHTML = '';
    lista.forEach(([texto, accion]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'asis__opcion';
      b.textContent = texto;
      b.addEventListener('click', () => { yo(texto); zona.innerHTML = ''; setTimeout(accion, 280); });
      zona.append(b);
    });
    zona.querySelector('button')?.focus({ preventScroll: true });
  }

  function pedir(placeholder, tipo, accion, opcional) {
    zona.innerHTML = '';
    const f = document.createElement('form');
    f.className = 'asis__form';
    f.innerHTML = `<input class="asis__campo" type="${tipo}" ${tipo === 'number' ? 'min="1" max="200" inputmode="numeric"' : 'maxlength="60"'} placeholder="${placeholder}" ${opcional ? '' : 'required'} aria-label="${placeholder}">
      <button class="asis__enviar" type="submit">→</button>`;
    f.addEventListener('submit', e => {
      e.preventDefault();
      const v = f.querySelector('input').value.trim();
      if (!v && !opcional) return;
      if (tipo === 'number' && !(+v >= 1)) return;
      yo(v || 'Saltar'); zona.innerHTML = '';
      setTimeout(() => accion(v), 280);
    });
    zona.append(f);
    f.querySelector('input').focus({ preventScroll: true });
  }

  // ---- Conversación ----
  function empezar() {
    chat.innerHTML = ''; zona.innerHTML = ''; datos = {};
    bot('¡Hola! 👋 Soy el asistente de <strong>AMON</strong>. Te ayudo a cotizar en un minuto.');
    setTimeout(() => {
      bot('¿Qué te gustaría cotizar?');
      opciones([
        ['🎬 Videos para mi marca', videos],
        ['📸 Sesión de fotos', sesion],
        ['🍽️ Fotos de mi menú', alimentos],
        ['📦 Fotos de producto o evento', otros],
        ['🎤 Talleres', talleres]
      ]);
    }, 350);
  }

  function videos() {
    datos.servicio = 'Videos para marcas';
    bot('Los videos salen en mi TikTok e Instagram, con mención a tu negocio y un carrusel de fotos. ¿Qué plan te interesa?');
    opciones([
      ['1 video · $95', () => { datos.plan = 'Video suelto'; datos.precio = 95; negocio(); }],
      ['3 videos · $260', () => { datos.plan = 'Pack 3 videos'; datos.precio = 260; negocio(); }],
      ['Embajador · 5 videos al mes · $475', () => { datos.plan = 'Embajador (5 videos al mes)'; datos.precio = 475; datos.mensual = true; negocio(); }],
      ['No sé, ayúdame a elegir', () => {
        bot('Si quieres probar, empieza con <strong>1 video</strong>. Si quieres que te vean seguido, el <strong>pack de 3</strong>. Y si quieres presencia todo el mes con historias y una colaboración, <strong>Embajador</strong>.');
        setTimeout(videos, 400);
      }]
    ]);
  }
  function negocio() {
    bot('¿Cómo se llama tu negocio?');
    pedir('Nombre del negocio', 'text', v => { datos.negocio = v; lugar(); });
  }

  function sesion() {
    datos.servicio = 'Sesión de fotos';
    bot('Puede ser personal, en pareja o de marca personal, con cambio de ropa incluido. ¿Qué paquete te interesa?');
    opciones([
      ['Básica · 12 fotos · $80', () => { datos.plan = 'Básica (12 fotos)'; datos.precio = 80; personas(); }],
      ['Estándar · 20 fotos + cuadro A4 · $115', () => { datos.plan = 'Estándar (20 fotos + A4 con bastidor)'; datos.precio = 115; personas(); }],
      ['Plus · 40 fotos + cuadro + cajita · $160', () => { datos.plan = 'Plus (40 fotos + A4 + cajita con 20 fotos)'; datos.precio = 160; personas(); }]
    ]);
  }
  function personas() {
    bot('¿Cuántas personas salen en la sesión?');
    opciones([
      ['Solo yo', () => { datos.personas = 1; locacion(); }],
      ['2 (pareja)', () => { datos.personas = 2; locacion(); }],
      ['3 o 4', () => { datos.personas = '3 o 4'; locacion(); }],
      ['Más de 4', () => {
        bot('¿Cuántas personas en total?');
        pedir('Número de personas', 'number', v => {
          datos.personas = +v;
          if (+v > 4) { datos.extra = (+v - 4) * 10; bot(`Por ser grupo, se suman $10 por cada persona desde la quinta: <strong>+$${datos.extra}</strong>.`); }
          locacion();
        });
      }]
    ]);
  }
  function locacion() {
    bot('¿Dónde te gustaría la sesión?');
    opciones([
      ['Exterior', () => { datos.locacion = 'Exterior'; lugar(); }],
      ['Interior', () => { datos.locacion = 'Interior'; lugar(); }],
      ['Estudio', () => { datos.locacion = 'Estudio'; lugar(); }],
      ['Aún no sé', () => { datos.locacion = 'Por definir'; lugar(); }]
    ]);
  }

  function alimentos() {
    datos.servicio = 'Fotografía de alimentos';
    bot('¿Cuántos platos tiene tu menú?');
    pedir('Número de platos', 'number', v => {
      const n = +v;
      datos.plan = `${n} ${n === 1 ? 'plato' : 'platos'}`;
      datos.precio = n > 12 ? n * 9 : 100;
      bot(n > 12 ? `Con más de 12 platos se cobra $9 por plato: ${n} × $9.` : 'Hasta 12 platos el precio es fijo.');
      negocio();
    });
  }

  function otros() {
    datos.servicio = 'Fotografía';
    bot('¿Qué necesitas fotografiar?');
    const sig = t => () => { datos.plan = t; detalle(); };
    opciones([
      ['Producto', sig('Producto')],
      ['Evento deportivo', sig('Evento deportivo')],
      ['Certamen', sig('Certamen')],
      ['Retratos', sig('Retratos')]
    ]);
  }
  function detalle() {
    bot('Cuéntame en pocas palabras qué tienes en mente y para qué fecha (puedes saltarlo).');
    pedir('Ej: 20 productos para mi tienda, en enero', 'text', v => { datos.detalle = v; lugar(); }, true);
  }

  function talleres() {
    bot('Los talleres abren <strong>muy pronto</strong>: vas a aprender a tener presencia, ganar confianza y saber comunicar.');
    setTimeout(() => {
      bot('Déjame tu correo en la ficha de Talleres y te aviso primero.');
      opciones([
        ['Ir a dejar mi correo', () => { cerrar(); document.querySelector('.servicio[data-ficha="talleres"]')?.click(); }],
        ['Cotizar otra cosa', empezar]
      ]);
    }, 350);
  }

  function lugar() {
    bot('¿El trabajo es en Riobamba?');
    opciones([
      ['Sí, en Riobamba', () => { datos.ciudad = 'Riobamba'; nombre(); }],
      ['No, en otra ciudad', () => {
        bot('¿En qué ciudad?');
        pedir('Ciudad', 'text', v => { datos.ciudad = v; datos.fuera = true; nombre(); });
      }]
    ]);
  }
  function nombre() {
    bot('Último paso: ¿cómo te llamas?');
    pedir('Tu nombre', 'text', v => { datos.nombre = v; resumen(); });
  }

  function resumen() {
    const total = datos.precio != null ? datos.precio + (datos.extra || 0) : null;
    const lineas = [
      `<strong>${datos.servicio}</strong>`,
      datos.plan && `Plan: ${datos.plan}`,
      datos.negocio && `Negocio: ${datos.negocio}`,
      datos.personas && `Personas: ${datos.personas}`,
      datos.locacion && `Lugar: ${datos.locacion}`,
      datos.detalle && `Detalle: ${datos.detalle}`,
      `Ciudad: ${datos.ciudad}`
    ].filter(Boolean);
    const precio = total != null
      ? `<span class="asis__total">$${total} ${datos.mensual ? 'al mes ' : ''}+ IVA</span>`
      : '<span class="asis__total asis__total--texto">Te cotizo por WhatsApp</span>';
    bot(`Listo, ${esc(datos.nombre)}. Este es tu pedido:<span class="asis__resumen">${lineas.map(esc2).join('<br>')}</span>${precio}${datos.fuera ? `<small>${VIATICOS}</small>` : ''}`);

    const texto = [
      `Hola AMON, soy ${datos.nombre}. Quiero cotizar:`,
      `• Servicio: ${datos.servicio}`,
      datos.plan && `• Plan: ${datos.plan}`,
      datos.negocio && `• Negocio: ${datos.negocio}`,
      datos.personas && `• Personas: ${datos.personas}`,
      datos.locacion && `• Lugar: ${datos.locacion}`,
      datos.detalle && `• Detalle: ${datos.detalle}`,
      `• Ciudad: ${datos.ciudad}`,
      total != null ? `• Precio de la web: $${total}${datos.mensual ? ' al mes' : ''} + IVA` : null
    ].filter(Boolean).join('\n');

    zona.innerHTML = '';
    const a = document.createElement('a');
    a.className = 'asis__whatsapp';
    a.href = WA + encodeURIComponent(texto);
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Enviar por WhatsApp';
    const otra = document.createElement('button');
    otra.type = 'button';
    otra.className = 'asis__opcion';
    otra.textContent = 'Cotizar otra cosa';
    otra.addEventListener('click', empezar);
    zona.append(a, otra);
  }

  // El texto que escribe el cliente nunca se interpreta como HTML
  function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function esc2(linea) { return linea.startsWith('<strong>') ? linea : esc(linea); }
})();
