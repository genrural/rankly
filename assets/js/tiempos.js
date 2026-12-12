/* Tiempos online del Rally Comunidad de Madrid 2026 en el estilo de Deyscom.
   Lee /api/tiempos.php (caché de 60 s en el servidor) y refresca cada 60 s mientras la pestaña está visible. */
(function () {
  var box = document.getElementById('tiempos-online');
  if (!box) return;
  var API = '/api/tiempos.php';
  var st = { vista: 'final', tramo: null, clase: '-1', modo: 'tramo' };
  var tramos = [], timer = null;
  var $ = function (s) { return box.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var t = function (s) { return String(s || '').replace(/^00:/, '').replace(/:(\d)$/, '.$1'); };   // 00:06:58:6 → 06:58.6

  function get(q) {
    return fetch(API + '?' + new URLSearchParams(q), { cache: 'no-store' }).then(function (r) { return r.json(); });
  }

  function tabs() {
    var h = '<button type="button" data-v="final" class="' + (st.vista === 'final' ? 'on' : '') + '">General</button>';
    tramos.forEach(function (x) {
      h += '<button type="button" data-v="tramo" data-id="' + x.id + '" class="' + (st.vista === 'tramo' && st.tramo === x.id ? 'on' : '') +
        '" title="' + esc(x.nombre + ' · ' + x.km + ' km · ' + x.hora) + '">' + x.tc + '<small>' + esc(x.nombre) + '</small></button>';
    });
    h += '<button type="button" data-v="abandonos" class="' + (st.vista === 'abandonos' ? 'on' : '') + '">Abandonos</button>';
    $('.tiempos__tabs').innerHTML = h;
  }

  function fila(r, i) {
    var pen = r.penal ? '<span class="tiempos__pen" title="Penalización">+' + esc(t(r.penal)) + '</span>' : '';
    var dif = i === 0 ? '' : esc(t(r.dif_primero)).replace(/^0?0?:?/, '+');
    return '<tr class="' + (r.deyscom ? 'is-deyscom' : '') + '"><td class="p">' + r.pos + '</td><td class="d"><span>' + esc(r.dorsal) + '</span></td>' +
      '<td><b>' + esc(r.pilotos) + '</b>' + (r.deyscom ? ' <em>Deyscom</em>' : '') + '<small>' + esc([r.coche, r.escuderia].filter(Boolean).join(' · ')) + '</small>' +
      (r.clase ? '<small class="tiempos__cm">Clase ' + esc(r.clase) + (r.pos_clase ? ' · ' + r.pos_clase + 'º' : '') + '</small>' : '') + '</td>' +
      '<td class="c">' + esc(r.clase) + (r.pos_clase ? '<small>' + r.pos_clase + 'º</small>' : '') + '</td>' +
      '<td class="t"><b>' + esc(t(r.tiempo)) + '</b>' + pen + '<small>' + dif + '</small></td></tr>';
  }

  function tabla(rows, vacio) {
    if (!rows || !rows.length) return '<p class="tiempos__empty">' + vacio + '</p>';
    return '<div class="table-wrap"><table class="tiempos__table"><thead><tr><th>#</th><th>Nº</th><th>Equipo</th><th>Clase</th><th>Tiempo</th></tr></thead><tbody>' +
      rows.map(fila).join('') + '</tbody></table></div>';
  }

  function deyscom(rows) {
    var d = (rows || []).filter(function (r) { return r.deyscom; });
    if (!d.length) return '';
    return '<div class="tiempos__dey"><b>Deyscom Sport</b>' + d.map(function (r) {
      return '<span>' + esc(r.pilotos.split(' · ')[0]) + ' · <strong>' + r.pos + 'º</strong>' + (r.pos_clase ? ' (' + r.pos_clase + 'º ' + esc(r.clase) + ')' : '') + '</span>';
    }).join('') + '</div>';
  }

  function pinta(d) {
    var h = '', rows;
    if (!d.ok) { $('.tiempos__body').innerHTML = '<p class="tiempos__empty">' + esc(d.error || 'No hay datos ahora mismo.') + '</p>'; return; }
    if (st.vista === 'abandonos') {
      h = d.abandonos && d.abandonos.length ? '<ul class="tiempos__aban">' + d.abandonos.map(function (a) {
        return '<li class="' + (a.deyscom ? 'is-deyscom' : '') + '"><span>' + esc(a.dorsal) + '</span><b>' + esc(a.pilotos) + '</b><small>' + esc(a.coche) + ' · ' + esc(a.razon) + '</small></li>';
      }).join('') + '</ul>' : '<p class="tiempos__empty">Sin abandonos por ahora.</p>';
    } else if (st.vista === 'final') {
      rows = d.final;
      h = deyscom(rows) + tabla(rows, 'La clasificación final se publica al terminar el rally. Mientras tanto, la general en directo está en el «Acumulado» del último tramo disputado.');
    } else {
      rows = st.modo === 'acumulado' ? d.acumulado : d.tramo;
      h = '<div class="tiempos__modo"><button type="button" data-m="tramo" class="' + (st.modo === 'tramo' ? 'on' : '') + '">Tiempo del tramo</button>' +
        '<button type="button" data-m="acumulado" class="' + (st.modo === 'acumulado' ? 'on' : '') + '">Acumulado</button></div>' +
        deyscom(rows) + tabla(rows, 'Todavía no hay tiempos de ' + esc(d.tc + ' ' + d.nombre) + '.');
    }
    $('.tiempos__body').innerHTML = h;
    $('.tiempos__upd').textContent = d.actualizado ? 'Actualizado a las ' + d.actualizado + (d.desfasado ? ' (el cronometraje no responde; últimos datos)' : '') : '';
  }

  function carga() {
    var q = st.vista === 'tramo' ? { v: 'tramo', id: st.tramo, clase: st.clase } : st.vista === 'final' ? { v: 'final', clase: st.clase } : { v: 'abandonos' };
    box.classList.add('is-loading');
    return get(q).then(pinta).catch(function () { pinta({ ok: false }); }).then(function () { box.classList.remove('is-loading'); });
  }

  function auto() {
    clearInterval(timer);
    timer = setInterval(function () { if (!document.hidden) carga(); }, 60000);
  }

  box.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.v) { st.vista = b.dataset.v; st.tramo = b.dataset.id || null; tabs(); carga(); }
    if (b.dataset.m) { st.modo = b.dataset.m; carga(); }
  });
  $('.tiempos__clase').addEventListener('change', function (e) { st.clase = e.target.value; carga(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) carga(); });

  get({ v: 'tramos' }).then(function (d) {
    tramos = d.tramos || [];
    // por defecto: el último tramo que ya ha empezado (hora de Madrid), o la general
    var now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Madrid' }));
    var hm = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
    var hoy = now.getFullYear() === 2026 && now.getMonth() === 11 && now.getDate() === 12;
    var empezados = hoy ? tramos.filter(function (x) { return x.hora <= hm; }) : [];
    if (empezados.length) { st.vista = 'tramo'; st.tramo = empezados[empezados.length - 1].id; }
    tabs(); carga(); auto();
  }).catch(function () { pinta({ ok: false }); });
})();
