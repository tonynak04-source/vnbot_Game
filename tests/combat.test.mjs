import test from 'node:test';
import assert from 'node:assert/strict';
import {Run,STEP,RADIUS,MOVES,dist} from '../game/combat.mjs';

function tick(r,n,dx=0,dz=0){
 for(let i=0;i<n;i++)r.update(STEP,dx,dz);
}
function setup(){
 const r=new Run(false,'flame');
 r.player.z=2;r.boss.z=0;
 return r;
}
test('The two bridge sides give different blessings that persist at the checkpoint',()=>{
 for(const dir of [-1,1]){
  const r=new Run();
  tick(r,30,dir,-1);tick(r,225,0,-1);
  assert.equal(r.mode,'battle');assert.equal(r.blessing,dir<0?'leaf':'flame');
  assert.equal(r.player.potions,dir<0?3:2);
  const n=r.restart();assert.equal(n.mode,'battle');assert.equal(n.blessing,r.blessing);
  assert.equal(n.player.potions,r.player.potions);assert.equal(n.restart(true).mode,'path');
 }
});
test('No healing potion consumed at full health; drinking restores 45 HP',()=>{
 const r=setup();r.command('heal');tick(r,15);assert.equal(r.player.potions,2);
 r.player.hp=40;r.command('heal');tick(r,62);
 assert.equal(r.player.potions,1);assert.equal(r.player.hp,85);
});
test('No stamina means no free roll; fatigue recovers',()=>{
 const r=setup();r.player.energy=0;r.player.lock=.51;r.command('dodge');tick(r,35);
 assert.equal(r.player.inv,0);assert.equal(r.player.z,2);
 tick(r,120);assert.ok(r.player.energy>20);
});
test('A timed parry protects from bronze but not crimson attacks',()=>{
 for(const move of ['crescent','crash']){
  const r=setup();r.cast(move);
  tick(r,Math.floor((MOVES[move].wind-.16)/STEP));r.command('parry');tick(r,30);
  assert.equal(r.stats.parries,move==='crescent'?1:0);
  assert.equal(r.player.hp,move==='crescent'?100:70);
 }
});
test('An early parry expires, and idle play loses',()=>{
 const r=setup();r.cast('crescent');r.command('parry');tick(r,135);
 assert.equal(r.player.hp,78);tick(r,120*100);assert.equal(r.outcome,'loss');
});
test('A crimson blast can be rolled through with a stamina refund',()=>{
 const r=setup();r.cast('crash');tick(r,127);r.command('dodge');tick(r,26);
 assert.equal(r.stats.evades,1);assert.equal(r.player.hp,100);assert.equal(r.player.energy,95);
});
test('Directional moves respect their telegraphed dimensions',()=>{
 const r=setup();r.cast('lance');let c=r.boss.cast;
 assert.equal(r.contains(c,{x:0,z:5}),true);assert.equal(r.contains(c,{x:1.2,z:4}),false);
 assert.equal(r.contains(c,{x:0,z:-2}),false);
 r.cast('crescent');c=r.boss.cast;
 assert.equal(r.contains(c,{x:0,z:-1}),false);assert.equal(r.contains(c,{x:0,z:3}),true);
 r.cast('bloom');tick(r,110);let x=r.boss.cast.x;
 tick(r,34,1,0);assert.equal(r.boss.cast.x,x);
});
test('Near a broken guard, heavy attack becomes a free riposte once',()=>{
 const r=setup();r.player.energy=0;r.stagger();r.command('heavy');tick(r,58);
 assert.equal(r.stats.punish,1);assert.equal(r.boss.hp,404);assert.equal(r.boss.poise,0);
 tick(r,45);assert.equal(r.stats.punish,1);
});
test('Queued attack cannot displace an on-time defensive input',()=>{
 const r=setup();r.command('cut');tick(r,25);
 r.command('cut');r.command('parry');r.command('cut');tick(r,18);
 assert.equal(r.player.action,'parry');
});
test('The player and guardian remain on the platform during repeated directional rolls',()=>{
 const r=setup();for(let i=0;i<3500&&!r.outcome;i++){
  if(i%85===0)r.command('dodge');
  r.update(STEP,Math.sin(i*.003),Math.cos(i*.003));
  for(const a of [r.player,r.boss])assert.ok(Math.hypot(a.x,a.z)<RADIUS+1e-6);
 }
});
test('Both phases are winnable on each difficulty, using movement and normal actions only',()=>{
 for(const hard of [true,false])for(const side of [-1,1]){
  const r=new Run(hard);
  for(let i=0;i<120*150&&!r.outcome;i++){
   const p=r.player,b=r.boss;
   const left=b.duration-b.clock,range=dist(p,b);
   const ux=(b.x-p.x)/range,uz=(b.z-p.z)/range;
   let speed=0;
   if(r.mode==='path'){r.update(STEP,side-p.x,-1);continue}
   if(b.action==='wind'&&r.danger&&left<.155){
    if(MOVES[b.move].red){r.command('dodge');speed=-1}
    else r.command('parry');
   }else if(b.action==='stun'){
    if(range<4.4)r.command('heavy');else speed=1;
   }else if(b.action==='recover'&&left>.64&&range<3.48&&p.energy>42){
    r.command('heavy');
   }else if(range>2.68&&b.action!=='wind')speed=1;
   r.update(STEP,speed*ux,speed*uz);
  }
  assert.equal(r.boss.phase,2);assert.equal(r.outcome,'win');
  assert.ok(r.stats.parries>0);
 }
});
