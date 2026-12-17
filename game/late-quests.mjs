// Presentation reducer for the seven-region chronicle. No geometry, saves,
// combat or receipt minting here. A host runs lateIntent/lateDefeat and
// commits to the chronicle before asking lateOutcome for feedback.
const DAM='dam-vong', FOREST='rung-chuong-mu', CITY='kinh-thanh-tro',
  PEAK='thien-son-vo', SEA='bien-guong', DEEP='dia-cung-vo-danh', COURT='nguyet-dai';
const book = new WeakMap();
const text = (title, speaker, lines, choices=[])=>({title,speaker,lines,choices});
const words = (speaker,...lines)=>text(speaker,speaker,lines);
function lock(value){
  if (value && typeof value==='object' && !Object.isFrozen(value)){
    for(const v of Object.values(value)) lock(v);
    Object.freeze(value);
  }
  return value;
}
const NO = lock([]);
function snapshot(chronicle,state) {
  if (!chronicle || typeof chronicle.pack!=='function' || !state) return null;
  let known=book.get(chronicle);
  if (!known) {known=new WeakMap();book.set(chronicle,known);}
  const prev=known.get(state);
  if (prev) return prev;
  const save=chronicle.pack(state);
  if (!save || !Array.isArray(save.receipts)) return null;
  const rounds=save.receipts.filter(r=>r.cycle===state.cycle);
  const facts=new Map();
  const routes=new Set();
  for(const r of rounds){
    if (r.event==='cross') routes.add(r.value);
    else facts.set(r.event,r.value);
  }
  const view={save,facts,routes,has:key=>facts.has(key),value:key=>facts.get(key)||''};
  known.set(state,view);
  return view;
}

const card=(id,title,category,status,objective,reward,progress,target='') => (
  {id,title,category,status,objective,reward,progress,target}
);
const count=(q,list)=>list.filter(key=>q.has(key)).length;
const one=(id,title,tag,q,key,subject,todo,done,gift)=>{
  const ready=q.has(key);
  return card(id,title,tag,ready?'done':'active',ready?done:todo,gift,ready?1:0,ready?'':subject);
};
const CH='Chính', PH='Phụ', AN='Ẩn';

function city(q){
  const side=q.value('city-faction'), paid=q.has('city-debt'), helped=q.has('city-banner');
  const army=q.has('city-general'), writ=q.has('city-writ');
  const council=q.has('city-witness'), seen=count(q,['city-ash-witness','city-lime-witness']);
  const ash=side==='ash', complete=[ash?'city-peak-ash':'city-peak-lime'].some(key=>q.routes.has(key));
  const a=[
    one('city-side','Hai màu tro',CH,q,'city-faction','ash-court',
      'Nghe vụ chia đèo trước Án Cũ rồi chọn phe dẫn qua núi.',
      ash?'Hội Tro nhận lời. Cầu Đỏ sẽ là lối qua núi.':'Hội Vôi nhận lời. Giếng Tời sẽ là lối qua núi.',
      'Đổi lối đi và người đón trong thành'),
  ];
  if(side) a.push(card('city-trial','Một tờ không có giá',CH,paid||helped?'done':'active',
    paid?'Trang nợ đã được đóng dấu. Phiến Vôi nằm trong túi.':helped?'Cờ đã tới kho. Hội Tro trao Thương Tro.':
    ash?'Đưa người giữ cờ qua sân trống tới Kho Bạc.':'Mở sổ nợ chợ vôi và đổi đúng vật chứng.',
    ash?'Thương Tro · đợi sơ hở để cắm cờ':'Phiến Vôi · quét sườn đám đông',
    paid||helped?1:0,paid||helped?'':ash?'fallen-banner':'debt-ledger'));
  if (paid||helped) a.push(card('city-pass','Vượt dốc sau thành',CH,complete?'done':'active',
    complete?'Thoát qua lối của phe đã chọn. Có thể quay lại.':writ?
    ash?'Qua Cầu Đỏ tới Chùa Treo.':'Qua Giếng Tời tới Chùa Treo.':army?
    'Tới chân ngai lấy lệnh thông hành.':'Vượt Đại Tướng Vô Diện ở sân cờ.',
    'Lệnh qua núi và đường quay lại',complete?1:writ ? .78 : army ? .45 : 0,
    complete?'':writ?(ash?'red-stairs':'white-lift'):army?'ridge-writ':'faceless-general'));
  if (writ) a.push(card('city-hearth','Một bàn đủ hai người',PH,council?'done':seen?'active':'open',
    council?'Hai người đồng ý chung lời. Lò công đã có người nhóm.':seen===2
      ?'Mời hai người đặt lời khai chung lên bàn ở sân trong.':q.has('city-ash-witness')
      ?'Đọc sổ nợ công khai ở chợ vôi. Sau đó quay lại bàn chung.':'Tìm người sống sót ở cổng sau và tên người làm chứng trong sổ chợ.',
    'Lò chung, Chặn Hỏa hoặc Hàn Mai theo vũ khí của phe',council?1:seen/3,
    council?'':seen===2?'common-table':q.has('city-ash-witness')?'public-debts':'ash-survivor'));
  return a;
}

