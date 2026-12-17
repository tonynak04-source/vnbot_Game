import test from 'node:test';
import assert from 'node:assert/strict';
import {Expedition} from '../game/expedition.mjs';
import {STEP,dist,MOVES} from '../game/combat.mjs';
import {actors,findings,fighters,canWalk} from '../game/region.mjs';

const pts=new Map([...actors,...findings,...fighters].map(p=>[p.id,p]));
const step=.5,K=1000, key=([x,z])=>x*K+z;
function path(r,p,b,reach){
 const start=[Math.round(p.x/step),Math.round(p.z/step)];
 const q=[start],parent=new Map([[key(start),null]]);let end;
 for(let i=0;i<q.length;i++){
  const a=q[i];if(Math.hypot(a[0]*step-b.x,a[1]*step-b.z)<reach){end=a;break;}
  for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const n=[a[0]+dx,a[1]+dz],k=key(n);
   if(!parent.has(k)&&[.12,.24,.36,.48,.60,.72,.84,.96,1].every(t=>canWalk((a[0]+dx*t)*step,(a[1]+dz*t)*step,r.bound()))){parent.set(k,a);q.push(n);}
  }
 }
 if(!end)return [];
 const out=[];while(end){out.unshift({x:end[0]*step,z:end[1]*step});end=parent.get(key(end));}
 return out.slice(1);
}
function input(r,x,z,c){
 if(c)r.command(c);r.update(STEP,x,z);return r.take();
}
function direction(a,b) {const d=dist(a,b);return d>0?[(b.x-a.x)/d,(b.z-a.z)/d]:[0,0]}
function navigate(r,dest,limit=1.4){
 let route=[];let heal;
 for(let t=0;t<120*45&&!r.outcome;t++){
  let p=r.player;
  if(r.mode==='intro')return true;
  if(dist(p,dest)<limit)return true;
  if(t%140===0||!route.length)route=path(r,p,dest,Math.max(.15,limit-.14));
  while(route[0]&&dist(p,route[0])<.11)route.shift();
  if(!route[0])return false;
  const [x,z]=direction(p,route[0]);
  const danger=r.enemies.find(e=>e.action==='wind'&&e.cast&&e.duration-e.clock<.13&&r.contains(e.cast));
  const c=p.hp<49&&p.potions&&!danger&&p.action==='idle'?'heal':danger?(MOVES[danger.move].red?'dodge':'parry'):null;
  input(r,x,z,c);
 }
 return false;
}
function battle(r,enemy){
 for(let t=0;t<120*95&&!r.outcome&&enemy.hp>0;t++){
  const p=r.player,b=enemy, gap=dist(p,b), [x,z]=direction(p,b);
  let dx=0,dz=0,c;
  const danger=(r.isWorld?r.enemies:[b]).filter(e=>e.hp>0&&e.action==='wind'&&e.cast&&r.contains(e.cast)).sort((a,b)=>(a.duration-a.clock)-(b.duration-b.clock))[0];
  if(danger&&danger.duration-danger.clock<.145){
   c=MOVES[danger.move].red?'dodge':'parry';
   if(c==='dodge'){dx=-x;dz=-z;}
  }
  else if(p.hp<55&&p.potions&&(b.action==='phase'||b.action==='recover'&&b.duration-b.clock>.84))c='heal';
  else if(b.action==='stun'&&gap<4.7)c='heavy';
  else if(b.action==='recover'&&gap<3.64&&b.duration-b.clock>.49&&p.energy>=29)c='heavy';
  else if((b.action==='recover'||b.action==='idle')&&gap<3.05&&p.energy>=27&&r.isWorld&&b.kind!=='non')c='cut';
  else if(gap>2.55&&!(b.action==='wind'&&MOVES[b.move].red)){dx=x;dz=z;}
  input(r,dx,dz,c);
 }
 return enemy.hp<=0;
}

