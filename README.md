# SQD / FIRE CONTROL

Squad 游戏间接火力计算器，提供 Android APK、Windows 安装版和免安装版，也可直接使用网页版本。

[1.1.0 下载与校验](https://github.com/liudabo-art/squad-fire-control/releases/tag/v1.1.0) · [Android APK](https://github.com/liudabo-art/squad-fire-control/releases/download/v1.1.0/SQD-Fire-Control-1.1.0-Android.apk) · [Windows 安装版](https://github.com/liudabo-art/squad-fire-control/releases/download/v1.1.0/SQD-Fire-Control-1.1.0-Windows-x64-Setup.exe) · [Windows 免安装版](https://github.com/liudabo-art/squad-fire-control/releases/download/v1.1.0/SQD-Fire-Control-1.1.0-Windows-x64-Portable.exe)

## 1.1.0 · 适配 Squad 10.7

- 新增 Oskil River（奥斯基尔河），共 26 张原版图和 28 张模组图。原版图和部分模组图支持地形图、高程图图层。只有底图的地图会自动禁用图层切换。
- 对照 1.0.1 离线包，更新了 Black Coast、Goose Bay、Gorodok、Manicouagan（列表名 Manic-5）和 Yehorivka 的底图。[Squad 10.7 更新说明](https://www.joinsquad.com/updates/squad-10-7-release-notes)提到了 Goose Bay 小地图过亮的修复。
- 新计划默认用阵地迫击炮、自动地形高差。旧计划保留武器和手动高度。使用旧射表时，可在设置中点“切换到原版阵地迫击炮”。如开启自动高程，请把原先填写的海拔改成离地修正。
- 49 个选项中有 26 个社区弹道模型、2 个共用模型的烟雾弹估算、5 个历史射表、10 个榴弹曲射档位表及 6 个测距或机瞄参考。后两类不输出推算仰角。
- 手机与电脑显示相同的方位和瞄具读数。不能解算时，结果与复制口令会说明原因。支持手动选择部分武器的高低弹道，自动模式先尝试默认弹道。

## 快速使用

1. 选择游戏地图、武器和弹种。第一次点地图放炮位，接下来每次点击添加一个目标，最多 26 个。点击“放置炮位”可重新选点。切图会清空标记，可立即撤销。
2. 也可以输入 `G06-8-9` 这样的坐标。主格 300 米，下一级 100 米，再下一级约 33.3 米。小键盘 7 在左上，1 在左下。输入坐标定位到格子中心，报点不够精细时可放大后拖动。
3. 确认结果栏显示“地形高差”或“手动高差”。自动模式下，处于地面时离地修正填 0，屋顶、桥面按需修正。手动模式下，两端高度必须采用相同基准。
4. 先读方位角，再按对应瞄具调节。电脑滚轮缩放、Shift 拖动平移，G / T 切换放置模式。手机单指拖动，双指缩放，在“设置”中切换武器。绿圈表示平地参考范围，红色内圈表示有明确下限的最小射程。

| 武器或瞄具 | 读数与限制 |
| --- | --- |
| M252 / 2B14、GC 迫击炮、MO120RTF1 | 方位用度，仰角用整数 mil，一整圈为 6400 mil |
| 皮卡迫击炮、M121、UB-32、BM-21、Hell Cannon、Mk19 RWS 等 | 仰角保留 0.1°。皮卡迫击炮已计入瞄具偏移，无需再减 5° |
| BTR-4 AGS | 度与整分，如 6°56′。先将未舍入角度换算为整分，再处理进位和负号 |
| GP-25、M203、M320、L123A2、SL40、MKE MGL、AK-40GL、HK79、QLG-10、Energa | 取最近的实测档，显示应朝的方位、归零米数、平地落点及偏差。背向档已转 180°，不要再次掉头。无高差校正，不连续插值 |
| QLZ-87 机瞄 | 仅直瞄归零参考，100 至 1300 米，每 100 米一档 |
| QLZ-87 3× / 车载、其他 AGS-17、AGS-30、非遥控 Mk19、BRDM-2 / MT-LB UB-32 | 尚无可靠的独立瞄具标定，只给目标方位和水平距离 |

计划会保存在本机，可导出 JSON 跨设备导入。v2 计划包含高程模式和弹道选择，仍可导入 v1 文件。自定义底图或改变地图尺寸会关闭自动高程。自选本地图片只在当前会话生效。

## 获取与安装

[GitHub Releases](https://github.com/liudabo-art/squad-fire-control/releases) 提供已发布版本。源码版本和已上传的安装包可能不同。请以发布页实际附件版本为准。

> ⚠️ **Windows 首次下载/运行提示**：Edge 或 Windows Defender SmartScreen 可能显示“通常不会下载”“未知发布者”或“Windows 已保护你的电脑”。当前 Windows EXE 未使用商业代码签名证书，这是信誉提示，不表示文件损坏。请只从本 Release 下载，并先用附件 `SHA256SUMS.txt` 核对文件。
>
> 下载栏：点击文件右侧“…” → “保留” → “仍要保留”（如果出现）。运行时：右键 EXE →“属性”→勾选“解除锁定”→“应用”；再次启动后选择“更多信息”→“仍要运行”。如果公司或学校策略禁止执行，请联系管理员；也可以改用 Windows 免安装版或 Android APK。不要关闭整个 Defender，也不要运行来源不明的文件。

[历史版本](https://github.com/liudabo-art/squad-fire-control/releases)

Android 8.0 及以上需要较新的 Android System WebView。Windows 支持 10/11 x64。安装包不需要 Node.js 或 Python。

## 资源与离线使用

Git 仓库不含游戏地图图片、安装包、密钥或构建缓存。默认先读本地资源，缺失时联网读取 SquadCalc。离线打包前请将有权使用的底图放入 `map-assets/<地图ID>.webp`，所有底图须齐全或全部省略。可选的 8 位 RGB 地形数据为 `map-assets/<地图ID>.png`，对应上游同图目录的 `heightmap.png`。运行 `node scripts/catalog.cjs` 可列出所需 ID 与本地清单。

用 `node scripts/check_maps.cjs` 离线核对 54 张底图和 53 份地形数据。若有使用权限，运行 `node scripts/check_maps.cjs --sync` 可从 SquadCalc 仅补齐缺失或不同的文件。脚本检查下载内容的 SHA-256，通过后先将旧文件备份到 `build/previous-maps-*` 再替换。若上游已换图，校验失败时会保留本地文件。更新版本时请复核新图的边界、比例及高程系数，再更新 `scripts/map-sha256.json`。

有 53 张图支持地面高差，Ryloth 缺少校准，使用手动值。程序按各图的 X/Y 尺寸独立取样并做双线性插值。在线地形图和高程图是可见图层，切换它们不会改变解算模式。直接在普通浏览器打开本地 HTML 时，受画布跨域限制，高程数据走在线服务。要在浏览器中用离线高程，请从本地 HTTP 服务打开。Windows 与 Android 包可直接读取随包数据。

## 从源码构建

在 Windows 开发机安装 Node.js 和 Python 3.12 或更高版本，然后运行以下命令。

```powershell
npm ci
python scripts/bootstrap_windows.py
npm run build:windows
python scripts/bootstrap_android.py
npm run build:android
```

下载脚本会校验工具归档的固定哈希；工具位于忽略的 `.tools/`，不会打包给玩家。Android 使用 JDK 17、API 35 和 Build Tools 35；Windows 使用锁定的 Electron 与 electron-builder 版本。

Android 更新必须继续使用原签名：私钥与凭据在 `%USERPROFILE%\.sqd-fire-control\signing\`。请私下备份整个目录，绝不能放入分发包或公开仓库。后续更新时同时增加 Android `versionCode` 和应用版本号。

验证命令

- `npm test` 校验地图、坐标、射表、单位、射程、飞行时间和复制文字。
- `node scripts/verify_ui.cjs` 用 Edge 和 Puppeteer 检查布局、多点触控、模式切换、复制、地形修正、计划兼容性与 26 个目标上限。可设置 `PUPPETEER_MODULE` 和 `EDGE_PATH`。
- `node scripts/verify_windows.cjs` 验证 Windows 解包目录。指定 `SQD_TEST_EXE` 可验证免安装版。
- `python scripts/bootstrap_android.py --emulator` 下载测试工具，运行 `scripts/start_android_test.ps1` 启动专用模拟器，在另一终端执行 `python scripts/verify_android.py`。
- `python scripts/distribute.py` 对比 APK、ASAR 和源码的资源并生成 `release/distribute/` 和 SHA-256 清单。打包后修改了共享资源须重新构建。测试结果在 `build/verification/`。

## 启动

在此目录启动服务。

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

然后打开 `http://127.0.0.1:4173/`。

## 公开与许可

仓库公开提供源码，但不将整个项目重新授权为 MIT。SquadCalc 衍生部分保留 `licenses/SquadCalc-LICENSE.txt` 中的非商业限制与署名要求；SquadMC、Lucide 和其他组件保留各自许可证。地图图像未包含在仓库中，也不受这些代码许可证覆盖。因此，当前版本是公开源码项目，不是整体采用 OSI 批准许可证的开源发行版。

## 数据来源与精度

- [Squad 10.7 更新说明](https://www.joinsquad.com/updates/squad-10-7-release-notes)与 [10.6 更新说明](https://www.joinsquad.com/updates/squad-10-6-release-notes)用于核对地图、车辆和武器名称。M1064A3 与 M113A3 的 M121 共用社区模型。
- 固定版本 [SquadCalc 武器参数](https://github.com/sh4rkman/SquadCalc/blob/0a9453c30ea9196cff61b02aedc16629663d547b/src/data/weapons.js)、[地图边界和标度](https://github.com/sh4rkman/SquadCalc/blob/0a9453c30ea9196cff61b02aedc16629663d547b/src/data/maps.js)、[高程解码](https://github.com/sh4rkman/SquadCalc/blob/0a9453c30ea9196cff61b02aedc16629663d547b/src/js/squadHeightmaps.js)、[弹道](https://github.com/sh4rkman/SquadCalc/blob/0a9453c30ea9196cff61b02aedc16629663d547b/src/js/squadFiringSolution.js)与[伤害公式](https://github.com/sh4rkman/SquadCalc/wiki/Deducing-Damage-Radius)。本项目对 UB-32 两段统一使用平均速度，消除原模型在 500 米处的跳变。飞行时间按水平分量计算，Mk19 RWS 和 BTR-4 AGS 应用 20 秒寿命限制。
- [SquadMC](https://github.com/Endebert/squadmc/blob/master/calcMortarSettings.js) 的 SQU、GER、BR3、BR4 和 US6 为兼容旧计划保留，只在表内插值。历史表用 9.8 m/s² 推算，社区模型用游戏重力 9.78 m/s²。
- [Squad Academy 榴弹档位](https://squadacademy.me/roles/grenadier-ranging/#mortar-mode)和[训练场原帖](https://www.reddit.com/r/joinsquad/comments/1xv2t4w/ghetto_launcher_mortar_ranging_guides_for_all_10/)提供 10 型榴弹发射器数据。保留 62 条可判定朝向的非零距离记录，同一距离优先正向或飞行时间较短的记录。排除 GP-25 的零距离档和 M320 朝向有歧义的 55 米档。
- [阵地迫击炮烟雾弹](https://squadacademy.me/fire-support/firing/)与 [M121 的 M929 白烟弹](https://www.squadintelligence.com/vehicles/BP_M1064A3_M121_Desert)未找到独立标定，按同炮高爆弹模型估算，并在界面和复制文字注明，不显示高爆伤害圈。

本工具供 Squad 游戏使用。社区解算只计算两端地面高差，不能检测中途山脊、建筑物、树木、车辆姿态和服务器模组造成的偏差。地图边界、像素、武器散布和瞄具刻度都会影响实际落点。伤害圈不考虑护甲和掩体。自动化测试验证软件行为，未在游戏客户端逐项校炮。
