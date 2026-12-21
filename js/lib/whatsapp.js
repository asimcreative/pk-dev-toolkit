import { normalizeMobile, stripSeparators } from './mobile.js';
import { cleanPasted, toInputString, trim } from './text.js';

/** E.164 allows at most 15 digits including the country code. */
const INTERNATIONAL = /^(?:\+|00)([1-9]\d{6,14})$/;

/**
 * The "(0)" in "+44 (0)7700 900123": the digit to dial inside the country
 * only. It is not part of the international number.
 */
const TRUNK_ZERO = /^((?:\+|00)[\d\s.-]+)\(0\)/;

/**
 * @typedef {object} WhatsAppLink
 * @property {boolean} ok
 * @property {string | null} url      https://wa.me/923001234567?text=...
 * @property {string | null} digits   Number as used by wa.me, without + or 00
 * @property {'pakistan' | 'international' | 'none' | null} kind
 * @property {string | null} reason   Why no link could be built
 */

/**
 * Builds a WhatsApp click-to-chat link.
 *
 * - Pakistani mobiles in any common form become 92XXXXXXXXXX.
 * - Other countries work when written with + or 00 and the country code.
 * - A "(0)" after the country code is left out, as in "+44 (0)7700 900123".
 * - An empty number gives a share link (https://wa.me/?text=...), which
 *   lets the sender pick the chat.
 *
 * The message is encoded with encodeURIComponent, so spaces become %20,
 * new lines %0A and emoji are UTF-8 encoded.
 *
 * @param {{ phone?: unknown, message?: unknown }} input
 * @returns {WhatsAppLink}
 */
export function buildWhatsAppLink({ phone = '', message = '' } = {}) {
  const number = trim(cleanPasted(toInputString(phone) ?? '')).replace(TRUNK_ZERO, '$1');
  const text = typeof message === 'string' ? message : '';
  const query = text.trim() === '' ? '' : `?text=${encodeURIComponent(text)}`;

  if (number === '') {
    if (query === '') {
      return fail('Enter a phone number, a message, or both.');
    }

    return { ok: true, url: `https://wa.me/${query}`, digits: null, kind: 'none', reason: null };
  }

  const pakistani = normalizeMobile(number);

  if (pakistani !== null) {
    const digits = pakistani.slice(1);
    return { ok: true, url: `https://wa.me/${digits}${query}`, digits, kind: 'pakistan', reason: null };
  }

  const international = INTERNATIONAL.exec(stripSeparators(number));

  if (international !== null && !international[1].startsWith('92')) {
    const digits = international[1];
    return { ok: true, url: `https://wa.me/${digits}${query}`, digits, kind: 'international', reason: null };
  }

  return fail(
    'Enter a Pakistani mobile (0300-1234567) or another country\'s number starting with + or 00 and its country code.',
  );
}

/**
 * @param {string} reason
 * @returns {WhatsAppLink}
 */
function fail(reason) {
  return { ok: false, url: null, digits: null, kind: null, reason };
}

/**
 * Escapes text for use inside HTML text or a double-quoted attribute.
 *
 * @param {string} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * A ready-to-paste HTML link for a website or email signature.
 *
 * @param {string} url
 * @param {string} [label]
 * @returns {string}
 */
export function whatsAppAnchor(url, label = 'Chat on WhatsApp') {
  return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${escapeHtml(label)}</a>`;
}
