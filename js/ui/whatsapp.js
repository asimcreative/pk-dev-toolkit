import { formatMobile } from '../lib/mobile.js';
import { buildWhatsAppLink, whatsAppAnchor } from '../lib/whatsapp.js';
import { createAnnouncer, el, icon, renderEmpty, renderResult } from './dom.js';
import { bindExamples } from './tool.js';

/**
 * A chat-style preview of how the pre-filled message will look once the
 * link is opened. Drawn locally; no QR code or remote service involved.
 *
 * @param {string} title
 * @param {string} message
 * @returns {HTMLElement}
 */
function chatPreview(title, message) {
  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return el(
    'figure',
    { class: 'wa-preview', 'aria-label': 'Chat preview' },
    el(
      'div',
      { class: 'wa-bar' },
      el('span', { class: 'wa-avatar', 'aria-hidden': 'true' }, icon('phone')),
      el('span', { class: 'wa-title', text: title }),
    ),
    el(
      'div',
      { class: 'wa-chat' },
      message.trim()
        ? el(
            'p',
            { class: 'wa-bubble' },
            el('span', { class: 'wa-text', text: message }),
            el('span', { class: 'wa-meta', 'aria-hidden': 'true', text: `${time} ✓✓` }),
          )
        : el('p', { class: 'wa-empty', text: 'No message: the chat opens with an empty text box.' }),
    ),
    el('figcaption', { class: 'cheque-caption', text: 'Preview of the message box after the link is opened. Not a QR code.' }),
  );
}

export function initWhatsApp() {
  const phone = /** @type {HTMLInputElement | null} */ (document.getElementById('wa-phone'));
  const message = /** @type {HTMLTextAreaElement | null} */ (document.getElementById('wa-message'));
  const result = document.getElementById('wa-result');
  const status = document.getElementById('wa-status');
  const count = document.getElementById('wa-count');

  if (!phone || !message || !result || !status || !count) return;

  const announce = createAnnouncer(status);

  const update = () => {
    const length = [...message.value].length;
    count.textContent = `${length} ${length === 1 ? 'character' : 'characters'}`;

    if (phone.value.trim() === '' && message.value.trim() === '') {
      phone.removeAttribute('aria-invalid');
      renderEmpty(result, 'chat', 'Add a number, a message, or both to build a link.');
      announce('');
      return;
    }

    const link = buildWhatsAppLink({ phone: phone.value, message: message.value });

    if (!link.ok || link.url === null) {
      phone.setAttribute('aria-invalid', 'true');
      renderResult(result, { ok: false, title: 'Cannot build a link', message: link.reason });
      announce(`Cannot build a link. ${link.reason}`);
      return;
    }

    phone.removeAttribute('aria-invalid');
    const url = link.url;

    let title = 'Choose a chat';
    if (link.kind === 'pakistan') title = /** @type {string} */ (formatMobile(phone.value, 'international'));
    if (link.kind === 'international') title = `+${link.digits}`;

    const actions = el(
      'div',
      { class: 'row wa-actions' },
      el(
        'a',
        { class: 'btn btn-primary', href: url, target: '_blank', rel: 'noopener noreferrer' },
        icon('send'),
        'Open link',
        el('span', { class: 'sr-only', text: '(opens in a new tab)' }),
      ),
    );

    const lead = el('div', {}, chatPreview(title, message.value), actions);

    renderResult(result, {
      ok: true,
      title: link.kind === 'none' ? 'Share link ready' : 'Chat link ready',
      message:
        link.kind === 'none'
          ? 'No number given, so WhatsApp will ask which chat to send the message to.'
          : null,
      facts: [
        { label: 'wa.me link', value: url, style: 'code' },
        { label: 'HTML button', value: whatsAppAnchor(url), style: 'code' },
      ],
      lead,
    });
    announce(link.kind === 'none' ? 'Share link ready.' : `Chat link ready for ${title}.`);
  };

  phone.addEventListener('input', update);
  message.addEventListener('input', update);
  update();

  const examples = [
    ['0300-1234567', 'Assalam o Alaikum! I would like to order the blue kurta (size M).\nIs cash on delivery available in Karachi?'],
    ['+92 321 7654321', 'Hi, I saw your listing. Is it still available?'],
    ['', 'Check out this free toolkit for Pakistani developers: https://asimcreative.github.io/pk-dev-toolkit/'],
  ];

  bindExamples('whatsapp', examples.map((_, i) => String(i)), (i) => {
    const [number, text] = examples[Number(i)];
    phone.value = number;
    message.value = text;
    update();
    phone.focus();
  });
}