function peak(q){
  const anchored=q.has('peak-tethers'), cut=q.has('peak-dragon');
  const a=[one('peak-tether','Sợi neo trên mây',CH,q,'peak-tethers','sky-tethers',
    'Gài hai đầu dây ở cọc neo Chùa Treo trước khi bước qua cầu.',
    'Dây đã chịu lực. Cầu không còn rơi dưới chân.','Đường sang nền chùa cao')];
  if (anchored) a.push(
    one('peak-pilgrim','Gọi cửa am',PH,q,'peak-pilgrim','cloud-refuge',
      'Đưa Lý khỏi sườn gió vào am. Đợi ông nhận ra đường.',
      'Am đã mở cửa. Lý có thể hộ chiến.','Am trú, gọi Lý hộ chiến và học Đầu Xích'),
    one('peak-chain','Xiềng không neo được nước',CH,q,'peak-dragon','chained-dragon',
      'Xuống lòng núi. Vượt qua vòng quật của Long Vương.',
      'Xiềng đã đứt. Liềm Xiềng Long đã vào túi.','Liềm Xiềng Long · quét và móc từ xa'));
  if(cut) a.push(one('peak-water','Cho nước về biển',CH,q,'peak-water','spring-sluice',
    'Nâng phai đá ở bậc nước để dòng chảy chỉ đường xuống biển.',
    'Nước đã thông. Bậc xuống biển đi được.','Đường tới Biển Gương'));
  return a;
}

function sea(q,cycle){
  const beat=q.has('sea-reflection'), chart=q.has('sea-sky'), glass=q.has('sea-glass'),
    saved=q.has('dam-memory'), hidden=q.has('sea-stone');
  const a=[one('sea-shadow','Người đứng dưới mặt nước',CH,q,'sea-reflection','still-water-double',
    'Ra bến chìm, đối mặt bóng đang học nhịp bước của Chưng.',
    'Mặt gương đã lặng. Mảnh Gương Tỉnh đã lấy được.','Mảnh Gương Tỉnh và lối lên tàu')];
  if(beat) a.push(
    one('sea-chart','Đường sao trên ván tàu',CH,q,'sea-sky','star-map',
      'Đưa bản đồ sao trên tàu về đúng hướng nước tối.',
      'Thềm lên Nguyệt Đài và dòng qua Bến Đèn đã mở.','Hai đường nối đi được cả hai chiều'),
    card('sea-sen','Một bóng sen không vỡ',PH,saved?'done':glass?'active':'open',
      saved?'Sen đã nhớ tiếng của mình. Nước ở Đầm Vọng vẫn rút.':glass
      ?'Mang bóng sen về Điện Hoa. Đừng nhầm đây với trận đánh cũ.':'Tìm mảnh gương có một bóng sen nguyên ở cửa sổ chìm, dưới chân tàu.',
      saved?'Sen Pha Sương có thể hộ chiến':'Một lần trở lại Điện Hoa mà không làm ngập đầm',saved?1:glass ? .5 : 0,
      saved?'':glass?'sen-memory':'unbroken-lotus'));
  if(chart || hidden) a.push(card('sea-hidden','Dòng chữ không in',AN,hidden?'done':'open',
    hidden?'Nước đã cho đọc dòng chữ. Có một lối nằm ngoài bản đồ chỉ đường.':
    'Nhìn mặt nước lặng sau thân tàu. Nó phản chiếu nhiều hơn trời.',
    hidden?'Dấu lối xuống Địa Cung Vô Danh':'Thứ nằm dưới chữ',hidden?1:0,''));
  if(cycle>1 && q.has('ng-sky-duel')) a.push(card('sea-ng-echo','Bóng không mang đèn',AN,'done',
    'Bản sao mới đã tan. Lưỡi kiếm cũ không đánh như lần trước.',
    'Đoản Kiếm Phản Nguyệt',1,''));
  return a;
}

