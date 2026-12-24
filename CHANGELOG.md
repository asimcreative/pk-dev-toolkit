# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## Unreleased

### Fixed

- Bulk cleaner: entries separated by the Arabic comma `،` or semicolon `؛` (typed on an Urdu keyboard) and by Unicode line or paragraph separators were read as one entry and rejected. They now split like commas and line breaks.

## 1.0.1 - 2026-12-21

### Fixed

- Bulk cleaner: a paste with more than 50,000 entries now says how many entries were left out, on the page and to screen readers. Before, everything past the limit was dropped from the results and the CSV without a word. `cleanList()` returns the count as `stats.skipped`.
- WhatsApp links: a number written with the trunk zero, such as `+44 (0)7700 900123`, kept the zero and gave a link to a number that does not exist (`wa.me/4407700900123`). The `(0)` is now left out, and `+92 (0)300 1234567` works too.
- Numbers copied from WhatsApp, a PDF or Word often carry characters you cannot see (direction marks, zero-width or non-breaking spaces) or long dashes. The bulk cleaner and the WhatsApp tool rejected them; they now remove them. The single validators still apply the same rules as the companion packages, but the reason names the hidden character instead of asking for "digits only".

## 1.0.0 - 2026-12-16

### Added

- CNIC validator and formatter with the gender digit.
- Mobile number normaliser with E.164, local and international output.
- IBAN validator with the ISO 13616 mod-97 check, bank code, common bank names and grouped format.
- Rupee amount formatter: South Asian grouping, Lac/Crore short form, amount in words and cheque wording, using exact decimal arithmetic.
- WhatsApp click-to-chat link generator with a copyable HTML button and a chat-style preview.
- Bulk cleaner for lists of mobile numbers and CNICs with duplicate detection and CSV download.
- Dark and light themes, keyboard-accessible tabs, live result announcements and reduced-motion support.
- Unit tests for all logic modules using `node:test`.
