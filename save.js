(function () {
  'use strict';

  // ---------- Khởi tạo Firebase (nếu đã điền cấu hình) ----------
  var FB = { ready: false, auth: null, db: null };
  window.FB = FB;
  try {
    var cfg = window.FIREBASE_CONFIG;
    if (window.firebase && cfg && cfg.apiKey && String(cfg.apiKey).indexOf('DIEN') !== 0) {
      firebase.initializeApp(cfg);
      FB.auth = firebase.auth();
      FB.db = firebase.firestore();
      FB.ready = true;
    }
  } catch (e) {
    console.warn('Firebase lỗi khởi tạo', e);
  }

  var Save = { uid: null, data: null, dirty: false, status: 'saved_local', onStatus: null, _iv: null, _bound: false, tampered: false };
  window.Save = Save;

  // ---------- Mã kiểm tra (chặn sửa file lưu một cách dễ dàng) ----------
  function stable(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stable(v[k]); }).join(',') + '}';
  }
  Save.sign = function (d) {
    var c = {};
    for (var k in d) if (k !== 'sum' && Object.prototype.hasOwnProperty.call(d, k)) c[k] = d[k];
    var s = stable(c) + '|qvt-2026';
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  };

  Save.key = function (uid) { return 'qvt_save_' + uid; };
  Save.bakKey = function (uid) { return 'qvt_save_' + uid + '_bak'; };

  Save.defaults = function (name) {
    return {
      v: 3, name: name || 'Chủ quán', money: 500, gems: 20, stars: 0,
      pos: { c: 6, r: 6 }, bought: {}, settings: { lang: 'vi', sound: true, q: null, qAuto: true },
      daily: { date: '', streak: 0 }, inv: { bread: 6, rice: 6, meat: 6, veg: 6, noodle: 4, tea: 6 }, sold: {}, staff: {}, look: null, wardrobe: {}, owner: {}, shop: null, story: { step: 0, intro: 0 }, avatar: 0, qd: { date: '', serve: 0, earn: 0, claim: [0, 0, 0] }, stats: { served: 0, earned: 0, rival: 0, vip: 0 }, maxT: 0, t: 0
    };
  };

  // Bổ sung các trường còn thiếu (nâng cấp từ bản lưu cũ)
  Save.migrate = function (d, name) {
    var def = Save.defaults(name);
    for (var k in def) {
      if (d[k] === undefined || d[k] === null) d[k] = def[k];
    }
    if (!d.settings) d.settings = def.settings;
    if (d.settings.lang !== 'en') d.settings.lang = 'vi';
    if (typeof d.settings.sound !== 'boolean') d.settings.sound = true;
    if (!d.daily) d.daily = def.daily;
    if (!d.bought) d.bought = {};
    d.money = Math.max(0, Number(d.money) || 0);
    d.gems = Math.max(0, Number(d.gems) || 0);
    if (['low', 'med', 'high'].indexOf(d.settings.q) < 0) d.settings.q = null;
    if (typeof d.settings.qAuto !== 'boolean') d.settings.qAuto = true;
    if (!d.inv || typeof d.inv !== 'object') d.inv = {};
    ['bread', 'rice', 'meat', 'veg', 'noodle', 'tea'].forEach(function (k) {
      var n = Number(d.inv[k]);
      d.inv[k] = isFinite(n) && n >= 0 ? Math.min(99, Math.floor(n)) : def.inv[k];
    });
    if (!d.sold || typeof d.sold !== 'object') d.sold = {};
    if (!d.staff || typeof d.staff !== 'object') d.staff = {};
    ['waiter', 'cook', 'cleaner', 'cashier', 'host', 'shipper'].forEach(function (k) {
      var n = Math.floor(Number(d.staff[k]));
      if (!isFinite(n) || n < 0) n = 0;
      if (n > 5) n = 5;
      if (n === 0) delete d.staff[k]; else d.staff[k] = n;
    });
    if (!d.wardrobe || typeof d.wardrobe !== 'object') d.wardrobe = {};
    ['baba', 'aodai', 'aodaigold', 'khanran', 'straw', 'chef'].forEach(function (k) { if (d.wardrobe[k]) d.wardrobe[k] = 1; else delete d.wardrobe[k]; });
    if (d.look && typeof d.look === 'object') {
      var lk = d.look, OK = { outfit: ['apron', 'baba', 'aodai', 'aodaigold'], hat: ['nonla', 'none', 'khanran', 'straw', 'chef'] };
      d.look = {
        outfit: OK.outfit.indexOf(lk.outfit) >= 0 ? lk.outfit : 'apron',
        hat: OK.hat.indexOf(lk.hat) >= 0 ? lk.hat : 'nonla',
        hair: Math.max(0, Math.min(3, Math.floor(Number(lk.hair)) || 0)),
        color: Math.max(0, Math.min(4, Math.floor(Number(lk.color)) || 0))
      };
    } else d.look = null;
    if (!d.owner || typeof d.owner !== 'object') d.owner = {};
    [['spd', 5], ['carry', 2], ['tip', 5]].forEach(function (p) {
      var n = Math.floor(Number(d.owner[p[0]]));
      if (!isFinite(n) || n < 0) n = 0;
      d.owner[p[0]] = Math.min(n, p[1]);
    });
    if (typeof d.shop !== 'string' || !d.shop.trim()) d.shop = null; else d.shop = d.shop.trim().slice(0, 20);
    if (!d.story || typeof d.story !== 'object') d.story = {};
    d.story = { step: Math.max(0, Math.min(15, Math.floor(Number(d.story.step)) || 0)), intro: d.story.intro ? 1 : 0 };
    d.avatar = Math.max(0, Math.min(11, Math.floor(Number(d.avatar)) || 0));
    if (!d.qd || typeof d.qd !== 'object') d.qd = {};
    d.qd = { date: String(d.qd.date || ''), serve: Math.max(0, Math.floor(Number(d.qd.serve)) || 0), earn: Math.max(0, Math.floor(Number(d.qd.earn)) || 0),
      claim: [0, 1, 2].map(function (i) { return d.qd.claim && d.qd.claim[i] ? 1 : 0; }) };
    if (!d.stats || typeof d.stats !== 'object') d.stats = {};
    d.stats = { served: Math.max(0, Math.floor(Number(d.stats.served)) || 0), earned: Math.max(0, Math.floor(Number(d.stats.earned)) || 0), rival: Math.max(0, Math.floor(Number(d.stats.rival)) || 0), vip: Math.max(0, Math.floor(Number(d.stats.vip)) || 0) };
    d.v = 3;
    return d;
  };

  Save.setStatus = function (s) {
    Save.status = s;
    if (typeof Save.onStatus === 'function') Save.onStatus(s);
  };

  Save.canCloud = function () {
    return !!(FB.ready && navigator.onLine && Save.uid && Save.uid.indexOf('local-') !== 0 &&
      FB.auth.currentUser && FB.auth.currentUser.uid === Save.uid);
  };

  function readKey(key) {
    try {
      var s = localStorage.getItem(key);
      if (!s) return null;
      var d = JSON.parse(s);
      if (d.sum !== undefined && d.sum !== Save.sign(d)) { Save.tampered = true; return null; }
      return d;
    } catch (e) { return null; }
  }
  Save.readLocal = function (uid) {
    return readKey(Save.key(uid)) || readKey(Save.bakKey(uid));
  };

  // Chờ Firebase khôi phục phiên đăng nhập cũ (chạy được cả khi offline)
  Save.waitAuth = function () {
    if (!FB.ready) return Promise.resolve(null);
    return new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(function () {
        if (!done) { done = true; resolve(FB.auth.currentUser); }
      }, 2500);
      var off = FB.auth.onAuthStateChanged(function (u) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        off();
        resolve(u);
      });
    });
  };

  // Nạp tiến trình: lấy bản mới hơn giữa máy và đám mây
  Save.load = function (uid, name) {
    Save.uid = uid;
    var local = Save.readLocal(uid);
    var cloudP = Promise.resolve(null);
    if (Save.canCloud()) {
      cloudP = Promise.race([
        FB.db.collection('users').doc(uid).get().then(function (d) { return d.exists ? d.data() : null; }),
        new Promise(function (r) { setTimeout(function () { r(null); }, 3500); })
      ]).catch(function () { return null; });
    }
    return cloudP.then(function (cloud) {
      var d = local;
      if (cloud && (!local || (cloud.t || 0) > (local.t || 0))) d = cloud;
      if (!d) d = Save.defaults(name);
      if (name) d.name = name;
      Save.data = Save.migrate(d, name);
      Save.write();
      return Save.data;
    });
  };

  // Ghi vào máy ngay, đẩy lên đám mây nếu có mạng
  Save.write = function () {
    if (!Save.data || !Save.uid) return;
    var d = Save.data;
    d.t = Date.now();
    if (d.t > (d.maxT || 0)) d.maxT = d.t;
    try {
      var old = localStorage.getItem(Save.key(Save.uid));
      if (old) {
        var od = JSON.parse(old);
        if (od.sum === undefined || od.sum === Save.sign(od)) localStorage.setItem(Save.bakKey(Save.uid), old);
      }
      d.sum = Save.sign(d);
      localStorage.setItem(Save.key(Save.uid), JSON.stringify(d));
    } catch (e) {}
    Save.dirty = true;
    Save.push();
  };

  Save.push = function () {
    if (!Save.dirty) return;
    if (!Save.canCloud()) {
      Save.setStatus(navigator.onLine ? 'saved_local' : 'saved_offline');
      return;
    }
    var snap = JSON.parse(JSON.stringify(Save.data));
    Save.setStatus('syncing');
    FB.db.collection('users').doc(Save.uid).set(snap, { merge: true }).then(function () {
      if (Save.data && Save.data.t === snap.t) Save.dirty = false;
      Save.setStatus('synced');
    }).catch(function () {
      Save.setStatus('sync_fail');
    });
  };

  // Xóa dữ liệu trong máy và trên đám mây (dùng khi xóa tài khoản)
  Save.wipe = function () {
    var uid = Save.uid;
    try { localStorage.removeItem(Save.key(uid)); localStorage.removeItem(Save.bakKey(uid)); } catch (e) {}
    Save.dirty = false;
    Save.data = null;
    clearInterval(Save._iv);
    if (FB.ready && uid && uid.indexOf('local-') !== 0 && navigator.onLine) {
      return FB.db.collection('users').doc(uid).delete().catch(function () {});
    }
    return Promise.resolve();
  };

  // Tự lưu: mỗi 8 giây, khi thu nhỏ app, khi đóng trang, khi có mạng lại
  Save.start = function (beforeSave) {
    function tick() {
      if (typeof beforeSave === 'function') beforeSave();
      Save.write();
    }
    clearInterval(Save._iv);
    Save._iv = setInterval(tick, 8000);
    if (Save._bound) return;
    Save._bound = true;
    document.addEventListener('visibilitychange', function () { if (document.hidden) tick(); });
    window.addEventListener('pagehide', tick);
    window.addEventListener('online', function () { Save.push(); });
  };
})();