function deep(q){
  const read=q.has('deep-lesson'), beat=q.has('deep-warden'), last=q.has('deep-page');
  const a=[one('deep-wall','Những hàng bị cạo',CH,q,'deep-lesson','unscripted-wall',
    'Soi dấu cạo trên tường. Đọc chỗ tên bị đục bỏ.',
    'Phần chìm hiện dấu chỉ tới người gác.','Đường xuống nền bia sâu')];
  if(read) a.push(one('deep-guard','Người đứng canh chỗ trống',CH,q,'deep-warden','nameless-warden',
    'Qua hốc bia và hạ Người Gác Vô Danh. Đừng đứng trước đòn quét liền tay.',
    'Người gác đã nhường lối. Chưa lấy trang đầu.','Đường đến trang đầu'));
  if(beat) a.push(one('deep-roster','Giấy cũ không chịu cháy',CH,q,'deep-page','first-roster',
    'Nhặt trang sổ trên kệ khô. Đừng bước qua nếu còn muốn biết những cái tên.',
    'Trang đầu ở trong túi. Kiếm Không Tên đã theo về.','Trang Sổ Đầu và Kiếm Không Tên'));
  if(last) a.push(one('deep-exit','Rễ mọc tận mây',PH,q,'deep-exit','root-door',
    'Đẩy bản lề dưới búi rễ. Kiểm tra có thể leo trở lại mặt đất.',
    'Cửa rễ thông tới Chùa Treo và đi ngược lại được.','Đường tắt tới Thiên Sơn Vỡ và thế Quên Tên'));
  return a;
}

function court(q,state,chronicle){
  const ward=q.has('court-ward'), shadow=q.has('court-shadow'), king=q.has('court-king');
  const a=[one('court-stair','Thềm không bóng',CH,q,'court-ward','stair-warden',
    'Lên thềm vượt người gác. Đọc vùng quét trước khi đánh trả.',
    'Thềm đã mở. Có thể tới chiếc sân không trăng.','Lối vào sân giữa')];
  if(ward) a.push(one('court-shadow','Kẻ bước trước',CH,q,'court-shadow','first-shadow',
    'Qua sân mà không đánh theo cùng một nhịp với chiếc bóng.',
    'Chiếc bóng bỏ ấn lại. Cửa trên cùng đã hé.','Vòng Cổ Tay Bóng Đầu Tiên và đường lên án'));
  if(shadow) a.push(one('court-nail','Tiếng đinh cuối',CH,q,'court-king','nail-king',
    'Lên án cao. Thắng người giữ đinh trước khi sàn nứt.',
    'Tiếng đinh tắt. Chính tay Chưng còn phải làm một việc.','Mở các điểm nghi lễ trên sân'));
  if(king) {
    const here=state.region===COURT&&!state.ending;
    const more=here ? [
      ['end-light','Sen chờ ở Rãnh Hai Trăng','two-moon-channel'],
      ['end-release','Có thể tới Đinh Cuối','last-nail'],
    ].filter(([event])=>chronicle.proposal(state,{event}).ok) : [];
    const clue=more.length ? more.map(m=>m[1]).join('. ')+'. Án trống vẫn ở giữa.' :
      'Bước tới án trống ở cuối sân. Chưng phải tự đặt tay giữ đèn.';
    a.push(card('court-rite','Một việc trước lúc sáng',CH,state.ending?'done':'active',state.ending ?
      state.ending.title+' · Bến và người giữ đèn đổi theo nghi lễ đã làm.':clue,
      'Nghi lễ khép lại hành trình, không tự xảy ra sau trận',state.ending?1:0,state.ending?'':more[0]?.[2]||'empty-seat'));
  }
  return a;
}

