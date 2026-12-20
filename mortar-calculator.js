/*
 * Squad game data and sight readings. Coordinates are fractions of the map
 * bounds, from the northwest corner. See THIRD-PARTY-NOTICES.txt for sources.
 */
(function (global) {
  "use strict";

  var GAME_GRAVITY = 9.78;
  var TABLE_GRAVITY = 9.8;
  var MILS_PER_TURN = 6400;

  var SQUADCALC_API = "https://squadcalc.app/api";
  // SquadCalc 0a9453c30ea9196cff61b02aedc16629663d547b, src/data/maps.js.
  // id, display name, SDK width/height (km), asset slug, group, PNG height scale (m).
  var maps = [
    ["al-basrah", "Al Basrah", 4, 4, "albasrah", "official", 0.087813952],
    ["anvil", "Anvil", 3.06, 3.06, "anvil", "official", 0.226426712],
    ["black-coast", "Black Coast", 4.598, 4.599, "blackcoast", "official", 0.358381824],
    ["chora", "Chora", 4.064, 4.064, "chora", "official", 0.982942589],
    ["fallujah", "Fallujah", 3.005, 3.005, "fallujah", "official", 0.14797459],
    ["fools-road", "Fool's Road", 1.774, 1.774, "foolsroad", "official", 0.20168671],
    ["goose-bay", "Goose Bay", 4.031, 4.031, "goosebay", "official", 0.274412178],
    ["gorodok", "Gorodok", 4.064, 4.064, "gorodok", "official", 0.173697718],
    ["harju", "Harju", 4.032, 4.032, "harju", "official", 0.229927482],
    ["jensen-s-range", "Jensen's Range", 4.008, 4.008, "jensen", "official", 0.185722727],
    ["kamdesh-highlands", "Kamdesh Highlands", 4.032, 4.032, "kamdesh", "official", 0.387570609],
    ["kohat-toi-river-valley", "Kohat Toi River Valley", 4.617, 4.617, "kohat", "official", 0.750167993],
    ["kokan", "Kokan", 2.496, 2.496, "kokan", "official", 0.174065564],
    ["lashkar-valley", "Lashkar Valley", 4.334, 4.334, "lashkar", "official", 0.321048558],
    ["logar-valley", "Logar Valley", 1.761, 1.761, "logar", "official", 0.248098348],
    ["manic-5", "Manic-5", 4.031, 4.031, "manicouagan", "official", 0.403959641],
    ["mestia", "Mestia", 2.4, 2.4, "mestia", "official", 0.493831859],
    ["mutaha", "Mutaha", 2.755, 2.755, "mutaha", "official", 0.112586966],
    ["narva", "Narva", 2.8, 2.8, "narva", "official", 0.205154741],
    ["oskil-river", "Oskil River", 3.4, 3.4, "oskilriver", "official", 0.174550165],
    ["pacific-proving-grounds", "Pacific Proving Grounds", 4.032, 4.032, "pacific", "official", 0.317704444],
    ["sanxian-islands", "Sanxian Islands", 4.6, 4.6, "sanxian", "official", 0.233953671],
    ["skorpo", "Skorpo", 6.849, 6.869, "skorpo", "official", 2.086916336],
    ["sumari-bala", "Sumari Bala", 1.3, 1.3, "sumari", "official", 0.267739565],
    ["tallil-outskirts", "Tallil Outskirts", 4.68, 4.68, "tallil", "official", 0.152035884],
    ["yehorivka", "Yehorivka", 6.35, 6.35, "yehorivka", "official", 0.485970247],
    ["hrodna-border", "Hrodna Border", 4.032, 4.032, "MODS/SPM/hrodna", "SuperMod", 0.485617783],
    ["chornivsk", "Chornivsk", 3.184, 3.184, "MODS/SPM/chornivsk", "SuperMod", 0.124958144],
    ["al-basrah-legacy", "Al Basrah Legacy", 3.04, 3.04, "MODS/SD/albasrah_legacy", "Steel Division", 0.084748958],
    ["bespin", "Bespin", 4.06384, 4.06384, "MODS/GC/bespin", "Galactic Contention", 4.947832833],
    ["coruscant", "Coruscant", 4, 4, "MODS/GC/coruscant", "Galactic Contention", 12.178692268],
    ["corvette", "Corvette", 0.15955, 0.15955, "MODS/GC/corvette", "Galactic Contention", 0.015758521],
    ["felucia", "Felucia", 2.66663, 2.6667, "MODS/GC/felucia", "Galactic Contention", 0.667760064],
    ["galban", "Galban", 3.56996, 3.56988, "MODS/GC/galban", "Galactic Contention", 4.036845955],
    ["geonosis", "Geonosis", 4.03137, 4.03137, "MODS/GC/geonosis", "Galactic Contention", 7.295198568],
    ["kashyyyk", "Kashyyyk", 3.99999, 3.99998, "MODS/GC/kashyyyk", "Galactic Contention", 0.368167],
    ["kavado", "Kavado", 3.12445, 3.12445, "MODS/GC/kavado", "Galactic Contention", 1.536714457],
    ["mallidon", "Mallidon", 2, 2, "MODS/GC/mallidon", "Galactic Contention", 0.754785829],
    ["miniosis", "Miniosis", 2.04, 2.04, "MODS/GC/miniosis", "Galactic Contention", 0.891445085],
    ["morak", "Morak", 6.5, 6.5, "MODS/GC/morak", "Galactic Contention", 2.244150079],
    ["morak-legacy", "Morak Legacy", 4.20494, 4.6037, "MODS/GC/moraklegacy", "Galactic Contention", 1.821209448],
    ["mygeeto", "Mygeeto", 4, 4, "MODS/GC/mygeeto", "Galactic Contention", 7.458831189],
    ["naboo-plains", "Naboo Plains", 3.93696, 3.93696, "MODS/GC/nabooplains", "Galactic Contention", 0.355040546],
    ["orto-plutonia", "Orto Plutonia", 4, 4, "MODS/GC/ortoplutonia", "Galactic Contention", 1.211747024],
    ["rhenvar", "Rhen Var", 8.13345, 8.13345, "MODS/GC/rhenvar", "Galactic Contention", 1.200851022],
    ["ryloth", "Ryloth", 1.24, 1.24, "MODS/GC/ryloth", "Galactic Contention", null],
    ["sesid", "Sesid", 3.76, 3.76, "MODS/GC/sesid", "Galactic Contention", 0.819146736],
    ["sesid-equator", "Sesid Equator", 4.8, 4.8, "MODS/GC/sesidequator", "Galactic Contention", 1.794266345],
    ["sullust", "Sullust", 2.15833, 2.15833, "MODS/GC/sullust", "Galactic Contention", 7.976126518],
    ["tatooine", "Tatooine", 3.546, 3.546, "MODS/GC/tatooine", "Galactic Contention", 1.187478002],
    ["umbara", "Umbara", 1.6, 1.6, "MODS/GC/umbara", "Galactic Contention", 0.210430224],
    ["venator-assault", "Venator Assault", 0.8, 0.8, "MODS/GC/venator", "Galactic Contention", 0.545954917],
    ["venator-assault-2", "Venator Assault 2", 1.5, 1.5, "MODS/GC/venator2", "Galactic Contention", 0.545954917],
    ["yavin-4", "Yavin 4", 2.52004, 2.52004, "MODS/GC/yavin4", "Galactic Contention", 0.721582271]
  ].map(function (item) {
    var mapURL = "/img/maps/" + item[4] + "/";
    return {
      id: item[0], name: item[1], widthKm: item[2], heightKm: item[3],
      mapURL: mapURL, mapSlug: item[4], category: item[5],
      widthMeters: item[2] * 1000, heightMeters: item[3] * 1000,
      gridSizeMeters: 300,
      singleLayer: item[5] === "Galactic Contention",
      heightScale: item[6],
      heightmapUrl: item[6] === null ? null : SQUADCALC_API + mapURL + "heightmap.png",
      basemapUrl: SQUADCALC_API + mapURL + "basemap.webp",
      localBasemapUrl: "./map-assets/" + item[0] + ".webp",
      dataStatus: "squadcalc-sdk-bounds",
      verified: true,
      source: "SquadCalc map configuration and basemap asset"
    };
  });

  var SQUADCALC_REVISION = "0a9453c30ea9196cff61b02aedc16629663d547b";
  var commonMortarTable = [
    [100, 1536], [150, 1519], [200, 1502], [250, 1485], [300, 1467],
    [350, 1450], [400, 1432], [450, 1415], [500, 1397], [550, 1378],
    [600, 1360], [650, 1341], [700, 1322], [750, 1302], [800, 1282],
    [850, 1262], [900, 1241], [950, 1219], [1000, 1196], [1050, 1172],
    [1100, 1147], [1150, 1121], [1200, 1092], [1250, 1062], [1300, 1027],
    [1350, 988], [1400, 939]
  ];
  var mortarTables = [
    { id: "mortar-table-squ", name: "SQU · 旧版迫击炮射表", shortName: "SQU", group: "历史射表 · SquadMC", table: [[50, 1579], [100, 1558], [150, 1538], [200, 1517], [250, 1496], [300, 1475], [350, 1453], [400, 1431], [450, 1409], [500, 1387], [550, 1364], [600, 1341], [650, 1317], [700, 1292], [750, 1267], [800, 1240], [850, 1212], [900, 1183], [950, 1152], [1000, 1118], [1050, 1081], [1100, 1039], [1150, 988], [1200, 918], [1250, 800]] },
    { id: "mortar-table-ger", name: "德国迫击炮射表（GER）", shortName: "GER", group: "历史射表 · SquadMC", table: commonMortarTable },
    { id: "mortar-table-br3", name: "英军 3 英寸迫击炮射表（BR3）", shortName: "BR3", group: "历史射表 · SquadMC", table: commonMortarTable },
    { id: "mortar-table-br4", name: "英军 4 英寸迫击炮射表（BR4）", shortName: "BR4", group: "历史射表 · SquadMC", table: [[200, 1535], [300, 1517], [400, 1500], [500, 1482], [600, 1464], [700, 1446], [800, 1428], [900, 1409], [1000, 1391], [1100, 1372], [1200, 1353], [1300, 1333], [1400, 1313], [1500, 1293], [1600, 1272], [1700, 1250], [1800, 1228], [1900, 1205], [2000, 1181], [2100, 1155], [2200, 1128], [2300, 1100], [2400, 1069], [2500, 1034]] },
    { id: "mortar-table-us6", name: "美军 60mm 迫击炮射表（US6）", shortName: "US6", group: "历史射表 · SquadMC", table: commonMortarTable }
  ].map(function (item) {
    var first = item.table[0];
    var last = item.table[item.table.length - 1];
    return {
      id: item.id, name: item.name, shortName: item.shortName, group: item.group,
      modelType: "range-table", unit: "mil", angleType: "high", rangeTable: item.table, minRange: first[0], maxRange: last[0],
      source: "SquadMC community mortar table", status: "table"
    };
  });

  function modelWeapon(id, name, shortName, group, values) {
    return Object.assign({
      id: id, name: name, shortName: shortName, group: group,
      modelType: "ballistic", unit: "deg", gravityScale: 1, minElevation: [-45, 135],
      angleType: "low", angleOffset: 0, heightOffset: 0,
      minRange: 0, projectileLifespan: 100,
      source: "SquadCalc@" + SQUADCALC_REVISION, status: "community-model"
    }, values);
  }

  var fixedMortar = {
    unit: "mil", muzzleVelocity: 110, minRange: 51, minElevation: [45, 88.875],
    angleType: "high", heightOffset: 1
  };
  var rocketPod = {
    muzzleVelocity: 300, deceleration: 50, decelerationTime: 2, gravityScale: 2,
    projectileLifespan: 20
  };
  var carrier = {
    muzzleVelocity: 142, minRange: 340, minElevation: [-45, 85.3],
    angleType: "high", heightOffset: 3
  };
  var weapons = [
    modelWeapon("mortar", "阵地迫击炮 · M252 / 2B14", "阵地迫击炮", "原版 · 阵地", fixedMortar),
    modelWeapon("mortar-smoke", "阵地迫击炮 · 烟雾弹（估算）", "阵地迫击炮烟雾", "原版 · 阵地",
      Object.assign({}, fixedMortar, { shell: "smoke", status: "shared-model" })),
    modelWeapon("ub32", "UB-32 火箭巢", "UB-32", "原版 · 阵地", Object.assign({}, rocketPod, {
      minElevation: [-25, 35], heightOffset: 1
    })),
    modelWeapon("hell-cannon", "地狱火炮 · Hell Cannon", "地狱火炮", "原版 · 阵地", {
      muzzleVelocity: 95, minElevation: [10, 90], angleType: "high", heightOffset: 1.5, dualArc: true
    }),
    modelWeapon("tech-mortar", "皮卡迫击炮 · Technical", "皮卡迫击炮", "原版 · 载具", {
      muzzleVelocity: 110, minRange: 51, angleType: "high", heightOffset: 2.5, angleOffset: 5
    }),
    modelWeapon("tech-ub32", "皮卡 UB-32", "皮卡 UB-32", "原版 · 载具",
      Object.assign({}, rocketPod, { heightOffset: 2.5 })),
    modelWeapon("bm21", "BM-21 冰雹火箭炮", "BM-21", "原版 · 载具", {
      muzzleVelocity: 200, gravityScale: 2, heightOffset: 3, dualArc: true
    }),
    modelWeapon("btr4-ags", "BTR-4 · AGS", "BTR-4 AGS", "原版 · 载具", {
      unit: "degMin", muzzleVelocity: 190, heightOffset: 3.4, angleOffset: 0.73459689, projectileLifespan: 20
    }),
    modelWeapon("mk19", "Mk19 · 遥控武器站 RWS", "Mk19 RWS", "原版 · 载具", {
      muzzleVelocity: 230, minRange: 10, minElevation: [-45, 85.3],
      heightOffset: 4, angleOffset: 0.984, projectileLifespan: 20
    }),
    modelWeapon("m1064-impact", "M121 触发 · M1064A3 / M113A3", "M121 触发", "原版 · 载具",
      Object.assign({}, carrier, { shell: "impact" })),
    modelWeapon("m1064-near-surface", "M121 近炸 · M1064A3 / M113A3", "M121 近炸", "原版 · 载具",
      Object.assign({}, carrier, { shell: "nearSurface" })),
    modelWeapon("m1064-smoke", "M121 白烟 · M929（估算）", "M121 白烟", "原版 · 载具",
      Object.assign({}, carrier, { shell: "smoke", status: "shared-model" })),
    modelWeapon("mortar-gc", "Galactic Contention Mortar", "GC Mortar", "Galactic Contention 模组",
      Object.assign({}, fixedMortar, { mod: "Galactic Contention" })),
    modelWeapon("mo120-short", "MO120RTF1 · Short", "MO120 Short", "SuperMod 曲射武器", {
      muzzleVelocity: 110, minRange: 0, minElevation: [45, 85.3],
      unit: "mil", angleType: "high", heightOffset: 3, mod: "SuperMod", shell: "MO-SHORT"
    }),
    modelWeapon("mo120-medium", "MO120RTF1 · Medium", "MO120 Medium", "SuperMod 曲射武器", {
      muzzleVelocity: 143.5, minRange: 0, minElevation: [45, 85.3],
      unit: "mil", angleType: "high", heightOffset: 3, mod: "SuperMod", shell: "MO-MEDIUM"
    }),
    modelWeapon("mo120-long", "MO120RTF1 · Long", "MO120 Long", "SuperMod 曲射武器", {
      muzzleVelocity: 171.5, minRange: 0, minElevation: [45, 85.3],
      unit: "mil", angleType: "high", heightOffset: 3, mod: "SuperMod", shell: "MO-LONG"
    }),
    modelWeapon("type-63", "Type 63 Rocket Launcher", "Type 63", "SuperMod 曲射武器", {
      muzzleVelocity: 300, minRange: 0.5, gravityScale: 2, minElevation: [-20, 55], dualArc: true,
      heightOffset: 3, mod: "SuperMod"
    }),
    modelWeapon("pzl07", "PZL-07", "PZL-07", "Infinite Warfare 模组", {
      muzzleVelocity: 140, minElevation: [-90, 90], heightOffset: 2,
      mod: "Infinite Warfare", dualArc: true, shell: "High-Explosive"
    }),
    modelWeapon("pzl07-airburst", "PZL-07 · Air-Burst", "PZL-07 AB", "Infinite Warfare 模组", {
      muzzleVelocity: 140, minElevation: [-90, 90], heightOffset: 2,
      mod: "Infinite Warfare", dualArc: true, shell: "Air-Burst"
    }),
    modelWeapon("m109", "M109", "M109", "Steel Division 模组", {
      muzzleVelocity: 225, gravityScale: 2, heightOffset: 2.206, angleOffset: -0.01,
      mod: "Steel Division", dualArc: true
    }),
    modelWeapon("m777", "M777", "M777", "Steel Division 模组", {
      muzzleVelocity: 200, gravityScale: 2, minRange: 700,
      minElevation: [15, 80], heightOffset: 4, mod: "Steel Division", dualArc: true
    }),
    modelWeapon("t62-dump-truck", "T62 Dump Truck", "T62 Truck", "Steel Division 模组", {
      muzzleVelocity: 210, gravityScale: 2, heightOffset: 3, mod: "Steel Division", dualArc: true
    }),
    modelWeapon("himars", "HIMARS", "HIMARS", "Steel Division 模组", {
      muzzleVelocity: 250, gravityScale: 2, minElevation: [-3, 84.7],
      heightOffset: 3, mod: "Steel Division", dualArc: true
    }),
    modelWeapon("tos-1a", "TOS-1A", "TOS-1A", "Steel Division 模组", {
      muzzleVelocity: 100, minElevation: [0, 80], heightOffset: 3,
      mod: "Steel Division", dualArc: true
    }),
    modelWeapon("ural-hellcannon", "Ural Hell Cannon", "Ural Hell Cannon", "Steel Division 模组", {
      muzzleVelocity: 180, gravityScale: 2, minElevation: [10, 85],
      angleType: "high", heightOffset: 3, mod: "Steel Division", dualArc: true
    }),
    modelWeapon("scud", "SCUD", "SCUD", "Steel Division 模组", {
      muzzleVelocity: 150, minRange: 100, minElevation: [10, 90],
      heightOffset: 3, projectileLifespan: 120, mod: "Steel Division", dualArc: true
    }),
    modelWeapon("shahed-136", "Shahed-136", "Shahed-136", "Steel Division 模组", {
      muzzleVelocity: 120, minRange: 100, minElevation: [0, 60], heightOffset: 3,
      projectileLifespan: 60, mod: "Steel Division", dualArc: true
    }),
    modelWeapon("mtlb-fab500", "MT-LB · FAB-500", "MT-LB FAB-500", "Squad AdminTools 模组", {
      muzzleVelocity: 95, minRange: 75, minElevation: [-45, 85.3], heightOffset: 3,
      mod: "SquadAdminTools", dualArc: true
    })
  ].concat(mortarTables);

  // Squad Academy, Jensen's Range. Discrete controls, no interpolation.
  // [flat landing distance, sight setting in metres, facing offset, seconds, optional alternate sight]
  var academy = "https://squadacademy.me/roles/grenadier-ranging/";
  [
    ["GP-25", "AFU / VDV / RGF / IMF / MEI", [[100,100,0,15], [100,300,180,15], [150,50,0,15], [170,400,180,15], [215,500,180,15], [375,200,180,5,"high"], [475,300,180,7,"high"]]],
    ["M203", "USA / USMC / CAF", [[105,100,0,15], [145,150,180,15], [150,50,0,15], [205,200,180,15], [275,250,180,15]]],
    ["M320", "USA / USMC / WPMC", [[105,100,0,15], [130,200,180,15], [150,50,0,15], [225,250,180,15], [300,300,180,15], [400,350,180,15]]],
    ["L123A2", "BAF", [[155,50,0,15], [190,100,180,15], [300,150,180,15], [415,200,180,15], [485,250,180,15], [545,300,180,15], [575,350,180,15]]],
    ["SL40", "ADF", [[50,150,0,15], [100,100,0,15], [130,200,180,15], [150,50,0,15], [265,250,180,15], [410,300,180,15], [520,350,180,15], [585,400,180,15]]],
    ["MKE MGL", "TLF / WPMC / USMC", [[5,250,180,15], [15,200,180,15], [40,150,0,15], [80,300,180,15], [100,100,0,15], [140,50,0,15], [175,350,180,15], [275,400,180,15]]],
    ["AK-40GL", "TLF", [[65,100,0,15], [115,50,0,15], [130,200,180,15], [275,300,180,15], [500,400,180,11]]],
    ["HK79", "GFI", [[45,150,0,15], [100,100,0,15], [125,200,180,15], [150,50,0,15], [185,250,180,15], [250,300,180,15], [305,350,180,15]]],
    ["QLG-10", "PLA / PLAAGF / PLANMC", [[115,100,0,15], [150,50,0,15], [365,150,180,15], [410,400,180,5], [565,300,180,10], [565,200,180,12]]],
    ["Energa", "IMF", [[130,80,0,15], [145,60,0,15], [165,40,0,15]]]
  ].forEach(function (entry) {
    var shots = entry[2];
    weapons.push({
      id: entry[0].toLowerCase().replace(/ /g, "-"), name: (entry[0] === "MKE MGL" ? "MKE MGL / M32" : entry[0]) + " · " + entry[1],
      shortName: entry[0], group: "原版 · 榴弹曲射（仰至上限）",
      modelType: "sight-table", unit: "m", shots: shots,
      minRange: shots[0][0], maxRange: shots[shots.length - 1][0], source: academy, status: "flat-table"
    });
  });

  // These sights lack a calibrated indirect-fire model. Keep them separate
  // from the vehicle-specific BTR-4 / Mk19 RWS optics and their offsets.
  [
    ["qlz87-iron", "QLZ-87 机瞄", "直瞄归零", 1300],
    ["qlz87", "QLZ-87 3× / 车载", "按镜内分划对照"],
    ["ags17", "AGS-17 阵地 / 皮卡", "按游戏瞄具对照"],
    ["ags30", "BMP-2M · AGS-30", "按游戏瞄具对照"],
    ["mk19-open", "Mk19 非遥控版", "按游戏瞄具对照"],
    ["brdm-ub32", "BRDM-2 / MT-LB · UB-32", "车载角度待校准"]
  ].forEach(function (entry) {
    weapons.push({
      id: entry[0], name: entry[1], shortName: entry[1], group: "原版 · 测距参考（无曲射角）",
      modelType: "distance", unit: "m", minRange: entry[3] ? 100 : 0, maxRange: entry[3] || null,
      hint: entry[2], source: entry[3] ? academy : "Squad", status: "reference"
    });
  });

  // Keep the vanilla group together even on native mobile select menus.
  weapons.sort(function (a, b) {
    function order(weapon) {
      if (weapon.status === "table") return 2;
      return weapon.mod ? 1 : 0;
    }
    return order(a) - order(b);
  });

  function blastProfile(maxDamage, minRadius, maxRadius, distanceFromImpact, falloff, source) {
    return {
      maxDamage: maxDamage,
      radius: [minRadius, maxRadius],
      distanceFromImpact: distanceFromImpact,
      falloff: falloff,
      source: source
    };
  }

  var squadCalcSource = "SquadCalc@" + SQUADCALC_REVISION;
  var mortarBlast = blastProfile(350, 0, 40, 1, 7, squadCalcSource + " Mortar shell");
  var blastProfiles = {
    "mortar": mortarBlast,
    "mortar-table-squ": mortarBlast,
    "mortar-table-ger": mortarBlast,
    "mortar-table-br3": mortarBlast,
    "mortar-table-br4": mortarBlast,
    "mortar-table-us6": mortarBlast,
    "mortar-gc": mortarBlast,
    "ub32": blastProfile(115, 5, 18, 0.2, 1, squadCalcSource),
    "hell-cannon": blastProfile(125, 1, 50, 2, 1, squadCalcSource),
    "tech-mortar": blastProfile(350, 0, 40, 0.5, 7, squadCalcSource),
    "tech-ub32": blastProfile(115, 5, 18, 0.2, 1, squadCalcSource),
    "bm21": blastProfile(140, 1, 35, 2, 1, squadCalcSource),
    "btr4-ags": blastProfile(115, 1, 15, 1, 1, squadCalcSource),
    "mk19": blastProfile(115, 1, 15, 0.08, 1, squadCalcSource),
    "m1064-impact": blastProfile(400, 0, 40, 1, 7, squadCalcSource),
    "m1064-near-surface": blastProfile(100, 10, 60, 10, 1.3, squadCalcSource),
    "mo120-short": blastProfile(500, 2, 60, 1, 7, squadCalcSource),
    "mo120-medium": blastProfile(500, 2, 60, 1, 7, squadCalcSource),
    "mo120-long": blastProfile(500, 2, 60, 1, 7, squadCalcSource),
    "type-63": blastProfile(250, 2, 10, 2, 1, squadCalcSource),
    "pzl07": blastProfile(375, 1.5, 10, 0.5, 3.5, squadCalcSource + " High-Explosive shell"),
    "pzl07-airburst": blastProfile(100, 10, 60, 10, 1.3, squadCalcSource + " Air-Burst shell"),
    "m109": blastProfile(2000, 40, 75, 1, 3.5, squadCalcSource),
    "m777": blastProfile(2000, 40, 75, 1, 3.5, squadCalcSource),
    "t62-dump-truck": blastProfile(400, 20, 40, 1, 1, squadCalcSource),
    "himars": blastProfile(300, 1.5, 50, 3, 1, squadCalcSource),
    "tos-1a": blastProfile(150, 15, 25, 0.2, 1, squadCalcSource),
    "ural-hellcannon": blastProfile(300, 1, 75, 2, 1, squadCalcSource),
    "shahed-136": blastProfile(1000, 5, 25, 2, 1, squadCalcSource),
    "mtlb-fab500": blastProfile(4500, 0.1, 50, 2, 4, squadCalcSource),
    "scud": blastProfile(3000, 5, 50, 2, 1, squadCalcSource)
  };

  weapons.forEach(function (weapon) {
    weapon.blast = blastProfiles[weapon.id] || null;
  });

  var PLAYER_SIZE_METERS = 1.8;

  function calculateDamageRadius(blast, targetDamage) {
    var minRadius = blast.radius[0];
    var maxRadius = blast.radius[1];
    var damageRadius = maxRadius - Math.pow(targetDamage / blast.maxDamage, 1 / blast.falloff) * (maxRadius - minRadius);
    var impactOffset = blast.distanceFromImpact - PLAYER_SIZE_METERS;
    return Math.sqrt(Math.max(0, damageRadius * damageRadius - impactOffset * impactOffset));
  }

  function getDamageRadii(id) {
    var blast = findWeapon(id).blast;
    if (!blast) return null;
    return {
      hundredDamageRadius: calculateDamageRadius(blast, 100),
      twentyFiveDamageRadius: calculateDamageRadius(blast, 25),
      source: blast.source
    };
  }

  function getVelocityAtRange(weapon, range) {
    if (weapon.modelType === "range-table") {
      var tableMils = interpolateTable(weapon.rangeTable, range);
      if (tableMils == null) return null;
      var tableAngle = tableMils * 2 * Math.PI / MILS_PER_TURN;
      return Math.sqrt((TABLE_GRAVITY * range) / Math.sin(2 * tableAngle));
    }
    var velocity = weapon.muzzleVelocity;
    var deceleration = weapon.deceleration || 0;
    var duration = weapon.decelerationTime || 0;
    if (!deceleration || !duration) return velocity;
    var decelerationDistance = velocity * duration - 0.5 * deceleration * duration * duration;
    if (range <= decelerationDistance) {
      // Both segments use mean speed. Mixing terminal and mean speed
      // produced a one-degree discontinuity at the UB-32 transition.
      var endVelocity = Math.sqrt(velocity * velocity - 2 * deceleration * range);
      return (velocity + endVelocity) / 2;
    }
    var finalVelocity = velocity - deceleration * duration;
    var timeAfterDeceleration = (range - decelerationDistance) / finalVelocity;
    return range / (duration + timeAfterDeceleration);
  }

  function interpolateTable(table, range) {
    if (range < table[0][0] || range > table[table.length - 1][0]) return null;
    for (var i = 1; i < table.length; i++) {
      if (range <= table[i][0]) {
        var before = table[i - 1];
        var after = table[i];
        var fraction = (range - before[0]) / (after[0] - before[0]);
        return before[1] + (after[1] - before[1]) * fraction;
      }
    }
    return table[table.length - 1][1];
  }

  function solveElevation(range, deltaHeight, velocity, weapon, arc) {
    if (!(range > 0)) return null;
    var baseGravity = weapon.modelType === "range-table" || weapon.tableGravity ? TABLE_GRAVITY : GAME_GRAVITY;
    var gravity = baseGravity * (weapon.gravityScale || 1);
    var height = deltaHeight - (weapon.heightOffset || 0);
    var v2 = velocity * velocity;
    var discriminant = v2 * v2 - gravity * (gravity * range * range + 2 * height * v2);
    if (discriminant < 0) return null;
    var root = Math.sqrt(discriminant);
    var angleFactor = (arc || weapon.angleType) === "high" ? root : -root;
    var elevation = Math.atan((v2 + angleFactor) / (gravity * range)) * 180 / Math.PI - (weapon.angleOffset || 0);
    return elevation;
  }

  function getTableElevation(range, deltaHeight, weapon) {
    var mils = interpolateTable(weapon.rangeTable, range);
    if (mils == null) return null;
    if (!deltaHeight) return mils * 360 / MILS_PER_TURN;
    var angle = mils * 2 * Math.PI / MILS_PER_TURN;
    var velocitySquared = (TABLE_GRAVITY * range) / Math.sin(2 * angle);
    return solveElevation(range, deltaHeight, Math.sqrt(velocitySquared), {
      gravityScale: 1, heightOffset: 0, angleOffset: 0, angleType: "high", tableGravity: true,
      minElevation: [0, 90]
    });
  }

  function rangeAtAngle(weapon, aimAngle) {
    var angle = (aimAngle + (weapon.angleOffset || 0)) * Math.PI / 180;
    if (angle <= 0 || angle >= Math.PI / 2) return null;
    var gravity = GAME_GRAVITY * (weapon.gravityScale || 1);
    var height = -(weapon.heightOffset || 0);
    var range = weapon.muzzleVelocity * weapon.muzzleVelocity * Math.sin(2 * angle) / gravity;
    for (var i = 0; i < (weapon.deceleration ? 30 : 1); i++) {
      var velocity = getVelocityAtRange(weapon, range);
      var vy = velocity * Math.sin(angle);
      var discriminant = vy * vy - 2 * gravity * height;
      if (discriminant < 0) return null;
      var time = (vy + Math.sqrt(discriminant)) / gravity;
      range = velocity * Math.cos(angle) * time;
    }
    var finalVelocity = getVelocityAtRange(weapon, range);
    var finalVy = finalVelocity * Math.sin(angle);
    var finalTime = (finalVy + Math.sqrt(finalVy * finalVy - 2 * gravity * height)) / gravity;
    if (finalTime > (weapon.projectileLifespan || 100)) return null;
    return range;
  }

  function computeMaxRange(weapon) {
    if (weapon.modelType !== "ballistic") return weapon.maxRange;
    var minAngle = weapon.minElevation[0];
    var maxAngle = weapon.minElevation[1];
    var step = 0.02;
    var maxRange = 0;
    var steps = Math.ceil((maxAngle - minAngle) / step);
    for (var i = 0; i <= steps; i++) {
      var aimAngle = Math.min(maxAngle, minAngle + i * step);
      var range = rangeAtAngle(weapon, aimAngle);
      if (range != null && range > maxRange) maxRange = range;
    }
    return maxRange ? Math.round(maxRange) : null;
  }

  weapons.forEach(function (weapon) { weapon.maxRange = computeMaxRange(weapon); });

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function normalizeAngle(degrees) {
    var result = degrees % 360;
    return result < 0 ? result + 360 : result;
  }

  function round(value, digits) {
    var factor = Math.pow(10, digits || 0);
    var result = Math.round(value * factor) / factor;
    return result === 0 ? 0 : result;
  }

  var legacyWeaponIds = {
    "mortar-60": "mortar-table-us6",
    "mortar-81": "mortar-table-squ",
    "mortar-82": "mortar-table-ger",
    "mortar-120": "mo120-long"
  };

  function normalizeWeaponId(id) { return legacyWeaponIds[id] || id; }

  function findWeapon(id) {
    var resolvedId = normalizeWeaponId(id);
    return weapons.find(function (weapon) { return weapon.id === resolvedId; }) || weapons[0];
  }

  function findMap(id) {
    return maps.find(function (map) { return map.id === id; }) || maps[0];
  }

  // Squad keypads start in the northwest. Each 3×3 subdivision uses
  // numeric keypad order, so 7 is the northwest and 3 is the southeast.
  function formatGrid(point, map) {
    var x = clamp(point.x, 0, 1 - 1e-12) * map.widthKm * 1000;
    var y = clamp(point.y, 0, 1 - 1e-12) * map.heightKm * 1000;
    var column = Math.floor(x / 300) + 1, letters = "";
    while (column > 0) {
      column--;
      letters = String.fromCharCode(65 + column % 26) + letters;
      column = Math.floor(column / 26);
    }
    function keypad(step) { return 7 - Math.floor(y / step) % 3 * 3 + Math.floor(x / step) % 3; }
    return letters + String(Math.floor(y / 300) + 1).padStart(2, "0") + "-" + keypad(100) + "-" + keypad(100 / 3);
  }

  function parseGrid(text, map) {
    var match = /^([A-Z]{1,2})(\d{1,3})((?:-[1-9]){0,4})$/.exec(text.trim().toUpperCase().replace(/\s+/g, "-"));
    if (!match || !Number(match[2])) return null;
    var column = 0;
    for (var letter of match[1]) column = column * 26 + letter.charCodeAt(0) - 64;
    var x = (column - 1) * 300, y = (Number(match[2]) - 1) * 300, size = 300;
    match[3].split("-").slice(1).forEach(function (digit) {
      size /= 3;
      x += (digit - 1) % 3 * size;
      y += (2 - Math.floor((digit - 1) / 3)) * size;
    });
    var width = map.widthKm * 1000, height = map.heightKm * 1000;
    if (x >= width || y >= height) return null;
    return {
      x: (x + Math.min(size, width - x) / 2) / width,
      y: (y + Math.min(size, height - y) / 2) / height
    };
  }

  function formatElevation(degrees, unit) {
    if (!Number.isFinite(degrees)) return "—";
    if (unit === "mil") return Math.round(degrees * MILS_PER_TURN / 360) + " mil";
    if (unit === "degMin") {
      // Round once, before splitting into signed degrees and minutes.
      var minutes = Math.round(Math.abs(degrees) * 60);
      return (degrees < 0 && minutes ? "−" : "") + Math.floor(minutes / 60) + "°" + String(minutes % 60).padStart(2, "0") + "′";
    }
    return round(degrees, 1).toFixed(1) + "°";
  }

  function bearingText(degrees) {
    return normalizeAngle(round(degrees, 1)).toFixed(1) + "°";
  }

  function solveArc(weapon, range, delta, velocity, arc) {
    var table = weapon.modelType === "range-table";
    var elevation = table ? getTableElevation(range, delta, weapon) : solveElevation(range, delta, velocity, weapon, arc);
    if (!Number.isFinite(elevation)) return { reason: "距离或高差超限" };
    if (!table && (elevation < weapon.minElevation[0] - 1e-7 || elevation > weapon.minElevation[1] + 1e-7)) {
      return { reason: "超出俯仰范围" };
    }
    // Use the actual flight angle before sight correction and rounding. An
    // uphill low arc can meet the target on the rising part of its flight.
    var flight = (elevation + (weapon.angleOffset || 0)) * Math.PI / 180;
    var time = range / (velocity * Math.cos(flight));
    if (!(time > 0 && time <= (weapon.projectileLifespan || 100))) return { reason: "超出弹药寿命" };
    return {
      arc: arc, elevationDeg: round(elevation, 1),
      elevationMils: Math.round(elevation * MILS_PER_TURN / 360),
      sightText: formatElevation(elevation, weapon.unit), flightTimeSeconds: round(time, 1)
    };
  }

  function solveSight(weapon, range, bearing, result) {
    result.reference = true;
    result.sightLabel = "水平距离";
    result.sightText = result.rangeMeters + " m";
    result.note = weapon.hint || "";
    if (weapon.modelType === "distance" && !weapon.maxRange) return result;
    if (range < weapon.minRange - 1e-7 || range > weapon.maxRange + 1e-7) {
      result.reason = "超出已知档位";
      result.outOfRange = true;
      result.sightText = "—";
      result.sightLabel = "归零";
      return result;
    }
    if (weapon.modelType === "distance") {
      var zero = Math.round(range / 100) * 100;
      result.sightText = zero + " m";
      result.sightLabel = "机瞄归零";
      result.note = "仅直瞄参考 · 100 m 一档";
      return result;
    }
    var shot = weapon.shots.reduce(function (best, item) {
      return Math.abs(item[0] - range) < Math.abs(best[0] - range) ? item : best;
    });
    var error = round(shot[0] - range, 1);
    result.landingMeters = shot[0];
    result.rangeError = error;
    result.flightTimeSeconds = shot[3];
    result.facingDeg = normalizeAngle(round(bearing + shot[2], 1));
    result.facingLabel = shot[2] === 180 ? "背向目标" : "面向目标";
    result.sightText = shot[1] + " m" + (shot[4] === "high" ? " 高档" : "");
    result.sightLabel = "仰至顶 · 归零";
    result.note = "平地落点 " + shot[0] + " m" + (error ? " · 偏" + (error > 0 ? "远 " : "近 ") + Math.abs(error) + " m" : "") + " · 未修正高差";
    return result;
  }

  function computeSolution(origin, target, options) {
    options = options || {};
    var map = findMap(options.mapId);
    var weapon = findWeapon(options.weaponId);
    map = Object.assign({}, map, {
      widthKm: Number(options.mapWidthKm) || map.widthKm,
      heightKm: Number(options.mapHeightKm) || map.heightKm
    });
    var width = map.widthKm * 1000;
    var height = map.heightKm * 1000;
    var ox = clamp(Number(origin.x) || 0, 0, 1) * width;
    var oy = (1 - clamp(Number(origin.y) || 0, 0, 1)) * height;
    var tx = clamp(Number(target.x) || 0, 0, 1) * width;
    var ty = (1 - clamp(Number(target.y) || 0, 0, 1)) * height;
    var dx = tx - ox;
    var dy = ty - oy;
    var horizontalDistance = Math.sqrt(dx * dx + dy * dy);
    var deltaHeight = (Number(target.elevation) || 0) - (Number(origin.elevation) || 0);
    var bearing = normalizeAngle(Math.atan2(dx, dy) * 180 / Math.PI);
    var result = {
      bearingDeg: normalizeAngle(round(bearing, 1)),
      bearingMils: Math.round(bearing * MILS_PER_TURN / 360) % MILS_PER_TURN,
      elevationDeg: null, elevationMils: null, sightLabel: "仰角", sightText: "—",
      rangeMeters: Math.round(horizontalDistance), rangeKm: round(horizontalDistance / 1000, 2),
      flightTimeSeconds: null, deltaHeightMeters: round(deltaHeight, 1),
      reachable: false, outOfRange: true, ballisticSolution: false, reference: false,
      weapon: weapon, map: map, dataStatus: weapon.status, trajectoryModel: weapon.modelType,
      muzzleVelocity: null, reason: "", note: ""
    };
    if (horizontalDistance < 1e-7) {
      result.reason = "炮位与目标重合";
      return result;
    }
    if (weapon.modelType === "sight-table" || weapon.modelType === "distance") {
      result.outOfRange = false;
      return solveSight(weapon, horizontalDistance, bearing, result);
    }
    var table = weapon.modelType === "range-table";
    result.trajectoryModel = table ? "squadmc-table-interpolation" : "squadcalc-community-ballistics";
    if (table && Math.abs(horizontalDistance - weapon.maxRange) < 1e-7) horizontalDistance = weapon.maxRange;
    if (Math.abs(horizontalDistance - weapon.minRange) < 1e-7) horizontalDistance = weapon.minRange;
    if (horizontalDistance < weapon.minRange || (table && horizontalDistance > weapon.maxRange)) {
      result.reason = horizontalDistance < weapon.minRange ? "低于最小射程" : "超出射表范围";
      return result;
    }
    var velocity = getVelocityAtRange(weapon, horizontalDistance);
    result.muzzleVelocity = velocity;
    var explicit = weapon.dualArc && (options.arc === "low" || options.arc === "high");
    var arc = explicit ? options.arc : weapon.angleType;
    var solution = solveArc(weapon, horizontalDistance, deltaHeight, velocity, arc);
    if (solution.reason && weapon.dualArc && !explicit) {
      var alternate = solveArc(weapon, horizontalDistance, deltaHeight, velocity, arc === "low" ? "high" : "low");
      if (!alternate.reason) solution = alternate;
    }
    Object.assign(result, solution);
    result.reachable = result.ballisticSolution = !result.reason;
    result.outOfRange = !result.reachable;
    if (weapon.status === "shared-model") {
      result.reference = true;
      result.note = "烟雾弹借用同炮高爆弹模型，待实测";
    }
    if (weapon.dualArc && result.arc) result.sightLabel = result.arc === "high" ? "高弹道" : "低弹道";
    return result;
  }

  function formatCall(targetId, result) {
    var parts = ["目标 " + targetId, result.weapon.shortName, result.rangeMeters + " m"];
    if (result.reason) return parts.concat(result.reason).join(" · ");
    if (result.reference) parts.push("仅供参考");
    if (result.facingLabel) parts.push(result.facingLabel + " " + bearingText(result.facingDeg));
    else parts.push("方位 " + bearingText(result.bearingDeg));
    if (result.sightLabel !== "水平距离") parts.push(result.sightLabel + " " + result.sightText);
    if (result.note) parts.push(result.note);
    return parts.join(" · ");
  }

  global.MortarCalc = {
    gravity: GAME_GRAVITY,
    tableGravity: TABLE_GRAVITY,
    milsPerTurn: MILS_PER_TURN,
    maps: maps,
    weapons: weapons,
    findMap: findMap,
    findWeapon: findWeapon,
    normalizeWeaponId: normalizeWeaponId,
    getDamageRadii: getDamageRadii,
    computeSolution: computeSolution,
    parseGrid: parseGrid,
    formatGrid: formatGrid,
    formatElevation: formatElevation,
    formatCall: formatCall,
    computeMaxRange: computeMaxRange,
    interpolateTable: interpolateTable,
    clamp: clamp,
    normalizeAngle: normalizeAngle
  };
})(window);
