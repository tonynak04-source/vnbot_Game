// VNBot: Mộ Trăng · Kỷ Nguyên Tàn Nguyệt
// Read-only views. Expedition owns transitions, pickups and saves. Never give
// a reward (or require an NPC conversation) just because a page was opened.
const lamps = [
  ['lamp1', 'Đèn Gió ở lối vào Rừng Nón'],
  ['lamp2', 'Đèn Lá sâu trong Rừng Nón'],
  ['lamp3', 'Đèn Nước bên Ruộng Gương'],
];
const verses = [
  ['verse1', 'Bậc Nước'],
  ['verse2', 'mé tây Điện Chuông'],
  ['verse3', 'Hành Lang Vọng'],
];

const has = (xs, key) => Array.isArray(xs) && xs.includes(key);
const missing = (places, found) => places.filter(([id]) => !has(found, id));
const vowed = q => q.vow === 'keep' || q.vow === 'return';
const forged = (q, rpg) => q.tempered ||
  (Array.isArray(rpg?.forge) && rpg.forge.length > 0) ||
  (Array.isArray(rpg?.weapons) && rpg.weapons.some(w => w?.rank > 0));
const cleared = q => q.cryptCleared === true && q.win === true;

function sealHint(q) {
  const leaf = has(q.seals, 'non'), mirror = has(q.seals, 'ran');
  if (leaf && mirror) return 'Khảm hai ấn vào Cổng Hồi Nguyệt';
  if (leaf) return 'Lấy Ấn Gương từ Rằn ở Ruộng Gương, phía đông';
  if (mirror) return 'Lấy Ấn Lá từ Nón ở Hang Keng, phía tây';
  return 'Tìm Nón ở Rừng Nón và Rằn ở Ruộng Gương';
}

function cryptHint(q) {
  if (q.realm === 'surface' || !q.cryptEntered) return 'Xuống Hậu Lăng từ góc tây bắc Điện Hoa';
  if (!has(q.bosses, 'husk')) return 'Đến Điện Chuông, hạ Hộ Chuông';
  if (!q.bellOwned && !vowed(q)) return 'Nhặt chuông trên giá ở Điện Chuông';
  if (!vowed(q)) return 'Gặp Người Giữ Ký tại Điện Chuông';
  if (!q.oath) return 'Chạm Gương Lời Thề ở Trạm Gương để nối cầu';
  if (q.cryptCleared || has(q.bosses, 'undertow')) return 'Tới cuối Giếng Triều, rước trăng về';
  return 'Qua cầu phía bắc, đối mặt Triều Ngầm';
}

// Used every frame. Keep the main route independent of optional tasks.
export function routeHint(q = {}) {
  if (cleared(q)) return 'Hết chương Đầm Vọng · Tiếng chuông từ Rừng Chuông Mù';
  if (q.drained || q.senFallen) return cryptHint(q);
  if (q.gate) return q.seen ? 'Đối mặt Sen tại Điện Hoa' : 'Qua cổng vào Điện Hoa, tìm Sen';
  return sealHint(q);
}

function entry(id, title, category, status, objective, reward) {
  // Keep list length stable for UI counters without spoiling the next scene.
  return status === 'hidden'
    ? { id, title: 'Chưa khám phá', category, status, objective: '', reward: '' }
    : { id, title, category, status, objective, reward };
}

