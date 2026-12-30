const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HAS_SCHEME_PATTERN = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//;

export function normalizeAndValidateUrl(rawInput) {
  const trimmed = String(rawInput ?? '').trim();

  if (!trimmed) {
    return {
      valid: false,
      value: '',
      error: 'Informe uma URL.',
    };
  }

  const candidate = HAS_SCHEME_PATTERN.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    const isHttp = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    const hasValidHost =
      parsed.hostname === 'localhost' ||
      (parsed.hostname.includes('.') && !parsed.hostname.endsWith('.'));

    if (!isHttp || !hasValidHost) {
      return {
        valid: false,
        value: candidate,
        error: 'Informe uma URL válida (ex: https://seusite.com.br).',
      };
    }

    return { valid: true, value: candidate, error: null };
  } catch {
    return {
      valid: false,
      value: candidate,
      error: 'Formato de URL inválido.',
    };
  }
}

export function validateEmailAddress(rawEmail) {
  const trimmed = String(rawEmail ?? '').trim();

  if (!trimmed) {
    return {
      valid: false,
      value: '',
      error: 'Informe o e-mail do destinatário.',
    };
  }

  if (!EMAIL_PATTERN.test(trimmed)) {
    return {
      valid: false,
      value: trimmed,
      error: 'Digite um endereço de e-mail válido.',
    };
  }

  return { valid: true, value: trimmed, error: null };
}

export function extractDigits(rawValue) {
  return String(rawValue ?? '').replace(/\D/g, '');
}

// Caracteres reservados no formato WIFI: do ZXing: \ ; , " :
export function escapeWifiField(rawValue) {
  return String(rawValue ?? '').replace(/([\\;,":])/g, '\\$1');
}

export function isSafeHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return false;
  }

  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
