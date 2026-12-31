# Team cards

Everyone's contact page, contact file, QR code and email signature come from `roster.json`.

## Add someone

1. Put a square photo in `assets/team/`, for example `jane.jpg`. Use a JPG. A photo is optional; without one the page shows their initials.
2. Copy a person in `roster.json` and change the details. `id` becomes the end of their address, so `jane` with a role at `tsg` is scanland.org/tsg/jane.
3. Under `roles`, list each company and their title there. The companies are `sco`, `tsg`, `jct` and `mdm`. To add a company, copy one under `companies` and use its initials.
4. From the site folder, run `node tools/team-cards/build.mjs`.
5. Commit and push like any other site change.

Changing a title or phone number is the same: edit `roster.json`, rebuild, push. Printed QR codes keep working because the address stays the same, so don't change an `id` or a company's initials once cards are printed.

To remove someone, delete them from `roster.json` and rebuild.

## Where things go

- Contact pages: one folder per company, so `tsg/will.html` is scanland.org/tsg/will
- Contact files: `cards/`
- QR codes for printing: `tools/team-cards/output/qr-*.svg`
- Email signatures with copy buttons: `tools/team-cards/output/signatures-*.html` (open in a browser)

The site's `_redirects` file sends anyone who visits `/tools/` to the home page.

`qrcode.cjs` is the qrcode-generator library by Kazuhiko Arase (MIT license).
