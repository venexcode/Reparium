'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { iniciarSesion } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const sesion = await iniciarSesion(username, password);
      if (sesion.autenticado) {
        router.replace('/panel');
      } else {
        setError('Usuario o contraseña incorrectos.');
      }
    } catch (err) {
      setError(err.message || 'No se pudo conectar con el backend.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <header className="px-6 pb-4 pt-8 md:px-10">
        <Link href="/">
          <img src="/logo.png" alt="REPARIUM" className="h-16 w-auto mix-blend-multiply" />
        </Link>
        <span className="mt-1.5 block font-mono text-[0.65rem] uppercase tracking-[0.12em] text-soft">
          Device tracking &amp; repair system
        </span>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 pb-16">
        <section className="panel panel-tape panel-open w-full max-w-md rotate-[0.8deg]">
          <p className="panel-label">Acceso técnico</p>

          {error && (
            <p className="alert alert-error" role="alert">
              {error}
            </p>
          )}

          <form onSubmit={enviar}>
            <label className="field-label" htmlFor="username">
              Usuario
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              className="field mb-4"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />

            <label className="field-label" htmlFor="password">
              Contraseña
            </label>
            <div className="relative mb-4">
              <input
                id="password"
                name="password"
                type={mostrar ? 'text' : 'password'}
                autoComplete="current-password"
                className="field pr-20"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-transparent px-1.5 py-1 font-mono text-[0.65rem] uppercase tracking-[0.06em] text-soft hover:text-accent"
                onClick={() => setMostrar((v) => !v)}
                aria-label={mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {mostrar ? 'Ocultar' : 'Ver'}
              </button>
            </div>

            <button type="submit" className="btn btn-primary mt-2 w-full" disabled={enviando}>
              {enviando ? 'Ingresando...' : 'Entrar al panel'}
            </button>
          </form>

          <Link
            href="/"
            className="mt-5 inline-block font-mono text-[0.7rem] text-soft hover:text-accent"
          >
            ← Volver
          </Link>
        </section>
      </main>
    </>
  );
}
