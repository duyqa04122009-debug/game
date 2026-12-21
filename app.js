(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  var SKEY = 'qvt_session';
  var FB = window.FB;
  var mode = 'login';
  var busy = false;
  var started = false;
  var panelName = null;
  var shopTab = 'gems';
  var BAD_WORDS = ['dm', 'dmm', 'đm', 'cc', 'lồn', 'cặc', 'buồi', 'đụ', 'fuck', 'shit', 'admin'];

  // ---------- Tiện ích ----------
  function msg(text, ok) {
    var m = $('msg');
    m.textContent = text || '';
    m.className = 'msg' + (ok ? ' ok' : '');
  }
  function setBusy(b) {
    busy = b;
    ['btnMain', 'btnGoogle', 'btnGuest', 'btnForgot'].forEach(function (id) { $(id).disabled = b; });
  }
  function fmt(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function readSession() {
    try { var s = localStorage.getItem(SKEY); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  }
  function toast(text) {
    var el = $('toast');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.add('hidden'); }, 1800);
  }
  function badName(n) {
    var low = n.toLowerCase().replace(/\s+/g, '');
    for (var i = 0; i < BAD_WORDS.length; i++) if (low.indexOf(BAD_WORDS[i]) >= 0) return true;
    return false;
  }

  function errText(e) {
    var c = (e && e.code) || '';
    var map = {
      'auth/invalid-email': 'Email chưa đúng định dạng.',
      'auth/user-not-found': 'Không tìm thấy tài khoản này.',
      'auth/wrong-password': 'Sai mật khẩu.',
      'auth/invalid-credential': 'Email hoặc mật khẩu chưa đúng.',
      'auth/email-already-in-use': 'Email này đã có tài khoản. Hãy chuyển sang Đăng nhập.',
      'auth/weak-password': 'Mật khẩu cần ít nhất 6 ký tự.',
      'auth/network-request-failed': 'Mạng yếu hoặc mất kết nối. Thử lại sau.',
      'auth/too-many-requests': 'Thử quá nhiều lần. Đợi một lúc rồi thử lại.',
      'auth/popup-closed-by-user': 'Bạn đã đóng cửa sổ Google.',
      'auth/cancelled-popup-request': 'Bạn đã đóng cửa sổ Google.',
      'auth/popup-blocked': 'Trình duyệt chặn cửa sổ Google. Hãy cho phép cửa sổ bật lên.',
      'auth/operation-not-allowed': 'Cách đăng nhập này chưa bật trong Firebase (Authentication > Sign-in method).',
      'auth/unauthorized-domain': 'Tên miền chưa được thêm vào Firebase (Authentication > Settings > Authorized domains).',
      'auth/requires-recent-login': 'Cần đăng nhập lại rồi thử xóa tài khoản một lần nữa.'
    };
    return map[c] || ('Có lỗi xảy ra' + (c ? ' (' + c + ')' : '') + '.');
  }

  // ---------- Trạng thái mạng ----------
  function updateNet() {
    var on = navigator.onLine;
    $('ownerNet').className = 'dot' + (on ? ' on' : '');
    $('ownerNetTxt').textContent = on ? 'Online' : 'Offline';
    var note = '';
    if (!FB.ready) note = 'Chưa cấu hình Firebase: chỉ chơi khách offline.';
    else if (!on) note = 'Bạn đang offline. Có thể chơi khách, tiến trình lưu trong máy.';
    $('netNote').textContent = note;
  }
  window.addEventListener('online', updateNet);
  window.addEventListener('offline', updateNet);

  // ---------- Đăng nhập / đăng ký ----------
  function setMode(m) {
    mode = m;
    $('tabLogin').classList.toggle('on', m === 'login');
    $('tabReg').classList.toggle('on', m === 'reg');
    $('inName').classList.toggle('hidden', m !== 'reg');
    $('btnForgot').classList.toggle('hidden', m !== 'login');
    $('btnMain').textContent = m === 'reg' ? 'Tạo tài khoản' : 'Đăng nhập';
    $('inPass').setAttribute('autocomplete', m === 'reg' ? 'new-password' : 'current-password');
    msg('');
  }
  $('tabLogin').addEventListener('click', function () { setMode('login'); });
  $('tabReg').addEventListener('click', function () { setMode('reg'); });

  function needNet() {
    if (!FB.ready) { msg('Chưa cấu hình Firebase. Mở file firebase-config.js để điền, hoặc bấm "Chơi khách".'); return true; }
    if (!navigator.onLine) { msg('Đang offline. Đăng nhập lần đầu cần mạng, bạn có thể bấm "Chơi khách".'); return true; }
    return false;
  }

  function go(uid, name, m) {
    var s = { uid: uid, name: name, mode: m };
    try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) {}
    runLoading(s);
  }

  $('btnMain').addEventListener('click', function () {
    if (busy || needNet()) return;
    var email = $('inEmail').value.trim();
    var pass = $('inPass').value;
    var name = $('inName').value.trim();
    if (!email || !pass) { msg('Nhập email và mật khẩu.'); return; }
    if (mode === 'reg') {
      if (name.length < 2) { msg('Tên chủ quán cần ít nhất 2 ký tự.'); return; }
      if (badName(name)) { msg('Tên này không phù hợp. Hãy chọn tên khác.'); return; }
      setBusy(true);
      FB.auth.createUserWithEmailAndPassword(email, pass).then(function (cr) {
        cr.user.sendEmailVerification().catch(function () {});
        return cr.user.updateProfile({ displayName: name }).catch(function () {}).then(function () {
          go(cr.user.uid, name, 'account');
        });
      }).catch(function (e) { msg(errText(e)); setBusy(false); });
    } else {
      setBusy(true);
      FB.auth.signInWithEmailAndPassword(email, pass).then(function (cr) {
        go(cr.user.uid, cr.user.displayName || email.split('@')[0], 'account');
      }).catch(function (e) { msg(errText(e)); setBusy(false); });
    }
  });

  $('btnForgot').addEventListener('click', function () {
    if (busy || needNet()) return;
    var email = $('inEmail').value.trim();
    if (!email) { msg('Nhập email của bạn ở ô Email rồi bấm lại.'); return; }
    setBusy(true);
    FB.auth.sendPasswordResetEmail(email).then(function () {
      msg('Đã gửi email đặt lại mật khẩu. Hãy kiểm tra hộp thư (cả thư rác).', true);
      setBusy(false);
    }).catch(function (e) { msg(errText(e)); setBusy(false); });
  });

  $('btnGoogle').addEventListener('click', function () {
    if (busy || needNet()) return;
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
      msg('Đăng nhập Google trên APK sẽ thêm ở giai đoạn đóng gói. Tạm dùng email hoặc chơi khách.');
      return;
    }
    setBusy(true);
    FB.auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(function (cr) {
      var u = cr.user;
      go(u.uid, u.displayName || (u.email ? u.email.split('@')[0] : 'Chủ quán'), 'account');
    }).catch(function (e) { msg(errText(e)); setBusy(false); });
  });

  function goLocal(name) {
    var uid = 'local-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    go(uid, name, 'local');
  }
  $('btnGuest').addEventListener('click', function () {
    if (busy) return;
    setBusy(true);
    var name = 'Khách ' + Math.floor(1000 + Math.random() * 9000);
    if (FB.ready && navigator.onLine) {
      FB.auth.signInAnonymously().then(function (cr) {
        go(cr.user.uid, name, 'guest');
      }).catch(function () { goLocal(name); });
    } else {
      goLocal(name);
    }
  });

  // ---------- Màn hình tải ----------
  var TIPS = ['Đang nhóm bếp...', 'Đang treo đèn lồng...', 'Đang quét vỉa hè...', 'Đang chuẩn bị nồi nước dùng...'];

  function runLoading(s) {
    $('authScreen').classList.add('hidden');
    $('loadScreen').classList.remove('hidden');
    $('ownerName').textContent = s.name;
    updateNet();

    var fill = $('barFill'), tip = $('loadTip'), p = 0, i = 0;
    var timer = setInterval(function () {
      p = Math.min(p + 6 + Math.random() * 10, 90);
      fill.style.width = p + '%';
      tip.textContent = TIPS[i++ % TIPS.length];
    }, 420);
    var t0 = Date.now();

    Save.waitAuth().then(function () {
      return Save.load(s.uid, s.name);
    }).catch(function (e) {
      console.warn('Nạp lỗi', e);
      Save.uid = s.uid;
      Save.data = Save.migrate(Save.defaults(s.name), s.name);
    }).then(function () {
      var wait = Math.max(0, 1800 - (Date.now() - t0));
      setTimeout(function () {
        clearInterval(timer);
        fill.style.width = '100%';
        setTimeout(function () { startGame(s); }, 350);
      }, wait);
    });
  }

  // ---------- HUD ----------
  function setHud() {
    if (!Save.data) return;
    $('valMoney').textContent = fmt(Save.data.money);
    $('valGem').textContent = fmt(Save.data.gems);
    $('avStar').textContent = fmt(Save.data.stars);
    $('btnProfile').querySelector('span').textContent = AVATARS[Save.data.avatar || 0];
  }

  function statusText(k) { return window.t(k); }

  function applyIcons() {
    var cs = document.querySelectorAll('#cur .ic');
    if (cs[0]) cs[0].innerHTML = Icons.html('coin', 24);
    if (cs[1]) cs[1].innerHTML = Icons.html('gem', 24);
    var bs = document.querySelectorAll('#nav button');
    for (var i = 0; i < bs.length; i++) bs[i].querySelector('i').innerHTML = Icons.html(bs[i].getAttribute('data-tab'), 28);
  }

  function startGame(s) {
    if (started) return;
    started = true;
    window.__session = s;
    var st = Save.data.settings;
    window.LANG = st.lang;
    Sound.on = st.sound;
    applyLang();
    $('loadScreen').classList.add('hidden');
    $('gameWrap').classList.remove('hidden');
    setHud();
    Game.onChange = setHud;
    setInterval(setHud, 800);
    Save.onStatus = function () { var el = $('saveState'); if (el) el.textContent = statusText(Save.status); };
    Save.setStatus(navigator.onLine ? 'saved_local' : 'saved_offline');
    var firstQ = false;
    if (['low', 'med', 'high'].indexOf(st.q) < 0) {
      st.q = Perf.detect().level; st.qAuto = true; firstQ = true; Save.write();
    }
    Game.onQuality = function (lv) {
      Save.data.settings.q = lv; Save.write();
      toast(window.t('q_dropped', { q: window.t('q_' + lv) }));
      if (panelName === 'settings') renderPanel();
    };
    Game.notify = toast;
    Game.dayKey = dayKey;
    Game.start(Save.data);
    if (firstQ) toast(window.t('q_detected', { q: window.t('q_' + st.q) }));
    applyIcons();
    Icons.onload = function () { applyIcons(); if (panelName) renderPanel(); };
    if (!Save.data.shop) { openPanel('profile'); toast(window.t('shop_first')); }
    else if (!Save.data.story.intro) { Save.data.story.intro = 1; Save.write(); openStory('story_intro'); }
    Save.start(function () { Game.snapshot(); });
    if (Save.tampered) toast('Phát hiện bản lưu bị sửa, đã dùng bản sao lưu.');
  }

  // ---------- Điểm danh ----------
  function dayKey(ms) {
    var d = new Date(ms);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function clockOk() {
    // Chặn tua ngược đồng hồ để gian lận điểm danh
    return Date.now() >= (Save.data.maxT || 0) - 5 * 60 * 1000;
  }
  function claimDaily() {
    var D = Save.data.daily;
    var today = dayKey(Date.now());
    if (D.date === today) return;
    if (!clockOk()) { toast('Đồng hồ máy bất thường. Hãy chỉnh lại giờ.'); Sound.play('error'); return; }
    D.streak = (D.date === dayKey(Date.now() - 864e5)) ? D.streak + 1 : 1;
    D.date = today;
    var g = Math.min(2 + D.streak, 9), m = 100 * Math.min(D.streak, 7);
    Save.data.gems += g;
    Save.data.money += m;
    Save.write();
    setHud();
    Sound.play('claim');
    toast(window.t('daily_got', { g: g, m: m }));
    renderPanel();
  }

  // ---------- Bảng gỗ ----------
  var PACKS = [
    { id: 'small', gems: 50, bonus: 0 },
    { id: 'medium', gems: 120, bonus: 10 },
    { id: 'large', gems: 300, bonus: 20 },
    { id: 'chest', gems: 700, bonus: 30 }
  ];
  var EXCH = [{ g: 5, m: 1000 }, { g: 20, m: 5000 }, { g: 50, m: 15000 }];

  function itemRow(ico, title, sub, right) {
    return '<div class="item"><div class="ico">' + ico + '</div><div class="grow"><b>' + title + '</b><small>' + sub + '</small></div>' + right + '</div>';
  }

  function menuHtml() {
    var t = window.t, d = Save.data, cap = Game.cap(), h = '<p class="sec">' + t('menu_dishes') + '</p>';
    Game.dishes.forEach(function (x) {
      var open = Game.unlocked(x), need = '';
      for (var k in x.need) need += Icons.html(k, 16) + x.need[k] + ' ';
      h += '<div class="item' + (open ? '' : ' lock') + '"><div class="ico">' + Icons.html(x.id, 38) + '</div><div class="grow"><b>' + t('dish_' + x.id) + '</b>' +
        '<small>' + need + '· ⏱ ' + x.time + ' ' + t('secs') + (open ? ' · ' + t('sold_n', { n: fmt((d.sold || {})[x.id] || 0) }) : '') + '</small></div>' +
        (open ? '<b class="price">💰 ' + x.price + '</b>' : '<span class="tag">🔒 ' + t(x.ch && d.story.step < (x.ch - 1) * 5 ? 'need_ch' + x.ch : 'need_' + x.st) + '</span>') + '</div>';
    });
    h += '<p class="sec">' + t('menu_stock') + '</p>';
    Game.ingIds.forEach(function (k) {
      var n = (d.inv || {})[k] || 0, pc = Math.min(100, Math.round(n / cap * 100));
      h += itemRow(Icons.html(k, 34), t('ing_' + k), '<i class="bar2"><b class="' + (n ? '' : 'z') + '" style="width:' + pc + '%"></b></i>', '<b class="price">' + n + '/' + cap + '</b>');
    });
    return h + '<p class="note2">' + t('menu_cap', { n: 6 }) + '</p>';
  }

  // ---------- Avatar, nhiệm vụ ngày, huy hiệu ----------
  var AVATARS = ['🧑‍🍳', '👩‍🍳', '👨‍🍳', '🐱', '🐶', '🐼', '🦊', '🐯', '🐰', '🐸', '🐲', '👑'];
  var AV_NEED = [0, 0, 0, 0, 0, 0, 10, 25, 50, 100, 200, 500];   // số sao cần để mở avatar
  var QUESTS = [
    { k: 'serve', n: 10, g: 2, m: 100 },
    { k: 'serve', n: 25, g: 4, m: 0 },
    { k: 'earn', n: 1000, g: 3, m: 200 }
  ];
  var BADGES = [
    { id: 'first', f: function (d) { return d.stats.served >= 1; } },
    { id: 's50', f: function (d) { return d.stats.served >= 50; } },
    { id: 's500', f: function (d) { return d.stats.served >= 500; } },
    { id: 'm5k', f: function (d) { return d.stats.earned >= 5000; } },
    { id: 'm100k', f: function (d) { return d.stats.earned >= 100000; } },
    { id: 'star50', f: function (d) { return d.stars >= 50; } },
    { id: 'team', f: function (d) { return Object.keys(d.staff || {}).length >= 6; } },
    { id: 'big', f: function (d) { return !!d.bought.expand; } },
    { id: 'fashion', f: function (d) { return Object.keys(d.wardrobe || {}).length >= 3; } }
  ];
  var STORY = [
    { k: 'stove', n: 1, f: function (d) { return d.bought.stove ? 1 : 0; }, g: 1, m: 0 },
    { k: 'serve5', n: 5, f: function (d) { return d.stats.served; }, g: 2, m: 100 },
    { k: 'tables', n: 3, f: function (d) { return ['table1', 'table2', 'table3'].filter(function (k) { return d.bought[k]; }).length; }, g: 2, m: 150 },
    { k: 'staff1', n: 1, f: function (d) { return Object.keys(d.staff || {}).length; }, g: 3, m: 200 },
    { k: 'earn5k', n: 5000, f: function (d) { return d.stats.earned; }, g: 5, m: 500 },
    { k: 'hue1', n: 10, f: function (d) { return ((d.sold || {}).bunbo || 0) + ((d.sold || {}).banhbeo || 0); }, g: 3, m: 300 },
    { k: 'hue2', n: 1, f: function (d) { return d.stats.rival || 0; }, g: 4, m: 400 },
    { k: 'hue3', n: 6, f: function (d) { return ['table1', 'table2', 'table3', 'table4', 'table5', 'table6', 'table7', 'table8'].filter(function (k) { return d.bought[k]; }).length; }, g: 4, m: 500 },
    { k: 'hue4', n: 3, f: function (d) { return (d.staff || {}).waiter || 0; }, g: 5, m: 600 },
    { k: 'hue5', n: 50000, f: function (d) { return d.stats.earned; }, g: 10, m: 2000 },
    { k: 'hoi1', n: 10, f: function (d) { return ((d.sold || {}).caolau || 0) + ((d.sold || {}).miquang || 0); }, g: 4, m: 400 },
    { k: 'hoi2', n: 3, f: function (d) { return d.stats.vip || 0; }, g: 4, m: 500 },
    { k: 'hoi3', n: 4, f: function (d) { return Object.keys(d.staff || {}).length; }, g: 5, m: 600 },
    { k: 'hoi4', n: 3, f: function (d) { return d.stats.rival || 0; }, g: 5, m: 800 },
    { k: 'hoi5', n: 200000, f: function (d) { return d.stats.earned; }, g: 12, m: 4000 }
  ];
  var storyMsg = '';
  function openStory(key) { storyMsg = key; openPanel('story'); }
  function storyHtml() {
    var t = window.t;
    return '<div class="prof"><div class="bigavatar">👵</div><b>' + t('story_title') + '</b></div><p class="speech">' + t(storyMsg) + '</p>' +
      '<button class="btn primary" type="button" data-act="storyclose">' + t('story_continue') + '</button>';
  }
  function storyBlock() {
    var t = window.t, d = Save.data, s = d.story;
    var chn = s.step >= 10 ? 3 : (s.step >= 5 ? 2 : 1), h = '<p class="sec">📖 ' + t('story_ch' + chn) + ' (' + Math.min(s.step - (chn - 1) * 5, 5) + '/5)</p>';
    if (s.step >= STORY.length) return h + '<p class="note2">' + t('story_end3') + '</p>';
    var x = STORY[s.step], cur = Math.min(x.f(d), x.n), ok = cur >= x.n;
    return h + itemRow('👵', t('so_' + x.k), '<i class="bar2"><b style="width:' + Math.round(cur / x.n * 100) + '%"></b></i>' + fmt(cur) + '/' + fmt(x.n) + ' · 💎' + x.g + (x.m ? ' 💰' + x.m : ''),
      ok ? '<button class="btn mini primary" data-act="storyclaim">' + t('daily_claim') + '</button>' : '<span class="tag">🔒</span>');
  }
  function qdToday() {
    var q = Save.data.qd, dk = dayKey(Date.now());
    if (q.date !== dk) { q.date = dk; q.serve = 0; q.earn = 0; q.claim = [0, 0, 0]; }
    return q;
  }
  function avatarHtml() {
    var t = window.t, d = Save.data, cur = d.avatar || 0;
    return '<p class="sec">' + t('avatar') + '</p><div class="chips">' + AVATARS.map(function (a, i) {
      var lock = d.stars < AV_NEED[i];
      return '<button type="button" class="chip av' + (cur === i ? ' on' : '') + (lock ? ' lock' : '') + '" data-act="avatar" data-v="' + i + '"><span>' + a + '</span>' + (lock ? '<small>⭐' + AV_NEED[i] + '</small>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function questHtml() {
    var t = window.t, d = Save.data, q = qdToday();
    var done = d.daily.date === dayKey(Date.now());
    var nextStreak = done ? d.daily.streak : ((d.daily.date === dayKey(Date.now() - 864e5)) ? d.daily.streak + 1 : 1);
    var g = Math.min(2 + nextStreak, 9), m = 100 * Math.min(nextStreak, 7);
    var h = storyBlock() + itemRow('📅', t('daily_title'), t('daily_reward', { g: g, m: fmt(m) }) + '<br>' + t('streak', { n: d.daily.streak }),
      done ? '<button class="btn mini" disabled>' + t('daily_done') + '</button>' : '<button class="btn mini primary" data-act="daily">' + t('daily_claim') + '</button>');
    h += '<p class="sec">' + t('quest_today') + '</p>';
    QUESTS.forEach(function (x, i) {
      var cur = Math.min(q[x.k], x.n), ok = cur >= x.n;
      h += itemRow('🎯', t('qs_' + x.k, { n: fmt(x.n) }),
        '<i class="bar2"><b style="width:' + Math.round(cur / x.n * 100) + '%"></b></i>' + fmt(cur) + '/' + fmt(x.n) + ' · 💎' + x.g + (x.m ? ' 💰' + x.m : ''),
        q.claim[i] ? '<span class="tag">✔</span>' : (ok ? '<button class="btn mini primary" data-act="qclaim" data-v="' + i + '">' + t('daily_claim') + '</button>' : '<span class="tag">🔒</span>'));
    });
    var n = 0, bh = '';
    BADGES.forEach(function (b) {
      var on = b.f(d); if (on) n++;
      bh += '<div class="badge' + (on ? ' on' : '') + '"><span>' + (on ? '🏅' : '🔒') + '</span><small>' + t('bd_' + b.id) + '</small></div>';
    });
    return h + '<p class="sec">' + t('badges') + ' ' + n + '/' + BADGES.length + '</p><div class="badges">' + bh + '</div>';
  }

  var UPC = { spd: { max: 5, base: 250 }, carry: { max: 2, base: 600 }, tip: { max: 5, base: 300 } };
  function upCost(k, L) { return Math.round(UPC[k].base * Math.pow(L + 1, 1.5)); }
  function ownerHtml() {
    var t = window.t, d = Save.data, K = Game.looks, lk = d.look || { outfit: 'apron', hat: 'nonla', hair: 0, color: 0 }, w = d.wardrobe || {};
    function price(o) { return !(o.p || o.g) || w[o.id] ? '' : '<small>' + (o.p ? '💰' + o.p : '💎' + o.g) + '</small>'; }
    function chip(k, v, label, cur, o) {
      var owned = !o || !(o.p || o.g) || w[o.id];
      return '<button type="button" class="chip' + (String(cur) === String(v) ? ' on' : '') + (owned ? '' : ' lock') + '" data-act="look" data-k="' + k + '" data-v="' + v + '">' + label + (o ? price(o) : '') + '</button>';
    }
    function hex(c) { return '<i class="dot" style="background:#' + ('000000' + c.toString(16)).slice(-6) + '"></i>'; }
    var h = '<p class="sec">' + t('owner_look') + '</p>';
    h += '<div class="chiprow"><span>' + t('lk_outfit') + '</span><div class="chips">' + K.outfits.map(function (o) { return chip('outfit', o.id, t('of_' + o.id), lk.outfit, o); }).join('') + '</div></div>';
    h += '<div class="chiprow"><span>' + t('lk_hat') + '</span><div class="chips">' + K.hats.map(function (o) { return chip('hat', o.id, t('hat_' + o.id), lk.hat, o); }).join('') + '</div></div>';
    h += '<div class="chiprow"><span>' + t('lk_hair') + '</span><div class="chips">' + K.hairs.map(function (c, i) { return chip('hair', i, hex(c), lk.hair); }).join('') + '</div></div>';
    h += '<div class="chiprow"><span>' + t('lk_color') + '</span><div class="chips">' + K.colors.map(function (c, i) { return chip('color', i, hex(c), lk.color); }).join('') + '</div></div>';
    h += '<p class="sec">' + t('owner_up') + '</p>';
    ['spd', 'carry', 'tip'].forEach(function (k) {
      var L = (d.owner || {})[k] || 0, full = L >= UPC[k].max;
      h += '<div class="item"><div class="ico">' + Icons.html('staff', 34) + '</div><div class="grow"><b>' + t('up_' + k) + ' · ' + t('staff_lv', { n: L }).replace('/5', '/' + UPC[k].max) + '</b><small>' + t('up_' + k + '_d') + '</small></div>' +
        (full ? '<span class="tag">' + t('up_max') + '</span>' : '<button type="button" class="btn small" data-act="ownup" data-v="' + k + '">💰 ' + fmt(upCost(k, L)) + '</button>') + '</div>';
    });
    return h;
  }
  function doLook(k, v) {
    var d = Save.data, K = Game.looks, lk = d.look || { outfit: 'apron', hat: 'nonla', hair: 0, color: 0 };
    var list = k === 'outfit' ? K.outfits : (k === 'hat' ? K.hats : null);
    if (list) {
      var o = null; list.forEach(function (x) { if (x.id === v) o = x; });
      if (!o) return;
      d.wardrobe = d.wardrobe || {};
      if ((o.p || o.g) && !d.wardrobe[o.id]) {
        if (o.p && d.money < o.p) { toast(window.t('no_money')); Sound.play('error'); return; }
        if (o.g && d.gems < o.g) { toast(window.t('no_gems')); Sound.play('error'); return; }
        if (o.p) d.money -= o.p; else d.gems -= o.g;
        d.wardrobe[o.id] = 1;
        setHud();
      }
      lk[k] = v;
    } else lk[k] = Number(v);
    d.look = lk;
    Game.setLook(lk);
    Save.write(); Sound.play('buy'); renderPanel();
  }
  function doOwnerUp(k) {
    var d = Save.data; d.owner = d.owner || {};
    var L = d.owner[k] || 0;
    if (L >= UPC[k].max) return;
    var c = upCost(k, L);
    if (d.money < c) { toast(window.t('no_money')); Sound.play('error'); return; }
    d.money -= c; d.owner[k] = L + 1;
    setHud(); Save.write(); Sound.play('buy'); toast(window.t('up_ok')); renderPanel();
  }

  function staffHtml() {
    var t = window.t, h = '<p class="note2">' + t('staff_hint') + '</p>';
    Game.roles.forEach(function (r) {
      var i = Game.staffInfo(r.id), open = i.lv > 0;
      var sub = t('eff_' + r.id) + (open ? ' · ' + t('staff_wage', { n: i.wage }) : (i.reqOk ? '' : ' · ' + t('staff_req', { x: t('item_' + r.req) })));
      h += '<div class="item' + (open ? '' : ' lock') + '"><div class="ico">' + Icons.html('staff', 38) + '</div><div class="grow"><b>' + t('role_' + r.id) + '</b>' +
        '<small>' + sub + '</small>' + (open ? '<i class="bar2"><b style="width:' + i.stamina + '%"></b></i>' : '') + '</div>' +
        (open ? '<b class="price">' + t('staff_lv', { n: i.lv }) + '</b>' : '<span class="tag">💰 ' + fmt(r.base) + '</span>') + '</div>';
    });
    return h;
  }

  function qualityHtml() {
    var t = window.t, st = Save.data.settings;
    var seg = ['low', 'med', 'high'].map(function (k) {
      return '<button type="button" data-act="quality" data-v="' + k + '" class="' + (st.q === k ? 'on' : '') + '">' + t('q_' + k) + '</button>';
    }).join('');
    return '<div class="row"><span>' + t('quality') + '</span><div class="seg">' + seg + '</div></div>' +
      '<div class="row"><span>' + t('q_auto') + '</span><div class="seg">' +
      '<button type="button" data-act="qauto" data-v="1" class="' + (st.qAuto ? 'on' : '') + '">' + t('on') + '</button>' +
      '<button type="button" data-act="qauto" data-v="0" class="' + (!st.qAuto ? 'on' : '') + '">' + t('off') + '</button></div></div>' +
      '<p class="note2">' + t('q_hint') + '</p>';
  }

  function panelHtml() {
    var t = window.t, d = Save.data, s = window.__session || {};
    if (panelName === 'staff') return staffHtml();
    if (panelName === 'menu') return menuHtml();

    if (panelName === 'quest') return questHtml();
    if (panelName === 'story') return storyHtml();

    if (panelName === 'shop') {
      var h = '<div class="subtabs">';
      ['gems', 'exchange', 'offers'].forEach(function (k) {
        h += '<button type="button" data-act="shoptab" data-v="' + k + '" class="' + (shopTab === k ? 'on' : '') + '">' + t('tab_' + k) + '</button>';
      });
      h += '</div>';
      if (shopTab === 'gems') {
        PACKS.forEach(function (p) {
          h += itemRow('💎', t('pack_' + p.id), fmt(p.gems) + ' 💎' + (p.bonus ? ' · ' + t('bonus', { n: p.bonus }) : ''),
            '<button class="btn mini" disabled>' + t('soon_btn') + '</button>');
        });
        h += '<p class="note2">' + t('pay_note') + '</p>';
      } else if (shopTab === 'exchange') {
        h += '<p class="note2">' + t('exch_hint') + '</p>';
        EXCH.forEach(function (x, i) {
          var ok = d.gems >= x.g;
          h += itemRow('💰', fmt(x.m) + ' 💰', x.g + ' 💎',
            '<button class="btn mini' + (ok ? ' primary' : '') + '" data-act="exch" data-i="' + i + '">' + t('exch_btn') + '</button>');
        });
      } else {
        h += '<p class="soonmsg">' + t('offers_soon') + '</p>';
      }
      return h;
    }

    if (panelName === 'settings') {
      return '<div class="row"><span>' + t('lang') + '</span><div class="seg">' +
        '<button type="button" data-act="lang" data-v="vi" class="' + (window.LANG === 'vi' ? 'on' : '') + '">Tiếng Việt</button>' +
        '<button type="button" data-act="lang" data-v="en" class="' + (window.LANG === 'en' ? 'on' : '') + '">English</button></div></div>' +
        '<div class="row"><span>' + t('sound') + '</span><div class="seg">' +
        '<button type="button" data-act="sound" data-v="1" class="' + (Sound.on ? 'on' : '') + '">' + t('on') + '</button>' +
        '<button type="button" data-act="sound" data-v="0" class="' + (!Sound.on ? 'on' : '') + '">' + t('off') + '</button></div></div>' +
        qualityHtml() +
        '<p class="note2" id="saveState">' + statusText(Save.status) + '</p>' +
        '<button class="btn primary" type="button" data-act="savenow">' + t('save_now') + '</button>' +
        '<button class="btn ghost" type="button" data-act="logout">' + t('logout') + '</button>' +
        '<button class="link danger" type="button" data-act="delete">' + t('delete_acc') + '</button>';
    }

    if (panelName === 'profile') {
      var modeTxt = t('mode_' + (s.mode === 'guest' ? 'guest' : (s.mode === 'local' ? 'local' : 'account')));
      return '<div class="prof"><div class="bigavatar">' + AVATARS[d.avatar || 0] + '</div><b>' + esc(d.name) + '</b><span>' + t('role') + '</span>' +
        '<small>' + modeTxt + '</small></div>' +
        itemRow('⭐', t('stars'), fmt(d.stars), '') +
        avatarHtml() +
        '<div class="row"><span>' + t('shop_name') + '</span></div>' +
        '<input id="inShop" class="shopin" type="text" maxlength="20" placeholder="Quán Việt" value="' + esc(d.shop || '') + '">' +
        '<button class="btn primary" type="button" data-act="shopsave">' + t('shop_save') + '</button>' +
        ownerHtml();
    }
    return '';
  }

  var TITLES = { staff: 'staff_title', menu: 'menu_title', quest: 'quest_title', shop: 'shop_title', settings: 'settings_title', profile: 'profile_title', story: 'story_title' };

  function renderPanel() {
    if (!panelName) return;
    $('panelTitle').textContent = window.t(TITLES[panelName]);
    $('panelBody').innerHTML = panelHtml();
  }

  function setNav(tab) {
    var bs = document.querySelectorAll('#nav button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-tab') === tab);
  }

  function openPanel(name) {
    if (name === 'home') { closePanel(); return; }
    panelName = name;
    renderPanel();
    $('panel').classList.remove('hidden');
    setNav(TITLES[name] && ['staff', 'menu', 'quest', 'shop'].indexOf(name) >= 0 ? name : 'home');
    Sound.play('click');
  }
  function closePanel() {
    panelName = null;
    $('panel').classList.add('hidden');
    setNav('home');
  }

  function doExchange(i) {
    var x = EXCH[i], d = Save.data;
    if (!x) return;
    if (d.gems < x.g) { toast(window.t('exch_no')); Sound.play('error'); return; }
    d.gems -= x.g;
    d.money += x.m;
    Save.write();
    setHud();
    Sound.play('buy');
    toast(window.t('exch_ok'));
    renderPanel();
  }

  function logout(force) {
    var s = window.__session || {};
    if (!force && s.mode !== 'account' && !window.confirm(window.t('confirm_guest'))) return;
    Game.snapshot();
    Save.write();
    try { localStorage.removeItem(SKEY); } catch (e) {}
    var done = function () { location.reload(); };
    if (FB.ready) { FB.auth.signOut().then(done, done); } else { done(); }
  }

  function deleteAccount() {
    if (!window.confirm(window.t('confirm_delete'))) return;
    var s = window.__session || {};
    var u = FB.ready ? FB.auth.currentUser : null;
    var finish = function () {
      Save.wipe().then(function () {
        try { localStorage.removeItem(SKEY); } catch (e) {}
        location.reload();
      });
    };
    if (u && s.mode !== 'local' && navigator.onLine) {
      Save.wipe().then(function () {
        return u.delete();
      }).then(function () {
        try { localStorage.removeItem(SKEY); } catch (e) {}
        location.reload();
      }).catch(function (e) { toast(errText(e)); });
    } else {
      finish();
    }
  }

  // Một chỗ xử lý mọi nút trong bảng gỗ
  $('panelBody').addEventListener('click', function (e) {
    var el = e.target;
    while (el && el !== this && !el.getAttribute('data-act')) el = el.parentNode;
    if (!el || el === this) return;
    var act = el.getAttribute('data-act'), v = el.getAttribute('data-v');
    if (act === 'shoptab') { shopTab = v; renderPanel(); Sound.play('click'); }
    else if (act === 'exch') doExchange(Number(el.getAttribute('data-i')));
    else if (act === 'daily') claimDaily();
    else if (act === 'lang') {
      window.LANG = v; Save.data.settings.lang = v; Save.write();
      applyLang(); renderPanel(); Game.relabel(); Sound.play('click');
    } else if (act === 'sound') {
      Sound.on = v === '1'; Save.data.settings.sound = Sound.on; Save.write();
      renderPanel(); Sound.play('click');
    } else if (act === 'storyclaim') {
      var sx = STORY[Save.data.story.step];
      if (!sx || sx.f(Save.data) < sx.n) return;
      Save.data.story.step++; Save.data.gems += sx.g; Save.data.money += sx.m;
      setHud(); Save.write(); Sound.play('claim');
      var stp = Save.data.story.step;
      Game.refreshStory();
      openStory(stp === 5 ? 'story_end' : (stp === 10 ? 'story_end2' : (stp >= STORY.length ? 'story_end3' : 'sd_' + sx.k)));
    } else if (act === 'storyclose') {
      closePanel();
    } else if (act === 'avatar') {
      var ai = Number(v);
      if (Save.data.stars < AV_NEED[ai]) { toast(window.t('av_locked', { n: AV_NEED[ai] })); Sound.play('error'); return; }
      Save.data.avatar = ai; setHud(); Save.write(); Sound.play('click'); renderPanel();
    } else if (act === 'qclaim') {
      var qi = Number(v), q = qdToday(), X = QUESTS[qi];
      if (!X || q.claim[qi] || q[X.k] < X.n) return;
      q.claim[qi] = 1; Save.data.gems += X.g; Save.data.money += X.m;
      setHud(); Save.write(); Sound.play('claim'); toast(window.t('daily_got', { g: X.g, m: X.m })); renderPanel();
    } else if (act === 'look') {
      doLook(el.getAttribute('data-k'), v);
    } else if (act === 'ownup') {
      doOwnerUp(v);
    } else if (act === 'shopsave') {
      var nm = ($('inShop').value || '').trim().replace(/\s+/g, ' ');
      if (nm.length < 2 || nm.length > 20 || badName(nm)) { toast(window.t('shop_bad')); Sound.play('error'); return; }
      Save.data.shop = nm; Game.setShopName(nm); Save.write();
      toast(window.t('shop_ok')); Sound.play('buy'); renderPanel();
      if (!Save.data.story.intro) { Save.data.story.intro = 1; Save.write(); openStory('story_intro'); }
    } else if (act === 'quality') {
      Save.data.settings.q = v; Save.data.settings.qAuto = false;
      Game.setAuto(false); Game.setQuality(v); Save.write();
      renderPanel(); Sound.play('click');
    } else if (act === 'qauto') {
      var on = v === '1';
      Save.data.settings.qAuto = on; Game.setAuto(on);
      if (on) { var det = Perf.detect(); Save.data.settings.q = det.level; Game.setQuality(det.level); }
      Save.write(); renderPanel(); Sound.play('click');
    } else if (act === 'savenow') { Game.snapshot(); Save.write(); toast(window.t('saved')); }
    else if (act === 'logout') logout(false);
    else if (act === 'delete') deleteAccount();
  });

  $('panelClose').addEventListener('click', closePanel);
  $('btnProfile').addEventListener('click', function () { openPanel('profile'); });
  $('btnSettings').addEventListener('click', function () { openPanel('settings'); });
  $('nav').addEventListener('click', function (e) {
    var el = e.target;
    while (el && el !== this && !el.getAttribute('data-tab')) el = el.parentNode;
    if (el && el !== this) openPanel(el.getAttribute('data-tab'));
  });
  document.querySelectorAll('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = b.getAttribute('data-open').split(':');
      shopTab = p[1] || 'gems';
      openPanel(p[0]);
    });
  });

  // ---------- Khởi động ----------
  if (location.protocol.indexOf('http') === 0 && !window.Capacitor && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  setMode('login');
  updateNet();
  var saved = readSession();
  if (saved) runLoading(saved);
})();
