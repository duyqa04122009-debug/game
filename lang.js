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
      item_table1: 'Bàn 1', item_table2: 'Bàn 2', item_table3: 'Bàn 3', item_table4: 'Bàn 4', item_table5: 'Bàn 5', item_table6: 'Bàn 6', item_table7: 'Bàn 7', item_table8: 'Bàn 8', item_expand: 'Mở rộng quán',
      confirm_guest: 'Chơi khách mà đăng xuất sẽ không lấy lại được tiến trình này. Tiếp tục?',
      saved_local: 'Đã lưu trong máy', saved_offline: 'Đã lưu trong máy (offline)', syncing: 'Đang đồng bộ...',
      synced: 'Đã đồng bộ', sync_fail: 'Đã lưu trong máy (chưa đồng bộ được)',
      delete_acc: 'Xóa tài khoản và dữ liệu', confirm_delete: 'Xóa vĩnh viễn tài khoản và toàn bộ tiến trình? Không thể hoàn tác.',
      quality: 'Chất lượng đồ họa', q_low: 'Thấp', q_med: 'Vừa', q_high: 'Cao', q_auto: 'Tự chọn theo máy',
      q_hint: 'Máy bị giật thì chọn Thấp. Khi bật Tự chọn, game tự hạ mức nếu thấy giật. Khử răng cưa chỉ đổi khi vào lại game.',
      q_detected: 'Đã chọn đồ họa {q} cho máy của bạn', q_dropped: 'Máy hơi giật, đã hạ đồ họa xuống {q}',
      menu_dishes: 'Món ăn', menu_stock: 'Kho nguyên liệu', menu_cap: 'Mỗi loại chứa tối đa {n}. Mua Tủ kho để chứa 16.',
      sold_n: 'Đã bán {n}', secs: 'giây', need_stove: 'Cần mua Bếp', need_pot: 'Cần mua Nồi phở',
      dish_banhmi: 'Bánh mì', dish_xoi: 'Xôi', dish_trada: 'Trà đá', dish_pho: 'Phở bò', dish_buncha: 'Bún chả', dish_comtam: 'Cơm tấm',
      ing_bread: 'Ổ bánh mì', ing_rice: 'Gạo', ing_meat: 'Thịt', ing_veg: 'Rau', ing_noodle: 'Bún phở', ing_tea: 'Trà',
      item_fridge: 'Tủ kho', market: 'Nhập hàng',
      hint_pick: '👉 Lại gần bếp để lấy món đã nấu', hint_serve: '👉 Bưng món tới đúng bàn khách gọi',
      hint_restock: '👉 Hết nguyên liệu! Ra vỉa hè, đứng lên ô Nhập hàng', rescue: 'Bà Tư gửi ít gạo và trà giúp con!',
      shop_name: 'Tên quán', shop_save: 'Lưu tên quán', shop_ok: 'Đã đặt tên quán!', shop_bad: 'Tên quán cần 2-20 ký tự và không dùng từ không phù hợp.', shop_first: 'Hãy đặt tên cho quán của bạn!',
      staff_hint: 'Thuê và nâng cấp bằng cách đứng lên ô xanh dương ở khu nhân viên (phía sau quán).',
      staff_lv: 'Cấp {n}/5', staff_wage: 'Lương {n}/phút', staff_req: 'Cần mua {x}', hire: 'Thuê', upgrade: 'Nâng cấp', wage_short: 'lương',
      role_waiter: 'Phục vụ', role_cook: 'Đầu bếp phụ', role_cleaner: 'Dọn bàn', role_cashier: 'Thu ngân', role_host: 'Lễ tân', role_shipper: 'Shipper',
      eff_waiter: 'Tự lấy món ở bàn ra món và bưng đúng bàn khách gọi.', eff_cook: 'Nấu nhanh hơn 35% mỗi cấp.',
      eff_cleaner: 'Tự dọn bàn khi khách ăn xong.', eff_cashier: 'Tiền bay vào quầy, thu thêm 5% mỗi cấp.',
      eff_host: 'Khách kiên nhẫn hơn 15% và vào quán nhanh hơn mỗi cấp.', eff_shipper: 'Lấy món dư đi giao đơn online, về mang tiền và sao.',
      hint_clean: '👉 Bàn bẩn! Lại gần bàn để dọn (hoặc thuê nhân viên dọn bàn)',
      owner_look: 'Trang phục chủ quán', owner_up: 'Nâng cấp chủ quán', lk_outfit: 'Áo', lk_hat: 'Mũ', lk_hair: 'Tóc', lk_color: 'Màu áo',
      of_apron: 'Tạp dề', of_baba: 'Áo bà ba', of_aodai: 'Áo dài', of_aodaigold: 'Áo dài vàng',
      hat_nonla: 'Nón lá', hat_none: 'Không mũ', hat_khanran: 'Khăn rằn', hat_straw: 'Mũ cói', hat_chef: 'Mũ bếp',
      up_spd: 'Chạy nhanh', up_carry: 'Bưng nhiều', up_tip: 'Hút khách (tiền boa)',
      up_spd_d: 'Chạy nhanh hơn 8% mỗi cấp.', up_carry_d: 'Bưng thêm 1 món mỗi cấp (tối đa 5).', up_tip_d: 'Tiền khách trả thêm 4% mỗi cấp.',
      up_max: 'Tối đa', up_ok: 'Đã nâng cấp!', look_ok: 'Đã đổi trang phục!', no_gems: 'Không đủ kim cương',
      expand_hint: 'Mở rộng quán để có thêm 4 bàn'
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
      item_table1: 'Table 1', item_table2: 'Table 2', item_table3: 'Table 3', item_table4: 'Table 4', item_table5: 'Table 5', item_table6: 'Table 6', item_table7: 'Table 7', item_table8: 'Table 8', item_expand: 'Expand shop',
      confirm_guest: 'Logging out as a guest will lose this progress. Continue?',
      saved_local: 'Saved on device', saved_offline: 'Saved on device (offline)', syncing: 'Syncing...',
      synced: 'Synced', sync_fail: 'Saved on device (sync failed)',
      delete_acc: 'Delete account and data', confirm_delete: 'Permanently delete your account and all progress? This cannot be undone.',
      quality: 'Graphics quality', q_low: 'Low', q_med: 'Medium', q_high: 'High', q_auto: 'Auto by device',
      q_hint: 'If the game lags, choose Low. With Auto on, the game lowers the level when it detects lag. Anti-aliasing changes after you reopen the game.',
      q_detected: 'Graphics set to {q} for your device', q_dropped: 'Game was laggy, graphics lowered to {q}',
      menu_dishes: 'Dishes', menu_stock: 'Ingredient storage', menu_cap: 'Each item holds up to {n}. Buy the Storage Fridge to hold 16.',
      sold_n: 'Sold {n}', secs: 's', need_stove: 'Needs the Stove', need_pot: 'Needs the Pho pot',
      dish_banhmi: 'Banh mi', dish_xoi: 'Sticky rice', dish_trada: 'Iced tea', dish_pho: 'Beef pho', dish_buncha: 'Bun cha', dish_comtam: 'Broken rice',
      ing_bread: 'Baguette', ing_rice: 'Rice', ing_meat: 'Meat', ing_veg: 'Greens', ing_noodle: 'Noodles', ing_tea: 'Tea',
      item_fridge: 'Storage fridge', market: 'Restock',
      hint_pick: '👉 Walk up to the stove to pick up cooked dishes', hint_serve: '👉 Carry the dish to the table that ordered it',
      hint_restock: '👉 Out of ingredients! Go to the sidewalk and stand on Restock', rescue: 'Grandma Tu sent some rice and tea to help!',
      shop_name: 'Restaurant name', shop_save: 'Save name', shop_ok: 'Restaurant named!', shop_bad: 'Name needs 2-20 characters and no inappropriate words.', shop_first: 'Give your restaurant a name!',
      staff_hint: 'Hire and upgrade by standing on the blue pads in the staff area (back of the shop).',
      staff_lv: 'Lv {n}/5', staff_wage: 'Wage {n}/min', staff_req: 'Needs {x}', hire: 'Hire', upgrade: 'Upgrade', wage_short: 'wages',
      role_waiter: 'Waiter', role_cook: 'Sous chef', role_cleaner: 'Cleaner', role_cashier: 'Cashier', role_host: 'Host', role_shipper: 'Delivery',
      eff_waiter: 'Picks up dishes at the pass table and serves the right table.', eff_cook: 'Cooks 35% faster per level.',
      eff_cleaner: 'Cleans tables after guests leave.', eff_cashier: 'Coins fly to the counter, +5% income per level.',
      eff_host: 'Guests are 15% more patient and arrive faster per level.', eff_shipper: 'Takes spare dishes on online orders and brings back money and stars.',
      hint_clean: '👉 Dirty table! Walk up to clean it (or hire a cleaner)',
      owner_look: 'Owner outfit', owner_up: 'Owner upgrades', lk_outfit: 'Outfit', lk_hat: 'Hat', lk_hair: 'Hair', lk_color: 'Color',
      of_apron: 'Apron', of_baba: 'Ba ba shirt', of_aodai: 'Ao dai', of_aodaigold: 'Golden ao dai',
      hat_nonla: 'Conical hat', hat_none: 'No hat', hat_khanran: 'Checked scarf', hat_straw: 'Straw hat', hat_chef: 'Chef hat',
      up_spd: 'Run speed', up_carry: 'Carry more', up_tip: 'Charm (tips)',
      up_spd_d: 'Run 8% faster per level.', up_carry_d: 'Carry 1 more dish per level (max 5).', up_tip_d: 'Guests pay 4% more per level.',
      up_max: 'Max', up_ok: 'Upgraded!', look_ok: 'Outfit changed!', no_gems: 'Not enough gems',
      expand_hint: 'Expand the shop for 4 more tables'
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
