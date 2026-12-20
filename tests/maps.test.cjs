const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const os = require('node:os');
const { mapFiles, checkFiles, download } = require('../scripts/check_maps.cjs');
const hashes = require('../scripts/map-sha256.json');

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(require.resolve('../mortar-calculator.js'), 'utf8'), context);
const calc = context.window.MortarCalc;

test('Offline checksums cover every basemap and supported heightmap exactly once', () => {
  const files = mapFiles();
  assert.deepEqual([...files.keys()].sort(), Object.keys(hashes).sort());
  for (const [name, url] of files) {
    assert.match(hashes[name], /^[a-f0-9]{64}$/);
    assert.match(url, /^https:\/\/squadcalc\.app\/api\/img\/maps\//);
  }
});

test('An unverified update never replaces an existing map', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sqd-map-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const name = 'goose-bay.webp';
  const file = path.join(dir, name);
  const backup = path.join(dir, 'backup');
  fs.mkdirSync(backup);
  fs.writeFileSync(file, 'existing');
  assert.deepEqual(checkFiles([name], dir), [name]);
  const request = async () => ({ ok: true, arrayBuffer: async () => Buffer.from('unexpected') });
  await assert.rejects(download(name, mapFiles().get(name), dir, backup, request), /differs/);
  assert.equal(fs.readFileSync(file, 'utf8'), 'existing');
  assert.deepEqual(fs.readdirSync(backup), []);
});

test('Oskil River uses Squad 10.7 SDK bounds and its own asset folder', () => {
  const map = calc.findMap('oskil-river');
  assert.equal(map.category, 'official');
  assert.equal(map.widthMeters, 3400);
  assert.equal(map.heightMeters, 3400);
  assert.equal(map.heightScale, 0.174550165);
  assert.equal(map.basemapUrl, 'https://squadcalc.app/api/img/maps/oskilriver/basemap.webp');
  assert.equal(map.localBasemapUrl, './map-assets/oskil-river.webp');
  const result = calc.computeSolution({ x: .25, y: .5 }, { x: .5, y: .5 }, { mapId: map.id });
  assert.equal(result.rangeMeters, 850);
  assert.equal(result.bearingDeg, 90);
});

test('Map layer availability and PNG calibration are independent', () => {
  const urls = new Set();
  for (const map of calc.maps) {
    assert.ok(!urls.has(map.basemapUrl), map.id);
    urls.add(map.basemapUrl);
    assert.equal(map.singleLayer, map.mapSlug.startsWith('MODS/GC/'), map.id);
    if (map.id === 'ryloth') {
      assert.equal(map.heightScale, null);
      assert.equal(map.heightmapUrl, null);
    } else {
      assert.ok(Number.isFinite(map.heightScale) && map.heightScale > 0, map.id);
      assert.equal(map.heightmapUrl, new URL('heightmap.png', map.basemapUrl).href, map.id);
    }
  }
  assert.equal(calc.findMap('skorpo').heightScale, 2.086916336);
  assert.equal(calc.findMap('al-basrah').heightScale, 0.087813952);
});

test('Squad keypad centres use north-up numpad order and clip partial edge cells', () => {
  const map = calc.findMap('oskil-river');
  const point = calc.parseGrid('a1 7', map);
  assert.equal(point.x * 3400, 50);
  assert.equal(point.y * 3400, 50);
  assert.equal(calc.formatGrid(calc.parseGrid('g06-8-9', map), map), 'G06-8-9');
  assert.equal(calc.formatGrid(calc.parseGrid('L12', map), map), 'L12-7-5');
  for (const invalid of ['A00', 'M01', 'L12-9', 'B07-0', 'C', 'C4-1-2-3-4-5']) {
    assert.equal(calc.parseGrid(invalid, map), null, invalid);
  }
});
