/**
 * Wiring shared by the tool panels.
 */

/**
 * Makes a panel's "Try an example" button cycle through sample values.
 * Each click fills the next value, so people can see both accepted and
 * rejected input without typing.
 *
 * @param {string} tool  Matches data-example="..." on the button.
 * @param {readonly string[]} values
 * @param {(value: string) => void} apply
 */
export function bindExamples(tool, values, apply) {
  const button = document.querySelector(`[data-example="${tool}"]`);
  if (!button || values.length === 0) return;

  let index = 0;
  button.addEventListener('click', () => {
    apply(values[index]);
    index = (index + 1) % values.length;
  });
}

/**
 * Runs `update` on every edit and once straight away (browsers may restore
 * field values on reload).
 *
 * @param {HTMLInputElement | HTMLTextAreaElement} input
 * @param {(value: string) => void} update
 */
export function onInput(input, update) {
  input.addEventListener('input', () => update(input.value));
  update(input.value);
}

/**
 * Puts a value into a field as if typed, then focuses it.
 *
 * @param {HTMLInputElement | HTMLTextAreaElement} input
 * @param {string} value
 */
export function fill(input, value) {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.focus();
}

/**
 * Marks a field invalid for assistive technology when it has content that
 * was rejected.
 *
 * @param {HTMLElement} input
 * @param {boolean} invalid
 */
export function setInvalid(input, invalid) {
  if (invalid) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}