function dam(q){
  const a=[];
  if(q.has('sea-glass')) a.push(card('dam-sen-memory','Một bóng sen không vỡ',PH,q.has('dam-memory')?'done':'active',
    q.has('dam-memory')?'Sen đã nhớ tiếng của mình. Nước không dâng lại.':'Đến Điện Hoa với bóng sen để bước vào ký ức.',
    'Sen Pha Sương',q.has('dam-memory')?1:.5,q.has('dam-memory')?'':'sen-memory'));
  if(q.value('forest-mask')==='shatter'){
    const n=count(q,['dam-ford-mourner','dam-field-mourner']), quiet=q.has('dam-vigil');
    a.push(card('dam-haunt','Còn người đợi bên bến',PH,quiet?'done':'active',quiet ?
      'Hai vong đã yên. Bến cho người chết mượn lại tiếng nói.' :
      n===2?'Quay lại giàn đèn để gọi đủ tên người ở bến.':
      q.has('dam-ford-mourner')?'Còn một vong gõ mõ ở Ruộng Gương.':'Dẹp vong ở Bến Đèn và Ruộng Gương rồi quay lại giàn đèn.',
      'Dân bến hồi phục; tên người chết còn được nhớ',quiet?1:n/3,
      quiet?'':n===2?'ben-den-vigil':q.has('dam-ford-mourner')?'mirror-curse':'ford-curse'));
  }
  return a;
}

export function lateJournal(chronicle,state,region=state?.region){
  const q=snapshot(chronicle,state);
  if(!q || !state.visited.includes(region)) return NO;
  return lock(region===CITY?city(q):region===PEAK?peak(q):region===SEA?sea(q,state.cycle):
    region===DEEP?deep(q):region===COURT?court(q,state,chronicle):region===DAM?dam(q):[]);
}

export function lateHint(chronicle,state){
  const list=lateJournal(chronicle,state);
  const lead=list.find(row=> row.category===CH && row.status==='active');
  if (lead) return lead.objective;
  if (state?.ending && state.region===DAM) return 'Đến ghế ghi sổ ở Bến Đèn nếu muốn mở một lượt mới.';
  if (state?.ending && state.region===COURT) return 'Đi xuống Thềm Thấp để nhìn lại Biển Gương và Bến Đèn.';
  const q=snapshot(chronicle,state);
  if(!q) return '';
  if(state.region===FOREST && q.has('forest-rite'))return 'Theo đường tro sau Đình Rỗng để sang Kinh Thành.';
  if(state.region===PEAK && q.has('peak-water'))return 'Xuống theo dòng chảy để tới Biển Gương.';
  if(state.region===SEA && q.has('sea-sky'))return 'Lên thềm sao từ tàu chìm hoặc trở lại Bến Đèn theo dòng cạn.';
  if(state.region===DEEP && q.has('deep-page'))return 'Cửa rễ thông tới Chùa Treo; lối vào vẫn dẫn lại Biển Gương.';
  return list.find(row=>row.status==='active')?.objective||'';
}

