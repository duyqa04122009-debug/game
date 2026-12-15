(function () {
  'use strict';
  var D = {
    vi: {
      nav_home: 'Quán', nav_staff: 'Nhân viên', nav_menu: 'Thực đơn', nav_quest: 'Nhiệm vụ', nav_shop: 'Cửa hàng',
      close: 'Đóng', soon: 'Sắp mở ở giai đoạn sau.',
      staff_title: 'Nhân viên', staff_soon: 'Thuê nhân viên bưng bê, thu ngân, dọn bàn sẽ có ở Giai đoạn 4.',
      menu_title: 'Thực đơn', menu_soon: 'Thực đơn 3 miền Bắc, Trung, Nam sẽ có ở Giai đoạn 6.',
      quest_title: 'Nhiệm vụ', daily_title: 'Điểm danh hôm nay', daily_claim: 'Nhận quà', daily_done: 'Đã nhận hôm nay',
      daily_reward: 'Quà: +{g} 💎 và +{m} 💰', streak: 'Chuỗi {n} ngày liên tiếp', daily_got: 'Nhận được +{g} 💎 +{m} 💰',
      quest_more: 'Nhiệm vụ ngày và huy hiệu sẽ có ở Giai đoạn 7.',
      shop_title: 'Cửa hàng', tab_gems: 'Kim cương', tab_exchange: 'Đổi tiền', tab_offers: 'Ưu đãi',
      pack_small: 'Gói Nhỏ', pack_medium: 'Gói Vừa', pack_large: 'Gói Lớn', pack_chest: 'Rương Vàng',
      bonus: 'tặng thêm {n}%', soon_btn: 'Sắp mở',
      pay_note: 'Thanh toán thật sẽ mở khi game lên CH Play. Hiện tại kiếm 💎 bằng điểm danh và nhiệm vụ.',
      exch_btn: 'Đổi', exch_ok: 'Đã đổi!', exch_no: 'Chưa đủ 💎', exch_hint: 'Dùng 💎 đổi lấy 💰',
      offers_soon: 'Gói ưu đãi sẽ có sau.',
      settings_title: 'Cài đặt', lang: 'Ngôn ngữ', sound: 'Âm thanh', on: 'Bật', off: 'Tắt',
      save_now: 'Lưu ngay', logout: 'Đăng xuất', saved: 'Đã lưu',
      profile_title: 'Hồ sơ', role: 'Chủ quán', stars: 'Sao quán', customize_soon: 'Tùy chỉnh nhân vật sẽ có ở Giai đoạn 8.',
      mode_account: 'Tài khoản', mode_guest: 'Khách (đã liên kết mạng)', mode_local: 'Khách offline (lưu trong máy)',
      no_money: 'Chưa đủ tiền', bought: 'Đã mua!',
      item_stove: 'Bếp', item_pot: 'Nồi phở', item_counter: 'Quầy thu ngân', item_sign: 'Biển hiệu',
      item_table1: 'Bàn 1', item_table2: 'Bàn 2', item_table3: 'Bàn 3', item_table4: 'Bàn 4',
      confirm_guest: 'Chơi khách mà đăng xuất sẽ không lấy lại được tiến trình này. Tiếp tục?',
      saved_local: 'Đã lưu trong máy', saved_offline: 'Đã lưu trong máy (offline)', syncing: 'Đang đồng bộ...',
      synced: 'Đã đồng bộ', sync_fail: 'Đã lưu trong máy (chưa đồng bộ được)',
      delete_acc: 'Xóa tài khoản và dữ liệu', confirm_delete: 'Xóa vĩnh viễn tài khoản và toàn bộ tiến trình? Không thể hoàn tác.'
    },
    en: {
      nav_home: 'Shop', nav_staff: 'Staff', nav_menu: 'Menu', nav_quest: 'Quests', nav_shop: 'Store',
      close: 'Close', soon: 'Coming in a later stage.',
      staff_title: 'Staff', staff_soon: 'Hiring waiters, cashiers and cleaners arrives in Stage 4.',
      menu_title: 'Menu', menu_soon: 'The North, Central and South menus arrive in Stage 6.',
      quest_title: 'Quests', daily_title: 'Daily check-in', daily_claim: 'Claim', daily_done: 'Claimed today',
      daily_reward: 'Reward: +{g} 💎 and +{m} 💰', streak: '{n}-day streak', daily_got: 'Received +{g} 💎 +{m} 💰',
      quest_more: 'Daily quests and badges arrive in Stage 7.',
      shop_title: 'Store', tab_gems: 'Gems', tab_exchange: 'Exchange', tab_offers: 'Offers',
      pack_small: 'Small Pack', pack_medium: 'Medium Pack', pack_large: 'Large Pack', pack_chest: 'Golden Chest',
      bonus: '{n}% bonus', soon_btn: 'Soon',
      pay_note: 'Real payments open when the game launches on Google Play. For now, earn 💎 from check-ins and quests.',
      exch_btn: 'Swap', exch_ok: 'Exchanged!', exch_no: 'Not enough 💎', exch_hint: 'Swap 💎 for 💰',
      offers_soon: 'Special offers are coming later.',
      settings_title: 'Settings', lang: 'Language', sound: 'Sound', on: 'On', off: 'Off',
      save_now: 'Save now', logout: 'Log out', saved: 'Saved',
      profile_title: 'Profile', role: 'Restaurant owner', stars: 'Shop stars', customize_soon: 'Character customization arrives in Stage 8.',
      mode_account: 'Account', mode_guest: 'Guest (online)', mode_local: 'Offline guest (saved on device)',
      no_money: 'Not enough money', bought: 'Bought!',
      item_stove: 'Stove', item_pot: 'Pho pot', item_counter: 'Cashier counter', item_sign: 'Signboard',
      item_table1: 'Table 1', item_table2: 'Table 2', item_table3: 'Table 3', item_table4: 'Table 4',
      confirm_guest: 'Logging out as a guest will lose this progress. Continue?',
      saved_local: 'Saved on device', saved_offline: 'Saved on device (offline)', syncing: 'Syncing...',
      synced: 'Synced', sync_fail: 'Saved on device (sync failed)',
      delete_acc: 'Delete account and data', confirm_delete: 'Permanently delete your account and all progress? This cannot be undone.'
    }
  };

  window.LANG = 'vi';

  window.t = function (key, vars) {
    var s = (D[window.LANG] && D[window.LANG][key]) || D.vi[key] || key;
    if (vars) {
      for (var k in vars) {
        if (Object.prototype.hasOwnProperty.call(vars, k)) s = s.split('{' + k + '}').join(vars[k]);
      }
    }
    return s;
  };

  window.applyLang = function () {
    var els = document.querySelectorAll('[data-i]');
    for (var i = 0; i < els.length; i++) els[i].textContent = window.t(els[i].getAttribute('data-i'));
  };
})();
