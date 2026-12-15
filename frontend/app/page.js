'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import CopiarCodigo from '@/components/CopiarCodigo';
import { api } from '@/lib/api';

const PASOS = [
  ['Dejas tu equipo', 'Te damos una etiqueta con un código.'],
  ['Lo reparamos', 'Actualizamos la etapa cada vez que avanza.'],
  ['Lo consultas', 'Con el código ves el estado desde donde estés.'],
];

const PASOS_PROGRESO = ['Recibido', 'Diagnóstico', 'Reparación', 'Listo'];
const ORDEN_ESTADOS = ['RECIBIDO', 'EN_DIAGNOSTICO', 'EN_REPARACION', 'LISTO_PARA_RETIRAR', 'ENTREGADO'];

function clasePaso(estado, indice) {
  const actual = ORDEN_ESTADOS.indexOf(estado);
  if (actual === -1 || indice > actual) return '';
  return indice < actual ? 'is-done' : 'is-current';
}

export default function InicioPage() {
  const [verConsulta, setVerConsulta] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [orden, setOrden] = useState(null);
  const [error, setError] = useState('');
  const [buscando, setBuscando] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (verConsulta) inputRef.current?.focus();
  }, [verConsulta]);

  useEffect(() => {
    function alPresionarTecla(e) {
      if (e.key === 'Escape') cerrarConsulta();
    }
    window.addEventListener('keydown', alPresionarTecla);
    return () => window.removeEventListener('keydown', alPresionarTecla);
  }, []);

  function abrirConsulta() {
    setVerConsulta(true);
    setOrden(null);
    setError('');
  }

  function cerrarConsulta() {
    setVerConsulta(false);
    setOrden(null);
    setError('');
    setCodigo('');
  }

  async function consultar(e) {
    e.preventDefault();
    const normalizado = codigo.trim().toUpperCase();
    if (!normalizado) {
      setError('Ingresa un código de seguimiento.');
      setOrden(null);
      return;
    }

    setBuscando(true);
    setError('');
    setOrden(null);
    try {
      const data = await api(`/api/pruebas/ordenes/seguimiento/${encodeURIComponent(normalizado)}`);
      setOrden(data);
    } catch (err) {
      setError(err.message || `No existe una orden con el código: ${normalizado}`);
    } finally {
      setBuscando(false);
    }
  }

  return (
    <>
      <header className="flex flex-col gap-3 px-6 pb-4 pt-8 md:flex-row md:items-center md:gap-8 md:px-10">
        <div>
          <img src="/logo.png" alt="REPARIUM" className="h-16 w-auto mix-blend-multiply" />
          <span className="mt-1.5 block font-mono text-[0.65rem] uppercase tracking-[0.12em] text-soft">
            Device tracking &amp; repair system
          </span>
        </div>
        <span className="font-mono text-[0.65rem] uppercase tracking-[0.12em] text-soft md:border-l md:border-line md:pl-8">
          Control de taller &amp; diagnóstico
        </span>
      </header>

      <section className="grid flex-1 items-center gap-12 px-6 pb-16 pt-8 md:px-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <h1 className="mb-6 font-display text-[clamp(2.8rem,7vw,5.5rem)] leading-[0.95] tracking-[-0.04em]">
            Tu equipo, paso a paso.
          </h1>
          <p className="max-w-md text-lg leading-relaxed text-soft">
            Mira en qué etapa está tu reparación sin llamar ni pasar por el taller.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" onClick={abrirConsulta}>
              ¿Tienes un código de seguimiento?
            </button>
            <Link className="btn btn-secondary" href="/login">
              ¿Tienes usuario?
            </Link>
          </div>
        </div>

        <div className="w-full max-w-md justify-self-end max-lg:max-w-none max-lg:justify-self-stretch">
          {!verConsulta ? (
            <ol className="panel panel-tape -rotate-[0.8deg]">
              {PASOS.map(([titulo, texto], i) => (
                <li
                  key={titulo}
                  className="flex gap-4 border-t border-dashed border-black/20 py-4 first:border-t-0"
                >
                  <span className="font-mono text-xs font-bold text-accent">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <strong className="block text-ink">{titulo}</strong>
                    <span className="text-sm leading-relaxed text-soft">{texto}</span>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <section className="panel panel-tape panel-open rotate-[0.8deg]">
              <p className="panel-label">Consulta de equipo</p>
              <form onSubmit={consultar}>
                <label className="field-label" htmlFor="codigo">
                  Código de seguimiento
                </label>
                <input
                  ref={inputRef}
                  id="codigo"
                  name="codigo"
                  type="text"
                  placeholder="REP-0000"
                  autoComplete="off"
                  className="field mb-4 uppercase"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                  required
                />
                <button type="submit" className="btn btn-primary mt-2 w-full" disabled={buscando}>
                  {buscando ? 'Consultando...' : 'Consultar estado'}
                </button>
              </form>

              {error && (
                <p className="alert alert-error mt-4" role="alert">
                  {error}
                </p>
              )}

              {orden && (
                <div className="mt-5 border-t border-dashed border-black/20 pt-4">
                  <p
                    className={`alert font-medium ${orden.estadoOrden === 'CANCELADO' ? 'alert-error' : ''}`}
                    role="status"
                  >
                    Estado: {orden.estadoEtiqueta ?? orden.estadoOrden}
                  </p>

                  {orden.estadoOrden !== 'CANCELADO' && (
                    <div className="my-3.5 grid grid-cols-4 gap-1.5" aria-label="Progreso de reparación">
                      {PASOS_PROGRESO.map((paso, i) => (
                        <span key={paso} className={`progress-step ${clasePaso(orden.estadoOrden, i)}`}>
                          {paso}
                        </span>
                      ))}
                    </div>
                  )}

                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[0.8rem]">
                    <dt className="self-center font-mono text-[0.65rem] uppercase tracking-[0.08em] text-soft">
                      Código
                    </dt>
                    <dd className="break-words">
                      {orden.codigoSeguimiento}
                      <CopiarCodigo codigo={orden.codigoSeguimiento} />
                    </dd>
                    <dt className="self-center font-mono text-[0.65rem] uppercase tracking-[0.08em] text-soft">
                      Dispositivo
                    </dt>
                    <dd>{orden.dispositivo}</dd>
                    {orden.estadoDescripcion && (
                      <>
                        <dt className="self-center font-mono text-[0.65rem] uppercase tracking-[0.08em] text-soft">
                          Detalle
                        </dt>
                        <dd>{orden.estadoDescripcion}</dd>
                      </>
                    )}
                  </dl>
                </div>
              )}

              <button
                type="button"
                className="mt-5 bg-transparent font-mono text-[0.7rem] text-soft hover:text-accent"
                onClick={cerrarConsulta}
              >
                ← Volver
              </button>
            </section>
          )}
        </div>
      </section>
    </>
  );
}
