const assert = require('node:assert/strict');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { readCatalog } = require('./catalog.cjs');
const puppeteer = require(process.env.PUPPETEER_MODULE || path.join(process.env.APPDATA, 'npm/node_modules/puppeteer'));
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'build/verification');
fs.mkdirSync(output, { recursive: true });
const { mapIds, weaponIds, localMapIds, localHeightmapIds } = readCatalog();
const hasOfflineMaps = localMapIds.length > 0;
const checkOskilHeight = hasOfflineMaps && localHeightmapIds.includes('oskil-river');
const executable = process.env.SQD_TEST_EXE || path.join(root, 'release/windows/win-unpacked/SQD Fire Control.exe');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}
(async () => {
  let browser;
  const port = await freePort();
  const profile = fs.mkdtempSync(path.join(output, 'electron-profile-'));
  const child = spawn(executable, ['--smoke-test', '--remote-debugging-port=' + port, '--user-data-dir=' + profile], {
    windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'],
    env: { ...process.env, APPDATA: profile, LOCALAPPDATA: profile }
  });
  let diagnostic = '';
  child.on('error', error => { diagnostic += error.message; });
  child.stderr.on('data', data => { diagnostic += data.toString(); });
  try {
    for (let i = 0; i < 60; i++) {
      try { browser = await puppeteer.connect({ browserURL: 'http://127.0.0.1:' + port }); break; }
      catch { await pause(500); }
    }
    assert.ok(browser, diagnostic);
    let pages;
    for (let i = 0; i < 30; i++) {
      pages = await browser.pages();
      if (pages.some(page => page.url().includes('index.html'))) break;
      await pause(250);
    }
    const page = pages.find(page => page.url().includes('index.html'));
    assert.ok(page, 'packaged window loads local index');
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setOfflineMode(hasOfflineMaps);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('#mapSelect')?.value && document.querySelector('#mapStage')?.clientWidth > 0);
    assert.equal(await page.$('#markersLayer .marker'), null, 'fresh profile has no markers');
    if (hasOfflineMaps) await page.waitForFunction(() => document.querySelector('#mapRaster').naturalWidth > 0);
    const bridge = await page.evaluate(() => ({ save: typeof DesktopApp.savePlan, copy: typeof DesktopApp.copyText, node: typeof require }));
    assert.deepEqual(bridge, { save: 'function', copy: 'function', node: 'undefined' });
    const catalog = await page.evaluate(() => ({
      mapIds: MortarCalc.maps.map(map => map.id), weaponIds: MortarCalc.weapons.map(weapon => weapon.id)
    }));
    assert.deepEqual(catalog, { mapIds, weaponIds });
    for (const id of ['corvette', 'morak-legacy', 'skorpo', 'al-basrah', 'oskil-river']) {
      await page.select('#mapSelect', id);
      await page.waitForFunction(id => document.querySelector('#mapSelect').value === id, {}, id);
      if (hasOfflineMaps) await page.waitForFunction(id => document.querySelector('#mapRaster').src.includes(id + '.webp') && document.querySelector('#mapRaster').complete && document.querySelector('#mapRaster').naturalWidth > 0, {}, id);
    }
    if (checkOskilHeight) await page.waitForSelector('#terrainStatus[data-state="ready"]');
    const stage = await (await page.$('#mapStage')).boundingBox();
    const place = (x, y) => page.mouse.click(stage.x + stage.width * x, stage.y + stage.height * y);
    await place(.25, .35);
    await page.waitForSelector('#markersLayer .marker.gun');
    await place(.45, .35);
    await page.waitForSelector('#markersLayer .marker.target');
    assert.equal(await page.$$eval('#markersLayer .marker', markers => markers.length), 2);
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(output, 'windows-result.json'), JSON.stringify({
      passed: true, executable, mapDefinitions: mapIds.length, weaponDefinitions: weaponIds.length,
      localMaps: localMapIds.length, localHeightmaps: localHeightmapIds.length,
      oskilOfflineElevationVerified: checkOskilHeight, automaticTargetPlacement: true, bridge, errors
    }, null, 2));
    console.log(`PASS packaged Windows launch, placement and preload isolation. Local maps: ${localMapIds.length}. Oskil offline height: ${checkOskilHeight ? 'verified' : 'not bundled'}`);
  } finally {
    if (browser) { try { await browser.close(); } catch {} }
    if (child.exitCode == null) child.kill();
    if (path.dirname(path.resolve(profile)) === output && path.basename(profile).startsWith('electron-profile-')) {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
