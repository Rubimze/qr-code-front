export function initTemplateTabs({ onChange }) {
  const tablist = document.getElementById('templateTablist');
  const form = document.getElementById('qrForm');
  if (!tablist) return { getActiveTemplate: () => 'url' };

  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));
  let activeTemplate = 'url';

  function activateTab(targetTab, { focusTab = false, focusFirstField = false } = {}) {
    const nextTemplate = targetTab?.dataset.template;
    if (!nextTemplate || nextTemplate === activeTemplate) {
      if (focusTab) targetTab?.focus();
      return;
    }

    const applySwitch = () => {
      activeTemplate = nextTemplate;
      const isHistory = nextTemplate === 'history';

      if (form) {
        form.hidden = isHistory;
      }

      for (const tab of tabs) {
        const selected = tab === targetTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
      }

      for (const panel of panels) {
        const visible = panel.dataset.panel === nextTemplate;
        panel.hidden = !visible;

        if (visible && focusFirstField && !isHistory) {
          panel.querySelector('input, textarea, select')?.focus();
        }
      }

      if (focusTab) targetTab.focus();
      onChange?.(nextTemplate);
    };

    const reducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (document.startViewTransition && !reducedMotion) {
      document.startViewTransition(applySwitch);
    } else {
      applySwitch();
    }
  }

  tablist.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) activateTab(tab, { focusFirstField: true });
  });

  tablist.addEventListener('keydown', (event) => {
    const currentIndex = tabs.indexOf(document.activeElement);
    if (currentIndex === -1) return;

    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;
    else return;

    event.preventDefault();
    activateTab(tabs[nextIndex], { focusTab: true });
  });

  return {
    getActiveTemplate: () => activeTemplate,
  };
}
