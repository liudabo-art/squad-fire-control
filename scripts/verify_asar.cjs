const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const asar = require('@electron/asar');
const { readCatalog } = require('./catalog.cjs');
const { localMapIds, localHeightmapIds } = readCatalog();
const root = path.resolve(__dirname, '..');
const archive = path.join(root, 'release/windows/win-unpacked/resources/app.asar');
const files = ['index.html', 'app.js', 'styles.css', 'mortar-calculator.js', 'platform.js', 'THIRD-PARTY-NOTICES.txt', 'desktop/main.cjs', 'desktop/preload.cjs'];
for (const directory of ['map-assets', 'vendor', 'licenses']) {
  const assetDir = path.join(root, directory);
  if (fs.existsSync(assetDir)) for (const file of fs.readdirSync(assetDir)) files.push(directory + '/' + file);
}
for (const file of files) assert.ok(asar.extractFile(archive, file).equals(fs.readFileSync(path.join(root, file))), 'Stale ASAR asset: ' + file);
const listing = asar.listPackage(archive);
const expectedAssets = files.filter(file => file.startsWith('map-assets/')).sort();
const archivedAssets = listing.map(file => file.replaceAll('\\', '/').replace(/^\//, ''))
  .filter(file => file.startsWith('map-assets/')).sort();
assert.deepEqual(archivedAssets, expectedAssets, 'ASAR basemaps and heightmaps must match local assets');
assert.ok(!listing.some(file => /\.jks$|release-key\.json$|[/\\]\.tools[/\\]/.test(file)), 'no signing secrets/toolchain');
console.log(`PASS Windows ASAR contains exact current assets, ${localMapIds.length} local maps, ${localHeightmapIds.length} heightmaps, no signing secrets`);
