// Bộ icon tự vẽ (SVG, khung 64x64). Muốn dùng hình của riêng bạn:
// vẽ ảnh PNG vuông (nên 128x128, nền trong suốt), đặt tên trùng tên icon, bỏ vào thư mục icons/
// ví dụ icons/pho.png. Game tự dùng PNG nếu có, không có thì dùng hình vẽ sẵn bên dưới.
(function () {
  'use strict';
  var L = 'stroke="#6b3d12" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  var SVG = {
    banhmi: '<g transform="rotate(-22 32 32)"><rect x="5" y="22" width="54" height="20" rx="10" fill="#eab25a" ' + L + '/><path d="M16 26l6 12M28 25l6 13M40 26l6 12" stroke="#c0802c" stroke-width="3" stroke-linecap="round"/></g><path d="M14 40q18-8 38-17" stroke="#5fbf4a" stroke-width="5" fill="none" stroke-linecap="round"/>',
    xoi: '<path d="M7 32h50a25 21 0 0 1-50 0z" fill="#e8453c" ' + L + '/><ellipse cx="32" cy="31" rx="21" ry="11" fill="#fffaf0" ' + L + '/><circle cx="25" cy="28" r="2.4" fill="#f5c24f"/><circle cx="34" cy="31" r="2.4" fill="#f5c24f"/><circle cx="40" cy="27" r="2.4" fill="#f5c24f"/>',
    trada: '<path d="M18 12h28l-4 38a5 5 0 0 1-5 4H27a5 5 0 0 1-5-4z" fill="#ffd98a" ' + L + '/><rect x="25" y="18" width="9" height="9" rx="2" fill="#fff" transform="rotate(12 30 22)"/><rect x="34" y="23" width="8" height="8" rx="2" fill="#fff" transform="rotate(-10 38 27)"/><path d="M38 14l8-10" stroke="#e8453c" stroke-width="4" stroke-linecap="round"/>',
    pho: '<path d="M5 31h54a27 23 0 0 1-54 0z" fill="#fff" ' + L + '/><path d="M8 38h48" stroke="#4aa0ff" stroke-width="4"/><ellipse cx="32" cy="31" rx="25" ry="8" fill="#c98a4a" ' + L + '/><ellipse cx="32" cy="30" rx="18" ry="5" fill="#fff2cf"/><rect x="22" y="26" width="9" height="5" rx="2" fill="#d9483b"/><rect x="33" y="28" width="9" height="5" rx="2" fill="#d9483b"/><circle cx="29" cy="31" r="2.5" fill="#4fb04a"/><circle cx="40" cy="26" r="2.5" fill="#4fb04a"/><path d="M44 8l-12 18M50 10L36 26" stroke="#b8814c" stroke-width="3" stroke-linecap="round"/>',
    buncha: '<ellipse cx="32" cy="38" rx="27" ry="14" fill="#fff" ' + L + '/><ellipse cx="25" cy="35" rx="13" ry="7" fill="#fff2cf" ' + L + '/><circle cx="43" cy="33" r="6" fill="#8a4a22" ' + L + '/><circle cx="46" cy="42" r="6" fill="#8a4a22" ' + L + '/><circle cx="36" cy="43" r="5" fill="#8a4a22" ' + L + '/><circle cx="20" cy="30" r="3" fill="#4fb04a"/><circle cx="27" cy="29" r="3" fill="#4fb04a"/>',
    comtam: '<ellipse cx="32" cy="38" rx="27" ry="14" fill="#fff" ' + L + '/><ellipse cx="25" cy="32" rx="14" ry="10" fill="#fffaf0" ' + L + '/><rect x="34" y="29" width="20" height="12" rx="5" fill="#a5612c" ' + L + ' transform="rotate(10 44 35)"/><circle cx="22" cy="46" r="4" fill="#7fd36a" stroke="#3b8a2e" stroke-width="2"/><circle cx="31" cy="48" r="4" fill="#7fd36a" stroke="#3b8a2e" stroke-width="2"/>',
    bread: '<g transform="rotate(-30 32 32)"><rect x="8" y="22" width="48" height="20" rx="10" fill="#eab25a" ' + L + '/><path d="M20 26l5 12M31 26l5 12M42 26l5 12" stroke="#c0802c" stroke-width="3" stroke-linecap="round"/></g>',
    rice: '<path d="M12 22q20-8 40 0l-4 32H16z" fill="#f6e7c1" ' + L + '/><path d="M12 22q20 8 40 0" fill="none" ' + L + '/><circle cx="26" cy="36" r="3" fill="#fff"/><circle cx="38" cy="40" r="3" fill="#fff"/><circle cx="31" cy="46" r="3" fill="#fff"/>',
    meat: '<path d="M10 34q2-18 22-20 22 0 22 18 0 16-20 18-22 2-24-16z" fill="#e0524a" ' + L + '/><circle cx="26" cy="32" r="8" fill="#fff0d9" ' + L + '/><path d="M38 24q8 4 6 12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>',
    veg: '<path d="M32 56C10 48 8 24 30 8c24 14 24 38 2 48z" fill="#5fc455" ' + L + '/><path d="M32 54V18M32 30l-9-8M32 38l10-9" stroke="#2f8f3a" stroke-width="3" fill="none" stroke-linecap="round"/>',
    noodle: '<ellipse cx="32" cy="40" rx="24" ry="12" fill="#fff2cf" ' + L + '/><path d="M12 38q10-12 20-4t20-6M14 44q10-10 20-3t18-5M18 33q12-8 22-2" stroke="#d9b45a" stroke-width="3" fill="none" stroke-linecap="round"/>',
    tea: '<path d="M10 52C8 24 26 8 54 10c2 28-14 44-44 42z" fill="#6fd36a" ' + L + '/><path d="M12 50C22 36 34 24 48 14" stroke="#2f8f3a" stroke-width="3" fill="none" stroke-linecap="round"/>',
    bunbo: '<path d="M5 31h54a27 23 0 0 1-54 0z" fill="#fff" ' + L + '/><path d="M8 38h48" stroke="#e8453c" stroke-width="4"/><ellipse cx="32" cy="31" rx="25" ry="8" fill="#d9482c" ' + L + '/><ellipse cx="32" cy="30" rx="17" ry="5" fill="#fff2cf"/><rect x="21" y="26" width="10" height="5" rx="2" fill="#b5483a"/><circle cx="40" cy="28" r="3" fill="#c9202a"/><circle cx="36" cy="32" r="2.4" fill="#4fb04a"/><path d="M44 8l-12 18M50 10L36 26" stroke="#b8814c" stroke-width="3" stroke-linecap="round"/>',
    banhbeo: '<ellipse cx="18" cy="42" rx="13" ry="7" fill="#fff" ' + L + '/><ellipse cx="46" cy="42" rx="13" ry="7" fill="#fff" ' + L + '/><ellipse cx="32" cy="28" rx="13" ry="7" fill="#fff" ' + L + '/><circle cx="18" cy="40" r="5" fill="#fff6e0"/><circle cx="46" cy="40" r="5" fill="#fff6e0"/><circle cx="32" cy="26" r="5" fill="#fff6e0"/><circle cx="18" cy="39" r="2.4" fill="#f48a7a"/><circle cx="46" cy="39" r="2.4" fill="#f48a7a"/><circle cx="32" cy="25" r="2.4" fill="#f48a7a"/>',
    caolau: '<ellipse cx="32" cy="38" rx="27" ry="14" fill="#fff" ' + L + '/><ellipse cx="30" cy="35" rx="17" ry="8" fill="#e8c46a" ' + L + '/><rect x="36" y="26" width="14" height="7" rx="3" fill="#b5483a" ' + L + ' transform="rotate(-10 43 29)"/><rect x="14" y="40" width="7" height="6" rx="1.5" fill="#f3d27a" stroke="#c0902c" stroke-width="2"/><rect x="24" y="42" width="7" height="6" rx="1.5" fill="#f3d27a" stroke="#c0902c" stroke-width="2"/><circle cx="22" cy="30" r="3" fill="#4fb04a"/><circle cx="28" cy="29" r="3" fill="#4fb04a"/>',
    miquang: '<path d="M5 31h54a27 23 0 0 1-54 0z" fill="#fff" ' + L + '/><path d="M8 38h48" stroke="#f5a623" stroke-width="4"/><ellipse cx="32" cy="31" rx="25" ry="8" fill="#f5c24f" ' + L + '/><ellipse cx="32" cy="30" rx="18" ry="5" fill="#ffe08a"/><ellipse cx="24" cy="28" rx="6" ry="3.5" fill="#f2874a"/><circle cx="38" cy="29" r="2.2" fill="#a5612c"/><circle cx="42" cy="32" r="2.2" fill="#a5612c"/><ellipse cx="44" cy="24" rx="10" ry="4" fill="#e8c88a" ' + L + ' transform="rotate(-15 44 24)"/>',
    coin: '<circle cx="32" cy="32" r="24" fill="#ffc83d" ' + L + '/><circle cx="32" cy="32" r="16" fill="#ffd96a" stroke="#c98a1a" stroke-width="3"/><path d="M32 22v20M27 26h8a4 4 0 0 1 0 8h-8" stroke="#c98a1a" stroke-width="3" fill="none" stroke-linecap="round"/>',
    gem: '<path d="M16 10h32l12 16-28 30L4 26z" fill="#4aa0ff" ' + L + '/><path d="M4 26h56M22 10l-6 16 16 30M42 10l6 16-16 30" stroke="#d6ebff" stroke-width="3" fill="none" stroke-linejoin="round"/>',
    star: '<path d="M32 5l8 17 19 2-14 13 4 19-17-10-17 10 4-19L5 24l19-2z" fill="#ffc83d" ' + L + '/>',
    home: '<path d="M8 32L32 10l24 22" fill="none" stroke="#c2451f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><rect x="14" y="30" width="36" height="24" rx="3" fill="#f5c24f" ' + L + '/><rect x="27" y="40" width="10" height="14" rx="2" fill="#a5612c"/>',
    staff: '<path d="M16 40a11 11 0 0 1 4-21 13 13 0 0 1 24 0 11 11 0 0 1 4 21z" fill="#fff" ' + L + '/><rect x="16" y="40" width="32" height="14" rx="3" fill="#f2f2f2" ' + L + '/>',
    menu: '<path d="M8 12q12-4 24 4 12-8 24-4v38q-12-4-24 4-12-8-24-4z" fill="#fff6dc" ' + L + '/><path d="M32 16v38M15 24q6-1 11 2M15 32q6-1 11 2M38 26q5-3 11-2M38 34q5-3 11-2" stroke="#c2451f" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
    quest: '<path d="M14 8h34a6 6 0 0 1 0 12v30a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6V20a6 6 0 0 1 2-12z" fill="#f7e5c0" ' + L + '/><path d="M22 26h20M22 34h20M22 42h12" stroke="#a5612c" stroke-width="3" stroke-linecap="round"/>',
    shop: '<path d="M8 14h8l6 26h26l6-20H18" fill="#ffd24a" ' + L + '/><circle cx="26" cy="50" r="5" fill="#6b3d12"/><circle cx="44" cy="50" r="5" fill="#6b3d12"/>'
  };
  var NAMES = Object.keys(SVG);
  var Icons = { svg: SVG, names: NAMES, png: {}, onload: null };
  window.Icons = Icons;

  Icons.html = function (name, size) {
    var s = size || 24, st = 'width:' + s + 'px;height:' + s + 'px';
    if (Icons.png[name]) return '<img class="ic2" style="' + st + '" src="icons/' + name + '.png" alt="">';
    var v = SVG[name];
    return v ? '<svg class="ic2" style="' + st + '" viewBox="0 0 64 64" aria-hidden="true">' + v + '</svg>' : '';
  };

  // Dò xem bạn có bỏ PNG riêng vào thư mục icons/ không
  var pending = NAMES.length;
  NAMES.forEach(function (n) {
    var im = new Image();
    im.onload = function () { Icons.png[n] = true; done(); };
    im.onerror = done;
    im.src = 'icons/' + n + '.png';
  });
  function done() {
    if (--pending === 0 && typeof Icons.onload === 'function') Icons.onload();
  }
})();
