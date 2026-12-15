'use client';

import { useState } from 'react';

export default function CopiarCodigo({ codigo }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1600);
    } catch {
      // El navegador no dio permiso para usar el portapapeles.
    }
  }

  return (
    <button type="button" className="btn-copy" onClick={copiar}>
      {copiado ? '¡Copiado!' : 'Copiar'}
    </button>
  );
}
