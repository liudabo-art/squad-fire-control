const fs = require('node:fs');
const path = require('node:path');
const { readCatalog } = require('./catalog.cjs');
const root = path.resolve(__dirname, '..');
const { localMapIds, localHeightmapIds } = readCatalog();
const { checkFiles } = require('./check_maps.cjs');
const mismatches = checkFiles([...localMapIds.map(id => id + '.webp'), ...localHeightmapIds.map(id => id + '.png')]);
if (mismatches.length) {
  console.warn('Local images differ from Squad 10.7: ' + mismatches.join(', '));
  console.warn('To restore the verified images, run node scripts/check_maps.cjs --sync');
}
fs.mkdirSync(path.join(root, 'vendor'), { recursive: true });
fs.mkdirSync(path.join(root, 'licenses'), { recursive: true });
fs.copyFileSync(path.join(root, 'node_modules/lucide/dist/umd/lucide.min.js'), path.join(root, 'vendor/lucide.min.js'));
fs.copyFileSync(path.join(root, 'node_modules/lucide/LICENSE'), path.join(root, 'licenses/Lucide-LICENSE.txt'));
console.log(`Prepared local icons, ${localMapIds.length} basemaps and ${localHeightmapIds.length} heightmaps`);
