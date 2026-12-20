// Keep the 10.7 offline images in sync even when the upstream URL stays the same.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { readDefinitions } = require('./catalog.cjs');
const hashes = require('./map-sha256.json');
const root = path.resolve(__dirname, '..');
const assetDir = path.join(root, 'map-assets');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function mapFiles() {
  const files = new Map();
  for (const map of readDefinitions().maps) {
    files.set(map.id + '.webp', map.basemapUrl);
    if (map.heightmapUrl) files.set(map.id + '.png', map.heightmapUrl);
  }
  return files;
}

function checkFiles(names, dir = assetDir) {
  return names.filter(name => {
    const file = path.join(dir, name);
    return !fs.existsSync(file) || digest(fs.readFileSync(file)) !== hashes[name];
  });
}

async function download(name, url, dir, backup, request = fetch) {
  // Oskil River is over 10 MB. Allow slow connections to finish the whole file.
  const response = await request(url, { signal: AbortSignal.timeout(15 * 60 * 1000) });
  if (!response.ok) throw new Error(name + ': HTTP ' + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (digest(bytes) !== hashes[name]) {
    throw new Error(name + ': upstream image differs from the verified version, keeping the local copy');
  }
  const file = path.join(dir, name);
  if (fs.existsSync(file)) fs.copyFileSync(file, path.join(backup, name), fs.constants.COPYFILE_EXCL);
  const temp = path.join(backup, name + '.new');
  fs.writeFileSync(temp, bytes);
  fs.renameSync(temp, file);
}

async function main() {
  const files = mapFiles();
  const changed = checkFiles([...files.keys()]);
  console.log(files.size + ' expected images, ' + changed.length + ' missing or different');
  if (!changed.length) return;
  if (process.argv[2] !== '--sync') {
    console.error(changed.join('\n'));
    process.exitCode = 1;
    return;
  }
  fs.mkdirSync(assetDir, { recursive: true });
  fs.mkdirSync(path.join(root, 'build'), { recursive: true });
  const backup = fs.mkdtempSync(path.join(root, 'build', 'previous-maps-'));
  console.log('Backup directory: ' + backup);
  async function worker() {
    while (changed.length) {
      const name = changed.shift();
      try {
        await download(name, files.get(name), assetDir, backup);
        console.log('Updated ' + name);
      } catch (error) {
        console.error('Failed to update ' + name, error.message);
        process.exitCode = 1;
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
}

module.exports = { mapFiles, checkFiles, download };
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
