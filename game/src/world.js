'use strict';
/* Emberfall Vale — world data and seeded generation.
   One big hand-placed valley: snow peaks north, pinewood west, meadow heart,
   amber flats south-east, a river running down to Mirror Lake. Roads join
   every landmark, and a small road graph gives real routed directions. */
window.OW = (function () {
  var W = 3800, H = 2600;

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rng = mulberry32(20261224);
  function rr(lo, hi) { return lo + rng() * (hi - lo); }
  function pick(list) { return list[Math.floor(rng() * list.length)]; }
  function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function segDist(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var len2 = dx * dx + dy * dy || 1;
    var t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
    return dist(px, py, ax + dx * t, ay + dy * t);
  }
  function polyDist(px, py, pts) {
    var best = 1e9;
    for (var i = 0; i + 1 < pts.length; i++) {
      var d = segDist(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < best) best = d;
    }
    return best;
  }

  /* ---------------------------------------------------------- landmarks */
  var landmarks = [
    { id: 'village',    name: 'Emberbrook Village', short: 'Village',    x: 1150, y: 1300, icon: '⌂', color: '#f2a541' },
    { id: 'windmill',   name: 'Grainwind Mill',     short: 'Windmill',   x: 620,  y: 520,  icon: '✦', color: '#e8dcc0' },
    { id: 'keep',       name: 'Ember Keep',         short: 'Keep',       x: 1900, y: 450,  icon: '♜', color: '#b8c4d8' },
    { id: 'observatory',name: 'Starfall Observatory',short: 'Observatory',x: 3150, y: 440, icon: '★', color: '#9fd8e8' },
    { id: 'shrine',     name: 'Ember Shrine',       short: 'Shrine',     x: 2880, y: 1240, icon: '♦', color: '#ff9d5c' },
    { id: 'harbor',     name: 'Mirror Lake Harbor', short: 'Harbor',     x: 1900, y: 2100, icon: '⚓', color: '#7fd0c9' },
    { id: 'lighthouse', name: 'Gullcry Lighthouse', short: 'Lighthouse', x: 3320, y: 2020, icon: '☀', color: '#ffd76a' },
    { id: 'farm',       name: 'Thistledown Farm',   short: 'Farm',       x: 640,  y: 1780, icon: '❀', color: '#cde08a' }
  ];
  function landmark(id) {
    for (var i = 0; i < landmarks.length; i++) if (landmarks[i].id === id) return landmarks[i];
    return null;
  }

  /* --------------------------------------------------------------- water */
  var river = [[2080, -40], [1990, 380], [1860, 820], [1740, 1300], [1830, 1720], [1980, 2060], [2080, 2320]];
  var lake = { x: 2120, y: 2380, rx: 860, ry: 250 };
  var bridges = [
    { x: 1740, y: 1300, angle: 0.02 },
    { x: 1965, y: 455, angle: -0.12 }
  ];
  function inLake(x, y) {
    var dx = (x - lake.x) / lake.rx, dy = (y - lake.y) / lake.ry;
    return dx * dx + dy * dy < 1;
  }
  function isWater(x, y) {
    for (var i = 0; i < bridges.length; i++) {
      if (dist(x, y, bridges[i].x, bridges[i].y) < 105) return false;
    }
    if (inLake(x, y)) return true;
    return polyDist(x, y, river) < 44;
  }

  /* --------------------------------------------------------------- roads */
  var roads = [
    /* west road: windmill down to the village */
    [[620, 560], [760, 820], [940, 1080], [1150, 1300]],
    /* east road: village, over the river bridge, to the shrine */
    [[1150, 1300], [1450, 1290], [1740, 1300], [2120, 1210], [2500, 1200], [2880, 1240]],
    /* north road: village to the keep, then east to the observatory */
    [[1150, 1300], [1330, 980], [1580, 700], [1900, 470], [2320, 430], [2740, 425], [3150, 455]],
    /* south road: village to the harbor, then the coast road to the lighthouse */
    [[1150, 1300], [1300, 1640], [1560, 1940], [1900, 2080], [2380, 1990], [2860, 1960], [3320, 2010]],
    /* farm lane */
    [[1150, 1300], [920, 1520], [640, 1780], [980, 2020], [1420, 2100], [1900, 2080]],
    /* shrine-to-lighthouse track across the amber flats */
    [[2880, 1240], [3060, 1560], [3220, 1820], [3320, 2010]]
  ];
  function roadDist(x, y) {
    var best = 1e9;
    for (var i = 0; i < roads.length; i++) best = Math.min(best, polyDist(x, y, roads[i]));
    return best;
  }

  /* Road graph for routed directions: nodes are junctions and landmarks. */
  var nodes = [
    { x: 1150, y: 1300 }, { x: 620, y: 560 }, { x: 1740, y: 1300 }, { x: 2880, y: 1240 },
    { x: 1900, y: 470 }, { x: 3150, y: 455 }, { x: 1900, y: 2080 }, { x: 3320, y: 2010 },
    { x: 640, y: 1780 }, { x: 1330, y: 980 }, { x: 1580, y: 700 }, { x: 2320, y: 430 },
    { x: 1300, y: 1640 }, { x: 2380, y: 1990 }, { x: 3060, y: 1560 }, { x: 2120, y: 1210 },
    { x: 940, y: 1080 }, { x: 980, y: 2020 }, { x: 2740, y: 425 }, { x: 2860, y: 1960 }
  ];
  var edges = [
    [0, 16], [16, 1], [0, 2], [2, 15], [15, 3], [0, 9], [9, 10], [10, 4], [4, 11],
    [11, 18], [18, 5], [0, 12], [12, 6], [6, 13], [13, 19], [19, 7], [0, 8],
    [8, 17], [17, 6], [3, 14], [14, 7]
  ];
  function nearestNode(x, y) {
    var best = 0, bd = 1e18;
    for (var i = 0; i < nodes.length; i++) {
      var d = dist(x, y, nodes[i].x, nodes[i].y);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  /* Dijkstra over the road graph; returns world points player -> roads -> target. */
  function routeTo(px, py, tx, ty) {
    var start = nearestNode(px, py), goal = nearestNode(tx, ty);
    var n = nodes.length, dists = [], prev = [], done = [], i;
    for (i = 0; i < n; i++) { dists.push(1e18); prev.push(-1); done.push(false); }
    dists[start] = 0;
    for (var step = 0; step < n; step++) {
      var u = -1, bd = 1e18;
      for (i = 0; i < n; i++) if (!done[i] && dists[i] < bd) { bd = dists[i]; u = i; }
      if (u < 0) break;
      done[u] = true;
      if (u === goal) break;
      for (var e = 0; e < edges.length; e++) {
        var a = edges[e][0], b = edges[e][1], v = -1;
        if (a === u) v = b; else if (b === u) v = a; else continue;
        var w = dist(nodes[u].x, nodes[u].y, nodes[v].x, nodes[v].y);
        if (dists[u] + w < dists[v]) { dists[v] = dists[u] + w; prev[v] = u; }
      }
    }
    var chain = [], cur = goal;
    while (cur >= 0) { chain.unshift(cur); if (cur === start) break; cur = prev[cur]; }
    var pts = [{ x: px, y: py }];
    for (i = 0; i < chain.length; i++) pts.push({ x: nodes[chain[i]].x, y: nodes[chain[i]].y });
    pts.push({ x: tx, y: ty });
    /* drop near-duplicate joints so the dotted line stays clean */
    var out = [pts[0]];
    for (i = 1; i < pts.length; i++) {
      var last = out[out.length - 1];
      if (dist(last.x, last.y, pts[i].x, pts[i].y) > 26 || i === pts.length - 1) out.push(pts[i]);
    }
    return out;
  }
  function routeLength(pts) {
    var s = 0;
    for (var i = 0; i + 1 < pts.length; i++) s += dist(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
    return s;
  }

  /* --------------------------------------------------------------- zones */
  function zoneAt(x, y) {
    if (inLake(x, y) || (polyDist(x, y, river) < 80 && y > 1900)) return 'Mirror Lake Shore';
    if (polyDist(x, y, river) < 95) return 'Riverbend';
    if (y < 620) return 'Snowfall Heights';
    if (x < 900 && y < 1650) return 'Pinewood';
    if (x > 2620 && y > 1480) return 'Amber Flats';
    if (x > 2400) return 'East Meadow';
    if (dist(x, y, 1150, 1300) < 430) return 'Emberbrook Village';
    if (y > 1850) return 'South Shore';
    return 'Vale Meadow';
  }

  /* -------------------------------------------------------------- houses */
  var roofColors = ['#b5523c', '#c96f3f', '#8a5aa0', '#4f7d8c', '#a03d4e', '#5d8a4a'];
  var wallColors = ['#f3e3c2', '#eed9b8', '#f6ecd8', '#e8d3ae', '#f0dfc8'];
  var houses = [];
  function addHouse(x, y, w, h, label) {
    houses.push({
      x: x, y: y, w: w, h: h, label: label || '',
      roof: pick(roofColors), wall: pick(wallColors), chimney: rng() < 0.7,
      seed: rng() * 100
    });
  }
  /* Emberbrook: two loose rings around the market square */
  addHouse(1010, 1140, 118, 92, 'Bakery');
  addHouse(1265, 1125, 108, 88, 'Inn');
  addHouse(1430, 1245, 104, 84, '');
  addHouse(985, 1405, 112, 90, 'Smithy');
  addHouse(1300, 1465, 116, 92, 'General Store');
  addHouse(1085, 1560, 100, 80, '');
  addHouse(1420, 1450, 96, 78, '');
  addHouse(880, 1245, 96, 78, '');
  addHouse(1210, 985, 104, 84, 'Schoolhouse');
  addHouse(1520, 1085, 98, 80, '');
  addHouse(760, 1420, 100, 82, '');
  addHouse(1600, 1420, 102, 82, 'Stable');
  /* farmstead and harbor cottages */
  addHouse(560, 1690, 112, 88, 'Farmhouse');
  addHouse(735, 1865, 96, 76, 'Barn');
  addHouse(1740, 1965, 100, 80, 'Fish Market');
  addHouse(2055, 1975, 96, 78, '');
  addHouse(3180, 1865, 92, 74, "Keeper's Cottage");
  addHouse(3010, 1130, 94, 76, 'Shrine Lodge');

  var stalls = [
    { x: 1095, y: 1265, color: '#c94f4f', label: 'Apples' },
    { x: 1215, y: 1260, color: '#4f7dc9', label: 'Cloth' },
    { x: 1155, y: 1365, color: '#58a05c', label: 'Herbs' }
  ];
  var signposts = [
    { x: 1028, y: 1482, lines: ['Windmill NW', 'Shrine E', 'Harbor S'] },
    { x: 1765, y: 1245, lines: ['River Bridge', 'Ember Shrine E'] },
    { x: 1915, y: 2035, lines: ['Harbor', 'Lighthouse E'] },
    { x: 2910, y: 1315, lines: ['Ember Shrine', 'Amber Flats S'] }
  ];

  /* ----------------------------------------------------- scattered nature */
  var colliders = [];
  houses.forEach(function (h) { colliders.push({ x: h.x, y: h.y + 6, r: Math.max(h.w, h.h) * 0.42 }); });
  landmarks.forEach(function (l) {
    if (l.id !== 'village' && l.id !== 'farm' && l.id !== 'harbor') {
      colliders.push({ x: l.x, y: l.y, r: l.id === 'keep' ? 86 : 52 });
    }
  });

  function clearOf(x, y, pad) {
    if (isWater(x, y)) return false;
    if (roadDist(x, y) < 62 + pad) return false;
    /* keep the market square and the cart's parking spot clear of trees */
    if (dist(x, y, 1150, 1300) < 315 + pad) return false;
    if (dist(x, y, 1362, 1342) < 130 + pad) return false;
    for (var i = 0; i < landmarks.length; i++) {
      if (dist(x, y, landmarks[i].x, landmarks[i].y) < 150 + pad) return false;
    }
    for (var j = 0; j < houses.length; j++) {
      if (dist(x, y, houses[j].x, houses[j].y) < 105 + pad) return false;
    }
    return true;
  }

  var trees = [];
  var treeTries = 0;
  while (trees.length < 640 && treeTries < 9000) {
    treeTries++;
    var tx = rr(70, W - 70), ty = rr(70, H - 70);
    var density = 0.34;
    if (tx < 950) density = 0.92;                    /* pinewood is thick */
    else if (ty < 620) density = 0.55;               /* snowy pines */
    else if (tx > 2620 && ty > 1480) density = 0.10; /* amber flats are sparse */
    else if (dist(tx, ty, 1150, 1300) < 460) density = 0.16;
    if (rng() > density) continue;
    if (!clearOf(tx, ty, 0)) continue;
    var pine = tx < 1100 || ty < 700 || rng() < 0.3;
    trees.push({
      x: tx, y: ty, r: rr(24, 44), pine: pine,
      hue: rr(-14, 14), snow: ty < 640, seed: rng() * 100
    });
    colliders.push({ x: tx, y: ty, r: 13 });
  }
  trees.sort(function (a, b) { return a.y - b.y; });

  var rocks = [];
  for (var ri = 0; ri < 130; ri++) {
    var rx = rr(60, W - 60), ry = rr(60, H - 60);
    if (!clearOf(rx, ry, -18)) continue;
    rocks.push({ x: rx, y: ry, r: rr(10, 30), seed: rng() * 100, snow: ry < 620 });
    if (rocks[rocks.length - 1].r > 20) colliders.push({ x: rx, y: ry, r: rocks[rocks.length - 1].r * 0.7 });
  }

  var flowers = [];
  for (var fi = 0; fi < 520; fi++) {
    var fx = rr(50, W - 50), fy = rr(50, H - 50);
    if (isWater(fx, fy) || fy < 600 || (fx > 2620 && fy > 1480)) continue;
    flowers.push({ x: fx, y: fy, c: pick(['#ffd76a', '#ff9db0', '#ffffff', '#c9a7eb', '#ff8c5c']), seed: rng() * 100 });
  }
  var grassTufts = [];
  for (var gi = 0; gi < 700; gi++) {
    var gx = rr(40, W - 40), gy = rr(40, H - 40);
    if (isWater(gx, gy)) continue;
    grassTufts.push({ x: gx, y: gy, seed: rng() * 100, dry: gx > 2620 && gy > 1480 });
  }
  var groundPatches = [];
  for (var pi = 0; pi < 240; pi++) {
    groundPatches.push({ x: rr(0, W), y: rr(0, H), r: rr(70, 230), seed: rng() * 100 });
  }
  var fences = [];
  function fenceRun(x1, y1, x2, y2) {
    var n = Math.floor(dist(x1, y1, x2, y2) / 46);
    for (var i = 0; i <= n; i++) {
      fences.push({ x: x1 + (x2 - x1) * i / n, y: y1 + (y2 - y1) * i / n });
    }
  }
  fenceRun(480, 1880, 820, 1880); fenceRun(820, 1880, 820, 2050);
  fenceRun(480, 1880, 480, 2050); fenceRun(480, 2050, 820, 2050);
  fenceRun(960, 1030, 960, 1180); fenceRun(1360, 1520, 1520, 1520);

  /* bramble thickets: pretty, and they bite */
  var brambles = [
    { x: 430, y: 980 }, { x: 700, y: 760 }, { x: 330, y: 1350 }, { x: 2380, y: 880 },
    { x: 2680, y: 1620 }, { x: 3050, y: 1720 }, { x: 1500, y: 420 }, { x: 2560, y: 640 },
    { x: 920, y: 1980 }, { x: 3450, y: 1500 }, { x: 2100, y: 1580 }, { x: 520, y: 2200 }
  ].map(function (b) { return { x: b.x, y: b.y, r: 42, seed: rng() * 100 }; });

  /* ---------------------------------------------------------- collectibles */
  var coins = [];
  roads.forEach(function (road) {
    for (var i = 0; i + 1 < road.length; i++) {
      var ax = road[i][0], ay = road[i][1], bx = road[i + 1][0], by = road[i + 1][1];
      var len = dist(ax, ay, bx, by), steps = Math.floor(len / 300);
      for (var s = 1; s <= steps; s++) {
        var t = s / (steps + 1);
        var cx = ax + (bx - ax) * t + rr(-34, 34);
        var cy = ay + (by - ay) * t + rr(-34, 34);
        if (!isWater(cx, cy)) coins.push({ x: cx, y: cy, taken: false, seed: rng() * 100 });
      }
    }
  });
  var shards = [
    { x: 835, y: 965, taken: false, name: 'Pinewood Shard' },
    { x: 1505, y: 615, taken: false, name: 'Heights Shard' },
    { x: 2405, y: 1525, taken: false, name: 'Meadow Shard' }
  ];
  var heartPickups = [
    { x: 1150, y: 1215, taken: false }, { x: 1960, y: 2045, taken: false },
    { x: 2810, y: 1175, taken: false }, { x: 640, y: 1905, taken: false }
  ];

  /* ------------------------------------------------------------ villagers */
  var npcNames = ['Mira', 'Tomas', 'Wren', 'Old Bram', 'Sella', 'Finn', 'Ada', 'Rowan'];
  var npcColors = ['#c94f4f', '#4f7dc9', '#58a05c', '#8a5aa0', '#d98a3d', '#3d9db0', '#c95c8a', '#7a8a3d'];
  var npcs = npcNames.map(function (name, i) {
    var home = i < 6
      ? { x: 1150 + rr(-260, 260), y: 1300 + rr(-190, 190) }
      : (i === 6 ? { x: 1880, y: 2020 } : { x: 660, y: 1840 });
    return {
      name: name, color: npcColors[i], x: home.x, y: home.y, hx: home.x, hy: home.y,
      tx: home.x, ty: home.y, wait: rr(0, 3), phase: rng() * 10, moving: false, flip: 1
    };
  });
  var animals = [];
  for (var ai = 0; ai < 9; ai++) {
    animals.push({
      kind: 'sheep', x: rr(520, 790), y: rr(1920, 2020), hx: 650, hy: 1965,
      tx: 650, ty: 1965, wait: rr(0, 4), phase: rng() * 10, flip: 1
    });
  }
  for (var di = 0; di < 6; di++) {
    var deerHome = di < 3 ? { x: rr(350, 800), y: rr(850, 1250) } : { x: rr(2250, 2700), y: rr(850, 1100) };
    animals.push({
      kind: 'deer', x: deerHome.x, y: deerHome.y, hx: deerHome.x, hy: deerHome.y,
      tx: deerHome.x, ty: deerHome.y, wait: rr(0, 4), phase: rng() * 10, flip: 1
    });
  }
  var birds = [];
  for (var bi = 0; bi < 8; bi++) {
    birds.push({ x: rr(0, W), y: rr(120, 2100), speed: rr(26, 48), phase: rng() * 10, size: rr(0.8, 1.3) });
  }

  return {
    W: W, H: H, rng: rng, rr: rr, dist: dist, clamp: clamp,
    landmarks: landmarks, landmark: landmark,
    river: river, lake: lake, bridges: bridges, isWater: isWater, inLake: inLake,
    roads: roads, roadDist: roadDist, routeTo: routeTo, routeLength: routeLength,
    zoneAt: zoneAt, houses: houses, stalls: stalls, signposts: signposts,
    trees: trees, rocks: rocks, flowers: flowers, grassTufts: grassTufts,
    groundPatches: groundPatches, fences: fences, brambles: brambles,
    coins: coins, shards: shards, heartPickups: heartPickups,
    npcs: npcs, animals: animals, birds: birds, colliders: colliders,
    spawn: { x: 1150, y: 1425 },
    cartSpawn: { x: 1362, y: 1342 }
  };
})();
