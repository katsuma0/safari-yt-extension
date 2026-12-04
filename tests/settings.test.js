// Run with: node tests/settings.test.js
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', 'Blinders Extension', 'Resources');
const B = require(path.join(root, 'settings.js'));

const groups = new Set(B.GROUPS.map((g) => g.id));
const ids = new Set();
for (const s of B.SETTINGS) {
  assert(!ids.has(s.id), 'duplicate id ' + s.id);
  ids.add(s.id);
  assert(groups.has(s.group), s.id + ' has unknown group');
  assert(s.label, s.id + ' needs a label');
  assert(s.hide || s.css || s.id === 'redirectShorts', s.id + ' does nothing');
  for (const text of [s.label, s.hint || '']) {
    assert(!/—/.test(text), s.id + ' copy has an em dash');
  }
}

assert.strictEqual(B.buildCSS({ ...B.DEFAULTS, enabled: false }), '');
const off = Object.fromEntries([...ids].map((id) => [id, false]));
assert.strictEqual(B.buildCSS({ ...off, enabled: true }), '');
const one = B.buildCSS({ ...off, enabled: true, videoHideComments: true });
assert(one.includes('ytd-comments') && one.endsWith('{display:none!important}'));
const all = B.buildCSS({ ...Object.fromEntries([...ids].map((id) => [id, true])), enabled: true });
assert.strictEqual((all.match(/{/g) || []).length, (all.match(/}/g) || []).length);

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const files = [
  ...manifest.content_scripts[0].js,
  manifest.action.default_popup,
  ...Object.values(manifest.icons)
];
for (const f of files) assert(fs.existsSync(path.join(root, f)), 'missing ' + f);

// Every resource has to be listed in the Xcode project or it won't ship.
const pbx = fs.readFileSync(path.join(__dirname, '..', 'Blinders.xcodeproj', 'project.pbxproj'), 'utf8');
for (const f of fs.readdirSync(root)) assert(pbx.includes(f + ' in Resources'), f + ' is not in the Xcode project');

console.log('ok: ' + ids.size + ' settings, ' + files.length + ' manifest files');
