import { API_CONFIG } from '../config/api.config.js';

export function createPreviewController() {
  const stateEmpty = document.getElementById('stateEmpty');
  const stateLoading = document.getElementById('stateLoading');
  const stateResult = document.getElementById('stateResult');
  const stateError = document.getElementById('stateError');

  const loadingStatusText = document.getElementById('loadingStatusText');
  const coldStartBanner = document.getElementById('coldStartBanner');
  const cancelRequestBtn = document.getElementById('cancelRequestBtn');
  const dismissErrorBtn = document.getElementById('dismissErrorBtn');

  const qrResultImg = document.getElementById('qrResultImg');
  const openOriginalLink = document.getElementById('openOriginalLink');
  const encodedPayloadText = document.getElementById('encodedPayloadText');
  const previewErrorText = document.getElementById('previewErrorText');

  let coldStartTimerId = null;
  let elapsedIntervalId = null;
  let currentResult = null;
  let activeCancelHandler = null;

  function clearTimers() {
    if (coldStartTimerId) {
      window.clearTimeout(coldStartTimerId);
      coldStartTimerId = null;
    }
    if (elapsedIntervalId) {
      window.clearInterval(elapsedIntervalId);
      elapsedIntervalId = null;
    }
  }

  function hideAll() {
    stateEmpty.hidden = true;
    stateLoading.hidden = true;
    stateResult.hidden = true;
    stateError.hidden = true;
  }

  cancelRequestBtn?.addEventListener('click', () => {
    activeCancelHandler?.();
  });

  dismissErrorBtn?.addEventListener('click', () => {
    if (currentResult) {
      hideAll();
      stateResult.hidden = false;
    } else {
      showEmpty();
    }
  });

  function showEmpty() {
    clearTimers();
    currentResult = null;
    hideAll();
    stateEmpty.hidden = false;
  }

  function showLoading({ onCancel } = {}) {
    clearTimers();
    hideAll();

    activeCancelHandler = onCancel || null;
    coldStartBanner.hidden = true;
    loadingStatusText.textContent = 'Gerando imagem...';
    stateLoading.hidden = false;

    const startedAt = Date.now();

    coldStartTimerId = window.setTimeout(() => {
      coldStartBanner.hidden = false;
    }, API_CONFIG.COLD_START_HINT_MS);

    elapsedIntervalId = window.setInterval(() => {
      const sec = Math.floor((Date.now() - startedAt) / 1000);
      if (sec >= 5) {
        loadingStatusText.textContent = `Aguardando servidor (${sec}s)...`;
      }
    }, 1000);
  }

  function showResult({ url, payload, displayText, label, filenamePrefix }) {
    return new Promise((resolve, reject) => {
      const preloader = new Image();

      preloader.onload = () => {
        clearTimers();
        hideAll();

        const caption = displayText || payload || '';
        qrResultImg.src = url;
        qrResultImg.alt = `QR Code (${label})`;
        openOriginalLink.href = url;

        if (encodedPayloadText) {
          encodedPayloadText.textContent = caption;
          encodedPayloadText.title = caption;
        }

        currentResult = { url, payload, displayText: caption, label, filenamePrefix };
        stateResult.hidden = false;
        resolve();
      };

      preloader.onerror = () => {
        clearTimers();
        reject(new Error('Falha ao carregar a imagem retornada pelo servidor.'));
      };

      preloader.src = url;
    });
  }

  function showError(message) {
    clearTimers();
    hideAll();
    previewErrorText.textContent =
      message || 'Não foi possível gerar o QR Code.';
    stateError.hidden = false;
  }

  return {
    showEmpty,
    showLoading,
    showResult,
    showError,
    getCurrentResult: () => currentResult,
  };
}
