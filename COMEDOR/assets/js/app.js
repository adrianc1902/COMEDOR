document.addEventListener('DOMContentLoaded', function () {

  // ===== NAV / SECTIONS =====
  const menuLinks = document.querySelectorAll('.nav-link[data-section]');
  menuLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      menuLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      showSection(link.getAttribute('data-section'));
    });
  });
  function showSection(id) {
    document.querySelectorAll('.section').forEach(s => {
      s.classList.toggle('d-none', s.getAttribute('data-section') !== id);
    });
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = id.charAt(0).toUpperCase() + id.slice(1);
  }

  // ====== INSUMOS ======
  const STORAGE_KEY_INSUMOS = 'coffe_break_insumos_v1';
  let insumos = JSON.parse(localStorage.getItem(STORAGE_KEY_INSUMOS) || '[]');
  function saveInsumos(){ localStorage.setItem(STORAGE_KEY_INSUMOS, JSON.stringify(insumos)); }

  if (!insumos.length) {
    insumos = [
      { id: Date.now()+1, nombre: 'Leche Pasteurizada', categoria:'Lácteos', stock:12, unidad:'L', stock_min:5, proveedor:'Distribuidora La Lechera', fecha_ingreso:'2025-10-02', descripcion:'' },
      { id: Date.now()+2, nombre: 'Harina Panadera', categoria:'Otros', stock:30, unidad:'Kg', stock_min:10, proveedor:'Molinos S.A.', fecha_ingreso:'2025-10-01', descripcion:'' }
    ];
    saveInsumos();
  }

  const insTbody = document.querySelector('#insumosTable tbody');
  const insCount = document.getElementById('insumosCount');
  const insPagination = document.getElementById('pagination');
  const insSearch = document.getElementById('searchInput');
  const insFilterCat = document.getElementById('filterCategoria');
  const addForm = document.getElementById('formAddInsumo');
  const editForm = document.getElementById('formEditInsumo');
  const updateStockForm = document.getElementById('formUpdateStock');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  let insPage = 1;
  const insPageSize = 6;
  let insTerm = '';
  let insCat = '';
  let deleteTargetId = null;

  function fmtDate(dateStr) {
    if(!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return d.toISOString().slice(0,10);
  }
  function badgeEstado(stock, min) {
    if (stock <= min) return `<span class="badge bg-danger">Crítico</span>`;
    if (stock <= min*1.5) return `<span class="badge bg-warning">Bajo</span>`;
    return `<span class="badge bg-success">OK</span>`;
  }

  function renderInsumos() {
    let list = insumos.filter(i => {
      const m1 = !insTerm || i.nombre.toLowerCase().includes(insTerm);
      const m2 = !insCat || i.categoria === insCat;
      return m1 && m2;
    });
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total / insPageSize));
    if (insPage > pages) insPage = pages;
    const start = (insPage - 1) * insPageSize;
    const rows = list.slice(start, start + insPageSize);

    insTbody.innerHTML = rows.map((it, idx)=>`
      <tr>
        <td>${start + idx + 1}</td>
        <td>${it.nombre}</td>
        <td>${it.categoria}</td>
        <td>${it.stock}</td>
        <td>${it.unidad}</td>
        <td>${it.stock_min}</td>
        <td>${it.proveedor || '—'}</td>
        <td>${fmtDate(it.fecha_ingreso)}</td>
        <td>${badgeEstado(it.stock, it.stock_min)}</td>
        <td>
          <button class="btn btn-sm btn-outline-primary me-1" data-ins-action="edit" data-id="${it.id}"><i class="fas fa-edit"></i></button>
          <button class="btn btn-sm btn-outline-secondary me-1" data-ins-action="stock" data-id="${it.id}"><i class="fas fa-sync-alt"></i></button>
          <button class="btn btn-sm btn-outline-danger" data-ins-action="del" data-id="${it.id}"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `).join('');

    insPagination.innerHTML = '';
    for(let i=1;i<=pages;i++){
      const li = document.createElement('li');
      li.className = `page-item ${i===insPage?'active':''}`;
      li.innerHTML = `<a class="page-link" href="#" data-ins-page="${i}">${i}</a>`;
      insPagination.appendChild(li);
    }
    insCount.textContent = `${total} insumos encontrados`;
  }

  insPagination?.addEventListener('click', (e)=>{
    const a = e.target.closest('a[data-ins-page]'); if(!a) return; e.preventDefault();
    insPage = Number(a.dataset.insPage); renderInsumos();
  });
  insSearch?.addEventListener('input', (e)=>{ insTerm = e.target.value.toLowerCase(); insPage=1; renderInsumos(); });
  insFilterCat?.addEventListener('change', (e)=>{ insCat = e.target.value; insPage=1; renderInsumos(); });

  addForm?.addEventListener('submit', (e)=>{
    e.preventDefault();
    const f = new FormData(addForm);
    const nuevo = {
      id: Date.now(),
      nombre: f.get('nombre').trim(),
      categoria: f.get('categoria'),
      stock: Number(f.get('stock')||0),
      unidad: f.get('unidad').trim(),
      stock_min: Number(f.get('stock_min')||0),
      proveedor: (f.get('proveedor')||'').trim(),
      fecha_ingreso: f.get('fecha_ingreso'),
      descripcion: (f.get('descripcion')||'').trim()
    };
    if(!nuevo.nombre || !nuevo.categoria) return alert('Complete nombre y categoría.');
    insumos.unshift(nuevo); saveInsumos();
    bootstrap.Modal.getInstance(document.getElementById('addInsumoModal')).hide();
    addForm.reset(); insPage=1; renderInsumos();
  });

  insTbody?.addEventListener('click', (e)=>{
    const btn = e.target.closest('button[data-ins-action]'); if(!btn) return;
    const id = Number(btn.dataset.id);
    const item = insumos.find(x=>x.id===id); if(!item) return;

    if(btn.dataset.insAction==='edit'){
      editForm.elements['id'].value = id;
      editForm.elements['nombre'].value = item.nombre;
      editForm.elements['categoria'].value = item.categoria;
      editForm.elements['stock'].value = item.stock;
      editForm.elements['unidad'].value = item.unidad;
      editForm.elements['stock_min'].value = item.stock_min;
      editForm.elements['proveedor'].value = item.proveedor || '';
      editForm.elements['fecha_ingreso'].value = item.fecha_ingreso || '';
      editForm.elements['descripcion'].value = item.descripcion || '';
      new bootstrap.Modal(document.getElementById('editInsumoModal')).show();
    }
    if(btn.dataset.insAction==='stock'){
      updateStockForm.elements['id'].value = id;
      updateStockForm.elements['ajuste'].value = '';
      updateStockForm.elements['motivo'].value = '';
      new bootstrap.Modal(document.getElementById('updateStockModal')).show();
    }
    if(btn.dataset.insAction==='del'){
      deleteTargetId = id;
      new bootstrap.Modal(document.getElementById('confirmDeleteModal')).show();
    }
  });

  editForm?.addEventListener('submit', (e)=>{
    e.preventDefault();
    const f = new FormData(editForm);
    const id = Number(f.get('id'));
    const idx = insumos.findIndex(x=>x.id===id); if(idx===-1) return;
    insumos[idx] = {
      ...insumos[idx],
      nombre: f.get('nombre').trim(),
      categoria: f.get('categoria'),
      stock: Number(f.get('stock')||0),
      unidad: f.get('unidad').trim(),
      stock_min: Number(f.get('stock_min')||0),
      proveedor: (f.get('proveedor')||'').trim(),
      fecha_ingreso: f.get('fecha_ingreso'),
      descripcion: (f.get('descripcion')||'').trim()
    };
    saveInsumos();
    bootstrap.Modal.getInstance(document.getElementById('editInsumoModal')).hide();
    renderInsumos();
  });

  updateStockForm?.addEventListener('submit', (e)=>{
    e.preventDefault();
    const f = new FormData(updateStockForm);
    const id = Number(f.get('id'));
    const ajuste = Number(f.get('ajuste')||0);
    const idx = insumos.findIndex(x=>x.id===id); if(idx===-1) return;
    insumos[idx].stock = Math.max(0, Number(insumos[idx].stock||0) + ajuste);
    if(ajuste>0) insumos[idx].fecha_ingreso = new Date().toISOString().slice(0,10);
    saveInsumos();
    bootstrap.Modal.getInstance(document.getElementById('updateStockModal')).hide();
    renderInsumos();
  });

  confirmDeleteBtn?.addEventListener('click', ()=>{
    if(deleteTargetId==null) return;
    insumos = insumos.filter(i=>i.id!==deleteTargetId);
    saveInsumos();
    bootstrap.Modal.getInstance(document.getElementById('confirmDeleteModal')).hide();
    deleteTargetId=null; renderInsumos();
  });

  renderInsumos();


  // ====== ENTRADAS ======
  const ENTRADAS_KEY = 'coffe_break_entradas_v1';
  let entradas = JSON.parse(localStorage.getItem(ENTRADAS_KEY) || '[]');
  function saveEntradas(){ localStorage.setItem(ENTRADAS_KEY, JSON.stringify(entradas)); }

  const ENTRADA_DOCSEQ_KEY = 'coffe_break_prov_docseq_v1';
  let docSeq = JSON.parse(localStorage.getItem(ENTRADA_DOCSEQ_KEY) || '{}');
  function saveDocSeq(){ localStorage.setItem(ENTRADA_DOCSEQ_KEY, JSON.stringify(docSeq)); }
  function seriePorTipo(tipo){
    if(tipo==='Factura') return 'F001';
    if(tipo==='Boleta') return 'B001';
    if(tipo==='Guía')   return 'G001';
    return 'O001';
  }
  function nextDocFor(proveedor, tipo){
    const prov = proveedor || '__GEN__';
    const t = tipo || 'Factura';
    docSeq[prov] = docSeq[prov] || {};
    docSeq[prov][t] = docSeq[prov][t] || 1;
    const serie = seriePorTipo(t);
    const correl = String(docSeq[prov][t]).padStart(6,'0');
    return `${serie}-${correl}`;
  }
  function bumpDocFor(proveedor, tipo){
    const prov = proveedor || '__GEN__';
    const t = tipo || 'Factura';
    docSeq[prov] = docSeq[prov] || {};
    docSeq[prov][t] = (docSeq[prov][t] || 1) + 1;
    saveDocSeq();
  }

  const entradasTbody = document.querySelector('#entradasTable tbody');
  const entradasCountEl = document.getElementById('entradasCount');
  const entradasPaginationEl = document.getElementById('entradasPagination');
  const entradaSearch = document.getElementById('searchEntrada');
  const entradaAlertZone = document.getElementById('entradaAlertZone');

  const formAddEntrada = document.getElementById('formAddEntrada');
  const slcProveedor = document.getElementById('entradaProveedor');
  const inpFecha = document.getElementById('entradaFecha');
  const slcTipoDoc = document.getElementById('entradaTipoDoc');
  const inpNroDoc = document.getElementById('entradaNroDoc');
  const inpComp = document.getElementById('entradaComprobante');
  const inpObs = document.getElementById('entradaObs');
  const btnAddItem = document.getElementById('btnAddItem');
  const itemsTbody = document.querySelector('#tablaItemsEntrada tbody');
  const totalSpan = document.getElementById('entradaTotal');

  const detFecha = document.getElementById('detFecha');
  const detProveedor = document.getElementById('detProveedor');
  const detDocumento = document.getElementById('detDocumento');
  const detTbody = document.getElementById('detTbody');
  const detTotal = document.getElementById('detTotal');
  const detComprobante = document.getElementById('detComprobante');

  let entradasPage = 1, entradasPageSize = 6, entradaSearchTerm = '';

  function money(v){ return `S/. ${Number(v||0).toFixed(2)}`; }
  function showEntryAlert(msg,type='success'){
    const id='entryAlert'+Date.now();
    entradaAlertZone.innerHTML = `<div id="${id}" class="alert alert-${type} alert-dismissible fade show py-2" role="alert">${msg}
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    </div>`;
    setTimeout(()=>{ const el=document.getElementById(id); if(el){ new bootstrap.Alert(el).close(); } }, 2500);
  }
  function readFileAsDataURL(file){
    return new Promise((resolve)=>{ if(!file){ resolve(null); return; }
      const fr = new FileReader(); fr.onload = e=>resolve(e.target.result); fr.readAsDataURL(file);
    });
  }
  function proveedorOptions(){
    let provs = JSON.parse(localStorage.getItem('coffe_break_proveedores_v1')||'[]');
    if(!provs.length){
      const set = new Set((insumos||[]).map(i=>i.proveedor).filter(Boolean));
      provs = Array.from(set).map((nombre,idx)=>({id:idx+1,nombre}));
    }
    if(!provs.length){ provs = [{id:1,nombre:'Proveedor Genérico'}]; }
    return provs;
  }
  function fillProveedorSelect(){
    const provs = proveedorOptions();
    slcProveedor && (slcProveedor.innerHTML = `<option value="">Seleccione...</option>` + provs.map(p=>`<option value="${p.nombre}">${p.nombre}</option>`).join(''));
  }
  function insumoOptionsHTML(){
    return (insumos||[]).map(i=>`<option value="${i.id}" data-unidad="${i.unidad}">${i.nombre}</option>`).join('');
  }

  function recalcRow(row){
    const qty = Number(row.querySelector('[data-field="cantidad"]').value||0);
    const cost = Number(row.querySelector('[data-field="costo"]').value||0);
    const sub = qty*cost;
    row.querySelector('[data-field="subtotal"]').textContent = money(sub);
    recalcTotal();
  }
  function recalcTotal(){
    let total = 0;
    itemsTbody?.querySelectorAll('tr').forEach(tr=>{
      const qty = Number(tr.querySelector('[data-field="cantidad"]').value||0);
      const cost = Number(tr.querySelector('[data-field="costo"]').value||0);
      total += qty*cost;
    });
    totalSpan && (totalSpan.textContent = money(total));
  }

  function addItemRow(){
    if(!itemsTbody) return;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><select class="form-select form-select-sm" data-field="insumo" required>
            <option value="">Seleccione...</option>${insumoOptionsHTML()}
          </select></td>
      <td><input type="number" min="0" step="0.01" class="form-control form-control-sm text-end" data-field="cantidad" required></td>
      <td><input type="text" class="form-control form-control-sm" data-field="unidad" readonly></td>
      <td><input type="number" min="0" step="0.01" class="form-control form-control-sm text-end" data-field="costo" required></td>
      <td class="text-end" data-field="subtotal">S/. 0.00</td>
      <td class="text-center"><button type="button" class="btn btn-sm btn-outline-danger" data-action="rm"><i class="fas fa-times"></i></button></td>
    `;
    const sl = tr.querySelector('[data-field="insumo"]');
    sl.addEventListener('change', ()=>{
      const opt = sl.selectedOptions[0];
      tr.querySelector('[data-field="unidad"]').value = opt ? (opt.dataset.unidad||'') : '';
    });
    tr.querySelector('[data-field="cantidad"]').addEventListener('input', ()=>recalcRow(tr));
    tr.querySelector('[data-field="costo"]').addEventListener('input', ()=>recalcRow(tr));
    tr.querySelector('[data-action="rm"]').addEventListener('click', ()=>{ tr.remove(); recalcTotal(); });
    itemsTbody.appendChild(tr);
  }

  document.getElementById('btnAddItem')?.addEventListener('click', (e)=>{ e.preventDefault(); addItemRow(); });
  document.getElementById('addEntradaModal')?.addEventListener('click', (e)=>{
    const btn = e.target.closest('#btnAddItem'); if(btn){ e.preventDefault(); addItemRow(); }
  });

  function renderEntradasTable(){
    if(!entradasTbody) return;
    let list = entradas.filter(e=>{
      if(!entradaSearchTerm) return true;
      const doc = `${e.tipoDoc||''} ${e.nroDoc||''}`.toLowerCase();
      return (e.proveedorNombre||'').toLowerCase().includes(entradaSearchTerm) || doc.includes(entradaSearchTerm);
    });
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total/entradasPageSize));
    if(entradasPage>pages) entradasPage = pages;
    const start=(entradasPage-1)*entradasPageSize;
    const rows = list.slice(start,start+entradasPageSize).map((en,idx)=>`
      <tr>
        <td>${start+idx+1}</td>
        <td>${en.fecha}</td>
        <td>${en.proveedorNombre||'—'}</td>
        <td>${(en.tipoDoc||'')}${en.nroDoc? ' '+en.nroDoc:''}</td>
        <td>${money(en.total)}</td>
        <td>${en.comprobanteUrl? `<a href="${en.comprobanteUrl}" target="_blank" download="Comprobante-${en.nroDoc||en.id}">📎</a>` : '—'}</td>
        <td><span class="badge bg-success">Registrada</span></td>
        <td>
          <button class="btn btn-sm btn-outline-secondary me-1" title="Ver detalle" data-ent-action="view" data-id="${en.id}"><i class="fas fa-search"></i></button>
          <button class="btn btn-sm btn-outline-danger" title="Eliminar" data-ent-action="del" data-id="${en.id}"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `).join('');
    entradasTbody.innerHTML = rows;
    entradasCountEl && (entradasCountEl.textContent = `${total} entradas`);
    renderEntradasPagination(pages);
  }
  function renderEntradasPagination(pages){
    if(!entradasPaginationEl) return;
    entradasPaginationEl.innerHTML = '';
    for(let i=1;i<=pages;i++){
      const li = document.createElement('li');
      li.className = `page-item ${i===entradasPage?'active':''}`;
      li.innerHTML = `<a class="page-link" href="#" data-ent-page="${i}">${i}</a>`;
      entradasPaginationEl.appendChild(li);
    }
  }
  entradasPaginationEl?.addEventListener('click', (e)=>{
    const a = e.target.closest('a[data-ent-page]'); if(!a) return;
    e.preventDefault(); entradasPage = Number(a.dataset.entPage); renderEntradasTable();
  });
  entradaSearch?.addEventListener('input', (e)=>{
    entradaSearchTerm = e.target.value.toLowerCase(); entradasPage=1; renderEntradasTable();
  });

  // Autocompletar N° de documento al seleccionar proveedor o tipo
  function refreshAutoDoc(){
    const prov = slcProveedor?.value || '';
    const tipo = slcTipoDoc?.value || 'Factura';
    if(!prov) return;
    inpNroDoc.value = nextDocFor(prov, tipo);
  }
  slcProveedor?.addEventListener('change', refreshAutoDoc);
  slcTipoDoc?.addEventListener('change', refreshAutoDoc);

  formAddEntrada?.addEventListener('submit', async (e)=>{
    e.preventDefault();

    const rows = Array.from(itemsTbody.querySelectorAll('tr'));
    if(!rows.length){ showEntryAlert('Agrega al menos un insumo.', 'warning'); return; }
    const proveedorNombre = slcProveedor.value.trim();
    const fecha = inpFecha.value;
    if(!proveedorNombre || !fecha){ showEntryAlert('Proveedor y fecha son obligatorios.', 'warning'); return; }

    const items = [];
    for(const tr of rows){
      const insumoId = Number(tr.querySelector('[data-field="insumo"]').value);
      const cantidad = Number(tr.querySelector('[data-field="cantidad"]').value||0);
      const unidad = tr.querySelector('[data-field="unidad"]').value.trim();
      const costo = Number(tr.querySelector('[data-field="costo"]').value||0);
      if(!insumoId || cantidad<=0 || costo<0){ showEntryAlert('Revisa insumo, cantidad y costo.', 'warning'); return; }
      const insumoObj = (insumos||[]).find(x=>x.id===insumoId);
      items.push({
        insumoId,
        nombreInsumo: insumoObj ? insumoObj.nombre : `#${insumoId}`,
        cantidad, unidad, costo, subtotal: cantidad*costo
      });
    }
    const total = items.reduce((a,b)=>a+b.subtotal,0);
    const comprobanteUrl = await readFileAsDataURL(inpComp.files[0]||null);
    const entrada = {
      id: Date.now(),
      fecha,
      proveedorNombre,
      tipoDoc: slcTipoDoc.value,
      nroDoc: inpNroDoc.value.trim() || nextDocFor(proveedorNombre, slcTipoDoc.value),
      obs: inpObs.value.trim(),
      comprobanteUrl,
      items,
      total
    };

    items.forEach(it=>{
      const idx = (insumos||[]).findIndex(x=>x.id===it.insumoId);
      if(idx>-1){
        insumos[idx].stock = Number(insumos[idx].stock||0) + Number(it.cantidad||0);
        insumos[idx].fecha_ingreso = fecha;
      }
    });
    entradas.unshift(entrada); saveEntradas(); saveInsumos();
    bumpDocFor(proveedorNombre, slcTipoDoc.value);

    bootstrap.Modal.getInstance(document.getElementById('addEntradaModal')).hide();
    formAddEntrada.reset(); itemsTbody.innerHTML=''; totalSpan.textContent = money(0);
    renderInsumos(); renderEntradasTable();
    showEntryAlert('Entrada registrada con éxito.');
  });

  entradasTbody?.addEventListener('click', (e)=>{
    const btn = e.target.closest('button[data-ent-action]'); if(!btn) return;
    const id = Number(btn.dataset.id);
    const entry = entradas.find(x=>x.id===id); if(!entry) return;

    if(btn.dataset.entAction==='view'){
      detFecha.textContent = entry.fecha;
      detProveedor.textContent = entry.proveedorNombre || '—';
      detDocumento.textContent = `${entry.tipoDoc||''}${entry.nroDoc? ' '+entry.nroDoc:''}`;
      detTbody.innerHTML = entry.items.map(it=>`
        <tr>
          <td>${it.nombreInsumo}</td>
          <td class="text-end">${Number(it.cantidad).toFixed(2)}</td>
          <td>${it.unidad}</td>
          <td class="text-end">${money(it.costo)}</td>
          <td class="text-end">${money(it.subtotal)}</td>
        </tr>
      `).join('');
      detTotal.textContent = money(entry.total);
      detComprobante.innerHTML = entry.comprobanteUrl ? `<a href="${entry.comprobanteUrl}" target="_blank" download="Comprobante-${entry.nroDoc||entry.id}">📎 Ver comprobante</a>` : '<span class="text-muted">Sin comprobante</span>';
      new bootstrap.Modal(document.getElementById('detalleEntradaModal')).show();
    }
    if(btn.dataset.entAction==='del'){
      if(!confirm('¿Eliminar esta entrada?')) return;
      entry.items.forEach(it=>{
        const idx = (insumos||[]).findIndex(x=>x.id===it.insumoId);
        if(idx>-1){ insumos[idx].stock = Math.max(0, Number(insumos[idx].stock||0) - Number(it.cantidad||0)); }
      });
      entradas = entradas.filter(x=>x.id!==id);
      saveEntradas(); saveInsumos();
      renderInsumos(); renderEntradasTable();
      showEntryAlert('Entrada eliminada.', 'secondary');
    }
  });

  document.getElementById('addEntradaModal')?.addEventListener('show.bs.modal', ()=>{
    fillProveedorSelect();
    itemsTbody.innerHTML=''; totalSpan.textContent = money(0);
    if(!inpFecha.value){ inpFecha.value = new Date().toISOString().slice(0,10); }
    slcTipoDoc.value = 'Factura';
    addItemRow();
  });

  renderEntradasTable();


  // ====== SALIDAS ======
  const SALIDAS_KEY = 'coffe_break_salidas_v1';
  let salidas = JSON.parse(localStorage.getItem(SALIDAS_KEY) || '[]');
  function saveSalidas(){ localStorage.setItem(SALIDAS_KEY, JSON.stringify(salidas)); }

  const salidasTbody = document.querySelector('#salidasTable tbody');
  const salidasCountEl = document.getElementById('salidasCount');
  const salidasPaginationEl = document.getElementById('salidasPagination');
  const salidaSearch = document.getElementById('searchSalida');
  const salidaAlertZone = document.getElementById('salidaAlertZone');

  const formAddSalida = document.getElementById('formAddSalida');
  const salFecha = document.getElementById('salidaFecha');
  const salMotivo = document.getElementById('salidaMotivo');
  const salTipoDoc = document.getElementById('salidaTipoDoc');
  const salNroDoc = document.getElementById('salidaNroDoc');
  const salComp = document.getElementById('salidaComprobante');
  const salResp = document.getElementById('salidaResp');
  const salObs = document.getElementById('salidaObs');
  const btnAddSalidaItem = document.getElementById('btnAddSalidaItem');
  const itemsSalidaTbody = document.querySelector('#tablaItemsSalida tbody');
  const salidaItemsTotal = document.getElementById('salidaItemsTotal');

  const salDetFecha = document.getElementById('salDetFecha');
  const salDetMotivo = document.getElementById('salDetMotivo');
  const salDetDoc = document.getElementById('salDetDoc');
  const salDetResp = document.getElementById('salDetResp');
  const salDetTbody = document.getElementById('salDetTbody');
  const salDetItemsTotal = document.getElementById('salDetItemsTotal');
  const salDetComprobante = document.getElementById('salDetComprobante');

  let salidasPage = 1, salidasPageSize = 6, salidaSearchTerm = '';

  function showSalidaAlert(msg,type='success'){
    const id='salAlert'+Date.now();
    salidaAlertZone.innerHTML = `<div id="${id}" class="alert alert-${type} alert-dismissible fade show py-2" role="alert">${msg}
      <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    </div>`;
    setTimeout(()=>{ const el=document.getElementById(id); if(el){ new bootstrap.Alert(el).close(); } }, 2500);
  }
  function readFile(file){
    return new Promise((resolve)=>{ if(!file){ resolve(null); return; }
      const fr = new FileReader(); fr.onload = e=>resolve(e.target.result); fr.readAsDataURL(file);
    });
  }
  function insumoOptionsSalidaHTML(){
    return (insumos||[]).map(i=>`<option value="${i.id}" data-unidad="${i.unidad}" data-stock="${i.stock}">${i.nombre} (stock: ${i.stock})</option>`).join('');
  }
  function recalcSalidaItems(){
    let total = 0;
    itemsSalidaTbody?.querySelectorAll('tr').forEach(tr=>{
      const qty = Number(tr.querySelector('[data-field="cantidad"]').value||0);
      total += qty>0? qty:0;
    });
    salidaItemsTotal && (salidaItemsTotal.textContent = Number(total).toFixed(2));
  }
  function addSalidaItemRow(){
    if(!itemsSalidaTbody) return;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><select class="form-select form-select-sm" data-field="insumo" required>
            <option value="">Seleccione...</option>${insumoOptionsSalidaHTML()}
          </select></td>
      <td><input type="number" min="0" step="0.01" class="form-control form-control-sm text-end" data-field="cantidad" required></td>
      <td><input type="text" class="form-control form-control-sm" data-field="unidad" readonly></td>
      <td class="text-center"><button type="button" class="btn btn-sm btn-outline-danger" data-action="rm"><i class="fas fa-times"></i></button></td>
    `;
    const sl = tr.querySelector('[data-field="insumo"]');
    sl.addEventListener('change', ()=>{
      const opt = sl.selectedOptions[0];
      tr.querySelector('[data-field="unidad"]').value = opt ? (opt.dataset.unidad||'') : '';
    });
    tr.querySelector('[data-field="cantidad"]').addEventListener('input', ()=>recalcSalidaItems());
    tr.querySelector('[data-action="rm"]').addEventListener('click', ()=>{ tr.remove(); recalcSalidaItems(); });
    itemsSalidaTbody.appendChild(tr);
  }

  btnAddSalidaItem?.addEventListener('click', (e)=>{ e.preventDefault(); addSalidaItemRow(); });
  document.getElementById('addSalidaModal')?.addEventListener('click', (e)=>{
    const btn = e.target.closest('#btnAddSalidaItem'); if(btn){ e.preventDefault(); addSalidaItemRow(); }
  });

  function renderSalidasTable(){
    if(!salidasTbody) return;
    let list = salidas.filter(s=>{
      if(!salidaSearchTerm) return true;
      const doc = `${s.tipoDoc||''} ${s.nroDoc||''}`.toLowerCase();
      return (s.motivo||'').toLowerCase().includes(salidaSearchTerm) || doc.includes(salidaSearchTerm);
    });
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total/salidasPageSize));
    if(salidasPage>pages) salidasPage = pages;
    const start=(salidasPage-1)*salidasPageSize;
    const rows = list.slice(start,start+salidasPageSize).map((sa,idx)=>`
      <tr>
        <td>${start+idx+1}</td>
        <td>${sa.fecha}</td>
        <td>${sa.motivo||'—'}</td>
        <td>${(sa.tipoDoc||'')}${sa.nroDoc? ' '+sa.nroDoc:''}</td>
        <td>${(sa.itemsTotal||0).toFixed(2)}</td>
        <td>${sa.comprobanteUrl? `<a href="${sa.comprobanteUrl}" target="_blank" download="CompSalida-${sa.nroDoc||sa.id}">📎</a>` : '—'}</td>
        <td><span class="badge bg-success">Registrada</span></td>
        <td>
          <button class="btn btn-sm btn-outline-secondary me-1" title="Ver detalle" data-sal-action="view" data-id="${sa.id}"><i class="fas fa-search"></i></button>
          <button class="btn btn-sm btn-outline-danger" title="Eliminar" data-sal-action="del" data-id="${sa.id}"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `).join('');
    salidasTbody.innerHTML = rows;
    salidasCountEl && (salidasCountEl.textContent = `${total} salidas`);
    renderSalidasPagination(pages);
  }
  function renderSalidasPagination(pages){
    if(!salidasPaginationEl) return;
    salidasPaginationEl.innerHTML = '';
    for(let i=1;i<=pages;i++){
      const li = document.createElement('li');
      li.className = `page-item ${i===salidasPage?'active':''}`;
      li.innerHTML = `<a class="page-link" href="#" data-sal-page="${i}">${i}</a>`;
      salidasPaginationEl.appendChild(li);
    }
  }
  salidasPaginationEl?.addEventListener('click', (e)=>{
    const a = e.target.closest('a[data-sal-page]'); if(!a) return;
    e.preventDefault(); salidasPage = Number(a.dataset.salPage); renderSalidasTable();
  });
  salidaSearch?.addEventListener('input', (e)=>{
    salidaSearchTerm = e.target.value.toLowerCase(); salidasPage=1; renderSalidasTable();
  });

  formAddSalida?.addEventListener('submit', async (e)=>{
    e.preventDefault();

    const rows = Array.from(itemsSalidaTbody.querySelectorAll('tr'));
    if(!rows.length){ showSalidaAlert('Agrega al menos un insumo.', 'warning'); return; }
    const fecha = salFecha.value;
    const motivo = salMotivo.value;
    if(!fecha || !motivo){ showSalidaAlert('Fecha y motivo son obligatorios.', 'warning'); return; }

    const items = [];
    for(const tr of rows){
      const insumoId = Number(tr.querySelector('[data-field="insumo"]').value);
      const cantidad = Number(tr.querySelector('[data-field="cantidad"]').value||0);
      const unidad = tr.querySelector('[data-field="unidad"]').value.trim();
      if(!insumoId || cantidad<=0){ showSalidaAlert('Revisa insumo y cantidad.', 'warning'); return; }
      const insumoObj = (insumos||[]).find(x=>x.id===insumoId);
      if(!insumoObj){ showSalidaAlert('Insumo no encontrado.', 'danger'); return; }
      if(cantidad > Number(insumoObj.stock||0)){
        showSalidaAlert(`Stock insuficiente para "${insumoObj.nombre}". Disponible: ${insumoObj.stock}`, 'warning');
        return;
      }
      items.push({
        insumoId,
        nombreInsumo: insumoObj.nombre,
        cantidad, unidad
      });
    }

    const itemsTotal = items.reduce((a,b)=>a + Number(b.cantidad||0), 0);
    const comprobanteUrl = await readFile(salComp.files[0]||null);

    const salida = {
      id: Date.now(),
      fecha,
      motivo,
      tipoDoc: salTipoDoc.value,
      nroDoc: salNroDoc.value.trim(),
      responsable: salResp.value.trim(),
      obs: salObs.value.trim(),
      comprobanteUrl,
      items,
      itemsTotal
    };

    items.forEach(it=>{
      const idx = (insumos||[]).findIndex(x=>x.id===it.insumoId);
      if(idx>-1){
        insumos[idx].stock = Math.max(0, Number(insumos[idx].stock||0) - Number(it.cantidad||0));
      }
    });
    salidas.unshift(salida); saveSalidas(); saveInsumos();

    bootstrap.Modal.getInstance(document.getElementById('addSalidaModal')).hide();
    formAddSalida.reset(); itemsSalidaTbody.innerHTML=''; salidaItemsTotal.textContent = '0';
    renderInsumos(); renderSalidasTable();
    showSalidaAlert('Salida registrada con éxito.');
  });

  salidasTbody?.addEventListener('click', (e)=>{
    const btn = e.target.closest('button[data-sal-action]'); if(!btn) return;
    const id = Number(btn.dataset.id);
    const salida = salidas.find(x=>x.id===id); if(!salida) return;

    if(btn.dataset.salAction==='view'){
      salDetFecha.textContent = salida.fecha;
      salDetMotivo.textContent = salida.motivo || '—';
      salDetDoc.textContent = `${salida.tipoDoc||''}${salida.nroDoc? ' '+salida.nroDoc:''}`;
      salDetResp.textContent = salida.responsable || '—';
      salDetTbody.innerHTML = salida.items.map(it=>`
        <tr>
          <td>${it.nombreInsumo}</td>
          <td class="text-end">${Number(it.cantidad).toFixed(2)}</td>
          <td>${it.unidad}</td>
        </tr>
      `).join('');
      salDetItemsTotal.textContent = (salida.itemsTotal||0).toFixed(2);
      salDetComprobante.innerHTML = salida.comprobanteUrl ? `<a href="${salida.comprobanteUrl}" target="_blank" download="CompSalida-${salida.nroDoc||salida.id}">📎 Ver comprobante</a>` : '<span class="text-muted">Sin comprobante</span>';
      new bootstrap.Modal(document.getElementById('detalleSalidaModal')).show();
    }
    if(btn.dataset.salAction==='del'){
      if(!confirm('¿Eliminar esta salida?')) return;
      salida.items.forEach(it=>{
        const idx = (insumos||[]).findIndex(x=>x.id===it.insumoId);
        if(idx>-1){ insumos[idx].stock = Number(insumos[idx].stock||0) + Number(it.cantidad||0); }
      });
      salidas = salidas.filter(x=>x.id!==id);
      saveSalidas(); saveInsumos();
      renderInsumos(); renderSalidasTable();
      showSalidaAlert('Salida eliminada.', 'secondary');
    }
  });

  document.getElementById('addSalidaModal')?.addEventListener('show.bs.modal', ()=>{
    itemsSalidaTbody.innerHTML=''; salidaItemsTotal.textContent = '0';
    if(!salFecha.value){ salFecha.value = new Date().toISOString().slice(0,10); }
    addSalidaItemRow();
  });

  renderSalidasTable();


  // ====== PROVEEDORES ======
  const PROV_KEY = 'coffe_break_proveedores_v1';
  let proveedores = JSON.parse(localStorage.getItem(PROV_KEY) || '[]');

  const provTbody = document.querySelector('#proveedoresTable tbody');
  const provSearch = document.getElementById('provSearch');
  const provFilterEstado = document.getElementById('provFilterEstado');
  const provCount = document.getElementById('provCount');
  const provPagination = document.getElementById('provPagination');
  const provAlertZone = document.getElementById('provAlertZone');
  const formAddProv = document.getElementById('formAddProveedor');
  const formEditProv = document.getElementById('formEditProveedor');
  const btnImportCSV = document.getElementById('btnImportCSV');
  const provCSVInput  = document.getElementById('provCSVInput');

  let provPage = 1, provPageSize = 6, provQuery = '', provEstado = '';

  function provSave(){ localStorage.setItem(PROV_KEY, JSON.stringify(proveedores)); }
  function provAlert(msg, type='success'){
    if(!provAlertZone) return;
    const id='provAlert'+Date.now();
    provAlertZone.innerHTML = `<div id="${id}" class="alert alert-${type} alert-dismissible fade show py-2" role="alert">
      ${msg}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
    setTimeout(()=>{ const el=document.getElementById(id); if(el){ new bootstrap.Alert(el).close(); } }, 2500);
  }
  function provUniqRUC(val,id){
    if(!val) return true;
    return !proveedores.some(p => (p.ruc||'').trim().toLowerCase() === val.trim().toLowerCase() && p.id!==id);
  }

  function renderProveedores(){
    if(!provTbody) return;
    let list = proveedores.filter(p=>{
      const qOk = !provQuery || (p.nombre||'').toLowerCase().includes(provQuery) || (p.ruc||'').toLowerCase().includes(provQuery);
      const eOk = !provEstado || p.estado === provEstado;
      return qOk && eOk;
    });
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total / provPageSize));
    if(provPage>pages) provPage=pages;
    const start = (provPage-1)*provPageSize;
    const rows = list.slice(start, start+provPageSize);

    provTbody.innerHTML = rows.map((p,idx)=>`
      <tr>
        <td>${start+idx+1}</td>
        <td>${p.nombre||'—'}</td>
        <td>${p.ruc||'—'}</td>
        <td>${p.telefono||'—'}</td>
        <td>${p.email||'—'}</td>
        <td>${p.direccion||'—'}</td>
        <td><span class="badge ${p.estado==='Activo'?'bg-success':'bg-secondary'}">${p.estado||'—'}</span></td>
        <td>
          <button class="btn btn-sm btn-outline-primary me-1" data-prov-action="edit" data-id="${p.id}"><i class="fas fa-edit"></i></button>
          <button class="btn btn-sm btn-outline-danger" data-prov-action="del" data-id="${p.id}"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `).join('');

    provPagination && (provPagination.innerHTML = '');
    if(provPagination){
      for(let i=1;i<=pages;i++){
        const li=document.createElement('li');
        li.className = `page-item ${i===provPage?'active':''}`;
        li.innerHTML = `<a class="page-link" href="#" data-prov-page="${i}">${i}</a>`;
        provPagination.appendChild(li);
      }
    }
    provCount && (provCount.textContent = `${total} proveedores`);
  }

  provPagination?.addEventListener('click', (e)=>{
    const a = e.target.closest('a[data-prov-page]'); if(!a) return;
    e.preventDefault(); provPage=Number(a.dataset.provPage); renderProveedores();
  });
  provSearch?.addEventListener('input', (e)=>{ provQuery = e.target.value.toLowerCase(); provPage=1; renderProveedores(); });
  provFilterEstado?.addEventListener('change', (e)=>{ provEstado = e.target.value; provPage=1; renderProveedores(); });

  provTbody?.addEventListener('click', (e)=>{
    const btn = e.target.closest('button[data-prov-action]'); if(!btn) return;
    const id = Number(btn.dataset.id);
    const idx = proveedores.findIndex(p=>p.id===id); if(idx<0) return;

    if(btn.dataset.provAction==='edit'){
      const p = proveedores[idx];
      formEditProv.elements['id'].value = p.id;
      formEditProv.elements['nombre'].value = p.nombre||'';
      formEditProv.elements['ruc'].value = p.ruc||'';
      formEditProv.elements['telefono'].value = p.telefono||'';
      formEditProv.elements['email'].value = p.email||'';
      formEditProv.elements['estado'].value = p.estado||'Activo';
      formEditProv.elements['direccion'].value = p.direccion||'';
      formEditProv.elements['notas'].value = p.notas||'';
      new bootstrap.Modal(document.getElementById('editProveedorModal')).show();
    }
    if(btn.dataset.provAction==='del'){
      if(!confirm('¿Eliminar proveedor?')) return;
      proveedores.splice(idx,1); provSave(); renderProveedores(); provAlert('Proveedor eliminado','secondary');
    }
  });

  formAddProv?.addEventListener('submit', (e)=>{
    e.preventDefault();
    const f = new FormData(formAddProv);
    const data = {
      id: Date.now(),
      nombre: (f.get('nombre')||'').trim(),
      ruc: (f.get('ruc')||'').trim(),
      telefono: (f.get('telefono')||'').trim(),
      email: (f.get('email')||'').trim(),
      direccion: (f.get('direccion')||'').trim(),
      estado: f.get('estado') || 'Activo',
      notas: (f.get('notas')||'').trim(),
      docs: []
    };
    if(!data.nombre){ provAlert('El nombre es obligatorio','warning'); return; }
    if(data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)){ provAlert('Email inválido','warning'); return; }
    if(!provUniqRUC(data.ruc)){ provAlert('El RUC ya existe','warning'); return; }

    const files = f.getAll('docs') || [];
    const readers = files.filter(fl=>fl && fl.size).map(file => new Promise(res=>{
      const fr = new FileReader(); fr.onload = e=>res({name:file.name, url:e.target.result}); fr.readAsDataURL(file);
    }));

    Promise.all(readers).then(arr=>{
      data.docs = arr;
      proveedores.unshift(data); provSave();
      bootstrap.Modal.getInstance(document.getElementById('addProveedorModal')).hide();
      formAddProv.reset(); renderProveedores(); provAlert('Proveedor agregado');
    });
  });

  formEditProv?.addEventListener('submit', (e)=>{
    e.preventDefault();
    const f = new FormData(formEditProv);
    const id = Number(f.get('id'));
    const idx = proveedores.findIndex(p=>p.id===id); if(idx<0) return;
    const upd = {
      ...proveedores[idx],
      nombre: (f.get('nombre')||'').trim(),
      ruc: (f.get('ruc')||'').trim(),
      telefono: (f.get('telefono')||'').trim(),
      email: (f.get('email')||'').trim(),
      direccion: (f.get('direccion')||'').trim(),
      estado: f.get('estado') || 'Activo',
      notas: (f.get('notas')||'').trim()
    };
    if(!upd.nombre){ provAlert('El nombre es obligatorio','warning'); return; }
    if(upd.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(upd.email)){ provAlert('Email inválido','warning'); return; }
    if(!provUniqRUC(upd.ruc, id)){ provAlert('El RUC ya existe','warning'); return; }

    proveedores[idx] = upd; provSave();
    bootstrap.Modal.getInstance(document.getElementById('editProveedorModal')).hide();
    renderProveedores(); provAlert('Proveedor actualizado');
  });

  if(!proveedores.length){
    proveedores = [
      {id:Date.now(),   nombre:'Distribuidora La Lechera', ruc:'20123456789', telefono:'(01) 555-1234', email:'ventas@lalechera.pe',  direccion:'Av. Central 123', estado:'Activo', notas:'Entrega semanal', docs:[]},
      {id:Date.now()+1, nombre:'Molinos S.A.',             ruc:'20456789123', telefono:'(01) 555-7890', email:'contacto@molinos.com', direccion:'Jr. Trigo 456',   estado:'Activo', notas:'Harinas premium', docs:[]}
    ];
    provSave();
  }

  function parseProvCSV(text){
    const lines = text.split(/\r?\n/).filter(l=>l.trim().length);
    if(!lines.length) return [];
    const header = lines[0].split(',').map(h=>h.trim().toLowerCase());
    const idx = {
      nombre: header.indexOf('nombre'),
      ruc: header.indexOf('ruc'),
      telefono: header.indexOf('telefono'),
      email: header.indexOf('email'),
      direccion: header.indexOf('direccion'),
      estado: header.indexOf('estado'),
      notas: header.indexOf('notas')
    };
    const rows = [];
    for(let i=1;i<lines.length;i++){
      const cols = lines[i].split(',');
      const row = {
        nombre:    idx.nombre   >-1 ? (cols[idx.nombre]   ||'').trim() : '',
        ruc:       idx.ruc      >-1 ? (cols[idx.ruc]      ||'').trim() : '',
        telefono:  idx.telefono >-1 ? (cols[idx.telefono] ||'').trim() : '',
        email:     idx.email    >-1 ? (cols[idx.email]    ||'').trim() : '',
        direccion: idx.direccion>-1 ? (cols[idx.direccion||-1]||'').trim() : '',
        estado:    idx.estado   >-1 ? (cols[idx.estado]   ||'Activo').trim() : 'Activo',
        notas:     idx.notas    >-1 ? (cols[idx.notas]    ||'').trim() : ''
      };
      rows.push(row);
    }
    return rows;
  }
  btnImportCSV?.addEventListener('click', ()=> provCSVInput?.click());
  provCSVInput?.addEventListener('change', ()=>{
    const file = provCSVInput.files && provCSVInput.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = e=>{
      try{
        const rows = parseProvCSV(String(e.target.result||'')); let added=0, skipped=0;
        rows.forEach(r=>{
          if(!r.nombre){ skipped++; return; }
          if(r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)){ skipped++; return; }
          if(!provUniqRUC(r.ruc)){ skipped++; return; }
          proveedores.unshift({ id: Date.now()+Math.random(), ...r, docs: [] }); added++;
        });
        provSave(); renderProveedores();
        provAlert(`Importación completada: ${added} agregado(s), ${skipped} omitido(s).`, 'success');
      }catch{
        provAlert('No se pudo procesar el CSV. Verifica el formato.', 'danger');
      }
      provCSVInput.value = '';
    };
    reader.readAsText(file);
  });

  renderProveedores();

});