export function questLog(q = {}, rpg = q.rpg) {
  const dark = missing(lamps, q.lanterns), unread = missing(verses, q.echoes);
  const down = q.drained || q.senFallen;
  const bell = q.bellOwned || vowed(q);
  const tempered = forged(q, rpg);
  const passed = cleared(q);
  const leaf = has(q.seals, 'non');
  const route = routeHint(q);
  const forgeHint = q.oreTaken || rpg?.materials?.ore >= 2 || has(rpg?.claimed, 'ore-cache')
    ? 'Tới Lò Chênh ở cửa Hang Keng, nâng một vũ khí.'
    : leaf ? 'Rèn ở Lò Chênh. Thiếu quặng thì mở hòm trong Hang Keng.'
    : 'Rèn ở Lò Chênh, Rừng Nón. Cần 2 Quặng trăng, có ở Hang Keng.';
  return [
    entry('gate', 'Hai ấn dưới trăng', 'Chính', q.gate ? 'done' : 'active',
      q.gate ? 'Hai dấu khảm đã ăn sâu vào cửa lăng.' : sealHint(q),
      'Mở lối vào Điện Hoa'),
    entry('lanterns', 'Ba Ngọn Đèn', 'Phụ', q.lit ? 'done' : q.ao || dark.length < 3 ? 'active' : 'open',
      q.lit ? 'Áo Dài đã nhóm lửa. Có thể nghỉ ở chân lăng.'
      : !dark.length ? 'Đem cả ba đèn về cho Áo Dài ở Bến Đèn.'
      : !q.ao && dark.length === 3 ? 'Hỏi Áo Dài vì sao Bến Đèn tối lửa.'
      : (3 - dark.length) + '/3 · Tìm ' + dark[0][1] + '.',
      'Chỗ nghỉ ở chân lăng'),
    entry('jar', 'Vò Men Lạc', 'Phụ', q.shortcut ? 'done' : q.jar || q.lost ? 'active' : 'open',
      q.shortcut ? 'Đốm nối Cầu Sậy, tặng thêm một bình ngọc.'
      : q.jar ? 'Trả vò men cho Đốm ở Bến Đèn.'
      : q.lost ? 'Tìm vò men xanh ở bờ đông Ruộng Gương.' : 'Tìm Đốm bên bến thuyền.',
      'Mở Cầu Sậy và thêm một bình ngọc'),
    entry('forge', 'Lửa dưới tro', 'Phụ', tempered ? 'done' : q.metBlacksmith || leaf ? 'active' : 'open',
      tempered ? 'Lò Chênh đỏ lửa. Một món vũ khí đã được tôi luyện.' : forgeHint,
      'Nâng vũ khí lên +1'),
    entry('sen', 'Hoa chưa nở', 'Chính', down ? 'done' : q.gate ? 'active' : 'hidden',
      down ? 'Sen lặn xuống. Đáy đầm lộ một lối đi.' : route,
      down ? 'Lối xuống Hậu Lăng' : 'Tìm nguồn cơn nước dâng'),
    entry('husk', 'Người gác đáy đầm', 'Chính', bell ? 'done' : down ? 'active' : 'hidden',
      bell ? 'Hộ Chuông đã buông tay. Chuông đã rời giá.' : route,
      'Chuông Tưởng Niệm'),
    entry('vow', 'Một tiếng gọi về', 'Chính', vowed(q) ? 'done' : bell ? 'active' : 'hidden',
      q.vow === 'return' ? 'Người Giữ Ký nhận ra Đốm. Cầu Ký và đèn nghỉ đã mở.'
      : q.vow === 'keep' ? 'Chuông Vỡ nằm trong túi. Phải đi vòng qua Hành Lang Vọng.' : route,
      q.vow === 'return' ? 'Phù Hộ Bến, cầu tắt và chỗ nghỉ'
      : q.vow === 'keep' ? 'Chuông Vỡ · đánh nặng phá thế' : 'Trả chuông hoặc giữ làm vũ khí'),
    entry('echoes', 'Chữ dưới vàng son', 'Ẩn', !unread.length ? 'done'
      : unread.length < 3 ? 'active' : q.cryptEntered ? 'open' : 'hidden',
      !unread.length ? 'Ba văn bia cùng sáng. Cửa Văn bên Trạm Gương đã mở.'
      : (3 - unread.length) + '/3 · Đọc bia tại ' + unread[0][1] + '.',
      'Mở Cửa Văn và nhận Quặng trăng'),
    entry('oath', 'Lời thề trên gương', 'Chính', q.oath ? 'done' : vowed(q) ? 'active' : 'hidden',
      q.oath ? 'Đường qua mặt gương đã liền.' : route,
      'Nối cầu phía bắc Trạm Gương'),
    entry('undertow', 'Đò không người lái', 'Chính', passed ? 'done' : q.oath ? 'active' : 'hidden',
      passed ? 'Triều Ngầm đã lặng. Ngoài rừng có tiếng chuông.' : route,
      passed ? 'Mắt Thủy Triều' : 'Khép lại chương Đầm Vọng'),
  ];
}

const fixed = {
  opening: [
    'Thuở ấy có hai vầng trăng. Một soi bến cho người sống, một soi đò cho người chết.',
    'Từ ngày nhà vua đóng đinh vầng trăng thứ hai, đò chỉ cập một bờ.',
    'Chưng mở mắt trong áo quan bằng đá. Ai vừa gọi tên mình?',
  ],
  non: ['Ấn Lá thì ngươi cứ lấy. Đừng lật nón ta lên. Dưới này còn người đang ngủ.'],
  ran: ['Từ bờ bên kia, ta đã thấy ngươi qua đầm. Sao giờ ngươi mới tới?'],
  boss1: ['Ta nhận ra tiếng bước chân ấy. Kiếm vẫn gãy, phải không?'],
  boss2: ['Đừng nhìn trăng. Nhìn dưới chân ngươi.'],
  boss3: ['Ngươi vẫn không nhớ sao? Chính ta đã dạy ngươi cách giết một vị thần.'],
  senFall: [
    'Cánh cuối cùng chìm xuống. Mực nước rút qua từng bậc đá.',
    'Góc tây bắc Điện Hoa lộ ra một cánh cổng. Trên bậc đá còn in hai bóng trăng.',
  ],
  crypt: [
    'Người xưa kể có hai vầng trăng. Một soi bến cho người sống, một soi đò cho người chết.',
    'Có tiếng gõ dưới lớp vàng son. Ba tiếng đòi qua sông. Một tiếng xin ở lại.',
  ],
  husk: ['Đừng rung chuông. Nó sẽ gọi cả người ngươi không nỡ bỏ lại.'],
  bellChoice: [
    'Anh Đốm còn đứng ở bến không? Ta quên mặt anh rồi. Chỉ còn nhớ tiếng anh gọi đò.',
    'Trả chuông, ta nối cầu và giữ lửa cho ngươi nghỉ. Giữ chuông, ngươi có vũ khí phá thế, nhưng phải đi vòng.',
  ],
  bellReturn: ['Anh Hai! Em đây.', 'Ngươi cứ nghỉ. Lần này, để ta trông cầu.'],
  bellKeep: ['Cầm chắc vào. Lúc vung chuông, nếu nghe ai gọi “anh Hai” thì đừng quay đầu.'],
  echo1: ['Mỗi người đi đò trả một đồng. Đêm ấy, đò trống trở về mà khoang đầy tiền.'],
  echo2: ['Dưới tên người chết là tên người đưa đò. Cả hai dòng cùng một nét chữ.'],
  echo3: ['Một vết kiếm nằm dưới lớp vàng lá. Khúc kiếm gãy của Chưng khớp vừa khít.'],
  undertow: ['Đò của ngươi đã đi từ trăm năm trước. Thứ gì vừa bước lên bờ?'],
};

