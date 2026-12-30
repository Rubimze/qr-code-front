import { API_CONFIG } from '../config/api.config.js';
import { isSafeHttpUrl } from '../utils/validators.js';

export class QrCodeServiceError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'QrCodeServiceError';
    this.code = code;
  }
}

export async function requestQrCodeGeneration(text, { signal } = {}) {
  const timeoutController = new AbortController();
  let didTimeout = false;

  const timeoutId = window.setTimeout(() => {
    didTimeout = true;
    timeoutController.abort();
  }, API_CONFIG.REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => timeoutController.abort();
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timeoutId);
      throw new QrCodeServiceError('Requisição cancelada.', 'ABORTED');
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(API_CONFIG.ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ text }),
      signal: timeoutController.signal,
    });

    if (!response.ok) {
      throw new QrCodeServiceError(
        `Erro ao gerar QR Code (HTTP ${response.status}).`,
        'SERVER_ERROR'
      );
    }

    const data = await response.json();
    const imageUrl = data?.url || data?.qrCodeUrl;

    if (!isSafeHttpUrl(imageUrl)) {
      throw new QrCodeServiceError(
        'Resposta inválida recebida da API.',
        'INVALID_RESPONSE'
      );
    }

    return { url: imageUrl };
  } catch (error) {
    if (error instanceof QrCodeServiceError) {
      throw error;
    }

    if (error?.name === 'AbortError') {
      if (didTimeout) {
        throw new QrCodeServiceError(
          'Tempo limite esgotado aguardando o servidor. Tente novamente.',
          'TIMEOUT'
        );
      }
      throw new QrCodeServiceError('Requisição cancelada.', 'ABORTED');
    }

    throw new QrCodeServiceError(
      'Falha de conexão com a API. Verifique se o servidor está online.',
      'NETWORK_ERROR'
    );
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

// Fallback para nova aba caso o bucket S3 não exponha cabeçalhos CORS para leitura via Blob
export async function downloadQrImage(imageUrl, filename = 'qrcode.png') {
  try {
    const response = await fetch(imageUrl, { mode: 'cors', credentials: 'omit' });
    if (!response.ok) throw new Error('Download failed');

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    return { method: 'download' };
  } catch {
    window.open(imageUrl, '_blank', 'noopener,noreferrer');
    return { method: 'new_tab' };
  }
}
