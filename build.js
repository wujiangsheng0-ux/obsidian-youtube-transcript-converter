// Package CommonJS modules into one offline file without evaluating code at runtime.
const fs = require('node:fs');
const manifest = require('./manifest.json');
if (manifest.version !== require('./package.json').version) throw Error('Version mismatch');

function wrap(file, dependencies) {
  return [
    '((require) => {',
    'const module = { exports: {} };',
    'const exports = module.exports;',
    fs.readFileSync(file, 'utf8'),
    'return module.exports;',
    '})(' + dependencies + ')'
  ].join('\n');
}

const dictionary = wrap(require.resolve('opencc-js'), 'undefined');
const core = wrap('convert.js', "id => id === 'opencc-js' ? cc : require(id)");
const plugin = wrap('plugin.js', "id => id === './convert' ? core : require(id)");
const notices = ['LICENSE', 'node_modules/opencc-js/LICENSE', 'node_modules/opencc-js/THIRD_PARTY_LICENSES.md'].map(file =>
  fs.readFileSync(file, 'utf8').split(/\r?\n/).map(line => '// ' + line).join('\n')
);
const main = [
  '// Bundled opencc-js and dictionary notices',
  ...notices,
  'const cc = ' + dictionary + ';',
  'const core = ' + core + ';',
  'module.exports = ' + plugin + ';'
].join('\n');

fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/main.js', main);
fs.copyFileSync('manifest.json', 'dist/manifest.json');
fs.copyFileSync('LICENSE', 'dist/LICENSE');
fs.copyFileSync('node_modules/opencc-js/LICENSE', 'dist/OpenCC-JS-LICENSE.txt');
fs.copyFileSync('node_modules/opencc-js/THIRD_PARTY_LICENSES.md', 'dist/THIRD_PARTY_LICENSES.md');
fs.copyFileSync('node_modules/opencc-js/LICENSES/Apache-2.0.txt', 'dist/Apache-2.0.txt');
