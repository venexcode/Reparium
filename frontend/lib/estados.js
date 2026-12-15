export const ESTADOS = [
  { valor: 'RECIBIDO', etiqueta: 'Recibido' },
  { valor: 'EN_DIAGNOSTICO', etiqueta: 'En diagnóstico' },
  { valor: 'EN_REPARACION', etiqueta: 'En reparación' },
  { valor: 'LISTO_PARA_RETIRAR', etiqueta: 'Listo para retirar' },
  { valor: 'ENTREGADO', etiqueta: 'Entregado' },
  { valor: 'CANCELADO', etiqueta: 'Cancelado' },
];

export const GRUPOS = [
  { id: 'TODOS', etiqueta: 'Total' },
  { id: 'RECIBIDO', etiqueta: 'Recibidas' },
  { id: 'PROCESO', etiqueta: 'En taller' },
  { id: 'LISTO', etiqueta: 'Listas / Entregadas' },
];

export function esCerrada(estado) {
  return estado === 'ENTREGADO' || estado === 'CANCELADO';
}

export function coincideGrupo(estado, grupo) {
  if (grupo === 'TODOS') return true;
  if (grupo === 'RECIBIDO') return estado === 'RECIBIDO';
  if (grupo === 'PROCESO') return estado === 'EN_DIAGNOSTICO' || estado === 'EN_REPARACION';
  if (grupo === 'LISTO') return estado === 'LISTO_PARA_RETIRAR' || estado === 'ENTREGADO';
  return true;
}

export function formatearFecha(iso) {
  if (!iso) return '';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}
