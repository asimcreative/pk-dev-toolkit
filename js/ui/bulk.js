import { MAX_ENTRIES, bulkToCsv, cleanList, splitEntries } from '../lib/bulk.js';
import { copyText, createAnnouncer, debounce, el, icon, renderEmpty, showToast } from './dom.js';
import { bindExamples } from './tool.js';

/** Rows drawn in the on-page preview; the CSV always has every row. */
const PREVIEW_ROWS = 200;

const SAMPLE = [
  '0300-1234567',
  '+92 321 7654321',
  '00923331234567',
  '0300 1234567',
  '021-35123456',
  '35202-1234567-1',
  '4210112345678',
  '35202-12345671',
  '0345 12345',
  'not a number',
].join('\n');

/**
 * @param {string} name
 * @returns {string}
 */
function radioValue(name) {
  const checked = /** @type {HTMLInputElement | null} */ (document.querySelector(`input[name="${name}"]:checked`));
  return checked ? checked.value : '';
}

/**
 * @param {string} label
 * @param {number} value
 * @param {string} [tone]
 */
function stat(label, value, tone = '') {
  return el(
    'div',
    { class: `stat ${tone}` },
    el('dt', { text: label }),
    el('dd', { text: value.toLocaleString('en-US') }),
  );
}

/**
 * @param {import('../lib/bulk.js').BulkRow[]} rows
 */
