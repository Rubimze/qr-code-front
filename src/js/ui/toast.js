const DEFAULT_DURATION_MS = 2800;

export function showToast(message, durationMs = DEFAULT_DURATION_MS) {
  const region = document.getElementById('toastRegion');
  if (!region || !message) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;

  region.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, durationMs);
}
