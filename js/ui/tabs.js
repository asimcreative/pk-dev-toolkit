/**
 * Accessible tabs (WAI-ARIA tabs pattern, automatic activation):
 * Left/Right (and Up/Down) move between tabs, Home/End jump to the ends,
 * and the active tab is mirrored in the URL hash (#iban, #amount...) so
 * every tool has a shareable link.
 *
 * @param {HTMLElement} tablist
 * @param {(id: string) => void} [onChange]
 */
export function initTabs(tablist, onChange) {
  const tabs = /** @type {HTMLButtonElement[]} */ ([...tablist.querySelectorAll('[role="tab"]')]);
  const idOf = (/** @type {HTMLElement} */ tab) => tab.id.replace(/^tab-/, '');

  /**
   * @param {HTMLButtonElement} tab
   * @param {{ focus?: boolean, updateHash?: boolean }} [options]
   */
  const select = (tab, { focus = false, updateHash = true } = {}) => {
    for (const other of tabs) {
      const active = other === tab;
      other.setAttribute('aria-selected', String(active));
      other.tabIndex = active ? 0 : -1;
      const panel = document.getElementById(/** @type {string} */ (other.getAttribute('aria-controls')));
      if (panel) panel.hidden = !active;
    }

    if (focus) tab.focus();

    if (updateHash) {
      const hash = `#${idOf(tab)}`;
      if (location.hash !== hash) history.replaceState(null, '', hash);
    }

    onChange?.(idOf(tab));
  };

  tablist.addEventListener('click', (event) => {
    const tab = /** @type {HTMLElement} */ (event.target).closest('[role="tab"]');
    if (tab) select(/** @type {HTMLButtonElement} */ (tab));
  });

  tablist.addEventListener('keydown', (event) => {
    const index = tabs.indexOf(/** @type {HTMLButtonElement} */ (document.activeElement));
    if (index === -1) return;

    /** @type {Record<string, number>} */
    const moves = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: tabs.length - 1,
    };

    if (!(event.key in moves)) return;

    event.preventDefault();
    const next = (moves[event.key] + tabs.length) % tabs.length;
    select(tabs[next], { focus: true });
  });

  const fromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const tab = tabs.find((candidate) => idOf(candidate) === id);
    if (tab) select(tab, { updateHash: false });
    return Boolean(tab);
  };

  window.addEventListener('hashchange', fromHash);

  if (!fromHash()) {
    select(tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') ?? tabs[0], { updateHash: false });
  }

  return {
    /** @param {string} id */
    show(id) {
      const tab = tabs.find((candidate) => idOf(candidate) === id);
      if (tab) select(tab, { focus: true });
    },
  };
}
