# Pakistan Developer Toolkit: CNIC validator, IBAN checker and rupees in words

Pakistan Developer Toolkit is a free, open-source set of browser tools for developers and office staff working with Pakistani data: validate CNICs, mobile numbers and IBANs, write rupee amounts in words for cheques, build WhatsApp chat links and clean whole lists at once. Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).

**Live demo:** https://asimcreative.github.io/pk-dev-toolkit/

**Run locally:** `git clone https://github.com/asimcreative/pk-dev-toolkit.git && cd pk-dev-toolkit && npx serve .`

[![CI](https://github.com/asimcreative/pk-dev-toolkit/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/pk-dev-toolkit/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-00a67d.svg?style=flat-square)](LICENSE) [![No build step](https://img.shields.io/badge/build-none-00dca0.svg?style=flat-square)](#run-it-locally) [![Dependencies: none](https://img.shields.io/badge/dependencies-none-00a67d.svg?style=flat-square)](package.json)

![The rupee amount formatter showing Rs. 12,34,567.50, the short form Rs. 12.3 Lakh and the cheque wording](assets/screenshot.png)

Nothing you type leaves the page. There is no server, no analytics, no cookies and no external requests (the only thing saved is your light or dark theme choice, in your browser's local storage). The page is plain HTML, CSS and JavaScript modules, and it keeps working offline once loaded.

## Tools

| Tool | What it does |
| --- | --- |
| **CNIC** | Checks the 13-digit format (`XXXXX-XXXXXXX-X`, dashes optional but in both places or neither), formats it and reads the gender digit (odd = male, even = female). |
| **Mobile** | Accepts `03001234567`, `0300-1234567`, `+92 300 1234567`, `923001234567`, `00923001234567` and similar, and returns E.164 (`+923001234567`), local (`0300-1234567`) and international (`+92 300 1234567`) forms. |
| **IBAN** | Validates a Pakistani IBAN with the ISO 13616 mod-97 check, shows the bank code (with the bank name for common banks), the account number and the IBAN in groups of four. |
| **Amount** | South Asian grouping (`1,23,45,678.50`), short form (`12.5 Lac`, `2.3 Crore`), amount in words using Thousand, Lakh, Crore and Arab, and cheque wording (`Rupees ... Only`) with a small cheque preview. |
| **WhatsApp** | Builds a `https://wa.me/<digits>?text=<message>` link with the message URL-encoded (a `(0)` as in `+44 (0)7700 900123` is left out of the number), a copyable HTML button and a chat-style preview of the message. No QR code service is used. |
| **Bulk** | Paste a list of mobile numbers and CNICs (one per line, or separated by commas, semicolons, tabs or pipes). Each entry is detected, validated and normalised (hidden characters and long dashes that copying adds are removed first), duplicates are flagged, and you can download or copy a cleaned CSV. |

Every rejected value comes with a plain-English reason, such as "A CNIC has 13 digits; this has 12 digits." or "The check digits do not match the rest of the IBAN, so a character is probably mistyped."

Each tool has its own URL (`#cnic`, `#mobile`, `#iban`, `#amount`, `#whatsapp`, `#bulk`), so you can link straight to it.

## Validation rules

The rules are the same as in the companion libraries, so a value accepted here is accepted by your back end too.

| Value | Rule |
| --- | --- |
| CNIC | After trimming: `^[1-9]\d{4}(-?)\d{7}\1\d$` |
| Mobile | Remove whitespace, `-`, `(`, `)` and `.`, then match `^(?:\+92\|0092\|92\|0)(3\d{9})$`. The result is `+92` followed by the captured digits. |
| IBAN | Remove spaces and uppercase, match `^PK\d{2}[A-Z]{4}\d{16}$`, then the ISO 13616 mod-97 remainder must be 1. For example `PK36SCBL0000001123456702` is valid. |

Trimming follows PHP's `trim()` (space, tab, new line, carriage return, NUL and vertical tab), matching the PHP package exactly.

The bank names shown for IBANs come from a short built-in list of common banks. It is a convenience, not an official or complete list; an IBAN whose bank code is not listed can still be valid.

### Amounts

- All maths is done on the decimal digits as text, never on floating point numbers. `2.675` rounds to `2.68`, `0.1 + 0.2` formats as `0.30`, and amounts far beyond 15 significant digits stay exact.
- Paisa are rounded half away from zero to two digits.
- Words use Hundred, Thousand, Lakh, Crore and Arab. There is no "and" inside the number; "and" only joins rupees and paisa. From 100 Arab upwards the count of Arab is spelled out ("One Hundred Twenty-Three Arab Rupees").
- In the short form, a value that rounds up to 100 of a unit moves to the next unit (`99,99,999` is `1 Crore`, not `100 Lac`).
- The input accepts commas, spaces and a leading `Rs.`, `Rs`, `PKR` or `₨`. Commas are always read as thousands separators.

### Bulk CSV

The CSV has the columns `line, input, type, status, value, gender, note`, uses CRLF line endings and starts with a UTF-8 byte order mark so Excel opens Urdu or other non-ASCII text correctly. Cells that a spreadsheet would run as a formula (starting with `=`, `@`, a tab, or a `+`/`-` that is not just a number) get a leading apostrophe; phone numbers such as `+923001234567` are left as they are. Spreadsheet apps may still display long digit strings as numbers, so import the column as text if you need the exact characters.

## Run it locally

The page uses JavaScript modules, which browsers only load over `http://`, not from a `file://` path. Serve the folder with any static server:

```bash
git clone https://github.com/asimcreative/pk-dev-toolkit.git
cd pk-dev-toolkit
npx serve .
```

Then open the address it prints. `python -m http.server` works too. If you open `index.html` directly from disk, the page shows a short notice explaining this.

There is nothing to install and nothing to build.

## Tests

The logic lives in small ES modules under `js/lib/` with no DOM access, and each one has unit tests using the built-in `node:test` runner (Node 20 or newer):

```bash
npm test
```

## Project structure

```
pk-dev-toolkit/
├── index.html            Page markup, inline icon sprite
├── css/
│   └── style.css         Dark and light themes, layout, components
├── js/
│   ├── main.js           Entry point: wires up the panels
│   ├── lib/              Pure logic, no DOM (unit tested)
│   │   ├── text.js         Shared trimming and string helpers
│   │   ├── cnic.js         CNIC validation, formatting, gender digit
│   │   ├── mobile.js       Mobile number normalising and formats
│   │   ├── iban.js         IBAN mod-97, bank codes, grouping
│   │   ├── decimal.js      Exact decimal numbers held as strings
│   │   ├── amount.js       Grouping, short form, words, cheque wording
│   │   ├── whatsapp.js     wa.me link builder and HTML escaping
│   │   ├── csv.js          RFC 4180 CSV with formula guard
│   │   └── bulk.js         List splitting, type detection, duplicates
│   └── ui/               DOM code for each panel, tabs, theme, helpers
├── assets/               Favicon, social image, screenshot
└── tests/                node:test unit tests for js/lib
```

## Accessibility

- Tabs follow the WAI-ARIA tabs pattern: arrow keys, Home and End move between tools.
- Every field has a visible label and hint; rejected input is marked with `aria-invalid`.
- Results are announced through polite live regions once typing pauses.
- Dark and light themes follow your system setting, with a toggle that is remembered on your device.
- Animations are turned off when `prefers-reduced-motion` is set.
- The layout works down to 360px wide.

## FAQ

### How do I check if a CNIC number is valid?

Paste it into the CNIC tool. A CNIC has 13 digits in the form `XXXXX-XXXXXXX-X`, with dashes in both places or neither, and the last digit is odd for men and even for women. This checks the format only; it cannot confirm that NADRA issued the number.

### What is the correct format for a Pakistani mobile number?

The Mobile tool accepts `03001234567`, `0300-1234567`, `+92 300 1234567`, `923001234567` and `00923001234567`, and returns E.164 (`+923001234567`), local (`0300-1234567`) and international (`+92 300 1234567`) forms.

### How do I validate a Pakistani IBAN?

A Pakistani IBAN is `PK`, two check digits, a four-letter bank code and 16 digits, 24 characters in all. The IBAN tool runs the ISO 13616 mod-97 check, so a single mistyped character is caught, and shows the bank name for common banks.

### How do I write a rupee amount in words for a cheque?

Type the amount in the Amount tool. It writes the words with Thousand, Lakh, Crore and Arab, for example "Rupees One Lakh Twenty-Five Thousand and Fifty Paisa Only" for 125000.50, with Pakistani grouping and a cheque preview.

### Is my data safe, and is the toolkit free?

Yes. It is free and open source under the MIT License, and nothing you type is sent anywhere: there is no server, no analytics, no cookies and no external requests.

## Companion libraries

Use the same rules in your own code:

- [laravel-pakistan-rules](https://github.com/asimcreative/laravel-pakistan-rules): Laravel validation rules and helpers for CNIC, mobile numbers, IBAN, NTN and postal codes.
- [pakistan-validators](https://github.com/asimcreative/pakistan-validators): the same checks for the browser and Node, with TypeScript types and zero dependencies.
- [pkr-amount](https://github.com/asimcreative/pkr-amount): PHP package for rupee grouping, Lac and Crore short form, and amounts in words for cheques.

## Contributing

Bug reports and pull requests are welcome.

1. Fork the repository and create a branch.
2. Keep logic in `js/lib/` free of DOM code, and add or update tests in `tests/`.
3. Run `npm test` and check the page in a browser (both themes, and a narrow window).
4. Open a pull request describing the change.

If a validation rule changes, it should change in the companion libraries too, so the results stay identical everywhere.

## License

[MIT](LICENSE) © 2026 Muhammad Asim Saleem

Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).