const rightRegion = lock({
  'fallen-banner':CITY,'debt-ledger':CITY,'ridge-writ':CITY,'ash-survivor':CITY,'public-debts':CITY,'common-table':CITY,
  'sky-tethers':PEAK,'cloud-refuge':PEAK,'spring-sluice':PEAK,
  'star-map':SEA,'unbroken-lotus':SEA,'blank-headstone':SEA,
  'unscripted-wall':DEEP,'first-roster':DEEP,'root-door':DEEP,
  'sen-memory':DAM,'ben-den-vigil':DAM,'journal-bench':DAM,
});
const mouths=lock({
  'fallen-banner':words('Người giữ cờ',
    'Cờ ướt nặng hơn gươm. Chỉ cần kéo ta tới bậc kho là được.',
    'Cầu Đỏ dựng từ gạch của nhà dân, không phải đá của vua.'),
  'debt-ledger':words('Người giữ sổ',
    'Mực phai hết tiền. Tên người thì vẫn còn.',
    'Đặt vật chứng ngay trên trang ấy. Đừng xóa cột bên trái.'),
  'ridge-writ':words('Lệnh thông hành','Dấu son đã cũ. Tên cửa còn đọc được ở mép giấy.'),
  'ash-survivor':words('Người sống sót','Ta ra bằng cổng sau. Ai đó đập vào cổng trước đến lúc tay không còn kêu.'),
  'public-debts':words('Sổ chợ','Những nhà mang nợ nằm ở cả hai phía cổng. Đọc tiếp, đừng chỉ nhìn con dấu.'),
  'common-table':words('Bàn chung','Đặt sổ xuống. Người nhìn thấy việc ấy đứng bên cửa sau.'),
  'sky-tethers':words('Cọc neo','Nhấc dây ngắn trước. Dây dài còn căng, đừng thả cả hai.'),
  'cloud-refuge':words('Lý Hành Hương','Gió ở đây mang giọng ai đó. Đưa ta qua ngưỡng am. Trong cửa, gió không nói được.'),
  'spring-sluice':words('Bậc Nước Chùa Treo','Nâng phai lên. Chờ một nhịp cho nước tìm đường của nó.'),
  'star-map':words('Bản đồ sao','Đổi phía tấm ván. Cái bị vẽ ngược không phải sao, mà là bờ.'),
  'unbroken-lotus':words('Bóng sen','Bóng không vỡ dù kính đã vỡ. Đem về chỗ từng có cả hai.'),
  'blank-headstone':words('Bia Không Chữ','Cúi nhìn vào nước. Đọc chữ ở phía bia không có mặt.'),
  'unscripted-wall':words('Vách Lõm','Hàng đầu còn nguyên. Những hàng sau bị cạo cùng một ngày.'),
  'first-roster':words('Trang Sổ Đầu','Mỗi tên thiếu một nét. Có người để lại chỗ cho nét ấy chứ không xóa tên.'),
  'root-door':words('Cửa Rễ','Gạt rễ khỏi bản lề, đừng chặt. Có ánh sáng lùa từ phía bên kia.'),
  'sen-memory':words('Sen','Ta nhớ câu hát, nhưng chưa nhớ ai hát. Ngươi có thấy bờ trong mảnh gương không?'),
  'ben-den-vigil':words('Áo Dài','Nói tên họ khi hạ đèn. Đừng gọi tên họ bằng tên của người khác.'),
  'journal-bench':words('Ghế Ghi Sổ','Nếu mở trang sau, đường cũ sẽ tắt. Kiếm và vật đã giữ theo em, lời hứa ở lại nơi chúng được nói.'),
});

