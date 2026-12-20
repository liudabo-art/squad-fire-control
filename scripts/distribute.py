"""Verify exact packaged assets, then collect only shareable release files."""
from pathlib import Path
import hashlib, json, shutil, subprocess, zipfile
ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'release/distribute'
VERSION = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']
CATALOG = json.loads(subprocess.check_output(['node', str(ROOT / 'scripts/catalog.cjs')], cwd=ROOT))
MAP_COUNT = len(CATALOG['mapIds'])
OFFICIAL_COUNT = CATALOG['officialMapCount']
LOCAL_MAP_COUNT = len(CATALOG['localMapIds'])
LOCAL_HEIGHT_COUNT = len(CATALOG['localHeightmapIds'])
SHARED = ['index.html', 'app.js', 'styles.css', 'mortar-calculator.js', 'platform.js', 'THIRD-PARTY-NOTICES.txt']
SHARED += [p.relative_to(ROOT).as_posix() for folder in ['map-assets', 'vendor', 'licenses'] for p in (ROOT / folder).rglob('*') if p.is_file()]
def digest(file):
    with file.open('rb') as stream: return hashlib.file_digest(stream, 'sha256').hexdigest()
apk = ROOT / f'release/android/SQD-Fire-Control-{VERSION}-Android.apk'
with zipfile.ZipFile(apk) as archive:
    for name in ['AndroidManifest.xml', 'classes.dex']:
        if not archive.getinfo(name).file_size:
            raise RuntimeError(f'Incomplete APK: {name}')
    for name in SHARED:
        if archive.read('assets/web/' + name) != (ROOT / name).read_bytes():
            raise RuntimeError(f'Stale APK asset: {name}')
    expected = sorted('assets/web/' + name for name in SHARED if name.startswith('map-assets/'))
    packaged = sorted(name for name in archive.namelist() if name.startswith('assets/web/map-assets/') and not name.endswith('/'))
    if expected != packaged:
        raise RuntimeError('APK basemaps and heightmaps must match local assets')
subprocess.run(['node', str(ROOT / 'scripts/verify_asar.cjs')], cwd=ROOT, check=True)
DEST.mkdir(parents=True, exist_ok=True)
files = [apk] + [ROOT / f'release/windows/SQD-Fire-Control-{VERSION}-Windows-x64-{kind}.exe' for kind in ['Setup', 'Portable']]
for file in files:
    # The online-only build can be much smaller than a bundle with local maps.
    if LOCAL_MAP_COUNT and file.stat().st_size <= 100_000_000:
        raise RuntimeError(f'Incomplete package: {file}')
    if file.suffix == '.exe':
        with file.open('rb') as stream:
            if stream.read(2) != b'MZ':
                raise RuntimeError(f'Invalid Windows executable: {file}')
    shutil.copy2(file, DEST / file.name)
shutil.copy2(ROOT / 'THIRD-PARTY-NOTICES.txt', DEST / 'THIRD-PARTY-NOTICES.txt')
shutil.copytree(ROOT / 'licenses', DEST / 'licenses', dirs_exist_ok=True)
readme = f'''SQD 火力计算器 {VERSION} — 安装与分享说明

【重要：Windows 首次下载/运行提示】
Edge 或 Windows Defender SmartScreen 可能显示“通常不会下载”“未知发布者”或“Windows 已保护你的电脑”。当前 Windows EXE 未使用商业代码签名证书，这是下载信誉提示，不等于文件损坏。请只从本 GitHub Release 下载，并先用 SHA256SUMS.txt 核对文件。

下载栏：点击文件右侧“…” → “保留” → “仍要保留”（如果出现）。
运行时：右键 EXE →“属性”→勾选“解除锁定”→“应用”；再次启动后选择“更多信息”→“仍要运行”。如果公司或学校策略禁止执行，请联系管理员。不要关闭整个 Defender，也不要运行来源不明的文件。

Android 手机：打开 Android.apk 安装。如果系统询问，允许当前文件管理器/浏览器“安装未知应用”。需要 Android 8.0+ 和较新的 Android System WebView。
Windows 10/11 x64：推荐运行 Windows-x64-Setup.exe，安装器会创建开始菜单与桌面快捷方式。无需安装环境。
Windows 免安装：Windows-x64-Portable.exe 双击即可运行，首次解包需等待数秒。两个 Windows 文件任选一个。

支持 {MAP_COUNT} 张地图（{OFFICIAL_COUNT} 张原版、{MAP_COUNT - OFFICIAL_COUNT} 张模组）和 {len(CATALOG['weaponIds'])} 种武器或弹药选项。本包包含 {LOCAL_MAP_COUNT} 张离线底图与 {LOCAL_HEIGHT_COUNT} 张离线高程数据图。
选择游戏内对应的地图和武器。第一次点击地图放置炮位，之后点击添加目标，拖动标记可以修正位置。按结果中标注的单位读取方位和仰角，注意射程提示。
手机上用单指拖动地图，双指缩放。在“设置”中切换武器，在地图下方查看目标数据。
电脑上用滚轮缩放，按住 Shift 拖动平移。右侧目标列表可独立滚动。

{len(CATALOG['heightmapIds'])} 张地图支持自动采样地面高差。未随包提供的底图或高程数据会尝试联网加载。高程不可用时，请手动填写炮位和目标高度。地图中的地形图、高程图图层和自定义网络图片需要联网。
烟雾弹借用同炮高爆弹模型。榴弹射表仅供平地参考，已给出面向或背向时应朝的方位。标有仅测距的武器不提供射角。地图和弹道参数来自社区，游戏更新或模组改动可能造成偏差。请在游戏内核对瞄具和落点。
计划自动保存于本设备。需要迁移或跨设备使用时，先导出 JSON，再在另一设备导入。卸载 Android 应用会移除其本地数据，请先导出重要计划。

Windows 版本没有商业代码签名证书，系统可能显示未知发布者。核对文件来源和 SHA256SUMS.txt 后再决定是否运行。
免费、非商业使用；分享时保留作者、来源和许可证。地图素材权利归 Offworld Industries 与相应模组作者。详见 THIRD-PARTY-NOTICES.txt 与 licenses/。
请核对安装包版本与来源。分享安装包时同时提供 SHA256SUMS.txt、THIRD-PARTY-NOTICES.txt 和 licenses/。切勿分享 Android 签名私钥或凭据。
'''
(DEST / '安装说明.txt').write_text(readme, encoding='utf-8-sig')
shutil.copy2(DEST / '安装说明.txt', DEST / 'Installation-Guide-zh-CN.txt')
checksums = [f'{digest(p)}  {p.relative_to(DEST).as_posix()}' for p in sorted(DEST.rglob('*')) if p.is_file() and p.name != 'SHA256SUMS.txt']
(DEST / 'SHA256SUMS.txt').write_text('\n'.join(checksums) + '\n', encoding='utf-8')
print(f'Verified all shared assets, {LOCAL_MAP_COUNT} basemaps and {LOCAL_HEIGHT_COUNT} heightmaps in APK and ASAR.')
for file in files: print(f'{file.name}: {file.stat().st_size / 1024**2:.1f} MiB')
print(DEST)
