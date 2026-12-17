// Named encounters after Đầm Vọng. A new fight must alter the read, not
// merely the HP number: reach, tracking, cadence and counterplay differ.
const m=(name,shape,reach,wind,power,rest,options={})=>Object.freeze({name,shape,reach,wind,power,rest,...options});
export const LATE_MOVES=Object.freeze({
 gatePike:m('Giáo án đỏ','lane',10.3,1.02,35,1.19,{half:1.21}),
 kilnTurn:m('Lò vôi trở mặt','arc',5.4,1.11,39,.78,{span:1.54}),
 kilnFall:m('Gạch lò trút xuống','spot',3.36,1.25,43,1.53,{red:true,slow:[1.8,.22]}),
 march:m('Bước qua lệnh cấm','lane',12.45,1.07,38,.34,{half:2.07,red:true,follow:'kilnTurn',glide:4.65}),
 chainW:m('Quét xiềng ngang vực','arc',7.4,1.28,41,1.39,{span:2.23}),
 chainDraw:m('Xiềng cuốn chân','ring',9.7,1.22,47,1.78,{inner:3.78,red:true,slow:[2.43,.28]}),
 dragonBreath:m('Hơi sương buốt','lane',14.4,1.14,44,1.34,{half:2.41,red:true,slow:[3.62,.29]}),
 anchor:m('Đứt đầu neo','spot',4.13,1.06,49,.52,{red:true,follow:'chainW'}),
 shadeSword:m('Bản sao nối ba nhát','arc',4.9,.87,28,.28,{span:1.83,follow:'shadePin'}),
 shadePin:m('Lưỡi trăng soi ngược','arc',5.0,.69,32,1.26,{span:1.54}),
 shadeSpear:m('Đầu giáo đi trước bóng','lane',12.1,.99,35,1.35,{half:1.22}),
 shadeBell:m('Tiếng gương khép vòng','ring',8.92,1.12,38,1.53,{inner:2.65,red:true}),
 shadeStep:m('Chân thứ hai trong gương','spot',3.81,.94,37,1.23,{red:true}),
 shadeSilent:m('Khoảng gương không đèn','circle',6.24,1.23,50,1.59,{red:true}),
 chancery:m('Vạch một nét tên','arc',5.41,.89,32,1.23,{span:1.42}),
 erase:m('Gạch tên dưới chân','spot',3.9,1.16,46,.44,{red:true,follow:'chancery',slow:[2.62,.38]}),
 muteHall:m('Thư khố khép miệng','lane',12.65,1.18,47,1.50,{half:1.74,red:true}),
 receipts:m('Dội sổ qua tường','ring',10.44,1.43,51,1.89,{inner:2.39,red:true}),
 stairGlaive:m('Bẻ bậc thềm','arc',5.15,.95,36,.91,{span:1.67}),
 stairHole:m('Ba bậc rơi','lane',10.56,1.14,45,1.34,{half:1.83,red:true}),
 stairCrest:m('Nhấc khiên đỡ bậc','circle',5.0,1.06,42,1.41,{red:true}),
 shadowEdge:m('Lưỡi bóng đầu tiên','arc',4.9,.76,38,.33,{span:1.86,follow:'shadowFoot'}),
 shadowFoot:m('Đứt bóng sau lưng','spot',3.45,.93,44,1.39,{red:true}),
 shadowThread:m('Vệt đen chạy ngược','lane',12.63,.94,41,1.38,{half:1.44,red:true,glide:6.17}),
 nailStroke:m('Búa giữ đêm','arc',6.33,1.06,45,1.18,{span:2.19}),
 nailSigh:m('Đinh nứt dưới chân','spot',4.24,1.18,48,.33,{red:true,follow:'nailStroke',slow:[1.62,.27]}),
 nailLoss:m('Mất một chân trời','ring',10.86,1.38,56,1.95,{inner:3.52,red:true}),
 nailNight:m('Đinh kéo bóng xuống','lane',14.1,1.05,49,.32,{half:2.27,red:true,follow:'nailSigh'}),
 memoryPetal:m('Mắt sen dưới nước','arc',5.38,.89,24,1.32,{span:1.97}),
 memoryBud:m('Khép nụ cuối mùa','ring',7.43,1.12,34,1.49,{inner:2.77,red:true}),
 memoryRain:m('Mưa lặng trên cánh','spot',3.45,1.10,32,1.52,{red:true})
});
const pattern=(movelist,thresh,pace,leash,engage,opening)=>Object.freeze({movelist,thresh,pace,leash,engage,opening});
export const LATE_ENCOUNTERS=Object.freeze({
 'city-lord':pattern([['gatePike','kilnTurn','march'],['kilnFall','march','kilnTurn','gatePike']],[.58],2.56,11.8,10.45,['kilnFall']),
 'dragon-lord':pattern([['chainW','dragonBreath','chainDraw'],['anchor','dragonBreath','chainDraw','chainW']],[.56],2.84,12.9,13.8,['anchor']),
 'sea-double':pattern([['shadeSword','shadeStep','shadeSpear'],['shadeSilent','shadeStep','shadeSword','shadeBell']],[.53],3.75,12.6,11.25,['shadeBell']),
 'ng-double':pattern([['shadeStep','shadeSpear','shadeSword'],['shadeSilent','shadeBell','shadeStep','shadeSpear']],[.64],4.12,13.6,13.25,['shadeSilent']),
 'deep-lord':pattern([['chancery','erase','muteHall'],['receipts','erase','muteHall','chancery']],[.49],3.17,12.7,12.0,['receipts']),
 'court-ward':pattern([['stairGlaive','stairHole','stairGlaive'],['stairCrest','stairHole','stairGlaive']],[.58],2.51,13,12.7,['stairCrest']),
 'court-shadow':pattern([['shadowEdge','shadowThread','shadowFoot'],['shadowThread','shadowEdge','shadowFoot']],[.56],4.09,13,13.25,['shadowThread']),
 'court-king':pattern([['nailStroke','nailSigh','nailStroke'],['nailNight','nailStroke','nailSigh','nailLoss'],['nailLoss','nailNight','nailSigh','nailStroke']],[.61,.27],3.1,13.7,13.8,['nailNight','nailLoss']),
 'sen-memory':pattern([['memoryPetal','memoryRain'],['memoryBud','memoryPetal','memoryRain']],[.54],3.12,11.7,10.75,['memoryBud'])
});
export function lateMove(e,world,rpg){
 const info=LATE_ENCOUNTERS[e.role];
 if(!info)return ['wild','knock','scarf'][e.kind==='non'?1:e.kind==='ran'?2:0];
 const choices=info.movelist[e.phase-1]??info.movelist[0],i=e.seq%choices.length;
 if(e.role==='sea-double'||e.role==='ng-double'){
  if(i%2===0&&e.phase===1||i===2){
   const family=rpg?.weapon?.family;
   return family==='spear'||family==='chain'?'shadeSpear':family==='bell'||family==='fan'?'shadeBell':family==='dagger'?'shadeStep':'shadeSword';
  }
 }
 if(e.role==='city-lord'&&i===0&&e.phase===1&&world?.faction==='lime')return 'kilnTurn';
 return choices[i];
}
export function isSignalRed(id){return Boolean(LATE_MOVES[id]?.red)}
