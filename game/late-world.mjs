// Kỷ Nguyên Tàn Nguyệt · the five later regions. Physical geometry and
// observations only: tan-nguyet-chronicle owns consequences and route rights.
// z increases south; coordinates are metres in renderer/model space.
import {CONNECTIONS,REGIONS} from './tan-nguyet-chronicle.mjs';

const CITY='kinh-thanh-tro', PEAK='thien-son-vo', SEA='bien-guong',
  DEEP='dia-cung-vo-danh', COURT='nguyet-dai', FOREST='rung-chuong-mu', DAM='dam-vong';
const freezeTree=o=>{
  if (o&&typeof o==='object'&&!Object.isFrozen(o)) {
    for(const v of Object.values(o))freezeTree(v);
    Object.freeze(o);
  }
  return o;
};
const bounds=(minX,maxX,minZ,maxZ)=>({minX,maxX,minZ,maxZ});
const room=(id,x,z,y,r,name,style,needs='')=>({id,x,z,r,y,name,style,needs});
const road=(id,w,style,points,needs='')=>({id,points,w,style,needs});
const mark=(id,event,kind,x,z,y,name,needs='',values=[])=>({id,event,kind,x,z,y,name,needs,values});
const portal=(id,x,z,y,name,needs='')=>mark(id,'','portal',x,z,y,name,needs);
const rest=(id,x,z,y,name,needs='')=>mark(id,'','rest',x,z,y,name,needs);
const actor=(id,kind,x,z,y,name,needs='',dir=0)=>({...mark(id,'',kind,x,z,y,name,needs),dir});
const enemy=(id,event,kind,x,z,y,hp,name,needs='',role='mob')=>({id,event,kind,x,z,y,hp,name,needs,role});
const prop=(id,kind,x,z,y,dir=0,needs='',scale=1)=>({id,kind,x,z,y,dir,needs,scale});
const at=(x,z,y,dir=Math.PI)=>({x,z,y,dir});
const region=(id,data)=>({id,name:REGIONS.find(q=>q.id===id).name,...data});

const city=region(CITY,{
  bounds:bounds(-48,48,-40,75),
  description:'Cổng gạch son nằm giữa hai lò. Cùng một tấm bia, nhưng mỗi phía đọc một bản án.',
  rooms:[
    room('approach',0,63,0,7.7,'Bậc Thành','red-stone'),
    room('square',0,46,0,7.5,'Án Cũ','ash'),
    room('redward',-26,28,2,8.1,'Cổng Hội Tro','red-stone','ashWard'),
    room('rampart',-26,1,6,7.2,'Kho Bạc Mái Đỏ','brick','ashWard'),
    room('whiteward',27,31,-3,8.25,'Phố Vôi','chalk','limeWard'),
    room('lift',27,4,-2,7.4,'Giếng Hội Vôi','chalk','limeWard'),
    room('undercourt',0,17,-6,7.9,'Sân Lò Nửa Chìm','kiln','cityWrit'),
    room('throne',0,-21,0,10.15,'Điện Mặt Trắng','ash','cityTrial'),
  ],
  routes:[
    road('causeway',2.37,'brick',[[0,63,0],[0,46,0]]),
    road('ash-market',2.44,'bridge',[[0,46,0],[-6,44,0],[-13,40,1],[-19,32,2],[-26,28,2]],'ashWard'),
    road('ash-battlement',2.3,'brick',[[-26,28,2],[-29,22,2],[-32,15,4],[-31,7,6],[-26,1,6]],'ashWard'),
    road('ash-throne',2.23,'brick',[[-26,1,6],[-26,-5,6],[-19,-12,5],[-12,-17,1],[0,-21,0]],'ashTrial'),
    road('lime-market',2.46,'cobble',[[0,46,0],[5,45,0],[13,43,-1],[20,35,-3],[27,31,-3]],'limeWard'),
    road('lime-aqueduct',2.21,'chalk',[[27,31,-3],[31,24,-3],[30,17,-1],[30,9,-2],[27,4,-2]],'limeWard'),
    road('lime-throne',2.23,'chalk',[[27,4,-2],[25,-4,-2],[19,-10,-3],[13,-17,-1],[0,-21,0]],'limeTrial'),
    road('furnace-descent',2.11,'kiln',[[0,46,0],[0,39,0],[1,34,-2],[0,25,-6],[0,17,-6]],'cityWrit'),
    road('undercourt-exit',1.91,'kiln',[[0,17,-6],[.5,8,-6],[-1,1,-5],[0,-6,-2],[0,-21,0]],'sharedKiln'),
  ],
  props:[
    prop('city-main-gate','ash-gate',0,53.1,0),
    prop('city-scarlet-gate','ash-gate',-27.8,14.4,4,.23,'ashWard',.72),
    prop('city-lime-houses','ash-ruin',34,33,-3,-.2,'limeWard',.92),
    prop('city-ash-houses','ash-ruin',-29,32,2,.3,'ashWard',.85),
    prop('city-fallen-altar','ember-shrine',-29.8,2,6,1.05,'ashWard',.8),
    prop('city-undercourt-altar','ember-shrine',-2.5,14,-6,0,'cityWrit',1.08),
    prop('city-throne', 'eclipse-throne',0,-26.65,0,0,'cityTrial',.92),
  ],
  solids:[[-4.15,54.2,1,0],[4.15,54.2,1,0],[-6.7,62.9,.87,0],[6,65.5,.94,0],
    [-29,32,1.67,2],[-36,16,1.08,4],[34,32,1.1,-3],[-29.8,2,.9,6],
    [-2.5,14,.85,-6],[5.7,-25,1.3,0],[-6.4,-18,1.2,0]],
  actors:[
    actor('ash-vendor','merchant',-24,29,2,'Chủ gánh Hội Tro','ash'),
    actor('lime-vendor','merchant',27,30,-3,'Chủ gánh Hội Vôi','lime'),
    actor('kiln-smith','smith',2,15,-6,'Người vá lò chung','sharedKiln'),
  ],
  findings:[
    portal('forest-stairs',0,66,0,'Bậc xuống Rừng Chuông Mù'),
    rest('city-rest',-3.1,61.1,0,'Đèn Bậc Thành'),
    mark('ash-court','city-faction','choice',0,46,0,'Thề trước Án Cũ','',['ash','lime']),
    mark('fallen-banner','city-banner','interact',-27,4.4,6,'Buộc cờ vào tay người coi kho','ash'),
    mark('debt-ledger','city-debt','merchant',27.6,29,-3,'Mở sổ nợ bằng vật chứng','lime'),
    mark('ridge-writ','city-writ','loot',0,-26,0,'Lệnh qua núi ở chân ngai','cityGeneral'),
    mark('ash-survivor','city-ash-witness','interact',-23.4,3,6,'Dẫn người sống sót ra khỏi kho','cityWrit'),
    mark('public-debts','city-lime-witness','inspect',28.2,7,-2,'Bia ghi người còn mắc nợ','cityWrit'),
    mark('common-table','city-witness','interact',0,18,-6,'Kéo ghế vào bàn chung','cityWrit'),
    portal('red-stairs',-25.6,-1.9,6,'Đường đỏ lên Chùa Treo','ash'),
    portal('white-lift',27,1,-2,'Tời vôi lên Chùa Treo','lime'),
  ],
  fighters:[
    enemy('ash-pikeman','','non',-22,25,2,189,'Lính xỉ bám giáo','ashWard','ash-sentry'),
    enemy('lime-courier','','ran',30.5,16.5,-1.1,176,'Phu cối vôi bán mặt','limeWard','lime-sentry'),
    enemy('faceless-general','city-general','husk',0,-21,0,624,'Đại Tướng Vô Diện','cityTrial','city-lord'),
  ],
  arrivals:{'Bậc Thành':at(0,62,0),'Cổng Hội Tro':at(-24,1.8,6,0),'Giếng Hội Vôi':at(26.2,5,-2,0)},
});

