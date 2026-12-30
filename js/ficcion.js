// Natasha Campos · lista de episodios de cada ficción (datos de las RSS)
(function () {
  const cont = document.getElementById('episodios');
  if (!cont) return;
  const serie = cont.dataset.serie;
  const p = (window.PODCASTS || {})[serie];
  if (!p) { cont.innerHTML = '<p class="vacio">Los episodios aparecerán aquí muy pronto.</p>'; return; }

  // ---------- utilidades ----------
  const dur = d => {
    const [h, m, s] = (d || '0:0:0').split(':').map(Number);
    const min = Math.round(h * 60 + m + s / 60);
    return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
  };
  const fecha = f => new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const capital = t => t.charAt(0).toUpperCase() + t.slice(1);

  // Separa "07. SPOILER Conociendo..." en número + título limpio
  function limpiar(t) {
    let num = '', especial = false;
    const m = t.match(/^\s*((?:\dx)?\d{1,2}(?:\.\d)?)[\s._—-]+/i);
    if (m) { num = m[1]; t = t.slice(m[0].length); }
    if (/spoiler/i.test(t)) { especial = true; t = t.replace(/spoiler\s*/i, ''); }
    if (/tomas falsas/i.test(t)) especial = true;
    t = t.replace(/\(Escúchalo[^)]*\)/i, '').replace(/^tr[aá]iler\s+/i, '').replace(/\s+/g, ' ').trim().replace(/\.$/, '');
    if (t === t.toUpperCase()) t = t.toLowerCase();
    num = num.toLowerCase().replace(/^(\dx)(\d)$/, '$10$2');
    t = capital(t);
    return { num, titulo: CORRECCIONES[t] || t, especial };
  }
  // Retoques de títulos que vienen así en la RSS
  const CORRECCIONES = {
    'El guardian que no era': 'El guardián que no era',
    'El guardian de las sombras': 'El guardián de las sombras',
    'TRUENO, el tren que Aprendió a Sonreír': 'Trueno, el tren que aprendió a sonreír',
    '¿De qué color es la envídia?': '¿De qué color es la envidia?',
    'Lilas para un duque': 'Lilas para un Duque'
  };
  // Orden dentro de cada grupo: avances, episodios por número, especiales al final
  const esAvance = e => /tr[aá]iler|adelanto|pr[oó]ximamente/i.test(e.title) || /^00:0[01]:/.test(e.duration);
  function ordenar(items) {
    const peso = e => {
      if (esAvance(e)) return -1;
      if (serie === 'lilas') return 0; // se publica en orden: cada cosa (tomas falsas incluidas) por su fecha
      const c = limpiar(e.title);
      if (c.especial) return 1000;
      return c.num ? parseFloat(c.num.replace(/^\dx/i, '')) : 500;
    };
    return items.slice().sort((a, b) => (peso(a) - peso(b)) || a.date.localeCompare(b.date));
  }

  // ---------- reglas por serie ----------
  const eps = p.episodes.slice().sort((a, b) => a.date.localeCompare(b.date));
  let grupos = [];

  if (serie === 'lilas') {
    grupos = [{ nombre: '', items: eps }];
  }
  if (serie === 'laberinto') {
    grupos = [{ nombre: '', items: eps.filter(e => !/lilas/i.test(e.title)) }];
  }

  if (serie === 'pnnld') {
    const fuera = /petici[oó]n|lilas/i; // el anuncio de Lilas no es un episodio de la serie
    const t1 = [], t2 = [];
    eps.filter(e => !fuera.test(e.title)).forEach(e => {
      (/^\s*2x|temporada 2/i.test(e.title) ? t2 : t1).push(e);
    });
    grupos = [{ nombre: 'Temporada 1', items: t1 }, { nombre: 'Temporada 2', items: t2 }];
  }

  if (serie === 'voz-fantasia') {
    const sagas = [
      { nombre: 'La Isla Misteriosa', test: t => /^\d\d_/.test(t) },
      { nombre: 'Temporada 2', test: (t, e) => e.date >= '2025-07-14' && e.date <= '2025-08-06' },
      { nombre: 'Los amigos Azules', test: (t, e) => e.date >= '2025-08-22' && e.date <= '2025-09-16' },
      { nombre: 'Trueno y El árbol poeta', test: t => /trueno|[aá]rbol poeta/i.test(t) },
      { nombre: 'Cuentos sueltos', test: () => true }
    ];
    const fuera = /comunicado|propio podcast|lilas para un duque/i;
    grupos = sagas.map(s => ({ nombre: s.nombre, items: [] }));
    eps.filter(e => !fuera.test(e.title)).forEach(e => {
      const i = sagas.findIndex(s => s.test(e.title, e));
      grupos[i].items.push(e);
    });
  }

  // ---------- pintar ----------
  let primero = null, primerAvance = null;
  cont.innerHTML = grupos.filter(g => g.items.length).map(g => {
    const filas = ordenar(g.items).map(e => {
      const c = limpiar(e.title);
      const tipo = esAvance(e) ? 'Avance' : c.especial ? 'Especial' : c.num === '0' ? 'Prólogo' : c.num ? `Ep. ${c.num.replace(/^0(\d)/, '$1')}` : '';
      if (!primero && tipo !== 'Avance') primero = e.audio;
      if (!primerAvance && tipo === 'Avance') primerAvance = e.audio;
      const img = e.image ? `<img src="../${esc(e.image)}" alt="" loading="lazy" width="64" height="64">` : '';
      return `<li class="ep${tipo === 'Avance' ? ' ep--avance' : ''}${c.especial ? ' ep--especial' : ''}">
        <button class="play" data-src="${esc(e.audio)}" data-titulo="${esc(c.titulo)}" aria-label="Reproducir ${esc(c.titulo)}"><span>▶</span></button>
        ${img}
        <div class="ep__texto"><p class="ep__num">${tipo}</p><h4>${esc(c.titulo)}</h4><p class="ep__meta">${dur(e.duration)} · ${fecha(e.date)}</p></div>
      </li>`;
    }).join('');
    return `${g.nombre ? `<h3 class="grupo">${g.nombre}</h3>` : ''}<ol class="lista-eps">${filas}</ol>`;
  }).join('');

  // Botón "Empieza por el principio" (si aún solo hay tráiler, reproduce el tráiler)
  if (!primero) primero = primerAvance;
  const empezar = document.querySelector('[data-empezar]');
  if (empezar && primero) {
    empezar.addEventListener('click', e => {
      e.preventDefault();
      const b = cont.querySelector(`.play[data-src="${CSS.escape(primero)}"]`);
      if (b) { b.scrollIntoView({ behavior: 'smooth', block: 'center' }); b.click(); }
    });
  }
  // Enlaces directos a cada podcast en la app de Spotify (donde se puede pulsar «Seguir»)
  const SPOTIFY = {
    'voz-fantasia': 'https://open.spotify.com/show/7mWqJLtjWSgQMlQccm6iYP',
    'laberinto': 'https://open.spotify.com/show/62enXis6V3ZVi01fnnsshs',
    'pnnld': 'https://open.spotify.com/show/2GHPFvFo6Kn51xOoC4mhqf',
    'lilas': 'https://open.spotify.com/show/0uOL7jbCfzpvrA6N9l1kUH'
  };
  const enlaceSpotify = SPOTIFY[serie];
  const spotify = document.querySelector('[data-spotify]');
  if (spotify && enlaceSpotify) spotify.href = enlaceSpotify;

  // Aviso «Síguela en Spotify» al final de los episodios
  if (enlaceSpotify) {
    const nombre = document.querySelector('h1') ? document.querySelector('h1').textContent.trim() : 'este podcast';
    const aviso = document.createElement('aside');
    aviso.className = 'f-seguir';
    aviso.innerHTML = `
      <span class="f-seguir__icono" aria-hidden="true">💚</span>
      <div>
        <h3>¿Te ha gustado? ${serie === 'voz-fantasia' ? 'Síguelo' : 'Síguela'} en Spotify</h3>
        <p>Pulsa <strong>«Seguir»</strong> en <em></em> y te avisará de cada episodio nuevo. Cada una de mis ficciones es un podcast distinto, así que se siguen por separado.</p>
      </div>
      <a class="btn btn--f" target="_blank" rel="noopener">Seguir en Spotify</a>`;
    aviso.querySelector('em').textContent = nombre;
    aviso.querySelector('a').href = enlaceSpotify;
    cont.after(aviso);
  }
})();

