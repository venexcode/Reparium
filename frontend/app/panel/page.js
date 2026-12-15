'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CopiarCodigo from '@/components/CopiarCodigo';
import Lightbox from '@/components/Lightbox';
import { api, cerrarSesion, getSesion } from '@/lib/api';
import { ESTADOS, GRUPOS, coincideGrupo, esCerrada, formatearFecha } from '@/lib/estados';

const DATOS_INICIALES = {
  cliente: { nombre: '', telefono: '', email: '' },
  tecnico: { nombre: '', especialidad: '' },
  orden: { clienteId: '', tecnicoId: '', dispositivo: '', problemaReportado: '' },
};

const TITULOS = {
  cliente: ['Nuevo cliente', 'Editar cliente'],
  tecnico: ['Nuevo técnico', 'Editar técnico'],
  orden: ['Nueva orden de trabajo', 'Editar orden de trabajo'],
};

const RUTAS = { cliente: 'clientes', tecnico: 'tecnicos', orden: 'ordenes' };
const NOMBRES = { cliente: 'cliente', tecnico: 'técnico', orden: 'orden' };

function Dato({ etiqueta, children }) {
  return (
    <>
      <dt className="self-center font-mono text-[0.65rem] uppercase tracking-[0.08em] text-soft">
        {etiqueta}
      </dt>
      <dd className="break-words">{children}</dd>
    </>
  );
}

