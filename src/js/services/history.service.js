import { API_CONFIG } from '../config/api.config.js';
import { isSafeHttpUrl } from '../utils/validators.js';

const STORAGE_KEY = 'qrcode_history_v1';

// Fallback em memória para a sessão caso o navegador bloqueie localStorage
let memoryFallback = [];

function isValidEntry(item) {
  return (
    item &&
    typeof item === 'object' &&
    typeof item.id === 'string' &&
    typeof item.payload === 'string' &&
    typeof item.label === 'string' &&
    isSafeHttpUrl(item.url)
  );
}

function readRawList() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...memoryFallback];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(isValidEntry)
      .slice(0, API_CONFIG.MAX_HISTORY_ITEMS);
  } catch {
    return [...memoryFallback];
  }
}

function writeRawList(items) {
  const capped = items.slice(0, API_CONFIG.MAX_HISTORY_ITEMS);
  memoryFallback = capped;

  try {
    if (capped.length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(capped));
    }
  } catch {
    // Mantém em memoryFallback durante a sessão se quota/permissão falhar
  }

  return capped;
}

function createEntryId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID().slice(0, 8);
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function getHistoryItems() {
  return readRawList();
}

export function findCachedEntryByPayload(payload) {
  if (!payload) return null;
  const items = readRawList();
  return items.find((item) => item.payload === payload) || null;
}

export function saveHistoryEntry({
  url,
  payload,
  template,
  label,
  summary,
  filenamePrefix,
}) {
  if (!isSafeHttpUrl(url) || !payload) {
    return readRawList();
  }

  const existing = readRawList();
  const prevMatch = existing.find((item) => item.payload === payload);
  const filtered = existing.filter(
    (item) => item.payload !== payload && item.url !== url
  );

  const entry = {
    id: prevMatch?.id || createEntryId(),
    url,
    payload,
    template,
    label,
    summary: summary || payload,
    filenamePrefix: filenamePrefix || 'qrcode',
    createdAt: Date.now(),
  };

  return writeRawList([entry, ...filtered]);
}

export function removeHistoryEntry(id) {
  const filtered = readRawList().filter((item) => item.id !== id);
  return writeRawList(filtered);
}

export function clearHistoryEntries() {
  return writeRawList([]);
}
