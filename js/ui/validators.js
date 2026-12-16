import { inspectCnic } from '../lib/cnic.js';
import { inspectIban } from '../lib/iban.js';
import { inspectMobile } from '../lib/mobile.js';
import { createAnnouncer, renderEmpty, renderResult } from './dom.js';
import { bindExamples, fill, onInput, setInvalid } from './tool.js';

/**
 * @param {string} id
 * @returns {{ input: HTMLInputElement, result: HTMLElement, announce: (message: string) => void } | null}
 */
function parts(id) {
  const input = /** @type {HTMLInputElement | null} */ (document.getElementById(`${id}-input`));
  const result = document.getElementById(`${id}-result`);
  const status = document.getElementById(`${id}-status`);

  if (!input || !result || !status) return null;

  return { input, result, announce: createAnnouncer(status) };
}

export function initCnic() {
  const p = parts('cnic');
  if (!p) return;

  onInput(p.input, (value) => {
    const r = inspectCnic(value);
    setInvalid(p.input, !r.empty && !r.valid);

    if (r.empty) {
      renderEmpty(p.result, 'id', 'Type or paste a CNIC to check it.');
      p.announce('');
      return;
    }

    if (!r.valid) {
      renderResult(p.result, { ok: false, title: 'Not a valid CNIC', message: r.reason });
      p.announce(`Not a valid CNIC. ${r.reason}`);
      return;
    }

    const gender = r.gender === 'male' ? 'Male' : 'Female';
    renderResult(p.result, {
      ok: true,
      title: 'Valid CNIC',
      facts: [
        { label: 'Formatted', value: /** @type {string} */ (r.formatted) },
        { label: 'Digits only', value: /** @type {string} */ (r.digits) },
        {
          label: 'Gender digit',
          value: `${gender} (last digit ${r.genderDigit} is ${r.gender === 'male' ? 'odd' : 'even'})`,
          style: 'plain',
          copy: false,
        },
      ],
    });
    p.announce(`Valid CNIC, ${r.formatted}, ${gender.toLowerCase()}.`);
  });

  bindExamples('cnic', ['35202-1234567-1', '4210112345678', '35202-12345671', '0520212345671'], (v) => fill(p.input, v));
}

export function initMobile() {
  const p = parts('mobile');
  if (!p) return;

  onInput(p.input, (value) => {
    const r = inspectMobile(value);
    setInvalid(p.input, !r.empty && !r.valid);

    if (r.empty) {
      renderEmpty(p.result, 'phone', 'Type or paste a Pakistani mobile number.');
      p.announce('');
      return;
    }

    if (!r.valid) {
      renderResult(p.result, { ok: false, title: 'Not a valid mobile number', message: r.reason });
      p.announce(`Not a valid mobile number. ${r.reason}`);
      return;
    }

    renderResult(p.result, {
      ok: true,
      title: 'Valid mobile number',
      facts: [
        { label: 'E.164', value: /** @type {string} */ (r.e164) },
        { label: 'Local', value: /** @type {string} */ (r.local) },
        { label: 'International', value: /** @type {string} */ (r.international) },
        { label: 'Digits for wa.me and APIs', value: /** @type {string} */ (r.digits) },
      ],
    });
    p.announce(`Valid mobile number, ${r.international}.`);
  });

  bindExamples('mobile', ['0300-1234567', '+92 333 7654321', '00923211234567', '021-35123456', '0300-123456'], (v) =>
    fill(p.input, v),
  );
}

export function initIban() {
  const p = parts('iban');
  if (!p) return;

  onInput(p.input, (value) => {
    const r = inspectIban(value);
    setInvalid(p.input, !r.empty && !r.valid);

    if (r.empty) {
      renderEmpty(p.result, 'bank', 'Type or paste a Pakistani IBAN (24 characters, starts with PK).');
      p.announce('');
      return;
    }

    if (!r.valid) {
      renderResult(p.result, { ok: false, title: 'Not a valid IBAN', message: r.reason });
      p.announce(`Not a valid IBAN. ${r.reason}`);
      return;
    }

    const bank = r.bankName ?? 'Not in the built-in list of common banks';
    renderResult(p.result, {
      ok: true,
      title: 'Valid IBAN',
      message: 'The format is right and the mod-97 check digits match.',
      facts: [
        { label: 'Grouped', value: /** @type {string} */ (r.formatted) },
        { label: 'Compact', value: /** @type {string} */ (r.compact) },
        { label: `Bank code ${r.bankCode}`, value: bank, style: 'plain', copy: false },
        { label: 'Account number', value: /** @type {string} */ (r.accountNumber) },
        { label: 'Check digits', value: /** @type {string} */ (r.checkDigits), copy: false },
      ],
    });
    p.announce(`Valid IBAN. Bank code ${r.bankCode}${r.bankName ? `, ${r.bankName}` : ''}.`);
  });

  bindExamples(
    'iban',
    ['PK36SCBL0000001123456702', 'pk36 scbl 0000 0011 2345 6702', 'PK37SCBL0000001123456702', 'PK36SCBL00000011234567'],
    (v) => fill(p.input, v),
  );
}