const peak=region(PEAK,{
  bounds:bounds(-49,44,-40,69),
  description:'Nhìn thấy dây buộc trời trước khi thấy chùa. Bậc đến cao hay thấp tùy tay gió.',
  rooms:[
    room('approach',-29,55,-1,6.9,'Chùa Treo','terrace'),
    room('monastery',-19,36,1,7.4,'Sân Mõ Gió','temple'),
    room('rim',-25,16,10,6.35,'Bậc Neo Trời','snow'),
    room('pilgrim',9,48,-3,7.25,'Hốc Người Gánh Mây','moon-rock'),
    room('refuge',23,27,4,7.5,'Am Lưng Gió','temple','tether'),
    room('dragon',0,-8,16,10.4,'Miệng Trời Đứt','snow','tether'),
    room('spring',29,-26,9,7.5,'Bậc Nước Chùa Treo','spring','water'),
    room('hidden',-38,32,-4.5,6.4,'Hang Rễ Chùa Treo','cave','roots'),
  ],
  routes:[
    road('climbing-walk',2.55,'terrace',[[-29,55,-1],[-26,49,-1],[-23,43,.2],[-19,36,1]]),
    road('west-ledge',2.18,'terrace',[[-19,36,1],[-23,33,1],[-32,26,4],[-29,20,9],[-25,16,10]]),
    road('cloud-trail',2.15,'snow',[[-19,36,1],[-13,36,1],[-8,43,-.6],[-1,48,-3],[9,48,-3]]),
    road('lost-hiker',2.17,'stone',[[9,48,-3],[14,43,-3],[21,37,.5],[22.5,33,4],[23,27,4]],'tether'),
    road('suspension',1.83,'bridge',[[-25,16,10],[-20.1,12,10],[-15,8,11],[-8,2,13],[-3,-2,16],[0,-8,16]],'tether'),
    road('frozen-bypass',2.1,'snow',[[23,27,4],[27,21,4],[26,13,7],[20,3,10],[13,-7,15.8],[0,-8,16]],'refuge'),
    road('sluice-run',2.31,'spring',[[0,-8,16],[7,-14,16],[14,-20,13],[22,-26,9],[29,-26,9]],'water'),
    road('root-turn',2.04,'cave',[[-19,36,1],[-25,36.6,1],[-31.5,42,-3],[-38,39,-4.5],[-38,32,-4.5]],'roots'),
  ],
  props:[
    prop('peak-temple','sky-temple',-19,35.7,1,0,'',1.02),
    prop('peak-sun-frame','sky-temple',23,26.4,4,.5,'tether',.56),
    prop('peak-chain-w','dragon-chain',-5.3,-7.3,16,1.57,'tether'),
    prop('peak-chain-e','dragon-chain',5.3,-8,16,1.57,'tether'),
    prop('peak-root-altar','name-wall',-39.3,31.5,-4.5,.9,'roots',.56),
    prop('peak-sluice','ember-shrine',4,-13,16,0,'tether',.73),
  ],
  solids:[[-33,56.4,1.18,-1],[-25,55.2,1.05,-1],[-26.5,19.2,.76,10],
    [-15.7,37.2,.56,1],[-5.3,-7.3,1.12,16],[5.3,-8,1.12,16],[-35,31.8,.92,-4.5]],
  actors:[
    actor('lost-pilgrim','soldier',10.1,49.2,-3,'Người gánh mây','stillLost'),
    actor('pilgrim-vendor','merchant',25,26,4,'Chủ am giữ dây','refuge',1.8),
  ],
  findings:[
    portal('red-pylon',-31,58,-1,'Dây đỏ về Cổng Hội Tro','ash'),
    portal('white-pylon',-26.5,58,-1,'Dây vôi về Giếng Hội Vôi','lime'),
    rest('peak-rest',-29,52.35,-1,'Đèn Chùa Treo'),
    mark('sky-tethers','peak-tethers','interact',-24.5,16.3,10,'Neo đầu cầu vào cọc gió'),
    mark('spring-sluice','peak-water','interact',1.2,-13.9,16,'Kéo cửa nước trên chùa','dragonDown'),
    mark('cloud-refuge','peak-pilgrim','interact',23.7,26.45,4,'Đón người gánh mây vào am','tether'),
    rest('refuge-rest',22.1,29,4,'Đèn am Lưng Gió','refuge'),
    portal('root-stair',-39,29.1,-4.5,'Bậc rễ xuống địa cung','roots'),
    portal('spring-path',31.3,-27.8,9,'Lối thác xuống Biển Gương','water'),
  ],
  fighters:[
    enemy('spindle-guard','','non',-25.1,18.5,10,224,'Sư nón cối trong gió','','peak-sentry'),
    enemy('cloud-raker','','ran',7.6,47.4,-3,193,'Quỷ treo dây qua vực','','peak-sentry'),
    enemy('chained-dragon','peak-dragon','undertow',0,-8,16,799,'Long Vương Bị Xiềng','tether','dragon-lord'),
  ],
  arrivals:{'Chùa Treo':at(-29,54.5,-1),'Bậc Nước Chùa Treo':at(28,-25.5,9,0),
    'Hang Rễ Chùa Treo':at(-37.4,32,-4.5,0)},
});

