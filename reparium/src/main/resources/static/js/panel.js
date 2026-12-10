const csrfToken = document.querySelector('meta[name="_csrf"]').content;
const csrfHeader = document.querySelector('meta[name="_csrf_header"]').content;
const msg = document.getElementById('msg');
const modalCliente = document.getElementById('modal-cliente');

const ESTADOS = [
    ['RECIBIDO', 'Recibido'],
    ['EN_DIAGNOSTICO', 'En diagnóstico'],
    ['EN_REPARACION', 'En reparación'],
    ['LISTO_PARA_RETIRAR', 'Listo para retirar'],
    ['ENTREGADO', 'Entregado'],
    ['CANCELADO', 'Cancelado'],
];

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

function notify(text, isError = false) {
    msg.textContent = text;
    msg.classList.toggle('alert-error', isError);
    msg.hidden = false;
}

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

async function cargarOrdenes() {
    const ordenes = await api('/api/ordenes');
    const tbody = document.getElementById('ordenes');
    tbody.replaceChildren(...ordenes.map(o => {
        const tr = document.createElement('tr');

        const idTd = document.createElement('td');
        idTd.textContent = o.id;
        tr.append(idTd);

        const codigoTd = document.createElement('td');
        const codigoBtn = document.createElement('button');
        codigoBtn.type = 'button';
        codigoBtn.className = 'code-link';
        codigoBtn.textContent = o.codigoSeguimiento; // textContent, nunca innerHTML: los datos vienen de usuarios
        codigoBtn.addEventListener('click', () => abrirModalCliente(o));
        codigoTd.append(codigoBtn);
        tr.append(codigoTd);

        const cerrada = o.estadoOrden === 'ENTREGADO' || o.estadoOrden === 'CANCELADO';

        const estadoTd = document.createElement('td');
        const select = document.createElement('select');
        select.className = 'order-status';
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
        obsInput.placeholder = 'Agregar observación...';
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

function abrirModalCliente(orden) {
    document.getElementById('modal-codigo').textContent = orden.codigoSeguimiento ?? '—';
    document.getElementById('modal-nombre-cliente').textContent = orden.clienteNombre ?? 'Sin cliente';
    document.getElementById('modal-dispositivo').textContent = orden.dispositivo ?? '—';
    document.getElementById('modal-telefono').textContent = orden.clienteTelefono ?? '—';
    modalCliente.showModal();
}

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
        const cerrada = estadoAnterior === 'ENTREGADO' || estadoAnterior === 'CANCELADO';
        select.disabled = cerrada;
        obsInput.disabled = cerrada;
        guardarBtn.disabled = cerrada;
        notify(e.message, true);
    }
}

async function eliminarOrden(id) {
    if (!confirm(`¿Eliminar la orden ${id}?`)) return;
    try {
        await api(`/api/ordenes/${id}`, { method: 'DELETE' });
        await cargarOrdenes();
    } catch (e) { notify(e.message, true); }
}

function setPanelVisible(panelId, visible) {
    const panel = document.getElementById(panelId);
    const trigger = document.querySelector(`[data-toggle-panel="${panelId}"]`);
    if (!panel) return;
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

document.getElementById('form-cliente').addEventListener('submit', async e => {
    e.preventDefault();
    try {
        await api('/api/clientes', { method: 'POST', body: JSON.stringify(formToObject(e.target)) });
        e.target.reset();
        await cargarClientes();
        setPanelVisible('panel-cliente', false);
        notify('Cliente guardado.');
    } catch (err) { notify(err.message, true); }
});

document.getElementById('form-tecnico').addEventListener('submit', async e => {
    e.preventDefault();
    try {
        await api('/api/tecnicos', { method: 'POST', body: JSON.stringify(formToObject(e.target)) });
        e.target.reset();
        await cargarTecnicos();
        setPanelVisible('panel-tecnico', false);
        notify('Técnico guardado.');
    } catch (err) { notify(err.message, true); }
});

document.getElementById('form-orden').addEventListener('submit', async e => {
    e.preventDefault();
    const datos = formToObject(e.target);
    datos.clienteId = Number(datos.clienteId);
    datos.tecnicoId = datos.tecnicoId ? Number(datos.tecnicoId) : null;
    try {
        const orden = await api('/api/ordenes', { method: 'POST', body: JSON.stringify(datos) });
        e.target.reset();
        await cargarOrdenes();
        setPanelVisible('panel-orden', false);
        notify(`Orden creada. Código: ${orden.codigoSeguimiento}`);
    } catch (err) { notify(err.message, true); }
});

Promise.all([cargarClientes(), cargarTecnicos(), cargarOrdenes()]).catch(e => notify(e.message, true));