function previewTable(rows) {
  const shown = rows.slice(0, PREVIEW_ROWS);
  const body = el(
    'tbody',
    {},
    ...shown.map((row) => {
      const state = !row.valid ? 'invalid' : row.duplicate ? 'duplicate' : 'valid';
      const label = { valid: 'Valid', invalid: 'Invalid', duplicate: 'Duplicate' }[state];

      return el(
        'tr',
        { class: `is-${state}` },
        el('td', { class: 'num nowrap', text: String(row.line) }),
        el('td', { class: 'mono nowrap', text: row.input }),
        el('td', { class: 'nowrap', text: row.type === 'cnic' ? 'CNIC' : row.type === 'mobile' ? 'Mobile' : '?' }),
        el(
          'td',
          {},
          el('span', { class: `pill pill-${state}` }, icon(row.valid ? 'check' : 'x'), label),
          row.value ? el('span', { class: 'mono cell-value', text: row.value + (row.gender ? ` (${row.gender})` : '') }) : null,
          row.note ? el('span', { class: 'cell-note', text: row.note }) : null,
        ),
      );
    }),
  );

  return el(
    'div',
    { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': 'Cleaned entries' },
    el(
      'table',
      { class: 'table' },
      el(
        'caption',
        { class: 'sr-only', text: 'Cleaned entries' },
      ),
      el(
        'thead',
        {},
        el('tr', {}, el('th', { scope: 'col', text: '#' }), el('th', { scope: 'col', text: 'Input' }), el('th', { scope: 'col', text: 'Type' }), el('th', { scope: 'col', text: 'Result' })),
      ),
      body,
    ),
  );
}

/**
 * @param {string} csv
 */
function download(csv) {
  // The byte order mark makes Excel open the file as UTF-8.
  const blob = new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = el('a', { href: url, download: `cleaned-list-${new Date().toISOString().slice(0, 10)}.csv` });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function initBulk() {
  const input = /** @type {HTMLTextAreaElement | null} */ (document.getElementById('bulk-input'));
  const result = document.getElementById('bulk-result');
  const status = document.getElementById('bulk-status');
  const count = document.getElementById('bulk-count');
  const panel = document.getElementById('panel-bulk');
  const dedupe = /** @type {HTMLInputElement | null} */ (document.getElementById('bulk-dedupe'));
  const invalid = /** @type {HTMLInputElement | null} */ (document.getElementById('bulk-invalid'));
  const clear = document.getElementById('bulk-clear');

  if (!input || !result || !status || !count || !panel || !dedupe || !invalid || !clear) return;

  const announce = createAnnouncer(status);

  const update = () => {
    const entries = splitEntries(input.value).length;
    count.textContent = `${entries.toLocaleString('en-US')} ${entries === 1 ? 'entry' : 'entries'}`;

    if (entries === 0) {
      renderEmpty(result, 'list', 'Paste a list of mobile numbers or CNICs to clean it.');
      announce('');
      return;
    }

    const { rows, stats } = cleanList(input.value, {
      mode: /** @type {import('../lib/bulk.js').BulkMode} */ (radioValue('bulk-mode') || 'auto'),
      mobileFormat: /** @type {import('../lib/mobile.js').MobileFormat} */ (radioValue('bulk-format') || 'e164'),
    });

    const csvOptions = { includeInvalid: invalid.checked, removeDuplicates: dedupe.checked };
    const csvRows = rows.filter((row) => (csvOptions.includeInvalid || row.valid) && !(csvOptions.removeDuplicates && row.duplicate));
    const validValues = rows.filter((row) => row.valid && !row.duplicate).map((row) => row.value);

    const actions = el(
      'div',
      { class: 'row bulk-actions' },
      el(
        'button',
        {
          type: 'button',
          class: 'btn btn-primary',
          disabled: csvRows.length === 0,
          onclick: () => {
            download(bulkToCsv(rows, csvOptions));
            showToast(`Downloaded ${csvRows.length.toLocaleString('en-US')} rows`);
          },
        },
        icon('download'),
        `Download CSV (${csvRows.length.toLocaleString('en-US')} rows)`,
      ),
      el(
        'button',
        {
          type: 'button',
          class: 'btn btn-ghost',
          disabled: csvRows.length === 0,
          onclick: async () => {
            const ok = await copyText(bulkToCsv(rows, csvOptions));
            showToast(ok ? 'Copied CSV' : 'Copy failed');
          },
        },
        icon('copy'),
        'Copy CSV',
      ),
      el(
        'button',
        {
          type: 'button',
          class: 'btn btn-ghost',
          disabled: validValues.length === 0,
          onclick: async () => {
            const ok = await copyText(validValues.join('\n'));
            showToast(ok ? `Copied ${validValues.length.toLocaleString('en-US')} valid values` : 'Copy failed');
          },
        },
        icon('check'),
        'Copy valid only',
      ),
    );

    const children = [
      el(
        'dl',
        { class: 'stats' },
        stat('Entries', stats.total),
        stat('Valid', stats.valid, 'is-ok'),
        stat('Invalid', stats.invalid, stats.invalid ? 'is-bad' : ''),
        stat('Duplicates', stats.duplicates),
      ),
      stats.skipped > 0
        ? el('p', { class: 'hint', text: `Only the first ${MAX_ENTRIES.toLocaleString('en-US')} entries were checked. ${stats.skipped.toLocaleString('en-US')} more were left out of the results and the CSV.` })
        : null,
      actions,
      previewTable(rows),
      rows.length > PREVIEW_ROWS
        ? el('p', { class: 'hint', text: `Showing the first ${PREVIEW_ROWS} of ${rows.length.toLocaleString('en-US')} entries. The CSV includes all of them.` })
        : null,
    ];

    result.replaceChildren(...children.filter((child) => child !== null));

    announce(
      `${stats.total} entries: ${stats.valid} valid, ${stats.invalid} invalid, ${stats.duplicates} duplicates.` +
        (stats.skipped > 0 ? ` ${stats.skipped} more over the ${MAX_ENTRIES} limit were not checked.` : ''),
    );
  };

  const later = debounce(update, 150);
  input.addEventListener('input', later);
  panel.addEventListener('change', update);
  clear.addEventListener('click', () => {
    input.value = '';
    update();
    input.focus();
  });
  update();

  bindExamples('bulk', [SAMPLE], (value) => {
    input.value = value;
    update();
    input.focus();
  });
}
