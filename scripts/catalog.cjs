// Read the same browser catalog as the app, including its current map IDs.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');

function readDefinitions() {
  const context = { window: {} };
  const filename = path.join(root, 'mortar-calculator.js');
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), context, { filename });
  return context.window.MortarCalc;
}

function readCatalog(assetDir = path.join(root, 'map-assets')) {
  const { maps, weapons } = readDefinitions();
  const mapIds = Array.from(maps, map => map.id);
  const weaponIds = Array.from(weapons, weapon => weapon.id);
  const heightmapIds = Array.from(maps.filter(map => map.heightScale > 0), map => map.id);
  const officialMapCount = maps.filter(map => map.category === 'official').length;
  for (const [type, ids] of [['map', mapIds], ['weapon', weaponIds]]) {
    if (!ids.length || new Set(ids).size !== ids.length) throw new Error(`Empty or duplicate ${type} IDs in calculator`);
  }
  const localMapIds = [], localHeightmapIds = [];
  const entries = fs.existsSync(assetDir) ? fs.readdirSync(assetDir, { withFileTypes: true }) : [];
  for (const entry of entries) {
    const ext = path.extname(entry.name);
    const id = path.basename(entry.name, ext);
    if (!entry.isFile()) throw new Error(`Expected a regular file in map-assets: ${entry.name}`);
    if (ext === '.webp' && mapIds.includes(id)) localMapIds.push(id);
    else if (ext === '.png' && heightmapIds.includes(id)) localHeightmapIds.push(id);
    else throw new Error(`Unknown or unsupported map asset: ${entry.name}`);
  }
  if (localMapIds.length && localMapIds.length !== mapIds.length) {
    const missing = mapIds.filter(id => !localMapIds.includes(id));
    throw new Error(`Local basemaps must be omitted or complete. Missing: ${missing.join(', ')}`);
  }
  return { mapIds, officialMapCount, heightmapIds, weaponIds, localMapIds, localHeightmapIds };
}

module.exports = { readCatalog, readDefinitions };
if (require.main === module) console.log(JSON.stringify(readCatalog()));
