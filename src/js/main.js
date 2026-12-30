import { API_CONFIG } from './config/api.config.js';
import {
  clearHistoryEntries,
  findCachedEntryByPayload,
  getHistoryItems,
  removeHistoryEntry,
  saveHistoryEntry,
} from './services/history.service.js';
import {
  QrCodeServiceError,
  downloadQrImage,
  requestQrCodeGeneration,
} from './services/qrcode.service.js';
import {
  TEMPLATE_META,
  TEMPLATE_TYPES,
  buildQrPayload,
} from './templates/qr-templates.js';
import { createHistoryController } from './ui/history.js';
import { createPreviewController } from './ui/preview.js';
import { initTemplateTabs } from './ui/tabs.js';
import { initTheme } from './ui/theme.js';
import { showToast } from './ui/toast.js';

function collectFormValues() {
  return {
    urlInput: document.getElementById('urlInput')?.value ?? '',
    textInput: document.getElementById('textInput')?.value ?? '',
    wifiSsid: document.getElementById('wifiSsid')?.value ?? '',
    wifiEncryption: document.getElementById('wifiEncryption')?.value ?? 'WPA',
    wifiPassword: document.getElementById('wifiPassword')?.value ?? '',
    wifiHidden: Boolean(document.getElementById('wifiHidden')?.checked),
    waCountry: document.getElementById('waCountry')?.value ?? '+55',
    waPhone: document.getElementById('waPhone')?.value ?? '',
    waMessage: document.getElementById('waMessage')?.value ?? '',
    emailTo: document.getElementById('emailTo')?.value ?? '',
    emailSubject: document.getElementById('emailSubject')?.value ?? '',
    emailBody: document.getElementById('emailBody')?.value ?? '',
  };
}

