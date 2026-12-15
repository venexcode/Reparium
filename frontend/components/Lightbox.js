'use client';

import { useEffect } from 'react';

// Ventana modal reutilizable: confirmaciones de borrado y detalle de orden.
export default function Lightbox({ titulo, onClose, children }) {
  useEffect(() => {
    function alPresionarTecla(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', alPresionarTecla);
    return () => window.removeEventListener('keydown', alPresionarTecla);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(38,38,31,0.45)] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="panel panel-tape panel-open max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="panel-label">{titulo}</p>
        {children}
      </div>
    </div>
  );
}