const sea=region(SEA,{
  bounds:bounds(-57,52,-39,73),
  description:'Biển nằm phía trên một mặt trời đã chìm. Đèn càng gần nước, bóng của nó càng cao.',
  rooms:[
    room('strand',19,58,0,8.2,'Bến Dưới Trời','beach'),
    room('rafts',38,46,1,7.55,'Bãi Ghế Trôi','rafts'),
    room('vestibule',8,29,-4,8.4,'Cổng Gương Ngập','submerged'),
    room('mirror',-15,5,-8,9.75,'Cầu Cảng Phản Chiếu','submerged'),
    room('wreck',0,-21,4,9.1,'Tàu Không Buồm','ship','mirrorDown'),
    room('headstone',-40,11,-9,5.32,'Bia Không Chữ','cave','sky'),
    room('cut',29,-8,1,7.2,'Vòm Cống Lộ Đáy','cobble','sky'),
    room('nightdouble',-32,-14,-6.5,5.6,'Gương Mù','submerged','ngMirror'),
  ],
  routes:[
    road('diving-road',2.64,'submerged',[[19,58,0],[15,50,0],[12,43,-1],[9,36,-4],[8,29,-4]]),
    road('low-ruins',2.66,'submerged',[[8,29,-4],[3,25,-4],[-4,18,-6],[-12,13,-7.5],[-15,5,-8]]),
    road('raft-chain',2.29,'rafts',[[19,58,0],[24,56,0],[30,53,.3],[34,48,1],[38,46,1]]),
    road('ferry-wake',2.23,'submerged',[[38,46,1],[34,38,1],[28,31,-1],[15,27,-4],[8,29,-4]]),
    road('hull-steps',2.41,'terrace',[[-15,5,-8],[-15,-3,-8],[-12,-10,-5],[-6,-16,0],[0,-21,4]],'mirrorDown'),
    road('sunken-causeway',2.11,'cobble',[[-15,5,-8],[-24,10,-8.6],[-32,11,-9],[-40,11,-9]],'sky'),
    road('afloat',2.36,'rafts',[[0,-21,4],[8,-20,4],[16,-14,2.1],[20,-9,1],[29,-8,1]],'sky'),
    road('pale-shore',2.41,'rafts',[[29,-8,1],[37,2,1.2],[43,15,1.5],[43,29,1],[38,46,1]],'sky'),
    road('drift-under',1.97,'submerged',[[-15,5,-8],[-22,1,-8],[-27,-5,-7],[-32,-14,-6.5]],'ngMirror'),
  ],
  props:[
    prop('sea-submerged-gate','mirror-roof',8,29,-4,0),
    prop('sea-floor-double','mirror-portal',-15,5,-8,0),
    prop('sea-wreck','ghost-ship',0,-21,2.9,0,'mirrorDown',1.08),
    prop('sea-inscription','name-wall',-40,9,-9,.71,'sky',.72),
    prop('sea-dam-portal','mirror-portal',31,-9.8,1,1.1,'sky',.76),
  ],
  solids:[[22,62,1.05,0],[14.5,60,1.1,0],[13.1,31,1.4,-4],[4.3,29.4,1.12,-4],
    [-19.1,1.5,1.1,-8],[-10.1,6.6,1.22,-8],[33,48.8,1.21,1],
    [-40,9,.8,-9],[31,-9.8,.86,1],[-.2,-24,1.0,4]],
  actors:[actor('shipwright','merchant',5,-20,4,'Chủ tàu vá bóng','mirrorDown',-.8)],
  findings:[
    portal('rope-ladder',19.5,62,0,'Thang dây về Chùa Treo'),
    rest('sea-rest',15.4,57.1,0,'Đèn Bến Dưới Trời'),
    rest('raft-rest',39.4,47,1,'Đèn trên ghế trôi'),
    mark('star-map','sea-sky','interact',.6,-21.45,4,'Đặt đường sao trong khoang tàu','mirrorDown'),
    mark('unbroken-lotus','sea-glass','loot',-15,-.1,-8,'Gỡ cánh sen khỏi cửa sổ chìm','mirrorDown'),
    mark('blank-headstone','sea-stone','inspect',-40,11,-9,'Chạm bia không chữ','sky'),
    portal('drained-canal',31.5,-8.1,1,'Cống đá về Bến Đèn','sky'),
    portal('star-stairs',-6,-23,4,'Thềm sao lên Nguyệt Đài','sky'),
  ],
  fighters:[
    enemy('reef-pole','','spirit',7.9,33.3,-4,157,'Kẻ lặn không thở','','sea-sinker'),
    enemy('seat-mourner','','ran',39.4,42.5,1,188,'Người ngồi ghế trôi','','sea-sinker'),
    enemy('still-water-double','sea-reflection','ran',-15,5,-8,707,'Bản Sao Sau Mặt Gương','','sea-double'),
    enemy('double-without-lantern','ng-sky-duel','ran',-32,-14,-6.5,981,'Bản Sao Không Đèn','ngMirror','ng-double'),
  ],
  arrivals:{'Bến Dưới Trời':at(19,58,0),'Tàu Không Buồm':at(0,-18,4,0),'Bia Không Chữ':at(-38.3,11.6,-9)},
});

