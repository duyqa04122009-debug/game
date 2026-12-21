(function () {
  'use strict';

  // ---------- Hằng số (1 đơn vị = 1 ô). x = cột (sang phải-xuống), z = hàng (sang trái-xuống) ----------
  var COLS = 12, ROWS = 14;
  var ROWS_IN = 9;            // z 0..9: trong quán; 9..11 vỉa hè; 11..14 lòng đường
  var ROAD_FROM = 11;
  var WALL_H = 2.7;
  var SPEED = 3.4;            // ô/giây
  var PR = 0.32;              // bán kính người chơi khi va chạm
  var LANE = 6.6;             // lối vào quán của khách
  var GATE0 = 5.2, GATE1 = 8.0; // cổng vào quán (khoảng hở của tường thấp phía trước)
  var MAX_CUSTOMERS = 8;

  // Mức đồ họa: pr = độ phân giải tối đa, sm = cỡ bản đồ bóng (0 = tắt bóng), shEvery = vẽ lại bóng mỗi n khung,
  // fps = giới hạn khung hình (0 = không giới hạn), minFps = dưới mức này thì tự hạ mức (khi bật tự chọn)
  var QUAL = {
    low:  { pr: 1,   k: 0.9, sm: 0,    shEvery: 1, fps: 30, aa: false, seg: 2, sw: 10, sh: 8,  cs: 14, minFps: 0,  burst: 6, fx: false, rainN: 0, walk: 1, bikes: false },
    med:  { pr: 1.4, k: 1,   sm: 1024, shEvery: 2, fps: 0,  aa: true,  seg: 2, sw: 12, sh: 9,  cs: 18, minFps: 27, burst: 10, fx: true, rainN: 140, walk: 2, bikes: true },
    high: { pr: 2,   k: 1,   sm: 2048, shEvery: 1, fps: 0,  aa: true,  seg: 3, sw: 16, sh: 12, cs: 20, minFps: 28, burst: 12, fx: true, rainN: 300, walk: 3, bikes: true }
  };
  var RB_SEG = 3, SPH_W = 16, SPH_H = 12, CYL_MAX = 20;

  // Nguyên liệu và món ăn
  var ING = {
    bread: { icon: '🥖', cost: 4 }, rice: { icon: '🍚', cost: 3 }, meat: { icon: '🥩', cost: 8 },
    veg: { icon: '🥬', cost: 3 }, noodle: { icon: '🍝', cost: 5 }, tea: { icon: '🍵', cost: 2 }
  };
  var ING_IDS = ['bread', 'rice', 'meat', 'veg', 'noodle', 'tea'];
  var DISHES = [
    { id: 'banhmi', st: 'stove', icon: '🥖', time: 4, price: 20, need: { bread: 1, meat: 1 } },
    { id: 'xoi',    st: 'stove', icon: '🍙', time: 4, price: 14, need: { rice: 1 } },
    { id: 'trada',  st: 'stove', icon: '🧋', time: 2, price: 8,  need: { tea: 1 } },
    { id: 'pho',    st: 'pot',   icon: '🍜', time: 8, price: 48, need: { noodle: 1, meat: 1, veg: 1 } },
    { id: 'buncha', st: 'pot',   icon: '🍢', time: 9, price: 52, need: { noodle: 1, meat: 2 } },
    { id: 'comtam', st: 'pot',   icon: '🍛', time: 7, price: 44, need: { rice: 1, meat: 1, veg: 1 } },
    { id: 'bunbo',  st: 'pot',   icon: '🍲', time: 9, price: 62, need: { noodle: 1, meat: 2, veg: 1 }, ch: 2 },
    { id: 'banhbeo', st: 'stove', icon: '🥟', time: 5, price: 34, need: { rice: 1, veg: 1 }, ch: 2 },
    { id: 'caolau', st: 'pot',   icon: '🍜', time: 9, price: 72, need: { noodle: 1, meat: 1, veg: 2 }, ch: 3 },
    { id: 'miquang', st: 'stove', icon: '🍜', time: 7, price: 58, need: { noodle: 1, meat: 1 }, ch: 3 }
  ];
  var DD = {};
  DISHES.forEach(function (d) { DD[d.id] = d; });

  // Thứ tự mở khóa = thứ tự mua. Mỗi lúc chỉ hiện 3 ô kế tiếp.
  var ITEMS = [
    { id: 'stove',   kind: 'stove',   x: 1.0, z: 2.4, w: 0.9, d: 0.9, cost: 80,  icon: '🔥' },
    { id: 'table1',  kind: 'table',   x: 4.8, z: 2.4, w: 1.1, d: 1.1, cost: 100, icon: '🪑' },
    { id: 'sign',    kind: 'sign',    x: 6.0, z: 0.9, w: 1.6, d: 1.0, cost: 120, icon: '🏮' },
    { id: 'pot',     kind: 'pot',     x: 1.0, z: 4.6, w: 0.9, d: 0.9, cost: 150, icon: '🍲' },
    { id: 'table2',  kind: 'table',   x: 8.4, z: 2.4, w: 1.1, d: 1.1, cost: 160, icon: '🪑' },
    { id: 'counter', kind: 'counter', x: 1.0, z: 7.0, w: 0.8, d: 1.8, cost: 200, icon: '💰' },
    { id: 'fridge',  kind: 'fridge',  x: 11.0, z: 1.0, w: 0.9, d: 1.0, cost: 230, icon: '🧊' },
    { id: 'table3',  kind: 'table',   x: 4.8, z: 5.6, w: 1.1, d: 1.1, cost: 240, icon: '🪑' },
    { id: 'table4',  kind: 'table',   x: 8.4, z: 5.6, w: 1.1, d: 1.1, cost: 320, icon: '🪑' },
    { id: 'expand',  kind: 'expand',  x: 11.2, z: 5.4, w: 1.0, d: 1.6, cost: 1500, icon: '🏗️' },
    { id: 'table5',  kind: 'table',   x: 14.4, z: 2.4, w: 1.1, d: 1.1, cost: 400, icon: '🪑', req: 'expand' },
    { id: 'table6',  kind: 'table',   x: 18.0, z: 2.4, w: 1.1, d: 1.1, cost: 480, icon: '🪑', req: 'expand' },
    { id: 'table7',  kind: 'table',   x: 14.4, z: 5.6, w: 1.1, d: 1.1, cost: 560, icon: '🪑', req: 'expand' },
    { id: 'table8',  kind: 'table',   x: 18.0, z: 5.6, w: 1.1, d: 1.1, cost: 640, icon: '🪑', req: 'expand' }
  ];
  var DEF = {};
  ITEMS.forEach(function (it) { DEF[it.id] = it; });

  var joy = { x: 0, y: 0 };
  var Game = { data: null, onChange: null, S: null };
  window.Game = Game;

  function tr(k) { return window.t ? window.t(k) : k; }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function changed() { if (typeof Game.onChange === 'function') Game.onChange(); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  // ---------- Vật liệu và hình khối ----------
  var matCache = {};
  function M(color, extra) {
    var key = color + (extra ? JSON.stringify(extra) : '');
    if (!matCache[key]) matCache[key] = new THREE.MeshLambertMaterial(Object.assign({ color: color }, extra || {}));
    return matCache[key];
  }
  function shadowed(m) { m.castShadow = true; m.receiveShadow = true; return m; }
  var geoCache = {};
  function G(key, make) { return geoCache[key] || (geoCache[key] = make()); }
  function rb(w, h, d, r, color, extra) {
    var rad = Math.min(r, Math.min(w, h, d) / 2 - 0.002);
    var g = G('r' + [w, h, d, rad].join(), function () { return new THREE.RoundedBoxGeometry(w, h, d, RB_SEG, rad); });
    return shadowed(new THREE.Mesh(g, M(color, extra)));
  }
  function box(w, h, d, color, extra) {
    var g = G('b' + [w, h, d].join(), function () { return new THREE.BoxGeometry(w, h, d); });
    return shadowed(new THREE.Mesh(g, M(color, extra)));
  }
  function cyl(rt, rbt, h, color, seg, extra) {
    var sg = Math.min(seg || 20, CYL_MAX);
    var g = G('c' + [rt, rbt, h, sg].join(), function () { return new THREE.CylinderGeometry(rt, rbt, h, sg); });
    return shadowed(new THREE.Mesh(g, M(color, extra)));
  }
  function sph(r, color, extra) {
    var g = G('s' + r, function () { return new THREE.SphereGeometry(r, SPH_W, SPH_H); });
    return shadowed(new THREE.Mesh(g, M(color, extra)));
  }
  var VCMAT = new THREE.MeshLambertMaterial({ vertexColors: true });
  var PART_GEO = new THREE.SphereGeometry(0.07, 8, 6), PART_MAT = new THREE.MeshBasicMaterial({ color: 0xffd24a });
  var COIN_GEO = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14); COIN_GEO.rotateX(Math.PI / 2);
  var COIN_MAT = new THREE.MeshBasicMaterial({ color: 0xffc83d });

  // Gộp nhiều mesh thành một hình (giảm số lần vẽ). Tọa độ tính theo root.
  function bake(list, root, withColor) {
    root.updateMatrixWorld(true);
    var inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    var tmp = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
    var P = [], N = [], C = [], I = [], off = 0;
    list.forEach(function (m) {
      tmp.multiplyMatrices(inv, m.matrixWorld);
      nm.getNormalMatrix(tmp);
      var g = m.geometry, pa = g.attributes.position, na = g.attributes.normal, ix = g.index, col = m.material.color, j;
      for (j = 0; j < pa.count; j++) {
        v.fromBufferAttribute(pa, j).applyMatrix4(tmp); P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(na, j).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
        if (withColor) C.push(col.r, col.g, col.b);
      }
      if (ix) { for (j = 0; j < ix.count; j++) I.push(off + ix.getX(j)); }
      else { for (j = 0; j < pa.count; j++) I.push(off + j); }
      off += pa.count;
    });
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    if (withColor) geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    geo.setIndex(I);
    return geo;
  }
  function collapseColored(root, meshes) {
    if (!meshes.length) return;
    var geo = bake(meshes, root, true);
    meshes.forEach(function (m) { m.parent.remove(m); });
    var mesh = new THREE.Mesh(geo, VCMAT);
    mesh.castShadow = true; mesh.receiveShadow = true;
    root.add(mesh);
  }
  function isKept(o, root) {
    while (o && o !== root) { if (o.userData && o.userData.keep) return true; o = o.parent; }
    return false;
  }
  // Gộp mọi mesh tĩnh trong root theo vật liệu (bỏ qua mesh có texture, trong suốt, hoặc đánh dấu keep)
  function mergeStatic(root) {
    root.updateMatrixWorld(true);
    var groups = {}, rem = [];
    root.traverse(function (o) {
      if (!o.isMesh || o.material.map || o.material.transparent || isKept(o, root)) return;
      var k = o.material.uuid;
      (groups[k] = groups[k] || { mat: o.material, list: [] }).list.push(o);
      rem.push(o);
    });
    var geos = [];
    for (var k in groups) geos.push({ mat: groups[k].mat, geo: bake(groups[k].list, root, false) });
    rem.forEach(function (o) { o.parent.remove(o); });
    geos.forEach(function (e) {
      var mesh = new THREE.Mesh(e.geo, e.mat);
      mesh.castShadow = true; mesh.receiveShadow = true;
      root.add(mesh);
    });
  }
  function at(o, x, y, z) { o.position.set(x, y, z); return o; }

  // ---------- Họa tiết sàn vẽ bằng canvas ----------
  function groundTexture() {
    var TS = 64;
    var cv = document.createElement('canvas');
    cv.width = COLS * TS; cv.height = ROWS * TS;
    var g = cv.getContext('2d');
    var r, c;
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        var x = c * TS, y = r * TS;
        if (r < ROWS_IN) {
          g.fillStyle = (c + r) % 2 ? '#f7e5c0' : '#efd8a9';
          g.fillRect(x, y, TS, TS);
          g.strokeStyle = 'rgba(140,95,50,0.16)'; g.lineWidth = 2; g.strokeRect(x, y, TS, TS);
        } else if (r < ROAD_FROM) {
          g.fillStyle = '#d9d2c2'; g.fillRect(x, y, TS, TS);
          g.strokeStyle = 'rgba(90,80,60,0.18)'; g.lineWidth = 2;
          g.strokeRect(x, y, TS, TS / 2);
          g.beginPath(); g.moveTo(x + (r % 2 ? TS / 2 : 0), y + TS / 2); g.lineTo(x + (r % 2 ? TS / 2 : 0), y + TS); g.stroke();
        } else {
          g.fillStyle = (c + r) % 2 ? '#4d5269' : '#484d63';
          g.fillRect(x, y, TS, TS);
        }
      }
    }
    // vạch kẻ đường
    g.fillStyle = '#ffd24a';
    for (c = 0.3; c < COLS; c += 1.3) g.fillRect(c * TS, 12.5 * TS - 4, 0.65 * TS, 8);
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.fillRect(0, 11.12 * TS, COLS * TS, 4);
    // lề vỉa hè
    g.fillStyle = '#a39c8b'; g.fillRect(0, ROAD_FROM * TS - 8, COLS * TS, 8);
    // ngưỡng cửa và thảm chào
    g.fillStyle = '#7a4b2a'; g.fillRect(0, ROWS_IN * TS - 4, COLS * TS, 8);
    g.fillStyle = '#e8453c'; roundRect(g, GATE0 * TS + 18, (ROWS_IN - 1.05) * TS, (GATE1 - GATE0) * TS - 36, 0.8 * TS, 14); g.fill();
    g.strokeStyle = '#ffd24a'; g.lineWidth = 4; roundRect(g, GATE0 * TS + 24, (ROWS_IN - 1.0) * TS + 4, (GATE1 - GATE0) * TS - 48, 0.8 * TS - 10, 10); g.stroke();
    g.fillStyle = '#fff6dc'; g.font = 'bold 22px "Trebuchet MS", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('XIN CHÀO', ((GATE0 + GATE1) / 2) * TS, (ROWS_IN - 0.62) * TS);
    var tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }
  function signTexture(name) {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 128;
    var g = cv.getContext('2d');
    g.fillStyle = '#c92d24'; roundRect(g, 4, 4, 504, 120, 22); g.fill();
    g.strokeStyle = '#ffd24a'; g.lineWidth = 8; roundRect(g, 10, 10, 492, 108, 18); g.stroke();
    var txt = String(name || 'Quán Việt').toUpperCase();
    var px = 66;
    g.font = 'bold ' + px + 'px Georgia, serif';
    var w = g.measureText ? g.measureText(txt).width : 0;
    if (w > 440) { px = Math.max(26, Math.floor(px * 440 / w)); g.font = 'bold ' + px + 'px Georgia, serif'; }
    g.fillStyle = '#ffd24a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, 256, 68);
    var tex = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ---------- Nhân vật chibi dạng khối ----------
  function limb(w, h, d, color, px, py, pz, handColor) {
    var pivot = new THREE.Group();
    pivot.userData.limb = true;
    pivot.position.set(px, py, pz);
    var m = rb(w, h, d, 0.05, color); m.position.y = -h / 2;
    pivot.add(m);
    if (handColor) { var hd = sph(0.065, handColor); hd.position.y = -h - 0.01; pivot.add(hd); }
    return pivot;
  }
  function buildChar(o) {
    var g = new THREE.Group();
    var skin = o.skin || 0xffcf9f, shirt = o.shirt || 0xe8453c, hair = o.hair || 0x2a2230;
    var legL = limb(0.17, 0.28, 0.19, o.pants || 0x2b3252, -0.11, 0.28, 0);
    var legR = limb(0.17, 0.28, 0.19, o.pants || 0x2b3252, 0.11, 0.28, 0);
    var body = rb(0.46, 0.44, 0.32, 0.12, shirt); body.position.y = 0.5;
    var armL = limb(0.13, 0.3, 0.13, shirt, -0.31, 0.68, 0, skin);
    var armR = limb(0.13, 0.3, 0.13, shirt, 0.31, 0.68, 0, skin);
    var head = rb(0.66, 0.58, 0.6, 0.22, skin); head.position.y = 1.02;
    g.add(legL, legR, body, armL, armR, head);
    if (o.apron) { var ap = rb(0.32, 0.32, 0.05, 0.03, 0xfff6dc); at(ap, 0, 0.47, 0.17); g.add(ap); }
    if (o.outfit === 'aodai') {
      var tf = rb(0.42, 0.46, 0.07, 0.03, shirt); at(tf, 0, 0.27, 0.17); g.add(tf);
      var tb = rb(0.42, 0.46, 0.07, 0.03, shirt); at(tb, 0, 0.27, -0.17); g.add(tb);
      var cl = rb(0.3, 0.07, 0.2, 0.03, 0xfff6dc); at(cl, 0, 0.75, 0.04); g.add(cl);
    } else if (o.outfit === 'baba') {
      var cl2 = rb(0.3, 0.07, 0.2, 0.03, 0xfff6dc); at(cl2, 0, 0.75, 0.04); g.add(cl2);
      [0.6, 0.5, 0.4].forEach(function (by) { var bt = sph(0.026, 0xfff6dc); at(bt, 0, by, 0.165); g.add(bt); });
    }
    if (o.pack) { var pk = rb(0.32, 0.36, 0.16, 0.06, o.pack); at(pk, 0, 0.5, -0.22); g.add(pk); }
    var hr = rb(0.7, 0.3, 0.64, 0.14, hair); at(hr, 0, 1.19, -0.04); g.add(hr);
    var bang = rb(0.66, 0.13, 0.1, 0.04, hair); at(bang, 0, 1.12, 0.27); g.add(bang);
    [-0.16, 0.16].forEach(function (ex) {
      var eye = sph(0.052, 0x1b1622); eye.scale.set(1, 1.35, 0.6); at(eye, ex, 1.0, 0.3); g.add(eye);
      var hl = sph(0.018, 0xffffff); at(hl, ex + 0.015, 1.03, 0.325); g.add(hl);
      var bl = sph(0.065, 0xff9aa2); bl.scale.set(1, 0.7, 0.3); at(bl, ex * 1.5, 0.9, 0.29); g.add(bl);
    });
    var mouth = box(0.09, 0.022, 0.02, 0x8f3f22); at(mouth, 0, 0.87, 0.305); g.add(mouth);
    var hc = o.hatc || 0xf1d27a;
    if (o.hat === 'khanran') {
      var band2 = rb(0.74, 0.1, 0.68, 0.05, 0xd9483b); at(band2, 0, 1.15, -0.02); g.add(band2);
      var knot = sph(0.09, 0xd9483b); at(knot, 0.38, 1.14, -0.12); g.add(knot);
      [-0.2, 0, 0.2].forEach(function (dx) { var dot = sph(0.025, 0xffffff); at(dot, dx, 1.15, 0.31); g.add(dot); });
    }
    if (o.hat === 'nonla') {
      var cone = cyl(0.04, 0.66, 0.34, hc, 28); at(cone, 0, 1.46, 0); g.add(cone);
      var strapL = box(0.03, 0.3, 0.03, 0xe8453c); at(strapL, -0.3, 1.08, 0.12); g.add(strapL);
      var strapR = box(0.03, 0.3, 0.03, 0xe8453c); at(strapR, 0.3, 1.08, 0.12); g.add(strapR);
    } else if (o.hat === 'mucoi') {
      var dome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(hc)));
      at(dome, 0, 1.3, 0); g.add(dome);
      var br = cyl(0.44, 0.44, 0.04, hc, 20); at(br, 0, 1.3, 0); g.add(br);
    } else if (o.hat === 'straw') {
      var brim = cyl(0.52, 0.52, 0.04, hc, 24); at(brim, 0, 1.31, 0); g.add(brim);
      var crown = cyl(0.3, 0.32, 0.2, hc, 20); at(crown, 0, 1.42, 0); g.add(crown);
      var band = cyl(0.325, 0.325, 0.05, 0xe8453c, 20); at(band, 0, 1.35, 0); g.add(band);
    }
    legL.name = 'legL'; legR.name = 'legR'; armL.name = 'armL'; armR.name = 'armR';
    var core = [];
    g.traverse(function (o2) {
      if (!o2.isMesh) return;
      var p = o2.parent, inLimb = false;
      while (p && p !== g) { if (p.userData && p.userData.limb) { inLimb = true; break; } p = p.parent; }
      if (!inLimb) core.push(o2);
    });
    [legL, legR, armL, armR].forEach(function (pv) {
      var ms = [];
      pv.traverse(function (o2) { if (o2.isMesh) ms.push(o2); });
      collapseColored(pv, ms);
    });
    collapseColored(g, core);
    g.scale.setScalar(0.92);
    return g;
  }
  var CHAR_CACHE = {};
  function makeChar(o) {
    var key = JSON.stringify(o);
    var tpl = CHAR_CACHE[key] || (CHAR_CACHE[key] = buildChar(o));
    var g = tpl.clone();
    g.userData = { legL: g.getObjectByName('legL'), legR: g.getObjectByName('legR'), armL: g.getObjectByName('armL'), armR: g.getObjectByName('armR') };
    return g;
  }
  var CUSTOMER_LOOKS = [
    { shirt: 0xffffff, pants: 0x2f5fd0, pack: 0xe8453c, hair: 0x2a2230 },
    { shirt: 0x8a9a55, pants: 0x3a3d4a, hat: 'mucoi', hatc: 0x6f8a3a, hair: 0x3a2a1c },
    { shirt: 0xf5b82e, pants: 0xcdb98a, hair: 0xc9792f, hat: 'straw', hatc: 0xe8d28a, pack: 0x2f8f83 },
    { shirt: 0xf27aa8, pants: 0x2b3252, hat: 'nonla', hatc: 0xf7bcd3, hair: 0x2a2230 },
    { shirt: 0x4a86e8, pants: 0x2b3252, hair: 0x4a3322 }
  ];

  // Khách đặc biệt: nhà phê bình (trả x2, +3 sao) và du khách (trả x2,5, +2 sao)
  var VIP_LOOKS = {
    critic: { shirt: 0x1b1b2b, pants: 0x111111, hat: 'straw', hatc: 0x2a2a3a, hair: 0x2a2230 },
    tourist: { shirt: 0xff8a3d, pants: 0x2f5fd0, hat: 'nonla', hatc: 0xfff2a8, hair: 0x4a3322, pack: 0x2f8f83 }
  };
  var LK = {
    outfits: [{ id: 'apron', p: 0 }, { id: 'baba', p: 400 }, { id: 'aodai', p: 600 }, { id: 'aodaigold', g: 40 }],
    hats: [{ id: 'nonla', p: 0 }, { id: 'none', p: 0 }, { id: 'khanran', p: 150 }, { id: 'straw', p: 250 }, { id: 'chef', g: 20 }],
    hairs: [0x2a2230, 0x4a3322, 0xc9792f, 0xe8e0d0],
    colors: [0xe8453c, 0x2f8f83, 0xf5b82e, 0xf27aa8, 0x4a86e8]
  };
  function lookOpts(l) {
    l = l || {};
    var o = { shirt: LK.colors[l.color || 0] || LK.colors[0], hair: LK.hairs[l.hair || 0] || LK.hairs[0], pants: 0x2b3252 };
    var of = l.outfit || 'apron', h = l.hat || 'nonla';
    if (of === 'apron') o.apron = true;
    else if (of === 'baba') { o.outfit = 'baba'; o.pants = 0x2a2230; }
    else if (of === 'aodai') { o.outfit = 'aodai'; o.pants = 0xffffff; }
    else if (of === 'aodaigold') { o.outfit = 'aodai'; o.pants = 0xffffff; o.shirt = 0xf5c24f; }
    if (h === 'nonla') o.hat = 'nonla';
    else if (h === 'straw') { o.hat = 'straw'; o.hatc = 0xe8d28a; }
    else if (h === 'chef') { o.hat = 'mucoi'; o.hatc = 0xffffff; }
    else if (h === 'khanran') o.hat = 'khanran';
    return o;
  }

  // ---------- Đồ vật ----------
  function makeStove() {
    var g = new THREE.Group();
    var b = rb(0.9, 0.62, 0.9, 0.1, 0x6b7a94); at(b, 0, 0.31, 0); g.add(b);
    var top = rb(0.96, 0.1, 0.96, 0.04, 0x2b2f3f); at(top, 0, 0.67, 0); g.add(top);
    g.userData.flames = [];
    [-0.2, 0.2].forEach(function (oz) {
      var ring = cyl(0.2, 0.2, 0.04, 0x15161f, 20); at(ring, 0, 0.74, oz); g.add(ring);
      var fl = cyl(0.01, 0.12, 0.2, 0xff8a2b, 12, { emissive: 0xff5a10 }); at(fl, 0, 0.86, oz); g.add(fl);
      fl.userData.keep = true;
      g.userData.flames.push(fl);
      var kn = cyl(0.05, 0.05, 0.06, 0xffd24a, 12); kn.rotation.z = Math.PI / 2; at(kn, 0.48, 0.4, oz); g.add(kn);
    });
    return g;
  }
  function makePot() {
    var g = new THREE.Group();
    var st = rb(0.76, 0.3, 0.76, 0.06, 0x9b6a3f); at(st, 0, 0.15, 0); g.add(st);
    var pb = cyl(0.4, 0.36, 0.56, 0xdfe3ee, 26); at(pb, 0, 0.6, 0); g.add(pb);
    var rim = cyl(0.43, 0.43, 0.07, 0xb6bccd, 26); at(rim, 0, 0.9, 0); g.add(rim);
    var br = cyl(0.35, 0.35, 0.02, 0xc2762f, 26); at(br, 0, 0.9, 0); g.add(br);
    [-1, 1].forEach(function (s) { var h = rb(0.12, 0.08, 0.1, 0.03, 0x6b7a94); at(h, s * 0.46, 0.78, 0); g.add(h); });
    var ladle = cyl(0.02, 0.02, 0.6, 0x8a5a34, 8); ladle.rotation.z = 0.7; at(ladle, 0.28, 1.12, 0); g.add(ladle);
    return g;
  }
  function makeFridge() {
    var g = new THREE.Group();
    var b = rb(0.9, 1.5, 0.8, 0.1, 0xe3edf9); at(b, 0, 0.75, 0); g.add(b);
    var seam = rb(0.93, 0.04, 0.83, 0.02, 0x9fb3cc); at(seam, 0, 1.0, 0); g.add(seam);
    var h1 = rb(0.05, 0.28, 0.07, 0.02, 0x6b7a94); at(h1, -0.47, 1.22, 0.2); g.add(h1);
    var h2 = rb(0.05, 0.4, 0.07, 0.02, 0x6b7a94); at(h2, -0.47, 0.6, 0.2); g.add(h2);
    var top = rb(0.96, 0.08, 0.86, 0.03, 0x4aa0ff); at(top, 0, 1.52, 0); g.add(top);
    return g;
  }
  function makeCounter() {
    var g = new THREE.Group();
    var b = rb(0.8, 0.74, 1.8, 0.08, 0xdc3a2e); at(b, 0, 0.37, 0); g.add(b);
    var trim = rb(0.84, 0.08, 1.84, 0.03, 0xffc83d); at(trim, 0, 0.62, 0); g.add(trim);
    var top = rb(0.98, 0.1, 1.98, 0.04, 0xb8814c); at(top, 0, 0.8, 0); g.add(top);
    var reg = rb(0.32, 0.22, 0.38, 0.04, 0x2b2f3f); at(reg, 0.1, 0.96, 0.45); g.add(reg);
    var scr = box(0.04, 0.12, 0.24, 0x46e08a, { emissive: 0x1f9a55 }); at(scr, 0.0, 1.1, 0.45); g.add(scr);
    var bell = sph(0.08, 0xffc83d); at(bell, 0.1, 0.9, -0.4); g.add(bell);
    return g;
  }
  function makeStool() {
    var g = new THREE.Group();
    var base = cyl(0.2, 0.22, 0.05, 0x5a3820, 16); at(base, 0, 0.025, 0); g.add(base);
    var stem = cyl(0.05, 0.05, 0.4, 0x5a3820, 10); at(stem, 0, 0.25, 0); g.add(stem);
    var seat = cyl(0.23, 0.23, 0.1, 0xe8453c, 18); at(seat, 0, 0.5, 0); g.add(seat);
    return g;
  }
  function makeTable() {
    var g = new THREE.Group();
    var top = rb(1.1, 0.12, 1.1, 0.05, 0xb8814c); at(top, 0, 0.72, 0); g.add(top);
    var cloth = rb(0.94, 0.03, 0.94, 0.01, 0xe8453c); at(cloth, 0, 0.795, 0); g.add(cloth);
    var bowl = cyl(0.14, 0.09, 0.08, 0xfff6dc, 16); at(bowl, 0, 0.85, 0); g.add(bowl);
    [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(function (p) {
      var leg = cyl(0.05, 0.05, 0.68, 0x7a4b2a, 10); at(leg, p[0], 0.34, p[1]); g.add(leg);
    });
    return g;
  }

  // ---------- Món ăn 3D (dựng một lần, gộp thành 1 mesh, nhân bản khi dùng) ----------
  var FOOD_CACHE = {};
  function buildFood(id) {
    var g = new THREE.Group(), p;
    function add(m, x, y, z, rz) { at(m, x, y, z); if (rz) m.rotation.z = rz; g.add(m); return m; }
    function bowl(col, rim) {
      add(cyl(0.17, 0.1, 0.11, col, 16), 0, 0.055, 0);
      add(cyl(0.178, 0.178, 0.025, rim, 16), 0, 0.11, 0);
    }
    function plate() { add(cyl(0.22, 0.18, 0.03, 0xffffff, 18), 0, 0.015, 0); }
    if (id === 'banhmi') {
      plate();
      add(rb(0.36, 0.11, 0.13, 0.05, 0xe0a850), 0, 0.1, 0, 0.12);
      add(rb(0.32, 0.03, 0.11, 0.01, 0x5fbf4a), 0, 0.16, 0, 0.12);
      add(rb(0.3, 0.03, 0.08, 0.01, 0xc4553a), 0.01, 0.185, 0, 0.12);
    } else if (id === 'bunbo') {
      bowl(0xffffff, 0xe8453c);
      add(cyl(0.155, 0.155, 0.012, 0xd9482c, 16), 0, 0.115, 0);
      p = sph(0.12, 0xfff2cf); p.scale.set(1, 0.35, 1); add(p, 0, 0.125, 0);
      add(rb(0.09, 0.012, 0.06, 0.005, 0xb5483a), -0.05, 0.15, 0.03, 0.1);
      add(sph(0.035, 0xc9202a), 0.05, 0.16, -0.03); add(sph(0.03, 0x4fb04a), -0.05, 0.155, -0.06);
    } else if (id === 'caolau') {
      plate();
      p = sph(0.12, 0xe8c46a); p.scale.set(1, 0.5, 1); add(p, -0.04, 0.07, 0.02);
      add(rb(0.11, 0.02, 0.07, 0.008, 0xb5483a), 0.08, 0.1, -0.05, 0.2);
      add(rb(0.05, 0.02, 0.05, 0.008, 0xf3d27a), 0.1, 0.06, 0.08); add(rb(0.05, 0.02, 0.05, 0.008, 0xf3d27a), -0.1, 0.06, -0.09);
      add(sph(0.03, 0x4fb04a), -0.02, 0.13, 0.04); add(sph(0.03, 0x4fb04a), 0.04, 0.12, 0.08);
    } else if (id === 'miquang') {
      bowl(0xffffff, 0xf5a623);
      add(cyl(0.155, 0.155, 0.012, 0xf5c24f, 16), 0, 0.115, 0);
      p = sph(0.12, 0xffe08a); p.scale.set(1, 0.35, 1); add(p, 0, 0.125, 0);
      add(sph(0.04, 0xf2874a), -0.05, 0.16, 0.03); add(sph(0.025, 0xa5612c), 0.06, 0.16, 0.02);
      add(cyl(0.1, 0.1, 0.012, 0xe8c88a, 12), 0.04, 0.2, -0.05, 0.3);
    } else if (id === 'banhbeo') {
      [[-0.13, 0.08], [0.13, 0.08], [0, -0.12]].forEach(function (q) {
        add(cyl(0.1, 0.09, 0.03, 0xffffff, 12), q[0], 0.02, q[1]);
        var m2 = sph(0.07, 0xfff6e0); m2.scale.set(1, 0.4, 1); add(m2, q[0], 0.05, q[1]);
        add(sph(0.03, 0xf48a7a), q[0], 0.075, q[1]);
      });
    } else if (id === 'dirty') {
      plate();
      add(cyl(0.12, 0.08, 0.07, 0xf3ede0, 12), -0.04, 0.065, 0.02);
      add(cyl(0.012, 0.012, 0.3, 0xb8814c, 5), 0.1, 0.05, -0.04, 1.3);
      add(cyl(0.012, 0.012, 0.3, 0xb8814c, 5), 0.13, 0.05, 0.0, 1.35);
    } else if (id === 'xoi') {
      bowl(0xfff6dc, 0xe8453c);
      p = sph(0.15, 0xfffaf0); p.scale.set(1, 0.62, 1); add(p, 0, 0.13, 0);
      [[-0.05, 0.2, 0.03], [0.05, 0.19, -0.04], [0.02, 0.21, 0.06]].forEach(function (q) { add(sph(0.028, 0xf5c24f), q[0], q[1], q[2]); });
    } else if (id === 'trada') {
      add(cyl(0.095, 0.07, 0.24, 0xffd98a, 14), 0, 0.12, 0);
      add(rb(0.07, 0.07, 0.07, 0.015, 0xffffff), -0.03, 0.25, 0.01, 0.3);
      add(rb(0.06, 0.06, 0.06, 0.015, 0xeaf6ff), 0.04, 0.25, -0.02, -0.2);
      add(cyl(0.012, 0.012, 0.26, 0xe8453c, 6), 0.03, 0.3, 0, -0.25);
    } else if (id === 'pho') {
      bowl(0xffffff, 0x4aa0ff);
      add(cyl(0.155, 0.155, 0.012, 0xc98a4a, 16), 0, 0.115, 0);
      p = sph(0.12, 0xfff2cf); p.scale.set(1, 0.35, 1); add(p, 0, 0.125, 0);
      add(rb(0.09, 0.012, 0.06, 0.005, 0xd9483b), -0.05, 0.15, 0.03, 0.1);
      add(rb(0.09, 0.012, 0.06, 0.005, 0xd9483b), 0.05, 0.15, -0.02, -0.1);
      add(sph(0.03, 0x4fb04a), 0.02, 0.16, 0.06); add(sph(0.03, 0x4fb04a), -0.06, 0.155, -0.05);
    } else if (id === 'buncha') {
      plate();
      p = sph(0.11, 0xfff2cf); p.scale.set(1, 0.45, 1); add(p, -0.06, 0.06, 0);
      [[0.09, 0.07, 0.07], [0.12, 0.07, -0.05], [0.04, 0.07, -0.1]].forEach(function (q) { add(sph(0.05, 0x8a4a22), q[0], q[1], q[2]); });
      add(sph(0.03, 0x4fb04a), -0.1, 0.12, 0.06); add(sph(0.03, 0x4fb04a), -0.02, 0.12, 0.08);
    } else {
      plate();
      p = sph(0.13, 0xfffaf0); p.scale.set(1, 0.55, 1); add(p, -0.06, 0.07, 0.02);
      add(rb(0.17, 0.035, 0.11, 0.012, 0xa5612c), 0.09, 0.06, -0.03, 0.08);
      add(cyl(0.04, 0.04, 0.012, 0x7fd36a, 10), 0.0, 0.05, 0.13); add(cyl(0.04, 0.04, 0.012, 0x7fd36a, 10), 0.08, 0.05, 0.12);
    }
    var ms = []; g.traverse(function (o) { if (o.isMesh) ms.push(o); });
    collapseColored(g, ms);
    return g;
  }
  function makeFood(id) {
    var tpl = FOOD_CACHE[id] || (FOOD_CACHE[id] = buildFood(id));
    return tpl.clone();
  }
  function ico(n, sz) { return window.Icons ? Icons.html(n, sz) : ''; }

  // ---------- Trạng thái chính ----------
  var S = null;

  function init(data) {
    var stage = document.getElementById('stage');
    var labels = document.getElementById('labels');
    var canvas = document.createElement('canvas');
    stage.appendChild(canvas);
    var qlv = (data.settings && QUAL[data.settings.q]) ? data.settings.q : 'med';
    var Q0 = QUAL[qlv];
    RB_SEG = Q0.seg; SPH_W = Q0.sw; SPH_H = Q0.sh; CYL_MAX = Q0.cs;
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: Q0.aa, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8ccf5a);
    var camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 200);

    var hemi = new THREE.HemisphereLight(0xffffff, 0x9bbf6a, 1.05);
    scene.add(hemi);
    var sun = new THREE.DirectionalLight(0xfff1d6, 1.35);
    sun.position.set(-6, 20, 8);
    sun.target.position.set(6, 0, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    var sc = sun.shadow.camera; sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 60;
    sun.shadow.bias = -0.0006;
    scene.add(sun, sun.target);

    S = {
      stage: stage, labels: labels, renderer: renderer, scene: scene, camera: camera, data: data,
      bought: data.bought, obstacles: [], seats: [], customers: [], spots: {}, placed: {}, lanterns: [], flames: [],
      street: null, rival: { on: false, left: 0, next: 200, served: 0 },
      hemi: hemi, dayT: 0.35, rain: { on: false, amt: 0, next: 120 + Math.random() * 120, left: 0 }, steam: [], rainM: null, vig: null, envT: 0,
      particles: [], pops: [], vipT: 0, cat: null, staff: {}, hpads: {}, wageT: 0, st: {}, tickets: [], carry: [], carryKey: null, coins: [], coinSnd: 0, pick: 0, mk: null, hintKey: null,
      sun: sun, qLevel: qlv, q: Q0, auto: !!(data.settings && data.settings.qAuto), fps: 0, fpsN: 0, fpsT: 0, warm: 2, hintT: 0, rescueT: 0,
      t: 0, spawnT: 2, W: 1, H: 1, camT: new THREE.Vector3(6, 0, 6), v3: new THREE.Vector3()
    };
    Game.S = S;

    if (!data.sold) data.sold = {};
    if (!data.staff) data.staff = {};
    if (!data.inv) data.inv = { bread: 6, rice: 6, meat: 6, veg: 6, noodle: 4, tea: 6 };
    buildWorld();
    ITEMS.forEach(function (it) { if (S.bought[it.id]) placeItem(it.id, false); });
    refreshSign();
    buildMarket();
    ROLES.forEach(function (r) { if (lvl(r.id) > 0) addStaff(r.id); });
    buildCat();
    buildStreet();
    if ((data.story.step || 0) >= 10) buildHoiAn();
    if (isTet()) { buildTet(); if (typeof Game.notify === 'function') Game.notify(tr('tet_hello')); }

    // Chủ quán
    var pos = data.pos || { c: 6, r: 6 };
    S.pl = makeChar(lookOpts(data.look));
    S.pl.position.set(clamp(pos.c, PR, COLS - PR), 0, clamp(pos.r, PR, ROWS - PR));
    scene.add(S.pl);
    pushOut();
    S.plTag = mkLabel('name', '');
    S.plTag.textContent = data.name || '';
    S.carryG = new THREE.Group(); S.carryG.position.set(0, 0.62, 0.38); S.pl.add(S.carryG);
    S.camT.set(S.pl.position.x, 0, S.pl.position.z);
    S.walkPh = 0; S.faceY = 0;

    applyQuality(qlv);
    window.addEventListener('resize', fitCamera);
    window.addEventListener('orientationchange', function () { setTimeout(fitCamera, 200); });
    setupJoystick();
    setupKeys();

    var last = performance.now(), frame = 0;
    function loop(now) {
      requestAnimationFrame(loop);
      var raw = (now - last) / 1000;
      var cap = S.q.fps;
      if (cap && raw < 1 / cap - 0.004) return;
      last = now;
      monitorFps(raw);
      update(Math.min(raw, 0.05));
      if (S.q.shEvery > 1) { frame++; if (frame % S.q.shEvery === 0) renderer.shadowMap.needsUpdate = true; }
      renderer.render(scene, camera);
    }
    requestAnimationFrame(loop);
  }

  function applyQuality(level) {
    var q = QUAL[level] || QUAL.med;
    S.q = q; S.qLevel = level; S.warm = 2; S.fpsN = 0; S.fpsT = 0;
    var dpr = window.devicePixelRatio || 1;
    S.renderer.setPixelRatio(Math.max(0.6, Math.min(dpr, q.pr) * q.k));
    var sun = S.sun;
    sun.castShadow = q.sm > 0;
    if (q.sm > 0 && sun.shadow.mapSize.x !== q.sm) {
      sun.shadow.mapSize.set(q.sm, q.sm);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    }
    S.renderer.shadowMap.autoUpdate = q.shEvery <= 1;
    S.renderer.shadowMap.needsUpdate = true;
    fitCamera();
  }
  // Đo FPS mỗi 3 giây; nếu bật tự chọn và máy giật thì hạ một mức
  function monitorFps(raw) {
    if (raw > 0.4) { S.fpsN = 0; S.fpsT = 0; return; }
    S.fpsN++; S.fpsT += raw;
    if (S.fpsT < 3) return;
    S.fps = S.fpsN / S.fpsT; S.fpsN = 0; S.fpsT = 0;
    if (S.warm > 0) { S.warm--; return; }
    if (S.auto && S.q.minFps && S.fps < S.q.minFps) {
      var nl = S.qLevel === 'high' ? 'med' : 'low';
      applyQuality(nl);
      if (typeof Game.onQuality === 'function') Game.onQuality(nl);
    }
  }

  function fitCamera() {
    var W = S.stage.clientWidth || window.innerWidth, H = S.stage.clientHeight || window.innerHeight;
    S.W = W; S.H = H;
    S.renderer.setSize(W, H, false);
    var a = W / H, hw, hh;
    if (a < 1) { hw = 5.6; hh = hw / a; } else { hh = 6.2; hw = hh * a; }
    var c = S.camera;
    c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh;
    c.updateProjectionMatrix();
  }

  // ---------- Thế giới ----------
  function buildWorld() {
    var scene = new THREE.Group();
    S.scene.add(scene); S.world = scene;
    var grass = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), M(0x8ccf5a));
    grass.rotation.x = -Math.PI / 2; grass.position.set(6, -0.3, 7); grass.receiveShadow = true;
    scene.add(grass);

    var slab = rb(COLS + 0.5, 0.3, ROWS + 0.5, 0.08, 0xcfc7b4);
    at(slab, COLS / 2, -0.15, ROWS / 2); scene.add(slab);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(COLS, ROWS), new THREE.MeshLambertMaterial({ map: groundTexture() }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(COLS / 2, 0.002, ROWS / 2); floor.receiveShadow = true;
    scene.add(floor);

    // Tường sau bên phải (dọc trục x)
    var wr = rb(COLS + 0.6, WALL_H, 0.45, 0.06, 0xf5c24f); at(wr, COLS / 2 - 0.1, WALL_H / 2, -0.22); scene.add(wr);
    var wrBase = rb(COLS + 0.64, 0.55, 0.5, 0.06, 0x2f9a8c); at(wrBase, COLS / 2 - 0.1, 0.275, -0.22); scene.add(wrBase);
    var wrCap = rb(COLS + 0.9, 0.24, 0.72, 0.08, 0xd9532c); at(wrCap, COLS / 2 - 0.1, WALL_H + 0.08, -0.22); scene.add(wrCap);
    // Tường sau bên trái (dọc trục z)
    var wl = rb(0.45, WALL_H, ROWS_IN + 0.45, 0.06, 0xe6ab3a); at(wl, -0.22, WALL_H / 2, (ROWS_IN - 0.45) / 2); scene.add(wl);
    var wlBase = rb(0.5, 0.55, ROWS_IN + 0.5, 0.06, 0x27857a); at(wlBase, -0.22, 0.275, (ROWS_IN - 0.45) / 2); scene.add(wlBase);
    var wlCap = rb(0.72, 0.24, ROWS_IN + 0.8, 0.08, 0xc2451f); at(wlCap, -0.22, WALL_H + 0.08, (ROWS_IN - 0.45) / 2); scene.add(wlCap);
    var pillar = rb(0.62, WALL_H + 0.3, 0.62, 0.08, 0xb9772e); at(pillar, -0.2, (WALL_H + 0.3) / 2, -0.2); scene.add(pillar);

    function windowOn(wall, u) {
      var g = new THREE.Group();
      var pane = box(1.3, 1.0, 0.06, 0x24324f, { emissive: 0x3a2a10 }); g.add(pane);
      var glow = box(0.62, 0.9, 0.07, 0xffd98a, { emissive: 0xffc866 }); g.add(glow);
      var shL = box(0.34, 1.0, 0.09, 0x2f9a8c); at(shL, -0.5, 0, 0.02); g.add(shL);
      var shR = box(0.34, 1.0, 0.09, 0x2f9a8c); at(shR, 0.5, 0, 0.02); g.add(shR);
      var sill = rb(1.5, 0.1, 0.22, 0.03, 0xd9532c); at(sill, 0, -0.58, 0.08); g.add(sill);
      if (wall === 'R') { g.position.set(u, 1.55, 0.04); }
      else { g.position.set(0.04, 1.55, u); g.rotation.y = Math.PI / 2; }
      scene.add(g);
    }
    windowOn('R', 1.8); windowOn('R', 10.2);
    windowOn('L', 1.6); windowOn('L', 4.6); windowOn('L', 7.4);

    // Tường thấp phía phải và phía trước (có cổng)
    function lowWall(x0, x1, z0, z1, removable) {
      var w = Math.abs(x1 - x0), d = Math.abs(z1 - z0);
      var m = rb(w, 0.42, d, 0.05, 0xf5c24f); at(m, (x0 + x1) / 2, 0.21, (z0 + z1) / 2);
      var cap = rb(w + 0.06, 0.1, d + 0.06, 0.04, 0x2f9a8c); at(cap, (x0 + x1) / 2, 0.45, (z0 + z1) / 2);
      var ob = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) };
      S.obstacles.push(ob);
      if (removable) {
        var wg = new THREE.Group(); wg.userData.keep = true; wg.add(m, cap); scene.add(wg);
        S.eastWall = { g: wg, ob: ob };
      } else { scene.add(m); scene.add(cap); }
    }
    lowWall(COLS - 0.15, COLS + 0.15, 0, ROWS_IN + 0.15, true);
    lowWall(0, GATE0, ROWS_IN - 0.15, ROWS_IN + 0.15);
    lowWall(GATE1, COLS, ROWS_IN - 0.15, ROWS_IN + 0.15);

    // Biển hiệu: lúc đầu là tấm gỗ trống
    var sg = new THREE.Group(); sg.position.set(6, 2.0, 0.16); sg.userData.keep = true;
    var frame = rb(3.7, 0.95, 0.16, 0.07, 0x8a5a34); sg.add(frame);
    var board = rb(3.4, 0.72, 0.18, 0.06, 0x6b4426); sg.add(board);
    var face = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: signTexture(S.data.shop), transparent: true }));
    at(face, 0, 0, 0.096); sg.add(face);
    [-1.3, 1.3].forEach(function (cx) { var ch = cyl(0.025, 0.025, 0.5, 0xffd24a, 6); at(ch, cx, 0.7, -0.05); sg.add(ch); });
    scene.add(sg);
    S.signFace = face; S.signBoard = board;

    // Đèn lồng đung đưa
    function lantern(side, u) {
      var pv = new THREE.Group();
      var rope = cyl(0.012, 0.012, 0.3, 0xffd24a, 6); at(rope, 0, -0.15, 0); pv.add(rope);
      var cap1 = cyl(0.09, 0.09, 0.05, 0xffd24a, 12); at(cap1, 0, -0.32, 0); pv.add(cap1);
      var body = sph(0.27, 0xe8352a, { emissive: 0xc2261b }); body.scale.set(1, 1.2, 1); at(body, 0, -0.64, 0); pv.add(body);
      var cap2 = cyl(0.09, 0.09, 0.05, 0xffd24a, 12); at(cap2, 0, -0.98, 0); pv.add(cap2);
      var tas = cyl(0.015, 0.015, 0.22, 0xffd24a, 6); at(tas, 0, -1.12, 0); pv.add(tas);
      if (side === 'R') pv.position.set(u, WALL_H - 0.05, 0.45); else pv.position.set(0.45, WALL_H - 0.05, u);
      pv.userData = { side: side, ph: Math.random() * 6, keep: true };
      scene.add(pv); S.lanterns.push(pv);
    }
    [0.9, 3.0, 9.0, 11.1].forEach(function (u) { lantern('R', u); });
    [0.9, 3.1, 6.2, 8.2].forEach(function (u) { lantern('L', u); });

    // Cây, bụi, đèn đường, chậu cây, xe máy
    function tree(x, z, s) {
      var g = new THREE.Group();
      var tk = cyl(0.14 * s, 0.2 * s, 1.1 * s, 0x8a5a34, 8); at(tk, 0, 0.55 * s, 0); g.add(tk);
      var f1 = sph(0.8 * s, 0x4fb04a); at(f1, 0, 1.55 * s, 0); g.add(f1);
      var f2 = sph(0.55 * s, 0x62c858); at(f2, 0.35 * s, 2.05 * s, 0.1 * s); g.add(f2);
      var f3 = sph(0.5 * s, 0x58be50); at(f3, -0.3 * s, 1.9 * s, -0.2 * s); g.add(f3);
      g.position.set(x, 0, z); scene.add(g);
    }
    function bush(x, z, s) { var b = sph(0.5 * s, 0x5cc454); b.scale.y = 0.8; at(b, x, 0.35 * s, z); scene.add(b); }
    [[-2.0, 1.5, 1.1], [-2.4, 5.2, 1.0], [-1.9, 9.0, 1.2], [-2.3, 13.0, 1.0], [14.0, 2.0, 1.1], [14.3, 6.0, 1.0],
      [14.1, 10.0, 1.2], [14.2, 13.4, 1.0], [3.0, -2.2, 1.1], [9.5, -2.4, 1.2]].forEach(function (p) { tree(p[0], p[1], p[2]); });
    [[-1.0, 3.5], [-1.3, 7.3], [13.1, 4.2], [13.3, 8.2], [1.5, -1.3], [6.2, -1.4], [11.5, -1.2]].forEach(function (p) { bush(p[0], p[1], 1); });

    [[1.1, 9.95], [10.9, 9.95]].forEach(function (p) {
      var pot = cyl(0.26, 0.2, 0.4, 0xc2562f, 14); at(pot, p[0], 0.2, p[1]); scene.add(pot);
      var l1 = sph(0.3, 0x3aa35f); at(l1, p[0], 0.62, p[1]); scene.add(l1);
      var l2 = sph(0.2, 0x4fc16d); at(l2, p[0] + 0.14, 0.82, p[1] + 0.05); scene.add(l2);
    });
    var lampG = new THREE.Group();
    var pole = cyl(0.05, 0.07, 2.6, 0x2a2d3e, 10); at(pole, 0, 1.3, 0); lampG.add(pole);
    var head = sph(0.2, 0xffe08a, { emissive: 0xffc24a }); at(head, 0, 2.7, 0); lampG.add(head);
    lampG.position.set(0.7, 0, 10.4); scene.add(lampG);

    var bike = new THREE.Group();
    [-0.55, 0.55].forEach(function (bx) {
      var w = cyl(0.28, 0.28, 0.1, 0x1b1b24, 18); w.rotation.x = Math.PI / 2; at(w, bx, 0.28, 0); bike.add(w);
      var hub = cyl(0.1, 0.1, 0.12, 0x9aa0b8, 10); hub.rotation.x = Math.PI / 2; at(hub, bx, 0.28, 0); bike.add(hub);
    });
    var bb = rb(0.9, 0.3, 0.3, 0.1, 0xe8453c); at(bb, 0, 0.55, 0); bike.add(bb);
    var seat = rb(0.5, 0.12, 0.28, 0.05, 0x15161f); at(seat, -0.15, 0.78, 0); bike.add(seat);
    var fork = cyl(0.03, 0.03, 0.6, 0x2a2d3e, 6); fork.rotation.z = -0.3; at(fork, 0.55, 0.6, 0); bike.add(fork);
    var hl = sph(0.07, 0xffe08a, { emissive: 0xffc24a }); at(hl, 0.7, 0.95, 0); bike.add(hl);
    bike.position.set(9.4, 0, 10.35); bike.rotation.y = 0.15; scene.add(bike);

    // Quầy nhập hàng trên vỉa hè
    var stall = new THREE.Group(); stall.position.set(3.0, 0, 10.75);
    var sb = rb(1.8, 0.5, 0.5, 0.06, 0xb8814c); at(sb, 0, 0.25, 0); stall.add(sb);
    [[-0.55, 0xe8453c], [0, 0x4fb04a], [0.55, 0xf5c24f]].forEach(function (c) {
      var cr = rb(0.4, 0.26, 0.36, 0.05, c[1]); at(cr, c[0], 0.63, 0); stall.add(cr);
    });
    [-0.85, 0.85].forEach(function (px) { var po = cyl(0.04, 0.04, 1.5, 0x7a4b2a, 8); at(po, px, 0.75, 0.2); stall.add(po); });
    var aw = rb(2.1, 0.08, 0.9, 0.04, 0xe8453c); at(aw, 0, 1.52, 0.1); stall.add(aw);
    scene.add(stall);
    S.obstacles.push({ x0: 2.1, x1: 3.9, z0: 10.5, z1: 11.0 });
    mergeStatic(scene);
  }

  function refreshSign() {
    var on = !!S.bought.sign;
    S.signFace.visible = on;
  }

  // ---------- Nhãn DOM bám theo vật thể 3D ----------
  function mkLabel(cls, html) {
    var el = document.createElement('div');
    el.className = 'lbl ' + cls;
    el.innerHTML = html;
    S.labels.appendChild(el);
    return el;
  }
  function proj(x, y, z) {
    var v = S.v3;
    v.set(x, y, z).project(S.camera);
    return { x: (v.x * 0.5 + 0.5) * S.W, y: (-v.y * 0.5 + 0.5) * S.H, vis: v.z < 1 };
  }
  function place(el, x, y, z) {
    var p = proj(x, y, z);
    el.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translate(-50%,-100%)';
    el.style.display = p.vis ? '' : 'none';
  }
  function floatText(x, y, z, str, cls) {
    var p = proj(x, y, z);
    var el = document.createElement('div');
    el.className = 'lbl float ' + (cls || '');
    el.textContent = str;
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    S.labels.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1000);
  }

  // ---------- Va chạm ----------
  function blockedAt(x, z) {
    if (x < PR || x > COLS - PR || z < PR || z > ROWS - PR) return true;
    for (var i = 0; i < S.obstacles.length; i++) {
      var o = S.obstacles[i];
      var cx = clamp(x, o.x0, o.x1), cz = clamp(z, o.z0, o.z1);
      var dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz < PR * PR) return true;
    }
    return false;
  }
  // Đẩy người chơi ra khỏi vật vừa đặt xuống
  function pushOut() {
    var p = S.pl.position;
    if (!blockedAt(p.x, p.z)) return;
    for (var rad = 0.1; rad < 3; rad += 0.1) {
      for (var a = 0; a < 12; a++) {
        var ang = a * Math.PI / 6;
        var nx = p.x + Math.cos(ang) * rad, nz = p.z + Math.sin(ang) * rad;
        if (!blockedAt(nx, nz)) { p.x = nx; p.z = nz; return; }
      }
    }
  }

  // ---------- Đặt đồ vật ----------
  function applyExpansion() {
    if (S.expanded) return;
    S.expanded = true;
    var tx = groundTexture(); tx.repeat.set(8 / 12, 1);      // lấy phần nền cùng kiểu
    var ext = new THREE.Group(); S.scene.add(ext); S.ext = ext;
    var X0 = 12, X1 = 20, cx = (X0 + X1) / 2;
    COLS = X1;
    var slab = rb(8.4, 0.3, ROWS + 0.5, 0.08, 0xcfc7b4); at(slab, cx, -0.15, ROWS / 2); ext.add(slab);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(8, ROWS), new THREE.MeshLambertMaterial({ map: tx }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(cx, 0.002, ROWS / 2); floor.receiveShadow = true; ext.add(floor);
    var wr = rb(8.2, WALL_H, 0.45, 0.06, 0xf5c24f); at(wr, cx + 0.2, WALL_H / 2, -0.22); ext.add(wr);
    var wb = rb(8.24, 0.55, 0.5, 0.06, 0x2f9a8c); at(wb, cx + 0.2, 0.275, -0.22); ext.add(wb);
    var wc = rb(8.5, 0.24, 0.72, 0.08, 0xd9532c); at(wc, cx + 0.2, WALL_H + 0.08, -0.22); ext.add(wc);
    var pil = rb(0.62, WALL_H + 0.3, 0.62, 0.08, 0xb9772e); at(pil, X1 + 0.1, (WALL_H + 0.3) / 2, -0.2); ext.add(pil);
    [14.2, 17.8].forEach(function (u) {
      var g = new THREE.Group();
      var pane = box(1.3, 1.0, 0.06, 0x24324f, { emissive: 0x3a2a10 }); g.add(pane);
      var glow = box(0.62, 0.9, 0.07, 0xffd98a, { emissive: 0xffc866 }); g.add(glow);
      var shL = box(0.34, 1.0, 0.09, 0x2f9a8c); at(shL, -0.5, 0, 0.02); g.add(shL);
      var shR = box(0.34, 1.0, 0.09, 0x2f9a8c); at(shR, 0.5, 0, 0.02); g.add(shR);
      var sill = rb(1.5, 0.1, 0.22, 0.03, 0xd9532c); at(sill, 0, -0.58, 0.08); g.add(sill);
      g.position.set(u, 1.55, 0.04); ext.add(g);
    });
    [13.4, 16.0, 19.0].forEach(function (u) {
      var pv = new THREE.Group();
      var rope = cyl(0.012, 0.012, 0.3, 0xffd24a, 6); at(rope, 0, -0.15, 0); pv.add(rope);
      var body = sph(0.27, 0xe8352a, { emissive: 0xc2261b }); body.scale.set(1, 1.2, 1); at(body, 0, -0.64, 0); pv.add(body);
      var tas = cyl(0.015, 0.015, 0.22, 0xffd24a, 6); at(tas, 0, -1.12, 0); pv.add(tas);
      pv.position.set(u, WALL_H - 0.05, 0.45);
      pv.userData = { side: 'R', ph: Math.random() * 6, keep: true };
      ext.add(pv); S.lanterns.push(pv);
    });
    function lw(x0, x1, z0, z1) {
      var w = x1 - x0, d = z1 - z0;
      var m = rb(w, 0.42, d, 0.05, 0xf5c24f); at(m, (x0 + x1) / 2, 0.21, (z0 + z1) / 2); ext.add(m);
      var cap = rb(w + 0.06, 0.1, d + 0.06, 0.04, 0x2f9a8c); at(cap, (x0 + x1) / 2, 0.45, (z0 + z1) / 2); ext.add(cap);
      S.obstacles.push({ x0: x0, x1: x1, z0: z0, z1: z1 });
    }
    lw(X1 - 0.15, X1 + 0.15, 0, ROWS_IN + 0.15);
    lw(X0, X1, ROWS_IN - 0.15, ROWS_IN + 0.15);
    // bỏ tường thấp ở giữa để thông hai khu
    if (S.eastWall) {
      S.scene.remove(S.eastWall.g);
      var oi = S.obstacles.indexOf(S.eastWall.ob);
      if (oi >= 0) S.obstacles.splice(oi, 1);
      S.eastWall = null;
    }
    mergeStatic(ext);
    S.sun.position.x += 4; S.sun.target.position.x += 4;
  }

  function placeItem(id, animate) {
    if (S.placed[id]) return;
    var it = DEF[id], g = null;
    if (it.kind === 'expand') { applyExpansion(); S.placed[id] = []; if (animate) burst(it.x, 0.8, it.z); return; }
    if (it.kind === 'sign') { refreshSign(); S.placed[id] = []; return; }
    if (it.kind === 'stove') {
      g = makeStove();
      g.userData.flames.forEach(function (f) { S.flames.push(f); });
    } else if (it.kind === 'pot') g = makePot();
    else if (it.kind === 'counter') g = makeCounter();
    else if (it.kind === 'fridge') g = makeFridge();
    else if (it.kind === 'table') {
      g = makeTable();
      [-1, 1].forEach(function (side) {
        var st = makeStool();
        st.position.set(side * 0.8, 0, 0);
        g.add(st);
        S.obstacles.push({ x0: it.x + side * 0.8 - 0.22, x1: it.x + side * 0.8 + 0.22, z0: it.z - 0.22, z1: it.z + 0.22 });
        S.seats.push({ x: it.x + side * 0.8, z: it.z, side: side, table: id, taken: false });
      });
    }
    g.position.set(it.x, 0, it.z);
    S.scene.add(g);
    S.placed[id] = [g];
    S.obstacles.push({ x0: it.x - it.w / 2, x1: it.x + it.w / 2, z0: it.z - it.d / 2, z1: it.z + it.d / 2 });
    mergeStatic(g);
    if (it.kind === 'stove' || it.kind === 'pot') initStation(id);
    if (animate) { g.scale.setScalar(0.2); S.pops.push({ g: g, t: 0 }); }
  }

  function visibleIds() {
    var out = [];
    for (var i = 0; i < ITEMS.length && out.length < 3; i++) {
      var it = ITEMS[i];
      if (S.bought[it.id] || (it.req && !S.bought[it.req])) continue;
      out.push(it.id);
    }
    return out;
  }

  function spotFor(it) {
    var sp = S.spots[it.id];
    if (sp) return sp;
    var g = new THREE.Group();
    var padMat = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.4, depthWrite: false });
    var pad = new THREE.Mesh(new THREE.BoxGeometry(it.w + 0.5, 0.04, it.d + 0.5), padMat);
    pad.position.y = 0.03; g.add(pad);
    var edgeMat = new THREE.MeshBasicMaterial({ color: 0xfff6dc, transparent: true, opacity: 0.9, depthWrite: false });
    var ex = (it.w + 0.5) / 2, ez = (it.d + 0.5) / 2;
    [[0, -ez, it.w + 0.5, 0.06], [0, ez, it.w + 0.5, 0.06], [-ex, 0, 0.06, it.d + 0.5], [ex, 0, 0.06, it.d + 0.5]].forEach(function (e) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(e[2], 0.05, e[3]), edgeMat);
      m.position.set(e[0], 0.05, e[1]); g.add(m);
    });
    var arrowMat = new THREE.MeshLambertMaterial({ color: 0xffd24a, emissive: 0xc79a1a });
    var arrow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 4), arrowMat);
    arrow.rotation.x = Math.PI; arrow.position.y = 1.7; g.add(arrow);
    g.position.set(it.x, 0, it.z);
    S.scene.add(g);
    var lbl = mkLabel('spot', '<span class="sn"></span><b class="sc"></b>');
    var ring = mkLabel('ring', '');
    sp = { g: g, padMat: padMat, arrow: arrow, lbl: lbl, ring: ring, name: lbl.querySelector('.sn'), cost: lbl.querySelector('.sc'), prog: 0, warn: -9999, ok: null };
    sp.name.textContent = it.icon + ' ' + tr('item_' + it.id);
    sp.cost.textContent = '💰 ' + fmt(it.cost);
    S.spots[it.id] = sp;
    return sp;
  }

  function relabel() {
    if (!S) return;
    for (var id in S.spots) { var sp = S.spots[id]; if (sp) sp.name.textContent = DEF[id].icon + ' ' + tr('item_' + id); }
    if (S.mk) S.mk.name.textContent = '🛒 ' + tr('market');
    S.hintKey = null; S.hintT = 0;
  }

  function burst(x, y, z) {
    for (var i = 0; i < S.q.burst; i++) {
      var m = new THREE.Mesh(PART_GEO, PART_MAT);
      m.position.set(x, y, z);
      var a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 1.6;
      S.scene.add(m);
      S.particles.push({ m: m, vx: Math.cos(a) * sp, vy: 2.2 + Math.random() * 1.6, vz: Math.sin(a) * sp, life: 0.7 });
    }
  }

  function buy(it) {
    var d = S.data;
    d.money -= it.cost;
    S.bought[it.id] = true;
    placeItem(it.id, true);
    pushOut();
    floatText(it.x, 1.4, it.z, '-' + fmt(it.cost), 'neg');
    burst(it.x, 0.8, it.z);
    var sp = S.spots[it.id];
    if (sp) {
      S.scene.remove(sp.g);
      if (sp.lbl.parentNode) sp.lbl.parentNode.removeChild(sp.lbl);
      if (sp.ring.parentNode) sp.ring.parentNode.removeChild(sp.ring);
      delete S.spots[it.id];
    }
    if (window.Sound) Sound.play('buy');
    Game.snapshot();
    if (window.Save) Save.write();
    changed();
  }

  function updateSpots(dt) {
    var pp = S.pl.position, vis = visibleIds(), money = S.data.money;
    for (var i = 0; i < ITEMS.length; i++) {
      var it = ITEMS[i];
      if (S.bought[it.id]) continue;
      var show = vis.indexOf(it.id) >= 0;
      var sp = S.spots[it.id];
      if (!show) {
        if (sp) { sp.g.visible = false; sp.lbl.style.display = 'none'; sp.ring.style.display = 'none'; sp.prog = 0; }
        continue;
      }
      sp = spotFor(it);
      sp.g.visible = true;
      var can = money >= it.cost;
      if (sp.ok !== can) {
        sp.ok = can;
        sp.padMat.color.setHex(can ? 0xffd24a : 0xff6b57);
        sp.cost.className = 'sc' + (can ? '' : ' no');
      }
      var pulse = 0.5 + 0.5 * Math.sin(S.t * 4);
      sp.padMat.opacity = 0.28 + 0.22 * pulse;
      sp.arrow.position.y = 1.7 + 0.18 * Math.sin(S.t * 4);
      sp.arrow.rotation.y += dt * 2;
      place(sp.lbl, it.x, 2.1, it.z);

      var inside = Math.abs(pp.x - it.x) < it.w / 2 + 0.25 && Math.abs(pp.z - it.z) < it.d / 2 + 0.25;
      if (inside) {
        if (can) {
          sp.prog += dt / 0.9;
          if (sp.prog >= 1) { buy(it); continue; }
        } else {
          sp.prog = 0;
          if (S.t - sp.warn > 2.2) {
            sp.warn = S.t;
            floatText(it.x, 1.6, it.z, tr('no_money'), 'neg');
            if (window.Sound) Sound.play('error');
          }
        }
      } else {
        sp.prog = Math.max(0, sp.prog - dt * 2);
      }
      if (sp.prog > 0.001) {
        sp.ring.style.display = '';
        sp.ring.style.setProperty('--p', Math.min(1, sp.prog).toFixed(3));
        place(sp.ring, it.x, 1.0, it.z);
      } else {
        sp.ring.style.display = 'none';
      }
    }
  }

  // ---------- Nguyên liệu và kho ----------
  function capIng() { return S.bought.fridge ? 16 : 6; }
  function canCook(dish) {
    if (!S.bought[dish.st]) return false;
    if (dish.ch && (S.data.story.step || 0) < (dish.ch - 1) * 5) return false;
    var iv = S.data.inv;
    for (var k in dish.need) if ((iv[k] || 0) < dish.need[k]) return false;
    return true;
  }
  function cookable() { return DISHES.filter(canCook); }
  function dist2(a, x, z) { var dx = a.x - x, dz = a.z - z; return dx * dx + dz * dz; }

  // Quầy nhập hàng (đứng lên để mua nguyên liệu, mỗi lần một đơn vị, loại đang thiếu nhất trước)
  function buildMarket() {
    var it = { x: 3.0, z: 9.9, w: 1.8, d: 0.9 };
    var g = new THREE.Group();
    var padMat = new THREE.MeshBasicMaterial({ color: 0x6fd36a, transparent: true, opacity: 0.4, depthWrite: false });
    var pad = new THREE.Mesh(new THREE.BoxGeometry(it.w + 0.5, 0.04, it.d + 0.5), padMat); pad.position.y = 0.03; g.add(pad);
    var arrow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 4), new THREE.MeshLambertMaterial({ color: 0x6fd36a, emissive: 0x2f8f3a }));
    arrow.rotation.x = Math.PI; arrow.position.y = 1.7; g.add(arrow);
    g.position.set(it.x, 0, it.z);
    S.scene.add(g);
    var lbl = mkLabel('spot mk', '<span class="sn"></span><b class="sc"></b>');
    S.mk = { x: it.x, z: it.z, w: it.w, d: it.d, padMat: padMat, arrow: arrow, lbl: lbl, name: lbl.querySelector('.sn'), sc: lbl.querySelector('.sc'),
      buyT: 0, spent: 0, lastF: 0, warn: -99, dirty: false, lblT: 0, n: 0 };
    S.mk.name.textContent = '🛒 ' + tr('market');
  }
  function buyOne() {
    var iv = S.data.inv, cap = capIng(), ids = [];
    ING_IDS.forEach(function (k) { if ((iv[k] || 0) < cap) ids.push(k); });
    if (!ids.length) return 0;
    ids.sort(function (a, b) { return (iv[a] || 0) - (iv[b] || 0); });
    for (var i = 0; i < ids.length; i++) {
      var c = ING[ids[i]].cost;
      if (S.data.money >= c) { S.data.money -= c; iv[ids[i]] = (iv[ids[i]] || 0) + 1; return c; }
    }
    return -1;
  }
  function updateMarket(dt) {
    var M = S.mk, pp = S.pl.position;
    M.padMat.opacity = 0.28 + 0.22 * (0.5 + 0.5 * Math.sin(S.t * 4));
    M.arrow.position.y = 1.7 + 0.18 * Math.sin(S.t * 4);
    M.arrow.rotation.y += dt * 2;
    place(M.lbl, M.x, 2.1, M.z);
    var inside = Math.abs(pp.x - M.x) < M.w / 2 + 0.25 && Math.abs(pp.z - M.z) < M.d / 2 + 0.25;
    if (inside) {
      M.buyT -= dt;
      if (M.buyT <= 0) {
        M.buyT = 0.1;
        var r = buyOne();
        if (r > 0) { M.spent += r; M.dirty = true; M.n++; if (M.n % 3 === 0 && window.Sound) Sound.play('click'); }
        else if (r < 0 && S.t - M.warn > 2.2) {
          M.warn = S.t;
          floatText(M.x, 1.6, M.z, tr('no_money'), 'neg');
          if (window.Sound) Sound.play('error');
        }
      }
    }
    if (M.spent > 0 && (!inside || S.t - M.lastF > 0.8)) {
      floatText(M.x, 1.5, M.z, '-' + fmt(M.spent), 'neg');
      M.spent = 0; M.lastF = S.t; changed();
    }
    if (!inside && M.dirty) { M.dirty = false; if (window.Save) Save.write(); }
    M.lblT -= dt;
    if (M.lblT <= 0) {
      M.lblT = 0.4;
      var iv = S.data.inv, h = '';
      ING_IDS.forEach(function (k) { var n = iv[k] || 0; h += '<span class="' + (n ? '' : 'z') + '">' + ico(k, 16) + n + '</span> '; });
      M.sc.innerHTML = h;
    }
  }

  // ---------- Bếp: nhận đơn, nấu, món ra ----------
  function initStation(id) {
    if (S.st[id]) return;
    var it = DEF[id];
    var st = { id: id, claim: {}, cooking: null, ready: [], rkey: '', ring: mkLabel('ring', '') };
    st.ring.style.display = 'none';
    // bàn nhỏ để món ra, đặt phía trước bếp
    var pg = new THREE.Group();
    var top = cyl(0.34, 0.34, 0.06, 0xb8814c, 18); at(top, 0, 0.78, 0); pg.add(top);
    var rim = cyl(0.36, 0.36, 0.02, 0xe8453c, 18); at(rim, 0, 0.815, 0); pg.add(rim);
    var stem = cyl(0.05, 0.05, 0.72, 0x7a4b2a, 8); at(stem, 0, 0.38, 0); pg.add(stem);
    var base = cyl(0.2, 0.22, 0.04, 0x5a3820, 14); at(base, 0, 0.02, 0); pg.add(base);
    mergeStatic(pg);
    st.slots = new THREE.Group(); st.slots.position.y = 0.83; pg.add(st.slots);
    st.px = it.x + 0.95; st.pz = it.z;
    pg.position.set(st.px, 0, st.pz);
    S.scene.add(pg);
    S.obstacles.push({ x0: st.px - 0.3, x1: st.px + 0.3, z0: st.pz - 0.3, z1: st.pz + 0.3 });
    S.st[id] = st;
  }
  function updateKitchen(dt) {
    for (var id in S.st) {
      var st = S.st[id], it = DEF[id];
      if (st.cooking) {
        var ck = st.cooking;
        ck.t += dt * cookFactor();
        if (ck.t >= ck.dish.time) {
          st.ready.push(ck.dish.id);
          var ti = S.tickets.indexOf(ck.tk);
          if (ti >= 0) S.tickets.splice(ti, 1);
          if (ck.tk.online) { st.claim[ck.dish.id] = (st.claim[ck.dish.id] || 0) + 1; ck.tk.done = true; }
          st.cooking = null;
          floatText(st.px, 1.5, st.pz, '✔', '');
          if (window.Sound) Sound.play('click');
        }
      }
      if (!st.cooking && st.ready.length < 3) {
        for (var i = 0; i < S.tickets.length; i++) {
          var tk = S.tickets[i];
          if (tk.cooking) continue;
          var dish = DD[tk.dish];
          if (dish.st !== id) continue;
          if (!canCook(dish)) { tk.short = true; continue; }
          tk.short = false; tk.cooking = true;
          for (var k in dish.need) S.data.inv[k] -= dish.need[k];
          st.cooking = { dish: dish, t: 0, tk: tk };
          break;
        }
      }
      if (st.cooking) {
        st.ring.style.display = '';
        st.ring.style.setProperty('--p', Math.min(1, st.cooking.t / st.cooking.dish.time).toFixed(3));
        place(st.ring, it.x, 1.7, it.z);
      } else {
        st.ring.style.display = 'none';
      }
      var key = st.ready.join(',');
      if (key !== st.rkey) {
        st.rkey = key;
        while (st.slots.children.length) st.slots.remove(st.slots.children[0]);
        var SL = [[0, -0.14], [-0.13, 0.1], [0.13, 0.1]];
        st.ready.forEach(function (d, n) {
          var f = makeFood(d); f.position.set(SL[n][0], 0, SL[n][1]); f.scale.setScalar(0.95);
          st.slots.add(f);
        });
      }
    }
  }

  // ---------- Người chơi: lấy món ở bếp, bưng tới bàn ----------
  function serve(cu) {
    if (cu.tk) {
      var ti = S.tickets.indexOf(cu.tk);
      if (ti >= 0 && !cu.tk.cooking) S.tickets.splice(ti, 1);
      cu.tk = null;
    }
    cu.state = 'eat';
    var tb0 = DEF[cu.seat.table];
    cu.food = makeFood(cu.dish);
    cu.food.position.set(tb0.x + cu.seat.side * 0.3, 0.81, tb0.z);
    cu.food.rotation.y = cu.seat.side * 1.2;
    S.scene.add(cu.food);
    cu.timer = 3.5 + Math.random() * 2;
    cu.served = Math.max(0, cu.pat / cu.patMax);
    setBubble(cu, '😋', '');
    place(cu.bubble, cu.x, 2.0, cu.z);
    if (window.Sound) Sound.play('buy');
  }
  function updateService(dt) {
    var pp = S.pl.position, i;
    S.pick -= dt;
    if (S.pick <= 0 && S.carry.length < 3 + ownerLv('carry')) {
      for (var id in S.st) {
        var st = S.st[id];
        if (!st.ready.length || dist2(pp, st.px, st.pz) >= 1.35 * 1.35) continue;
        var ri = -1;
        for (var q = 0; q < st.ready.length; q++) if (availReady(st, st.ready[q]) > 0) { ri = q; break; }
        if (ri < 0) continue;
        S.carry.push(st.ready.splice(ri, 1)[0]);
        S.pick = 0.25;
        if (window.Sound) Sound.play('click');
        break;
      }
    }
    // dọn bàn bẩn khi đứng gần
    for (i = 0; i < S.seats.length; i++) {
      var sd = S.seats[i];
      if (!sd.dirty || sd.claimed) continue;
      sd.dirtyT = (sd.dirtyT || 0) + dt;
      if (sd.dirtyT >= 60) { cleanSeat(sd); continue; }
      var tb1 = DEF[sd.table];
      if (dist2(pp, tb1.x, tb1.z) < 1.6 * 1.6) {
        sd.cleanT = (sd.cleanT || 0) + dt;
        if (sd.cleanT >= 0.5) cleanSeat(sd);
      } else sd.cleanT = 0;
    }
    if (S.carry.length) {
      for (i = 0; i < S.customers.length; i++) {
        var cu = S.customers[i];
        if (cu.state !== 'wait') continue;
        var tb = DEF[cu.seat.table];
        if (dist2(pp, tb.x, tb.z) > 1.5 * 1.5) continue;
        var ix = S.carry.indexOf(cu.dish);
        if (ix < 0) continue;
        S.carry.splice(ix, 1);
        serve(cu);
      }
    }
    var ck = S.carry.join(',');
    if (ck !== S.carryKey) {
      S.carryKey = ck;
      while (S.carryG.children.length) S.carryG.remove(S.carryG.children[0]);
      S.carry.forEach(function (d, i) {
        var f = makeFood(d); f.scale.setScalar(1.25); f.position.set(0, i * 0.2, 0); f.rotation.y = i * 0.5;
        S.carryG.add(f);
      });
    }
  }

  // ---------- Tiền bay ----------
  function credit(v) { if (v > 0) { S.data.money += v; changed(); } }
  function spawnCoins(x, z, amt) {
    var n = clamp(Math.round(amt / 8), 3, 7), per = Math.floor(amt / n), rest = amt - per * n;
    for (var i = 0; i < n; i++) {
      var m = new THREE.Mesh(COIN_GEO, COIN_MAT);
      m.position.set(x, 1.3, z); m.visible = false;
      S.scene.add(m);
      S.coins.push({ m: m, t: -i * 0.08, v: per + (i === 0 ? rest : 0), x0: x, z0: z, ox: (Math.random() - 0.5) * 0.9, oz: (Math.random() - 0.5) * 0.9 });
    }
  }
  function coinTarget() {
    var c = DEF.counter;
    if (S.staff.cashier && c) return { x: c.x, y: 1.0, z: c.z };
    var p = S.pl.position;
    return { x: p.x, y: 1.1, z: p.z };
  }
  function updateCoins(dt) {
    var pp = coinTarget();
    for (var i = S.coins.length - 1; i >= 0; i--) {
      var c = S.coins[i];
      c.t += dt;
      if (c.t < 0) continue;
      c.m.visible = true;
      if (c.t < 0.4) {
        var k = c.t / 0.4;
        c.m.position.set(c.x0 + c.ox * k, 1.3 + 1.1 * Math.sin(k * Math.PI / 2), c.z0 + c.oz * k);
      } else {
        var u = Math.min(1, (c.t - 0.4) / 0.45); u = u * u;
        var sx = c.x0 + c.ox, sz = c.z0 + c.oz;
        c.m.position.set(sx + (pp.x - sx) * u, 2.4 + (pp.y - 2.4) * u, sz + (pp.z - sz) * u);
      }
      c.m.rotation.y += dt * 12;
      if (c.t >= 0.85) {
        credit(c.v);
        if (window.Sound && S.t - S.coinSnd > 0.12) { S.coinSnd = S.t; Sound.play('coin'); }
        S.scene.remove(c.m);
        S.coins.splice(i, 1);
      }
    }
  }
  // Trước khi lưu: cộng luôn số tiền các đồng xu còn đang bay (đồng xu vẫn bay tiếp, chỉ không cộng lần nữa)
  function flushCoins() {
    for (var i = 0; i < S.coins.length; i++) { credit(S.coins[i].v); S.coins[i].v = 0; }
  }

  // ---------- Gợi ý và cứu hộ ----------
  function updateHud(dt) {
    S.hintT -= dt;
    if (S.hintT > 0) return;
    S.hintT = 0.4;
    var key = '', anyReady = false, id;
    for (id in S.st) if (S.st[id].ready.length) anyReady = true;
    var stuck = false;
    if (S.bought.stove) {
      var none = !cookable().length;
      if (S.carry.length) key = 'hint_serve';
      else if (anyReady) key = 'hint_pick';
      else if (none) key = 'hint_restock';
      else if (!S.staff.cleaner && S.seats.some(function (q) { return q.dirty; })) key = 'hint_clean';
      else if (S.rival.on) key = 'hint_rival';
      stuck = none && !anyReady && !S.carry.length && !S.tickets.length && S.data.money < 2;
    }
    if (key !== S.hintKey) {
      S.hintKey = key;
      var el = document.getElementById('hint');
      if (el) { el.textContent = key ? tr(key) : ''; el.classList.toggle('hidden', !key); }
    }
    // Hết cả tiền lẫn hàng: bà Tư gửi giúp ít gạo và trà để khỏi bí
    if (stuck) {
      S.rescueT += 0.4;
      if (S.rescueT >= 4) {
        S.rescueT = 0;
        S.data.inv.rice = Math.min(capIng(), (S.data.inv.rice || 0) + 3);
        S.data.inv.tea = Math.min(capIng(), (S.data.inv.tea || 0) + 3);
        if (typeof Game.notify === 'function') Game.notify(tr('rescue'));
      }
    } else {
      S.rescueT = 0;
    }
  }

  // ---------- Khách ----------
  function freeSeats() {
    var out = [];
    for (var i = 0; i < S.seats.length; i++) if (!S.seats[i].taken && !S.seats[i].dirty) out.push(S.seats[i]);
    return out;
  }
  function spawnCustomer() {
    var free = freeSeats();
    if (!free.length) return;
    var seat = free[Math.floor(Math.random() * free.length)];
    seat.taken = true;
    var sx = LANE + (Math.random() * 2 - 1) * 1.6, sz = 13.8;
    var vip = null;
    if (S.t - S.vipT > 90 && Math.random() < ((S.data.story.step >= 10 && (S.nightF || 0) > 0.5) ? 0.55 : 0.3)) { vip = Math.random() < 0.5 ? 'critic' : 'tourist'; S.vipT = S.t; }
    var g = makeChar(vip ? VIP_LOOKS[vip] : CUSTOMER_LOOKS[Math.floor(Math.random() * CUSTOMER_LOOKS.length)]);
    g.position.set(sx, 0, sz);
    S.scene.add(g);
    var cz = seat.z + 1.2;
    S.customers.push({
      g: g, x: sx, z: sz, seat: seat, state: 'in', i: 0, ph: Math.random() * 6, timer: 0, bubble: null, pb: null,
      vip: vip, dish: null, tk: null, food: null, assigned: null, pat: 0, patMax: Math.round(55 * hostPat() * (vip ? 1.4 : 1) * (S.rival.on ? 0.85 : 1)), served: 0, pbw: -1, shFlag: false,
      path: [{ x: LANE, z: 10.3 }, { x: LANE, z: cz }, { x: seat.x, z: cz }, { x: seat.x, z: seat.z }]
    });
  }
  function setPose(g, kind, ph) {
    var u = g.userData;
    if (kind === 'walk') {
      var s = Math.sin(ph) * 0.7;
      u.legL.rotation.x = s; u.legR.rotation.x = -s; u.armL.rotation.x = -s; u.armR.rotation.x = s;
      g.position.y = Math.abs(Math.sin(ph)) * 0.05;
    } else if (kind === 'sit') {
      u.legL.rotation.x = -1.45; u.legR.rotation.x = -1.45; u.armL.rotation.x = -0.5; u.armR.rotation.x = -0.5;
      g.position.y = 0.28;
    } else {
      u.legL.rotation.x = 0; u.legR.rotation.x = 0; u.armL.rotation.x = 0; u.armR.rotation.x = 0;
      g.position.y = 0;
    }
  }
  function faceTo(g, dx, dz, k) {
    var target = Math.atan2(dx, dz);
    var cur = g.rotation.y;
    var diff = Math.atan2(Math.sin(target - cur), Math.cos(target - cur));
    g.rotation.y = cur + diff * k;
  }
  function setBubble(cu, html, cls) {
    if (!cu.bubble) cu.bubble = mkLabel('bubble', '');
    cu.bubble.className = 'lbl bubble ' + (cls || '');
    cu.bubble.innerHTML = html;
    cu.pb = cu.bubble.querySelector('.pb b');
    cu.pbw = -1; cu.shFlag = false;
  }
  function dropBubble(cu) {
    if (cu.bubble && cu.bubble.parentNode) cu.bubble.parentNode.removeChild(cu.bubble);
    cu.bubble = null; cu.pb = null;
  }
  function chooseDish() {
    var pool = cookable();
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }
  function startOrder(cu) {
    var d = chooseDish();
    if (d && cu.vip) { var pl = cookable().sort(function (a, b) { return b.price - a.price; }); d = pl[0]; }
    if (!d) { leave(cu, false); return; }
    cu.dish = d.id; cu.pat = cu.patMax;
    cu.tk = { dish: d.id, cooking: false, short: false };
    S.tickets.push(cu.tk);
    setBubble(cu, (cu.vip ? '<span class="em">👑</span>' : '') + '<span class="em">' + ico(d.id, 30) + '</span><i class="pb"><b></b></i>', '');
    cu.state = 'wait';
    if (window.Sound) Sound.play('click');
  }
  function leave(cu, angry) {
    if (cu.tk) {
      var ti = S.tickets.indexOf(cu.tk);
      if (ti >= 0 && !cu.tk.cooking) S.tickets.splice(ti, 1);
      cu.tk = null;
    }
    if (angry) {
      var loss = cu.vip === 'critic' ? 3 : 1;
      S.data.stars = Math.max(0, S.data.stars - loss);
      floatText(cu.x, 2.3, cu.z, '😡 -' + loss + '⭐', 'neg');
      if (window.Sound) Sound.play('error');
      changed();
    }
    dropBubble(cu);
    if (cu.food) { S.scene.remove(cu.food); cu.food = null; }
    cu.state = 'out';
    cu.seat.taken = false;
    setPose(cu.g, 'walk', 0);
    var cz = cu.seat.z + 1.2;
    cu.path = [{ x: cu.seat.x, z: cz }, { x: LANE, z: cz }, { x: LANE, z: 10.3 }, { x: LANE + (Math.random() * 2 - 1) * 1.6, z: 13.9 }];
    cu.i = 0;
  }
  // Ghi tiến độ nhiệm vụ ngày và thống kê huy hiệu
  function track(amt) {
    var q = S.data.qd, st = S.data.stats, dk = typeof Game.dayKey === 'function' ? Game.dayKey(Date.now()) : '';
    if (q.date !== dk) { q.date = dk; q.serve = 0; q.earn = 0; q.claim = [0, 0, 0]; }
    q.serve++; q.earn += amt; st.served++; st.earned += amt;
  }
  function finishEat(cu) {
    var d = DD[cu.dish];
    var amt = Math.round(d.price * (0.85 + 0.3 * cu.served) * (S.bought.counter ? 1.15 : 1) * (1 + 0.05 * lvl('cashier')) * (1 + 0.04 * ownerLv('tip')) * (cu.vip === 'tourist' ? 2.5 : (cu.vip === 'critic' ? 2 : 1)));
    S.data.sold[cu.dish] = (S.data.sold[cu.dish] || 0) + 1;
    track(amt);
    if (cu.vip) S.data.stats.vip = (S.data.stats.vip || 0) + 1;
    if (cu.food) {
      var df = makeFood('dirty'); df.position.copy(cu.food.position); df.rotation.y = cu.food.rotation.y;
      S.scene.add(df); cu.seat.dirty = true; cu.seat.dirtyG = df; cu.seat.claimed = false; cu.seat.cleanT = 0;
    }
    floatText(cu.x, 2.1, cu.z, '+' + amt, 'pos');
    spawnCoins(cu.x, cu.z, amt);
    if (cu.served > 0.4) {
      if (S.rival.on) S.rival.served++;
      var gain = cu.vip === 'critic' ? 3 : (cu.vip === 'tourist' ? 2 : 1);
      S.data.stars = Math.min(100000, S.data.stars + gain);
      floatText(cu.x, 2.6, cu.z, '+' + gain + '⭐', 'pos');
    }
    changed();
    leave(cu, false);
  }
  function updateCustomers(dt) {
    var can = S.bought.stove && S.seats.length > 0 && S.customers.length < S.seats.length && freeSeats().length > 0 && cookable().length > 0;
    if (can) {
      S.spawnT -= dt;
      if (S.spawnT <= 0) { spawnCustomer(); S.spawnT = (5.5 + Math.random() * 3.5) / (1 + 0.1 * lvl('host')) * (S.rival.on ? 1.5 : 1); }
    }
    for (var i = S.customers.length - 1; i >= 0; i--) {
      var cu = S.customers[i];
      if (cu.state === 'order') {
        cu.timer -= dt;
        place(cu.bubble, cu.x, 2.0, cu.z);
        if (cu.timer <= 0) startOrder(cu);
        continue;
      }
      if (cu.state === 'wait') {
        cu.pat -= dt;
        var f = cu.pat / cu.patMax, w = Math.max(0, Math.round(f * 20) * 5);
        if (cu.pb && w !== cu.pbw) {
          cu.pbw = w; cu.pb.style.width = w + '%';
          cu.pb.className = f < 0.3 ? 'low' : (f < 0.6 ? 'mid' : '');
        }
        var sh = !!(cu.tk && cu.tk.short);
        if (sh !== cu.shFlag) { cu.shFlag = sh; cu.bubble.classList.toggle('short', sh); }
        place(cu.bubble, cu.x, 2.0, cu.z);
        if (cu.pat <= 0) leave(cu, true);
        continue;
      }
      if (cu.state === 'eat') {
        cu.timer -= dt;
        place(cu.bubble, cu.x, 2.0, cu.z);
        if (cu.timer <= 0) finishEat(cu);
        continue;
      }
      var tg = cu.path[cu.i];
      var dx = tg.x - cu.x, dz = tg.z - cu.z;
      var dist = Math.sqrt(dx * dx + dz * dz), step = 1.7 * dt;
      if (dist <= step) {
        cu.x = tg.x; cu.z = tg.z; cu.i++;
        if (cu.i >= cu.path.length) {
          if (cu.state === 'in') {
            cu.state = 'order';
            cu.timer = 0.8 + Math.random() * 0.8;
            cu.g.position.set(cu.seat.x, 0, cu.seat.z);
            cu.g.rotation.y = cu.seat.side < 0 ? Math.PI / 2 : -Math.PI / 2;
            setPose(cu.g, 'sit', 0);
            setBubble(cu, '💭', '');
            place(cu.bubble, cu.x, 2.0, cu.z);
          } else {
            S.scene.remove(cu.g);
            S.customers.splice(i, 1);
          }
          continue;
        }
      } else {
        cu.x += dx / dist * step; cu.z += dz / dist * step;
        faceTo(cu.g, dx, dz, 0.2);
      }
      cu.g.position.x = cu.x; cu.g.position.z = cu.z;
      cu.ph += dt * 9;
      setPose(cu.g, 'walk', cu.ph);
    }
  }

  // ---------- Nhân viên (Giai đoạn 4) ----------
  var ROLES = [
    { id: 'waiter',  base: 300, req: 'table2',  look: { shirt: 0x2f8f83, pants: 0x2b3252, apron: true } },
    { id: 'cook',    base: 450, req: 'stove',   look: { shirt: 0xffffff, pants: 0x3a3d4a, apron: true, hat: 'mucoi', hatc: 0xffffff } },
    { id: 'cleaner', base: 350, req: 'table2',  look: { shirt: 0x8a9a55, pants: 0x3a3d4a, hat: 'straw', hatc: 0xe8d28a } },
    { id: 'cashier', base: 600, req: 'counter', look: { shirt: 0xf5b82e, pants: 0x2b3252 } },
    { id: 'host',    base: 700, req: 'sign',    look: { shirt: 0xc92d24, pants: 0x1f1f2e, hat: 'nonla', hatc: 0xf7bcd3 } },
    { id: 'shipper', base: 900, req: 'pot',     look: { shirt: 0x4a86e8, pants: 0x2b3252, pack: 0xe8453c } }
  ];
  var ROLE_X = { waiter: 2.6, cook: 3.9, cleaner: 5.2, cashier: 8.3, host: 9.5, shipper: 10.7 };
  var HOME = { waiter: { x: 9.6, z: 4.0 }, cook: { x: 2.7, z: 3.3 }, cleaner: { x: 9.0, z: 4.0 },
    cashier: { x: 1.95, z: 7.0 }, host: { x: 7.7, z: 8.4 }, shipper: { x: 10.2, z: 4.0 } };
  var ST_Z = 8.2, MAX_LV = 5;
  function roleOf(id) { for (var i = 0; i < ROLES.length; i++) if (ROLES[i].id === id) return ROLES[i]; return null; }
  function ownerLv(k) { return (S && S.data && S.data.owner && S.data.owner[k]) || 0; }
  function lvl(id) { return (S && S.data && S.data.staff && S.data.staff[id]) || 0; }
  function hireCost(id) { var r = roleOf(id), L = lvl(id); return L === 0 ? r.base : Math.round(r.base * 1.5 * L); }
  function wageOf(id) { return 3 * lvl(id); }
  function cookFactor() { return 1 + 0.35 * lvl('cook'); }
  function hostPat() { return 1 + 0.15 * lvl('host'); }

  function availReady(st, d) {
    var n = 0;
    for (var i = 0; i < st.ready.length; i++) if (st.ready[i] === d) n++;
    return n - (st.claim[d] || 0);
  }
  function waitingNeed(d) {
    var n = 0;
    for (var i = 0; i < S.customers.length; i++) if (S.customers[i].state === 'wait' && S.customers[i].dish === d) n++;
    return n;
  }
  function tableNode(id) { var tb = DEF[id]; return { x: tb.x, z: tb.z < 4 ? 3.6 : 4.4 }; }
  function pickNode(st) { return { x: st.px + 0.75, z: st.pz }; }
  function near(a, b) { return Math.abs(a.x - b.x) < 0.06 && Math.abs(a.z - b.z) < 0.06; }
  // Lối đi: lên hành lang z = 4, chạy dọc hành lang, rẽ vào điểm đến
  function mkRoute(a, b) {
    var pts = [{ x: a.x, z: 4.0 }, { x: b.x, z: 4.0 }, { x: b.x, z: b.z }], out = [], prev = { x: a.x, z: a.z };
    pts.forEach(function (p) { if (!near(prev, p)) { out.push(p); prev = p; } });
    return out;
  }
  function addStaff(id) {
    if (S.staff[id]) return;
    var r = roleOf(id), h = HOME[id];
    var g = makeChar(r.look);
    g.position.set(h.x, 0, h.z);
    if (id === 'cashier' || id === 'host') g.rotation.y = id === 'cashier' ? -Math.PI / 2 : Math.PI;
    S.scene.add(g);
    var cg = new THREE.Group(); cg.position.set(0, 0.62, 0.38); g.add(cg);
    S.staff[id] = { id: id, g: g, cg: cg, x: h.x, z: h.z, home: h, path: [], job: null, state: null, carry: null,
      stamina: 100, rest: false, ph: 0, away: 0, amt: 0, nextShip: S.t + 12 };
  }
  function setCarry(s, d) {
    while (s.cg.children.length) s.cg.remove(s.cg.children[0]);
    s.carry = d;
    if (d) { var f = makeFood(d); f.scale.setScalar(1.25); s.cg.add(f); }
  }
  function stepPath(s, dt, spd) {
    if (!s.path.length) { setPose(s.g, 'idle', 0); return true; }
    var tg = s.path[0], dx = tg.x - s.x, dz = tg.z - s.z, d = Math.sqrt(dx * dx + dz * dz), st = spd * dt;
    if (d <= st) { s.x = tg.x; s.z = tg.z; s.path.shift(); }
    else { s.x += dx / d * st; s.z += dz / d * st; faceTo(s.g, dx, dz, 0.25); }
    s.g.position.x = s.x; s.g.position.z = s.z;
    s.ph += dt * 9;
    setPose(s.g, 'walk', s.ph);
    return !s.path.length;
  }
  function goHome(s, dt, spd) {
    if (!s.path.length && !near({ x: s.x, z: s.z }, s.home)) s.path = mkRoute({ x: s.x, z: s.z }, s.home);
    if (stepPath(s, dt, spd) && s.g.rotation) faceTo(s.g, 0, 1, 0.1);
  }
  function findWaiting(d) {
    for (var i = 0; i < S.customers.length; i++) {
      var c = S.customers[i];
      if (c.state === 'wait' && c.dish === d) return c;
    }
    return null;
  }

  function waiterAI(s, dt) {
    var L = lvl('waiter'), spd = 2.3 * (1 + 0.18 * (L - 1)), j = s.job, id;
    if (!j) {
      if (!s.rest) {
        for (var i = 0; i < S.customers.length && !j; i++) {
          var c = S.customers[i];
          if (c.state !== 'wait' || c.assigned) continue;
          for (id in S.st) {
            var st = S.st[id];
            if (availReady(st, c.dish) > 0) {
              st.claim[c.dish] = (st.claim[c.dish] || 0) + 1;
              c.assigned = s;
              j = s.job = { c: c, st: st, d: c.dish, stage: 0 };
              s.path = mkRoute({ x: s.x, z: s.z }, pickNode(st));
              break;
            }
          }
        }
      }
      if (!j) { goHome(s, dt, spd); return; }
    }
    if (!stepPath(s, dt, spd)) return;
    if (j.stage === 0) {
      var ix = j.st.ready.indexOf(j.d);
      if (j.st.claim[j.d] > 0) j.st.claim[j.d]--;
      if (ix < 0) { j.c.assigned = null; s.job = null; return; }
      j.st.ready.splice(ix, 1);
      setCarry(s, j.d);
      j.stage = 1;
      s.path = mkRoute({ x: s.x, z: s.z }, tableNode(j.c.seat.table));
    } else {
      var cu = (j.c.state === 'wait' && j.c.dish === j.d) ? j.c : findWaiting(j.d);
      if (cu) serve(cu);
      j.c.assigned = null;
      setCarry(s, null);
      s.job = null;
    }
  }

  function cleanSeat(seat) {
    if (seat.dirtyG) { S.scene.remove(seat.dirtyG); seat.dirtyG = null; }
    seat.dirty = false; seat.claimed = false; seat.cleanT = 0; seat.dirtyT = 0;
    var tb = DEF[seat.table];
    floatText(tb.x, 1.4, tb.z, '✨', 'pos');
    if (window.Sound) Sound.play('click');
  }
  function cleanerAI(s, dt) {
    var L = lvl('cleaner'), k = 1 + 0.18 * (L - 1), spd = 2.0 * k, j = s.job;
    if (!j) {
      if (!s.rest) {
        for (var i = 0; i < S.seats.length; i++) {
          var seat = S.seats[i];
          if (seat.dirty && !seat.claimed) {
            seat.claimed = true;
            j = s.job = { seat: seat, stage: 0, t: 0 };
            s.path = mkRoute({ x: s.x, z: s.z }, tableNode(seat.table));
            break;
          }
        }
      }
      if (!j) { goHome(s, dt, spd); return; }
    }
    if (j.stage === 0) {
      if (!stepPath(s, dt, spd)) return;
      j.stage = 1; j.t = 1.3 / k;
    }
    j.t -= dt;
    var u = s.g.userData;
    u.armR.rotation.x = -1.0 + Math.sin(S.t * 14) * 0.4; u.armL.rotation.x = -0.5;
    if (j.t <= 0) { cleanSeat(j.seat); s.job = null; }
  }

  function shipperAI(s, dt) {
    var L = lvl('shipper'), spd = 2.6 * (1 + 0.15 * (L - 1)), id;
    if (s.state === 'away') {
      s.away -= dt;
      if (s.away <= 0) {
        credit(s.amt);
        if (s.lastD) S.data.sold[s.lastD] = (S.data.sold[s.lastD] || 0) + 1;
        floatText(6.6, 1.8, 9.9, '+' + fmt(s.amt) + ' 🛵', 'pos');
        S.data.stars = Math.min(100000, S.data.stars + 1);
        if (window.Sound) Sound.play('coin');
        changed();
        s.g.visible = true; s.x = 6.6; s.z = 13.9; s.g.position.set(6.6, 0, 13.9);
        s.path = [{ x: 6.6, z: 9.9 }, { x: 6.6, z: 4.0 }, { x: s.home.x, z: 4.0 }, { x: s.home.x, z: s.home.z }];
        s.state = 'back';
      }
      return;
    }
    if (s.state === 'back') {
      if (stepPath(s, dt, spd)) { s.state = null; s.nextShip = S.t + 34 / (1 + 0.25 * (L - 1)); }
      return;
    }
    if (s.state === 'toStation') {
      if (!stepPath(s, dt, spd)) return;
      var j = s.job, ix = j.st.ready.indexOf(j.d);
      if (j.st.claim[j.d] > 0) j.st.claim[j.d]--;
      s.job = null;
      if (ix < 0) { s.state = null; return; }
      j.st.ready.splice(ix, 1);
      setCarry(s, j.d);
      s.amt = Math.round(DD[j.d].price * 1.35 * (1 + 0.1 * (L - 1)));
      s.path = mkRoute({ x: s.x, z: s.z }, { x: 6.6, z: 13.9 });
      s.state = 'toDoor';
      return;
    }
    if (s.state === 'toDoor') {
      if (!stepPath(s, dt, spd)) return;
      setCarry(s, null);
      s.g.visible = false;
      s.away = 14 / (1 + 0.15 * (L - 1));
      s.state = 'away';
      return;
    }
    if (s.state === 'waitOrder') {
      s.wait += dt;
      var tk = s.online;
      if (tk.done) {
        var stn = null, q2;
        for (id in S.st) { if (S.st[id].ready.indexOf(tk.dish) >= 0) { stn = S.st[id]; break; } }
        if (!stn) { s.state = null; return; }
        s.job = { st: stn, d: tk.dish }; s.lastD = tk.dish; s.online = null;
        s.path = mkRoute({ x: s.x, z: s.z }, pickNode(stn));
        s.state = 'toStation';
      } else if (s.wait > 45 && !tk.cooking) {
        var ti = S.tickets.indexOf(tk);
        if (ti >= 0) S.tickets.splice(ti, 1);
        s.online = null; s.state = null; s.nextShip = S.t + 10;
      }
      return;
    }
    // đang nghỉ ở chỗ cũ; đến giờ thì nhận một đơn online mới (bếp nấu như đơn thường)
    goHome(s, dt, spd);
    if (!s.rest && S.t >= s.nextShip) {
      var pool = cookable();
      if (pool.length && S.tickets.length < 6) {
        var d = pool[Math.floor(Math.random() * pool.length)];
        s.online = { dish: d.id, cooking: false, short: false, online: true, done: false };
        S.tickets.push(s.online);
        s.wait = 0; s.state = 'waitOrder';
      } else {
        s.nextShip = S.t + 8;
      }
    }
  }

  function updateStaff(dt) {
    var anyCooking = false, anyIn = false, id, i;
    for (id in S.st) if (S.st[id].cooking) anyCooking = true;
    for (i = 0; i < S.customers.length; i++) if (S.customers[i].state === 'in') anyIn = true;
    for (id in S.staff) {
      var s = S.staff[id], L = lvl(id);
      if (id === 'waiter' || id === 'cleaner' || id === 'shipper') {
        var busy = !!(s.job || s.state);
        var drain = 1.4 / (1 + 0.15 * (L - 1));
        s.stamina = clamp(s.stamina + (busy ? -drain : 5) * dt, 0, 100);
        if (!busy && s.stamina < 15) s.rest = true;
        if (s.stamina > 70) s.rest = false;
        if (id === 'waiter') waiterAI(s, dt);
        else if (id === 'cleaner') cleanerAI(s, dt);
        else shipperAI(s, dt);
        if (s.carry) { s.g.userData.armL.rotation.x = -1.25; s.g.userData.armR.rotation.x = -1.25; }
      } else if (id === 'cook') {
        var u = s.g.userData;
        setPose(s.g, 'idle', 0);
        if (anyCooking) { u.armR.rotation.x = -1.0 + Math.sin(S.t * 9) * 0.35; u.armL.rotation.x = -0.6; s.g.rotation.y = -Math.PI / 2; }
      } else if (id === 'host') {
        setPose(s.g, 'idle', 0);
        if (anyIn) s.g.userData.armR.rotation.x = -2.6 + Math.sin(S.t * 10) * 0.4;
      } else {
        setPose(s.g, 'idle', 0);
      }
    }
  }

  // ---------- Ô thuê và nâng cấp nhân viên ----------
  function buildHirePad(r) {
    var x = ROLE_X[r.id], g = new THREE.Group();
    var padMat = new THREE.MeshBasicMaterial({ color: 0x4aa0ff, transparent: true, opacity: 0.4, depthWrite: false });
    var pad = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 1.3), padMat); pad.position.y = 0.03; g.add(pad);
    var arrow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 4), new THREE.MeshLambertMaterial({ color: 0x4aa0ff, emissive: 0x1f5fb0 }));
    arrow.rotation.x = Math.PI; arrow.position.y = 1.7; g.add(arrow);
    g.position.set(x, 0, ST_Z);
    S.scene.add(g);
    var lbl = mkLabel('spot', '<span class="sn"></span><b class="sc"></b>');
    var ring = mkLabel('ring', ''); ring.style.display = 'none';
    var hp = { g: g, padMat: padMat, arrow: arrow, lbl: lbl, ring: ring, name: lbl.querySelector('.sn'), cost: lbl.querySelector('.sc'), prog: 0, warn: -99, key: '', ok: null };
    S.hpads[r.id] = hp;
    return hp;
  }
  function updateHirePads(dt) {
    var pp = S.pl.position, money = S.data.money, firstNew = null;
    ROLES.forEach(function (r) { if (!firstNew && lvl(r.id) === 0 && S.bought[r.req]) firstNew = r.id; });
    ROLES.forEach(function (r) {
      var L = lvl(r.id), show = (L > 0 && L < MAX_LV) || r.id === firstNew, hp = S.hpads[r.id];
      if (!show) {
        if (hp) { hp.g.visible = false; hp.lbl.style.display = 'none'; hp.ring.style.display = 'none'; hp.prog = 0; }
        return;
      }
      hp = hp || buildHirePad(r);
      hp.g.visible = true;
      var cost = hireCost(r.id), can = money >= cost, x = ROLE_X[r.id];
      var key = r.id + L + (can ? 1 : 0) + tr('hire');
      if (hp.key !== key) {
        hp.key = key;
        hp.name.textContent = (L === 0 ? tr('hire') : tr('upgrade') + ' Lv' + (L + 1)) + ' · ' + tr('role_' + r.id);
        hp.cost.textContent = '💰 ' + fmt(cost);
        hp.cost.className = 'sc' + (can ? '' : ' no');
        hp.padMat.color.setHex(can ? 0x4aa0ff : 0xff6b57);
      }
      hp.padMat.opacity = 0.28 + 0.22 * (0.5 + 0.5 * Math.sin(S.t * 4));
      hp.arrow.position.y = 1.7 + 0.18 * Math.sin(S.t * 4);
      hp.arrow.rotation.y += dt * 2;
      place(hp.lbl, x, 2.1, ST_Z);
      var inside = Math.abs(pp.x - x) < 0.75 + 0.2 && Math.abs(pp.z - ST_Z) < 0.65 + 0.2;
      if (!inside) hp.lock = false;
      if (inside && hp.lock) {
        hp.prog = 0;
      } else if (inside) {
        if (can) {
          hp.prog += dt / 0.9;
          if (hp.prog >= 1) {
            hp.prog = 0; hp.lock = true;
            S.data.money -= cost;
            S.data.staff[r.id] = L + 1;
            if (L === 0) addStaff(r.id);
            floatText(x, 1.4, ST_Z, '-' + fmt(cost), 'neg');
            burst(x, 0.8, ST_Z);
            if (window.Sound) Sound.play('buy');
            Game.snapshot();
            if (window.Save) Save.write();
            changed();
            return;
          }
        } else {
          hp.prog = 0;
          if (S.t - hp.warn > 2.2) {
            hp.warn = S.t;
            floatText(x, 1.6, ST_Z, tr('no_money'), 'neg');
            if (window.Sound) Sound.play('error');
          }
        }
      } else {
        hp.prog = Math.max(0, hp.prog - dt * 2);
      }
      if (hp.prog > 0.001) {
        hp.ring.style.display = '';
        hp.ring.style.setProperty('--p', Math.min(1, hp.prog).toFixed(3));
        place(hp.ring, x, 1.0, ST_Z);
      } else {
        hp.ring.style.display = 'none';
      }
    });
  }
  // Lương: trừ mỗi phút (không bao giờ làm tiền âm)
  function updateWages(dt) {
    S.wageT += dt;
    if (S.wageT < 60) return;
    S.wageT = 0;
    var total = 0;
    ROLES.forEach(function (r) { total += wageOf(r.id); });
    total = Math.min(total, Math.floor(S.data.money));
    if (total > 0) {
      S.data.money -= total;
      floatText(S.pl.position.x, 2.2, S.pl.position.z, '-' + fmt(total) + ' ' + tr('wage_short'), 'neg');
      changed();
    }
  }

  // ---------- Ngày đêm, thời tiết, hơi nước ----------
  var DAY_LEN = 420;   // một ngày đêm dài 7 phút
  var DAY_KEYS = [
    { t: 0.00, sun: 0x6b86ff, si: 0.40, sky: 0x7d8cff, gnd: 0x2a3a5a, hi: 0.60, bg: 0x1f3a2e },
    { t: 0.22, sun: 0xffb98a, si: 0.85, sky: 0xffd9b8, gnd: 0x8a7a5a, hi: 0.80, bg: 0x9aa85a },
    { t: 0.40, sun: 0xfff1d6, si: 1.35, sky: 0xffffff, gnd: 0x9bbf6a, hi: 1.05, bg: 0x8ccf5a },
    { t: 0.65, sun: 0xfff1d6, si: 1.30, sky: 0xffffff, gnd: 0x9bbf6a, hi: 1.05, bg: 0x8ccf5a },
    { t: 0.80, sun: 0xff8f55, si: 0.85, sky: 0xffc09a, gnd: 0x7a6a50, hi: 0.78, bg: 0x9a7a4a },
    { t: 0.92, sun: 0x7a8cff, si: 0.45, sky: 0x8a96ff, gnd: 0x2a3a5a, hi: 0.62, bg: 0x2a4a3a },
    { t: 1.00, sun: 0x6b86ff, si: 0.40, sky: 0x7d8cff, gnd: 0x2a3a5a, hi: 0.60, bg: 0x1f3a2e }
  ];
  var _ca = new THREE.Color(), _cb = new THREE.Color(), _grey = new THREE.Color(0x5a6a60);
  var STEAM_GEO = new THREE.SphereGeometry(0.09, 8, 6);
  var STEAM_MAT = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
  var GLOW_TEX = null;
  function glowTex() {
    if (GLOW_TEX) return GLOW_TEX;
    var cv = document.createElement('canvas'); cv.width = cv.height = 64;
    var g = cv.getContext('2d');
    if (g.createRadialGradient) {
      var gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
      gr.addColorStop(0, 'rgba(255,214,120,1)'); gr.addColorStop(0.4, 'rgba(255,170,70,0.5)'); gr.addColorStop(1, 'rgba(255,140,40,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    }
    GLOW_TEX = new THREE.CanvasTexture(cv);
    return GLOW_TEX;
  }
  function updateEnv(dt) {
    var R = S.rain;
    S.dayT = (S.dayT + dt / DAY_LEN) % 1;
    if (!R.on) {
      R.next -= dt;
      if (R.next <= 0) {
        R.on = true; R.left = 60 + Math.random() * 50;
        if (typeof Game.notify === 'function') Game.notify(tr('rain_start'));
      }
    } else {
      R.left -= dt;
      if (R.left <= 0) { R.on = false; R.next = 150 + Math.random() * 150; }
    }
    R.amt += ((R.on ? 1 : 0) - R.amt) * Math.min(1, dt * 0.5);
    // ánh sáng theo giờ
    var p = S.dayT, i = 0;
    while (i < DAY_KEYS.length - 2 && p > DAY_KEYS[i + 1].t) i++;
    var a = DAY_KEYS[i], b = DAY_KEYS[i + 1], f = clamp((p - a.t) / (b.t - a.t), 0, 1);
    var si = (a.si + (b.si - a.si) * f) * (1 - 0.3 * R.amt), hi = (a.hi + (b.hi - a.hi) * f) * (1 - 0.15 * R.amt);
    S.sun.color.copy(_ca.setHex(a.sun)).lerp(_cb.setHex(b.sun), f);
    S.sun.intensity = si;
    S.hemi.color.copy(_ca.setHex(a.sky)).lerp(_cb.setHex(b.sky), f);
    S.hemi.groundColor.copy(_ca.setHex(a.gnd)).lerp(_cb.setHex(b.gnd), f);
    S.hemi.intensity = hi;
    S.scene.background.copy(_ca.setHex(a.bg)).lerp(_cb.setHex(b.bg), f).lerp(_grey, 0.4 * R.amt);
    var nf = clamp((1.3 - si) / 0.9, 0, 1);
    S.nightF = nf;
    // đèn lồng sáng về đêm
    for (var k = 0; k < S.lanterns.length; k++) {
      var pv = S.lanterns[k];
      if (!pv.userData.glow) {
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        sp.scale.set(1.6, 1.6, 1); sp.position.set(0, -0.64, 0.1);
        pv.add(sp); pv.userData.glow = sp;
      }
      pv.userData.glow.material.opacity = nf * 0.9;
      pv.userData.glow.visible = nf > 0.05;
    }
    // viền tối nhẹ về đêm và khi mưa
    S.envT -= dt;
    if (S.envT <= 0) {
      S.envT = 0.5;
      if (!S.vig) {
        var stage = document.getElementById('stage'), lb = document.getElementById('labels');
        var v = document.createElement('div');
        v.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,20,0) 45%,rgba(5,10,40,.75) 100%);transition:opacity 1s';
        if (stage) { if (lb && lb.parentNode === stage) stage.insertBefore(v, lb); else stage.appendChild(v); }
        S.vig = v;
      }
      S.vig.style.opacity = (0.12 + 0.55 * nf + 0.2 * R.amt).toFixed(2);
    }
    // hạt mưa (chỉ khi mức đồ họa Vừa/Cao)
    var N = S.q.rainN;
    if (N > 0 && (R.amt > 0.02)) {
      if (!S.rainM || S.rainM.userData.n !== N) {
        if (S.rainM) S.scene.remove(S.rainM);
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
        var rm = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.5, depthWrite: false }));
        rm.frustumCulled = false;
        var off = [];
        for (var d = 0; d < N; d++) off.push({ x: (Math.random() - 0.5) * 18, y: Math.random() * 9, z: (Math.random() - 0.5) * 14 });
        rm.userData = { n: N, off: off };
        S.scene.add(rm); S.rainM = rm;
      }
      var rm2 = S.rainM, arr = rm2.geometry.attributes.position.array, pp = S.pl.position, o;
      rm2.visible = true;
      rm2.material.opacity = 0.55 * R.amt;
      for (var j = 0; j < N; j++) {
        o = rm2.userData.off[j];
        o.y -= 14 * dt;
        if (o.y < 0) { o.y = 9; o.x = (Math.random() - 0.5) * 18; o.z = (Math.random() - 0.5) * 14; }
        arr[j * 6] = pp.x + o.x; arr[j * 6 + 1] = o.y; arr[j * 6 + 2] = pp.z + o.z;
        arr[j * 6 + 3] = pp.x + o.x + 0.07; arr[j * 6 + 4] = o.y + 0.55; arr[j * 6 + 5] = pp.z + o.z;
      }
      rm2.geometry.attributes.position.needsUpdate = true;
    } else if (S.rainM) {
      S.rainM.visible = false;
    }
  }
  function updateSteam(dt) {
    var i, id;
    if (S.q.fx) {
      for (id in S.st) {
        var st = S.st[id];
        if (!st.cooking) continue;
        st.steamT = (st.steamT || 0) - dt;
        if (st.steamT <= 0 && S.steam.length < 26) {
          st.steamT = 0.16;
          var it = DEF[id], m = new THREE.Mesh(STEAM_GEO, STEAM_MAT);
          m.position.set(it.x + (Math.random() - 0.5) * 0.3, 1.0, it.z + (Math.random() - 0.5) * 0.3);
          S.scene.add(m);
          S.steam.push({ m: m, t: 0, y0: m.position.y });
        }
      }
    }
    for (i = S.steam.length - 1; i >= 0; i--) {
      var pf = S.steam[i];
      pf.t += dt;
      var k = pf.t / 1.3;
      if (k >= 1) { S.scene.remove(pf.m); S.steam.splice(i, 1); continue; }
      pf.m.position.y = pf.y0 + k * 0.9;
      pf.m.position.x += dt * 0.15;
      pf.m.scale.setScalar(Math.max(0.01, k < 0.3 ? 0.5 + k * 2.4 : 1.2 * (1 - (k - 0.3) / 0.7)));
    }
  }

  // ---------- Đối thủ Ngon Express (từ Chương 2) ----------
  function updateRival(dt) {
    var R = S.rival;
    if ((S.data.story.step || 0) < 5) return;
    if (!R.on) {
      R.next -= dt;
      if (R.next <= 0) {
        R.on = true; R.left = 70; R.served = 0;
        if (typeof Game.notify === 'function') Game.notify(tr('rival_start'));
      }
      return;
    }
    R.left -= dt;
    if (R.left > 0) return;
    R.on = false; R.next = 200 + Math.random() * 120;
    if (R.served >= 6) {
      S.data.gems += 3;
      S.data.stars = Math.min(100000, S.data.stars + 5);
      S.data.stats.rival = (S.data.stats.rival || 0) + 1;
      if (window.Sound) Sound.play('claim');
      if (typeof Game.notify === 'function') Game.notify(tr('rival_win'));
      changed();
    } else if (typeof Game.notify === 'function') Game.notify(tr('rival_lose'));
  }

  // ---------- Phố xá: người đi đường và xe máy ----------
  function makeBike(color) {
    var g = new THREE.Group();
    function add(m, x, y, z) { at(m, x, y, z); g.add(m); return m; }
    add(rb(0.34, 0.3, 0.9, 0.1, color), 0, 0.38, 0);
    add(rb(0.3, 0.5, 0.1, 0.03, 0x444444), 0, 0.5, 0.45);
    add(rb(0.5, 0.06, 0.06, 0.02, 0x333333), 0, 0.8, 0.45);
    add(rb(0.3, 0.1, 0.45, 0.04, 0x222222), 0, 0.58, -0.1);
    add(sph(0.06, 0xffe680, { emissive: 0xffd24a }), 0, 0.64, 0.52);
    [0.4, -0.4].forEach(function (z) { var w = cyl(0.26, 0.26, 0.12, 0x222222, 14); w.rotation.z = Math.PI / 2; add(w, 0, 0.26, z); });
    mergeStatic(g);
    return g;
  }
  function buildStreet() {
    var st = { walkers: [], bikes: [], nextBike: 5 }, i;
    for (i = 0; i < 3; i++) {
      var g = makeChar(CUSTOMER_LOOKS[(i * 3 + 1) % CUSTOMER_LOOKS.length]);
      g.position.set(i * 7 - 2, 0, 11.4);
      S.scene.add(g);
      st.walkers.push({ g: g, x: i * 7 - 2, dir: i % 2 ? 1 : -1, ph: Math.random() * 6, spd: 0.8 + Math.random() * 0.4 });
    }
    var colors = [0xe8453c, 0x4a86e8];
    for (i = 0; i < 2; i++) {
      var b = makeBike(colors[i]);
      var rider = makeChar(CUSTOMER_LOOKS[(i * 4 + 2) % CUSTOMER_LOOKS.length]);
      rider.scale.setScalar(0.72);
      setPose(rider, 'sit', 0);
      rider.position.set(0, 0.62, -0.1);
      b.add(rider);
      b.visible = false;
      S.scene.add(b);
      st.bikes.push({ g: b, x: 0, dir: 1, spd: 5, active: false, z: 12.6 });
    }
    S.street = st;
  }
  function updateStreet(dt) {
    var st = S.street, q = S.q, i, lo = -4, hi = COLS + 4;
    if (!st) return;
    for (i = 0; i < st.walkers.length; i++) {
      var w = st.walkers[i];
      w.g.visible = i < q.walk;
      if (!w.g.visible) continue;
      w.x += w.dir * w.spd * dt;
      if (w.x > hi) w.x = lo; else if (w.x < lo) w.x = hi;
      w.ph += dt * 7;
      w.g.position.x = w.x; w.g.position.z = 11.4;
      w.g.rotation.y = w.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      setPose(w.g, 'walk', w.ph);
    }
    if (!q.bikes) { for (i = 0; i < st.bikes.length; i++) { st.bikes[i].active = false; st.bikes[i].g.visible = false; } return; }
    st.nextBike -= dt;
    if (st.nextBike <= 0) {
      for (i = 0; i < st.bikes.length; i++) {
        var b0 = st.bikes[i];
        if (b0.active) continue;
        b0.active = true; b0.dir = Math.random() < 0.5 ? 1 : -1; b0.spd = 5 + Math.random() * 2;
        b0.x = b0.dir > 0 ? lo - 2 : hi + 2; b0.z = b0.dir > 0 ? 12.5 : 13.3;
        b0.g.visible = true;
        break;
      }
      st.nextBike = 7 + Math.random() * 8;
    }
    for (i = 0; i < st.bikes.length; i++) {
      var b = st.bikes[i];
      if (!b.active) continue;
      b.x += b.dir * b.spd * dt;
      b.g.position.set(b.x, 0, b.z);
      b.g.rotation.y = b.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      if ((b.dir > 0 && b.x > hi + 2) || (b.dir < 0 && b.x < lo - 2)) { b.active = false; b.g.visible = false; }
    }
  }

  // ---------- Phố đèn lồng Hội An (từ Chương 3) ----------
  function buildHoiAn() {
    if (S.hoian) return;
    S.hoian = true;
    var n = S.q.walk === 1 ? 8 : (S.q.walk === 2 ? 14 : 20);
    var cols = [0xe8352a, 0xffb02e, 0x4fc46a, 0xf27aa8, 0xff7a2e];
    var wire = cyl(0.015, 0.015, 21, 0x6b4426, 6); wire.rotation.z = Math.PI / 2; at(wire, 9.7, 2.6, 10.1);
    var wg = new THREE.Group(); wg.add(wire); S.scene.add(wg);
    for (var i = 0; i < n; i++) {
      var x = 0.4 + i * (19.4 / (n - 1)), col = cols[i % cols.length];
      var pv = new THREE.Group();
      var rope = cyl(0.01, 0.01, 0.3, 0x6b4426, 5); at(rope, 0, -0.15, 0); pv.add(rope);
      var body = sph(0.27, col, { emissive: col }); body.scale.set(1, 1.2, 1); at(body, 0, -0.64, 0); pv.add(body);
      var tas = cyl(0.015, 0.015, 0.22, 0xffd24a, 6); at(tas, 0, -1.12, 0); pv.add(tas);
      pv.scale.setScalar(0.55);
      pv.position.set(x, 2.6, 10.1 + 0.06 * Math.sin(i));
      pv.userData = { side: 'R', ph: Math.random() * 6, keep: true };
      mergeStatic(pv);
      S.scene.add(pv); S.lanterns.push(pv);
    }
  }

  // ---------- Trang trí Tết (20/1 đến 20/2, hoặc thêm ?tet=1 vào link để xem thử) ----------
  function isTet() {
    var d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    return /[?&]tet=1/.test(location.search) || (m === 1 && day >= 20) || (m === 2 && day <= 20);
  }
  function buildTet() {
    [[11.4, 10.45], [4.6, 10.55]].forEach(function (p) {
      var g = new THREE.Group();
      var trunk = cyl(0.07, 0.1, 1.2, 0x6b4426, 8); at(trunk, 0, 0.6, 0); g.add(trunk);
      var br1 = cyl(0.04, 0.05, 0.7, 0x6b4426, 6); br1.rotation.z = 0.7; at(br1, 0.25, 1.3, 0); g.add(br1);
      var br2 = cyl(0.04, 0.05, 0.7, 0x6b4426, 6); br2.rotation.z = -0.7; at(br2, -0.25, 1.3, 0); g.add(br2);
      for (var i = 0; i < 16; i++) {
        var a = i * 2.4, r = 0.25 + (i % 4) * 0.12;
        var fl = sph(0.1, 0xffd84a); at(fl, Math.cos(a) * r, 1.45 + (i % 5) * 0.14, Math.sin(a) * r); g.add(fl);
      }
      var pot = cyl(0.2, 0.15, 0.3, 0xc2451f, 12); at(pot, 0, 0.15, 0); g.add(pot);
      g.position.set(p[0], 0, p[1]);
      mergeStatic(g);
      S.scene.add(g);
    });
  }

  // ---------- Mèo Mướp ----------
  function buildCat() {
    var g = new THREE.Group(), o = 0xf29a3a;
    function add(m, x, y, z) { at(m, x, y, z); g.add(m); return m; }
    add(rb(0.26, 0.26, 0.5, 0.1, o), 0, 0.28, 0);
    add(sph(0.16, o), 0, 0.4, 0.3);
    add(rb(0.05, 0.12, 0.05, 0.02, o), 0.09, 0.56, 0.26);
    add(rb(0.05, 0.12, 0.05, 0.02, o), -0.09, 0.56, 0.26);
    add(sph(0.025, 0x222222), 0.07, 0.43, 0.44); add(sph(0.025, 0x222222), -0.07, 0.43, 0.44);
    add(sph(0.02, 0xff8a9a), 0, 0.38, 0.46);
    [[0.09, 0.15], [-0.09, 0.15], [0.09, -0.15], [-0.09, -0.15]].forEach(function (p) { add(rb(0.09, 0.16, 0.09, 0.03, 0xffe6c8), p[0], 0.08, p[1]); });
    var tail = add(cyl(0.03, 0.03, 0.4, o, 8), 0, 0.42, -0.36); tail.rotation.x = -0.9;
    add(rb(0.28, 0.04, 0.1, 0.02, 0xc96f1c), 0, 0.42, 0.0);
    var ms = []; g.traverse(function (q) { if (q.isMesh) ms.push(q); });
    collapseColored(g, ms);
    g.visible = false;
    g.position.set(6.6, 0, 7.4);
    S.scene.add(g);
    S.cat = { g: g, x: 6.6, z: 7.4, tx: 6.6, tz: 7.4, wait: 2, gift: -999 };
  }
  function catTarget(c) {
    for (var i = 0; i < 12; i++) {
      var x = 3 + Math.random() * (COLS - 4), z = 1 + Math.random() * 7;
      if (!blockedAt(x, z)) { c.tx = x; c.tz = z; return; }
    }
    c.tx = c.x; c.tz = c.z;
  }
  function updateCat(dt) {
    var c = S.cat;
    if (!c) return;
    c.g.visible = !!S.bought.stove;
    if (!c.g.visible) return;
    if (c.wait > 0) {
      c.wait -= dt;
      if (c.wait <= 0) catTarget(c);
    } else {
      var dx = c.tx - c.x, dz = c.tz - c.z, d = Math.sqrt(dx * dx + dz * dz), st = 1.0 * dt;
      if (d <= st) { c.wait = 2 + Math.random() * 5; }
      else {
        var nx = c.x + dx / d * st, nz = c.z + dz / d * st;
        if (blockedAt(nx, nz)) { c.wait = 0.4; }
        else { c.x = nx; c.z = nz; faceTo(c.g, dx, dz, 0.2); }
      }
    }
    c.g.position.set(c.x, 0.015 * Math.sin(S.t * (c.wait > 0 ? 2 : 10)), c.z);
    // Mướp tặng quà nhỏ khi chủ quán lại gần (mỗi 100 giây một lần)
    if (S.t - c.gift > 100 && dist2(S.pl.position, c.x, c.z) < 1.3 * 1.3) {
      c.gift = S.t;
      credit(25);
      floatText(c.x, 1.3, c.z, '🐱 +25', 'pos');
      if (window.Sound) Sound.play('coin');
    }
  }

  // ---------- Điều khiển ----------
  var keys = {};
  function setupKeys() {
    window.addEventListener('keydown', function (e) { keys[e.key.toLowerCase()] = true; });
    window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  }
  var joyReady = false;
  function setupJoystick() {
    if (joyReady) return;
    joyReady = true;
    var base = document.getElementById('joy'), knob = document.getElementById('knob'), stage = document.getElementById('stage');
    var R = 48, id = null, cx = 0, cy = 0;
    function setKnob(dx, dy) { knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
    function toHome() { base.style.left = ''; base.style.top = ''; base.style.bottom = ''; base.classList.remove('on'); }
    function move(e) {
      if (e.pointerId !== id) return;
      var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; d = R; }
      setKnob(dx, dy);
      if (d / R < 0.15) { joy.x = 0; joy.y = 0; } else { joy.x = dx / R; joy.y = dy / R; }
      e.preventDefault();
    }
    function end(e) {
      if (e.pointerId !== id) return;
      id = null; joy.x = 0; joy.y = 0; setKnob(0, 0); toHome();
    }
    // Chạm bất kỳ đâu trên màn chơi: joystick hiện ngay chỗ ngón tay, thả ra thì mờ và về chỗ cũ
    stage.addEventListener('pointerdown', function (e) {
      if (id !== null) return;
      id = e.pointerId;
      try { stage.setPointerCapture(id); } catch (err) {}
      var r = base.offsetParent ? base.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
      cx = e.clientX; cy = e.clientY;
      base.style.left = (cx - r.left - base.offsetWidth / 2) + 'px';
      base.style.top = (cy - r.top - base.offsetHeight / 2) + 'px';
      base.style.bottom = 'auto';
      base.classList.add('on');
      move(e);
    });
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
  }

  // ---------- Vòng cập nhật ----------
  function update(dt) {
    S.t += dt;
    var jx = joy.x, jy = joy.y;
    var kx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
    var ky = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
    if (kx || ky) { var l = Math.sqrt(kx * kx + ky * ky); jx = kx / l; jy = ky / l; }
    var mag = Math.min(1, Math.sqrt(jx * jx + jy * jy));

    var pl = S.pl, p = pl.position;
    if (mag > 0) {
      // Joystick trên màn hình -> hướng trong thế giới (camera nhìn chéo 45 độ)
      var vx = (jx + jy) * 0.7071, vz = (jy - jx) * 0.7071;
      var sp2 = SPEED * (1 + 0.08 * ownerLv('spd'));
      var nx = p.x + vx * sp2 * dt, nz = p.z + vz * sp2 * dt;
      if (!blockedAt(nx, p.z)) p.x = nx;
      if (!blockedAt(p.x, nz)) p.z = nz;
      faceTo(pl, vx, vz, 0.25);
      S.walkPh += dt * 11 * mag;
      setPose(pl, 'walk', S.walkPh);
    } else {
      setPose(pl, 'idle', 0);
    }
    if (S.carry.length) { pl.userData.armL.rotation.x = -1.25; pl.userData.armR.rotation.x = -1.25; }

    updateSpots(dt);
    updateCustomers(dt);
    updateKitchen(dt);
    updateService(dt);
    updateCoins(dt);
    updateMarket(dt);
    updateStaff(dt);
    updateHirePads(dt);
    updateWages(dt);
    updateCat(dt);
    updateEnv(dt);
    updateSteam(dt);
    updateStreet(dt);
    updateRival(dt);
    updateHud(dt);

    // hiệu ứng
    S.lanterns.forEach(function (pv) {
      var s = Math.sin(S.t * 1.5 + pv.userData.ph) * 0.12;
      if (pv.userData.side === 'R') pv.rotation.x = s; else pv.rotation.z = -s;
    });
    S.flames.forEach(function (f, i) { f.scale.set(1, 0.8 + 0.3 * Math.sin(S.t * 14 + i * 2), 1); });
    for (var i = S.pops.length - 1; i >= 0; i--) {
      var po = S.pops[i]; po.t += dt / 0.38;
      var k = Math.min(1, po.t), c1 = 1.70158, e = 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
      po.g.scale.setScalar(0.2 + 0.8 * e);
      if (k >= 1) { po.g.scale.setScalar(1); S.pops.splice(i, 1); }
    }
    for (var j = S.particles.length - 1; j >= 0; j--) {
      var q = S.particles[j];
      q.life -= dt; q.vy -= 9 * dt;
      q.m.position.x += q.vx * dt; q.m.position.y += q.vy * dt; q.m.position.z += q.vz * dt;
      if (q.life <= 0) { S.scene.remove(q.m); S.particles.splice(j, 1); }
    }

    // camera bám theo
    var k2 = 1 - Math.exp(-8 * dt);
    S.camT.x += (p.x - S.camT.x) * k2; S.camT.z += (p.z - S.camT.z) * k2;
    S.camera.position.set(S.camT.x + 0.7 + 22, 27, S.camT.z + 0.7 + 22);
    S.camera.lookAt(S.camT.x + 0.7, 0, S.camT.z + 0.7);

    place(S.plTag, p.x, 1.95, p.z);
  }

  // ---------- Điều khiển từ app.js ----------
  Game.start = function (data) {
    Game.data = data;
    init(data);
  };
  Game.snapshot = function () {
    if (!S || !S.pl || !Game.data) return;
    flushCoins();
    Game.data.pos = { c: Math.round(S.pl.position.x * 100) / 100, r: Math.round(S.pl.position.z * 100) / 100 };
  };
  Game.relabel = relabel;
  Game.setShopName = function (n) {
    if (!S) return;
    S.data.shop = n;
    var old = S.signFace.material.map;
    S.signFace.material.map = signTexture(n);
    S.signFace.material.needsUpdate = true;
    if (old && old.dispose) old.dispose();
  };
  Game.step = function (dt) { if (S) update(dt); };
  Game.blocked = function (x, z) { return blockedAt(x, z); };
  Game.refreshStory = function () { if (S && S.data.story.step >= 10 && !S.hoian) buildHoiAn(); };
  Game.looks = LK;
  Game.setLook = function (look) {
    if (!S) return;
    S.data.look = look;
    var old = S.pl, g = makeChar(lookOpts(look));
    g.position.copy(old.position); g.rotation.y = old.rotation.y;
    S.scene.remove(old); S.pl = g; S.scene.add(g);
    S.carryG = new THREE.Group(); S.carryG.position.set(0, 0.62, 0.38); g.add(S.carryG);
    S.carryKey = null;
  };
  Game.roles = ROLES;
  Game.staffInfo = function (id) {
    var r = roleOf(id), sf = S && S.staff[id];
    return { lv: lvl(id), wage: wageOf(id), stamina: sf ? Math.round(sf.stamina) : 100, reqOk: !!(S && S.bought[r.req]), cost: hireCost(id), max: MAX_LV };
  };
  Game.dishes = DISHES; Game.ings = ING; Game.ingIds = ING_IDS;
  Game.cap = function () { return S ? capIng() : 6; };
  Game.unlocked = function (d) { return !!(S && S.bought[d.st] && !(d.ch && S.data.story.step < (d.ch - 1) * 5)); };
  Game.setQuality = function (lv) { if (S && QUAL[lv]) applyQuality(lv); };
  Game.setAuto = function (b) { if (S) { S.auto = !!b; S.warm = 2; } };
  Game.quality = function () { return S ? S.qLevel : 'med'; };
  Game.fps = function () { return S ? S.fps : 0; };
})();
