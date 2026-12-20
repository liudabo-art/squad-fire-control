const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'mortar-calculator.js'), 'utf8'), context);
const calc = context.window.MortarCalc;
test('all maps have unique metadata and positive independent dimensions', () => {
  assert.equal(calc.maps.filter(map => map.category === "official").length, 26);
  assert.equal(new Set(calc.maps.map(m => m.id)).size, calc.maps.length);
  for (const map of calc.maps) {
    assert.ok(map.widthKm > 0 && map.heightKm > 0);
    assert.equal(map.gridSizeMeters, 300);
    assert.ok(map.basemapUrl.startsWith('https://'));
  }
});
test('local map assets are either omitted or complete', () => {
  const mapDir = path.join(root, 'map-assets');
  const files = fs.existsSync(mapDir) ? fs.readdirSync(mapDir).filter(file => file.endsWith('.webp')) : [];
  assert.ok(files.length === 0 || files.length === calc.maps.length, `Incomplete local maps, got ${files.length}`);
  if (files.length === 0) return;
  for (const map of calc.maps) {
    const file = fs.readFileSync(path.join(root, map.localBasemapUrl));
    assert.equal(file.toString('ascii', 0, 4), 'RIFF');
    assert.equal(file.toString('ascii', 8, 12), 'WEBP');
  }
});
test('non-square maps preserve independent X/Y distances and compass directions', () => {
  const options = { weaponId: 'mortar-table-squ', mapWidthKm: 4, mapHeightKm: 2 };
  const gun = { x: .5, y: .5 };
  for (const [target, distance, bearing] of [
    [{ x: .75, y: .5 }, 1000, 90], [{ x: .5, y: .25 }, 500, 0],
    [{ x: .25, y: .5 }, 1000, 270], [{ x: .5, y: .75 }, 500, 180]
  ]) {
    const solution = calc.computeSolution(gun, target, options);
    assert.equal(solution.rangeMeters, distance);
    assert.equal(solution.bearingDeg, bearing);
  }
});
test('SQU table knots, interpolation, and out-of-range boundary', () => {
  const solve = meters => calc.computeSolution({ x: 0, y: .5 }, { x: meters / 4000, y: .5 }, { mapId: 'al-basrah', weaponId: 'mortar-table-squ' });
  assert.equal(solve(500).elevationMils, 1387);
  assert.equal(solve(525).elevationMils, 1376);
  assert.equal(solve(1250).reachable, true);
  assert.equal(solve(1251).reachable, false);
});
test('all ballistic and legacy choices have ordered damage boundaries', () => {
  assert.equal(new Set(calc.weapons.map(w => w.id)).size, calc.weapons.length);
  for (const weapon of calc.weapons) {
    assert.ok(['mil', 'deg', 'degMin', 'm'].includes(weapon.unit));
    if (weapon.unit === 'm' || weapon.shell === 'smoke') {
      assert.equal(calc.getDamageRadii(weapon.id), null);
      continue;
    }
    assert.ok(Number.isFinite(weapon.maxRange) && weapon.maxRange > weapon.minRange, weapon.id);
    const radius = calc.getDamageRadii(weapon.id);
    assert.ok(Number.isFinite(radius.hundredDamageRadius) && radius.hundredDamageRadius >= 0, weapon.id);
    assert.ok(radius.twentyFiveDamageRadius >= radius.hundredDamageRadius, weapon.id);
  }
});

function solve(weaponId, range, elevation = 0, arc = 'auto') {
  assert.equal(calc.findWeapon(weaponId).id, weaponId, 'no fallback to default weapon');
  return calc.computeSolution({ x: 0, y: .5 }, { x: range / 6000, y: .5, elevation }, {
    mapWidthKm: 6, mapHeightKm: 6, weaponId, arc
  });
}

