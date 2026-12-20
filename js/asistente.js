// Asistente de cotización: botón flotante que abre un chat guiado.
// Pregunta qué quiere el cliente, calcula un precio aproximado con las tarifas de AMON
// y abre WhatsApp con el pedido ya escrito. Precios en E:\AMON\PRECIOS AMON.md (precios finales, sin IVA).
(function () {
  const WA = 'https://wa.me/593999453495?text=';
  const VIATICOS = 'Fuera de Riobamba, el transporte y los viáticos se cubren aparte.';

  // ---- Armar la interfaz ----
  const boton = document.createElement('button');
  boton.className = 'asis__boton';
  boton.type = 'button';
  boton.setAttribute('aria-expanded', 'false');
  boton.setAttribute('aria-controls', 'asistente');
  // Ícono de chat (burbuja con tres puntos): abre el asistente, no WhatsApp
  boton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 2v11h2v2l2.5-2H20V5H4Zm3.5 4.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4.5 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4.5 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z"/></svg><span>Cotiza</span>';
  boton.setAttribute('aria-label', 'Cotiza con mi asistente');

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
        ['📸 Sesión de fotos', sesion],
        ['🎬 Videos para mi marca', videos],
        ['🍽️ Fotos de mi menú o productos', alimentos],
        ['🎉 Fotos de un evento', otros],
        ['🎤 Talleres', talleres]
      ]);
    }, 350);
  }

  // Reglas para cuando el cliente pide rebaja (sin mostrar costos):
  // - Videos: margen alto, se permite 5 % por pago completo por adelantado.
  // - Sesiones y alimentos: margen bajo, no hay descuento; se ofrece un plan más chico o pagar en 2 partes.
  const PLANES = {
    videos: [['Video con mi imagen', 180], ['Pack 3 videos', 450]],
    sesion: [['Mini (3 fotos)', 60], ['Básico (8 fotos)', 100], ['Pro (15 fotos + ampliación de 30 × 45 cm con bastidor)', 200]]
  };
  const precioMenu = n => n <= 6 ? 110 : n <= 12 ? 170 : 170 + (n - 12) * 12;

  function videos() {
    datos.servicio = 'Videos para marcas'; datos.tipo = 'videos'; datos.descuento = true;
    bot('Los videos salen en mi TikTok e Instagram, con mención a tu negocio. Si lo quieres compartido en las dos cuentas, suma $30. También hay 3 historias por $40 y carrusel de 5 fotos por $120. ¿Qué plan te interesa?');
    opciones([
      ['1 video · $180', () => { datos.plan = 'Video con mi imagen'; datos.precio = 180; negocio(); }],
      ['3 videos · $450', () => { datos.plan = 'Pack 3 videos'; datos.precio = 450; negocio(); }],
      ['Embajador · plan mensual', () => { datos.plan = 'Embajador (plan mensual)'; bot('El plan Embajador lo armo a la medida de tu marca. Te paso la propuesta por WhatsApp.'); negocio(); }],
      ['No sé, ayúdame a elegir', () => {
        bot('Si quieres probar, empieza con <strong>1 video</strong>. Si quieres que te vean seguido, el <strong>pack de 3</strong>. Y si quieres presencia todo el mes con historias y una colaboración, <strong>Embajador</strong>.');
        setTimeout(videos, 400);
      }]
    ]);
  }
  function negocio() {
    bot('¿Cómo se llama tu negocio?');
    pedir('Nombre del negocio', 'text', v => { datos.negocio = v; datos.tipo === 'videos' ? fecha() : lugar(); });
  }
  function fecha() {
    bot('¿Para qué fecha más o menos? (puedes saltarlo)');
    pedir('Ej: sábado 14 de marzo', 'text', v => { datos.fecha = v; lugar(); }, true);
  }

  function sesion() {
    datos.servicio = 'Sesión de fotos'; datos.tipo = 'sesion';
    bot('Puede ser personal, en pareja o de marca personal, con cambio de ropa incluido. ¿Qué paquete te interesa?');
    opciones([
      ['Mini · 3 fotos · $60', () => { datos.plan = 'Mini (3 fotos)'; datos.precio = 60; personas(); }],
      ['Básico · 8 fotos · $100', () => { datos.plan = 'Básico (8 fotos)'; datos.precio = 100; personas(); }],
      ['Pro · 15 fotos + ampliación · $200', () => { datos.plan = 'Pro (15 fotos + ampliación de 30 × 45 cm con bastidor)'; datos.precio = 200; personas(); }]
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
      ['Exterior', () => { datos.locacion = 'Exterior'; fecha(); }],
      ['Interior', () => { datos.locacion = 'Interior'; fecha(); }],
      ['Estudio', () => { datos.locacion = 'Estudio'; fecha(); }],
      ['Aún no sé', () => { datos.locacion = 'Por definir'; fecha(); }]
    ]);
  }

  function alimentos() {
    datos.tipo = 'alimentos';
    bot('¿Qué vamos a fotografiar?');
    opciones([
      ['Platos de mi menú', () => contar('Fotografía de alimentos', 'platos', 'plato')],
      ['Mis productos', () => contar('Fotografía de producto', 'productos', 'producto')]
    ]);
  }
  function contar(servicio, plural, singular) {
    datos.servicio = servicio;
    bot(`¿Cuántos ${plural} son?`);
    pedir(`Número de ${plural}`, 'number', v => {
      const n = +v;
      datos.platos = n; datos.unidad = plural;
      datos.plan = `${n} ${n === 1 ? singular : plural}`;
      datos.precio = precioMenu(n);
      bot(n <= 6 ? `Hasta 6 ${plural} el precio es <strong>$110</strong>. La preparación, la luz y la edición llevan casi el mismo tiempo aunque sean pocos, por eso no baja más.`
        : n <= 12 ? `De 7 a 12 ${plural} el precio es fijo: <strong>$180</strong>.`
        : `Hasta 12 ${plural} son $180, y cada uno extra $12: ${n - 12} × $12.`);
      negocio();
    });
  }

  function otros() {
    datos.servicio = 'Fotografía de eventos';
    bot('¿Qué tipo de evento es?');
    const social = t => () => {
      const corto4 = t === 'Celebración'; datos.plan = corto4 ? `${t} (evento corto, 4 horas)` : `${t} (evento completo, unas 7 horas)`; datos.precio = corto4 ? 320 : 520; datos.desde = corto4; datos.tipo = 'evento';
      bot('Los eventos sociales empiezan <strong>desde $320</strong>: 4 horas de cobertura y hasta 100 fotos editadas en galería digital. El <strong>evento completo</strong> (unas 7 horas con asistente, hasta 180 fotos) es $520 y es el que te recomiendo para bodas y XV años. Cada hora extra suma $70. La pre sesión de boda o XV años cuesta $200; con el evento completo, el paquete queda en $650. Entrega en 3 a 6 días.');
      setTimeout(extras, 350);
    };
    const corto = t => () => {
      datos.plan = `${t} (2 horas)`; datos.precio = 120; datos.desde = true; datos.tipo = 'evento';
      bot('Las coberturas cortas son <strong>desde $120</strong> por hasta 2 horas (hasta 40 fotos); cada hora extra $70. Es solo para deportes, certámenes y empresas, no para bodas ni XV años.');
      detalle();
    };
    opciones([
      ['Boda', social('Boda')],
      ['XV años', social('XV años')],
      ['Baby shower u otra celebración', social('Celebración')],
      ['Deporte, certamen o empresa', corto('Cobertura corta')]
    ]);
  }
  function extras() {
    bot('¿Quieres sumar algo?');
    datos.extras = [];
    const EXTRAS = [['Ampliación de 30 × 45 cm con bastidor', 45], ['Cajita con 20 fotos impresas', 30], ['Video del evento', null]];
    const sumar = ([t, v]) => () => {
      datos.extras.push(v ? `${t} (+$${v})` : `${t} (se cotiza aparte)`);
      if (v) datos.extra = (datos.extra || 0) + v;
      else bot('El video del evento lo cotizo aparte por WhatsApp.');
      masExtras();
    };
    function masExtras() {
      opciones([
        ...EXTRAS.filter(([t]) => !datos.extras.some(e => e.startsWith(t))).map(x => [x[1] ? `${x[0]} · +$${x[1]}` : x[0], sumar(x)]),
        [datos.extras.length ? 'Listo, eso es todo' : 'Solo las fotos', detalle]
      ]);
    }
    masExtras();
  }
  function detalle() {
    bot('Cuéntame en pocas palabras qué tienes en mente y para qué fecha (puedes saltarlo).');
    pedir('Ej: fecha, lugar y número de invitados', 'text', v => { datos.detalle = v; lugar(); }, true);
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
    bot(`¿${datos.tipo === 'sesion' ? 'La sesión' : datos.tipo === 'evento' ? 'El evento' : 'El trabajo'} es en Riobamba?`);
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
    const total = datos.precio != null ? Math.round((datos.precio + (datos.extra || 0)) * (datos.pronto ? 0.95 : 1)) : null;
    const lineas = [
      `<strong>${datos.servicio}</strong>`,
      datos.plan && `Plan: ${datos.plan}`,
      datos.negocio && `Negocio: ${datos.negocio}`,
      datos.personas && `Personas: ${datos.personas}`,
      datos.locacion && `Lugar: ${datos.locacion}`,
      datos.extras?.length && `Extras: ${datos.extras.join(', ')}`,
      datos.detalle && `Detalle: ${datos.detalle}`,
      datos.fecha && `Fecha: ${datos.fecha}`,
      `Ciudad: ${datos.ciudad}`
    ].filter(Boolean);
    const precio = total != null
      ? `<span class="asis__total">${datos.desde ? 'Desde ' : ''}$${total} ${datos.mensual ? 'al mes' : ''}</span>`
      : '<span class="asis__total asis__total--texto">Te cotizo por WhatsApp</span>';
    bot(`Listo, ${esc(datos.nombre)}. Este es tu pedido:${precio}<span class="asis__resumen">${lineas.map(esc2).join('<br>')}</span><small>Reservas con el 50 %; el otro 50 % antes de la entrega.</small>${datos.fuera ? `<small>${VIATICOS}</small>` : ''}`);

    const texto = [
      `Hola AMON, soy ${datos.nombre}. Quiero cotizar:`,
      `• Servicio: ${datos.servicio}`,
      datos.plan && `• Plan: ${datos.plan}`,
      datos.negocio && `• Negocio: ${datos.negocio}`,
      datos.personas && `• Personas: ${datos.personas}`,
      datos.locacion && `• Lugar: ${datos.locacion}`,
      datos.extras?.length && `• Extras: ${datos.extras.join(', ')}`,
      datos.detalle && `• Detalle: ${datos.detalle}`,
      `• Ciudad: ${datos.ciudad}`,
      total != null ? `• Precio: ${datos.desde ? 'desde ' : ''}$${total}${datos.mensual ? ' al mes' : ''}` : null,
      datos.pronto && '• Con 5 % de descuento por pago completo por adelantado',
      datos.fecha && `• Fecha: ${datos.fecha}`,
      datos.presupuesto && `• Mi presupuesto: $${datos.presupuesto}`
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
    zona.append(a);
    if (total != null && !datos.ajustado) {
      const menos = document.createElement('button');
      menos.type = 'button';
      menos.className = 'asis__opcion';
      menos.textContent = '¿Se puede menos?';
      menos.addEventListener('click', () => { yo('¿Se puede menos?'); zona.innerHTML = ''; setTimeout(regateo, 280); });
      zona.append(menos);
    }
    zona.append(otra);
  }

  // ---- Cuando el cliente pide rebaja ----
  function regateo() {
    datos.ajustado = true;
    bot('Te entiendo. Mis precios salen del tiempo real de cada trabajo (grabar o fotografiar, editar y entregar) y de lo que cuesta hacerlo bien, así que no los bajo al azar. Pero hay formas de ajustarlo:');
    const lista = [];
    const planes = PLANES[datos.tipo];
    const i = planes ? planes.findIndex(p => p[0] === datos.plan) : -1;
    if (i > 0) lista.push([`Bajar a ${planes[i - 1][0]} · $${planes[i - 1][1]}`, () => { [datos.plan, datos.precio] = planes[i - 1]; bot('Listo, cambiamos el plan.'); resumen(); }]);
    if (datos.descuento) lista.push(['Pagar todo por adelantado (−5 %)', () => { datos.pronto = true; bot('Si pagas todo por adelantado, te dejo un <strong>5 % menos</strong>.'); resumen(); }]);
    else bot('Recuerda que reservas solo con el <strong>50 %</strong> y el otro 50 % lo pagas antes de la entrega.');
    if (datos.tipo === 'videos' && datos.plan === 'Video con mi imagen') lista.push(['Ver el pack de 3', () => { bot('Con el pack de 3, cada video te sale en <strong>$150</strong> en lugar de $180.'); [datos.plan, datos.precio] = PLANES.videos[1]; resumen(); }]);
    lista.push(['Tengo un presupuesto', presupuesto]);
    lista.push(['Mejor lo dejo así', () => { bot('Perfecto.'); resumen(); }]);
    opciones(lista);
  }
  function presupuesto() {
    bot('¿Cuánto tienes pensado invertir?');
    pedir('Ej: 120', 'number', v => {
      const b = +v; datos.presupuesto = b;
      const total = datos.precio + (datos.extra || 0);
      const planes = PLANES[datos.tipo];
      const cabe = planes ? planes.filter(p => p[1] <= b).pop() : null;
      if (b >= total) bot('¡Te alcanza para lo que elegiste! 🙌');
      else if (datos.tipo === 'alimentos' && b >= 110 && datos.platos > 6) bot(`Con ese presupuesto te alcanza el paquete <strong>corto</strong> (hasta 6 ${datos.unidad}, $110). Podemos elegir los más vendidos.`);
      else if (cabe) bot(`Con ese presupuesto te alcanza <strong>${cabe[0]}</strong> ($${cabe[1]}). Si quieres, AMON revisa tu caso por WhatsApp.`);
      else bot('Ese presupuesto queda por debajo de lo que cuesta hacer el trabajo bien. Envíalo igual por WhatsApp y AMON te dice si se puede armar algo más pequeño.');
      resumen();
    });
  }

  // El texto que escribe el cliente nunca se interpreta como HTML
  function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function esc2(linea) { return linea.startsWith('<strong>') ? linea : esc(linea); }
})();
