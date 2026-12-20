(function () {
  "use strict";

  var STORAGE_KEY = "sqd-fire-control-v1";
  var state = loadState() || {
    mapId: "al-basrah", layer: "basemap", weaponId: "mortar", arc: "auto", autoHeight: true, gunElevation: 0,
    gun: null, targets: [], selectedTargetId: null, mode: "gun", zoom: 1, panX: 0, panY: 0, image: null, imageUrl: null
  };
  var terrain = { key: null, status: "manual", sample: null };
  var history = [];
  var els = {};
  var suppressNextMapClick = false;
  var touchClickUntil = 0;
  var mobileRevealTargetId = null;

  function $(id) { return document.getElementById(id); }
  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
  function saveState() {
    var saved = Object.assign({}, state, { image: null });
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch (e) { $("lastUpdate").textContent = "LOCAL SAVE FAILED"; }
  }
  function loadState() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && ["AAS v1", "RAAS v2", "Invasion v1"].indexOf(saved.layer) >= 0) saved.layer = "basemap";
      if (saved) {
        saved.weaponId = MortarCalc.normalizeWeaponId(saved.weaponId || "mortar-table-squ");
        if (MortarCalc.findWeapon(saved.weaponId).id !== saved.weaponId) saved.weaponId = "mortar";
        saved.autoHeight = saved.autoHeight === true;
        saved.arc = validArc(saved.arc);
      }
      return saved;
    } catch (e) { return null; }
  }
  function validArc(arc) { return ["low", "high"].includes(arc) ? arc : "auto"; }
  function snapshot() { $("undoBtn").disabled = false; history.push(JSON.stringify(state)); if (history.length > 20) history.shift(); }
  function restoreSnapshot() { if (!history.length) return; state = JSON.parse(history.pop()); $("undoBtn").disabled = !history.length; render(); }
  function currentMap() { return MortarCalc.findMap(state.mapId); }
  function currentWeapon() { return MortarCalc.findWeapon(state.weaponId); }
  function mapCode(name) { return name.split(/\s+/).map(function (v) { return v[0]; }).join("").slice(0, 3).toUpperCase(); }
  function formatDistance(m) { return m == null ? "—" : m + " m"; }
  function formatRadius(m) { return m == null ? "—" : m.toFixed(1) + " m"; }
  function pad2(v) { return String(v).padStart(2, "0"); }
  function titleCaseMap(name) { return name.toUpperCase(); }
  function node(tag, className, text) { var el = document.createElement(tag); if (className) el.className = className; if (text != null) el.textContent = text; return el; }
  function addMetric(parent, label, value) { var box = node("div"); box.appendChild(node("span", "metric-label", label)); box.appendChild(node("span", "metric-value", value)); parent.appendChild(box); }

  function init() {
    els.mapSelect = $("mapSelect"); els.layerSelect = $("layerSelect"); els.weaponSelect = $("weaponSelect");
    els.mapStage = $("mapStage"); els.mapImage = $("mapImage"); els.mapRaster = $("mapRaster"); els.gridOverlay = $("gridOverlay"); els.blastLayer = $("blastLayer"); els.rangeRing = $("rangeRing"); els.rangeBadge = $("rangeBadge"); els.markersLayer = $("markersLayer");
    els.solutionsList = $("solutionsList"); els.emptyState = $("emptyState"); els.mapFileInput = $("mapFileInput");
    els.mobileSolutionsList = $("mobileSolutionsList"); els.mobileSolutionsEmpty = $("mobileSolutionsEmpty");
    var groups = {};
    MortarCalc.maps.forEach(function (map) {
      var groupName = map.category === "official" ? "原版地图" : "模组：" + map.category;
      if (!groups[groupName]) { groups[groupName] = document.createElement("optgroup"); groups[groupName].label = groupName; els.mapSelect.appendChild(groups[groupName]); }
      var option = document.createElement("option"); option.value = map.id; option.textContent = map.name; groups[groupName].appendChild(option);
    });
    var official = MortarCalc.maps.filter(function (map) { return map.category === "official"; }).length;
    $("mapSummary").textContent = official + " 张原版图，" + (MortarCalc.maps.length - official) + " 张模组图。";
    var weaponGroups = {};
    MortarCalc.weapons.forEach(function (weapon) {
      var groupName = weapon.group || "曲射武器";
      if (!weaponGroups[groupName]) { weaponGroups[groupName] = document.createElement("optgroup"); weaponGroups[groupName].label = groupName; els.weaponSelect.appendChild(weaponGroups[groupName]); }
      var option = document.createElement("option"); option.value = weapon.id; option.textContent = weapon.name + " · " + sightType(weapon); weaponGroups[groupName].appendChild(option);
    });
    bindEvents(); render();
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        resizeMapStage(effectiveMap()); applyZoom(); renderMarkers();
      }).observe($("mapStageWrap"));
    }
    window.addEventListener("resize", function () { resizeMapStage(effectiveMap()); renderGrid(effectiveMap()); applyZoom(); renderRange(); renderMarkers(); });
    window.addEventListener("load", function () { if (window.lucide) window.lucide.createIcons(); });
    if (window.lucide) window.lucide.createIcons();
  }

  function bindEvents() {
    document.querySelectorAll('.mobile-tabs button').forEach(function (button) {
      button.addEventListener('click', function () {
        document.body.dataset.mobilePanel = button.dataset.panel;
        document.querySelectorAll('.mobile-tabs button').forEach(function (tab) { tab.setAttribute('aria-pressed', String(tab === button)); });
        requestAnimationFrame(function () { resizeMapStage(effectiveMap()); renderGrid(effectiveMap()); applyZoom(); renderRange(); renderMarkers(); });
      });
    });
    bindTouchMap();
    els.mapSelect.addEventListener("change", function () {
      snapshot();
      state.mapId = this.value;
      clearMarkers();
      state.image = null; state.imageUrl = null; state.zoom = 1; state.panX = 0; state.panY = 0;
      render();
    });
    els.layerSelect.addEventListener("change", function () { snapshot(); state.layer = this.value; render(); });
    els.weaponSelect.addEventListener("change", function () { snapshot(); state.weaponId = this.value; state.arc = "auto"; render(); });
    $("useCurrentMortar").addEventListener("click", function () {
      snapshot(); state.weaponId = "mortar"; state.arc = "auto"; render();
    });
    $("arcSelect").addEventListener("change", function () { snapshot(); state.arc = this.value; render(); });
    $("autoHeight").addEventListener("change", function () { snapshot(); state.autoHeight = this.checked; render(); });
    $("gunElevation").addEventListener("change", function () { snapshot(); state.gunElevation = this.valueAsNumber || 0; if (state.gun) state.gun.elevation = state.gunElevation; saveState(); renderMarkers(); renderSolutions(); });
    $("gridForm").addEventListener("submit", function (event) {
      event.preventDefault();
      var point = MortarCalc.parseGrid($("gridInput").value, effectiveMap());
      if (!point) {
        $("gridHelp").textContent = "坐标格式有误或超出本图，例如 G06-8-9。";
        $("gridInput").focus(); return;
      }
      var isGun = state.mode === "gun";
      if (!placePoint(point)) return;
      $("gridHelp").textContent = (isGun ? "炮位" : "目标 " + state.selectedTargetId) + " 已定位到 " + formatGrid(point);
      $("gridInput").value = "";
    });
    $("resetScale").addEventListener("click", function () {
      snapshot(); if (state.mapScales) delete state.mapScales[state.mapId]; render();
    });
    $("mapWidth").addEventListener("change", updateMapScale);
    $("mapHeight").addEventListener("change", updateMapScale);
    $("gunModeBtn").addEventListener("click", function () { setMode("gun"); });
    $("targetModeBtn").addEventListener("click", function () { setMode("target"); });
    $("undoBtn").addEventListener("click", restoreSnapshot);
    $("deleteBtn").addEventListener("click", deleteSelected);
    $("copySalvoBtn").addEventListener("click", copySalvo);
    $("mobileCopySalvoBtn").addEventListener("click", copySalvo);
    $("exportBtn").addEventListener("click", exportPlan);
    $("importPlanBtn").addEventListener("click", function () { $("planFileInput").click(); });
    $("planFileInput").addEventListener("change", importPlan);
    $("resetBtn").addEventListener("click", resetPlan);
    $("importMapBtn").addEventListener("click", function () { els.mapFileInput.click(); });
    $("placeholderImportBtn").addEventListener("click", function () { els.mapFileInput.click(); });
    $("retryMapBtn").addEventListener("click", retryMapLoad);
    els.mapFileInput.addEventListener("change", importMap);
    $("loadMapUrlBtn").addEventListener("click", loadMapUrl);
    $("mapUrlInput").addEventListener("keydown", function (event) { if (event.key === "Enter") loadMapUrl(); });
    $("zoomInBtn").addEventListener("click", function () { zoomAtMapCenter(state.zoom * 1.25); });
    $("zoomOutBtn").addEventListener("click", function () { zoomAtMapCenter(state.zoom / 1.25); });
    $("fitBtn").addEventListener("click", function () { state.zoom = 1; state.panX = 0; state.panY = 0; applyZoom(); saveState(); });
    els.mapStage.addEventListener("wheel", handleMapWheel, { passive: false });
    els.mapStage.addEventListener("pointerdown", beginPan);
    els.mapStage.addEventListener("contextmenu", function (event) { event.preventDefault(); });
    els.mapStage.addEventListener("click", handleMapClick);
    window.addEventListener("keydown", function (event) { if (event.target.matches("input,select,textarea")) return; if (event.key.toLowerCase() === "g") setMode("gun"); if (event.key.toLowerCase() === "t") setMode("target"); if (event.key === "Delete") deleteSelected(); });
  }

  function setMode(mode) { if (!state.gun) mode = "gun"; state.mode = mode; $("gunModeBtn").classList.toggle("active", mode === "gun"); $("targetModeBtn").classList.toggle("active", mode === "target"); updateStatus(); }

  function handleMapClick(event) {
    if (!event.fromTouch && Date.now() < touchClickUntil) return;
    if (suppressNextMapClick) { suppressNextMapClick = false; return; }
    if (event.target.closest("button") || event.target.closest(".marker")) return;
    if (event.button !== 0 || event.shiftKey) return;
    placePoint(mapPointAt(event.clientX, event.clientY));
  }

  function placePoint(point) {
    if (state.mode === "target" && state.targets.length >= 26) {
      window.alert("最多可添加 26 个目标，请先删除一个目标。"); return false;
    }
    snapshot();
    if (state.mode === "gun") { state.gun = { x: point.x, y: point.y, elevation: Number(state.gunElevation) || 0 }; state.mode = "target"; }
    else {
      var id = nextTargetId();
      state.targets.push({ id: id, x: point.x, y: point.y, elevation: 0 });
      state.selectedTargetId = mobileRevealTargetId = id;
    }
    render();
    return true;
  }

  function nextTargetId() { var i = 0; while (i < 26 && state.targets.some(function (target) { return target.id === String.fromCharCode(65 + i); })) i++; return i < 26 ? String.fromCharCode(65 + i) : null; }
  function deleteSelected() { if (!state.selectedTargetId || !state.targets.length) return; snapshot(); state.targets = state.targets.filter(function (target) { return target.id !== state.selectedTargetId; }); state.selectedTargetId = state.targets.length ? state.targets[state.targets.length - 1].id : null; render(); }

  function sightType(weapon) {
    if (weapon.modelType === "distance") return weapon.maxRange ? "机瞄归零" : "仅测距";
    return { mil: "整数密位", deg: "角度 0.1°", degMin: "度分 1′", m: "归零档位" }[weapon.unit];
  }

  function terrainLabel() {
    return { ready: "地形高差", manual: "手动高差", loading: "高程加载中", failed: "无高程 · 手动" }[terrain.status];
  }

  function setTerrainStatus(status, detail) {
    terrain.status = status;
    $("terrainStatus").dataset.state = status;
    $("terrainStatus").textContent = detail;
    $("gunHeightLabel").textContent = status === "ready" ? "炮位离地修正" : "炮位高度";
  }

  // Read only a 2 × 2 patch. Large maps can be over 8K square.
  function terrainSampler(image, scale) {
    var canvas = document.createElement("canvas");
    canvas.width = canvas.height = 2;
    var context = canvas.getContext("2d", { willReadFrequently: true });
    var width = image.naturalWidth, height = image.naturalHeight;
    if (!context || width < 2 || height < 2) throw new Error("Invalid heightmap");
    var cache = new WeakMap();
    return function (point) {
      var last = cache.get(point);
      if (last && last.x === point.x && last.y === point.y) return last.value;
      var x = clamp(point.x, 0, 1) * (width - 1);
      var y = clamp(point.y, 0, 1) * (height - 1);
      var left = Math.min(Math.floor(x), width - 2), top = Math.min(Math.floor(y), height - 2);
      context.drawImage(image, left, top, 2, 2, 0, 0, 2, 2);
      var pixels = context.getImageData(0, 0, 2, 2).data;
      function raw(i) { return 255 + pixels[i] - pixels[i + 2]; }
      var u = x - left, v = y - top;
      var value = ((raw(0) * (1 - u) + raw(4) * u) * (1 - v) + (raw(8) * (1 - u) + raw(12) * u) * v) * scale;
      cache.set(point, { x: point.x, y: point.y, value: value });
      return value;
    };
  }

  function prepareTerrain(map) {
    var custom = state.image || state.imageUrl || map.widthKm !== currentMap().widthKm || map.heightKm !== currentMap().heightKm;
    var blocked = custom ? "自定义底图或比例" : !map.heightmapUrl ? "本图缺少高程数据" : "";
    $("autoHeight").disabled = !!blocked;
    $("autoHeight").checked = state.autoHeight && !blocked;
    var key = blocked || (state.autoHeight ? map.id : "manual");
    if (terrain.key === key) return;
    var request = terrain = { key: key, sample: null };
    if (blocked || !state.autoHeight) {
      setTerrainStatus("manual", (blocked ? blocked + "，" : "") + "请按同一基准输入炮位和目标高度。");
      return;
    }
    setTerrainStatus("loading", "正在读取地面高度，暂用手动值。");
    function load(local) {
      var img = new Image();
      if (!local) img.crossOrigin = "anonymous";
      img.referrerPolicy = "no-referrer";
      img.onerror = function () {
        if (terrain !== request) return;
        if (local) { load(false); return; }
        setTerrainStatus("failed", "高程加载失败，暂用手动值。重新勾选可重试。");
        renderMarkers(); renderSolutions();
      };
      img.onload = function () {
        if (terrain !== request) return;
        try {
          var sample = terrainSampler(img, map.heightScale);
          sample({ x: 0, y: 0 });
          terrain.sample = sample;
        } catch (_) { img.onerror(); return; }
        setTerrainStatus("ready", (local ? "离线" : "在线") + "地形已启用。地面填 0，楼顶等位置填写离地高度。");
        renderMarkers(); renderSolutions();
      };
      img.src = local ? "./map-assets/" + map.id + ".png" : map.heightmapUrl;
    }
    // A browser opening a file directly cannot read local canvas pixels.
    load(location.protocol !== "file:" || !!window.DesktopApp);
  }

  function render() {
    var map = effectiveMap(), weapon = currentWeapon();
    els.mapSelect.value = map.id;
    els.weaponSelect.value = weapon.id;
    $("gunElevation").value = state.gunElevation || 0;
    $("mapWidth").value = map.widthKm; $("mapHeight").value = map.heightKm;
    $("mapTitle").textContent = titleCaseMap(map.name);
    $("mapSize").textContent = formatMapKm(map.widthKm * 1000) + " × " + formatMapKm(map.heightKm * 1000) + " KM";
    $("solutionMapCode").textContent = mapCode(map.name);
    $("arcField").hidden = !weapon.dualArc;
    $("useCurrentMortar").hidden = weapon.status !== "table";
    $("arcSelect").value = state.arc;
    $("weaponStatus").textContent = sightType(weapon) + " · " + (weapon.hint ||
      (weapon.shots ? "仅平地实测档位" : (weapon.status === "table" ? "旧射表 " : "平地约 ") + formatDistance(weapon.maxRange)));
    $("deleteBtn").disabled = !state.targets.length;
    $("targetModeBtn").disabled = !state.gun;
    els.layerSelect.disabled = !!(map.singleLayer || state.image || state.imageUrl);
    if (els.layerSelect.disabled || !["basemap", "topomap", "terrainmap"].includes(state.layer)) state.layer = "basemap";
    els.layerSelect.value = state.layer;
    prepareTerrain(map);
    var imageSource = currentMapImageSource(map);
    els.mapImage.classList.remove("has-image");
    els.mapImage.style.backgroundImage = "";
    els.mapRaster.onload = function () { els.mapImage.classList.add("has-image"); };
    els.mapRaster.onerror = function () {
      if (els.mapRaster.dataset.fallbackUrl && els.mapRaster.dataset.fallbackTried !== "1") {
        els.mapRaster.dataset.fallbackTried = "1";
        els.mapRaster.src = els.mapRaster.dataset.fallbackUrl;
        return;
      }
      els.mapImage.classList.remove("has-image");
      els.mapImage.classList.add("map-load-failed");
      els.mapImage.querySelector(".map-placeholder p").textContent = "地图暂不可用";
      els.mapImage.querySelector(".map-placeholder small").textContent = map.name + " 底图加载失败。检查网络后重试，或导入本地地图图片。";
    };
    els.mapImage.classList.remove("map-load-failed");
    els.mapImage.querySelector(".map-placeholder p").textContent = "地图加载中";
    els.mapImage.querySelector(".map-placeholder small").textContent = "正在载入 " + map.name + " 地图底图";
    var fallbackUrl = !state.image && !state.imageUrl && state.layer === "basemap" ? map.basemapUrl : "";
    if (els.mapRaster.dataset.requestedSource !== imageSource) {
      els.mapRaster.dataset.requestedSource = imageSource;
      els.mapRaster.dataset.fallbackUrl = fallbackUrl;
      els.mapRaster.dataset.fallbackTried = "0";
      els.mapRaster.src = imageSource;
    }
    else if (els.mapRaster.complete) {
      if (els.mapRaster.naturalWidth) els.mapImage.classList.add("has-image");
      else els.mapRaster.onerror();
    }
    els.mapRaster.alt = map.name + " 地图底图";
    $("mapUrlInput").value = state.imageUrl || "";
    resizeMapStage(map);
    renderGrid(map);
    applyZoom(); renderRange(); renderMarkers(); renderSolutions(); setMode(state.mode); saveState();
    if (window.lucide) window.lucide.createIcons();
  }

  function resizeMapStage(map) {
    var bounds = $("mapStageWrap").getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    var aspect = map.widthKm / map.heightKm;
    var width = Math.min(bounds.width - 24, 1000);
    var height = width / aspect;
    var mobile = window.matchMedia("(max-width: 860px)").matches;
    var maxHeight = Math.max(1, bounds.height - (mobile ? 38 : 60));
    if (height > maxHeight) { height = maxHeight; width = height * aspect; }
    els.mapStage.style.width = Math.round(width) + "px";
    els.mapStage.style.height = Math.round(height) + "px";
  }

  function formatMapKm(value) {
    var formatted = Number(value / 1000).toFixed(5).replace(/0+$/, "").replace(/\.$/, "");
    var decimalPlaces = formatted.indexOf(".") < 0 ? 0 : formatted.length - formatted.indexOf(".") - 1;
    if (!decimalPlaces) return formatted + ".000";
    return decimalPlaces < 3 ? formatted + new Array(4 - decimalPlaces).join("0") : formatted;
  }

  function renderGrid(map) {
    var widthMeters = map.widthKm * 1000;
    var heightMeters = map.heightKm * 1000;
    var majorStep = map.gridSizeMeters || 300;
    var svgNS = "http://www.w3.org/2000/svg";
    els.gridOverlay.setAttribute("viewBox", "0 0 1000 1000");
    els.gridOverlay.replaceChildren();
    function addLines(step, axis, extent) {
      var count = Math.ceil(extent / step) - 1;
      for (var i = 1; i <= count; i++) {
        var line = document.createElementNS(svgNS, "line");
        var meters = i * step;
        var position = meters / extent * 1000;
        var isMajor = Math.abs(meters / majorStep - Math.round(meters / majorStep)) < 0.000001;
        var isHundred = Math.abs(meters / (majorStep / 3) - Math.round(meters / (majorStep / 3))) < 0.000001;
        line.setAttribute("class", "grid-line" + (isMajor ? " major" : isHundred ? " detail detail-100" : " detail detail-33"));
        if (axis === "x") { line.setAttribute("x1", position); line.setAttribute("x2", position); line.setAttribute("y1", 0); line.setAttribute("y2", 1000); }
        else { line.setAttribute("x1", 0); line.setAttribute("x2", 1000); line.setAttribute("y1", position); line.setAttribute("y2", position); }
        els.gridOverlay.appendChild(line);
      }
    }
    addLines(majorStep / 9, "x", widthMeters);
    addLines(majorStep / 9, "y", heightMeters);
  }

  function retryMapLoad() {
    els.mapRaster.dataset.requestedSource = "";
    if (terrain.status === "failed") terrain.key = null;
    render();
  }

  function currentMapImageSource(map) {
    if (state.image) return state.image;
    if (state.imageUrl) return state.imageUrl;
    if (state.layer === "basemap") return map.localBasemapUrl || map.basemapUrl;
    return "https://squadcalc.app/api" + map.mapURL + state.layer + ".webp";
  }

  function mapPointAt(clientX, clientY) {
    var stageRect = els.mapStage.getBoundingClientRect();
    var width = els.mapImage.offsetWidth;
    var height = els.mapImage.offsetHeight;
    var left = stageRect.left + els.mapStage.clientLeft + els.mapImage.offsetLeft;
    var top = stageRect.top + els.mapStage.clientTop + els.mapImage.offsetTop;
    var x = ((clientX - (left + width / 2 + (state.panX || 0))) / state.zoom + width / 2) / width;
    var y = ((clientY - (top + height / 2 + (state.panY || 0))) / state.zoom + height / 2) / height;
    return { x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
  }

  function applyZoom() {
    state.zoom = clamp(Number(state.zoom) || 1, 1, 8);
    state.panX = Number(state.panX) || 0;
    state.panY = Number(state.panY) || 0;
    els.mapImage.style.transform = "translate3d(" + state.panX + "px," + state.panY + "px,0) scale(" + state.zoom + ")";
    els.mapImage.dataset.zoomTier = state.zoom >= 3.5 ? "2" : state.zoom >= 1.7 ? "1" : "0";
    positionMarkers();
  }

  function positionMarker(marker, point) {
    if (!marker || !point) return;
    var width = els.mapImage.offsetWidth;
    var height = els.mapImage.offsetHeight;
    marker.style.left = (width / 2 + (point.x - 0.5) * width * state.zoom + state.panX) + "px";
    marker.style.top = (height / 2 + (point.y - 0.5) * height * state.zoom + state.panY) + "px";
  }

  function positionMarkers() {
    if (!els.markersLayer) return;
    els.markersLayer.querySelectorAll(".marker").forEach(function (marker) {
      var point = marker.dataset.kind === "gun" ? state.gun : state.targets.find(function (target) { return target.id === marker.dataset.id; });
      positionMarker(marker, point);
    });
  }

  function zoomAtMapCenter(nextZoom) {
    var rect = els.mapStage.getBoundingClientRect();
    zoomAtPoint(nextZoom, rect.left + rect.width / 2, rect.top + rect.height / 2);
  }

  function zoomAtPoint(nextZoom, clientX, clientY) {
    var next = clamp(nextZoom, 1, 8);
    if (next === state.zoom) return;
    var stageRect = els.mapStage.getBoundingClientRect();
    var width = els.mapImage.offsetWidth;
    var height = els.mapImage.offsetHeight;
    var left = stageRect.left + els.mapStage.clientLeft + els.mapImage.offsetLeft;
    var top = stageRect.top + els.mapStage.clientTop + els.mapImage.offsetTop;
    var localX = (clientX - (left + width / 2 + state.panX)) / state.zoom + width / 2;
    var localY = (clientY - (top + height / 2 + state.panY)) / state.zoom + height / 2;
    state.panX = clientX - left - width / 2 - (localX - width / 2) * next;
    state.panY = clientY - top - height / 2 - (localY - height / 2) * next;
    state.zoom = next;
    applyZoom();
    saveState();
  }

  function handleMapWheel(event) {
    event.preventDefault();
    zoomAtPoint(state.zoom * Math.exp(-event.deltaY * 0.0015), event.clientX, event.clientY);
  }

  function beginPan(event) {
    if (event.pointerType === 'touch') return;
    if (event.button === 0 && !event.shiftKey) return;
    if (event.button !== 0 && event.button !== 1 && event.button !== 2) return;
    event.preventDefault();
    suppressNextMapClick = true;
    var startX = event.clientX;
    var startY = event.clientY;
    var panX = state.panX || 0;
    var panY = state.panY || 0;
    els.mapStage.classList.add("is-panning");
    function move(e) { state.panX = panX + e.clientX - startX; state.panY = panY + e.clientY - startY; applyZoom(); }
    function end() {
      window.removeEventListener("pointermove", move);
      els.mapStage.classList.remove("is-panning");
      saveState();
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.setTimeout(function () { suppressNextMapClick = false; }, 0);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }
  function bindTouchMap() {
    var touches = new Map();
    var gesture = null;
    var lastPair = null;
    function pair() {
      var points = Array.from(touches.values());
      if (points.length < 2) return null;
      return { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2, distance: Math.max(1, Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)) };
    }
    els.mapStage.addEventListener('pointerdown', function (event) {
      if (event.pointerType !== 'touch' || event.target.closest('button:not(.marker)')) return;
      event.preventDefault(); event.stopPropagation();
      touchClickUntil = Date.now() + 1000;
      touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      els.mapStage.setPointerCapture(event.pointerId);
      if (touches.size === 1) {
        var marker = event.target.closest('.marker');
        var point = marker ? (marker.dataset.kind === 'gun' ? state.gun : state.targets.find(function (target) { return target.id === marker.dataset.id; })) : null;
        gesture = { startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, marker: marker, point: point, original: point && { x: point.x, y: point.y }, moved: false, multi: false };
      } else { gesture.multi = true; lastPair = pair(); }
    }, true);
    els.mapStage.addEventListener('pointermove', function (event) {
      if (!touches.has(event.pointerId)) return;
      event.preventDefault();
      touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      var nextPair = pair();
      if (nextPair && lastPair) {
        zoomAtPoint(state.zoom * nextPair.distance / lastPair.distance, lastPair.x, lastPair.y);
        state.panX += nextPair.x - lastPair.x; state.panY += nextPair.y - lastPair.y;
        applyZoom(); lastPair = nextPair;
        return;
      }
      if (!gesture || gesture.multi) return;
      var dx = event.clientX - gesture.startX; var dy = event.clientY - gesture.startY;
      if (!gesture.moved && Math.hypot(dx, dy) < 6) return;
      if (!gesture.moved) { snapshot(); gesture.moved = true; }
      if (gesture.point) {
        gesture.point.x = clamp(gesture.original.x + dx / (els.mapImage.offsetWidth * state.zoom), 0, 1);
        gesture.point.y = clamp(gesture.original.y + dy / (els.mapImage.offsetHeight * state.zoom), 0, 1);
        if (gesture.marker.dataset.kind === 'target') state.selectedTargetId = gesture.marker.dataset.id;
        renderMarkers(); renderRange(); renderSolutions();
      } else {
        state.panX += event.clientX - gesture.x; state.panY += event.clientY - gesture.y; applyZoom();
      }
      gesture.x = event.clientX; gesture.y = event.clientY;
    });
    function end(event) {
      if (!touches.has(event.pointerId)) return;
      event.preventDefault(); touches.delete(event.pointerId); touchClickUntil = Date.now() + 800;
      if (!touches.size) {
        if (gesture && !gesture.moved && !gesture.multi && event.type !== 'pointercancel') {
          if (gesture.marker) {
            if (gesture.marker.dataset.kind === 'target') state.selectedTargetId = gesture.marker.dataset.id;
            mobileRevealTargetId = state.selectedTargetId;
            renderMarkers(); renderSolutions();
          } else handleMapClick({ fromTouch: true, target: els.mapStage, button: 0, clientX: event.clientX, clientY: event.clientY });
        }
        saveState(); gesture = null; lastPair = null;
      } else { lastPair = pair(); }
    }
    els.mapStage.addEventListener('pointerup', end);
    els.mapStage.addEventListener('pointercancel', end);
  }
  function createBlastRings(target, map, damageRadii) {
    if (!damageRadii) return null;
    var rings = document.createElement("div");
    rings.className = "target-rings";
    rings.dataset.targetId = target.id;
    rings.setAttribute("aria-hidden", "true");
    rings.style.left = (target.x * 100) + "%";
    rings.style.top = (target.y * 100) + "%";

    [
      { className: "damage-ring damage-ring-25", radius: damageRadii.twentyFiveDamageRadius },
      { className: "damage-ring damage-ring-100", radius: damageRadii.hundredDamageRadius }
    ].forEach(function (item) {
      var ring = document.createElement("span");
      ring.className = item.className;
      ring.style.width = ((item.radius * 2 / (map.widthKm * 1000)) * els.mapImage.clientWidth) + "px";
      ring.style.height = ((item.radius * 2 / (map.heightKm * 1000)) * els.mapImage.clientHeight) + "px";
      rings.appendChild(ring);
    });
    return rings;
  }
  function renderRange() {
    var weapon = currentWeapon();
    $("minRing").hidden = !(state.gun && weapon.minRange && weapon.modelType !== "distance" && !weapon.shots);
    if (!state.gun || weapon.maxRange == null) {
      els.rangeRing.style.display = "none";
      els.rangeBadge.textContent = weapon.maxRange == null ? "仅测距" : "平地约 " + formatDistance(weapon.maxRange);
      return;
    }
    var map = effectiveMap();
    var widthMeters = map.widthKm * 1000;
    var heightMeters = map.heightKm * 1000;
    var inner = $("minRing");
    inner.style.left = (state.gun.x * 100) + "%";
    inner.style.top = (state.gun.y * 100) + "%";
    inner.style.width = (weapon.minRange * 2 / widthMeters * 100) + "%";
    inner.style.height = (weapon.minRange * 2 / heightMeters * 100) + "%";
    els.rangeRing.style.display = "block";
    els.rangeRing.style.left = (state.gun.x * 100) + "%";
    els.rangeRing.style.top = (state.gun.y * 100) + "%";
    els.rangeRing.style.width = (weapon.maxRange * 2 / widthMeters * 100) + "%";
    els.rangeRing.style.height = (weapon.maxRange * 2 / heightMeters * 100) + "%";
    els.rangeRing.title = weapon.name + " 平地参考范围 " + formatDistance(weapon.maxRange);
    els.rangeBadge.textContent = (weapon.shots || weapon.modelType === "distance" ? "最高档 " : "平地约 ") + formatDistance(weapon.maxRange);
  }

  function renderMarkers() {
    els.markersLayer.innerHTML = "";
    els.blastLayer.innerHTML = "";
    var map = effectiveMap();
    var damageRadii = MortarCalc.getDamageRadii(currentWeapon().id);
    if (state.gun) {
      var gun = document.createElement("button"); gun.type = "button"; gun.className = "marker gun"; gun.dataset.kind = "gun"; gun.dataset.label = "G";
      gun.setAttribute("aria-label", "炮位，拖动可调整位置"); gun.title = "炮位 · 拖动调整";
      positionMarker(gun, state.gun);
      gun.innerHTML = "<span class=\"marker-glyph\"></span>"; els.markersLayer.appendChild(gun); bindDrag(gun, state.gun, "gun");
    }
    state.targets.forEach(function (target) {
      var result = state.gun && compute(target);
      var reachable = result && !result.outOfRange;
      var reachText = !result ? "等待炮位" : result.reason || (result.reference ? "仅供参考" : "射程内");
      var rings = createBlastRings(target, map, damageRadii);
      if (rings) els.blastLayer.appendChild(rings);
      var marker = document.createElement("button"); marker.type = "button";
      marker.className = "marker target" + (target.id === state.selectedTargetId ? " selected" : "") + (reachable ? "" : " out-of-range");
      marker.dataset.kind = "target"; marker.dataset.id = marker.dataset.label = target.id;
      marker.setAttribute("aria-label", "目标 " + target.id + "，" + reachText + (damageRadii ? "，100 伤害半径 " + formatRadius(damageRadii.hundredDamageRadius) + "，25 伤害半径 " + formatRadius(damageRadii.twentyFiveDamageRadius) : ""));
      marker.title = "目标 " + target.id + " · " + reachText + (damageRadii ? " · 100 伤害 " + formatRadius(damageRadii.hundredDamageRadius) + " · 25 伤害 " + formatRadius(damageRadii.twentyFiveDamageRadius) : "");
      positionMarker(marker, target);
      marker.innerHTML = "<span class=\"marker-glyph\"></span>";
      marker.addEventListener("click", function (event) { event.stopPropagation(); state.selectedTargetId = target.id; mobileRevealTargetId = target.id; renderMarkers(); renderSolutions(); saveState(); });
      els.markersLayer.appendChild(marker); bindDrag(marker, target, "target", rings);
    });
  }

  function bindDrag(marker, point, kind, overlay) {
    marker.addEventListener("pointerdown", function (event) {
      if (event.pointerType === 'touch' || event.shiftKey || event.button !== 0) return;
      event.stopPropagation(); event.preventDefault(); snapshot();
      function move(e) { var position = mapPointAt(e.clientX, e.clientY); point.x = position.x; point.y = position.y; positionMarker(marker, point); if (kind === "target") { state.selectedTargetId = marker.dataset.id; marker.classList.toggle("out-of-range", compute(point).outOfRange); if (overlay) { overlay.style.left = (point.x * 100) + "%"; overlay.style.top = (point.y * 100) + "%"; } } else renderRange(); renderSolutions(); }
      function up() { window.removeEventListener("pointermove", move); saveState(); renderMarkers(); }
      window.addEventListener("pointermove", move); window.addEventListener("pointerup", up, { once: true });
    });
  }

  function effectiveMap() { var map = currentMap(); var saved = state.mapScales && state.mapScales[state.mapId]; return Object.assign({}, map, saved || {}); }
  function updateMapScale() {
    var width = Number($("mapWidth").value); var height = Number($("mapHeight").value);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 0.1 || height < 0.1 || width > 100 || height > 100) { render(); return; }
    snapshot(); state.mapScales = state.mapScales || {}; state.mapScales[state.mapId] = { widthKm: width, heightKm: height }; render();
  }
  function compute(target) {
    var map = effectiveMap();
    function sampled(point) {
      return { x: point.x, y: point.y, elevation: (Number(point.elevation) || 0) + (terrain.sample ? terrain.sample(point) : 0) };
    }
    return MortarCalc.computeSolution(sampled(state.gun), sampled(target), {
      mapId: state.mapId, weaponId: state.weaponId, arc: state.arc, mapWidthKm: map.widthKm, mapHeightKm: map.heightKm
    });
  }

  function actionButton(label, icon, onClick) {
    var button = node("button", "card-icon-btn");
    button.type = "button";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.innerHTML = '<i data-lucide="' + icon + '"></i>';
    button.addEventListener("click", function (event) { event.stopPropagation(); onClick(); });
    return button;
  }

  function solutionRow(target, solution, mobile) {
    var selected = target.id === state.selectedTargetId;
    var row = node("article", (mobile ? "mobile-solution-row" : "solution-card") +
      (selected ? " selected" : "") + (solution.reason ? " unreachable" : ""));
    row.dataset.targetId = target.id;
    var head = node("div", mobile ? "mobile-solution-head" : "solution-card-head");
    var label = node("div", mobile ? "mobile-target-label" : "target-label");
    label.append(node("span", "target-badge", target.id), document.createTextNode("目标 " + target.id));
    var actions = node("div", "card-actions");
    var copy = actionButton("复制目标 " + target.id + " 射击口令", "copy", function () {
      copyText(formatCall(target, solution));
    });
    var remove = actionButton("删除目标 " + target.id, "x", function () {
      state.selectedTargetId = target.id; deleteSelected();
    });
    actions.append(copy, remove);
    head.append(label, node("strong", mobile ? "mobile-distance" : "target-distance", formatDistance(solution.rangeMeters)), actions);
    row.appendChild(head);

    var main = node("div", "solution-main");
    var facing = solution.facingLabel ? solution.facingDeg : solution.bearingDeg;
    addMetric(main, solution.facingLabel || "方位角", solution.reason === "炮位与目标重合" ? "—" : facing.toFixed(1) + "°");
    addMetric(main, solution.sightLabel, solution.sightText);
    row.appendChild(main);
    var message = solution.reason || solution.note;
    if (message) row.appendChild(node("div", "solution-warning", message));

    var secondary = node("div", "solution-secondary");
    addMetric(secondary, "飞行时间", solution.flightTimeSeconds == null ? "—" : solution.flightTimeSeconds + " s");
    addMetric(secondary, "目标高差", (solution.deltaHeightMeters > 0 ? "+" : "") + solution.deltaHeightMeters + " m");
    var height = node("label", mobile ? "mobile-target-height" : "target-height", terrain.sample ? "离地" : "高度");
    var input = node("input", "target-elevation");
    input.type = "number"; input.step = "0.1"; input.value = target.elevation || 0;
    input.setAttribute("aria-label", "目标 " + target.id + (terrain.sample ? " 离地修正（米）" : " 高度（米）"));
    height.append(input, document.createTextNode("m"));
    height.addEventListener("click", function (event) { event.stopPropagation(); });
    input.addEventListener("change", function () {
      snapshot(); target.elevation = this.valueAsNumber || 0; saveState(); renderMarkers(); renderSolutions();
    });
    secondary.appendChild(height);
    row.appendChild(secondary);
    if (!mobile) {
      var radii = MortarCalc.getDamageRadii(solution.weapon.id);
      if (radii) {
        var blast = node("div", "blast-metrics");
        addMetric(blast, "100 伤害半径", formatRadius(radii.hundredDamageRadius));
        addMetric(blast, "25 伤害半径", formatRadius(radii.twentyFiveDamageRadius));
        row.appendChild(blast);
      }
    }
    row.addEventListener("click", function () {
      state.selectedTargetId = target.id; renderMarkers(); renderSolutions(); saveState();
    });
    return row;
  }

  function renderSolutions() {
    var hasTargets = !!state.gun && state.targets.length > 0;
    var meta = currentWeapon().shortName + (currentWeapon().status === "table" ? " 旧射表" : "") + " · " + terrainLabel();
    $("solutionMeta").textContent = $("mobileSolutionMeta").textContent = meta;
    $("solutionCount").textContent = $("mobileSolutionCount").textContent = pad2(state.targets.length);
    $("copySalvoBtn").disabled = $("mobileCopySalvoBtn").disabled = !hasTargets;
    els.emptyState.style.display = hasTargets ? "none" : "flex";
    els.mobileSolutionsEmpty.style.display = hasTargets ? "none" : "block";
    $("emptyTitle").textContent = els.mobileSolutionsEmpty.textContent = state.gun ? "点击地图添加目标" : "先在地图上放置炮位";
    els.emptyState.querySelector("small").hidden = !!state.gun;
    var scroll = els.mobileSolutionsList.scrollTop;
    els.solutionsList.replaceChildren();
    els.mobileSolutionsList.replaceChildren();
    var current = null, max = null;
    if (hasTargets) state.targets.forEach(function (target) {
      var solution = compute(target);
      if (target.id === state.selectedTargetId) current = solution.rangeMeters;
      max = Math.max(max, solution.rangeMeters);
      els.solutionsList.appendChild(solutionRow(target, solution, false));
      els.mobileSolutionsList.appendChild(solutionRow(target, solution, true));
    });
    $("totalDistance").textContent = formatDistance(current);
    $("maxDistance").textContent = formatDistance(max);
    updateStatus();
    if (window.lucide) window.lucide.createIcons();
    els.mobileSolutionsList.scrollTop = scroll;
    if (mobileRevealTargetId) {
      var list = window.matchMedia("(max-width: 860px)").matches ? els.mobileSolutionsList : els.solutionsList;
      var row = list.querySelector('[data-target-id="' + mobileRevealTargetId + '"]');
      if (row) row.scrollIntoView({ block: "nearest" });
      mobileRevealTargetId = null;
    }
  }

  function formatCall(target, solution) {
    var text = MortarCalc.formatCall(target.id, solution);
    if (solution.reachable && terrain.status !== "ready") text += " · " + terrainLabel();
    return text;
  }
  function copySalvo() {
    if (!state.gun || !state.targets.length) return;
    copyText(state.targets.map(function (target) { return formatCall(target, compute(target)); }).join("\n"));
  }
  var copyTimer;
  function copyText(text) {
    Platform.copyText(text).then(function () {
      $("statusText").textContent = "已复制到剪贴板";
      clearTimeout(copyTimer); copyTimer = setTimeout(updateStatus, 1800);
    }).catch(function () { window.alert("复制失败，请重试。"); });
  }

  function formatGrid(point) { return MortarCalc.formatGrid(point, effectiveMap()); }
  function updateStatus() {
    var target = state.targets.find(function (t) { return t.id === state.selectedTargetId; });
    var mode = state.mode === "gun" ? "放置炮位" : "添加目标";
    $("gunCoord").textContent = state.gun ? "炮位 " + formatGrid(state.gun) : "炮位 —";
    $("targetCoord").textContent = target ? "目标 " + target.id + " " + formatGrid(target) : "目标 —";
    $("statusText").textContent = mode + " / " + currentMap().name + " / " + terrainLabel();
    $("coordReadout").textContent = target ? $("targetCoord").textContent : $("gunCoord").textContent;
    $("gridPlace").textContent = state.mode === "gun" ? "设炮位" : "加目标";
    $("mapInstruction").textContent = !state.gun ? "点击放置炮位，再点目标" :
      (state.mode === "gun" ? "点击移动炮位" : "点击添加目标，拖动标记微调");
  }

  function importMap(event) { var file = event.target.files && event.target.files[0]; if (!file) return; var reader = new FileReader(); reader.onload = function () { state.image = reader.result; state.imageUrl = null; render(); }; reader.readAsDataURL(file); event.target.value = ""; }
  function loadMapUrl() {
    var value = $("mapUrlInput").value.trim();
    if (!value) { state.imageUrl = null; state.image = null; render(); return; }
    try {
      var url = new URL(value, window.location.href);
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("unsupported scheme");
      var probe = new Image();
      probe.onload = function () { snapshot(); state.image = null; state.imageUrl = url.href; render(); };
      probe.onerror = function () { window.alert("地图图片加载失败。请检查地址，并确认链接直接指向图片文件。"); };
      probe.src = url.href;
    } catch (e) {
      window.alert("请输入可访问的 http(s) 地图图片地址。");
    }
  }
  function exportPlan() { var payload = { version: 2, autoHeight: state.autoHeight, arc: state.arc, exportedAt: new Date().toISOString(), app: "SQD / FIRE CONTROL", mapId: state.mapId, layer: state.layer, weaponId: state.weaponId, gunElevation: state.gunElevation, mapScales: state.mapScales || {}, imageUrl: state.imageUrl || null, gun: state.gun, targets: state.targets }; Platform.savePlan(JSON.stringify(payload, null, 2)).catch(function () { window.alert('导出失败，请重试。'); }); }
  function importPlan(event) {
    var file = event.target.files && event.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var plan = JSON.parse(reader.result);
        var validPoint = function (point) { return point && Number.isFinite(Number(point.x)) && Number.isFinite(Number(point.y)) && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1; };
        var weaponId = MortarCalc.normalizeWeaponId(plan && plan.weaponId);
        if (!plan || MortarCalc.findMap(plan.mapId).id !== plan.mapId || MortarCalc.findWeapon(weaponId).id !== weaponId || !Array.isArray(plan.targets) || plan.targets.length > 26 || !plan.targets.every(function (target) { return target && /^[A-Z]$/.test(target.id) && validPoint(target); }) || (plan.gun && !validPoint(plan.gun))) throw new Error("Invalid plan");
        if (new Set(plan.targets.map(function (target) { return target.id; })).size !== plan.targets.length) throw new Error("Duplicate target IDs");
        snapshot(); state.mapId = plan.mapId; state.layer = ["basemap", "topomap", "terrainmap"].indexOf(plan.layer) >= 0 ? plan.layer : "basemap"; state.weaponId = weaponId; state.gunElevation = Number(plan.gunElevation) || 0;
        state.zoom = 1; state.panX = 0; state.panY = 0;
        state.mapScales = {};
        MortarCalc.maps.forEach(function (map) { var scale = plan.mapScales && plan.mapScales[map.id]; if (scale && Number(scale.widthKm) > 0 && Number(scale.widthKm) <= 100 && Number(scale.heightKm) > 0 && Number(scale.heightKm) <= 100) state.mapScales[map.id] = { widthKm: Number(scale.widthKm), heightKm: Number(scale.heightKm) }; });
        state.autoHeight = plan.version >= 2 && plan.autoHeight === true;
        state.arc = validArc(plan.arc);
        state.gun = plan.gun ? { x: +plan.gun.x, y: +plan.gun.y, elevation: state.gunElevation } : null;
        state.mode = state.gun ? "target" : "gun";
        state.targets = plan.targets.map(function (point) {
          return { id: point.id, x: +point.x, y: +point.y, elevation: Number(point.elevation) || 0 };
        });
        state.selectedTargetId = state.targets.length ? state.targets[0].id : null;
        state.image = null;
        state.imageUrl = typeof plan.imageUrl === "string" && /^https?:\/\//i.test(plan.imageUrl) ? plan.imageUrl : null;
        render();
      } catch (e) { window.alert("无法读取此火力计划文件。"); }
    };
    reader.readAsText(file); event.target.value = "";
  }
  function clearMarkers() {
    $("gridInput").value = "";
    $("gridHelp").textContent = "定位到格子中心，小键盘 7 在左上角。";
    state.gun = null; state.gunElevation = 0; state.targets = []; state.selectedTargetId = null; state.mode = "gun";
  }
  function resetPlan() { snapshot(); clearMarkers(); state.image = null; state.imageUrl = null; render(); }
  document.addEventListener("DOMContentLoaded", init);
})();
