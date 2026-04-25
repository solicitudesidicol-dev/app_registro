// ═══════════════════════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════════════════════
const S = {
  guias: [], muestras: [], ensayos: [],
  nombreEnsayos: [],
  guiaSeleccionada: null,
  muestrasSeleccionadas: [],   // array de campo23
  ensayosSeleccionados: [],    // array de ID Ensayo
  colsGuias: [], colsMuestras: [], colsEnsayos: [],
  editingEnsayoId: null
};

// ═══════════════════════════════════════════════════════════════
//  NAVEGACIÓN
// ═══════════════════════════════════════════════════════════════
function setPage(page) {
  document.querySelectorAll('.page,.coming-soon').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach((el,i) => {
    el.classList.toggle('active', ['dipag','dicop','dicam'][i] === page);
  });
  const target = document.getElementById('page-' + page) ||
                 document.getElementById('page-' + page.replace(' ',''));
  if (target) target.classList.add('active');
}

// ═══════════════════════════════════════════════════════════════
//  PANEL HELPERS
// ═══════════════════════════════════════════════════════════════
function setPanels(g, m, e) {
  // g/m/e: 'expanded' | 'collapsed' | 'hidden'
  const pg = document.getElementById('panel-guias');
  const pm = document.getElementById('panel-muestras');
  const pe = document.getElementById('panel-ensayos');
  [pg, pm, pe].forEach(p => p.className = 'panel');
  pg.classList.add(g); pm.classList.add(m); pe.classList.add(e);
}

// ═══════════════════════════════════════════════════════════════
//  TOAST
// ═══════════════════════════════════════════════════════════════
function toast(msg, tipo='ok') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = `show ${tipo}`;
  setTimeout(() => t.className='', 2800);
}