function FilaOrden({ orden, recargar, avisar, onDetalle, onEditar, onEliminar }) {
  const [estado, setEstado] = useState(orden.estadoOrden ?? '');
  const [obs, setObs] = useState('');
  const [guardando, setGuardando] = useState(false);
  const cerrada = esCerrada(orden.estadoOrden);
  const dirty = estado !== orden.estadoOrden || obs.trim().length > 0;
  const ultimaObs = orden.historial?.find((h) => h.observaciones?.trim())?.observaciones;

  async function guardar() {
    const cambioEstado = estado && estado !== orden.estadoOrden;
    if (!cambioEstado && !obs.trim()) {
      avisar('Selecciona un nuevo estado o escribe una observación para guardar.', true);
      return;
    }

    setGuardando(true);
    try {
      const actualizada = await api(`/api/ordenes/${orden.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          nuevoEstado: cambioEstado ? estado : null,
          observaciones: obs.trim() || null,
        }),
      });
      await recargar();
      avisar(
        `Orden ${actualizada.codigoSeguimiento} actualizada (${actualizada.estadoEtiqueta ?? actualizada.estadoOrden}).`,
      );
    } catch (err) {
      setEstado(orden.estadoOrden ?? '');
      setObs('');
      avisar(err.message, true);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <tr className={dirty ? 'is-dirty' : ''}>
      <td>{orden.id}</td>
      <td>
        <button
          type="button"
          className="code-link"
          title="Ver detalle del cliente y equipo"
          onClick={() => onDetalle(orden)}
        >
          {orden.codigoSeguimiento}
        </button>
        <span className="mt-1 block font-body text-[0.72rem] text-soft">{orden.dispositivo ?? ''}</span>
      </td>
      <td>
        <select
          className="order-status"
          data-status={estado}
          aria-label={`Estado de la orden ${orden.codigoSeguimiento}`}
          value={estado}
          disabled={cerrada}
          onChange={(e) => setEstado(e.target.value)}
        >
          {ESTADOS.map((op) => (
            <option key={op.valor} value={op.valor}>
              {op.etiqueta}
            </option>
          ))}
        </select>
      </td>
      <td>
        <span className="mb-1 block font-body text-[0.78rem] text-soft">
          {ultimaObs || 'Sin observaciones'}
        </span>
        <input
          type="text"
          className="field min-w-48 px-2 py-1 font-body text-xs"
          placeholder={cerrada ? 'Orden cerrada' : 'Agregar observación...'}
          aria-label={`Observaciones para la orden ${orden.codigoSeguimiento}`}
          value={obs}
          disabled={cerrada}
          onChange={(e) => setObs(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              guardar();
            }
          }}
        />
      </td>
      <td>
        <div className="flex flex-wrap items-center gap-1.5 whitespace-nowrap">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={cerrada || guardando}
            onClick={guardar}
          >
            {guardando ? '...' : 'Guardar'}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={cerrada}
            onClick={() => onEditar(orden)}
          >
            Editar
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onEliminar(orden)}
          >
            Eliminar
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function PanelPage() {
  const router = useRouter();
  const [usuario, setUsuario] = useState('');
  const [listo, setListo] = useState(false);
  const [clientes, setClientes] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);
  const [ordenes, setOrdenes] = useState([]);
  const [alerta, setAlerta] = useState(null);
  const [form, setForm] = useState(null);
  const [datos, setDatos] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [modal, setModal] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [grupo, setGrupo] = useState('TODOS');
  const [filtroTexto, setFiltroTexto] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');

  const avisar = useCallback((texto, error = false) => setAlerta({ texto, error }), []);

  const cargarTodo = useCallback(async () => {
    const [cs, ts, os] = await Promise.all([
      api('/api/clientes'),
      api('/api/tecnicos'),
      api('/api/ordenes'),
    ]);
    setClientes(cs);
    setTecnicos(ts);
    setOrdenes(os);
  }, []);

  useEffect(() => {
    let activo = true;
    getSesion()
      .then(async (sesion) => {
        if (!sesion.autenticado) {
          router.replace('/login');
          return;
        }
        if (activo) setUsuario(sesion.usuario);
        await cargarTodo();
        if (activo) setListo(true);
      })
      .catch((err) => {
        if (activo) {
          avisar(err.message, true);
          setListo(true);
        }
      });
    return () => {
      activo = false;
    };
  }, [cargarTodo, router, avisar]);

  useEffect(() => {
    if (!alerta || alerta.error) return;
    const timer = setTimeout(() => setAlerta(null), 4500);
    return () => clearTimeout(timer);
  }, [alerta]);

  useEffect(() => {
    function alPresionarTecla(e) {
      if (e.key === 'Escape' && !modal && form) setForm(null);
    }
    window.addEventListener('keydown', alPresionarTecla);
    return () => window.removeEventListener('keydown', alPresionarTecla);
  }, [modal, form]);

  function abrirForm(tipo, item = null) {
    if (tipo === 'cliente') {
      setDatos(
        item
          ? { nombre: item.nombre ?? '', telefono: item.telefono ?? '', email: item.email ?? '' }
          : DATOS_INICIALES.cliente,
      );
    } else if (tipo === 'tecnico') {
      setDatos(
        item
          ? { nombre: item.nombre ?? '', especialidad: item.especialidad ?? '' }
          : DATOS_INICIALES.tecnico,
      );
    } else {
      setDatos(
        item
          ? {
              clienteId: String(item.clienteId ?? ''),
              tecnicoId: String(item.tecnicoId ?? ''),
              dispositivo: item.dispositivo ?? '',
              problemaReportado: item.problemaReportado ?? '',
            }
          : DATOS_INICIALES.orden,
      );
    }
    setForm({ tipo, id: item?.id ?? null });
    setModal(null);
  }

  function alternarForm(tipo) {
    if (form?.tipo === tipo && !form.id) {
      setForm(null);
      return;
    }
    abrirForm(tipo);
  }

  async function guardarForm(e) {
    e.preventDefault();
    setGuardando(true);
    try {
      if (form.tipo === 'cliente') {
        const body = JSON.stringify({
          nombre: datos.nombre,
          telefono: datos.telefono,
          email: datos.email,
        });
        if (form.id) {
          await api(`/api/clientes/${form.id}`, { method: 'PUT', body });
          avisar('Cliente actualizado.');
        } else {
          await api('/api/clientes', { method: 'POST', body });
          avisar('Cliente guardado.');
        }
      } else if (form.tipo === 'tecnico') {
        const body = JSON.stringify({ nombre: datos.nombre, especialidad: datos.especialidad });
        if (form.id) {
          await api(`/api/tecnicos/${form.id}`, { method: 'PUT', body });
          avisar('Técnico actualizado.');
        } else {
          await api('/api/tecnicos', { method: 'POST', body });
          avisar('Técnico guardado.');
        }
      } else if (form.id) {
        await api(`/api/ordenes/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            tecnicoId: datos.tecnicoId ? Number(datos.tecnicoId) : null,
            dispositivo: datos.dispositivo,
            problemaReportado: datos.problemaReportado,
          }),
        });
        avisar('Orden actualizada.');
      } else {
        const creada = await api('/api/ordenes', {
          method: 'POST',
          body: JSON.stringify({
            clienteId: Number(datos.clienteId),
            tecnicoId: datos.tecnicoId ? Number(datos.tecnicoId) : null,
            dispositivo: datos.dispositivo,
            problemaReportado: datos.problemaReportado,
          }),
        });
        avisar(`Orden creada. Código: ${creada.codigoSeguimiento}`);
      }
      setForm(null);
      await cargarTodo();
    } catch (err) {
      avisar(err.message, true);
    } finally {
      setGuardando(false);
    }
  }

  function pedirEliminar(tipo, item) {
    const detalle =
      tipo === 'orden' ? `la orden ${item.codigoSeguimiento}` : `${NOMBRES[tipo]} "${item.nombre}"`;
    setModal({
      tipo: 'eliminar',
      titulo: `Eliminar ${NOMBRES[tipo]}`,
      mensaje: `¿Seguro que quieres eliminar ${detalle}? Esta acción no se puede deshacer.`,
      async confirmar() {
        try {
          await api(`/api/${RUTAS[tipo]}/${item.id}`, { method: 'DELETE' });
          setModal(null);
          setForm((actual) =>
            actual && actual.tipo === tipo && actual.id === item.id ? null : actual,
          );
          avisar(tipo === 'orden' ? `Orden ${item.codigoSeguimiento} eliminada.` : 'Registro eliminado.');
          await cargarTodo();
        } catch (err) {
          setModal(null);
          avisar(err.message, true);
        }
      },
    });
  }

  async function confirmarEliminar() {
    if (!modal?.confirmar) return;
    setEliminando(true);
    try {
      await modal.confirmar();
    } finally {
      setEliminando(false);
    }
  }

  async function salir() {
    await cerrarSesion();
    router.replace('/');
  }

  const stats = useMemo(
    () => ({
      TODOS: ordenes.length,
      RECIBIDO: ordenes.filter((o) => coincideGrupo(o.estadoOrden, 'RECIBIDO')).length,
      PROCESO: ordenes.filter((o) => coincideGrupo(o.estadoOrden, 'PROCESO')).length,
      LISTO: ordenes.filter((o) => coincideGrupo(o.estadoOrden, 'LISTO')).length,
    }),
    [ordenes],
  );

  const ordenesFiltradas = useMemo(() => {
    const q = filtroTexto.trim().toLowerCase();
    return ordenes.filter((o) => {
      if (!coincideGrupo(o.estadoOrden, grupo)) return false;
      if (filtroEstado && o.estadoOrden !== filtroEstado) return false;
      if (!q) return true;
      return [o.codigoSeguimiento, o.dispositivo, o.clienteNombre, o.tecnicoNombre, o.estadoEtiqueta]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [ordenes, grupo, filtroTexto, filtroEstado]);

  if (!listo) {
    return <p className="p-8 font-mono text-sm text-soft">Verificando sesión...</p>;
  }

  const esEdicion = Boolean(form?.id);
  const tituloForm = form ? TITULOS[form.tipo][esEdicion ? 1 : 0] : '';

  return (
    <>
      <header className="flex flex-col gap-5 px-6 pb-4 pt-8 md:px-10">
        <div className="grid w-full grid-cols-1 items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
          <span className="text-center font-mono text-[0.65rem] uppercase tracking-[0.12em] text-soft md:justify-self-start">
            {usuario}
          </span>
          <Link href="/" className="justify-self-center">
            <img src="/logo.png" alt="REPARIUM" className="h-20 w-auto mix-blend-multiply" />
          </Link>
          <button
            type="button"
            className="btn btn-secondary btn-sm md:justify-self-end"
            onClick={salir}
          >
            Cerrar sesión
          </button>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {[
            ['cliente', 'Nuevo cliente'],
            ['tecnico', 'Nuevo técnico'],
            ['orden', 'Nueva orden'],
          ].map(([tipo, etiqueta]) => (
            <button
              key={tipo}
              type="button"
              className={`btn ${form?.tipo === tipo ? 'btn-primary' : 'btn-secondary'}`}
              aria-expanded={form?.tipo === tipo}
              onClick={() => alternarForm(tipo)}
            >
              {etiqueta}
            </button>
          ))}
        </div>
      </header>

      <main className="grid gap-10 px-6 pb-16 pt-4 md:px-10">
        {alerta && (
          <p
            className={`alert ${alerta.error ? 'alert-error' : ''}`}
            role={alerta.error ? 'alert' : 'status'}
            title="Clic para cerrar"
            onClick={() => setAlerta(null)}
          >
            {alerta.texto}
          </p>
        )}

        {form && (
          <section className="panel panel-tape panel-open mx-auto w-full max-w-xl rotate-[0.8deg]">
            <p className="panel-label">{tituloForm}</p>
            <form key={`${form.tipo}-${form.id ?? 'nuevo'}`} onSubmit={guardarForm}>
              {form.tipo === 'cliente' && (
                <>
                  <label className="field-label" htmlFor="form-nombre">
                    Nombre
                  </label>
                  <input
                    id="form-nombre"
                    className="field mb-4"
                    type="text"
                    required
                    autoFocus
                    value={datos.nombre}
                    onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
                  />
                  <label className="field-label" htmlFor="form-telefono">
                    Teléfono
                  </label>
                  <input
                    id="form-telefono"
                    className="field mb-4"
                    type="tel"
                    value={datos.telefono}
                    onChange={(e) => setDatos({ ...datos, telefono: e.target.value })}
                  />
                  <label className="field-label" htmlFor="form-email">
                    Email
                  </label>
                  <input
                    id="form-email"
                    className="field mb-4"
                    type="email"
                    value={datos.email}
                    onChange={(e) => setDatos({ ...datos, email: e.target.value })}
                  />
                </>
              )}

              {form.tipo === 'tecnico' && (
                <>
                  <label className="field-label" htmlFor="form-nombre">
                    Nombre
                  </label>
                  <input
                    id="form-nombre"
                    className="field mb-4"
                    type="text"
                    required
                    autoFocus
                    value={datos.nombre}
                    onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
                  />
                  <label className="field-label" htmlFor="form-especialidad">
                    Especialidad
                  </label>
                  <input
                    id="form-especialidad"
                    className="field mb-4"
                    type="text"
                    value={datos.especialidad}
                    onChange={(e) => setDatos({ ...datos, especialidad: e.target.value })}
                  />
                </>
              )}

              {form.tipo === 'orden' && (
                <>
                  <label className="field-label" htmlFor="form-cliente">
                    Cliente
                  </label>
                  <select
                    id="form-cliente"
                    className="field mb-4"
                    required={!form.id}
                    disabled={esEdicion}
                    value={datos.clienteId}
                    onChange={(e) => setDatos({ ...datos, clienteId: e.target.value })}
                  >
                    <option value="" disabled>
                      Selecciona un cliente
                    </option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                  <label className="field-label" htmlFor="form-tecnico">
                    Técnico
                  </label>
                  <select
                    id="form-tecnico"
                    className="field mb-4"
                    value={datos.tecnicoId}
                    onChange={(e) => setDatos({ ...datos, tecnicoId: e.target.value })}
                  >
                    <option value="">Sin asignar</option>
                    {tecnicos.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nombre}
                      </option>
                    ))}
                  </select>
                  <label className="field-label" htmlFor="form-dispositivo">
                    Dispositivo
                  </label>
                  <input
                    id="form-dispositivo"
                    className="field mb-4"
                    type="text"
                    required
                    autoFocus={esEdicion}
                    value={datos.dispositivo}
                    onChange={(e) => setDatos({ ...datos, dispositivo: e.target.value })}
                  />
                  <label className="field-label" htmlFor="form-problema">
                    Problema reportado
                  </label>
                  <input
                    id="form-problema"
                    className="field mb-4"
                    type="text"
                    required
                    value={datos.problemaReportado}
                    onChange={(e) => setDatos({ ...datos, problemaReportado: e.target.value })}
                  />
                </>
              )}

              <button type="submit" className="btn btn-primary mt-2 w-full" disabled={guardando}>
                {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Guardar'}
              </button>
            </form>
            <button
              type="button"
              className="mt-5 bg-transparent font-mono text-[0.7rem] text-soft hover:text-accent"
              onClick={() => setForm(null)}
            >
              ← Cerrar
            </button>
          </section>
        )}

        <section className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-4" aria-label="Resumen de órdenes">
          {GRUPOS.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`stat-card ${grupo === g.id ? 'is-active' : ''}`}
              onClick={() => {
                setGrupo(g.id);
                setFiltroEstado('');
              }}
            >
              <span className="stat-label">{g.etiqueta}</span>
              <strong className="stat-value">{stats[g.id]}</strong>
            </button>
          ))}
        </section>

        <section className="panel panel-tape panel-open rotate-[0.8deg]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-3">
            <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.12em]">
              Órdenes <span className="font-normal text-soft">({ordenesFiltradas.length}/{ordenes.length})</span>
            </p>
            <div className="flex flex-1 basis-80 flex-wrap justify-end gap-2.5">
              <input
                type="search"
                className="field max-w-sm flex-1 basis-56 px-3 py-2 text-xs"
                placeholder="Buscar por código, dispositivo, cliente o técnico..."
                aria-label="Buscar órdenes"
                value={filtroTexto}
                onChange={(e) => setFiltroTexto(e.target.value)}
              />
              <select
                className="field w-auto px-3 py-2 text-xs"
                aria-label="Filtrar por estado"
                value={filtroEstado}
                onChange={(e) => {
                  setFiltroEstado(e.target.value);
                  if (e.target.value) setGrupo('TODOS');
                }}
              >
                <option value="">Todos los estados</option>
                {ESTADOS.map((op) => (
                  <option key={op.valor} value={op.valor}>
                    {op.etiqueta}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Código</th>
                  <th>Estado</th>
                  <th>Observaciones</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {ordenesFiltradas.map((o) => (
                  <FilaOrden
                    key={`${o.id}-${o.fechaUltimaActualizacion}`}
                    orden={o}
                    recargar={cargarTodo}
                    avisar={avisar}
                    onDetalle={(orden) => setModal({ tipo: 'detalle', orden })}
                    onEditar={(orden) => abrirForm('orden', orden)}
                    onEliminar={(orden) => pedirEliminar('orden', orden)}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {ordenesFiltradas.length === 0 && (
            <p className="mt-4 border border-dashed border-black/20 p-4 text-center font-mono text-xs text-soft">
              {ordenes.length === 0
                ? 'Todavía no hay órdenes registradas.'
                : 'No hay órdenes que coincidan con el filtro.'}
            </p>
          )}
        </section>

        <div className="grid gap-10 xl:grid-cols-2">
          <section className="panel panel-tape panel-open -rotate-[0.8deg]">
            <div className="mb-4 flex items-center justify-between gap-4 border-b border-black/10 pb-3">
              <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.12em]">
                Clientes <span className="font-normal text-soft">({clientes.length})</span>
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => abrirForm('cliente')}
              >
                Nuevo cliente
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Teléfono</th>
                    <th>Email</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {clientes.map((c) => (
                    <tr key={c.id}>
                      <td>{c.nombre}</td>
                      <td>{c.telefono || '—'}</td>
                      <td className="break-all">{c.email || '—'}</td>
                      <td>
                        <div className="flex gap-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => abrirForm('cliente', c)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => pedirEliminar('cliente', c)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {clientes.length === 0 && (
              <p className="mt-4 border border-dashed border-black/20 p-4 text-center font-mono text-xs text-soft">
                No hay clientes registrados.
              </p>
            )}
          </section>

          <section className="panel panel-tape panel-open rotate-[0.8deg]">
            <div className="mb-4 flex items-center justify-between gap-4 border-b border-black/10 pb-3">
              <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.12em]">
                Técnicos <span className="font-normal text-soft">({tecnicos.length})</span>
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => abrirForm('tecnico')}
              >
                Nuevo técnico
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Especialidad</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {tecnicos.map((t) => (
                    <tr key={t.id}>
                      <td>{t.nombre}</td>
                      <td>{t.especialidad || '—'}</td>
                      <td>
                        <div className="flex gap-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => abrirForm('tecnico', t)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => pedirEliminar('tecnico', t)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {tecnicos.length === 0 && (
              <p className="mt-4 border border-dashed border-black/20 p-4 text-center font-mono text-xs text-soft">
                No hay técnicos registrados.
              </p>
            )}
          </section>
        </div>
      </main>

      {modal?.tipo === 'detalle' && (
        <Lightbox titulo="Detalle del equipo" onClose={() => setModal(null)}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[0.8rem]">
            <Dato etiqueta="Código">
              <span className="inline-flex flex-wrap items-center">
                {modal.orden.codigoSeguimiento}
                <CopiarCodigo codigo={modal.orden.codigoSeguimiento} />
              </span>
            </Dato>
            <Dato etiqueta="Cliente">{modal.orden.clienteNombre ?? 'Sin cliente'}</Dato>
            <Dato etiqueta="Dispositivo">{modal.orden.dispositivo ?? '—'}</Dato>
            <Dato etiqueta="Problema">{modal.orden.problemaReportado ?? '—'}</Dato>
            <Dato etiqueta="Teléfono">{modal.orden.clienteTelefono ?? '—'}</Dato>
            <Dato etiqueta="Técnico">{modal.orden.tecnicoNombre ?? 'Sin asignar'}</Dato>
          </dl>

          <div className="mt-5 border-t border-dashed border-black/20 pt-4">
            <p className="mb-3 font-mono text-[0.7rem] font-bold uppercase tracking-[0.12em]">
              Historial de estados
            </p>
            <ul className="flex list-none flex-col gap-2.5 p-0">
              {(modal.orden.historial ?? []).length === 0 ? (
                <li className="history-item">Sin movimientos registrados.</li>
              ) : (
                modal.orden.historial.map((h) => {
                  const desde = h.estadoAnteriorEtiqueta ?? 'Inicio';
                  const hacia = h.estadoNuevoEtiqueta ?? h.estadoNuevo ?? '';
                  return (
                    <li key={h.id} className="history-item">
                      <div className="history-head">
                        <strong>{desde === hacia ? hacia : `${desde} → ${hacia}`}</strong>
                        <span className="history-date">{formatearFecha(h.fechaCambio)}</span>
                      </div>
                      {h.observaciones?.trim() && <p className="history-obs">{h.observaciones}</p>}
                    </li>
                  );
                })
              )}
            </ul>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {!esCerrada(modal.orden.estadoOrden) && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => abrirForm('orden', modal.orden)}
              >
                Editar datos
              </button>
            )}
            <button
              type="button"
              className="bg-transparent font-mono text-[0.7rem] text-soft hover:text-accent"
              onClick={() => setModal(null)}
            >
              ← Cerrar
            </button>
          </div>
        </Lightbox>
      )}

      {modal?.tipo === 'eliminar' && (
        <Lightbox titulo={modal.titulo} onClose={() => !eliminando && setModal(null)}>
          <p className="text-sm leading-relaxed">{modal.mensaje}</p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={eliminando}
              onClick={() => setModal(null)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={eliminando}
              onClick={confirmarEliminar}
            >
              {eliminando ? 'Eliminando...' : 'Eliminar'}
            </button>
          </div>
        </Lightbox>
      )}
    </>
  );
}