const deep=region(DEEP,{
  bounds:bounds(-48,41,-37,59),
  description:'Những ngọn đèn soi vào vách, không soi người qua đường. Dưới đá có ai đang xóa một hàng tên.',
  rooms:[
    room('wellmouth',-18,45,-14,6.95,'Giếng Không Đáy','undercrypt'),
    room('east-tomb',10,34,-18,7.5,'Thư Khố Hóa Thạch','ribstone'),
    room('west-seam',-29,33,-17,6.7,'Hốc Đá Gãy','cave'),
    room('underscript',-12,19,-20,7.98,'Vách Không Chữ','ribstone'),
    room('deep-arena',-7,-13,-25,11,'Đường Qua Tên Vắng','undercrypt','deepLesson'),
    room('roots',-30,7,-18,6.7,'Mặt Trong Cửa Rễ','cave','deepPage'),
  ],
  routes:[
    road('claw-passage',2.14,'cave',[[-18,45,-14],[-24.5,42,-14],[-29,39,-16],[-29,33,-17],[-24,26,-18],[-19,22,-19.8],[-12,19,-20]]),
    road('rib-passage',2.42,'ribstone',[[-18,45,-14],[-13,44,-14],[-3,42,-16],[4,38,-18],[10,34,-18],[5,27,-18],[-3,21,-19.6],[-12,19,-20]]),
    road('silent-road',2.39,'undercrypt',[[-12,19,-20],[-11,12,-20],[-7,7,-23],[-6,0,-25],[-7,-13,-25]],'deepLesson'),
    road('root-shortcut',2.16,'cave',[[-7,-13,-25],[-16,-10,-25],[-23,-5,-23],[-29,0,-18],[-30,7,-18],[-33,13,-18],[-32,22,-17.7],[-29,33,-17]],'deepPage'),
  ],
  props:[
    prop('deep-face','name-wall',-10.5,15.3,-20,.02),
    prop('deep-west-relief','name-wall',-31.2,34,-17,-.7,'',.85),
    prop('deep-mid-altar','buried-altar',9.8,31.4,-18,0),
    prop('deep-roster-pedestal','buried-altar',-8,-18.5,-25,0,'deepLesson'),
    prop('deep-root-gate','name-wall',-31.4,5.2,-18,1.72,'deepPage',.92),
  ],
  solids:[[-20.5,47.8,1.08,-14],[-30.6,35.5,.94,-17],[9.8,31.4,1.14,-18],
    [-10.5,15.3,.96,-20],[-8,-18.5,.91,-25],[-2.75,-11.1,1.17,-25],[-31.4,5.2,1.03,-18]],
  actors:[],
  findings:[
    portal('oar-lintel',-18,47,-14,'Xà mái chèo về Bia Không Chữ'),
    rest('deep-rest',-17.4,43,-14,'Đèn Giếng Không Đáy'),
    mark('unscripted-wall','deep-lesson','inspect',-11.6,16.85,-20,'Lần vết cạo tên trong vách'),
    mark('first-roster','deep-page','loot',-8,-16.8,-25,'Nhấc trang sổ đầu khỏi bàn','deepWarden'),
    mark('root-door','deep-exit','portal',-30,4.8,-18,'Đẩy cửa rễ thông Chùa Treo','deepPage'),
  ],
  fighters:[
    enemy('rib-keeper','','spirit',8.3,34.2,-18,196,'Người ôm xương thư khố','','deep-scribe'),
    enemy('name-raker','','non',-28.5,35,-17,210,'Bóng mang chữ cạo','','deep-scribe'),
    enemy('nameless-warden','deep-warden','husk',-7,-13,-25,831,'Người Gác Không Tên','deepLesson','deep-lord'),
  ],
  arrivals:{'Giếng Không Đáy':at(-18,45,-14),'Mặt Trong Cửa Rễ':at(-29,6.8,-18,0)},
});

