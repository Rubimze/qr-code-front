const ENDPOINTS = Object.freeze({
  production: 'https://qr-code-generator-vnv4.onrender.com/qrcode',
  local: 'http://localhost:8080/qrcode',
});

function resolveEndpoint() {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('api') === 'local') {
      return { url: ENDPOINTS.local, environment: 'local' };
    }
  } catch {
    // URLSearchParams indisponível fora do browser
  }
  return { url: ENDPOINTS.production, environment: 'production' };
}

const resolved = resolveEndpoint();

export const API_CONFIG = Object.freeze({
  ENDPOINT: resolved.url,
  ENVIRONMENT: resolved.environment,
  // Render Free Tier pode levar ~50s no cold start após hibernação
  REQUEST_TIMEOUT_MS: 65_000,
  COLD_START_HINT_MS: 4_500,
  // Limite seguro de densidade para a imagem 200x200 gerada pelo ZXing
  MAX_PAYLOAD_LENGTH: 500,
  // Quantidade máxima de QR Codes mantidos no localStorage (~3 KB no total)
  MAX_HISTORY_ITEMS: 15,
});
