const csrfToken = document.querySelector('meta[name="_csrf"]').content;
const csrfHeader = document.querySelector('meta[name="_csrf_header"]').content;
const msg = document.getElementById('msg');
const modalCliente = document.getElementById('modal-cliente');
const filtroTexto = document.getElementById('filtro-texto');
const filtroEstado = document.getElementById('filtro-estado');

const ESTADOS = [
    ['RECIBIDO', 'Recibido'],
    ['EN_DIAGNOSTICO', 'En diagnóstico'],
    ['EN_REPARACION', 'En reparación'],
    ['LISTO_PARA_RETIRAR', 'Listo para retirar'],
    ['ENTREGADO', 'Entregado'],
    ['CANCELADO', 'Cancelado'],
];

const TOGGLE_PANELS = ['panel-cliente', 'panel-tecnico', 'panel-orden'];

let ordenesCache = [];
let grupoFiltroActivo = 'TODOS';
let notifyTimer = null;

async function api(url, options = {}) {
    const res = await fetch(url, {
        ...options,
        headers: { 'Content-Type': 'application/json', [csrfHeader]: csrfToken },
    });
    // Sesión expirada: Spring redirige a "/" y fetch lo sigue con un 200 HTML, no un 401
    if (res.redirected) { location.href = '/'; return null; }
    if (res.status === 204) return null;
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error ?? `Error ${res.status}`);
    return body;
}

function scheduleNotifyHide() {
    clearTimeout(notifyTimer);
    if (msg.hidden || msg.classList.contains('alert-error')) return;
    notifyTimer = setTimeout(() => { msg.hidden = true; }, 4500);
}

function notify(text, isError = false) {
    msg.textContent = text;
    msg.classList.toggle('alert-error', isError);
    msg.hidden = false;
    scheduleNotifyHide();
}

msg.title = 'Clic para cerrar';
msg.addEventListener('click', () => {
    clearTimeout(notifyTimer);
    msg.hidden = true;
});
msg.addEventListener('mouseenter', () => clearTimeout(notifyTimer));
msg.addEventListener('mouseleave', scheduleNotifyHide);

function formToObject(form) {
    return Object.fromEntries(new FormData(form));
}

async function cargarClientes() {
    const clientes = await api('/api/clientes');
    document.getElementById('o-cliente')
        .replaceChildren(...clientes.map(c => new Option(c.nombre, c.id)));
}

async function cargarTecnicos() {
    const tecnicos = await api('/api/tecnicos');
    // Opción vacía: se envía tecnicoId null y la orden queda sin asignar
    document.getElementById('o-tecnico')
        .replaceChildren(new Option('Sin asignar', ''), ...tecnicos.map(t => new Option(t.nombre, t.id)));
}

function actualizarResumen() {
    const total = ordenesCache.length;
    const recibidas = ordenesCache.filter(o => o.estadoOrden === 'RECIBIDO').length;
    const proceso = ordenesCache.filter(o => o.estadoOrden === 'EN_DIAGNOSTICO' || o.estadoOrden === 'EN_REPARACION').length;
    const listas = ordenesCache.filter(o => o.estadoOrden === 'LISTO_PARA_RETIRAR' || o.estadoOrden === 'ENTREGADO').length;

    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-recibidas').textContent = recibidas;
    document.getElementById('stat-proceso').textContent = proceso;
    document.getElementById('stat-listas').textContent = listas;
}

function coincideGrupo(orden) {
    if (grupoFiltroActivo === 'TODOS') return true;
    if (grupoFiltroActivo === 'RECIBIDO') return orden.estadoOrden === 'RECIBIDO';
    if (grupoFiltroActivo === 'PROCESO') {
        return orden.estadoOrden === 'EN_DIAGNOSTICO' || orden.estadoOrden === 'EN_REPARACION';
    }
    if (grupoFiltroActivo === 'LISTO') {
        return orden.estadoOrden === 'LISTO_PARA_RETIRAR' || orden.estadoOrden === 'ENTREGADO';
    }
    return true;
}

function obtenerOrdenesFiltradas() {
    const q = filtroTexto.value.trim().toLowerCase();
    const estadoSel = filtroEstado.value;

    return ordenesCache.filter(o => {
        if (!coincideGrupo(o)) return false;
        if (estadoSel && o.estadoOrden !== estadoSel) return false;
        if (!q) return true;
        const texto = [
            o.codigoSeguimiento,
            o.dispositivo,
            o.clienteNombre,
            o.tecnicoNombre,
            o.estadoEtiqueta,
        ].filter(Boolean).join(' ').toLowerCase();
        return texto.includes(q);
    });
}