const court=region(COURT,{
  bounds:bounds(-56,58,-59,78),
  description:'Mỗi bậc thềm bỏ lại một cái bóng. Tới đỉnh, người cuối chỉ còn một cái tên.',
  rooms:[
    room('foyer',0,63,1,8,'Thềm Không Bóng','obsidian'),
    room('first',0,42,4,8.9,'Trụ Gác Thềm','eclipse'),
    room('west',-22,28,7,7.15,'Tầng Bậc Vỡ','eclipse','courtWard'),
    room('east',26,23,-1,8,'Sân Mặt Sau','obsidian','courtWard'),
    room('second',0,11,10,8.85,'Sân Bóng Đầu Tiên','eclipse','courtWard'),
    room('king',0,-17,16,10.6,'Án Giữ Đinh','obsidian','courtShadow'),
    room('light',-32,-35,17,7.85,'Rãnh Hai Trăng','eclipse','endLight'),
    room('watch',0,-45,20,8.7,'Chỗ Ngồi Không Chủ','eclipse','endWatch'),
    room('release',33,-35,17,8.15,'Đinh Trăng Sau Cùng','obsidian','endRelease'),
  ],
  routes:[
    road('first-ascent',2.55,'eclipse',[[0,63,1],[0,56,1],[0,49,4],[0,42,4]]),
    road('broken-stair',2.11,'obsidian',[[0,42,4],[-7,40,4],[-15,34,6],[-22,28,7],[-22,21,7],[-13,14,9.9],[0,11,10]],'courtWard'),
    road('flank-galleries',2.29,'stone',[[0,42,4],[7,41,4],[17,37,1],[26,32,-1],[26,23,-1],[24,17,.9],[17,13,4.2],[8,11,10],[0,11,10]],'courtWard'),
    road('third-stair',2.49,'eclipse',[[0,11,10],[0,4,10],[.7,-1,12.5],[0,-9,16],[0,-17,16]],'courtShadow'),
    road('lighter-branch',2.19,'eclipse',[[0,-17,16],[-8,-19,16],[-19,-25,17],[-32,-35,17]],'endLight'),
    road('chair-branch',2.19,'eclipse',[[0,-17,16],[0,-25,16],[0,-33,19],[0,-45,20]],'endWatch'),
    road('nail-branch',2.22,'obsidian',[[0,-17,16],[8,-19,16],[21,-27,17],[33,-35,17]],'endRelease'),
  ],
  props:[
    prop('court-foyer-gate','eclipse-gate',0,55,1),
    prop('court-shadow-gate','eclipse-gate',0,17.5,10,0,'courtWard',.79),
    prop('court-throne','eclipse-throne',0,-21,16,0,'courtShadow',1.13),
    prop('court-two-moon-gate','eclipse-gate',-18,-24.4,17,1.0,'endLight',.82),
    prop('court-empty-throne','eclipse-throne',0,-49,20,0,'endWatch',.7),
    prop('court-nail','name-wall',34.5,-38.2,17,.5,'endRelease',1.02),
  ],
  solids:[[-4.9,65.2,1.14,1],[5.2,63.7,1.2,1],[-23.5,31.2,.98,7],[26.5,26,1.22,-1],
    [4,9.15,.85,10],[-4,12.8,1.04,10],[0,-21,1.0,16],[-7.9,-17,1.04,16],[7.3,-15,1.08,16],
    [34.5,-38.2,1.09,17],[0,-49,1.16,20]],
  actors:[actor('sen-court','sen',-34.5,-34.9,17,'Sen bên rãnh hai trăng','endLight',2)],
  findings:[
    portal('low-pavilion',0,66,1,'Thềm thấp về Tàu Không Buồm'),
    rest('court-rest',-2.75,62.2,1,'Đèn Thềm Không Bóng'),
    rest('court-shadow-rest',25.7,24.1,-1,'Đèn núp sau sân','courtWard'),
    mark('two-moon-channel','end-light','interact',-32,-37.5,17,'Cùng Sen thắp lửa ở rãnh hai trăng','endLight'),
    mark('last-nail','end-release','interact',33,-36,17,'Đọc tên người chết trước đinh cuối','endRelease'),
    mark('empty-seat','end-watch','interact',0,-47,20,'Đặt tay giữ đèn ở án trống','endWatch'),
  ],
  fighters:[
    enemy('stair-warden','court-ward','non',0,42,4,656,'Người Gác Bậc Gãy','','court-ward'),
    enemy('first-shadow','court-shadow','ran',0,11,10,802,'Chiếc Bóng Đầu Tiên','courtWard','court-shadow'),
    enemy('nail-king','court-king','undertow',0,-17,16,1080,'Người Giữ Đinh','courtShadow','court-king'),
  ],
  arrivals:{'Thềm Không Bóng':at(0,63,1)},
});

export const LATE_REGIONS=freezeTree({[CITY]:city,[PEAK]:peak,[SEA]:sea,[DEEP]:deep,[COURT]:court});
export const LATE_LOWER_MARKERS=freezeTree({
  [DAM]:{
    findings:[
      portal('canal-well',5.1,69.1,0,'Mở vòm cống qua Biển Gương','sky'),
      mark('journal-bench','ng-plus','confirm',-4.9,69.7,0,'Ghế Ghi Sổ','ended',['confirm']),
      mark('ben-den-vigil','dam-vigil','interact',-4.4,65.4,0,'Cùng dân bến giữ lửa','damVigil'),
    ],
    fighters:[
      enemy('ford-curse','dam-ford-mourner','spirit',-2.8,61.8,0,106,'Tiếng oan ở Bến Đèn','damHaunt','ford-curse'),
      enemy('mirror-curse','dam-field-mourner','ran',24,46.5,0,155,'Vong Gõ Mõ bên Ruộng Gương','damHaunt','mirror-curse'),
      enemy('sen-memory','dam-memory','undertow',0,-.8,0,538,'Sen Trong Ký Ức','senMemory','sen-memory'),
    ], arrivals:{'Bến Đèn':{...at(5.4,67.1,0,0),realm:'surface'},
      'Giếng Triều':{...at(-48.35,-50.6,0,2.4),realm:'crypt'}},
  },
  [FOREST]:{
    findings:[portal('ash-road',2.1,-16.6,0,'Đường mòn lên Kinh Thành Tro','forestRite')],
    fighters:[], arrivals:{'Đình Rỗng':at(2.1,-14.4,0,0),'Bến Tro':at(0,72,0)},
  },
});