// Compartir la ficción y copiar su enlace (botones bajo los del principio)
(function () {
  const botones = document.querySelector('.f-hero__botones');
  if (!botones) return;
  const canon = document.querySelector('link[rel="canonical"]');
  const url = (canon ? canon.href : location.href.split('#')[0]).replace(/\.html$/, '');
  const titulo = (document.querySelector('h1') || {}).textContent || document.title;
  const texto = `Escucha «${titulo.trim()}», una ficción sonora de Natasha Campos`;

  const fila = document.createElement('div');
  fila.className = 'f-compartir';
  const lista = document.getElementById('episodios');
  if (lista) { fila.dataset.historia = `../img/historias/${lista.dataset.serie}.jpg`; fila.dataset.historiaUrl = url; }
  fila.innerHTML = `
    <button type="button" class="f-compartir__btn" data-compartir>📤 Compartir</button>
    <button type="button" class="f-compartir__btn" data-copiar>🔗 Copiar enlace</button>
    <div class="f-compartir__menu" hidden>
      <a target="_blank" rel="noopener" data-red="whatsapp">WhatsApp</a>
      <a target="_blank" rel="noopener" data-red="facebook">Facebook</a>
      <a target="_blank" rel="noopener" data-red="x">X</a>
      <a target="_blank" rel="noopener" data-red="telegram">Telegram</a>
      <a data-red="email">Email</a>
    </div>`;
  botones.after(fila);

  const u = encodeURIComponent(url), t = encodeURIComponent(texto);
  const redes = {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(texto + ' ' + url)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    x: `https://twitter.com/intent/tweet?text=${t}&url=${u}`,
    telegram: `https://t.me/share/url?url=${u}&text=${t}`,
    email: `mailto:?subject=${encodeURIComponent(titulo.trim())}&body=${encodeURIComponent(texto + '\n' + url)}`
  };
  const menu = fila.querySelector('.f-compartir__menu');
  menu.querySelectorAll('a').forEach(a => { a.href = redes[a.dataset.red]; });

  fila.querySelector('[data-compartir]').addEventListener('click', async () => {
    // En el móvil abre el menú de compartir del propio teléfono
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: titulo.trim(), text: texto, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    menu.hidden = !menu.hidden;
  });

  const copiar = fila.querySelector('[data-copiar]');
  copiar.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const tmp = document.createElement('input');
      tmp.value = url; document.body.appendChild(tmp); tmp.select();
      document.execCommand('copy'); tmp.remove();
    }
    copiar.textContent = '✓ Enlace copiado';
    setTimeout(() => { copiar.textContent = '🔗 Copiar enlace'; }, 2200);
  });
})();
