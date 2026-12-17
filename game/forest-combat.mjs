// Rừng Chuông Mù named encounters. Same player verbs, different reads. All
// tells go through the same procedural stencil + audio timing as Chương I.
export const FOREST_MOVES=Object.freeze({
 hush:{name:'Nén hơi',shape:'arc',reach:4.32,span:1.33,wind:.84,power:24,rest:1.09},
 pursuer:{name:'Cắt gió qua lưng',shape:'lane',reach:8.6,half:1.42,wind:.98,power:31,rest:1.24,red:true},
 rebound:{name:'Đâm bồi',shape:'arc',reach:4.27,span:1.64,wind:.68,power:24,rest:.33,follow:'pursuer'},
 shieldEcho:{name:'Vành nón chấn động',shape:'ring',reach:6.53,inner:2.18,wind:1.06,power:33,rest:1.47,red:true},
 stoneHand:{name:'Giữ mộ',shape:'arc',reach:5.1,span:2.26,wind:1.02,power:27,rest:1.21},
 stamp:{name:'Búa khóa cửa',shape:'arc',reach:5.07,span:1.62,wind:.94,power:31,rest:1.18},
 kiln:{name:'Đất đỏ chân lò',shape:'spot',reach:3.05,wind:1.27,power:38,rest:1.55,red:true},
 mallet:{name:'Búa dội',shape:'lane',reach:9.7,half:1.92,wind:1.16,power:30,rest:1.19},
 die:{name:'Khuôn đồng nứt',shape:'arc',reach:5.26,span:1.8,wind:.82,power:30,rest:.79},
 pour:{name:'Đồng sôi loang rộng',shape:'ring',reach:7.82,inner:2.75,wind:1.23,power:43,rest:1.43,red:true},
 castoff:{name:'Vành đồng kéo lê',shape:'lane',reach:10.4,half:1.64,wind:.93,power:35,rest:.55,red:true,follow:'die'},
 veil:{name:'Sương thử lòng',shape:'arc',reach:5.34,span:2.45,wind:.96,power:26,rest:1.13},
 wake:{name:'Dải sương tràn điện',shape:'lane',reach:11.6,half:1.59,wind:1.27,power:35,rest:.43,red:true,follow:'mirage'},
 mirage:{name:'Bóng lắng dưới chân',shape:'spot',reach:3.45,wind:.95,power:35,rest:1.49,red:true},
 nameless:{name:'Tiếng thứ năm',shape:'ring',reach:8.58,inner:2.64,wind:1.34,power:44,rest:1.62,red:true},
});
const config=(one,two,change,speed,aggression,intro,opening)=>({one,two,change,speed,aggression,intro,opening});
export const ForestEncounters=Object.freeze({
 hunt:config(['hush','pursuer','hush','rebound'],['rebound','hush','pursuer'],.47,3.78,10.9,'Kẻ đi săn đổi hướng','rebound'),
 warden:config(['stoneHand','knock','shieldEcho','stoneHand'],['shieldEcho','stoneHand','fan'],.46,2.06,9.9,'Nón Khuyết nhổ khiên khỏi đất','shieldEcho'),
 smith:config(['stamp','mallet','kiln'],['mallet','stamp','kiln','stamp'],.49,2.63,11.1,'Bác Than kéo búa qua than nguội','kiln'),
 secret:config(['die','castoff','pour'],['pour','castoff','die','pour'],.52,2.88,12.1,'Mép khuôn bung khỏi đồng','pour'),
 lord:config(['veil','wake','veil','mirage'],['nameless','veil','wake','mirage'],.56,3.38,12.35,'Mẫu Chuông · Đình Trôi', 'nameless'),
});