export function lateWords(chronicle,state,subject){
  const q=snapshot(chronicle,state);
  if(!q || typeof subject!=='string')return null;
  if(subject==='ash-court'){
    if(state.region!==CITY)return null;
    const side=q.value('city-faction');
    if(side)return lock(words('Người giữ Công Đường',side==='ash'
      ?'Hội Tro đã nhận tên ngươi. Tìm người giữ cờ ở sân trống.'
      :'Hội Vôi đã nhận tên ngươi. Tìm người giữ sổ ở chợ vôi.'));
    return lock(text('Lối qua thành','Người giữ Công Đường',[
      'Cầu Đỏ do thợ tro giữ. Giếng Tời do dân vôi kéo. Một người không đi được cả hai.',
      'Chọn đường. Ngày mai, hai chợ sẽ nhìn em bằng hai con mắt khác nhau.',
    ],[
      {id:'ash',label:'Đi với Hội Tro',detail:'Đưa cờ về kho. Cầu Đỏ mở; nhận Thương Tro sau khi trả việc.'},
      {id:'lime',label:'Đi với Hội Vôi',detail:'Đổi vật chứng ở chợ. Giếng Tời mở; nhận Phiến Vôi sau khi trả việc.'},
    ]));
  }
  if(state.region===COURT && q.has('court-king')){
    if(subject==='two-moon-channel')return lock(words('Rãnh hai trăng',
      chronicle.proposal(state,{event:'end-light'}).ok
        ?'Sen đứng bên rãnh. Hai người đã nói chung một lời. Đặt tay lên và giữ cho đến khi ánh thứ hai mọc.'
        :'Rãnh còn thiếu người từng đưa đò. Ánh bên này không bắt lửa bên kia.'));
    if(subject==='last-nail')return lock(words('Đinh cuối',
      chronicle.proposal(state,{event:'end-release'}).ok
        ?'Trang sổ còn đủ tên. Đọc từng tên trước khi nhấc đinh.'
        :'Chỗ đặt tên còn trống. Đừng nhấc đinh khi chưa nghe dân bến trả lời.'));
    if(subject==='empty-seat')return lock(words('Án trống',
      'Chừa một ngọn đèn ở đây. Người ở bờ dưới sẽ thấy hướng đò, còn người giữ lửa sẽ không xuống cùng họ.'));
  }
  return Object.hasOwn(mouths,subject) && state.region===rightRegion[subject] ? mouths[subject] : null;
}

export function lateChoices(chronicle,state,subject){
  return lateWords(chronicle,state,subject)?.choices||NO;
}

const arrivals=lock({
  [DAM]:{kicker:'BẾN ĐÈN',title:'Mực nước của đêm cũ',lines:['Vệt nước cũ còn in trên tường. Giờ có thể lội tới gần cửa.']},
  [FOREST]:{kicker:'RỪNG CHUÔNG MÙ',title:'Lối nghe lại được',lines:['Rừng đã thôi đổi đường dưới chân. Đình Rỗng nghe rõ tiếng mái.']},
  [CITY]:{kicker:'KINH THÀNH TRO',title:'Tro không bay',lines:['Lá cờ bên trái không lay. Cờ bên phải đập thêm một nhịp sau gió.']},
  [PEAK]:{kicker:'THIÊN SƠN VỠ',title:'Chuông treo cao hơn mây',lines:['Đá rơi vào biển trắng. Một lúc sau mới nghe tiếng chạm nước.']},
  [SEA]:{kicker:'BIỂN GƯƠNG',title:'Mặt nước không có phía này',lines:['Trên trời không thấy trăng. Thử nhìn dưới chân.']},
  [DEEP]:{kicker:'ĐỊA CUNG VÔ DANH',title:'Nơi người ta thôi gọi tên',lines:['Trong đá có chỗ cho từng người. Không có chữ chỉ ai nằm ở đâu.']},
  [COURT]:{kicker:'NGUYỆT ĐÀI',title:'Không thấy mặt đất dưới thềm',lines:['Bậc cuối không in bóng Chưng. Từ bên trên vẫn có tiếng bước chân.']},
});

export function lateArrival(chronicle,state){
  const q=snapshot(chronicle,state);
  if(!q || !Object.hasOwn(arrivals,state.region))return null;
  if(state.region===DAM&&state.world.includes('dam-haunted'))return lock({...arrivals[DAM],
    title:'Có người gọi nhầm tên',lines:['Bến gọi đò hai lượt, rồi có hai tiếng gõ từ ruộng.']});
  if(state.ending&&state.region===DAM)return lock({...arrivals[DAM],
    title:'Bến sau đêm dài',lines:[state.ending.id==='hai-trang'?'Một bóng đò sắp cập bến. Sen đang đứng đợi.':
      state.ending.id==='tra-ten'?'Mái chèo cập bậc. Không còn ai gõ chuông xin xuống.':'Xa trên án còn một đốm lửa. Dân bến đã biết nhìn theo hướng ấy.']});
  return arrivals[state.region];
}

