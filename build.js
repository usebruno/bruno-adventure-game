// Build step for hosting (Vercel runs it; see vercel.json). The game itself needs no build: index.html plays as it is.
// This copies index.html into dist/ and puts every environment variable that starts with PUBLIC_ on window, without the
// prefix: PUBLIC_SOME_NAME becomes window.SOME_NAME.
// Variables without the prefix are never copied, so secrets stay out of the page.
const fs = require('fs');
const path = require('path');

const PREFIX = 'PUBLIC_';
const out = path.join(__dirname, 'dist');

const vars = {};
for (const [name, value] of Object.entries(process.env)) {
  if (name.startsWith(PREFIX) && name.length > PREFIX.length && /^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) vars[name.slice(PREFIX.length)] = value;
}

// JSON.stringify gives a safe JavaScript string; escaping "<" stops a value from closing the script tag early
const lines = Object.keys(vars).sort().map(name => '  window[' + JSON.stringify(name) + '] = ' + JSON.stringify(vars[name]).replace(/</g, '\\u003c') + ';\n');
const tag = lines.length ? '<script>\n' + lines.join('') + '</script>\n\n' : '';

let html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const first = html.indexOf('<script>');                   // the variables have to be set before any of the page's scripts run
if (first < 0) throw new Error('index.html has no <script> block to put the variables before');
html = html.slice(0, first) + tag + html.slice(first);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);

console.log('dist/index.html written; window variables set: ' + (Object.keys(vars).sort().join(', ') || 'none'));
