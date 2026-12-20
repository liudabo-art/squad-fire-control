"""Install the release APK and exercise its native Android UI on the test emulator."""
from pathlib import Path
import json, re, subprocess, time, xml.etree.ElementTree as ET
ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']
OUT = ROOT / 'build/verification'
ADB = ROOT / '.tools/platform-tools/platform-tools/adb.exe'
CATALOG = json.loads(subprocess.check_output(['node', str(ROOT / 'scripts/catalog.cjs')], cwd=ROOT))
LOCAL_MAP_COUNT = len(CATALOG['localMapIds'])
HAS_OFFLINE_MAPS = bool(LOCAL_MAP_COUNT)
def adb(*args):
    return subprocess.check_output([str(ADB), '-s', 'emulator-5556', *args], encoding='utf-8', errors='replace')
def tree():
    # Activity transitions can return a null accessibility root. A failed dump
    # must not reuse the XML belonging to the previous screen.
    for _ in range(6):
        try:
            result = adb('shell', 'uiautomator', 'dump', '/sdcard/sqd-ui.xml')
        except subprocess.CalledProcessError as error:
            if error.returncode != 137:
                raise
            time.sleep(1)
            continue
        if 'dumped to:' in result:
            ui = ET.fromstring(adb('shell', 'cat', '/sdcard/sqd-ui.xml'))
            if any(n.get('text') or n.get('content-desc') for n in ui.iter('node')):
                return ui
        time.sleep(.4)
    raise AssertionError('Unable to read a populated UI tree')
def find(label, root=None):
    for node in (root if root is not None else tree()).iter('node'):
        if label in (node.get('text', '') + node.get('content-desc', '')): return node
    raise AssertionError('UI not found: ' + label)
def center(node):
    x, y, r, b = map(int, re.findall(r'\d+', node.get('bounds')))
    return ((x+r)//2, (y+b)//2)
def tap(label):
    button = next((node for node in tree().iter('node')
                   if label in (node.get('text'), node.get('content-desc'))), None)
    assert button is not None, 'Button not found: ' + label
    x, y = center(button)
    adb('shell', 'input', 'tap', str(x), str(y))
    time.sleep(.3)
def wait_ready():
    for _ in range(20):
        ui = tree()
        labels = [n.get('content-desc', '') + n.get('text', '') for n in ui.iter('node')]
        if all(any(label in text for text in labels) for label in ('地图标记区域', '放置炮位')): return ui
        time.sleep(1)
    raise AssertionError('Map interface did not initialize')
def screenshot(name):
    with (OUT / name).open('wb') as output:
        subprocess.run([str(ADB), '-s', 'emulator-5556', 'exec-out', 'screencap', '-p'], stdout=output, check=True)

def launch():
    adb('shell', 'am', 'force-stop', 'com.sqdfirecontrol.app')
    adb('shell', 'am', 'start', '-W', '-n', 'com.sqdfirecontrol.app/.MainActivity')
    time.sleep(1)
    return wait_ready()

def exercise_ui():
    launch()
    tap('重置当前计划')
    screenshot('android-native-map.png')
    stage = find('地图标记区域')
    x, y, r, b = map(int, re.findall(r'\d+', stage.get('bounds')))
    # The first tap places the gun, subsequent taps must add targets automatically.
    for px, py in [(.35, .6), (.45, .55), (.56, .65)]:
        adb('shell', 'input', 'tap', str(int(x+(r-x)*px)), str(int(y+(b-y)*py)))
        time.sleep(.3)
    ui = tree(); find('目标 A', ui); find('目标 B', ui)
    assert find('地图标记区域', ui).get('bounds') == stage.get('bounds'), 'placement resized the map'
    if 'al-basrah' in CATALOG['localHeightmapIds']:
        find('地形高差', ui)
    find('mil', ui)
    adb('shell', 'input', 'swipe', str(x+60), str(y+60), str(x+120), str(y+100), '350')
    ui = tree()
    assert not any('目标 C' in (n.get('content-desc', '') + n.get('text', '')) for n in ui.iter('node')), 'pan created an unwanted target'
    find('目标 B', ui); find('方位', ui); find('°', ui)
    screenshot('android-native-map-solutions.png')
    tap('导出当前火力计划')
    ui = tree()
    assert any(n.get('package') == 'com.android.documentsui' for n in ui.iter('node')), 'native save dialog not opened'
    screenshot('android-native-save.png')
    save = next((n for n in ui.iter('node') if n.get('resource-id') == 'com.android.documentsui:id/button1'), None)
    if save is None: save = find('SAVE', ui)
    sx, sy = center(save); adb('shell', 'input', 'tap', str(sx), str(sy)); time.sleep(1)
    tap('导入火力计划')
    ui = tree(); assert any(n.get('package') == 'com.android.documentsui' for n in ui.iter('node'))
    adb('shell', 'input', 'keyevent', '4'); time.sleep(.5)
    find('目标 B', launch())

if 'sqd-api35' not in adb('emu', 'avd', 'name').splitlines():
    raise RuntimeError('Run scripts/start_android_test.ps1 and use the dedicated sqd-api35 emulator on port 5556')
OUT.mkdir(parents=True, exist_ok=True)
print(adb('install', '-r', str(ROOT / f'release/android/SQD-Fire-Control-{VERSION}-Android.apk')).strip(), flush=True)
restore = []
try:
    if HAS_OFFLINE_MAPS:
        for service, key in [('wifi', 'wifi_on'), ('data', 'mobile_data')]:
            if adb('shell', 'settings', 'get', 'global', key).strip() == '1':
                restore.append(service)
                adb('shell', 'svc', service, 'disable')
    exercise_ui()
finally:
    for service in restore:
        adb('shell', 'svc', service, 'enable')
result = {
    'passed': True, 'device': 'Android 15 / API 35 x86_64 emulator', 'releaseApkInstalled': True,
    'offlineLaunch': HAS_OFFLINE_MAPS, 'localMapCount': LOCAL_MAP_COUNT,
    'localHeightmapCount': len(CATALOG['localHeightmapIds']), 'twoTargetPlacement': True,
    'inlineSolutionsVisibleAfterPlacement': True, 'panDoesNotAddTargets': True,
    'nativeSaveDialog': True, 'nativeImportDialog': True, 'persistenceAfterRestart': True,
    'physicalPhoneTested': False
}
(OUT / 'android-result.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
print(f'PASS Android release installation, placement, pan, native file dialogs and persistence. Offline: {HAS_OFFLINE_MAPS}', flush=True)