const owns=(o,id)=>!!o&&Object.hasOwn(o,id);
const found=(w,id)=>owns(w?.facts,id);
const faction=w=>w?.facts['city-faction']||'';
const proofOf=new WeakMap(), cacheScene=new WeakMap();
const hasRegion=id=>owns(LATE_REGIONS,id)||owns(LATE_LOWER_MARKERS,id);
const completedMap=regionId=>LATE_REGIONS[regionId]||LATE_LOWER_MARKERS[regionId];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp01=n=>Math.max(0,Math.min(1,n));

const checks={
  ash:w=>faction(w)==='ash',lime:w=>faction(w)==='lime',
  ashWard:w=>faction(w)==='ash'||found(w,'city-writ'),
  limeWard:w=>faction(w)==='lime'||found(w,'city-writ'),
  ashTrial:w=>(faction(w)==='ash'&&found(w,'city-banner'))||found(w,'city-writ'),
  limeTrial:w=>(faction(w)==='lime'&&found(w,'city-debt'))||found(w,'city-writ'),
  cityTrial:w=>found(w,'city-banner')||found(w,'city-debt'),
  cityGeneral:w=>found(w,'city-general'),
  cityWrit:w=>found(w,'city-writ'),sharedKiln:w=>found(w,'city-witness'),
  tether:w=>found(w,'peak-tethers'),
  dragonDown:w=>found(w,'peak-dragon'),water:w=>found(w,'peak-water'),
  refuge:w=>found(w,'peak-pilgrim'),stillLost:w=>!found(w,'peak-pilgrim'),
  roots:w=>found(w,'deep-exit'),
  mirrorDown:w=>found(w,'sea-reflection'),sky:w=>found(w,'sea-sky'),
  ngMirror:w=>w.cycle>1&&found(w,'sea-reflection'),
  deepLesson:w=>found(w,'deep-lesson'),deepWarden:w=>found(w,'deep-warden'),deepPage:w=>found(w,'deep-page'),
  courtWard:w=>found(w,'court-ward'),courtShadow:w=>found(w,'court-shadow'),
  endLight:w=>found(w,'court-king')&&found(w,'dam-memory')&&found(w,'city-witness')&&w.facts['dam-vow']==='return',
  endRelease:w=>found(w,'court-king')&&found(w,'deep-page')&&found(w,'dam-vigil')&&w.facts['forest-mask']==='shatter',
  endWatch:w=>found(w,'court-king'),ended:w=>!!w.ending,
  forestRite:w=>found(w,'forest-rite'),
  damHaunt:w=>w.facts['forest-mask']==='shatter'&&!found(w,'dam-vigil'),
  damVigil:w=>found(w,'dam-ford-mourner')&&found(w,'dam-field-mourner')&&!found(w,'dam-vigil'),
  senMemory:w=>found(w,'sea-glass')&&found(w,'dam-sen')&&!found(w,'dam-memory'),
};
function allowed(item,w) {
  if(!item.needs)return true;
  return owns(checks,item.needs)&&checks[item.needs](w);
}
const localIds=(d,s)=>d?.fighters?.filter(e=>!e.event&&Array.isArray(s?.fallen)&&s.fallen.includes(e.id)).map(e=>e.id)??[];
function model(chronicle,state,saved={}) {
  if(!hasRegion(state?.region))return null;
  const log=chronicle?.pack?.(state);
  // A plain copy of public chronicle state is not trusted. Caller supplies the
  // exact immutable snapshot returned by begin/record/restore.
  if(!log||log.run!==state.run||!Array.isArray(log.receipts))return null;
  const facts=Object.create(null);
  for(const r of log.receipts) {
    if(r.cycle===state.cycle&&!['cross','temper','ng-plus'].includes(r.event))facts[r.event]=r.value;
  }
  const layout=completedMap(state.region);
  const base={version:1,region:state.region,arrival:state.arrival,ending:state.ending,
    cycle:state.cycle,faction:facts['city-faction']||'',facts:freezeTree(facts),flags:state.world,
    checkpoint:'',fallen:[]};
  if(saved?.version===1&&saved.region===state.region&&saved.cycle===state.cycle){
    const rest=layout.findings.find(a=>a.kind==='rest'&&a.id===saved.checkpoint&&allowed(a,base));
    if(rest)base.checkpoint=rest.id;
    base.fallen=localIds(layout,saved);
  }
  const w=freezeTree(base);
  proofOf.set(w,{chronicle,state,routes:chronicle.routes(state)||[]});
  return w;
}
export function createLateWorld(chronicle,state,saved) {return model(chronicle,state,saved)}
export function lateSave(w) {
  if(!proofOf.has(w))return null;
  const {version,region,cycle,checkpoint,fallen}=w;
  return {version,region,cycle,checkpoint,fallen:[...fallen]};
}

