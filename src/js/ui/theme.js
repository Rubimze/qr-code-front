const STORAGE_KEY = 'qrcode_theme';

function getCurrentTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function syncToggleUi(theme) {
  const btn = document.getElementById('themeToggleBtn');
  const iconSun = document.getElementById('iconSun');
  const iconMoon = document.getElementById('iconMoon');

  if (!btn) return;

  const isDark = theme === 'dark';
  btn.setAttribute('aria-pressed', String(isDark));
  btn.setAttribute(
    'aria-label',
    isDark ? 'Ativar tema claro' : 'Ativar tema escuro'
  );
  btn.title = isDark ? 'Tema claro' : 'Tema escuro';

  if (iconSun && iconMoon) {
    iconSun.hidden = !isDark;
    iconMoon.hidden = isDark;
  }
}

function applyTheme(theme, persist = false) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = normalized;

  if (persist) {
    try {
      window.localStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // localStorage indisponível
    }
  }

  syncToggleUi(normalized);
}

export function initTheme() {
  syncToggleUi(getCurrentTheme());

  const btn = document.getElementById('themeToggleBtn');
  btn?.addEventListener('click', () => {
    const next = getCurrentTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
  });

  const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
  mediaQuery?.addEventListener?.('change', (event) => {
    try {
      if (!window.localStorage.getItem(STORAGE_KEY)) {
        applyTheme(event.matches ? 'dark' : 'light');
      }
    } catch {
      applyTheme(event.matches ? 'dark' : 'light');
    }
  });
}
