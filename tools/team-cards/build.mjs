// Builds every team contact page, contact file, QR code and email signature from roster.json.
// Run from anywhere:  node tools/team-cards/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '../..');
const OUT = path.join(HERE, 'output');
const MANIFEST = path.join(HERE, 'generated.json');
const BASE = 'https://scanland.org';
const qrcode = createRequire(import.meta.url)('./qrcode.cjs');
const { companies, people } = JSON.parse(fs.readFileSync(path.join(HERE, 'roster.json'), 'utf8'));

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const digits = p => '+1' + p.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
const urlPath = (p, key) => '/' + key + '/' + p.id; // scanland.org/tsg/will
const cardFile = (p, key) => 'cards/' + p.id + '-' + p.last.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + key + '.vcf';
const written = [];
function write(rel, text) {
  const f = path.join(SITE, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
  written.push(rel);
}

// ---------- checks, so a typo stops the build before anything is written ----------
const RESERVED = ['assets', 'cards', 'functions', 'tools', 'api', 'go', 'index', 'thanks', '404', 'scanlandco']; // addresses the website already uses
const seen = new Set();
const problems = [];
for (const k of Object.keys(companies)) {
  if (!/^[a-z0-9-]+$/.test(k)) problems.push(`company "${k}" can only use lowercase letters, numbers and dashes`);
  if (RESERVED.includes(k)) problems.push(`company "${k}" is already used by the website, pick other initials`);
}
for (const p of people) {
  const who = p.id || p.first || 'someone';
  for (const k of ['id', 'first', 'last', 'phone', 'email']) if (!p[k]) problems.push(`${who}: "${k}" is missing`);
  if (p.id && !/^[a-z0-9-]+$/.test(p.id)) problems.push(`${who}: "id" can only use lowercase letters, numbers and dashes`);
  if (seen.has(p.id)) problems.push(`${who}: two people have the same id`);
  seen.add(p.id);
  if (p.phone && p.phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').length !== 10) problems.push(`${who}: phone should have 10 digits`);
  if (!p.roles || !Object.keys(p.roles).length) problems.push(`${who}: needs at least one role`);
  for (const k of Object.keys(p.roles || {})) if (!companies[k]) problems.push(`${who}: no company called "${k}"`);
  if (p.photo && !fs.existsSync(path.join(SITE, 'assets/team', p.photo))) problems.push(`${who}: photo assets/team/${p.photo} not found`);
}
if (problems.length) { console.error('Nothing was built. Fix these in roster.json:\n  ' + problems.join('\n  ')); process.exit(1); }

// ---------- contact page ----------
function page(p, key) {
  const canonical = urlPath(p, key), c = companies[key], name = `${p.first} ${p.last}`, role = p.roles[key];
  const row = (label, value, href, ext) => `
        <li><a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}><span>${label}</span><strong>${esc(value)}</strong></a></li>`;
  const others = Object.keys(p.roles).filter(k => k !== key).map(k => companies[k]);
  const photo = p.photo
    ? `<img class="photo" src="/assets/team/${esc(p.photo)}" alt="${esc(name)}" width="128" height="128">`
    : `<div class="photo initials" aria-hidden="true">${esc(p.first[0] + p.last[0])}</div>`;
  return `<!DOCTYPE html>
<html lang="en">
<!-- Built by tools/team-cards/build.mjs. Edit roster.json and rebuild instead of changing this file. -->
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(name)}, ${esc(c.name)}</title>
  <meta name="description" content="${esc(name)}, ${esc(role)} at ${esc(c.name)}. Save my contact info.">
  <meta name="robots" content="noindex">
  <link rel="canonical" href="${BASE}${canonical}">
  <meta property="og:type" content="profile">
  <meta property="og:title" content="${esc(name)}">
  <meta property="og:description" content="${esc(role)}, ${esc(c.name)}">
  <meta property="og:url" content="${BASE}${canonical}">${p.photo ? `
  <meta property="og:image" content="${BASE}/assets/team/${esc(p.photo)}">` : ''}
  <meta name="theme-color" content="${c.ink}">
  <!-- Google tag -->
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-52HFDRM8"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
  </script>
  <!-- /Google tag -->
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/icons/favicon-32x32.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&amp;display=swap">
  <link rel="stylesheet" href="/assets/team/team.css">
  <style>:root { --ink: ${c.ink}; --soft: ${c.soft}; }</style>
</head>
<body>
  <main>
    <div class="top">
      ${photo}
      <a href="https://${esc(c.site)}"><img class="logo" src="/assets/team/${esc(c.logo)}" alt="${esc(c.name)}" width="112" height="112"></a>
    </div>
    <h1>${esc(name)}</h1>
    <p class="role">${esc(role)}<br>${esc(c.name)}</p>
    <a class="save" href="/${cardFile(p, key)}">Save to contacts</a>
    <ul class="rows">${row('Call or text', p.phone, 'tel:' + digits(p.phone))}${row('Email', p.email, 'mailto:' + p.email)}${row('Website', c.site, 'https://' + c.site)}${p.linkedin ? row('LinkedIn', 'View profile', p.linkedin, true) : ''}
    </ul>${others.length ? `
    <h2>Also with</h2>
    <ul class="also">${others.map(o => `
        <li><a href="https://${esc(o.site)}">${esc(o.name)}</a></li>`).join('')}
    </ul>` : ''}
  </main>
</body>
</html>
`;
}

// ---------- contact file (vCard 3.0, the version iPhone and Android both read) ----------
const vEsc = s => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1');
const fold = l => l.match(/.{1,74}/g).join('\r\n ');
function vcard(p, key) {
  const c = companies[key];
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vEsc(p.last)};${vEsc(p.first)};;;`, `FN:${vEsc(p.first + ' ' + p.last)}`,
    `ORG:${vEsc(c.name)}`, `TITLE:${vEsc(p.roles[key])}`, `TEL;TYPE=CELL,VOICE:${digits(p.phone)}`,
    `EMAIL;TYPE=INTERNET,WORK:${p.email}`, `URL:https://${c.site}`];
  if (p.linkedin) lines.push(`X-SOCIALPROFILE;TYPE=linkedin:${p.linkedin}`);
  if (p.photo) lines.push('PHOTO;ENCODING=b;TYPE=JPEG:' + fs.readFileSync(path.join(SITE, 'assets/team', p.photo)).toString('base64'));
  lines.push('END:VCARD');
  return lines.map(fold).join('\r\n') + '\r\n';
}

// ---------- QR code for print ----------
function qr(p, key) {
  const q = qrcode(0, 'M'), c = companies[key];
  q.addData(BASE + urlPath(p, key)); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${n + 8} ${n + 8}" width="600" height="600" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h${n + 8}v${n + 8}H-4z"/><path fill="${c.ink}" d="${d}"/></svg>\n`;
}

// ---------- email signatures ----------
function signature(p, key) {
  const c = companies[key], f = 'font-family:Arial,Helvetica,sans-serif;', bg = c.signatureBackground;
  const link = (href, text, css) => `<a href="${esc(href)}" style="${f}${css}text-decoration:none;">${text}</a>`;
  return `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background-color:${bg};" bgcolor="${bg}"><tbody><tr>
<td bgcolor="${bg}" style="background-color:${bg};border-left:4px solid ${c.accent};padding:12px 20px 12px 14px;">
<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tbody><tr>
<td style="vertical-align:middle;padding-right:16px;"><img src="${esc(c.signatureLogo)}" width="52" height="52" alt="${esc(c.name)}" style="display:block;width:52px;height:52px;border-radius:10px;"></td>
<td style="vertical-align:top;"><table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tbody>
<tr><td style="padding-bottom:2px;"><span style="${f}font-size:15px;font-weight:bold;color:#111111;">${esc(p.signatureName || p.first + ' ' + p.last)}</span></td></tr>
<tr><td style="padding-bottom:7px;"><span style="${f}font-size:11px;font-weight:bold;color:${c.ink};">${esc(p.roles[key])}</span></td></tr>
<tr><td style="padding:5px 0;border-top:1px solid ${c.accent};"><span style="${f}font-size:10px;color:#555555;">${link('https://' + c.site, esc(c.name), 'font-size:10px;font-weight:bold;color:#333333;')}${c.tagline ? ' &middot; ' + esc(c.tagline) : ''}</span></td></tr>
<tr><td style="padding-bottom:3px;">${link('mailto:' + p.email, esc(p.email), `font-size:11px;color:${c.ink};`)}</td></tr>
<tr><td><table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tbody><tr>
<td style="padding-right:8px;">${link('tel:' + digits(p.phone), esc(p.phone), `font-size:11px;color:${c.ink};`)}</td>
<td style="vertical-align:middle;">${link(BASE + urlPath(p, key), 'Save my contact&nbsp;&#8599;', `font-size:10px;font-weight:bold;color:#ffffff;background-color:${c.ink};padding:2px 7px;border-radius:3px;`)}</td>
</tr></tbody></table></td></tr>
</tbody></table></td></tr></tbody></table>
</td></tr></tbody></table>`;
}
const sigPage = p => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.first)} ${esc(p.last)} email signatures</title>
<style>body{font-family:system-ui,Arial,sans-serif;background:#eceeed;color:#222;margin:0;padding:32px 20px}main{max-width:560px;margin:auto}h1{font-size:24px}h2{font-size:16px;margin:32px 0 8px}.sig{background:#fff;padding:16px;overflow-x:auto}button{margin-top:8px;min-height:44px;padding:0 18px;font:600 15px system-ui,Arial,sans-serif;border:0;border-radius:6px;background:#222;color:#fff;cursor:pointer}</style></head>
<body><main><h1>${esc(p.first)} ${esc(p.last)}</h1><p>Click Copy, then paste into your signature settings in Outlook.</p>
${Object.keys(p.roles).map(k => `<h2>${esc(companies[k].name)}</h2><div class="sig" id="${k}">${signature(p, k)}</div><button type="button" data-for="${k}">Copy</button>`).join('\n')}
</main><script>
document.querySelectorAll('button').forEach(b => b.onclick = async () => {
  const el = document.getElementById(b.dataset.for);
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([el.innerHTML], { type: 'text/html' }), 'text/plain': new Blob([el.innerText], { type: 'text/plain' }) })]);
  } catch (e) {
    const r = document.createRange(); r.selectNodeContents(el);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); s.removeAllRanges();
  }
  b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 2500);
});
</script></body></html>
`;

// ---------- write everything ----------
const old = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : [];
for (const p of people) {
  for (const k of Object.keys(p.roles)) {
    write(urlPath(p, k).slice(1) + '.html', page(p, k));
    write(cardFile(p, k), vcard(p, k));
    write(path.relative(SITE, path.join(OUT, `qr-${k}-${p.id}.svg`)), qr(p, k));
  }
  write(path.relative(SITE, path.join(OUT, `signatures-${p.id}.html`)), sigPage(p));
}
// Clear out pages for people or roles that were taken off the roster.
const stale = old.filter(f => !written.includes(f));
for (const f of stale) { try { fs.rmSync(path.join(SITE, f), { force: true }); } catch { console.warn('Could not delete ' + f + ', remove it by hand.'); } }
fs.writeFileSync(MANIFEST, JSON.stringify(written, null, 2) + '\n');
console.log(`Built ${written.length} files for ${people.length} people.` + (stale.length ? ` Removed ${stale.length} old ones.` : ''));
for (const p of people) for (const k of Object.keys(p.roles)) console.log('  ' + BASE + urlPath(p, k));