function renderizarOrdenes() {
    const filtradas = obtenerOrdenesFiltradas();
    const tbody = document.getElementById('ordenes');
    const vacio = document.getElementById('ordenes-vacio');
    const count = document.getElementById('ordenes-count');

    count.textContent = `(${filtradas.length}/${ordenesCache.length})`;
    vacio.hidden = filtradas.length > 0;
    vacio.textContent = ordenesCache.length === 0
        ? 'Todavía no hay órdenes registradas.'
        : 'No hay órdenes que coincidan con el filtro.';

    tbody.replaceChildren(...filtradas.map(o => {
        const tr = document.createElement('tr');

        const idTd = document.createElement('td');
        idTd.textContent = o.id;
        tr.append(idTd);

        const codigoTd = document.createElement('td');
        const codigoBtn = document.createElement('button');
        codigoBtn.type = 'button';
        codigoBtn.className = 'code-link';
        codigoBtn.textContent = o.codigoSeguimiento; // textContent, nunca innerHTML: los datos vienen de usuarios
        codigoBtn.title = 'Ver detalle del cliente y equipo';
        codigoBtn.addEventListener('click', () => abrirModalCliente(o));

        const dispositivoSub = document.createElement('span');
        dispositivoSub.className = 'order-device-sub';
        dispositivoSub.textContent = o.dispositivo ?? '';

        codigoTd.append(codigoBtn, dispositivoSub);
        tr.append(codigoTd);

        const cerrada = o.estadoOrden === 'ENTREGADO' || o.estadoOrden === 'CANCELADO';

        const estadoTd = document.createElement('td');
        const select = document.createElement('select');
        select.className = 'order-status';
        select.dataset.status = o.estadoOrden ?? '';
        select.setAttribute('aria-label', `Estado de la orden ${o.codigoSeguimiento}`);
        for (const [valor, etiqueta] of ESTADOS) {
            select.append(new Option(etiqueta, valor));
        }
        if (o.estadoOrden && !ESTADOS.some(([valor]) => valor === o.estadoOrden)) {
            select.append(new Option(o.estadoEtiqueta ?? o.estadoOrden, o.estadoOrden));
        }
        select.value = o.estadoOrden ?? '';
        select.disabled = cerrada;
        estadoTd.append(select);
        tr.append(estadoTd);

        const obsTd = document.createElement('td');
        const ultimaObs = o.historial?.find(h => h.observaciones && h.observaciones.trim())?.observaciones;
        const obsTexto = document.createElement('span');
        obsTexto.className = 'order-obs-text';
        obsTexto.textContent = ultimaObs || 'Sin observaciones';

        const obsInput = document.createElement('input');
        obsInput.type = 'text';
        obsInput.className = 'order-obs';
        obsInput.placeholder = cerrada ? 'Orden cerrada' : 'Agregar observación...';
        obsInput.setAttribute('aria-label', `Observaciones para la orden ${o.codigoSeguimiento}`);
        obsInput.disabled = cerrada;

        obsTd.append(obsTexto, obsInput);
        tr.append(obsTd);

        const acciones = document.createElement('td');
        const accionesWrap = document.createElement('div');
        accionesWrap.className = 'order-actions';

        const guardar = document.createElement('button');
        guardar.type = 'button';
        guardar.className = 'btn btn-primary btn-sm';
        guardar.textContent = 'Guardar';
        guardar.disabled = cerrada;

        const syncDirty = () => {
            const dirty = select.value !== o.estadoOrden || obsInput.value.trim().length > 0;
            tr.classList.toggle('is-dirty', dirty);
            select.dataset.status = select.value;
        };

        select.addEventListener('change', syncDirty);
        obsInput.addEventListener('input', syncDirty);

        guardar.addEventListener('click', () => guardarOrden(o.id, select, o.estadoOrden, obsInput, guardar));
        obsInput.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                e.preventDefault();
                guardarOrden(o.id, select, o.estadoOrden, obsInput, guardar);
            }
        });

        const borrar = document.createElement('button');
        borrar.type = 'button';
        borrar.className = 'btn btn-secondary btn-sm';
        borrar.textContent = 'Eliminar';
        borrar.addEventListener('click', () => eliminarOrden(o.id));

        accionesWrap.append(guardar, borrar);
        acciones.append(accionesWrap);
        tr.append(acciones);
        return tr;
    }));
}