function esc(s){ return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

// ═══════════════════════════════════════════════════════════════
//  BADGE ESTADOS
// ═══════════════════════════════════════════════════════════════
const ESTADO_CLASS = {
  'Ingeniería':'badge-ingenieria','Cuarteo':'badge-cuarteo',
  'Laboratorio':'badge-laboratorio','Informes':'badge-informes',
  'Terminado':'badge-terminado','Cancelado':'badge-cancelado'
};
function estadoBadge(e){
  return `<span class="badge ${ESTADO_CLASS[e]||'badge-ingenieria'}">${esc(e)}</span>`;
}

// ═══════════════════════════════════════════════════════════════
//  SEARCH / FILTER
//  Usamos rowData Map para evitar problemas con dataset y
//  nombres de columnas con espacios o caracteres especiales
// ═══════════════════════════════════════════════════════════════
const rowData = { guias: new Map(), muestras: new Map(), ensayos: new Map() };
let rowCounter = 0;

function initSearchCols(key, cols) {
  const sel = document.getElementById('searchcol-' + key);
  sel.innerHTML = cols.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  rowData[key] = new Map();
}

function registerRow(key, tr, record) {
  const id = 'rk-' + (rowCounter++);
  tr.setAttribute('data-rk', id);
  rowData[key].set(id, record);
}

function filterTable(key) {
  const query = document.getElementById('search-' + key).value.toLowerCase().trim();
  const col   = document.getElementById('searchcol-' + key).value;
  const tbody = document.getElementById('tbody-' + key);
  tbody.querySelectorAll('tr[data-rk]').forEach(tr => {
    const record = rowData[key].get(tr.getAttribute('data-rk')) || {};
    const val = String(record[col] ?? '').toLowerCase();
    tr.style.display = (!query || val.includes(query)) ? '' : 'none';
  });
}

// ═══════════════════════════════════════════════════════════════
//  SECCIÓN 1 — GUIAS
// ═══════════════════════════════════════════════════════════════
async function cargarGuias() {
  const res  = await fetch('/api/guias');
  const data = await res.json();
  if (!data.ok) { toast('Error cargando guías: ' + data.error,'err'); return; }

  S.guias = data.data;
  const cols = S.guias.length ? Object.keys(S.guias[0]) : [];
  S.colsGuias = cols;

  document.getElementById('badge-guias').textContent = S.guias.length;
  document.getElementById('thead-guias').innerHTML =
    '<tr>' + cols.map(c=>`<th>${esc(c)}</th>`).join('') + '</tr>';

  initSearchCols('guias', cols);
  renderGuias(S.guias);
}

function renderGuias(rows) {
  const tbody = document.getElementById('tbody-guias');
  if (!rows.length) { tbody.innerHTML='<tr><td class="empty">Sin resultados</td></tr>'; return; }
  const trs = rows.map(r => {
    const cells = S.colsGuias.map(c => {
      if (c==='guiaconf') return `<td class="col-highlight">${esc(r[c])}</td>`;
      return `<td>${esc(r[c])}</td>`;
    }).join('');
    const tr = document.createElement('tbody');
    tr.innerHTML = `<tr class="clickable" onclick="seleccionarGuia('${esc(r.guiaconf)}')">${cells}</tr>`;
    const row = tr.firstElementChild;
    registerRow('guias', row, r);
    return row;
  });
  tbody.innerHTML = '';
  trs.forEach(tr => tbody.appendChild(tr));
}

async function seleccionarGuia(guiaconf) {
  S.guiaSeleccionada = guiaconf;
  S.muestrasSeleccionadas = [];
  S.ensayosSeleccionados  = [];

  // Colapsar guías — solo muestra guiaconf
  setPanels('collapsed','expanded','hidden');
  renderGuiasColapsado(guiaconf);

  // Cargar muestras
  document.getElementById('tbody-muestras').innerHTML =
    '<tr><td class="empty"><span class="spinner"></span>Cargando…</td></tr>';

  const res  = await fetch(`/api/muestras/${encodeURIComponent(guiaconf)}`);
  const data = await res.json();
  if (!data.ok) { toast('Error cargando muestras','err'); return; }

  S.muestras = data.data;
  const cols = S.muestras.length ? Object.keys(S.muestras[0]) : [];
  S.colsMuestras = cols;

  document.getElementById('badge-muestras').textContent = S.muestras.length;
  document.getElementById('thead-muestras').innerHTML =
    '<tr><th style="width:32px"><input type="checkbox" id="chk-all-muestras" onchange="selAllMuestras(this)"/></th>' +
    cols.map(c=>`<th>${esc(c)}</th>`).join('') + '</tr>';

  initSearchCols('muestras', cols);
  renderMuestras(S.muestras);
}

function renderGuiasColapsado(guiaconf) {
  const tbody = document.getElementById('tbody-guias');
  const r = S.guias.find(g => g.guiaconf === guiaconf);
  if (!r) return;
  tbody.innerHTML = `<tr class="selected"><td class="col-highlight">${esc(r.guiaconf)}</td></tr>`;
  document.getElementById('thead-guias').innerHTML = '<tr><th>Guía</th></tr>';
}

function volverGuias() {
  S.guiaSeleccionada = null;
  S.muestrasSeleccionadas = [];
  setPanels('expanded','hidden','hidden');
  document.getElementById('thead-guias').innerHTML =
    '<tr>' + S.colsGuias.map(c=>`<th>${esc(c)}</th>`).join('') + '</tr>';
  initSearchCols('guias', S.colsGuias);
  renderGuias(S.guias);
}

// ═══════════════════════════════════════════════════════════════
//  SECCIÓN 2 — MUESTRAS
// ═══════════════════════════════════════════════════════════════
function renderMuestras(rows) {
  const tbody = document.getElementById('tbody-muestras');
  if (!rows.length) { tbody.innerHTML='<tr><td class="empty" colspan="99">Sin muestras para esta guía</td></tr>'; return; }
  const trs = rows.map(r => {
    const cells = S.colsMuestras.map(c => {
      if (c==='campo23') return `<td class="col-highlight">${esc(r[c])}</td>`;
      return `<td>${esc(r[c])}</td>`;
    }).join('');
    const wrap = document.createElement('tbody');
    wrap.innerHTML = `<tr>
      <td><input type="checkbox" class="chk-muestra" value="${esc(r.campo23)}" onchange="toggleMuestra(this)"/></td>
      ${cells}
    </tr>`;
    const row = wrap.firstElementChild;
    registerRow('muestras', row, r);
    return row;
  });
  tbody.innerHTML = '';
  trs.forEach(tr => tbody.appendChild(tr));
}

function selAllMuestras(chk) {
  document.querySelectorAll('.chk-muestra').forEach(c => {
    c.checked = chk.checked;
    const val = c.value;
    if (chk.checked && !S.muestrasSeleccionadas.includes(val)) S.muestrasSeleccionadas.push(val);
  });
  if (!chk.checked) S.muestrasSeleccionadas = [];
  actualizarContadorMuestras();
}

function toggleMuestra(chk) {
  if (chk.checked) {
    if (!S.muestrasSeleccionadas.includes(chk.value)) S.muestrasSeleccionadas.push(chk.value);
  } else {
    S.muestrasSeleccionadas = S.muestrasSeleccionadas.filter(v => v !== chk.value);
    // desmarcar "seleccionar todo" si había alguno desmarcado
    const allChk = document.getElementById('chk-all-muestras');
    if (allChk) allChk.checked = false;
  }
  actualizarContadorMuestras();
}

function actualizarContadorMuestras() {
  const n = S.muestrasSeleccionadas.length;
  const counter = document.getElementById('sel-muestras-count');
  const btn     = document.getElementById('btn-ver-ensayos');
  counter.textContent = n > 0 ? `${n} seleccionada(s)` : '';
  btn.disabled = n === 0;
}

async function irAEnsayos() {
  if (!S.muestrasSeleccionadas.length) return;
  setPanels('collapsed','collapsed','expanded');
  renderMuestrasColapsado();
  await cargarEnsayos();
}

function renderMuestrasColapsado() {
  const thead = document.getElementById('thead-muestras');
  const tbody = document.getElementById('tbody-muestras');
  thead.innerHTML = '<tr><th>Muestra (campo23)</th></tr>';
  tbody.innerHTML = S.muestrasSeleccionadas.map(m =>
    `<tr class="selected"><td class="col-highlight">${esc(m)}</td></tr>`
  ).join('');
}

function volverMuestras() {
  S.ensayosSeleccionados = [];
  setPanels('collapsed','expanded','hidden');
  // Restaurar tabla muestras
  document.getElementById('thead-muestras').innerHTML =
    '<tr><th style="width:32px"><input type="checkbox" id="chk-all-muestras" onchange="selAllMuestras(this)"/></th>' +
    S.colsMuestras.map(c=>`<th>${esc(c)}</th>`).join('') + '</tr>';
  initSearchCols('muestras', S.colsMuestras);
  renderMuestras(S.muestras);
  // Restaurar checks
  S.muestrasSeleccionadas = [];
}

// ═══════════════════════════════════════════════════════════════
//  SECCIÓN 3 — ENSAYOS
// ═══════════════════════════════════════════════════════════════
async function cargarEnsayos() {
  document.getElementById('tbody-ensayos').innerHTML =
    '<tr><td class="empty" colspan="99"><span class="spinner"></span>Cargando…</td></tr>';

  const param = S.muestrasSeleccionadas.join(',');
  const res   = await fetch(`/api/ensayos?muestras=${encodeURIComponent(param)}`);
  const data  = await res.json();
  if (!data.ok) { toast('Error cargando ensayos','err'); return; }

  S.ensayos = data.data;
  S.ensayosSeleccionados = [];
  const cols = S.ensayos.length ? Object.keys(S.ensayos[0]) : ['ID Ensayo','ID Muestra','Ensayo','Observación','Ref/Int','Cantidad','Guia','Estado'];
  S.colsEnsayos = cols;

  document.getElementById('badge-ensayos').textContent = S.ensayos.length;
  document.getElementById('thead-ensayos').innerHTML =
    '<tr><th style="width:32px"><input type="checkbox" id="chk-all-ensayos" onchange="selAllEnsayos(this)"/></th>' +
    cols.map(c=>`<th>${esc(c)}</th>`).join('') +
    '<th style="width:60px">Acción</th></tr>';

  initSearchCols('ensayos', cols);
  renderEnsayos(S.ensayos);
}

function renderEnsayos(rows) {
  const tbody = document.getElementById('tbody-ensayos');
  if (!rows.length) {
    tbody.innerHTML='<tr><td class="empty" colspan="99">Sin ensayos para las muestras seleccionadas</td></tr>';
    return;
  }
  const trs = rows.map(r => {
    const id  = r['ID Ensayo'];
    const est = r['Estado'] || 'Ingeniería';
    const editable = est !== 'Terminado' && est !== 'Cancelado';
    const cells = S.colsEnsayos.map(c => {
      if (c==='Estado') return `<td>${estadoBadge(est)}</td>`;
      return `<td>${esc(r[c])}</td>`;
    }).join('');
    const accion = editable
      ? `<td><button class="btn btn-sm" onclick="abrirModalEnsayo(${id})">Editar</button></td>`
      : `<td></td>`;
    const wrap = document.createElement('tbody');
    wrap.innerHTML = `<tr id="erow-${id}">
      <td><input type="checkbox" class="chk-ensayo" value="${id}" onchange="toggleEnsayo(this)"/></td>
      ${cells}${accion}
    </tr>`;
    const row = wrap.firstElementChild;
    registerRow('ensayos', row, r);
    return row;
  });
  tbody.innerHTML = '';
  trs.forEach(tr => tbody.appendChild(tr));
}

function selAllEnsayos(chk) {
  document.querySelectorAll('.chk-ensayo').forEach(c => {
    c.checked = chk.checked;
    const v = parseInt(c.value);
    if (chk.checked && !S.ensayosSeleccionados.includes(v)) S.ensayosSeleccionados.push(v);
  });
  if (!chk.checked) S.ensayosSeleccionados = [];
  actualizarBtnEstado();
}

function toggleEnsayo(chk) {
  const v = parseInt(chk.value);
  if (chk.checked) { if (!S.ensayosSeleccionados.includes(v)) S.ensayosSeleccionados.push(v); }
  else S.ensayosSeleccionados = S.ensayosSeleccionados.filter(x => x !== v);
  actualizarBtnEstado();
}

function actualizarBtnEstado() {
  document.getElementById('btn-cambiar-estado').disabled = S.ensayosSeleccionados.length === 0;
}

function toggleEstadoMenu() {
  document.getElementById('estado-menu').classList.toggle('open');
}
document.addEventListener('click', e => {
  if (!e.target.closest('.estado-dropdown')) document.getElementById('estado-menu').classList.remove('open');
});

async function cambiarEstados(nuevoEstado) {
  document.getElementById('estado-menu').classList.remove('open');
  if (!S.ensayosSeleccionados.length) return;

  const res  = await fetch('/api/ensayos/estado', {
    method:'PUT', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ ids: S.ensayosSeleccionados, estado: nuevoEstado })
  });
  const data = await res.json();
  if (data.ok) {
    toast(`Estado actualizado a "${nuevoEstado}" (${data.actualizados} ensayos)`);
    await cargarEnsayos();
  } else {
    toast('Error: ' + data.error,'err');
  }
}