// ====== STOCK MÍNIMO ======
(function(){
  const INS_KEY='coffe_break_insumos_v1';
  const REP_KEY='coffe_break_reposiciones_v1';

  const smTbody = document.querySelector('#stockMinimoTable tbody');
  const smCountEl = document.getElementById('smCount');
  const smPagEl = document.getElementById('smPagination');
  const smSearchEl = document.getElementById('smSearch');
  const smFiltroEstado = document.getElementById('smFiltroEstado');
  const smAlertZone = document.getElementById('smAlertZone');
  const btnCSV = document.getElementById('btnExportCSV');
  const fRepo = document.getElementById('formReposicion');

  if(!smTbody) return;

  let insumos = JSON.parse(localStorage.getItem(INS_KEY)||'[]');
  let notas = JSON.parse(localStorage.getItem(REP_KEY)||'{}');
  let smPage=1, smPageSize=8, smQ='', smEstado='';

  function saveNotas(){ localStorage.setItem(REP_KEY, JSON.stringify(notas)); }
  function badge(stock, min){
    if(Number(stock) <= Number(min)) return '<span class="badge bg-danger">Crítico</span>';
    if(Number(stock) <= Number(min)*1.5) return '<span class="badge bg-warning">Bajo</span>';
    return '<span class="badge bg-success">OK</span>';
  }
  function tagEstado(stock, min){
    if(Number(stock) <= Number(min)) return 'Critico';
    if(Number(stock) <= Number(min)*1.5) return 'Bajo';
    return 'OK';
  }
  function alertSM(msg,type='success'){
    const id='smAlert'+Date.now();
    smAlertZone.innerHTML=`<div id="${id}" class="alert alert-${type} alert-dismissible fade show py-2">${msg}<button class="btn-close" data-bs-dismiss="alert"></button></div>`;
    setTimeout(()=>{ const el=document.getElementById(id); if(el){ new bootstrap.Alert(el).close(); } }, 2500);
  }
  function defaultSugerido(it){
    const stock = Number(it.stock||0), min = Number(it.stock_min||0);
    const target = min*2;
    return Math.max(0, target - stock);
  }

  function dataset(){
    insumos = JSON.parse(localStorage.getItem(INS_KEY)||'[]');
    return (insumos||[]).filter(x=>{
      const qOk = !smQ || (x.nombre||'').toLowerCase().includes(smQ) || (x.categoria||'').toLowerCase().includes(smQ);
      const eTag = tagEstado(x.stock, x.stock_min);
      const eOk = !smEstado || smEstado===eTag;
      return qOk && eOk;
    });
  }

  function render(){
    const list = dataset();
    const total=list.length;
    const pages = Math.max(1, Math.ceil(total/smPageSize));
    if(smPage>pages) smPage = pages;
    const start = (smPage-1)*smPageSize;
    const rows = list.slice(start, start+smPageSize);

    smTbody.innerHTML = rows.map((i,idx)=>{
      const sug = (notas[i.id]?.sugerido ?? defaultSugerido(i));
      return `
        <tr>
          <td>${start+idx+1}</td>
          <td>${i.nombre||'—'}</td>
          <td>${i.categoria||'—'}</td>
          <td class="text-end">${Number(i.stock||0)}</td>
          <td>${i.unidad||'—'}</td>
          <td class="text-end">${Number(i.stock_min||0)}</td>
          <td>${i.proveedor||'—'}</td>
          <td>${badge(i.stock, i.stock_min)}</td>
          <td>
            <button class="btn btn-sm btn-outline-primary" data-sm-action="repo" data-id="${i.id}" title="Sugerir reposición">
              <i class="fas fa-lightbulb"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    smPagEl.innerHTML='';
    for(let p=1;p<=pages;p++){
      const li=document.createElement('li');
      li.className=`page-item ${p===smPage?'active':''}`;
      li.innerHTML=`<a class="page-link" href="#" data-sm-page="${p}">${p}</a>`;
      smPagEl.appendChild(li);
    }
    smCountEl.textContent = `${total} insumos`;
  }

  smPagEl.addEventListener('click', (e)=>{
    const a=e.target.closest('a[data-sm-page]'); if(!a) return;
    e.preventDefault(); smPage=Number(a.dataset.smPage); render();
  });
  smSearchEl.addEventListener('input', (e)=>{ smQ=e.target.value.toLowerCase(); smPage=1; render(); });
  smFiltroEstado.addEventListener('change', (e)=>{ smEstado=e.target.value; smPage=1; render(); });

  smTbody.addEventListener('click', (e)=>{
    const btn=e.target.closest('button[data-sm-action]'); if(!btn) return;
    if(btn.dataset.smAction!=='repo') return;
    const id = Number(btn.dataset.id);
    const item = (insumos||[]).find(x=>x.id===id); if(!item) return;
    const modalEl = document.getElementById('reposicionModal');
    if(!modalEl) return;

    fRepo.elements['id'].value = item.id;
    fRepo.elements['nombre'].value = item.nombre||'';
    fRepo.elements['stock'].value = Number(item.stock||0);
    fRepo.elements['stock_min'].value = Number(item.stock_min||0);
    fRepo.elements['sugerido'].value = (notas[item.id]?.sugerido ?? defaultSugerido(item));

    new bootstrap.Modal(modalEl).show();
  });

  fRepo.addEventListener('submit', (e)=>{
    e.preventDefault();
    const f=new FormData(fRepo);
    const id=Number(f.get('id'));
    const sugerido = Number(f.get('sugerido')||0);
    notas[id] = { sugerido, ts: Date.now() };
    saveNotas();
    bootstrap.Modal.getInstance(document.getElementById('reposicionModal')).hide();
    alertSM('Nota de reposición guardada');
    render();
  });

  btnCSV.addEventListener('click', ()=>{
    const rows = [['Insumo','Categoria','Stock','Unidad','StockMin','Proveedor','Estado','Sugerido']];
    dataset().forEach(i=>{
      const estado = (Number(i.stock||0) <= Number(i.stock_min||0)) ? 'Crítico' : (Number(i.stock||0) <= Number(i.stock_min||0)*1.5 ? 'Bajo':'OK');
      const sugerido = (notas[i.id]?.sugerido ?? defaultSugerido(i));
      rows.push([i.nombre||'', i.categoria||'', Number(i.stock||0), i.unidad||'', Number(i.stock_min||0), i.proveedor||'', estado, sugerido]);
    });
    const csv = rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href=url; a.download='stock_minimo.csv'; a.click();
    URL.revokeObjectURL(url);
  });

  render();
})();

// ====== USUARIOS ======
(function(){
  const KEY='coffe_break_usuarios_v1';
  let usuarios = JSON.parse(localStorage.getItem(KEY)||'[]');

  if(!usuarios.length){
    usuarios = [
      {id:1, nombre:'Admin', email:'admin@coffe-break.local', rol:'Administrador', activo:true, lastLogin:'—', password:'admin123'},
      {id:2, nombre:'Almacen', email:'almacen@coffe-break.local', rol:'Almacén', activo:true, lastLogin:'—', password:'almacen123'},
      {id:3, nombre:'Caja', email:'caja@coffe-break.local', rol:'Caja', activo:true, lastLogin:'—', password:'caja123'}
    ];
    localStorage.setItem(KEY, JSON.stringify(usuarios));
  }

  const tbody=document.querySelector('#usuariosTable tbody');
  const usrSearch=document.getElementById('usrSearch');
  const usrFilterRol=document.getElementById('usrFilterRol');
  const usrCount=document.getElementById('usrCount');
  const usrPag=document.getElementById('usrPagination');
  const usrAlertZone=document.getElementById('usrAlertZone');

  const fAdd=document.getElementById('formAddUsuario');
  const fEdit=document.getElementById('formEditUsuario');

  if(!tbody || !fAdd || !fEdit) return;

  let page=1, size=8, q='', rol='';

  function save(){ localStorage.setItem(KEY, JSON.stringify(usuarios)); }
  function alertMsg(msg,type='success'){
    const id='usrAlert'+Date.now();
    usrAlertZone.innerHTML=`<div id="${id}" class="alert alert-${type} alert-dismissible fade show py-2">${msg}<button class="btn-close" data-bs-dismiss="alert"></button></div>`;
    setTimeout(()=>{ const el=document.getElementById(id); if(el){ new bootstrap.Alert(el).close(); } }, 2500);
  }
  function genPwd(len=10){
    const chars='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@$!%*?&';
    let out=''; for(let i=0;i<len;i++) out += chars[Math.floor(Math.random()*chars.length)];
    return out;
  }
  function emailExists(email, id){
    const v=(email||'').trim().toLowerCase();
    return usuarios.some(u=>u.email.trim().toLowerCase()===v && u.id!==id);
  }

  function render(){
    let list = usuarios.filter(u=>{
      const mQ = !q || (u.nombre||'').toLowerCase().includes(q) || (u.email||'').toLowerCase().includes(q) || (u.rol||'').toLowerCase().includes(q);
      const mR = !rol || u.rol===rol;
      return mQ && mR;
    });
    const total=list.length; const pages=Math.max(1, Math.ceil(total/size)); if(page>pages) page=pages;
    const start=(page-1)*size; const rows=list.slice(start,start+size);

    tbody.innerHTML = rows.map((u,idx)=>`
      <tr>
        <td>${start+idx+1}</td>
        <td>${u.nombre}</td>
        <td>${u.email}</td>
        <td>${u.rol}</td>
        <td>${u.activo?'<span class="badge bg-success">Activo</span>':'<span class="badge bg-secondary">Inactivo</span>'}</td>
        <td>${u.lastLogin||'—'}</td>
        <td>
          <button class="btn btn-sm btn-outline-primary me-1" data-usr="edit" data-id="${u.id}"><i class="fas fa-edit"></i></button>
          <button class="btn btn-sm btn-outline-${u.activo?'warning':'success'} me-1" data-usr="toggle" data-id="${u.id}"><i class="fas fa-${u.activo?'ban':'check'}"></i></button>
          <button class="btn btn-sm btn-outline-danger" data-usr="del" data-id="${u.id}"><i class="fas fa-trash"></i></button>
        </td>
      </tr>
    `).join('');

    usrPag.innerHTML='';
    for(let i=1;i<=pages;i++){
      const li=document.createElement('li'); li.className=`page-item ${i===page?'active':''}`; li.innerHTML=`<a class="page-link" href="#" data-p="${i}">${i}</a>`; usrPag.appendChild(li);
    }
    usrCount.textContent = `${total} usuarios`;
  }

  usrPag.addEventListener('click',(e)=>{ const a=e.target.closest('a[data-p]'); if(!a) return; e.preventDefault(); page=Number(a.dataset.p); render(); });
  usrSearch.addEventListener('input', e=>{ q=e.target.value.toLowerCase(); page=1; render(); });
  usrFilterRol.addEventListener('change', e=>{ rol=e.target.value; page=1; render(); });

  tbody.addEventListener('click',(e)=>{
    const btn=e.target.closest('button[data-usr]'); if(!btn) return;
    const id=Number(btn.dataset.id);
    const idx=usuarios.findIndex(u=>u.id===id); if(idx<0) return;

    if(btn.dataset.usr==='edit'){
      const u=usuarios[idx];
      fEdit.elements['id'].value=u.id;
      fEdit.elements['nombre'].value=u.nombre;
      fEdit.elements['email'].value=u.email;
      fEdit.elements['rol'].value=u.rol;
      document.getElementById('usrActivoSwitchEdit').checked = !!u.activo;
      fEdit.elements['password'].value='';
      new bootstrap.Modal(document.getElementById('editUsuarioModal')).show();
    }

    if(btn.dataset.usr==='toggle'){
      usuarios[idx].activo = !usuarios[idx].activo; save(); render();
      alertMsg(`Usuario ${usuarios[idx].activo? 'activado':'desactivado'}`,'secondary');
    }

    if(btn.dataset.usr==='del'){
      if(!confirm('¿Eliminar usuario?')) return;
      usuarios.splice(idx,1); save(); render(); alertMsg('Usuario eliminado','secondary');
    }
  });

  fAdd.addEventListener('submit', (e)=>{
    e.preventDefault();
    const f=new FormData(fAdd);
    const data={
      id: Date.now(),
      nombre: (f.get('nombre')||'').trim(),
      email: (f.get('email')||'').trim(),
      rol: f.get('rol')||'Consulta',
      activo: document.getElementById('usrActivoSwitch').checked,
      password: (f.get('password')||'').trim(),
      lastLogin: '—'
    };
    if(!data.nombre || !data.email || !data.password){ alertMsg('Completa nombre, email y contraseña','warning'); return; }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)){ alertMsg('Email inválido','warning'); return; }
    if(emailExists(data.email)){ alertMsg('Ese email ya existe','warning'); return; }
    if(data.password.length < 6){ alertMsg('La contraseña debe tener al menos 6 caracteres','warning'); return; }

    usuarios.unshift(data); save();
    bootstrap.Modal.getInstance(document.getElementById('addUsuarioModal')).hide();
    fAdd.reset(); render(); alertMsg('Usuario agregado');
  });

  fEdit.addEventListener('submit',(e)=>{
    e.preventDefault();
    const f=new FormData(fEdit);
    const id=Number(f.get('id'));
    const idx=usuarios.findIndex(u=>u.id===id); if(idx<0) return;

    const upd={
      ...usuarios[idx],
      nombre: (f.get('nombre')||'').trim(),
      email: (f.get('email')||'').trim(),
      rol: f.get('rol')||'Consulta',
      activo: document.getElementById('usrActivoSwitchEdit').checked
    };
    const newPwd = (f.get('password')||'').trim();
    if(newPwd && newPwd.length<6){ alertMsg('La nueva contraseña debe tener al menos 6 caracteres','warning'); return; }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(upd.email)){ alertMsg('Email inválido','warning'); return; }
    if(emailExists(upd.email, id)){ alertMsg('Ese email ya existe','warning'); return; }
    if(newPwd) upd.password = newPwd;

    usuarios[idx]=upd; save();
    bootstrap.Modal.getInstance(document.getElementById('editUsuarioModal')).hide();
    render(); alertMsg('Usuario actualizado');
  });

  document.getElementById('btnPwdGen')?.addEventListener('click', ()=>{
    const pwd = genPwd();
    fAdd.elements['password'].value = pwd;
    alertMsg('Contraseña generada');
  });
  document.getElementById('btnPwdGenEdit')?.addEventListener('click', ()=>{
    const pwd = genPwd();
    fEdit.elements['password'].value = pwd;
    alertMsg('Contraseña generada');
  });

  render();
})();

// ====== REPORTES ======
(function(){
  const INS_KEY = 'coffe_break_insumos_v1';
  const ENT_KEY = 'coffe_break_entradas_v1';
  const SAL_KEY = 'coffe_break_salidas_v1';
  const PROV_KEY= 'coffe_break_proveedores_v1';
  const USR_KEY = 'coffe_break_usuarios_v1';
  const REP_NOTES= 'coffe_break_reposiciones_v1';

  const tipoEl   = document.getElementById('repTipo');
  const desdeEl  = document.getElementById('repDesde');
  const hastaEl  = document.getElementById('repHasta');
  const groupEl  = document.getElementById('repGroup');
  const genBtn   = document.getElementById('btnReportGen');
  const csvBtn   = document.getElementById('btnReportCSV');
  const pdfBtn   = document.getElementById('btnReportPDF');

  const theadRow = document.getElementById('repTheadRow');
  const tbody    = document.getElementById('repTbody');
  const countEl  = document.getElementById('repCount');
  const pagEl    = document.getElementById('repPagination');
  const printArea= document.getElementById('repPrintArea');

  const kpiMovs = document.getElementById('kpiMovs');
  const kpiEnt  = document.getElementById('kpiEntradas');
  const kpiSalC = document.getElementById('kpiSalidasCant');
  const kpiTopI = document.getElementById('kpiTopInsumo');

  if(!tipoEl) return;

  let page=1, size=10, currentRows=[], currentHeaders=[];
  function money(n){ return `S/. ${Number(n||0).toFixed(2)}`; }
  function fmt(d){ if(!d) return ''; const x = new Date(d); return isNaN(x)? d : x.toISOString().slice(0,10); }
  function monthKey(d){ const x=new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}`; }

  (function setDefaultRange(){
    const now = new Date(); const y=now.getFullYear(); const m=now.getMonth();
    const first = new Date(y,m,1).toISOString().slice(0,10);
    const last  = new Date(y,m+1,0).toISOString().slice(0,10);
    if(!desdeEl.value) desdeEl.value = first;
    if(!hastaEl.value) hastaEl.value = last;
  })();

  function getLS(key){ return JSON.parse(localStorage.getItem(key)|| '[]'); }
  function inRange(dateStr, d1, d2){
    if(!dateStr) return false;
    const t = new Date(dateStr).getTime();
    const a = d1? new Date(d1).getTime(): -Infinity;
    const b = d2? new Date(d2).getTime():  Infinity;
    return t>=a && t<=b;
  }

  function aggregateMovs(entradas, salidas, group){
    const byInsumo = {};
    const groupMap = {};
    let totalEnt=0, totalSalCant=0, movs=0;

    entradas.forEach(e=>{
      movs++;
      totalEnt += Number(e.total||0);
      if(group==='dia'){ const k=fmt(e.fecha); groupMap[k]=(groupMap[k]||0)+(e.total||0); }
      if(group==='mes'){ const k=monthKey(e.fecha); groupMap[k]=(groupMap[k]||0)+(e.total||0); }
      if(group==='proveedor'){ const k=e.proveedorNombre||'—'; groupMap[k]=(groupMap[k]||0)+(e.total||0); }
      if(group==='insumo'){ e.items.forEach(it=>{ const k=it.nombreInsumo; groupMap[k]=(groupMap[k]||0)+(it.subtotal||0); }); }
      e.items.forEach(it=>{ byInsumo[it.nombreInsumo]=(byInsumo[it.nombreInsumo]||0)+Number(it.cantidad||0); });
    });

    salidas.forEach(s=>{
      movs++;
      const cant = Number(s.itemsTotal|| s.items?.reduce((a,b)=>a+Number(b.cantidad||0),0) || 0);
      totalSalCant += cant;
      if(group==='dia'){ const k=fmt(s.fecha); groupMap[k]=(groupMap[k]||0)+cant; }
      if(group==='mes'){ const k=monthKey(s.fecha); groupMap[k]=(groupMap[k]||0)+cant; }
      if(group==='insumo'){ s.items.forEach(it=>{ const k=it.nombreInsumo; groupMap[k]=(groupMap[k]||0)+Number(it.cantidad||0); }); }
      s.items.forEach(it=>{ byInsumo[it.nombreInsumo]=(byInsumo[it.nombreInsumo]||0)+Number(it.cantidad||0); });
    });

    let topName='—', topVal=0;
    Object.entries(byInsumo).forEach(([k,v])=>{ if(v>topVal){ topVal=v; topName=k; }});

    return { movs, totalEnt, totalSalCant, topName, groupMap };
  }

  function buildTable(tipo, group, d1, d2){
    const insumos = getLS(INS_KEY);
    const entradas = getLS(ENT_KEY).filter(e=>inRange(e.fecha,d1,d2));
    const salidas  = getLS(SAL_KEY).filter(s=>inRange(s.fecha,d1,d2));
    const proveedores = getLS(PROV_KEY);
    const usuarios = getLS(USR_KEY);
    const repos = JSON.parse(localStorage.getItem(REP_NOTES)||'{}');

    const agg = aggregateMovs(entradas, salidas, group);
    kpiMovs.textContent = agg.movs;
    kpiEnt.textContent  = money(agg.totalEnt);
    kpiSalC.textContent = Number(agg.totalSalCant||0).toFixed(2);
    kpiTopI.textContent = agg.topName || '—';

    let headers=[], rows=[];

    if(tipo==='entradas'){
      headers = ['Fecha','Proveedor','Documento','Total'];
      rows = entradas.map(e=>[ fmt(e.fecha), e.proveedorNombre||'—', `${e.tipoDoc||''}${e.nroDoc? ' '+e.nroDoc:''}`, money(e.total) ]);
    }
    else if(tipo==='salidas'){
      headers = ['Fecha','Motivo','Documento','Ítems'];
      rows = salidas.map(s=>[ fmt(s.fecha), s.motivo||'—', `${s.tipoDoc||''}${s.nroDoc? ' '+s.nroDoc:''}`, Number(s.itemsTotal||0).toFixed(2) ]);
    }
    else if(tipo==='movimientos'){
      headers = ['Tipo','Fecha','Referencia','Detalle','Monto/Cant.'];
      const A = entradas.map(e=>({tipo:'Entrada', fecha:fmt(e.fecha), ref:`${e.tipoDoc||''}${e.nroDoc? ' '+e.nroDoc:''}`, det:(e.proveedorNombre||'—'), val: money(e.total)}));
      const B = salidas.map(s=>({tipo:'Salida',  fecha:fmt(s.fecha), ref:`${s.tipoDoc||''}${s.nroDoc? ' '+s.nroDoc:''}`, det:(s.motivo||'—'),              val: Number(s.itemsTotal||0).toFixed(2)}));
      rows = [...A, ...B].sort((x,y)=> x.fecha<y.fecha? -1: x.fecha>y.fecha? 1: 0).map(o=>[o.tipo,o.fecha,o.ref,o.det,o.val]);
    }
    else if(tipo==='stockmin'){
      headers = ['Insumo','Categoría','Stock','Mínimo','Estado','Sugerido'];
      rows = (insumos||[]).map(i=>{
        const stock=Number(i.stock||0), min=Number(i.stock_min||0);
        const estado = stock<=min? 'Crítico' : (stock<=min*1.5? 'Bajo':'OK');
        const sug = (repos[i.id]?.sugerido ?? Math.max(0, min*2 - stock));
        return [i.nombre||'—', i.categoria||'—', stock, min, estado, Number(sug||0).toFixed(2)];
      });
    }
    else if(tipo==='proveedores'){
      headers = ['Nombre','RUC','Estado','Email','Teléfono'];
      rows = (proveedores||[]).map(p=>[p.nombre||'—', p.ruc||'—', p.estado||'—', p.email||'—', p.telefono||'—']);
    }
    else if(tipo==='usuarios'){
      headers = ['Nombre','Email','Rol','Estado','Último acceso'];
      rows = (usuarios||[]).map(u=>[u.nombre, u.email, u.rol, (u.activo?'Activo':'Inactivo'), u.lastLogin||'—']);
    }

    if(['entradas','salidas','movimientos'].includes(tipo)){
      const grouped = {};
      if(group==='dia' || group==='mes'){
        const toKey = group==='dia'? (d)=>fmt(d) : (d)=>monthKey(d);
        if(tipo!=='salidas'){
          entradas.forEach(e=>{
            const k=toKey(e.fecha); grouped[k] = grouped[k]||{Entradas:0, Salidas:0};
            grouped[k].Entradas += Number(e.total||0);
          });
        }
        if(tipo!=='entradas'){
          salidas.forEach(s=>{
            const k=toKey(s.fecha); grouped[k] = grouped[k]||{Entradas:0, Salidas:0};
            grouped[k].Salidas += Number(s.itemsTotal||0);
          });
        }
        headers = ['Periodo','Entradas (S/.)','Salidas (cant.)'];
        rows = Object.entries(grouped).sort(([a],[b])=> a<b? -1: 1).map(([k,v])=>[k, money(v.Entradas), Number(v.Salidas||0).toFixed(2)]);
      }
      if(group==='insumo'){
        const g = {};
        entradas.forEach(e=> e.items.forEach(it=>{
          const k=it.nombreInsumo; g[k]=g[k]||{EntradaSoles:0, SalidaCant:0};
          g[k].EntradaSoles += Number(it.subtotal||0);
        }));
        salidas.forEach(s=> s.items.forEach(it=>{
          const k=it.nombreInsumo; g[k]=g[k]||{EntradaSoles:0, SalidaCant:0};
          g[k].SalidaCant += Number(it.cantidad||0);
        }));
        headers = ['Insumo','Entradas (S/.)','Salidas (cant.)'];
        rows = Object.entries(g).map(([k,v])=>[k, money(v.EntradaSoles), Number(v.SalidaCant||0).toFixed(2)]);
      }
      if(group==='proveedor' && tipo!=='salidas'){
        const g={};
        entradas.forEach(e=>{
          const k=e.proveedorNombre||'—'; g[k]=(g[k]||0)+Number(e.total||0);
        });
        headers = ['Proveedor','Total Entradas (S/.)'];
        rows = Object.entries(g).sort((a,b)=> b[1]-a[1]).map(([k,v])=>[k, money(v)]);
      }
    }

    currentHeaders = headers;
    currentRows = rows;
    drawTable(headers, rows);
  }

  function drawTable(headers, rows){
    theadRow.innerHTML = headers.map(h=>`<th>${h}</th>`).join('');
    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total/size));
    if(page>pages) page=pages;
    const start=(page-1)*size;
    const slice=rows.slice(start, start+size);

    tbody.innerHTML = slice.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('');
    countEl.textContent = `${total} registros`;
    pagEl.innerHTML='';
    for(let i=1;i<=pages;i++){
      const li=document.createElement('li');
      li.className=`page-item ${i===page?'active':''}`;
      li.innerHTML=`<a class="page-link" href="#" data-rp="${i}">${i}</a>`;
      pagEl.appendChild(li);
    }
  }

  pagEl?.addEventListener('click',(e)=>{
    const a=e.target.closest('a[data-rp]'); if(!a) return; e.preventDefault();
    page = Number(a.dataset.rp)||1; drawTable(currentHeaders, currentRows);
  });

  genBtn?.addEventListener('click', ()=>{
    page=1;
    buildTable(tipoEl.value, groupEl.value, desdeEl.value, hastaEl.value);
  });

  csvBtn?.addEventListener('click', ()=>{
    if(!currentHeaders.length) return;
    const rows = [currentHeaders, ...currentRows];
    const csv = rows.map(r=> r.map(v=> `"${String(v).replaceAll('"','""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download=`reporte_${tipoEl.value}.csv`; a.click();
    URL.revokeObjectURL(url);
  });

  pdfBtn?.addEventListener('click', ()=>{
    if(!currentHeaders.length) return;
    const titulo = `Reporte: ${tipoEl.value.toUpperCase()} (${desdeEl.value||'—'} a ${hastaEl.value||'—'})`;
    const kpis = `
      <div style="display:flex;gap:12px;margin-bottom:10px;">
        <div style="padding:8px 12px;border:1px solid #ddd;border-radius:6px;"><div style="font-size:12px;color:#666">Movs</div><div style="font-weight:700">${kpiMovs.textContent}</div></div>
        <div style="padding:8px 12px;border:1px solid #ddd;border-radius:6px;"><div style="font-size:12px;color:#666">Entradas</div><div style="font-weight:700">${kpiEnt.textContent}</div></div>
        <div style="padding:8px 12px;border:1px solid #ddd;border-radius:6px;"><div style="font-size:12px;color:#666">Salidas (cant.)</div><div style="font-weight:700">${kpiSalC.textContent}</div></div>
        <div style="padding:8px 12px;border:1px solid #ddd;border-radius:6px;"><div style="font-size:12px;color:#666">Top insumo</div><div style="font-weight:700">${kpiTopI.textContent}</div></div>
      </div>`;
    const table = `
      <table style="width:100%;border-collapse:collapse;font-size:12px">
        <thead>
          <tr>${currentHeaders.map(h=>`<th style="text-align:left;border:1px solid #ddd;padding:6px;background:#f6f6f6">${h}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${currentRows.map(r=>`<tr>${r.map(c=>`<td style="border:1px solid #ddd;padding:6px">${c}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>`;
    printArea.innerHTML = `
      <div style="font-family:Arial,Helvetica,sans-serif;padding:16px">
        <h3 style="margin:0 0 6px 0">${titulo}</h3>
        <div style="font-size:12px;color:#666;margin-bottom:6px">Generado: ${new Date().toLocaleString()}</div>
        ${kpis}
        ${table}
      </div>`;
    const w = window.open('', '_blank');
    w.document.write(`<html><head><title>${titulo}</title></head><body>${printArea.innerHTML}</body></html>`);
    w.document.close();
    w.focus();
    w.print();
    w.close();
  });

  buildTable(tipoEl.value, groupEl.value, desdeEl.value, hastaEl.value);
})();

// ====== DASHBOARD ======
(function(){
  const INS_KEY='coffe_break_insumos_v1';
  const ENT_KEY='coffe_break_entradas_v1';
  const SAL_KEY='coffe_break_salidas_v1';

  const elInsumos = document.getElementById('dbInsumosCount');
  const elStockVal = document.getElementById('dbStockValuado');
  const elEntSoles = document.getElementById('dbEntradasSoles');
  const elSalCant  = document.getElementById('dbSalidasCant');
  const dDesde = document.getElementById('dbDesde');
  const dHasta = document.getElementById('dbHasta');
  const btnAplicar = document.getElementById('dbAplicar');

  const barEmpty = document.getElementById('barEmptyState');
  const pieEmpty = document.getElementById('pieEmptyState');

  const ctxBar = document.getElementById('chartEntradasMes');
  const ctxPie = document.getElementById('chartTopInsumos');

  if(!ctxBar || !ctxPie) return;

  const money = (n)=>`S/. ${Number(n||0).toFixed(2)}`;
  const fmt = (d)=>{ if(!d) return ''; const x=new Date(d); return isNaN(x)? d : x.toISOString().slice(0,10); };
  const monthKey = (d)=>{ const x=new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}`; };
  const inRange = (dateStr, d1, d2)=>{
    if(!dateStr) return false;
    const t=new Date(dateStr).getTime();
    const a=d1? new Date(d1).getTime(): -Infinity;
    const b=d2? new Date(d2).getTime():  Infinity;
    return t>=a && t<=b;
  };

  (function setDefaultRange(){
    const now = new Date();
    const d2 = now.toISOString().slice(0,10);
    const d1 = new Date(now.getTime()-29*24*60*60*1000).toISOString().slice(0,10);
    if(!dDesde.value) dDesde.value = d1;
    if(!dHasta.value) dHasta.value = d2;
  })();

  let barChart=null, pieChart=null;

  function destroyCharts(){
    if(barChart){ barChart.destroy(); barChart=null; }
    if(pieChart){ pieChart.destroy(); pieChart=null; }
  }

  function costoPromedioPorInsumo(entradas){
    const map = {};
    entradas.forEach(e=>{
      (e.items||[]).forEach(it=>{
        const id = it.insumoId;
        if(!id) return;
        map[id] = map[id] || {q:0, s:0};
        map[id].q += Number(it.cantidad||0);
        map[id].s += Number(it.subtotal|| (Number(it.cantidad||0)*Number(it.costo||0)));
      });
    });
    const avg={};
    Object.entries(map).forEach(([id,{q,s}])=>{
      avg[id] = q>0 ? (s/q) : 0;
    });
    return avg;
  }

  function computeKPIs(desde, hasta){
    const insumos = JSON.parse(localStorage.getItem(INS_KEY)||'[]');
    const entradas = JSON.parse(localStorage.getItem(ENT_KEY)||'[]').filter(e=>inRange(e.fecha,desde,hasta));
    const salidas  = JSON.parse(localStorage.getItem(SAL_KEY)||'[]').filter(s=>inRange(s.fecha,desde,hasta));

    elInsumos.textContent = insumos.length;

    const allEntradas = JSON.parse(localStorage.getItem(ENT_KEY)||'[]');
    const avgMap = costoPromedioPorInsumo(allEntradas);
    let stockVal=0;
    (insumos||[]).forEach(i=>{
      const avg = avgMap[i.id] ?? 0;
      stockVal += Number(i.stock||0) * Number(avg||0);
    });
    elStockVal.textContent = money(stockVal);

    const entTotal = entradas.reduce((a,e)=>a + Number(e.total||0), 0);
    elEntSoles.textContent = money(entTotal);

    const salCant = salidas.reduce((a,s)=> a + (Number(s.itemsTotal||0) || (s.items||[]).reduce((x,y)=>x+Number(y.cantidad||0),0)), 0);
    elSalCant.textContent = Number(salCant).toFixed(2);

    return {insumos, entradas, salidas, allEntradas};
  }

  function renderBar(entradas){
    const now=new Date();
    const labels=[];
    const map={};
    for(let i=5;i>=0;i--){
      const d=new Date(now.getFullYear(), now.getMonth()-i, 1);
      const k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      labels.push(k);
      map[k]=0;
    }
    entradas.forEach(e=>{
      const k=monthKey(e.fecha);
      if(map[k]!==undefined){ map[k]+= Number(e.total||0); }
    });
    const data = labels.map(k=> Number(map[k]||0));

    barEmpty.style.display = data.every(v=>v===0) ? 'block':'none';

    barChart = new Chart(ctxBar, {
      type: 'bar',
      data: {
        labels,
        datasets: [{ label: 'Entradas (S/.)', data }]
      },
      options: {
        responsive:true,
        maintainAspectRatio:false,
        scales: {
          y: { beginAtZero:true }
        },
        plugins: {
          legend: { display:false },
          tooltip: { callbacks: {
            label: (ctx)=> `S/. ${Number(ctx.parsed.y||0).toFixed(2)}`
          } }
        }
      }
    });
  }

  function renderPie(salidas){
    const map={};
    salidas.forEach(s=> (s.items||[]).forEach(it=>{
      map[it.nombreInsumo] = (map[it.nombreInsumo]||0) + Number(it.cantidad||0);
    }));
    const entries = Object.entries(map).sort((a,b)=> b[1]-a[1]).slice(0,5);
    const labels = entries.map(([k])=>k);
    const values = entries.map(([,v])=> Number(v||0));

    pieEmpty.style.display = values.length===0 ? 'block':'none';

    pieChart = new Chart(ctxPie, {
      type: 'pie',
      data: {
        labels,
        datasets: [{ data: values }]
      },
      options: {
        responsive:true,
        maintainAspectRatio:false,
        plugins: {
          legend: { position:'bottom' },
          tooltip: { callbacks: {
            label: (ctx)=> `${ctx.label}: ${Number(ctx.parsed||0).toFixed(2)}`
          } }
        }
      }
    });
  }

  function refresh(){
    destroyCharts();
    const desde = dDesde.value, hasta = dHasta.value;
    const { entradas, salidas } = computeKPIs(desde, hasta);
    renderBar(entradas);
    renderPie(salidas);
  }

  btnAplicar?.addEventListener('click', refresh);
  refresh();
})();
(function(){
  function resizeAllCharts(){
    if (window.Chart && Chart.instances) {
      const inst = Chart.instances;
      const charts = Array.isArray(inst) ? inst : Object.values(inst);
      charts.forEach(ch => { try{ ch.resize(); }catch(e){} });
    }
  }

  window.addEventListener('resize', () => {
    clearTimeout(window.__chartReflowTimer__);
    window.__chartReflowTimer__ = setTimeout(resizeAllCharts, 120);
  });

  document.addEventListener('collapsed.lte.pushmenu', () => {
    setTimeout(resizeAllCharts, 180);
  });
  document.addEventListener('expanded.lte.pushmenu', () => {
    setTimeout(resizeAllCharts, 180);
  });

  document.querySelectorAll('.modal').forEach(m=>{
    m.addEventListener('shown.bs.modal', ()=> setTimeout(resizeAllCharts, 120));
  });

  setTimeout(resizeAllCharts, 200);
})();