test('sight readings and clipboard use per-weapon units, including sight offsets', () => {
  for (const [id, range, sight] of [
    ['mortar', 632.46, '1327 mil'], ['mortar-table-squ', 500, '1387 mil'],
    ['tech-mortar', 1000, '58.1°'], ['bm21', 1000, '14.5°'],
    ['m1064-impact', 1000, '75.5°'], ['m1064-near-surface', 1000, '75.5°'],
    ['btr4-ags', 1000, '6°56′'], ['btr4-ags', 200, '−0°09′']
  ]) {
    const result = solve(id, range);
    assert.equal(result.sightText, sight, id);
    const text = calc.formatCall('A', result);
    assert.match(text, /方位 90\.0°/);
    assert.ok(text.includes(sight));
    if (result.weapon.unit !== 'mil') assert.doesNotMatch(text, /mil/);
  }
  assert.equal(calc.formatElevation(4.999, 'degMin'), '5°00′');
  assert.equal(calc.formatElevation(-.5, 'degMin'), '−0°30′');
  assert.equal(calc.formatElevation(-.00001, 'degMin'), '0°00′');
  assert.equal(calc.formatElevation(null, 'deg'), '—');
  for (const id of ['mortar-gc','mo120-short','mo120-medium','mo120-long']) assert.match(solve(id, 950).sightText, / mil$/);
  for (const id of ['shahed-136', 'mtlb-fab500', 'hell-cannon','ub32','tech-ub32']) assert.match(solve(id, 600).sightText, /^\d+\.\d°$/);
});

test('distance limits, uphill timing, downhill reach and projectile lifetime', () => {
  assert.equal(solve('mk19', 500, 100).flightTimeSeconds, 2.2);
  assert.equal(solve('mortar', 1250).reachable, false);
  assert.equal(solve('mortar', 1250, -50).reachable, true);
  assert.equal(solve('mortar', 51).reachable, true);
  assert.equal(solve('m1064-impact', 340).reachable, true);
  assert.equal(solve('mk19', 4165).reachable, true);
  assert.equal(solve('btr4-ags', 3259).reachable, true);
  for (const [id, distance, reason] of [
    ['mortar', 0, /重合/], ['mortar', 50, /最小/], ['m1064-impact', 339, /最小/],
    ['mk19', 4166, /寿命/], ['btr4-ags', 3260, /寿命/], ['ub32', 2150, /俯仰/],
    ['mortar-table-squ', 1251, /超出/]
  ]) {
    const result = solve(id, distance);
    assert.equal(result.reachable, false);
    assert.equal(result.outOfRange, true);
    assert.equal(result.flightTimeSeconds, null);
    assert.equal(result.elevationDeg, null);
    assert.equal(result.sightText, '—');
    const call = calc.formatCall('B', result);
    assert.match(call, reason);
    assert.doesNotMatch(call, /°|mil|NaN/);
  }
});

test('rocket transition is continuous and auto arc respects limits', () => {
  for (const id of ['ub32', 'tech-ub32']) {
    const a = solve(id, 499.99), b = solve(id, 500.01);
    assert.ok(Math.abs(a.muzzleVelocity - b.muzzleVelocity) < .01);
    assert.equal(a.sightText, b.sightText);
  }
  assert.equal(solve('m777', 800).arc, 'high');
  assert.equal(solve('m777', 800, 0, 'low').reachable, false);
  assert.equal(solve('bm21', 1000, 0, 'high').arc, 'high');
  assert.equal(solve('mortar', 1000, 0, 'low').arc, 'high');
});

test('launcher tables preserve discrete game controls and reverse facing', () => {
  const launchers = calc.weapons.filter(w => w.modelType === 'sight-table');
  assert.equal(launchers.length, 10);
  assert.equal(launchers.reduce((n, w) => n + w.shots.length, 0), 62);
  for (const w of launchers) {
    for (const shot of w.shots) {
      const solution = solve(w.id, shot[0]);
      assert.equal(solution.landingMeters, shot[0]);
      assert.equal(solution.rangeError, 0);
      assert.equal(solution.reference, true);
      assert.equal(solution.ballisticSolution, false);
    }
    assert.ok(solve(w.id, w.maxRange + 1).outOfRange);
  }
  const reverse = solve('m203', 140);
  assert.equal(reverse.facingDeg, 270);
  assert.equal(reverse.sightText, '150 m');
  assert.equal(reverse.rangeError, 5);
  assert.match(calc.formatCall('A', reverse), /背向目标 270\.0°.*150 m.*偏远 5 m/);
  assert.equal(solve('gp-25', 375).sightText, '200 m 高档');
  assert.equal(solve('qlz87-iron', 580).sightText, '600 m');
  assert.equal(solve('ags17', 580).sightText, '580 m');
  assert.doesNotMatch(calc.formatCall('A', solve('ags17', 580)), /仰角|mil/);
});

test('smoke options disclose shared models and do not draw HE damage radii', () => {
  for (const id of ['mortar-smoke', 'm1064-smoke']) {
    const result = solve(id, 950);
    assert.equal(result.reference, true);
    assert.equal(calc.getDamageRadii(id), null);
    assert.match(calc.formatCall('A', result), /待实测/);
  }
});
