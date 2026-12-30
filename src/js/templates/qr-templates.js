import { API_CONFIG } from '../config/api.config.js';
import {
  escapeWifiField,
  extractDigits,
  normalizeAndValidateUrl,
  validateEmailAddress,
} from '../utils/validators.js';

export const TEMPLATE_TYPES = Object.freeze({
  URL: 'url',
  TEXT: 'text',
  WIFI: 'wifi',
  WHATSAPP: 'whatsapp',
  EMAIL: 'email',
});

export const TEMPLATE_META = Object.freeze({
  [TEMPLATE_TYPES.URL]: {
    label: 'Link',
    filenamePrefix: 'qrcode-link',
  },
  [TEMPLATE_TYPES.TEXT]: {
    label: 'Texto',
    filenamePrefix: 'qrcode-texto',
  },
  [TEMPLATE_TYPES.WIFI]: {
    label: 'Wi-Fi',
    filenamePrefix: 'qrcode-wifi',
  },
  [TEMPLATE_TYPES.WHATSAPP]: {
    label: 'WhatsApp',
    filenamePrefix: 'qrcode-whatsapp',
  },
  [TEMPLATE_TYPES.EMAIL]: {
    label: 'E-mail',
    filenamePrefix: 'qrcode-email',
  },
});

function checkMaxLength(payload) {
  if (payload.length > API_CONFIG.MAX_PAYLOAD_LENGTH) {
    return {
      valid: false,
      payload,
      summary: '',
      fieldId: null,
      error: `Conteúdo muito longo (máximo de ${API_CONFIG.MAX_PAYLOAD_LENGTH} caracteres).`,
    };
  }
  return null;
}

const BUILDERS = {
  [TEMPLATE_TYPES.URL](values) {
    const check = normalizeAndValidateUrl(values.urlInput);
    if (!check.valid) {
      return {
        valid: false,
        payload: check.value,
        summary: '',
        fieldId: 'urlInput',
        error: check.error,
      };
    }

    const summary = check.value.replace(/^https?:\/\//i, '');
    return (
      checkMaxLength(check.value) ?? {
        valid: true,
        payload: check.value,
        summary,
        fieldId: null,
        error: null,
      }
    );
  },

  [TEMPLATE_TYPES.TEXT](values) {
    const text = String(values.textInput ?? '').trim();
    if (!text) {
      return {
        valid: false,
        payload: '',
        summary: '',
        fieldId: 'textInput',
        error: 'Digite um texto para gerar o QR Code.',
      };
    }

    const lengthError = checkMaxLength(text);
    if (lengthError) {
      return { ...lengthError, fieldId: 'textInput' };
    }

    return {
      valid: true,
      payload: text,
      summary: text.replace(/\s+/g, ' '),
      fieldId: null,
      error: null,
    };
  },

  [TEMPLATE_TYPES.WIFI](values) {
    const ssid = String(values.wifiSsid ?? '').trim();
    const encryption = values.wifiEncryption || 'WPA';
    const password = String(values.wifiPassword ?? '');
    const isHidden = Boolean(values.wifiHidden);

    if (!ssid) {
      return {
        valid: false,
        payload: '',
        summary: '',
        fieldId: 'wifiSsid',
        error: 'Informe o nome da rede (SSID).',
      };
    }

    if (encryption !== 'nopass' && !password) {
      return {
        valid: false,
        payload: '',
        summary: '',
        fieldId: 'wifiPassword',
        error: 'Informe a senha da rede ou selecione "Sem senha".',
      };
    }

    const parts = [`WIFI:T:${encryption};`, `S:${escapeWifiField(ssid)};`];
    if (encryption !== 'nopass') {
      parts.push(`P:${escapeWifiField(password)};`);
    }
    if (isHidden) {
      parts.push('H:true;');
    }
    parts.push(';');

    const payload = parts.join('');
    // Não expõe a senha da rede no resumo exibido na lista de histórico
    const summary = encryption === 'nopass' ? `${ssid} (aberta)` : ssid;

    return (
      checkMaxLength(payload) ?? {
        valid: true,
        payload,
        summary,
        fieldId: null,
        error: null,
      }
    );
  },

  [TEMPLATE_TYPES.WHATSAPP](values) {
    const countryDigits = extractDigits(values.waCountry || '55') || '55';
    const phoneDigits = extractDigits(values.waPhone);
    const message = String(values.waMessage ?? '').trim();

    if (!phoneDigits || phoneDigits.length < 8 || phoneDigits.length > 13) {
      return {
        valid: false,
        payload: '',
        summary: '',
        fieldId: 'waPhone',
        error: 'Informe um telefone válido com DDD.',
      };
    }

    const baseUrl = `https://wa.me/${countryDigits}${phoneDigits}`;
    const payload = message
      ? `${baseUrl}?text=${encodeURIComponent(message)}`
      : baseUrl;
    const summary = `+${countryDigits} ${phoneDigits}`;

    return (
      checkMaxLength(payload) ?? {
        valid: true,
        payload,
        summary,
        fieldId: null,
        error: null,
      }
    );
  },

  [TEMPLATE_TYPES.EMAIL](values) {
    const emailCheck = validateEmailAddress(values.emailTo);
    if (!emailCheck.valid) {
      return {
        valid: false,
        payload: '',
        summary: '',
        fieldId: 'emailTo',
        error: emailCheck.error,
      };
    }

    const subject = String(values.emailSubject ?? '').trim();
    const body = String(values.emailBody ?? '').trim();

    const query = [];
    if (subject) query.push(`subject=${encodeURIComponent(subject)}`);
    if (body) query.push(`body=${encodeURIComponent(body)}`);

    const payload =
      query.length > 0
        ? `mailto:${emailCheck.value}?${query.join('&')}`
        : `mailto:${emailCheck.value}`;
    const summary = subject
      ? `${emailCheck.value} — ${subject}`
      : emailCheck.value;

    return (
      checkMaxLength(payload) ?? {
        valid: true,
        payload,
        summary,
        fieldId: null,
        error: null,
      }
    );
  },
};

export function buildQrPayload(templateId, formValues) {
  const builder = BUILDERS[templateId];
  if (!builder) {
    return {
      valid: false,
      payload: '',
      summary: '',
      fieldId: null,
      error: 'Tipo inválido.',
    };
  }
  return builder(formValues);
}
