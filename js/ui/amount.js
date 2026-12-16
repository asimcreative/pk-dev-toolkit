import { chequePkr, cleanAmountInput, formatPkr, shortPkr, wordsPkr } from '../lib/amount.js';
import { Decimal } from '../lib/decimal.js';
import { createAnnouncer, el, renderEmpty, renderResult } from './dom.js';
import { bindExamples, fill, setInvalid } from './tool.js';

/** Keeps the words readable; the library itself has no upper limit. */
const MAX_INTEGER_DIGITS = 24;

/**
 * @param {string} name
 * @returns {string}
 */
function radioValue(name) {
  const checked = /** @type {HTMLInputElement | null} */ (document.querySelector(`input[name="${name}"]:checked`));
  return checked ? checked.value : '';
}

/**
 * A small cheque-style preview: the words line and the amount box.
 *
 * @param {string} words
 * @param {string} figure
 * @returns {HTMLElement}
 */
function chequePreview(words, figure) {
  return el(
    'figure',
    { class: 'cheque', 'aria-label': 'Cheque preview' },
    el('div', { class: 'cheque-top' }, el('span', { text: 'Pay' }), el('span', { class: 'cheque-line' })),
    el(
      'div',
      { class: 'cheque-body' },
      el('p', { class: 'cheque-words', text: words }),
      el('p', { class: 'cheque-figure mono', text: figure }),
    ),
    el('figcaption', { class: 'cheque-caption', text: 'Preview only, not to scale.' }),
  );
}

export function initAmount() {
  const input = /** @type {HTMLInputElement | null} */ (document.getElementById('amount-input'));
  const result = document.getElementById('amount-result');
  const status = document.getElementById('amount-status');
  const panel = document.getElementById('panel-amount');
  const parens = /** @type {HTMLInputElement | null} */ (document.getElementById('amount-parens'));

  if (!input || !result || !status || !panel || !parens) return;

  const announce = createAnnouncer(status);

  const update = () => {
    const raw = input.value;

    if (raw.trim() === '') {
      setInvalid(input, false);
      renderEmpty(result, 'cash', 'Enter an amount to see it grouped, shortened and written in words.');
      announce('');
      return;
    }

    let value;
    try {
      value = Decimal.from(cleanAmountInput(raw));
      if (value.integer.length > MAX_INTEGER_DIGITS) {
        throw new Error(`Amounts up to ${MAX_INTEGER_DIGITS} digits before the decimal point are supported here.`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setInvalid(input, true);
      renderResult(result, { ok: false, title: 'Not a valid amount', message });
      announce(`Not a valid amount. ${message}`);
      return;
    }

    setInvalid(input, false);

    const amount = value.toString();
    const symbol = radioValue('amount-symbol');
    const decimals = Number(radioValue('amount-decimals') || 2);
    const lakh = radioValue('amount-lakh') || 'Lakh';

    const grouped = formatPkr(amount, { decimals, symbol, parentheses: parens.checked });
    const short = shortPkr(amount, { symbol, lakh });
    const words = wordsPkr(amount, { lakh });

    /** @type {import('./dom.js').Fact[]} */
    const facts = [
      { label: 'Grouped', value: grouped },
      { label: 'Short form', value: short },
      { label: 'In words', value: words, style: 'prose' },
    ];

    let preview = null;

    if (value.negative) {
      facts.push({ label: 'Cheque', value: 'A cheque amount cannot be negative.', style: 'plain', copy: false });
    } else {
      const cheque = chequePkr(amount, { lakh });
      const rounded = value.round(2);
      const hasPaisa = /[1-9]/.test(rounded.fraction);
      const figure = `Rs. ${formatPkr(amount, { decimals: hasPaisa ? 2 : 0 })}${hasPaisa ? '' : '/-'}`;

      facts.push({ label: 'Cheque wording', value: cheque, style: 'prose' });
      preview = chequePreview(cheque, figure);
    }

    renderResult(result, { ok: true, title: 'Valid amount', facts, extra: preview });
    announce(`${grouped}. ${words}.`);
  };

  panel.addEventListener('input', update);
  panel.addEventListener('change', update);
  update();

  bindExamples('amount', ['12345678.50', 'Rs. 1,25,000', '2.675', '99999999999.99', '0.75', '-1500'], (v) =>
    fill(input, v),
  );
}