function ao(q) {
  if (q.lit) return ['Đèn chân lăng đã cháy. Cứ nghỉ dưới đèn, chị còn đợi một chuyến đò.'];
  const dark = missing(lamps, q.lanterns);
  if (!dark.length) return ['Đủ cả ba rồi. Đưa chị, chị thắp đèn chân lăng cho em nghỉ.'];
  if (dark.length < 3) return ['Còn thiếu ' + dark.length + ' chiếc. Em tìm ' + dark[0][1] + ' nhé.'];
  return [
    'Đêm nào chị cũng treo ba ngọn đèn. Sáng ra đếm bóng dưới nước, lúc nào cũng thừa một.',
    'Em tìm giúp chị hai ngọn ở lối vào và sâu trong Rừng Nón. Ngọn cuối ở Ruộng Gương.',
  ];
}

function lost(q) {
  const answer = q.vow === 'return'
    ? 'Nó gọi “anh Hai”. Cả bến quay lại. Chỉ mình anh biết tiếng ai.'
    : q.vow === 'keep' ? 'Đừng gõ thứ ấy ở đây. Từ nãy đến giờ anh nghe tiếng em mình trong đó.' : '';
  if (q.shortcut) return [answer || 'Anh buộc Cầu Sậy lại rồi. Mang thêm bình ngọc này. Đừng đi một mình lúc nước lên.'];
  const task = q.jar
    ? 'Đúng vò của em anh rồi. Đưa anh, anh buộc Cầu Sậy cho.'
    : 'Anh làm rơi vò men xanh ở bờ đông Ruộng Gương. Đem về cho anh, anh sẽ nối lại Cầu Sậy.';
  return answer ? [answer, task] : [task];
}

export function lines(key, q = {}) {
  if (key === 'ao') return ao(q);
  if (key === 'lost') return lost(q);
  if (key === 'gate') {
    const need = Number(!has(q.seals, 'non')) + Number(!has(q.seals, 'ran'));
    return [need ? 'Cửa lăng còn thiếu ' + need + ' ấn. ' + sealHint(q) + '.' : 'Ánh vàng chảy từ lá sang gương. Cửa mở.'];
  }
  if (key === 'husk' && has(q.bosses, 'husk')) return ['Chuông còn nằm trên giá ở mé tây điện. Nhặt nó rồi trở lại đây.'];
  if (key === 'smith') {
    if (forged(q, q.rpg)) return ['Cầm chắc nhé. Sắt thì mới, tiếng kiếm này cũ lắm rồi.'];
    return [q.oreTaken
      ? 'Quặng còn nóng. Chạm lò lần nữa, chọn món muốn rèn.'
      : 'Hai mẩu Quặng trăng là đủ rèn lần đầu. Thiếu thì tìm hòm sau lưng Nón ở Hang Keng. Chạm lò lần nữa để rèn.'];
  }
  if (key === 'oath' && !vowed(q)) return ['Gương chưa nhận lời. Hãy gặp Người Giữ Ký tại Điện Chuông.'];
  if (key === 'oath') return [q.vow === 'return'
    ? 'Ta thề chừa một chỗ trên đò cho người về muộn.'
    : 'Ta thề tự tay đưa người cuối cùng qua sông.'];
  if (key === 'ending' && !vowed(q)) return ['Trong sương, một tiếng chuông vọng về.'];
  if (key === 'ending') return [
    q.vow === 'return' ? 'Đốm khum tay gọi qua bến. Lần đầu sau trăm năm, có tiếng đáp: “Em đây!”'
    : 'Chuông trong tay Chưng lạnh ngắt. Ở Bến Đèn, Đốm vẫn đếm từng chuyến đò không.',
    'Rồi từ một ngọn tre trong sương, một tiếng chuông khác vọng về.',
  ];
  return Object.hasOwn(fixed, key) ? [...fixed[key]] : [];
}
