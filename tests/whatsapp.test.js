import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWhatsAppLink, escapeHtml, whatsAppAnchor } from '../js/lib/whatsapp.js';

test('Pakistani mobiles become 92 digits', () => {
  for (const phone of ['0300-1234567', '+92 300 1234567', '00923001234567', '923001234567']) {
    const link = buildWhatsAppLink({ phone });
    assert.equal(link.ok, true, phone);
    assert.equal(link.url, 'https://wa.me/923001234567');
    assert.equal(link.kind, 'pakistan');
    assert.equal(link.digits, '923001234567');
  }
});

test('messages are URL-encoded', () => {
  const link = buildWhatsAppLink({
    phone: '03001234567',
    message: 'Salam! Order #42 is ready.\nPrice: Rs. 1,500 & delivery free?',
  });

  assert.equal(
    link.url,
    'https://wa.me/923001234567?text=Salam!%20Order%20%2342%20is%20ready.%0APrice%3A%20Rs.%201%2C500%20%26%20delivery%20free%3F',
  );
});

test('emoji and Urdu text are UTF-8 encoded', () => {
  const link = buildWhatsAppLink({ phone: '03001234567', message: 'شکریہ 👍' });
  assert.equal(link.url, `https://wa.me/923001234567?text=${encodeURIComponent('شکریہ 👍')}`);
  assert.match(link.url, /%F0%9F%91%8D$/);
});

test('blank messages add no text parameter', () => {
  assert.equal(buildWhatsAppLink({ phone: '03001234567', message: '   ' }).url, 'https://wa.me/923001234567');
});

test('international numbers need + or 00', () => {
  assert.equal(buildWhatsAppLink({ phone: '+44 7700 900123' }).url, 'https://wa.me/447700900123');
  assert.equal(buildWhatsAppLink({ phone: '00971 50 123 4567' }).url, 'https://wa.me/971501234567');
  assert.equal(buildWhatsAppLink({ phone: '+44 7700 900123' }).kind, 'international');
  assert.equal(buildWhatsAppLink({ phone: '447700900123' }).ok, false);
});

test('a "(0)" after the country code is not part of the number', () => {
  assert.equal(buildWhatsAppLink({ phone: '+44 (0)7700 900123' }).url, 'https://wa.me/447700900123');
  assert.equal(buildWhatsAppLink({ phone: '0044 (0) 7700 900123' }).url, 'https://wa.me/447700900123');
  assert.equal(buildWhatsAppLink({ phone: '+92 (0)300 1234567' }).url, 'https://wa.me/923001234567');
  // Any other zero is a digit of the number, as in an Italian landline.
  assert.equal(buildWhatsAppLink({ phone: '+39 06 1234 5678' }).url, 'https://wa.me/390612345678');
});

test('hidden characters from copying do not break the number', () => {
  assert.equal(buildWhatsAppLink({ phone: '\u202A+44 7700 900123\u202C' }).url, 'https://wa.me/447700900123');
  assert.equal(buildWhatsAppLink({ phone: '0300\u00A01234567' }).url, 'https://wa.me/923001234567');
});

test('invalid +92 numbers are not passed through as international', () => {
  const link = buildWhatsAppLink({ phone: '+92 21 35123456' });
  assert.equal(link.ok, false);
  assert.match(link.reason, /Pakistani mobile/);
});

test('rejects numbers that are too short or too long', () => {
  assert.equal(buildWhatsAppLink({ phone: '+123' }).ok, false);
  assert.equal(buildWhatsAppLink({ phone: '+1234567890123456' }).ok, false);
  assert.equal(buildWhatsAppLink({ phone: 'hello' }).ok, false);
});

test('no number gives a share link; nothing at all is an error', () => {
  assert.deepEqual(buildWhatsAppLink({ message: 'Check this out' }), {
    ok: true,
    url: 'https://wa.me/?text=Check%20this%20out',
    digits: null,
    kind: 'none',
    reason: null,
  });
  assert.equal(buildWhatsAppLink({}).ok, false);
  assert.equal(buildWhatsAppLink().ok, false);
});

test('escapeHtml and whatsAppAnchor produce safe HTML', () => {
  assert.equal(escapeHtml(`<b>"Tom" & 'Jerry'</b>`), '&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;');
  assert.equal(
    whatsAppAnchor('https://wa.me/923001234567?text=Hi'),
    '<a href="https://wa.me/923001234567?text=Hi" target="_blank" rel="noopener">Chat on WhatsApp</a>',
  );
  assert.equal(
    whatsAppAnchor('https://wa.me/?a=1&b=2', 'Ask <us>'),
    '<a href="https://wa.me/?a=1&amp;b=2" target="_blank" rel="noopener">Ask &lt;us&gt;</a>',
  );
});
