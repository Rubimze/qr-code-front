import { API_CONFIG } from '../config/api.config.js';

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
});

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
});

function formatTimestamp(epochMs) {
  if (!epochMs) return '';
  const date = new Date(epochMs);
  const now = new Date();
  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  return isSameDay ? timeFormatter.format(date) : dateFormatter.format(date);
}

function createRemoveIcon() {
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const p1 = document.createElementNS(svgNs, 'path');
  p1.setAttribute('d', 'M18 6L6 18');
  const p2 = document.createElementNS(svgNs, 'path');
  p2.setAttribute('d', 'M6 6l12 12');

  svg.append(p1, p2);
  return svg;
}

export function createHistoryController({ onSelect, onRemove, onClear }) {
  const emptyEl = document.getElementById('historyEmpty');
  const listEl = document.getElementById('historyList');
  const footEl = document.getElementById('historyFoot');
  const footerMetaEl = document.getElementById('historyFooterMeta');
  const countEl = document.getElementById('historyCount');
  const clearBtn = document.getElementById('clearHistoryBtn');

  let currentItems = [];
  let activeId = null;

  clearBtn?.addEventListener('click', () => {
    onClear?.();
  });

  listEl?.addEventListener('click', (event) => {
    const removeBtn = event.target.closest('[data-remove-id]');
    if (removeBtn) {
      const id = removeBtn.dataset.removeId;
      if (id) onRemove?.(id);
      return;
    }

    const selectBtn = event.target.closest('[data-select-id]');
    if (selectBtn) {
      const id = selectBtn.dataset.selectId;
      const entry = currentItems.find((item) => item.id === id);
      if (entry) onSelect?.(entry);
    }
  });

  function render(items, selectedId = activeId) {
    if (!listEl) return;

    currentItems = Array.isArray(items) ? items : [];
    activeId = selectedId;

    const count = currentItems.length;

    if (countEl) {
      countEl.textContent = String(count);
      countEl.hidden = count === 0;
    }

    if (count === 0) {
      if (emptyEl) emptyEl.hidden = false;
      listEl.hidden = true;
      if (footEl) footEl.hidden = true;
      listEl.replaceChildren();
      return;
    }

    if (emptyEl) emptyEl.hidden = true;
    listEl.hidden = false;
    if (footEl) footEl.hidden = false;
    if (footerMetaEl) {
      footerMetaEl.textContent = `${count} de ${API_CONFIG.MAX_HISTORY_ITEMS} salvos no navegador`;
    }

    const fragment = document.createDocumentFragment();

    for (const entry of currentItems) {
      const li = document.createElement('li');
      li.className = 'history-row';
      li.dataset.entryId = entry.id;
      if (entry.id === activeId) {
        li.dataset.active = 'true';
      }

      const itemBtn = document.createElement('button');
      itemBtn.type = 'button';
      itemBtn.className = 'history-item';
      itemBtn.dataset.selectId = entry.id;

      const thumbWrap = document.createElement('span');
      thumbWrap.className = 'history-thumb';

      const img = document.createElement('img');
      img.src = entry.url;
      img.alt = '';
      img.width = 26;
      img.height = 26;
      img.loading = 'lazy';
      img.decoding = 'async';
      thumbWrap.appendChild(img);

      const info = document.createElement('span');
      info.className = 'history-info';

      const tag = document.createElement('span');
      tag.className = 'history-tag';
      tag.textContent = entry.label;

      const summary = document.createElement('span');
      summary.className = 'history-summary';
      summary.textContent = entry.summary || entry.payload;

      info.append(tag, summary);

      const time = document.createElement('time');
      time.className = 'history-time';
      time.textContent = formatTimestamp(entry.createdAt);

      itemBtn.append(thumbWrap, info, time);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'history-remove';
      removeBtn.dataset.removeId = entry.id;
      removeBtn.setAttribute('aria-label', 'Remover item do histórico');
      removeBtn.title = 'Remover';
      removeBtn.appendChild(createRemoveIcon());

      li.append(itemBtn, removeBtn);
      fragment.appendChild(li);
    }

    listEl.replaceChildren(fragment);
  }

  function setActive(id) {
    activeId = id;
    if (!listEl) return;
    for (const row of listEl.querySelectorAll('.history-row')) {
      if (row.dataset.entryId === id) {
        row.dataset.active = 'true';
      } else {
        delete row.dataset.active;
      }
    }
  }

  return {
    render,
    setActive,
  };
}