// ═══════════════════════════════════════════════════════════════
//  MODAL ENSAYO
// ═══════════════════════════════════════════════════════════════
async function cargarNombreEnsayos() {
  if (S.nombreEnsayos.length) return;
  const res  = await fetch('/api/nombre_ensayos');
  const data = await res.json();
  if (data.ok) S.nombreEnsayos = data.data;
}

function abrirModalEnsayo(ensayoId) {
  S.editingEnsayoId = ensayoId;
  document.getElementById('modal-title').textContent = ensayoId ? 'Editar Ensayo' : 'Agregar Ensayo';
  document.getElementById('edit-ensayo-id').value   = ensayoId || '';
  document.getElementById('inp-cantidad').value     = 1;

  if (ensayoId) {
    // Cargar datos existentes
    const r = S.ensayos.find(e => e['ID Ensayo'] == ensayoId);
    if (r) {
      document.getElementById('inp-ensayo').value   = r['Ensayo'] || '';
      document.getElementById('inp-refint').value   = r['Ref/Int'] || '';
      document.getElementById('inp-obs').value      = r['Observación'] || '';
      document.getElementById('inp-cantidad').value = r['Cantidad'] || 1;
    }
  } else {
    document.getElementById('inp-ensayo').value  = '';
    document.getElementById('inp-refint').value  = '';
    document.getElementById('inp-obs').value     = '';
  }

  document.getElementById('ac-dropdown').style.display = 'none';
  document.getElementById('modal-overlay').classList.add('open');
  cargarNombreEnsayos();
}