const beatLines=lock({
  'faceless-general':words('Đại Tướng Vô Diện','Mũ này không phải của ta. Ta chỉ giữ cổng theo lời người chết.'),
  'chained-dragon':words('Long Vương Bị Xiềng','Đừng kéo nữa. Đầu kia dây buộc vào ngọn núi của ngươi.'),
  'still-water-double':words('Bản sao','Ngươi bước trước. Ta nhìn chân ngươi mà học cách qua bờ.'),
  'nameless-warden':words('Người Gác Vô Danh','Chưa nói tên thì chưa mất. Qua đi, nếu tìm được chữ của mình.'),
  'stair-warden':words('Người Gác Thềm','Đừng nhìn lâu vào bậc. Hãy nhìn nơi nhát chém sẽ rơi.'),
  'first-shadow':words('Chiếc bóng đầu tiên','Ngươi chưa từng nhìn thấy ta đi trước. Lần này, thử đứng yên mà xem.'),
  'nail-king':words('Người giữ đinh','Họ xin một đêm nữa. Ta giữ đêm lại, đâu có ai bảo về cho họ cách thức dậy.'),
  'double-without-lantern':words('Bản sao không đèn','Vũ khí mới, bước cũ. Ta đợi ngươi gạt cái đầu tiên sang bên.'),
});
export function lateEncounter(subject){return Object.hasOwn(beatLines,subject)?beatLines[subject]:null;}

const reports=lock({
  'city-banner':['Đã đưa cờ vào Kho Bạc.','Nhận Thương Tro, đường Hội Tro chấp nhận Chưng.'],
  'city-debt':['Mực trên trang nợ lộ con dấu thứ hai.','Nhận Phiến Vôi, người giữ giếng cho đi qua.'],
  'city-general':['Đại Tướng đã ngã.','Ấn Quân Vô Diện đã vào túi. Lệnh còn ở chân ngai.'],
  'city-writ':['Đã có lệnh qua núi.','Tới lối phe đã thề; lối quay về cũng mở.'],
  'city-witness':['Lò công đã có người nhóm.','Hai nhân chứng giờ chịu đứng cùng bàn.'],
  'peak-tethers':['Dây neo đã căng.','Có thể qua mặt cầu.'],
  'peak-pilgrim':['Lý đã qua ngưỡng am.','Có thể nhờ Lý hộ chiến sau khi nghỉ.'],
  'peak-dragon':['Vòng ngoài của xiềng rơi xuống vực.','Liềm Xiềng Long đã vào túi.'],
  'peak-water':['Phai đá mở.','Xuống theo dòng chảy tới Biển Gương.'],
  'sea-reflection':['Bản sao đã tan.','Mặt nước để lộ đường lên tàu.'],
  'sea-sky':['Đã chỉnh bản đồ sao.','Mở đường lên Đài và đường về Bến Đèn.'],
  'sea-glass':['Bóng sen cuộn trong gương.','Mang bóng về Điện Hoa.'],
  'sea-stone':['Chữ dưới nước đã hiện.','Có lối ngay sau bia, không có trên bản đồ cũ.'],
  'dam-memory':['Sen đã nhớ tiếng của mình.','Nước vẫn rút. Sen Pha Sương có thể hộ chiến.'],
  'dam-vigil':['Tên đã được gọi đúng.','Hai vong không còn lẫn giữa người trên bến.'],
  'deep-lesson':['Viền dấu dẫn vào hốc đá.','Có thể bước qua chỗ chữ bị cạo.'],
  'deep-warden':['Người gác đã nhường lối.','Trang đầu vẫn ở trong hốc khô.'],
  'deep-page':['Đã lấy Trang Sổ Đầu.','Nhận Kiếm Không Tên để đổi nhịp kết liễu.'],
  'deep-exit':['Bản lề rễ đã mở.','Đường thông yên tới Chùa Treo.'],
  'court-ward':['Đã qua thềm.','Cửa sân giữa mở.'],
  'court-shadow':['Chiếc bóng đã bỏ lại ấn.','Án cao mở cửa.'],
  'court-king':['Đinh đã thôi rung.','Còn một việc ở án trống; chưa kết thúc hành trình.'],
  'ng-sky-duel':['Bản sao không đèn đã tan.','Đoản Kiếm Phản Nguyệt có thế đánh đáp sau né.'],
});

