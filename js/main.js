// Natasha Campos · interacción de la web
(function () {
  // Año del pie
  document.getElementById('anio').textContent = new Date().getFullYear();

  // Menú móvil
  const nav = document.querySelector('.nav');
  const toggle = document.querySelector('.nav__toggle');
  toggle.addEventListener('click', () => {
    const abierto = nav.classList.toggle('abierto');
    toggle.setAttribute('aria-expanded', abierto);
  });
  nav.querySelectorAll('.nav__links a').forEach(a => a.addEventListener('click', () => nav.classList.remove('abierto')));

  // Reproductor único: solo suena un audio a la vez
  const normal = new Audio();
  // Segundo reproductor con ganancia (Web Audio) para pistas grabadas más bajas: data-ganancia="2.3"
  const realzado = new Audio();
  let ganancia = null;
  function prepararGanancia(valor) {
    if (!ganancia) {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      ganancia = ctx.createGain();
      ctx.createMediaElementSource(realzado).connect(ganancia).connect(ctx.destination);
      ganancia.ctx = ctx;
    }
    ganancia.gain.value = valor;
    if (ganancia.ctx.state === 'suspended') ganancia.ctx.resume();
  }
  let audio = normal;
  const barra = document.querySelector('.reproductor');
  const btnBarra = barra.querySelector('.reproductor__btn');
  const titulo = barra.querySelector('.reproductor__titulo');
  const progreso = barra.querySelector('.reproductor__barra i');
  let botonActivo = null;

  function marcar(boton, sonando) {
    if (!boton) return;
    boton.classList.toggle('sonando', sonando);
    boton.querySelector('span').textContent = sonando ? '❚❚' : '▶';
  }

  document.querySelectorAll('.play').forEach(boton => {
    boton.addEventListener('click', () => {
      const src = boton.dataset.src;
      if (!src) return;
      if (botonActivo === boton) {
        audio.paused ? audio.play() : audio.pause();
        return;
      }
      marcar(botonActivo, false);
      audio.pause();
      botonActivo = boton;
      const g = parseFloat(boton.dataset.ganancia);
      if (g) { prepararGanancia(g); audio = realzado; } else { audio = normal; }
      audio.src = src;
      audio.play();
      const h = boton.dataset.titulo || boton.parentElement.querySelector('h3, h4')?.textContent || '';
      titulo.textContent = h;
      barra.hidden = false;
    });
  });

  [normal, realzado].forEach(a => {
    a.addEventListener('play', () => { if (a !== audio) return; marcar(botonActivo, true); btnBarra.textContent = '❚❚'; });
    a.addEventListener('pause', () => { if (a !== audio) return; marcar(botonActivo, false); btnBarra.textContent = '▶'; });
    a.addEventListener('timeupdate', () => {
      if (a === audio && a.duration) progreso.style.width = (a.currentTime / a.duration * 100) + '%';
    });
  });
  btnBarra.addEventListener('click', () => audio.paused ? audio.play() : audio.pause());
  barra.querySelector('.reproductor__cerrar').addEventListener('click', () => {
    audio.pause(); barra.hidden = true; marcar(botonActivo, false); botonActivo = null;
  });

  // Tarjetas de compañeros: enlace a su Instagram si está confirmado
  document.querySelectorAll('.voz').forEach(v => {
    const ig = (v.dataset.ig || '').trim();
    const destino = v.querySelector('.voz__ig');
    if (!ig || !destino) return;
    const a = document.createElement('a');
    a.href = `https://www.instagram.com/${encodeURIComponent(ig)}/`;
    a.target = '_blank'; a.rel = 'noopener';
    // Si hay que partirlo, mejor después de un "_" que a mitad de palabra
    ('@' + ig).split(/(?<=_)/).forEach((trozo, i) => {
      if (i) a.appendChild(document.createElement('wbr'));
      a.appendChild(document.createTextNode(trozo));
    });
    destino.replaceChildren(a);
    // Usuarios largos: letra algo más pequeña para que no se parta la última letra
    if (ig.length > 17) destino.classList.add('voz__ig--largo');
    if (ig.length > 22) destino.classList.add('voz__ig--muylargo');
  });

  // Vídeos de YouTube "ligeros": solo se carga YouTube al pulsar (más rápido y más privado)
  document.querySelectorAll('.yt[data-yt]').forEach(caja => {
    const id = caja.dataset.yt;
    // Vídeos horizontales grandes: miniatura en alta calidad si existe
    const calidad = caja.classList.contains('yt--ancho') ? 'maxresdefault' : 'hqdefault';
    const hq = `url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)`;
    if (calidad === 'maxresdefault') {
      // Si YouTube no tiene la versión grande, devuelve una imagen gris de 120 px: usamos la normal
      caja.style.backgroundImage = hq;
      const prueba = new Image();
      prueba.onload = () => { if (prueba.naturalWidth > 120) caja.style.backgroundImage = `url(${prueba.src})`; };
      prueba.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
    } else {
      caja.style.backgroundImage = hq;
    }
    caja.addEventListener('click', () => {
      audio.pause();
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
      f.title = caja.getAttribute('aria-label') || 'Vídeo de YouTube';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      caja.replaceChildren(f);
      caja.classList.add('yt--activo');
    }, { once: true });
  });

  // Formulario de contacto (Web3Forms): se envía sin salir de la página
  const form = document.querySelector('[data-form-contacto]');
  if (form) {
    const estado = form.querySelector('.form__estado');
    const boton = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      estado.className = 'form__estado form__ancho';
      estado.textContent = 'Enviando…';
      boton.disabled = true;
      try {
        const r = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
        const datos = await r.json();
        if (!r.ok || !datos.success) throw new Error(datos.message || 'error');
        form.reset();
        estado.classList.add('form__estado--ok');
        estado.textContent = '¡Gracias! Tu mensaje me ha llegado. Te respondo lo antes posible. 💜';
      } catch {
        estado.classList.add('form__estado--error');
        estado.innerHTML = 'Vaya, no se ha podido enviar. Escríbeme a <a href="mailto:natasha.locutora@gmail.com">natasha.locutora@gmail.com</a>.';
      } finally {
        boton.disabled = false;
      }
    });
  }

  // Botones «Compartir» y «Copiar enlace» en cualquier bloque con data-compartir-url
  document.querySelectorAll('[data-compartir-url]').forEach(caja => {
    const url = caja.dataset.compartirUrl;
    const titulo = caja.dataset.compartirTitulo || document.title;
    const texto = caja.dataset.compartirTexto || titulo;
    const u = encodeURIComponent(url), t = encodeURIComponent(texto);
    const redes = {
      WhatsApp: `https://wa.me/?text=${encodeURIComponent(texto + ' ' + url)}`,
      Facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      X: `https://twitter.com/intent/tweet?text=${t}&url=${u}`,
      Telegram: `https://t.me/share/url?url=${u}&text=${t}`,
      Email: `mailto:?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(texto + '\n' + url)}`
    };
    caja.innerHTML = `<button type="button" class="compartir__btn" data-c>📤 Compartir</button><button type="button" class="compartir__btn" data-k>🔗 Copiar enlace</button><div class="compartir__menu" hidden></div>`;
    const menu = caja.querySelector('.compartir__menu');
    Object.entries(redes).forEach(([nombre, href]) => {
      const a = document.createElement('a');
      a.href = href; a.textContent = nombre;
      if (nombre !== 'Email') { a.target = '_blank'; a.rel = 'noopener'; }
      menu.appendChild(a);
    });
    caja.querySelector('[data-c]').addEventListener('click', async () => {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        try { await navigator.share({ title: titulo, text: texto, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      menu.hidden = !menu.hidden;
    });
    const copiar = caja.querySelector('[data-k]');
    copiar.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(url); }
      catch { const tmp = document.createElement('input'); tmp.value = url; document.body.appendChild(tmp); tmp.select(); document.execCommand('copy'); tmp.remove(); }
      copiar.textContent = '✓ Enlace copiado';
      setTimeout(() => { copiar.textContent = '🔗 Copiar enlace'; }, 2200);
    });
  });

  // Historia de Instagram: comparte una imagen vertical (con un enlace Instagram solo ofrece los mensajes)
  // y deja el enlace copiado para pegarlo en el sticker «Enlace». Solo en móviles que lo admiten.
  document.querySelectorAll('[data-historia]').forEach(caja => {
    const { historia, historiaUrl: url } = caja.dataset;
    const android = /Android/i.test(navigator.userAgent);
    const admite = android || navigator.canShare && matchMedia('(pointer: coarse)').matches
      && navigator.canShare({ files: [new File(['x'], 'historia.jpg', { type: 'image/jpeg' })] });
    if (!admite) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = caja.querySelector('button').className;
    btn.textContent = '📸 Historia de Instagram';
    const aviso = document.createElement('p');
    aviso.className = 'historia__aviso';
    aviso.setAttribute('role', 'status');
    aviso.hidden = true;
    caja.append(btn, aviso);
    // Android: al compartir, Instagram no siempre ofrece «Historia». Se guarda la imagen y se abre la cámara de historias
    if (android) {
      const pasos = document.createElement('ol');
      pasos.className = 'historia__pasos';
      pasos.hidden = true;
      const nombre = `historia-${historia.split('/').pop()}`;
      pasos.innerHTML = `<li><a class="${btn.className}" data-ir download="${nombre}">📸 Guardar imagen y abrir Instagram</a></li>
        <li>En Instagram, pulsa <strong>+</strong>, elige <strong>Historia</strong> y toca la imagen: es la más reciente de tu galería.</li>
        <li>Ponle música y añade el sticker <strong>«Enlace»</strong>: pega y listo, el enlace ya está copiado.</li>`;
      const instagram = 'intent://story-camera#Intent;scheme=instagram;package=com.instagram.android;S.browser_fallback_url=https%3A%2F%2Fwww.instagram.com%2F;end';
      const ir = pasos.querySelector('[data-ir]');
      ir.href = historia;
      // Primer toque: guarda la imagen, copia el enlace y abre Instagram. Después queda como «Abrir Instagram»
      ir.addEventListener('click', () => {
        if (!ir.hasAttribute('download')) return;
        if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
        setTimeout(() => {
          ir.removeAttribute('download');
          ir.href = instagram;
          ir.textContent = '✓ Imagen guardada · Abrir Instagram';
          location.href = instagram;
        }, 1200);
      });
      aviso.replaceWith(pasos);
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', () => {
        pasos.hidden = !pasos.hidden;
        btn.setAttribute('aria-expanded', String(!pasos.hidden));
      });
      return;
    }
    const decir = html => { aviso.innerHTML = html; aviso.hidden = false; };
    // La imagen se baja antes de pulsar: el móvil solo deja compartir justo al tocar el botón
    let archivo = null, bajando = null;
    const bajar = () => bajando = bajando || fetch(historia)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(b => { archivo = new File([b], 'historia.jpg', { type: 'image/jpeg' }); })
      .catch(() => { bajando = null; });
    new IntersectionObserver((v, o) => { if (v.some(x => x.isIntersecting)) { o.disconnect(); bajar(); } }, { rootMargin: '300px' }).observe(btn);
    btn.addEventListener('click', async () => {
      if (!archivo) { bajar(); decir('Preparando la imagen… Vuelve a pulsar en un momento.'); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
      decir('Elige <strong>Instagram</strong> y luego <strong>Historia</strong>. El enlace ya está copiado: para que se pueda pulsar, añade el sticker <strong>«Enlace»</strong> y pégalo.');
      try { await navigator.share({ files: [archivo] }); }
      catch (e) { if (e.name !== 'AbortError') decir('No se ha podido abrir el menú de compartir. Prueba desde Chrome o Safari.'); }
    });
  });

  // Datos de podcasts (RSS): número de episodios en cada mundo
  const P = window.PODCASTS || {};
  const esTrailer = t => /tr[aá]iler|adelanto|pr[oó]ximamente|comunicado|petici[oó]n|propio podcast|tomas falsas|lilas para un duque/i.test(t);
  document.querySelectorAll('[data-podcast]').forEach(card => {
    const p = P[card.dataset.podcast];
    const meta = card.querySelector('[data-meta]');
    if (!p || !meta) return;
    const n = p.episodes.filter(e => !esTrailer(e.title)).length;
    // Series en emisión (data-total): "2 de 12 episodios"
    const total = parseInt(meta.dataset.total, 10);
    meta.textContent += total ? ` · ${n} de ${total} episodios` : ` · ${n} ${n === 1 ? 'episodio' : 'episodios'}`;
  });
})();