const authoredGeometry=new WeakMap();
function geometry(layout) {
  if(authoredGeometry.has(layout))return authoredGeometry.get(layout);
  const result=new Map(layout.routes.map(route=>{
    const parts=route.points.slice(1).map(([bx,bz,by],i)=>{
      const [x,z,y]=route.points[i],dx=bx-x,dz=bz-z;
      return freezeTree({x,z,y,dx,dz,dy:by-y,inv:1/(dx*dx+dz*dz)});
    });
    return [route,parts];
  }));
  authoredGeometry.set(layout,result);return result;
}
function remaining(item,w) {return allowed(item,w)&&(!item.event||!found(w,item.event))}
function portalList(markers,w) {
  const {routes}=proofOf.get(w);
  const results=[];
  for(const p of markers)for(const r of routes) {
    if(r.port!==p.id)continue;
    results.push({...p,kind:'portal',event:'',route:r.route,to:r.to,arrival:r.arrival,
      open:r.open,missing:r.missing,hiddenOnMap:r.route==='sea-deep'||r.route==='peak-deep'||r.route==='deep-peak'});
  }
  return results;
}
// Lower region portals/fighters are an overlay only. Host keeps native
// collision, checkpoint, loot and rendering in Đầm Vọng / Rừng Chuông Mù.
export function lateLowerScene(w) {
  if(!proofOf.has(w)||!owns(LATE_LOWER_MARKERS,w.region))return null;
  const d=LATE_LOWER_MARKERS[w.region],path=d.findings.filter(x=>allowed(x,w));
  const portals=portalList(path,w);
  const findings=path.filter(x=>x.kind!=='portal');
  return freezeTree({region:w.region,arrivals:d.arrivals,actors:[],findings,fighters:d.fighters.filter(x=>remaining(x,w)),
    markers:[...findings,...portals],portals});
}
export function lateScene(w) {
  if(!proofOf.has(w)||!owns(LATE_REGIONS,w.region))return null;
  if(cacheScene.has(w))return cacheScene.get(w);
  const d=LATE_REGIONS[w.region],isActive=item=>allowed(item,w),g=geometry(d);
  const rooms=d.rooms.filter(isActive),routes=d.routes.filter(isActive);
  const props=d.props.filter(isActive),actors=d.actors.filter(isActive);
  const active=d.findings.filter(isActive);
  const portals=portalList(active,w),portalIds=new Set(portals.map(x=>x.id));
  const findings=active.filter(x=>remaining(x,w)&&(x.kind!=='portal'||x.event)&&!portalIds.has(x.id))
    .map(x=>x.id==='blank-headstone'?{...x,hiddenOnMap:true}:x);
  const fighters=d.fighters.filter(x=>remaining(x,w)&&!w.fallen.includes(x.id));
  const scene=freezeTree({id:w.region,name:d.name,description:d.description,bounds:d.bounds,
    rooms,routes,props,actors,findings,fighters,portals,solids:d.solids,
    markers:[...actors,...findings,...portals],arrivals:d.arrivals,arrival:w.arrival,
    ramps:routes.map(route=>({w:route.w,parts:g.get(route)}))});
  cacheScene.set(w,scene);return scene;
}

// Horizontal footprints with an authored continuous-height ramp along each
// road. When pads and ramps overlap, blend by penetration so seams are not
// invisible vertical walls. More than 1.55 m of unsupported height difference
// per sweep never counts as a walk.
function floor(x,z,s) {
  if(!s||!Number.isFinite(x)||!Number.isFinite(z))return null;
  let best=Infinity,preferred=0;
  const overlaps=[];
  for(const a of s.rooms) {
    const gap=Math.hypot(x-a.x,z-a.z)-a.r;
    if(gap<best){best=gap;preferred=a.y}
    if(gap<0)overlaps.push([gap,a.y]);
  }
  for(const r of s.ramps) {
    let closest=Infinity,y=0;
    for(const a of r.parts) {
      const u=x-a.x,v=z-a.z,t=clamp01((u*a.dx+v*a.dz)*a.inv);
      const d=(u-t*a.dx)**2+(v-t*a.dz)**2;
      if(d<closest){closest=d;y=a.y+t*a.dy}
    }
    const gap=Math.sqrt(closest)-r.w;
    if(gap<best){best=gap;preferred=y}
    if(gap<0)overlaps.push([gap,y]);
  }
  if(best>=0)return {depth:best,y:preferred};
  let sum=0,total=0;
  for(const [d,y] of overlaps){
    // Weight tends to zero smoothly at each footprint edge. The layout
    // intentionally has no vertically stacked decks at the same x,z.
    const n=d*d;
    total+=n;sum+=n*y;
  }
  return {depth:best,y:total?sum/total:preferred};
}
const clearOf=(x,z,f,scene)=>!!f&&f.depth<=-.24&&
  !scene.solids.some(([u,v,r,y])=>Math.abs(y-f.y)<1.45&&Math.hypot(u-x,v-z)<r+.28);