function cerrarModal(e) {
  if (e && e.target !== document.getElementById('modal-overlay')) return;
  document.getElementById('modal-overlay').classList.remove('open');
}
function cerrarModalBtn() {
  document.getElementById('modal-overlay').classList.remove('open');
}

function buscarEnsayo(query) {
  const dd = document.getElementById('ac-dropdown');
  if (!query.trim()) { dd.style.display='none'; return; }
  const q = query.toLowerCase();
  const matches = S.nombreEnsayos.filter(e =>
    (e.name_template||'').toLowerCase().includes(q) ||
    (e.default_code||'').toLowerCase().includes(q)
  ).slice(0, 20);

  if (!matches.length) { dd.style.display='none'; return; }
  dd.innerHTML = matches.map(e =>
    `<div class="ac-item" onclick="selEnsayo(${JSON.stringify(e).replace(/"/g,'&quot;')})">
      ${esc(e.name_template)}
      <small>${esc(e.default_code)}</small>
    </div>`
  ).join('');
  dd.style.display = 'block';
}

function selEnsayo(e) {
  document.getElementById('inp-ensayo').value = e.name_template || '';
  document.getElementById('inp-refint').value = e.default_code  || '';
  document.getElementById('inp-obs').value    = e.obseny        || '';
  document.getElementById('ac-dropdown').style.display = 'none';
}