async function cargarOrdenes() {
    ordenesCache = await api('/api/ordenes');
    actualizarResumen();
    renderizarOrdenes();
}

function formatearFecha(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function abrirModalCliente(orden) {
    document.getElementById('modal-codigo').textContent = orden.codigoSeguimiento ?? '—';
    document.getElementById('modal-nombre-cliente').textContent = orden.clienteNombre ?? 'Sin cliente';
    document.getElementById('modal-dispositivo').textContent = orden.dispositivo ?? '—';
    document.getElementById('modal-problema').textContent = orden.problemaReportado ?? '—';
    document.getElementById('modal-telefono').textContent = orden.clienteTelefono ?? '—';
    document.getElementById('modal-tecnico').textContent = orden.tecnicoNombre ?? 'Sin asignar';

    const copyBtn = document.getElementById('copiar-codigo-modal');
    copyBtn.textContent = 'Copiar';
    copyBtn.dataset.copyCode = orden.codigoSeguimiento ?? '';

    const listaHistorial = document.getElementById('modal-historial');
    const historial = orden.historial ?? [];
    if (historial.length === 0) {
        const li = document.createElement('li');
        li.className = 'history-item';
        li.textContent = 'Sin movimientos registrados.';
        listaHistorial.replaceChildren(li);
    } else {
        listaHistorial.replaceChildren(...historial.map(h => {
            const li = document.createElement('li');
            li.className = 'history-item';

            const cabecera = document.createElement('div');
            cabecera.className = 'history-head';

            const cambio = document.createElement('strong');
            const desde = h.estadoAnteriorEtiqueta ?? 'Inicio';
            const hacia = h.estadoNuevoEtiqueta ?? h.estadoNuevo ?? '';
            cambio.textContent = desde === hacia ? hacia : `${desde} → ${hacia}`;

            const fecha = document.createElement('span');
            fecha.className = 'history-date';
            fecha.textContent = formatearFecha(h.fechaCambio);

            cabecera.append(cambio, fecha);
            li.append(cabecera);

            if (h.observaciones && h.observaciones.trim()) {
                const obs = document.createElement('p');
                obs.className = 'history-obs';
                obs.textContent = h.observaciones;
                li.append(obs);
            }
            return li;
        }));
    }

    modalCliente.showModal();
}

document.getElementById('copiar-codigo-modal').addEventListener('click', async e => {
    const code = e.currentTarget.dataset.copyCode;
    if (!code || !navigator.clipboard) return;
    try {
        await navigator.clipboard.writeText(code);
        e.currentTarget.textContent = '¡Copiado!';
        setTimeout(() => { e.currentTarget.textContent = 'Copiar'; }, 1600);
    } catch { /* sin permiso de portapapeles */ }
});

document.getElementById('cerrar-modal-cliente').addEventListener('click', () => modalCliente.close());
modalCliente.addEventListener('click', e => {
    if (e.target === modalCliente) modalCliente.close();
});

async function guardarOrden(id, select, estadoAnterior, obsInput, guardarBtn) {
    const nuevoEstado = select.value;
    const observaciones = obsInput.value.trim() || null;
    const cambioEstado = nuevoEstado && nuevoEstado !== estadoAnterior;

    if (!cambioEstado && !observaciones) {
        notify('Selecciona un nuevo estado o escribe una observación para guardar.', true);
        return;
    }

    select.disabled = true;
    obsInput.disabled = true;
    guardarBtn.disabled = true;
    guardarBtn.textContent = 'Guardando...';
    try {
        const actualizada = await api(`/api/ordenes/${id}`, {
            method: 'PUT',
            body: JSON.stringify({
                nuevoEstado: cambioEstado ? nuevoEstado : null,
                observaciones,
            }),
        });
        await cargarOrdenes();
        notify(`Orden ${actualizada.codigoSeguimiento} actualizada (${actualizada.estadoEtiqueta ?? actualizada.estadoOrden}).`);
    } catch (e) {
        select.value = estadoAnterior;
        select.dataset.status = estadoAnterior;
        const cerrada = estadoAnterior === 'ENTREGADO' || estadoAnterior === 'CANCELADO';
        select.disabled = cerrada;
        obsInput.disabled = cerrada;
        guardarBtn.disabled = cerrada;
        guardarBtn.textContent = 'Guardar';
        notify(e.message, true);
    }
}

async function eliminarOrden(id) {
    if (!confirm(`¿Eliminar la orden ${id}?`)) return;
    try {
        await api(`/api/ordenes/${id}`, { method: 'DELETE' });
        await cargarOrdenes();
        notify(`Orden ${id} eliminada.`);
    } catch (e) { notify(e.message, true); }
}

function setPanelVisible(panelId, visible) {
    const panel = document.getElementById(panelId);
    const trigger = document.querySelector(`[data-toggle-panel="${panelId}"]`);
    if (!panel) return;

    if (visible) {
        for (const otherId of TOGGLE_PANELS) {
            if (otherId !== panelId) setPanelVisible(otherId, false);
        }
    }

    panel.hidden = !visible;
    panel.classList.toggle('panel-open', visible);
    if (trigger) trigger.setAttribute('aria-expanded', String(visible));
    if (visible) {
        const primerCampo = panel.querySelector('input, select');
        if (primerCampo) primerCampo.focus();
    }
}

document.querySelectorAll('[data-toggle-panel]').forEach(btn => {
    btn.addEventListener('click', () => {
        const panelId = btn.dataset.togglePanel;
        const panel = document.getElementById(panelId);
        if (!panel) return;
        setPanelVisible(panelId, panel.hidden);
    });
});

document.querySelectorAll('[data-close-panel]').forEach(btn => {
    btn.addEventListener('click', () => setPanelVisible(btn.dataset.closePanel, false));
});

document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || modalCliente.open) return;
    for (const id of TOGGLE_PANELS) {
        const panel = document.getElementById(id);
        if (panel && !panel.hidden) {
            setPanelVisible(id, false);
            break;
        }
    }
});

