(function () {
  'use strict';

  // ---------- Hằng số bản đồ (đẳng cự 2:1) ----------
  var TW = 96, TH = 48;
  var COLS = 12, ROWS = 14;
  var ROWS_IN = 9;          // hàng 0-8: trong quán
  var ROAD_FROM = 11;       // hàng 9-10: vỉa hè, 11-13: lòng đường
  var WALL_H = 170;
  var SPEED = 210;
  var LANE = 6.6;           // lối đi chính của khách
  var MAX_CUSTOMERS = 8;

  // Thứ tự mở khóa = thứ tự mua. Mỗi lúc chỉ hiện 3 ô kế tiếp.
  var ITEMS = [
    { id: 'stove',   kind: 'stove',   c: 1.6, r: 2.4, cost: 80,  icon: '🔥' },
    { id: 'table1',  kind: 'table',   c: 4.8, r: 2.4, cost: 100, icon: '🪑' },
    { id: 'sign',    kind: 'sign',    c: 6.0, r: 0.9, cost: 120, icon: '🏮' },
    { id: 'pot',     kind: 'pot',     c: 1.6, r: 4.6, cost: 150, icon: '🍲' },
    { id: 'table2',  kind: 'table',   c: 8.4, r: 2.4, cost: 160, icon: '🪑' },
    { id: 'counter', kind: 'counter', c: 1.6, r: 7.0, cost: 200, icon: '💰' },
    { id: 'table3',  kind: 'table',   c: 4.8, r: 5.6, cost: 240, icon: '🪑' },
    { id: 'table4',  kind: 'table',   c: 8.4, r: 5.6, cost: 320, icon: '🪑' }
  ];
  var DEF = {};
  ITEMS.forEach(function (it) { DEF[it.id] = it; });

  var joy = { x: 0, y: 0 };
  var Game = { phaser: null, scene: null, data: null, onChange: null };
  window.Game = Game;

  function tr(k) { return window.t ? window.t(k) : k; }
  function iso(c, r) { return { x: (c - r) * TW / 2, y: (c + r) * TH / 2 }; }
  function unIso(x, y) {
    var a = x / (TW / 2), b = y / (TH / 2);
    return { c: (a + b) / 2, r: (b - a) / 2 };
  }
  function wpt(side, u, v) {
    var p = side === 'R' ? iso(u, 0) : iso(0, u);
    return { x: p.x, y: p.y - v };
  }
  function quad(g, side, u0, u1, v0, v1, color, alpha) {
    var a = wpt(side, u0, v0), b = wpt(side, u1, v0), c = wpt(side, u1, v1), d = wpt(side, u0, v1);
    g.fillStyle(color, alpha == null ? 1 : alpha);
    g.beginPath();
    g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y);
    g.closePath();
    g.fillPath();
  }
  function mkTex(scene, key, w, h, fn) {
    var g = scene.make.graphics({ x: 0, y: 0, add: false });
    fn(g);
    g.generateTexture(key, w, h);
    g.destroy();
  }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function changed() { if (typeof Game.onChange === 'function') Game.onChange(); }

  // ---------- Người chibi: đầu to, thân nhỏ ----------
  function person(s, key, o) {
    mkTex(s, key, 52, 80, function (g) {
      var skin = o.skin || 0xf1c27d, shirt = o.shirt || 0xc8372d;
      if (o.pack) { g.fillStyle(o.pack, 1); g.fillRoundedRect(8, 42, 14, 22, 4); }
      g.fillStyle(o.pants || 0x23263d, 1);
      g.fillRoundedRect(17, 60, 7, 14, 3); g.fillRoundedRect(28, 60, 7, 14, 3);
      g.fillStyle(0x111222, 1);
      g.fillRoundedRect(15, 72, 10, 6, 3); g.fillRoundedRect(27, 72, 10, 6, 3);
      g.fillStyle(shirt, 1);
      g.fillRoundedRect(14, 43, 24, 22, 8);
      if (o.apron) { g.fillStyle(0xfff1d6, 1); g.fillRoundedRect(19, 48, 14, 17, 4); }
      g.fillStyle(shirt, 1);
      g.fillRoundedRect(8, 45, 7, 15, 3); g.fillRoundedRect(37, 45, 7, 15, 3);
      g.fillStyle(skin, 1);
      g.fillCircle(11, 61, 3.5); g.fillCircle(41, 61, 3.5);
      g.fillCircle(26, 27, 17);
      g.fillStyle(o.hair || 0x1b1b24, 1);
      g.beginPath(); g.arc(26, 27, 17, Math.PI, 0, false); g.closePath(); g.fillPath();
      g.fillStyle(skin, 1);
      g.fillEllipse(26, 23, 24, 9);
      g.fillStyle(0x1b1b24, 1);
      g.fillEllipse(19.5, 30, 4, 6); g.fillEllipse(32.5, 30, 4, 6);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(20.5, 28.5, 1.2); g.fillCircle(33.5, 28.5, 1.2);
      g.fillStyle(0xff8a80, 0.55);
      g.fillCircle(14.5, 35, 3); g.fillCircle(37.5, 35, 3);
      g.lineStyle(1.5, 0x8f3f22, 1); g.lineBetween(24, 37, 28, 37);
      var hc = o.hatc || 0xe8c36a;
      if (o.hat === 'nonla') {
        g.fillStyle(hc, 1);
        g.beginPath(); g.moveTo(26, 0); g.lineTo(50, 24); g.lineTo(2, 24); g.closePath(); g.fillPath();
        g.lineStyle(1.5, 0x000000, 0.18);
        g.lineBetween(26, 1, 14, 24); g.lineBetween(26, 1, 38, 24); g.lineBetween(26, 1, 26, 24);
        g.lineStyle(2, 0xc8372d, 1);
        g.lineBetween(10, 24, 15, 38); g.lineBetween(42, 24, 37, 38);
      } else if (o.hat === 'mucoi') {
        g.fillStyle(hc, 1);
        g.beginPath(); g.arc(26, 22, 18, Math.PI, 0, false); g.closePath(); g.fillPath();
        g.fillRect(6, 20, 40, 4);
      } else if (o.hat === 'straw') {
        g.fillStyle(hc, 1);
        g.fillEllipse(26, 21, 50, 9);
        g.beginPath(); g.arc(26, 20, 13, Math.PI, 0, false); g.closePath(); g.fillPath();
        g.fillStyle(0xc8372d, 1); g.fillRect(14, 17, 24, 3);
      }
    });
  }

  function buildTextures(s) {
    function tile(key, color, planks) {
      mkTex(s, key, TW, TH, function (g) {
        g.fillStyle(color, 1);
        g.lineStyle(2, color, 1);
        g.beginPath();
        g.moveTo(TW / 2, 0); g.lineTo(TW, TH / 2); g.lineTo(TW / 2, TH); g.lineTo(0, TH / 2);
        g.closePath();
        g.fillPath();
        g.strokePath();
        g.lineStyle(1, 0x000000, planks ? 0.16 : 0.1);
        if (planks) g.lineBetween(TW * 0.25, TH * 0.25, TW * 0.75, TH * 0.75);
        g.lineStyle(1, 0x000000, 0.18);
        g.lineBetween(0, TH / 2, TW / 2, TH);
        g.lineBetween(TW / 2, TH, TW, TH / 2);
      });
    }
    tile('tile_wood_a', 0x8a5a34, true);
    tile('tile_wood_b', 0x7d5030, true);
    tile('tile_stone_a', 0xb9b2a3, false);
    tile('tile_stone_b', 0xa9a293, false);
    tile('tile_road_a', 0x3a3d4a, false);
    tile('tile_road_b', 0x353845, false);

    // Chủ quán + 5 kiểu khách
    person(s, 'pl', { shirt: 0xc8372d, apron: true, hat: 'nonla' });
    person(s, 'cu0', { shirt: 0xffffff, pants: 0x2a4d9b, pack: 0xc8372d });
    person(s, 'cu1', { shirt: 0x7a8450, pants: 0x3a3d4a, hat: 'mucoi', hatc: 0x6b7a3a });
    person(s, 'cu2', { shirt: 0xf2b134, pants: 0xc9b27c, hair: 0xb5732b, hat: 'straw', hatc: 0xe8d28a, pack: 0x2f8f83 });
    person(s, 'cu3', { shirt: 0xe97aa8, pants: 0x23263d, hat: 'nonla', hatc: 0xf3b6cf });
    person(s, 'cu4', { shirt: 0x4a78c2, pants: 0x23263d, hair: 0x3a2a1c });

    mkTex(s, 'shadow', 44, 16, function (g) {
      g.fillStyle(0x000000, 0.35); g.fillEllipse(22, 8, 40, 14);
    });

    mkTex(s, 'lantern', 36, 62, function (g) {
      g.lineStyle(2, 0xffd470, 1); g.lineBetween(18, 0, 18, 12);
      g.fillStyle(0xffd470, 1); g.fillRoundedRect(11, 11, 14, 6, 2);
      g.fillStyle(0xc8372d, 1); g.fillEllipse(18, 34, 32, 38);
      g.fillStyle(0xff7a55, 0.55); g.fillEllipse(13, 30, 9, 20);
      g.lineStyle(1.5, 0x8f1d17, 0.7); g.lineBetween(18, 16, 18, 52);
      g.fillStyle(0xffd470, 1); g.fillRoundedRect(11, 50, 14, 5, 2);
      g.lineStyle(2, 0xffd470, 1); g.lineBetween(18, 55, 18, 61);
    });
    mkTex(s, 'glow', 120, 120, function (g) {
      for (var i = 0; i < 6; i++) { g.fillStyle(0xffa040, 0.07); g.fillCircle(60, 60, 58 - i * 9); }
    });
    mkTex(s, 'plant', 60, 70, function (g) {
      g.fillStyle(0x2f8f4f, 1); g.fillCircle(30, 24, 16); g.fillCircle(17, 32, 11); g.fillCircle(43, 32, 11);
      g.fillStyle(0x3aa35f, 1); g.fillCircle(26, 20, 9); g.fillCircle(38, 28, 7);
      g.fillStyle(0xb5532f, 1);
      g.beginPath(); g.moveTo(14, 40); g.lineTo(46, 40); g.lineTo(40, 68); g.lineTo(20, 68); g.closePath(); g.fillPath();
      g.fillStyle(0x8f3f22, 1); g.fillRect(12, 38, 36, 6);
    });
    mkTex(s, 'lamp', 44, 140, function (g) {
      for (var i = 0; i < 5; i++) { g.fillStyle(0xffa040, 0.07); g.fillCircle(22, 26, 21 - i * 3); }
      g.fillStyle(0x2a2d3e, 1); g.fillRect(20, 34, 4, 98); g.fillRoundedRect(14, 130, 16, 8, 2);
      g.fillStyle(0xffd470, 1); g.fillRoundedRect(11, 14, 22, 22, 6);
      g.fillStyle(0x2a2d3e, 1); g.fillRect(9, 11, 26, 4);
    });
    mkTex(s, 'bike', 104, 64, function (g) {
      g.fillStyle(0x1b1b24, 1); g.fillCircle(20, 50, 12); g.fillCircle(84, 50, 12);
      g.fillStyle(0x6b6e85, 1); g.fillCircle(20, 50, 5); g.fillCircle(84, 50, 5);
      g.fillStyle(0xc8372d, 1); g.fillRoundedRect(26, 28, 46, 16, 6);
      g.fillStyle(0x15161f, 1); g.fillRoundedRect(40, 20, 26, 8, 3);
      g.lineStyle(4, 0x2a2d3e, 1); g.lineBetween(80, 48, 74, 22); g.lineBetween(68, 20, 82, 18);
      g.fillStyle(0xffd470, 1); g.fillCircle(84, 24, 3.5);
    });

    // ----- Đồ vật mua được -----
    mkTex(s, 'stove', 72, 76, function (g) {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(36, 68, 62, 14);
      g.fillStyle(0x3a3d4a, 1); g.fillRoundedRect(8, 30, 56, 38, 6);
      g.fillStyle(0x23263d, 1); g.fillRect(8, 44, 56, 3);
      g.fillStyle(0x6b6e85, 1); g.fillRoundedRect(4, 22, 64, 12, 5);
      g.fillStyle(0x15161f, 1); g.fillEllipse(22, 26, 20, 7); g.fillEllipse(50, 26, 20, 7);
      g.fillStyle(0xff7a2b, 1); g.fillEllipse(22, 22, 12, 9); g.fillEllipse(50, 22, 12, 9);
      g.fillStyle(0xffd470, 1); g.fillEllipse(22, 22, 6, 5); g.fillEllipse(50, 22, 6, 5);
      g.fillStyle(0xffd470, 1); g.fillCircle(24, 57, 3); g.fillCircle(48, 57, 3);
    });
    mkTex(s, 'pot', 76, 84, function (g) {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(38, 76, 64, 14);
      g.fillStyle(0x4a2f1b, 1); g.fillRoundedRect(14, 58, 48, 16, 4);
      g.fillStyle(0xb8bcc8, 1); g.fillRoundedRect(10, 26, 56, 40, 12);
      g.fillStyle(0x8e93a3, 1); g.fillRoundedRect(10, 50, 56, 16, 8);
      g.fillStyle(0xe5e8f0, 1); g.fillRoundedRect(16, 30, 10, 28, 5);
      g.fillStyle(0x6b6e85, 1); g.fillCircle(8, 42, 5); g.fillCircle(68, 42, 5);
      g.fillStyle(0xd9dce6, 1); g.fillEllipse(38, 26, 58, 16);
      g.fillStyle(0x8a5a34, 1); g.fillEllipse(38, 27, 48, 11);
      g.fillStyle(0xffd470, 0.7); g.fillEllipse(32, 26, 16, 5);
      g.lineStyle(3, 0x6b4226, 1); g.lineBetween(52, 10, 38, 28);
    });
    mkTex(s, 'counter', 96, 84, function (g) {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(48, 76, 84, 14);
      g.fillStyle(0xb3261e, 1); g.fillRoundedRect(6, 34, 84, 40, 6);
      g.lineStyle(3, 0xffd470, 1); g.strokeRoundedRect(10, 40, 76, 28, 4);
      g.fillStyle(0x8a5a34, 1); g.fillRoundedRect(0, 26, 96, 12, 4);
      g.fillStyle(0x23263d, 1); g.fillRoundedRect(58, 8, 26, 20, 4);
      g.fillStyle(0x46d17a, 1); g.fillRect(62, 12, 18, 7);
      g.fillStyle(0xffd470, 1); g.fillCircle(24, 22, 6);
      g.fillStyle(0xe8c36a, 1); g.fillRect(14, 24, 20, 3);
    });
    mkTex(s, 'table', 96, 84, function (g) {
      g.fillStyle(0x000000, 0.25); g.fillEllipse(48, 68, 84, 22);
      g.lineStyle(5, 0x5a3820, 1);
      g.lineBetween(12, 36, 12, 58); g.lineBetween(48, 52, 48, 70); g.lineBetween(84, 36, 84, 58);
      g.fillStyle(0x8a5a34, 1);
      g.beginPath(); g.moveTo(48, 14); g.lineTo(90, 34); g.lineTo(48, 54); g.lineTo(6, 34); g.closePath(); g.fillPath();
      g.fillStyle(0xb3261e, 1);
      g.beginPath(); g.moveTo(48, 20); g.lineTo(78, 34); g.lineTo(48, 48); g.lineTo(18, 34); g.closePath(); g.fillPath();
      g.lineStyle(2, 0xffd470, 0.9);
      g.beginPath(); g.moveTo(48, 20); g.lineTo(78, 34); g.lineTo(48, 48); g.lineTo(18, 34); g.closePath(); g.strokePath();
    });
    mkTex(s, 'stool', 30, 40, function (g) {
      g.fillStyle(0x000000, 0.22); g.fillEllipse(15, 34, 24, 8);
      g.lineStyle(3, 0x5a3820, 1);
      g.lineBetween(8, 16, 6, 34); g.lineBetween(22, 16, 24, 34); g.lineBetween(15, 18, 15, 36);
      g.fillStyle(0xc8372d, 1); g.fillEllipse(15, 14, 26, 11);
      g.fillStyle(0xe05a4b, 1); g.fillEllipse(15, 12, 20, 7);
    });
  }

  function buildWorld(s) {
    var kinds = [['tile_wood_a', 'tile_wood_b'], ['tile_stone_a', 'tile_stone_b'], ['tile_road_a', 'tile_road_b']];
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var z = r < ROWS_IN ? 0 : (r < ROAD_FROM ? 1 : 2);
        var p = iso(c + 0.5, r + 0.5);
        s.add.image(p.x, p.y, kinds[z][(c + r) % 2]).setDepth(-10000);
      }
    }

    var f = s.add.graphics().setDepth(-9000);
    function flat(c0, r0, c1, r1, color, alpha) {
      var a = iso(c0, r0), b = iso(c1, r0), d = iso(c1, r1), e = iso(c0, r1);
      f.fillStyle(color, alpha);
      f.beginPath(); f.moveTo(a.x, a.y); f.lineTo(b.x, b.y); f.lineTo(d.x, d.y); f.lineTo(e.x, e.y); f.closePath(); f.fillPath();
    }
    for (var cc = 0.6; cc < COLS - 1; cc += 1.3) flat(cc, 12.45, cc + 0.65, 12.55, 0xffd470, 0.8);
    flat(0, ROAD_FROM - 0.06, COLS, ROAD_FROM, 0x8e887a, 1);
    flat(0, ROWS_IN, COLS, ROWS_IN + 0.1, 0x4a2f1b, 0.7);

    var g = s.add.graphics().setDepth(-5000);
    var H = WALL_H;
    quad(g, 'R', 0, COLS, 0, H, 0xe3b65a);
    quad(g, 'R', 0, COLS, 0, 26, 0x2f6f66);
    quad(g, 'R', 0, COLS, H - 16, H, 0xb5472f);
    quad(g, 'R', 0, COLS, H - 20, H - 16, 0x000000, 0.2);
    quad(g, 'L', 0, ROWS_IN, 0, H, 0xc79a45);
    quad(g, 'L', 0, ROWS_IN, 0, 26, 0x24594f);
    quad(g, 'L', 0, ROWS_IN, H - 16, H, 0x9a3b27);
    quad(g, 'L', 0, ROWS_IN, H - 20, H - 16, 0x000000, 0.2);

    function win(side, u0, u1) {
      var w = (u1 - u0) * 0.32;
      quad(g, side, u0, u1, 36, 98, 0x1b1f33);
      quad(g, side, u0 + w, u1 - w, 36, 98, 0xffd470, 0.28);
      quad(g, side, u0, u0 + w, 36, 98, 0x2f8f83);
      quad(g, side, u1 - w, u1, 36, 98, 0x2f8f83);
      quad(g, side, u0 - 0.06, u1 + 0.06, 31, 36, 0xb5472f);
    }
    win('R', 0.9, 2.5); win('R', 9.5, 11.1);
    win('L', 1.2, 2.8); win('L', 5.6, 7.2);
    g.fillStyle(0x7a4b2a, 1);
    g.fillRect(-5, -H, 10, H);

    // Bảng hiệu: lúc đầu là tấm gỗ trống, mua rồi mới có chữ
    var sp = wpt('R', 6, H - 70);
    var sign = s.add.container(sp.x, sp.y).setDepth(-4500);
    var plain = s.add.graphics();
    plain.fillStyle(0x5a3820, 1); plain.fillRoundedRect(-115, -29, 230, 58, 10);
    plain.lineStyle(3, 0x3a2414, 1); plain.strokeRoundedRect(-115, -29, 230, 58, 10);
    var red = s.add.container(0, 0);
    var sg = s.add.graphics();
    sg.fillStyle(0x000000, 0.25); sg.fillRoundedRect(-113, -25, 230, 58, 10);
    sg.fillStyle(0xb3261e, 1); sg.fillRoundedRect(-115, -29, 230, 58, 10);
    sg.lineStyle(4, 0xffd470, 1); sg.strokeRoundedRect(-115, -29, 230, 58, 10);
    sg.lineStyle(1.5, 0xffd470, 0.6); sg.strokeRoundedRect(-107, -21, 214, 42, 6);
    var st = s.add.text(0, 0, 'QUÁN VIỆT', { fontFamily: 'Georgia, serif', fontSize: '32px', fontStyle: 'bold', color: '#ffd470' }).setOrigin(0.5);
    st.setResolution(2);
    red.add([sg, st]);
    sign.add([plain, red]);
    s.signPlain = plain; s.signRed = red;

    function lantern(side, u) {
      var p = wpt(side, u, H - 14);
      s.add.image(p.x, p.y + 28, 'glow').setDepth(-4400).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6).setScale(0.8);
      var l = s.add.image(p.x, p.y, 'lantern').setOrigin(0.5, 0).setScale(0.8).setDepth(-4300);
      s.tweens.add({
        targets: l, angle: { from: -6, to: 6 }, duration: 1700 + Math.random() * 700,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: Math.random() * 900
      });
    }
    [1.7, 3.4, 8.6, 10.3].forEach(function (u) { lantern('R', u); });
    [0.7, 4.2, 8.2].forEach(function (u) { lantern('L', u); });

    function prop(key, c, r, oy) {
      var p = iso(c, r);
      s.add.image(p.x, p.y, key).setOrigin(0.5, oy || 1).setDepth(p.y);
    }
    prop('plant', 1.0, 9.7);
    prop('plant', 11.0, 9.7);
    prop('lamp', 0.6, 10.5);
    prop('bike', 9.2, 10.2, 0.95);
  }

  // ---------- Joystick trên màn hình ----------
  var joyReady = false;
  function setupJoystick() {
    if (joyReady) return;
    joyReady = true;
    var base = document.getElementById('joy');
    var knob = document.getElementById('knob');
    var R = 48, id = null, cx = 0, cy = 0;
    function setKnob(dx, dy) { knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
    function move(e) {
      if (e.pointerId !== id) return;
      var dx = e.clientX - cx, dy = e.clientY - cy;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; d = R; }
      setKnob(dx, dy);
      if (d / R < 0.15) { joy.x = 0; joy.y = 0; } else { joy.x = dx / R; joy.y = dy / R; }
      e.preventDefault();
    }
    function end(e) {
      if (e.pointerId !== id) return;
      id = null; joy.x = 0; joy.y = 0; setKnob(0, 0);
    }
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

  // ---------- Cảnh chính ----------
  var MainScene = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function MainScene() { Phaser.Scene.call(this, { key: 'main' }); },

    create: function () {
      Game.scene = this;
      var data = Game.data;
      this.data = data;
      this.bought = data.bought;
      this.seats = [];
      this.customers = [];
      this.spots = {};
      this.placed = {};
      this.spawnT = 2;
      this.bobPh = 0;

      buildTextures(this);
      buildWorld(this);

      this.spotG = this.add.graphics().setDepth(-8000);
      this.fxG = this.add.graphics().setDepth(99999);

      var self = this;
      ITEMS.forEach(function (it) { if (self.bought[it.id]) self.placeItem(it.id, false); });
      this.refreshSign();

      var pos = data.pos || { c: 6, r: 6 };
      var p = iso(pos.c, pos.r);
      var shadow = this.add.image(0, 0, 'shadow');
      var body = this.add.image(0, 2, 'pl').setOrigin(0.5, 0.975);
      var tag = this.add.text(0, -92, data.name || '', {
        fontFamily: '"Trebuchet MS", Arial, sans-serif', fontSize: '13px', color: '#fff1d6',
        backgroundColor: 'rgba(21,24,47,0.75)', padding: { x: 6, y: 2 }
      }).setOrigin(0.5);
      tag.setResolution(2);
      this.pl = this.add.container(p.x, p.y, [shadow, body, tag]);
      this.body = body;
      this.pl.setDepth(p.y);

      var cam = this.cameras.main;
      cam.setBackgroundColor('#15182f');
      this.applyZoom();
      cam.centerOn(p.x, p.y - 40);
      cam.startFollow(this.pl, true, 0.12, 0.12, 0, -40);
      this.scale.on('resize', this.applyZoom, this);

      if (this.input.keyboard) {
        this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
      }
    },

    applyZoom: function () {
      var w = this.scale.width, h = this.scale.height;
      var z = Phaser.Math.Clamp(Math.min(w / 520, h / 640), 0.55, 1.3);
      this.cameras.main.setZoom(z);
    },

    // ----- Hiệu ứng nổi -----
    float: function (x, y, str, color) {
      var tx = this.add.text(x, y, str, {
        fontFamily: '"Trebuchet MS", Arial, sans-serif', fontSize: '18px', fontStyle: 'bold',
        color: color || '#ffd470', stroke: '#15182f', strokeThickness: 4
      }).setOrigin(0.5).setDepth(100000);
      tx.setResolution(2);
      this.tweens.add({ targets: tx, y: y - 46, alpha: 0, duration: 950, ease: 'Cubic.easeOut', onComplete: function () { tx.destroy(); } });
    },
    burst: function (x, y) {
      for (var i = 0; i < 10; i++) {
        var a = Math.random() * Math.PI * 2, d = 26 + Math.random() * 34;
        var c = this.add.circle(x, y, 3 + Math.random() * 3, 0xffd470).setDepth(100000);
        this.tweens.add({
          targets: c, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 20, alpha: 0, duration: 520,
          onComplete: (function (o) { return function () { o.destroy(); }; })(c)
        });
      }
    },

    // ----- Đồ vật -----
    refreshSign: function () {
      var on = !!this.bought.sign;
      this.signRed.setVisible(on);
      this.signPlain.setVisible(!on);
    },

    placeItem: function (id, animate) {
      if (this.placed[id]) return;
      var it = DEF[id];
      var p = iso(it.c, it.r);
      var objs = [];
      var self = this;
      if (it.kind === 'sign') {
        this.refreshSign();
      } else if (it.kind === 'stove') {
        objs.push(this.add.image(p.x, p.y, 'stove').setOrigin(0.5, 0.9).setDepth(p.y));
      } else if (it.kind === 'pot') {
        objs.push(this.add.image(p.x, p.y, 'pot').setOrigin(0.5, 0.9).setDepth(p.y));
      } else if (it.kind === 'counter') {
        objs.push(this.add.image(p.x, p.y, 'counter').setOrigin(0.5, 0.9).setDepth(p.y));
      } else if (it.kind === 'table') {
        objs.push(this.add.image(p.x, p.y, 'table').setOrigin(0.5, 0.81).setDepth(p.y));
        [-1, 1].forEach(function (side) {
          var sc = it.c + side * 0.8;
          var sp = iso(sc, it.r);
          objs.push(self.add.image(sp.x, sp.y, 'stool').setOrigin(0.5, 0.88).setDepth(sp.y));
          self.seats.push({ c: sc, r: it.r, tr: it.r, taken: false, table: id });
        });
      }
      this.placed[id] = objs;
      if (animate && objs.length) {
        this.tweens.add({ targets: objs, scaleX: { from: 0.3, to: 1 }, scaleY: { from: 0.3, to: 1 }, duration: 380, ease: 'Back.easeOut' });
      }
    },

    visibleIds: function () {
      var out = [];
      for (var i = 0; i < ITEMS.length && out.length < 3; i++) {
        if (!this.bought[ITEMS[i].id]) out.push(ITEMS[i].id);
      }
      return out;
    },

    spotFor: function (it) {
      var sp = this.spots[it.id];
      if (sp) return sp;
      var p = iso(it.c, it.r);
      var style = {
        fontFamily: '"Trebuchet MS", Arial, sans-serif', fontSize: '13px', color: '#fff1d6',
        backgroundColor: 'rgba(21,24,47,0.78)', padding: { x: 6, y: 2 }
      };
      var name = this.add.text(p.x, p.y - 34, it.icon + ' ' + tr('item_' + it.id), style).setOrigin(0.5).setDepth(90000);
      var cost = this.add.text(p.x, p.y - 14, '💰 ' + fmt(it.cost), {
        fontFamily: '"Trebuchet MS", Arial, sans-serif', fontSize: '17px', fontStyle: 'bold', color: '#ffd470',
        stroke: '#15182f', strokeThickness: 4
      }).setOrigin(0.5).setDepth(90000);
      name.setResolution(2); cost.setResolution(2);
      sp = { name: name, cost: cost, prog: 0, warn: -9999, ok: null };
      this.spots[it.id] = sp;
      return sp;
    },

    relabel: function () {
      for (var id in this.spots) {
        var sp = this.spots[id];
        if (sp && sp.name && sp.name.active) sp.name.setText(DEF[id].icon + ' ' + tr('item_' + id));
      }
    },

    buy: function (it) {
      var d = this.data;
      d.money -= it.cost;
      this.bought[it.id] = true;
      var p = iso(it.c, it.r);
      this.placeItem(it.id, true);
      if (it.kind === 'sign') this.refreshSign();
      this.float(p.x, p.y - 40, '-' + fmt(it.cost), '#ff9d8f');
      this.burst(p.x, p.y - 10);
      var sp = this.spots[it.id];
      if (sp) { sp.name.destroy(); sp.cost.destroy(); delete this.spots[it.id]; }
      if (window.Sound) Sound.play('buy');
      Game.snapshot();
      if (window.Save) Save.write();
      changed();
    },

    updateSpots: function (dt, time) {
      var g = this.spotG;
      g.clear();
      var pg = unIso(this.pl.x, this.pl.y);
      var vis = this.visibleIds();
      var money = this.data.money;
      for (var i = 0; i < ITEMS.length; i++) {
        var it = ITEMS[i];
        if (this.bought[it.id]) continue;
        var show = vis.indexOf(it.id) >= 0;
        var sp = this.spots[it.id];
        if (!show) {
          if (sp) { sp.name.setVisible(false); sp.cost.setVisible(false); sp.prog = 0; }
          continue;
        }
        sp = this.spotFor(it);
        sp.name.setVisible(true); sp.cost.setVisible(true);
        var can = money >= it.cost;
        if (sp.ok !== can) {
          sp.ok = can;
          sp.cost.setColor(can ? '#ffd470' : '#ff9d8f');
        }
        var pulse = 0.5 + 0.5 * Math.sin(time / 280);
        var col = can ? 0xffd470 : 0xe05a4b;
        var a = iso(it.c - 0.6, it.r - 0.6), b = iso(it.c + 0.6, it.r - 0.6), c = iso(it.c + 0.6, it.r + 0.6), d = iso(it.c - 0.6, it.r + 0.6);
        g.fillStyle(col, 0.16 + 0.14 * pulse);
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.closePath(); g.fillPath();
        g.lineStyle(3, col, 0.55 + 0.35 * pulse);
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.closePath(); g.strokePath();

        var dc = pg.c - it.c, dr = pg.r - it.r;
        var dist = Math.sqrt(dc * dc + dr * dr);
        if (dist < 0.8) {
          if (can) {
            sp.prog += dt / 0.9;
            if (sp.prog >= 1) { this.buy(it); continue; }
          } else {
            sp.prog = 0;
            if (time - sp.warn > 2200) {
              sp.warn = time;
              var wp = iso(it.c, it.r);
              this.float(wp.x, wp.y - 50, tr('no_money'), '#ff9d8f');
              if (window.Sound) Sound.play('error');
            }
          }
        } else {
          sp.prog = Math.max(0, sp.prog - dt * 2);
        }
      }
    },

    drawRing: function () {
      var g = this.fxG;
      g.clear();
      for (var id in this.spots) {
        var sp = this.spots[id];
        if (!sp || sp.prog <= 0.001) continue;
        var it = DEF[id], p = iso(it.c, it.r);
        g.lineStyle(7, 0x15182f, 0.6);
        g.beginPath(); g.arc(p.x, p.y - 6, 30, 0, Math.PI * 2, false); g.strokePath();
        g.lineStyle(7, 0xffd470, 1);
        g.beginPath(); g.arc(p.x, p.y - 6, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, sp.prog), false); g.strokePath();
      }
    },

    // ----- Khách -----
    freeSeats: function () {
      var out = [];
      for (var i = 0; i < this.seats.length; i++) if (!this.seats[i].taken) out.push(this.seats[i]);
      return out;
    },

    spawnCustomer: function () {
      var free = this.freeSeats();
      if (!free.length) return;
      var seat = free[Math.floor(Math.random() * free.length)];
      seat.taken = true;
      var sc = LANE + (Math.random() * 2 - 1) * 1.6, sr = 13.8;
      var p = iso(sc, sr);
      var shadow = this.add.image(0, 0, 'shadow');
      var body = this.add.image(0, 2, 'cu' + Math.floor(Math.random() * 5)).setOrigin(0.5, 0.975);
      var bubble = this.add.text(0, -96, '', { fontSize: '22px' }).setOrigin(0.5);
      var sp = this.add.container(p.x, p.y, [shadow, body, bubble]);
      var cr = seat.tr + 1.2;
      this.customers.push({
        sp: sp, body: body, bubble: bubble, shadow: shadow, c: sc, r: sr, seat: seat,
        path: [{ c: LANE, r: 10.3 }, { c: LANE, r: cr }, { c: seat.c, r: cr }, { c: seat.c, r: seat.r }],
        i: 0, state: 'in', ph: Math.random() * 6, timer: 0
      });
    },

    finishEat: function (cu) {
      var amount = 22 + Math.floor(Math.random() * 10);
      this.data.money += amount;
      var p = iso(cu.seat.c, cu.seat.r);
      this.float(p.x, p.y - 70, '+' + amount, '#ffd470');
      if (window.Sound) Sound.play('coin');
      changed();
      cu.state = 'out';
      cu.seat.taken = false;
      cu.bubble.setText('');
      cu.body.y = 2;
      cu.shadow.setScale(1);
      var cr = cu.seat.tr + 1.2;
      cu.c = cu.seat.c; cu.r = cu.seat.r;
      cu.path = [{ c: cu.seat.c, r: cr }, { c: LANE, r: cr }, { c: LANE, r: 10.3 }, { c: LANE + (Math.random() * 2 - 1) * 1.6, r: 13.9 }];
      cu.i = 0;
    },

    updateCustomers: function (dt) {
      var tables = this.seats.length > 0;
      var can = this.bought.stove && tables && this.customers.length < MAX_CUSTOMERS && this.freeSeats().length > 0;
      if (can) {
        this.spawnT -= dt;
        if (this.spawnT <= 0) { this.spawnCustomer(); this.spawnT = 5.5 + Math.random() * 3.5; }
      }
      for (var i = this.customers.length - 1; i >= 0; i--) {
        var cu = this.customers[i];
        if (cu.state === 'eat') {
          cu.timer -= dt;
          if (cu.timer <= 0) this.finishEat(cu);
          continue;
        }
        var tg = cu.path[cu.i];
        var dc = tg.c - cu.c, dr = tg.r - cu.r;
        var dist = Math.sqrt(dc * dc + dr * dr);
        var step = 1.7 * dt;
        if (dist <= step) {
          cu.c = tg.c; cu.r = tg.r; cu.i++;
          if (cu.i >= cu.path.length) {
            if (cu.state === 'in') {
              cu.state = 'eat';
              cu.timer = 7 + Math.random() * 4;
              var sp = iso(cu.seat.c, cu.seat.r);
              cu.sp.x = sp.x; cu.sp.y = sp.y;
              cu.sp.setDepth(sp.y + 0.5);
              cu.body.y = -8;
              cu.shadow.setScale(0.6);
              cu.body.setFlipX(cu.seat.c > DEF[cu.seat.table].c);
              cu.bubble.setText('🍜');
            } else {
              cu.sp.destroy();
              this.customers.splice(i, 1);
            }
            continue;
          }
        } else {
          cu.c += dc / dist * step; cu.r += dr / dist * step;
        }
        var p = iso(cu.c, cu.r);
        cu.sp.x = p.x; cu.sp.y = p.y;
        cu.sp.setDepth(p.y);
        var sdx = dc - dr;
        if (Math.abs(sdx) > 0.01) cu.body.setFlipX(sdx < 0);
        cu.ph += dt * 10;
        cu.body.y = 2 - Math.abs(Math.sin(cu.ph)) * 4;
      }
    },

    update: function (time, delta) {
      var dt = Math.min(delta, 50) / 1000;
      var vx = joy.x, vy = joy.y;
      var k = this.keys;
      if (k) {
        var kx = ((k.RIGHT.isDown || k.D.isDown) ? 1 : 0) - ((k.LEFT.isDown || k.A.isDown) ? 1 : 0);
        var ky = ((k.DOWN.isDown || k.S.isDown) ? 1 : 0) - ((k.UP.isDown || k.W.isDown) ? 1 : 0);
        if (kx || ky) {
          var l = Math.sqrt(kx * kx + ky * ky);
          vx = kx / l; vy = ky / l;
        }
      }
      var mag = Math.min(1, Math.sqrt(vx * vx + vy * vy));
      var pl = this.pl;
      if (mag > 0) {
        pl.x += vx * SPEED * dt;
        pl.y += vy * SPEED * dt;
        var g = unIso(pl.x, pl.y);
        var c = Phaser.Math.Clamp(g.c, 0.4, COLS - 0.4);
        var r = Phaser.Math.Clamp(g.r, 0.4, ROWS - 0.4);
        var q = iso(c, r);
        pl.x = q.x; pl.y = q.y;
        if (Math.abs(vx) > 0.15) this.body.setFlipX(vx < 0);
        this.bobPh += dt * 11 * mag;
        this.body.y = 2 - Math.abs(Math.sin(this.bobPh)) * 5;
      } else {
        this.body.y += (2 - this.body.y) * 0.3;
      }
      pl.setDepth(pl.y);

      this.updateSpots(dt, time);
      this.drawRing();
      this.updateCustomers(dt);
    }
  });

  // ---------- Điều khiển từ app.js ----------
  Game.start = function (data) {
    Game.data = data;
    setupJoystick();
    Game.phaser = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'phaser',
      backgroundColor: '#15182f',
      scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
      input: { activePointers: 3 },
      render: { antialias: true },
      scene: [MainScene]
    });
  };

  Game.snapshot = function () {
    var s = Game.scene;
    if (!s || !s.pl || !Game.data) return;
    var g = unIso(s.pl.x, s.pl.y);
    Game.data.pos = { c: Math.round(g.c * 100) / 100, r: Math.round(g.r * 100) / 100 };
  };

  Game.relabel = function () { if (Game.scene && Game.scene.relabel) Game.scene.relabel(); };
})();