document.addEventListener('click', e => {
  if (!e.target.closest('.autocomplete-wrap')) {
    document.getElementById('ac-dropdown').style.display = 'none';
  }
});

async function guardarEnsayo() {
  const ensayo   = document.getElementById('inp-ensayo').value.trim();
  const refint   = document.getElementById('inp-refint').value.trim();
  const obs      = document.getElementById('inp-obs').value.trim();
  const cantidad = parseInt(document.getElementById('inp-cantidad').value) || 1;

  if (!ensayo) { toast('Selecciona un ensayo del catálogo','err'); return; }

  if (S.editingEnsayoId) {
    // EDITAR
    const res  = await fetch(`/api/ensayos/${S.editingEnsayoId}`, {
      method:'PUT', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ ensayo, ref_int: refint, observacion: obs, cantidad })
    });
    const data = await res.json();
    if (data.ok) { toast('Ensayo actualizado'); cerrarModalBtn(); await cargarEnsayos(); }
    else toast('Error: ' + data.error,'err');
  } else {
    // CREAR para todas las muestras seleccionadas
    const res  = await fetch('/api/ensayos', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({
        muestras: S.muestrasSeleccionadas,
        guia: S.guiaSeleccionada,
        ensayo, ref_int: refint, observacion: obs, cantidad
      })
    });
    const data = await res.json();
    if (data.ok) {
      toast(`${data.creados} ensayo(s) creados`);
      cerrarModalBtn();
      await cargarEnsayos();
    } else toast('Error: ' + data.error,'err');
  }
}

// ═══════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════
cargarGuias();