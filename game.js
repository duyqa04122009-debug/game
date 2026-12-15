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

  // Thứ tự mở khóa = thứ tự mua. Mỗi lúc chỉ hiện 3 ô kế tiếp.
  var ITEMS = [
    { id: 'stove',   kind: 'stove',   x: 1.0, z: 2.4, w: 0.9, d: 0.9, cost: 80,  icon: '🔥' },
    { id: 'table1',  kind: 'table',   x: 4.8, z: 2.4, w: 1.1, d: 1.1, cost: 100, icon: '🪑' },
    { id: 'sign',    kind: 'sign',    x: 6.0, z: 0.9, w: 1.6, d: 1.0, cost: 120, icon: '🏮' },
    { id: 'pot',     kind: 'pot',     x: 1.0, z: 4.6, w: 0.9, d: 0.9, cost: 150, icon: '🍲' },
    { id: 'table2',  kind: 'table',   x: 8.4, z: 2.4, w: 1.1, d: 1.1, cost: 160, icon: '🪑' },
    { id: 'counter', kind: 'counter', x: 1.0, z: 7.0, w: 0.8, d: 1.8, cost: 200, icon: '💰' },
    { id: 'table3',  kind: 'table',   x: 4.8, z: 5.6, w: 1.1, d: 1.1, cost: 240, icon: '🪑' },
    { id: 'table4',  kind: 'table',   x: 8.4, z: 5.6, w: 1.1, d: 1.1, cost: 320, icon: '🪑' }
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
  function rb(w, h, d, r, color, extra) {
    var rad = Math.min(r, Math.min(w, h, d) / 2 - 0.002);
    return shadowed(new THREE.Mesh(new THREE.RoundedBoxGeometry(w, h, d, 3, rad), M(color, extra)));
  }
  function box(w, h, d, color, extra) { return shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(color, extra))); }
  function cyl(rt, rbt, h, color, seg, extra) { return shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rt, rbt, h, seg || 20), M(color, extra))); }
  function sph(r, color, extra) { return shadowed(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), M(color, extra))); }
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
  function signTexture() {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 128;
    var g = cv.getContext('2d');
    g.fillStyle = '#c92d24'; roundRect(g, 4, 4, 504, 120, 22); g.fill();
    g.strokeStyle = '#ffd24a'; g.lineWidth = 8; roundRect(g, 10, 10, 492, 108, 18); g.stroke();
    g.fillStyle = '#ffd24a'; g.font = 'bold 66px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('QUÁN VIỆT', 256, 68);
    var tex = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ---------- Nhân vật chibi dạng khối ----------
  function limb(w, h, d, color, px, py, pz, handColor) {
    var pivot = new THREE.Group();
    pivot.position.set(px, py, pz);
    var m = rb(w, h, d, 0.05, color); m.position.y = -h / 2;
    pivot.add(m);
    if (handColor) { var hd = sph(0.065, handColor); hd.position.y = -h - 0.01; pivot.add(hd); }
    return pivot;
  }
  function makeChar(o) {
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
    g.userData = { legL: legL, legR: legR, armL: armL, armR: armR, body: body };
    g.scale.setScalar(0.92);
    return g;
  }
  var CUSTOMER_LOOKS = [
    { shirt: 0xffffff, pants: 0x2f5fd0, pack: 0xe8453c, hair: 0x2a2230 },
    { shirt: 0x8a9a55, pants: 0x3a3d4a, hat: 'mucoi', hatc: 0x6f8a3a, hair: 0x3a2a1c },
    { shirt: 0xf5b82e, pants: 0xcdb98a, hair: 0xc9792f, hat: 'straw', hatc: 0xe8d28a, pack: 0x2f8f83 },
    { shirt: 0xf27aa8, pants: 0x2b3252, hat: 'nonla', hatc: 0xf7bcd3, hair: 0x2a2230 },
    { shirt: 0x4a86e8, pants: 0x2b3252, hair: 0x4a3322 }
  ];

  // ---------- Đồ vật ----------
  function makeStove() {
    var g = new THREE.Group();
    var b = rb(0.9, 0.62, 0.9, 0.1, 0x6b7a94); at(b, 0, 0.31, 0); g.add(b);
    var top = rb(0.96, 0.1, 0.96, 0.04, 0x2b2f3f); at(top, 0, 0.67, 0); g.add(top);
    g.userData.flames = [];
    [-0.2, 0.2].forEach(function (oz) {
      var ring = cyl(0.2, 0.2, 0.04, 0x15161f, 20); at(ring, 0, 0.74, oz); g.add(ring);
      var fl = cyl(0.01, 0.12, 0.2, 0xff8a2b, 12, { emissive: 0xff5a10 }); at(fl, 0, 0.86, oz); g.add(fl);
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

  // ---------- Trạng thái chính ----------
  var S = null;

  function init(data) {
    var stage = document.getElementById('stage');
    var labels = document.getElementById('labels');
    var canvas = document.createElement('canvas');
    stage.appendChild(canvas);
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8ccf5a);
    var camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 200);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x9bbf6a, 1.05));
    var sun = new THREE.DirectionalLight(0xfff1d6, 1.35);
    sun.position.set(-6, 20, 8);
    sun.target.position.set(6, 0, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera; sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 60;
    sun.shadow.bias = -0.0006;
    scene.add(sun, sun.target);

    S = {
      stage: stage, labels: labels, renderer: renderer, scene: scene, camera: camera, data: data,
      bought: data.bought, obstacles: [], seats: [], customers: [], spots: {}, placed: {}, lanterns: [], flames: [],
      particles: [], pops: [], t: 0, spawnT: 2, W: 1, H: 1, camT: new THREE.Vector3(6, 0, 6), v3: new THREE.Vector3()
    };
    Game.S = S;

    buildWorld();
    ITEMS.forEach(function (it) { if (S.bought[it.id]) placeItem(it.id, false); });
    refreshSign();

    // Chủ quán
    var pos = data.pos || { c: 6, r: 6 };
    S.pl = makeChar({ shirt: 0xe8453c, apron: true, hat: 'nonla' });
    S.pl.position.set(clamp(pos.c, PR, COLS - PR), 0, clamp(pos.r, PR, ROWS - PR));
    scene.add(S.pl);
    pushOut();
    S.plTag = mkLabel('name', '');
    S.plTag.textContent = data.name || '';
    S.camT.set(S.pl.position.x, 0, S.pl.position.z);
    S.walkPh = 0; S.faceY = 0;

    fitCamera();
    window.addEventListener('resize', fitCamera);
    window.addEventListener('orientationchange', function () { setTimeout(fitCamera, 200); });
    setupJoystick();
    setupKeys();

    var last = performance.now();
    function loop(now) {
      var dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      update(dt);
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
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
    var scene = S.scene;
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
    function lowWall(x0, x1, z0, z1) {
      var w = Math.abs(x1 - x0), d = Math.abs(z1 - z0);
      var m = rb(w, 0.42, d, 0.05, 0xf5c24f); at(m, (x0 + x1) / 2, 0.21, (z0 + z1) / 2); scene.add(m);
      var cap = rb(w + 0.06, 0.1, d + 0.06, 0.04, 0x2f9a8c); at(cap, (x0 + x1) / 2, 0.45, (z0 + z1) / 2); scene.add(cap);
      S.obstacles.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
    }
    lowWall(COLS - 0.15, COLS + 0.15, 0, ROWS_IN + 0.15);
    lowWall(0, GATE0, ROWS_IN - 0.15, ROWS_IN + 0.15);
    lowWall(GATE1, COLS, ROWS_IN - 0.15, ROWS_IN + 0.15);

    // Biển hiệu: lúc đầu là tấm gỗ trống
    var sg = new THREE.Group(); sg.position.set(6, 2.0, 0.16);
    var frame = rb(3.7, 0.95, 0.16, 0.07, 0x8a5a34); sg.add(frame);
    var board = rb(3.4, 0.72, 0.18, 0.06, 0x6b4426); sg.add(board);
    var face = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: signTexture(), transparent: true }));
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
      pv.userData = { side: side, ph: Math.random() * 6 };
      S.scene.add(pv); S.lanterns.push(pv);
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
      g.position.set(x, 0, z); S.scene.add(g);
    }
    function bush(x, z, s) { var b = sph(0.5 * s, 0x5cc454); b.scale.y = 0.8; at(b, x, 0.35 * s, z); S.scene.add(b); }
    [[-2.0, 1.5, 1.1], [-2.4, 5.2, 1.0], [-1.9, 9.0, 1.2], [-2.3, 13.0, 1.0], [14.0, 2.0, 1.1], [14.3, 6.0, 1.0],
      [14.1, 10.0, 1.2], [14.2, 13.4, 1.0], [3.0, -2.2, 1.1], [9.5, -2.4, 1.2]].forEach(function (p) { tree(p[0], p[1], p[2]); });
    [[-1.0, 3.5], [-1.3, 7.3], [13.1, 4.2], [13.3, 8.2], [1.5, -1.3], [6.2, -1.4], [11.5, -1.2]].forEach(function (p) { bush(p[0], p[1], 1); });

    [[1.1, 9.95], [10.9, 9.95]].forEach(function (p) {
      var pot = cyl(0.26, 0.2, 0.4, 0xc2562f, 14); at(pot, p[0], 0.2, p[1]); S.scene.add(pot);
      var l1 = sph(0.3, 0x3aa35f); at(l1, p[0], 0.62, p[1]); S.scene.add(l1);
      var l2 = sph(0.2, 0x4fc16d); at(l2, p[0] + 0.14, 0.82, p[1] + 0.05); S.scene.add(l2);
    });
    var lampG = new THREE.Group();
    var pole = cyl(0.05, 0.07, 2.6, 0x2a2d3e, 10); at(pole, 0, 1.3, 0); lampG.add(pole);
    var head = sph(0.2, 0xffe08a, { emissive: 0xffc24a }); at(head, 0, 2.7, 0); lampG.add(head);
    lampG.position.set(0.7, 0, 10.4); S.scene.add(lampG);

    var bike = new THREE.Group();
    [-0.55, 0.55].forEach(function (bx) {
      var w = cyl(0.28, 0.28, 0.1, 0x1b1b24, 18); w.rotation.x = Math.PI / 2; at(w, bx, 0.28, 0); bike.add(w);
      var hub = cyl(0.1, 0.1, 0.12, 0x9aa0b8, 10); hub.rotation.x = Math.PI / 2; at(hub, bx, 0.28, 0); bike.add(hub);
    });
    var bb = rb(0.9, 0.3, 0.3, 0.1, 0xe8453c); at(bb, 0, 0.55, 0); bike.add(bb);
    var seat = rb(0.5, 0.12, 0.28, 0.05, 0x15161f); at(seat, -0.15, 0.78, 0); bike.add(seat);
    var fork = cyl(0.03, 0.03, 0.6, 0x2a2d3e, 6); fork.rotation.z = -0.3; at(fork, 0.55, 0.6, 0); bike.add(fork);
    var hl = sph(0.07, 0xffe08a, { emissive: 0xffc24a }); at(hl, 0.7, 0.95, 0); bike.add(hl);
    bike.position.set(9.4, 0, 10.35); bike.rotation.y = 0.15; S.scene.add(bike);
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
  function placeItem(id, animate) {
    if (S.placed[id]) return;
    var it = DEF[id], g = null;
    if (it.kind === 'sign') { refreshSign(); S.placed[id] = []; return; }
    if (it.kind === 'stove') {
      g = makeStove();
      g.userData.flames.forEach(function (f) { S.flames.push(f); });
    } else if (it.kind === 'pot') g = makePot();
    else if (it.kind === 'counter') g = makeCounter();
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
    if (animate) { g.scale.setScalar(0.2); S.pops.push({ g: g, t: 0 }); }
  }

  function visibleIds() {
    var out = [];
    for (var i = 0; i < ITEMS.length && out.length < 3; i++) if (!S.bought[ITEMS[i].id]) out.push(ITEMS[i].id);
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
  }

  function burst(x, y, z) {
    for (var i = 0; i < 12; i++) {
      var m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd24a }));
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

  // ---------- Khách ----------
  function freeSeats() {
    var out = [];
    for (var i = 0; i < S.seats.length; i++) if (!S.seats[i].taken) out.push(S.seats[i]);
    return out;
  }
  function spawnCustomer() {
    var free = freeSeats();
    if (!free.length) return;
    var seat = free[Math.floor(Math.random() * free.length)];
    seat.taken = true;
    var sx = LANE + (Math.random() * 2 - 1) * 1.6, sz = 13.8;
    var g = makeChar(CUSTOMER_LOOKS[Math.floor(Math.random() * CUSTOMER_LOOKS.length)]);
    g.position.set(sx, 0, sz);
    S.scene.add(g);
    var cz = seat.z + 1.2;
    S.customers.push({
      g: g, x: sx, z: sz, seat: seat, state: 'in', i: 0, ph: Math.random() * 6, timer: 0, bubble: null,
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
  function finishEat(cu) {
    var amount = 22 + Math.floor(Math.random() * 10);
    S.data.money += amount;
    floatText(cu.x, 1.9, cu.z, '+' + amount, 'pos');
    if (window.Sound) Sound.play('coin');
    changed();
    cu.state = 'out';
    cu.seat.taken = false;
    if (cu.bubble && cu.bubble.parentNode) cu.bubble.parentNode.removeChild(cu.bubble);
    cu.bubble = null;
    setPose(cu.g, 'walk', 0);
    var cz = cu.seat.z + 1.2;
    cu.path = [{ x: cu.seat.x, z: cz }, { x: LANE, z: cz }, { x: LANE, z: 10.3 }, { x: LANE + (Math.random() * 2 - 1) * 1.6, z: 13.9 }];
    cu.i = 0;
  }
  function updateCustomers(dt) {
    var can = S.bought.stove && S.seats.length > 0 && S.customers.length < MAX_CUSTOMERS && freeSeats().length > 0;
    if (can) {
      S.spawnT -= dt;
      if (S.spawnT <= 0) { spawnCustomer(); S.spawnT = 5.5 + Math.random() * 3.5; }
    }
    for (var i = S.customers.length - 1; i >= 0; i--) {
      var cu = S.customers[i];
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
            cu.state = 'eat';
            cu.timer = 7 + Math.random() * 4;
            cu.g.position.set(cu.seat.x, 0, cu.seat.z);
            cu.g.rotation.y = cu.seat.side < 0 ? Math.PI / 2 : -Math.PI / 2;
            setPose(cu.g, 'sit', 0);
            cu.bubble = mkLabel('bubble', '🍜');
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
    var base = document.getElementById('joy'), knob = document.getElementById('knob');
    var R = 48, id = null, cx = 0, cy = 0;
    function setKnob(dx, dy) { knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
    function move(e) {
      if (e.pointerId !== id) return;
      var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; d = R; }
      setKnob(dx, dy);
      if (d / R < 0.15) { joy.x = 0; joy.y = 0; } else { joy.x = dx / R; joy.y = dy / R; }
      e.preventDefault();
    }
    function end(e) { if (e.pointerId !== id) return; id = null; joy.x = 0; joy.y = 0; setKnob(0, 0); }
    base.addEventListener('pointerdown', function (e) {
      if (id !== null) return;
      id = e.pointerId;
      try { base.setPointerCapture(id); } catch (err) {}
      var b = base.getBoundingClientRect();
      cx = b.left + b.width / 2; cy = b.top + b.height / 2;
      move(e);
    });
    base.addEventListener('pointermove', move);
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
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
      var nx = p.x + vx * SPEED * dt, nz = p.z + vz * SPEED * dt;
      if (!blockedAt(nx, p.z)) p.x = nx;
      if (!blockedAt(p.x, nz)) p.z = nz;
      faceTo(pl, vx, vz, 0.25);
      S.walkPh += dt * 11 * mag;
      setPose(pl, 'walk', S.walkPh);
    } else {
      setPose(pl, 'idle', 0);
    }

    updateSpots(dt);
    updateCustomers(dt);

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
    Game.data.pos = { c: Math.round(S.pl.position.x * 100) / 100, r: Math.round(S.pl.position.z * 100) / 100 };
  };
  Game.relabel = relabel;
  Game.step = function (dt) { if (S) update(dt); };
  Game.blocked = function (x, z) { return blockedAt(x, z); };
})();