function initApp() {
  initTheme();

  const localEnvTag = document.getElementById('localEnvTag');
  if (localEnvTag && API_CONFIG.ENVIRONMENT === 'local') {
    localEnvTag.hidden = false;
  }

  const form = document.getElementById('qrForm');
  const formErrorMsg = document.getElementById('formErrorMsg');
  const generateBtn = document.getElementById('generateBtn');
  const generateBtnText = document.getElementById('generateBtnText');
  const textInput = document.getElementById('textInput');
  const textCharCounter = document.getElementById('textCharCounter');

  const wifiEncryption = document.getElementById('wifiEncryption');
  const wifiPassword = document.getElementById('wifiPassword');
  const toggleWifiPassBtn = document.getElementById('toggleWifiPassBtn');
  const iconEyeOpen = document.getElementById('iconEyeOpen');
  const iconEyeOff = document.getElementById('iconEyeOff');

  const downloadQrBtn = document.getElementById('downloadQrBtn');
  const copyLinkBtn = document.getElementById('copyLinkBtn');

  const preview = createPreviewController();
  let activeAbortController = null;

  const historyUi = createHistoryController({
    async onSelect(entry) {
      activeAbortController?.abort();
      activeAbortController = null;
      setSubmitting(false);

      try {
        await preview.showResult({
          url: entry.url,
          payload: entry.payload,
          displayText: entry.summary,
          label: entry.label,
          filenamePrefix: entry.filenamePrefix,
        });
        historyUi.setActive(entry.id);
      } catch {
        const remaining = removeHistoryEntry(entry.id);
        historyUi.render(remaining, null);
        preview.showError(
          'Esta imagem não está mais disponível no servidor e foi removida do histórico.'
        );
      }
    },

    onRemove(id) {
      const remaining = removeHistoryEntry(id);
      const currentUrl = preview.getCurrentResult()?.url;
      const stillSelected = remaining.find((item) => item.url === currentUrl);
      historyUi.render(remaining, stillSelected?.id || null);
      if (remaining.length === 0) {
        preview.showEmpty();
      }
    },

    onClear() {
      clearHistoryEntries();
      historyUi.render([], null);
      preview.showEmpty();
      showToast('Histórico limpo');
    },
  });

  function setFormError(message) {
    if (!formErrorMsg) return;
    formErrorMsg.textContent = message || '';
    formErrorMsg.hidden = !message;
  }

  function setSubmitting(submitting) {
    if (!generateBtn || !generateBtnText) return;
    generateBtn.disabled = submitting;
    generateBtnText.textContent = submitting ? 'Gerando...' : 'Gerar QR Code';
  }

  function updateCounter() {
    if (textInput && textCharCounter) {
      textCharCounter.textContent = `${textInput.value.length}/${API_CONFIG.MAX_PAYLOAD_LENGTH}`;
    }
  }

  const tabs = initTemplateTabs({
    onChange: () => setFormError(null),
  });

  wifiEncryption?.addEventListener('change', () => {
    const isOpen = wifiEncryption.value === 'nopass';
    if (wifiPassword) {
      wifiPassword.disabled = isOpen;
      if (isOpen) wifiPassword.value = '';
    }
    if (toggleWifiPassBtn) {
      toggleWifiPassBtn.hidden = isOpen;
    }
    setFormError(null);
  });

  toggleWifiPassBtn?.addEventListener('click', () => {
    if (!wifiPassword) return;
    const isVisible = wifiPassword.type === 'text';
    wifiPassword.type = isVisible ? 'password' : 'text';
    toggleWifiPassBtn.setAttribute(
      'aria-label',
      isVisible ? 'Mostrar senha' : 'Ocultar senha'
    );
    if (iconEyeOpen && iconEyeOff) {
      iconEyeOpen.hidden = !isVisible;
      iconEyeOff.hidden = isVisible;
    }
  });

  form?.addEventListener('input', () => {
    setFormError(null);
    updateCounter();
  });

  form?.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    setFormError(null);

    const activeTemplate = tabs.getActiveTemplate();
    const validation = buildQrPayload(activeTemplate, collectFormValues());

    if (!validation.valid) {
      setFormError(validation.error);
      if (validation.fieldId) {
        document.getElementById(validation.fieldId)?.focus();
      }
      return;
    }

    if (activeTemplate === TEMPLATE_TYPES.URL) {
      const urlEl = document.getElementById('urlInput');
      if (urlEl && urlEl.value.trim() !== validation.payload) {
        urlEl.value = validation.payload;
      }
    }

    const meta = TEMPLATE_META[activeTemplate];

    // Reaproveita instantaneamente caso o mesmo payload já tenha sido gerado
    const cached = findCachedEntryByPayload(validation.payload);
    if (cached) {
      activeAbortController?.abort();
      try {
        await preview.showResult({
          url: cached.url,
          payload: cached.payload,
          displayText: validation.summary,
          label: meta.label,
          filenamePrefix: meta.filenamePrefix,
        });

        const updated = saveHistoryEntry({
          url: cached.url,
          payload: validation.payload,
          template: activeTemplate,
          label: meta.label,
          summary: validation.summary,
          filenamePrefix: meta.filenamePrefix,
        });
        historyUi.render(updated, updated[0]?.id || null);
        showToast('Recuperado do histórico');
        return;
      } catch {
        // Caso o objeto antigo do S3 não exista mais, remove do cache e gera um novo
        removeHistoryEntry(cached.id);
        historyUi.render(getHistoryItems(), null);
      }
    }

    activeAbortController?.abort();
    const controller = new AbortController();
    activeAbortController = controller;

    setSubmitting(true);
    preview.showLoading({
      onCancel: () => controller.abort(),
    });

    try {
      const response = await requestQrCodeGeneration(validation.payload, {
        signal: controller.signal,
      });

      await preview.showResult({
        url: response.url,
        payload: validation.payload,
        displayText: validation.summary,
        label: meta.label,
        filenamePrefix: meta.filenamePrefix,
      });

      const updated = saveHistoryEntry({
        url: response.url,
        payload: validation.payload,
        template: activeTemplate,
        label: meta.label,
        summary: validation.summary,
        filenamePrefix: meta.filenamePrefix,
      });
      historyUi.render(updated, updated[0]?.id || null);
    } catch (error) {
      if (error instanceof QrCodeServiceError && error.code === 'ABORTED') {
        const previous = preview.getCurrentResult();
        if (previous) {
          await preview.showResult(previous);
        } else {
          preview.showEmpty();
        }
      } else {
        preview.showError(error?.message);
      }
    } finally {
      if (activeAbortController === controller) {
        activeAbortController = null;
        setSubmitting(false);
      }
    }
  });

  downloadQrBtn?.addEventListener('click', async () => {
    const current = preview.getCurrentResult();
    if (!current?.url) return;

    const filename = `${current.filenamePrefix}-${Date.now()}.png`;
    const result = await downloadQrImage(current.url, filename);
    showToast(
      result.method === 'download'
        ? 'Download iniciado'
        : 'Imagem aberta em nova aba'
    );
  });

  copyLinkBtn?.addEventListener('click', async () => {
    const current = preview.getCurrentResult();
    if (!current?.url) return;

    try {
      await navigator.clipboard.writeText(current.url);
      showToast('Link copiado');
    } catch {
      showToast('Não foi possível copiar o link');
    }
  });

  updateCounter();
  historyUi.render(getHistoryItems(), null);
}

initApp();