export const lateLand=(x,z,w)=>floor(x,z,lateScene(w))?.depth??Infinity;
export const lateHeightAt=(x,z,w)=>floor(x,z,lateScene(w))?.y??0;
export function lateWalk(x,z,w) {
  const scene=lateScene(w);
  return clearOf(x,z,floor(x,z,scene),scene);
}
function across(x,z,dx,dz,scene) {
  const span=Math.hypot(dx,dz),n=Math.ceil(span/.12);
  let f=floor(x,z,scene),y=f?.y??0;
  if(!clearOf(x,z,f,scene))return false;
  for(let i=1;i<=n;i++) {
    const u=x+dx*i/n,v=z+dz*i/n;
    f=floor(u,v,scene);
    if(!clearOf(u,v,f,scene)||Math.abs(y-f.y)>1.55)return false;
    y=f.y;
  }
  return true;
}
export function moveLate(p,dx,dz,w) {
  const scene=lateScene(w), span=Math.hypot(dx,dz);
  if(!p||!scene||!Number.isFinite(span)||span>200||span===0||!lateWalk(p.x,p.z,w))return false;
  const n=Math.ceil(span/.27),ax=dx/n,az=dz/n,sx=p.x,sz=p.z;
  for(let i=0;i<n;i++) {
    if(across(p.x,p.z,ax,az,scene)){p.x+=ax;p.z+=az;continue}
    let moved=false;
    if(ax&&across(p.x,p.z,ax,0,scene)){p.x+=ax;moved=true}
    if(az&&across(p.x,p.z,0,az,scene)){p.z+=az;moved=true}
    if(!moved)break;
  }
  if(p.x===sx&&p.z===sz)return false;
  p.y=lateHeightAt(p.x,p.z,w);
  return true;
}
export function lateRoomAt(p,w) {
  const scene=lateScene(w);
  if(!scene||!Number.isFinite(p?.x)||!Number.isFinite(p?.z))return null;
  let best=null,score=Infinity;
  for(const a of scene.rooms){
    const d=dist(p,a)-a.r;
    if(d<score){best=a;score=d}
  }
  return best;
}
export function lateSpawn(w,{rest=false}={}) {
  if(!proofOf.has(w))return null;
  const d=completedMap(w.region);
  const lamp=rest&&d.findings.find(x=>x.id===w.checkpoint&&x.kind==='rest'&&allowed(x,w));
  const spawn=lamp?at(lamp.x,lamp.z,lamp.y):
    d.arrivals[w.arrival]||(!w.arrival?Object.values(d.arrivals)[0]:null);
  return spawn?{...spawn,region:w.region}:null;
}
const result=(w,intent,item,extra={})=>{
  const src=proofOf.get(w),p=src.chronicle.proposal(src.state,intent);
  if(!p.ok)return {ok:false,reason:p.code,missing:p.missing||[],subject:item.id};
  return {ok:true,intent,subject:item.id,kind:p.expected.kind,at:at(item.x,item.z,item.y),
    sceneId:w.region,name:item.name,...extra};
};
const no=(reason,extra={})=>({ok:false,reason,...extra});
const distOk=(p,item,w,r=2.61)=>{
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z)||dist(p,item)>r||
      (p.region && p.region!==w.region))return false;
  const scene=lateScene(w);
  if(!scene)return !!lateLowerScene(w);
  return across(p.x,p.z,item.x-p.x,item.z-p.z,scene);
};
export function nearestLate(p,w) {
  if(!Number.isFinite(p?.x)||!Number.isFinite(p?.z))return null;
  const items=(lateScene(w)||lateLowerScene(w))?.markers||[];
  let target=null,range=2.61;
  for(const i of items){
    const gap=dist(p,i);
    if(gap<range&&distOk(p,i,w,range)){target=i;range=gap}
  }
  return target;
}
const LABELS=freezeTree({ash:'Treo cờ Hội Tro',lime:'Treo dấu Hội Vôi',confirm:'Mở lượt mới riêng, giữ lượt này'});
export function lateIntent(w,p,id,value='',engaged=false) {
  const scene=lateScene(w)||lateLowerScene(w);
  const item=scene?.markers.find(a=>a.id===id);
  if(!item||!distOk(p,item,w))return no('too-far-or-hidden');
  if(engaged)return no('engaged');
  if(item.route){
    if(value&&value!==item.route)return no('wrong-crossing');
    if(!item.open)return no('route-locked',{missing:item.missing,subject:id});
    return result(w,{event:'cross',value:item.route},item,{to:item.to,arrival:item.arrival,route:item.route});
  }
  if(!item.event){
    if(value)return no('choice');
    const {chronicle,state}=proofOf.get(w);
    const next= item.kind==='rest'?model(chronicle,state,{...lateSave(w),checkpoint:id}):w;
    return {ok:true,intent:null,subject:id,kind:item.kind,state:next,at:at(item.x,item.z,item.y),
      sceneId:w.region,name:item.name};
  }
  if(item.values.length&&!value){
    return no('choice-needed',{subject:id,name:item.name,at:at(item.x,item.z,item.y),
      options:item.values.map(id=>({id,label:LABELS[id]||id}))});
  }
  if(item.event==='ng-plus'){
    if(value!=='confirm')return no('choice');
    return result(w,{event:'ng-plus',value:''},item,{requiresNewSave:true});
  }
  return result(w,{event:item.event,value},item);
}
export function lateDefeat(w,p,foe) {
  const f=(lateScene(w)||lateLowerScene(w))?.fighters.find(e=>e.id===foe?.id);
  if(!f||foe.hp!==0||!p||!Number.isFinite(foe.x)||!Number.isFinite(foe.z)||
      !Number.isFinite(p.x)||!Number.isFinite(p.z)||(foe.region&&foe.region!==w.region)||
      (p.region&&p.region!==w.region)||dist(f,foe)>14.5||dist(p,foe)>9.9)return no('stale-fight');
  const scene=lateScene(w);
  if(scene&&(!lateWalk(foe.x,foe.z,w)||!lateWalk(p.x,p.z,w)||
      Math.abs(lateHeightAt(foe.x,foe.z,w)-lateHeightAt(p.x,p.z,w))>2.75))return no('stale-fight');
  if(f.event)return result(w,{event:f.event,value:''},f,{enemy:{x:foe.x,z:foe.z}});
  const {chronicle,state}=proofOf.get(w),save=lateSave(w);
  const next=model(chronicle,state,{...save,fallen:[...save.fallen,f.id]});
  return {ok:true,intent:null,state:next,subject:f.id,kind:'faint',
    at:at(foe.x,foe.z,lateHeightAt(foe.x,foe.z,w)),sceneId:w.region,name:f.name};
}
export function lateActive(item,w) {return !!w&&allowed(item,w)}
export const lateRegionIds=Object.freeze(Object.keys(LATE_REGIONS));
