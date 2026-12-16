/**
 * Small DOM helpers shared by the tool panels. No framework, no globals.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Creates an element. `attrs` keys starting with "on" become listeners,
 * `class` and `text` are shortcuts, everything else is set as an attribute.
 *
 * @param {string} tag
 * @param {Record<string, any>} [attrs]
 * @param {...(Node | string | null | undefined | false)} children
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);

  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;

    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }

  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child);
  }

  return node;
}

/**
 * An icon from the inline sprite in index.html.
 *
 * @param {string} name  Symbol id without the "i-" prefix.
 * @param {string} [className]
 * @returns {SVGSVGElement}
 */
export function icon(name, className = 'icon') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}

/**
 * @param {(...args: any[]) => void} fn
 * @param {number} wait
 */
export function debounce(fn, wait) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;

  return (/** @type {any[]} */ ...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

/**
 * Returns a function that writes to a visually hidden aria-live region once
 * typing pauses, so screen readers hear the outcome without every keystroke.
 *
 * @param {HTMLElement} region
 * @param {number} [wait]
 * @returns {(message: string) => void}
 */
export function createAnnouncer(region, wait = 700) {
  let last = '';

  return debounce((/** @type {string} */ message) => {
    if (message === last) return;
    last = message;
    region.textContent = message;
  }, wait);
}

let toastTimer = 0;

/**
 * @param {string} message
 */
export function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.replaceChildren(icon('check'), document.createTextNode(message));
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

/**
 * Copies text to the clipboard, with a fallback for browsers or contexts
 * where the async Clipboard API is unavailable.
 *
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }

  const area = el('textarea', { readonly: true, 'aria-hidden': 'true' });
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }

  area.remove();
  return copied;
}

/**
 * A small icon button that copies a value and confirms with a toast.
 *
 * @param {string} label   What is being copied, e.g. "E.164 number".
 * @param {() => string} getText
 * @returns {HTMLButtonElement}
 */
export function copyButton(label, getText) {
  const button = /** @type {HTMLButtonElement} */ (
    el('button', { type: 'button', class: 'copy-btn', 'aria-label': `Copy ${label}`, title: `Copy ${label}` }, icon('copy'))
  );

  button.addEventListener('click', async () => {
    const ok = await copyText(getText());
    showToast(ok ? `Copied ${label}` : 'Copy failed. Select the text and copy it manually.');

    if (ok) {
      button.classList.add('is-copied');
      button.replaceChildren(icon('check'));
      setTimeout(() => {
        button.classList.remove('is-copied');
        button.replaceChildren(icon('copy'));
      }, 1400);
    }
  });

  return button;
}

/**
 * @typedef {object} Fact
 * @property {string} label
 * @property {string} value
 * @property {'mono' | 'code' | 'prose' | 'plain'} [style]
 * @property {boolean} [copy]  Defaults to true.
 */

/**
 * Renders a list of labelled values, each with an optional copy button.
 *
 * @param {Fact[]} facts
 * @returns {HTMLElement}
 */
export function factList(facts) {
  return el(
    'dl',
    { class: 'facts' },
    ...facts.map(({ label, value, style = 'mono', copy = true }) =>
      el(
        'div',
        { class: 'fact' },
        el('dt', { text: label }),
        el('dd', { class: style === 'plain' ? null : style, text: value }),
        copy ? copyButton(label, () => value) : null,
      ),
    ),
  );
}

/**
 * Placeholder shown before anything is entered.
 *
 * @param {HTMLElement} container
 * @param {string} iconName
 * @param {string} text
 */
export function renderEmpty(container, iconName, text) {
  container.replaceChildren(el('div', { class: 'result-empty' }, el('div', {}, icon(iconName), el('p', { text }))));
}

/**
 * Valid / invalid badge plus optional message and facts.
 *
 * @param {HTMLElement} container
 * @param {{ ok: boolean, title: string, message?: string | null, facts?: Fact[], lead?: Node | null, extra?: Node | null }} result
 */
export function renderResult(container, { ok, title, message = null, facts = [], lead = null, extra = null }) {
  const children = [
    el('p', { class: `status ${ok ? 'status-ok' : 'status-bad'}` }, icon(ok ? 'check' : 'x'), title),
    message ? el('p', { class: 'result-message', text: message }) : null,
    lead,
    facts.length ? factList(facts) : null,
    extra,
  ];

  container.replaceChildren(...children.filter((child) => child !== null));
}