const finales=lock({
  'hai-trang':{id:'hai-trang',title:'Hai vầng trăng',kicker:'KẾT THÚC · HAI BỜ',
    lines:['Sen đặt đèn thứ hai xuống bến. Hai bóng đò khác nhau cập cùng một bậc đá.',
      'Trong thành, hai người thay phiên nhóm lửa. Sáng ra, không ai còn phải tự làm chứng một mình.'],
    world:'Hai vầng trăng soi hai bờ. Sen đợi ở Bến Đèn.',
    keepsake:'Gương Hai Vầng',accent:'pearl',scene:'hai-trang'},
  'tra-ten':{id:'tra-ten',title:'Trả lại tên',kicker:'KẾT THÚC · ĐÒ VỀ',
    lines:['Chưng đọc hết trang sổ. Cái đinh rơi. Lần này, không một chiếc chuông nào gọi đò.',
      'Người ở bến tự đặt tên mình lên thuyền. Đến sáng, không còn tên bị giữ lại dưới nước.'],
    world:'Một vầng trăng. Chuông im. Những chuyến đò không còn bị giữ.',
    keepsake:'Dấu Tên Người Thợ',accent:'gold',scene:'tra-ten'},
  'giu-bac':{id:'giu-bac',title:'Người giữ bấc',kicker:'KẾT THÚC · ĐÈN KHÔNG TẮT',
    lines:['Chưng đặt tay lên bấc. Chỉ còn một phía đủ sáng cho đò đi.',
      'Đêm sau, Áo Dài treo hai đèn ở bến. Đèn thứ ba đã có người trông.'],
    world:'Án còn lửa, đò qua đúng một bến. Chưng để lại dấu tay trên án.',
    keepsake:'Bấc Đèn Án Trống',accent:'ember',scene:'giu-bac'},
});

function newOnes(before,after){return after.filter(x=>!before.includes(x));}
const endingFor={ 'end-light':'hai-trang', 'end-release':'tra-ten', 'end-watch':'giu-bac' };

// Use AFTER an accepted commit. Derive changes from authoritative snapshots,
// not a caller's hand-built result.effects array. Stale or different histories
// cannot replay the overlay, and pack/restore should not call this on load.
export function lateOutcome(chronicle,before,after){
  const a=snapshot(chronicle,before), b=snapshot(chronicle,after);
  if(!a||!b||chronicle.begin()!==after)return null;
  const old=a.save.receipts, next=b.save.receipts, r=next.at(-1);
  if(next.length!==old.length+1 || next.at(-2)!==old.at(-1))return null;
  const allRoutes=(s)=>chronicle.routes(s)||NO;
  const beforeOpen=allRoutes(before).filter(i=>i.open).map(i=>i.route);
  const opened=newOnes(beforeOpen,allRoutes(after).filter(i=>i.open).map(i=>i.route));
  const changed={
    world:newOnes(before.world,after.world), closed:newOnes(after.world,before.world),
    opened:r.event==='cross'?[]:opened,
    gear:after.weapons.filter(x=>!before.weapons.some(o=>o.id===x.id)).map(x=>x.id),
    keys:newOnes(before.keys,after.keys), used:newOnes(after.keys,before.keys),
  };
  const win=after.ending?.id, victory=win && !before.ending && endingFor[r.event]===win ? finales[win] : null;
  let dialogue=null, toast='', arrival=null;
  const report=reports[r.event];
  if(report){toast=report[0];dialogue=r.kind==='fight'?null:words('Mộ Trăng',...report);}
  if(r.event==='city-faction'){
    toast=r.value==='ash'?'Đã đứng với Hội Tro':'Đã đứng với Hội Vôi';
    dialogue=lateWords(chronicle,after,'ash-court');
  }
  if(r.event==='cross'){
    arrival=lateArrival(chronicle,after);toast=after.arrival;
  }
  if(r.event==='ng-plus') toast='Lượt '+after.cycle+' · Trở lại Bến Đèn';
  return lock({receiptId:r.id,event:r.event,subject:r.subject,value:r.value,toast,dialogue,changed,arrival,victory});
}