test('Expedition can be completed via normal movement and actions in both difficulty modes',()=>{
 for(const hard of [false,true]){
  const r=new Expedition(hard);
  function go(id,action=true){
   const p=pts.get(id);
   assert.equal(navigate(r,p,id==='gate'?2.8:1.72),true,id+' should be reachable');
   if(action){
    assert.equal(r.interaction?.id,id);
    input(r,0,0,'interact');
   }
  }
  go('ao');go('lost');
  assert.equal(r.profile.ao,true);assert.equal(r.profile.lost,true);
  go('lamp1');
  go('non',false);
  assert.equal(battle(r,r.enemies.find(e=>e.id==='non')),true);
  assert.deepEqual(r.profile.seals,['non']);assert.equal(r.profile.gate,false);
  go('lamp2');go('ran',false);
  assert.equal(battle(r,r.enemies.find(e=>e.id==='ran')),true);
  assert.deepEqual(r.profile.seals,['non','ran']);
  go('lamp3');go('jar');go('ao');go('lost');
  assert.equal(r.profile.lit,true);assert.equal(r.profile.shortcut,true);
  assert.equal(r.maxPotions,3);
  go('altar');assert.equal(r.profile.checkpoint,'north');
  go('gate');assert.equal(r.profile.gate,true);
  navigate(r,{x:0,z:7.95},.15);
  assert.equal(r.mode,'intro');
  if(hard)input(r,0,0,'interact');
  else for(let i=0;i<830;i++)input(r,0,0);
  assert.equal(r.mode,'battle');
  assert.equal(r.profile.checkpoint,'arena');
  assert.equal(battle(r,r.sen),true);
  assert.equal(r.outcome,'win');
  assert.equal(r.sen.phase,2);
  assert.equal(r.profile.win,true);
  assert.equal(r.restart().mode,'world');
 }
});
test('Closed gate does not open without both seals',()=>{
 const r=new Expedition();
 assert.equal(navigate(r,pts.get('gate'),2.8),true);
 const ls=input(r,0,0,'interact');
 assert.equal(r.profile.gate,false);
 assert.ok(ls.some(e=>e.kind==='dialogue'&&/thiếu 2/.test(e.lines.join(' '))));
});
test('Retry preserves earned seals, checkpoint and the one-time side quest reward',()=>{
 const initial={lanterns:['lamp1','lamp2','lamp3'],seals:['non','ran'],lit:true,jar:true,shortcut:true,gate:true,seen:true,checkpoint:'arena'};
 const r=new Expedition(false,initial);
 for(let i=0;!r.outcome&&i<12000;i++)input(r,0,0);
 assert.equal(r.outcome,'loss');
 const retry=r.restart();
 assert.equal(retry.player.hp,100);assert.equal(retry.player.potions,3);
 assert.equal(retry.mode,'battle');assert.deepEqual(retry.profile.seals,['non','ran']);
 assert.equal(retry.profile.shortcut,true);assert.equal(retry.profile.lit,true);
});
test('Nguyệt thực has a safe inner ring, a dangerous band and clear outer space',()=>{
 const r=new Expedition(false,{seals:['non','ran'],gate:true,seen:true,checkpoint:'arena'});
 r.cast('blackmoon');
 let c=r.sen.cast;
 const on=(d)=>({x:c.x,z:c.z+d});
 assert.equal(r.contains(c,on(0.76)),false);
 assert.equal(r.contains(c,on(3.50)),true);
 assert.equal(r.contains(c,on(8.65)),false);
});
test('Malformed saved progression cannot skip the seals or grant reward compounds',()=>{
 const r=new Expedition(false,{seals:['sen','non','non'],gate:true,seen:true,win:true,jar:false,shortcut:true,lit:true,
  lanterns:['none','lamp1','lamp1'],checkpoint:'arena'});
 assert.deepEqual(r.profile.seals,['non']);assert.equal(r.profile.gate,false);
 assert.equal(r.profile.win,false);assert.equal(r.profile.checkpoint,'hub');
 assert.equal(r.profile.lit,false);assert.equal(r.profile.shortcut,false);
});