document.querySelectorAll('[data-filter-group]').forEach(card => {
    card.addEventListener('click', () => {
        grupoFiltroActivo = card.dataset.filterGroup;
        filtroEstado.value = '';
        document.querySelectorAll('[data-filter-group]').forEach(c => {
            c.classList.toggle('is-active', c === card);
        });
        renderizarOrdenes();
    });
});

filtroTexto.addEventListener('input', renderizarOrdenes);
filtroEstado.addEventListener('change', () => {
    if (filtroEstado.value) {
        grupoFiltroActivo = 'TODOS';
        document.querySelectorAll('[data-filter-group]').forEach(c => {
            c.classList.toggle('is-active', c.dataset.filterGroup === 'TODOS');
        });
    }
    renderizarOrdenes();
});

async function submitForm(form, action) {
    const btn = form.querySelector('button[type="submit"]');
    const originalText = btn?.textContent;
    if (btn) {
        btn.disabled = true;
        btn.textContent = 'Guardando...';
    }
    try {
        await action();
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    }
}

document.getElementById('form-cliente').addEventListener('submit', e => {
    e.preventDefault();
    submitForm(e.target, async () => {
        try {
            await api('/api/clientes', { method: 'POST', body: JSON.stringify(formToObject(e.target)) });
            e.target.reset();
            await cargarClientes();
            setPanelVisible('panel-cliente', false);
            notify('Cliente guardado.');
        } catch (err) { notify(err.message, true); }
    });
});

document.getElementById('form-tecnico').addEventListener('submit', e => {
    e.preventDefault();
    submitForm(e.target, async () => {
        try {
            await api('/api/tecnicos', { method: 'POST', body: JSON.stringify(formToObject(e.target)) });
            e.target.reset();
            await cargarTecnicos();
            setPanelVisible('panel-tecnico', false);
            notify('Técnico guardado.');
        } catch (err) { notify(err.message, true); }
    });
});

document.getElementById('form-orden').addEventListener('submit', e => {
    e.preventDefault();
    const datos = formToObject(e.target);
    datos.clienteId = Number(datos.clienteId);
    datos.tecnicoId = datos.tecnicoId ? Number(datos.tecnicoId) : null;
    submitForm(e.target, async () => {
        try {
            const orden = await api('/api/ordenes', { method: 'POST', body: JSON.stringify(datos) });
            e.target.reset();
            await cargarOrdenes();
            setPanelVisible('panel-orden', false);
            notify(`Orden creada. Código: ${orden.codigoSeguimiento}`);
        } catch (err) { notify(err.message, true); }
    });
});

Promise.all([cargarClientes(), cargarTecnicos(), cargarOrdenes()]).catch(e => notify(e.message, true));
