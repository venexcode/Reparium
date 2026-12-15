document.querySelectorAll('[data-codigo]').forEach(input => {
  input.addEventListener('input', () => {
    input.value = input.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  });
});

function focusActiveHeroPanel() {
  const hash = window.location.hash;
  if (!hash) return;
  const target = document.querySelector(`.hero .panel${hash}`);
  const firstInput = target?.querySelector('input:not([type="hidden"])');
  if (firstInput) requestAnimationFrame(() => firstInput.focus());
}

window.addEventListener('hashchange', focusActiveHeroPanel);
focusActiveHeroPanel();

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const active = document.querySelector('.hero .panel:target, .hero .panel.panel-open');
  active?.querySelector('.panel-close')?.click();
});

document.querySelectorAll('[data-toggle-pass]').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.togglePass);
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.textContent = show ? 'Ocultar' : 'Ver';
    btn.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
  });
});

document.querySelectorAll('[data-copy]').forEach(btn => {
  btn.addEventListener('click', async () => {
    const texto = btn.dataset.copy;
    if (!texto || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(texto);
      const original = btn.textContent;
      btn.textContent = '¡Copiado!';
      setTimeout(() => { btn.textContent = original; }, 1600);
    } catch { /* sin permiso de portapapeles */ }
  });
});
