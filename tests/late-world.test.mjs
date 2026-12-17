import test from 'node:test';
import assert from 'node:assert/strict';
import {CONNECTIONS,createChronicle} from '../game/tan-nguyet-chronicle.mjs';
import {LATE_LOWER_MARKERS,LATE_REGIONS,createLateWorld,lateDefeat,lateHeightAt,
  lateIntent,lateLand,lateLowerScene,lateRoomAt,lateSave,lateScene,lateSpawn,lateWalk,moveLate,nearestLate,
} from '../game/late-world.mjs';
import {canWalk as damWalk} from '../game/region.mjs';
import {chuongWalk,createChuong} from '../game/chuong-world.mjs';

const CITY='kinh-thanh-tro',PEAK='thien-son-vo',SEA='bien-guong',DEEP='dia-cung-vo-danh',COURT='nguyet-dai',
  DAM='dam-vong',FOREST='rung-chuong-mu';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const commonV1=[
  'dam-leaf','dam-mirror','dam-gate','dam-sen','dam-stairs','dam-husk','dam-bell',
];
const commonV2=[
  'forest-reed-ward','forest-dew-ward','forest-reed','forest-dew','forest-mask-break',
];
const acceptedForLegacy={win:true,cryptCleared:true,cryptEntered:true,senFallen:true,
  vow:'return',oath:true,bosses:['husk','undertow']};
const forestFixtures=createChuong(acceptedForLegacy,{version:1,reed:true,dew:true,tone:'east',
  trade:'credit',mask:'mercy',win:true,fallen:['reed-guard','dew-guard','mask-broken','mist-lord']});
function track() {
  const run='walk-test';
  const seen=new Map();let serial=0;
  const c=createChronicle({run,verifyReceipt:expect=>{
    const proof=seen.get(expect.id);
    return !!proof&&Object.keys(proof).every(k=>proof[k]===expect[k]);
  }});
  let s=c.begin(), local={},w=createLateWorld(c,s),p=lateSpawn(w);
  const upd=(saved=local[s.region])=>{w=createLateWorld(c,s,saved);local[s.region]=lateSave(w)};
  function put(intent) {
    const old=s, proposal=c.proposal(s,intent);
    assert.ok(proposal.ok,JSON.stringify([s.region,intent,proposal]));
    const proof={...proposal.expected,id:'e'+(++serial),proof:'seen-on-'+serial};
    seen.set(proof.id,proof);
    const r=c.record(s,proof);
    assert.ok(r.ok,JSON.stringify(r));s=r.state;upd();
    if(old.region!==s.region){p=lateSpawn(w);assert.ok(p,'missing arrival "'+s.arrival+'"');}
    return r;
  }
  return {
    get c(){return c},get s(){return s},get w(){return w},get p(){return p},
    move(pos){p={...pos,region:s.region}},
    put(event,value=''){return put({event,value})},
    prep(bell='return',non='mercy') {
      // V1/V2 already tested by their world engines. Replay their canonical
      // receipt sequence, then exercise V3 through actual geometry below.
      for(const e of commonV1)put({event:e,value:''});
      put({event:'dam-vow',value:bell});
      for(const e of ['dam-oath','dam-tide','dam-rite'])put({event:e,value:''});
      put({event:'cross',value:'dam-forest'});
      for(const e of commonV2)put({event:e,value:''});
      put({event:'forest-third',value:'credit'});
      put({event:'forest-mask',value:non});put({event:'forest-mist',value:''});put({event:'forest-rite',value:''});
      return this;
    },
    scene(){return lateScene(w)||lateLowerScene(w)},
    place(goal) {
      assert.ok(goal,'marker does not exist in '+w.region);
      if(!lateScene(w)){p={...goal,region:w.region};return}
      const target=findPath(w,p,goal);
      assert.ok(target,JSON.stringify({from:p,to:goal,region:w.region,facts:w.facts}));
      const cells=[];for(let a=target;a;a=a.prev)cells.push(a);
      for(const a of cells.reverse()) {
        moveLate(p,a.x-p.x,a.z-p.z,w);
        assert.ok(dist(p,a)<.002,'swept move failed into '+a.x+','+a.z+' (near '+goal.id+')');
      }
    },
    touch(id,option='') {
      const marker=this.scene().markers.find(a=>a.id===id);
      this.place(marker);
      assert.equal(nearestLate(p,w)?.id,id,'nearest/interaction divergence with '+id);
      const r=lateIntent(w,p,id,option);
      assert.ok(r.ok,JSON.stringify({id,option,r}));
      if(r.intent)return put(r.intent);
      if(r.state!==w){w=r.state;local[s.region]=lateSave(w)}
      return r;
    },
    win(id) {
      const e=this.scene().fighters.find(a=>a.id===id);
      this.place(e);
      const r=lateDefeat(w,p,{...e,hp:0});
      assert.ok(r.ok,JSON.stringify({id,r}));
      if(r.intent)return put(r.intent);
      w=r.state;local[s.region]=lateSave(w);
      return r;
    },
    reimport(){const restored=c.restore(JSON.stringify(c.pack(s)));assert.ok(restored.ok);s=restored.state;upd()},
  };
}
function findPath(world,from,target=null) {
  const step=.54,grid=n=>Math.round(n/step);
  assert.ok(lateWalk(from.x,from.z,world),'invalid start '+JSON.stringify(from));
  // Use the actual arrival offset as the path grid origin. Rounding a point
  // close to the edge of a small platform can put it outside.
  const origin={x:from.x,z:from.z}, code=(i,j)=>i*10000+j;
  const first={...origin,i:0,j:0,meters:0};
  const queue=[first],seen=new Set([code(0,0)]);
  for(let k=0;k<queue.length;k++){
    const a=queue[k];
    if(target&&dist(a,target)<.49)return a;
    for(const [di,dj] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const i=a.i+di,j=a.j+dj,key=code(i,j);
      if(seen.has(key))continue;
      const x=origin.x+i*step,z=origin.z+j*step;
      if(!lateWalk(x,z,world)){seen.add(key);continue;}
      const next={x:a.x,z:a.z};
      moveLate(next,x-a.x,z-a.z,world);
      if(Math.hypot(x-next.x,z-next.z)>.002)continue;
      seen.add(key);queue.push({i,j,x,z,prev:a,meters:a.meters+step});
    }
  }
  return target?null:queue;
}
const site=(w,id)=>lateScene(w).rooms.find(a=>a.id===id);
const raw=(id,room)=>LATE_REGIONS[id].rooms.find(a=>a.id===room);
const fixture=(d,id)=>LATE_REGIONS[d].findings.find(x=>x.id===id);
function goCity(t,faction) {
  t.touch('ash-road');
  t.touch('ash-court',faction);
  t.touch(faction==='ash'?'fallen-banner':'debt-ledger');
  t.win('faceless-general');
  t.touch('ridge-writ');
  return t;
}
function goSea(t) {
  t.touch(t.w.faction==='ash'?'red-stairs':'white-lift');
  t.touch('sky-tethers');t.win('chained-dragon');t.touch('spring-sluice');t.touch('spring-path');
  return t;
}
function goCourt(t) {
  t.win('still-water-double');t.touch('star-map');t.touch('star-stairs');
  return t;
}

test('Canonical crossings have actual named markers and arrivals, including two pre-existing regions',()=>{
  for(const e of CONNECTIONS){
    const from=LATE_REGIONS[e.from]||LATE_LOWER_MARKERS[e.from],to=LATE_REGIONS[e.to]||LATE_LOWER_MARKERS[e.to];
    if(!['dam-forest','forest-dam'].includes(e.route)){
      assert.ok(from.findings.some(x=>x.id===e.port),e.route+': source port missing');
      assert.ok(to.arrivals[e.arrival],e.route+': arrival missing');
    }
  }
  const w=track().prep().w;
  const fore=lateLowerScene(w);
  assert.ok(fore.portals.find(p=>p.id==='ash-road'&&p.open));
  for(const m of [...fore.markers,...Object.values(fore.arrivals)])assert.ok(chuongWalk(m.x,m.z,forestFixtures));
  const dam=LATE_LOWER_MARKERS[DAM];
  for(const m of [...dam.findings,...dam.fighters,...Object.values(dam.arrivals)])if(m.realm!=='crypt')assert.ok(damWalk(m.x,m.z,{gate:true,arena:true}),m.id);
});

test('City factions change markets and geometry, then allow diplomacy to join both local and mountain routes',()=>{
  for(const faction of ['ash','lime']) {
    const t=track().prep();
    t.touch('ash-road');
    assert.equal(t.s.region,CITY);assert.ok(!site(t.w,'redward')&&!site(t.w,'whiteward'));
    const mark=fixture(CITY,'ash-court');
    assert.ok(!lateIntent(t.w,lateSpawn(t.w),'ash-court','ash').ok);
    assert.ok(!lateIntent(t.w,mark,'ash-court','ash',true).ok);
    assert.deepEqual(lateIntent(t.w,mark,'ash-court').options.map(x=>x.id),['ash','lime']);
    t.touch('ash-court',faction);
    const other=faction==='ash'?'lime':'ash', path=faction==='ash'?'redward':'whiteward';
    assert.ok(t.scene().actors.some(a=>a.id===faction+'-vendor'));
    assert.ok(!t.scene().actors.some(a=>a.id===other+'-vendor'));
    assert.ok(findPath(t.w,lateSpawn(t.w),site(t.w,path)));
    assert.equal(findPath(t.w,lateSpawn(t.w),raw(CITY,'throne')),null);
    assert.equal(lateIntent(t.w,t.scene().portals.find(p=>p.to===PEAK),t.scene().portals.find(p=>p.to===PEAK).id).reason,'route-locked');
    t.touch(faction==='ash'?'fallen-banner':'debt-ledger');t.win('faceless-general');t.touch('ridge-writ');
    t.touch('ash-survivor');t.touch('public-debts');t.touch('common-table');
    assert.ok(t.scene().actors.some(a=>a.id==='kiln-smith'));
    const portal=t.scene().portals.find(p=>p.to===PEAK);
    assert.ok(portal.open);
    t.touch(portal.id);
    assert.equal(t.s.region,PEAK);
    t.touch(faction==='ash'?'red-pylon':'white-pylon');
    assert.equal(t.s.region,CITY);
    assert.equal(lateRoomAt(t.p,t.w).id,faction==='ash'?'rampart':'lift');
    t.reimport();assert.equal(t.w.faction,faction);
    t.touch('forest-stairs');assert.equal(t.s.region,FOREST);
    t.touch('ash-road');assert.equal(t.s.region,CITY);
  }
});

test('Mountain requires bridge tethers, has a higher route across wind and a lower bypass that requires paid effort',()=>{
  const t=goCity(track().prep(),'ash');
  t.touch('red-stairs');
  const base=lateHeightAt(t.p.x,t.p.z,t.w);
  assert.equal(base,-1);
  assert.ok(!lateWalk(0,-8,t.w));
  const locked=fixture(PEAK,'spring-path');
  assert.ok(!lateIntent(t.w,locked,'spring-path').ok);
  t.touch('sky-tethers');
  assert.equal(lateRoomAt(t.p,t.w).id,'rim');
  const bridge=t.scene().routes.find(x=>x.id==='suspension');
  for(const [x,z,y] of bridge.points) {
    assert.ok(lateWalk(x,z,t.w));
    assert.ok(Math.abs(lateHeightAt(x,z,t.w)-y)<1.7);
  }
  assert.ok(lateHeightAt(0,-8,t.w)>base+16);
  assert.ok(!t.scene().routes.some(x=>x.id==='frozen-bypass'));
  t.touch('cloud-refuge');
  assert.ok(t.scene().routes.some(x=>x.id==='frozen-bypass'));
  t.touch('refuge-rest');
  assert.equal(lateSpawn(t.w,{rest:true}).x,22.1);
  t.win('chained-dragon');t.touch('spring-sluice');t.touch('spring-path');
  assert.equal(t.s.region,SEA);t.touch('rope-ladder');
  assert.equal(t.s.region,PEAK);assert.equal(lateRoomAt(t.p,t.w).id,'spring');
  assert.ok(lateWalk(t.p.x,t.p.z,t.w));
});

test('Sea has two actual wet/dry arrivals and an unlisted headstone. Deep passage and mountain return unlock only by touch',()=>{
  const t=goSea(goCity(track().prep(),'lime'));
  const entry=t.p;
  assert.ok(lateWalk(entry.x,entry.z,t.w));assert.equal(lateHeightAt(entry.x,entry.z,t.w),0);
  assert.ok(findPath(t.w,entry,raw(SEA,'rafts')));
  assert.ok(findPath(t.w,entry,raw(SEA,'mirror')));
  assert.ok(lateHeightAt(-15,5,t.w)<-7.6);
  assert.equal(findPath(t.w,entry,raw(SEA,'headstone')),null);
  assert.ok(!t.scene().markers.some(x=>x.id==='blank-headstone'));
  t.win('still-water-double');
  assert.ok(findPath(t.w,entry,raw(SEA,'wreck')));
  t.touch('unbroken-lotus');t.touch('star-map');
  assert.ok(t.s.keys.includes('bong-sen'));
  assert.equal(t.scene().findings.find(x=>x.id==='blank-headstone').hiddenOnMap,true);
  assert.ok(!t.scene().portals.some(x=>x.to===DEEP));
  t.touch('blank-headstone');
  assert.ok(t.scene().portals.some(x=>x.to===DEEP&&x.open));
  t.touch('blank-headstone');
  assert.equal(t.s.region,DEEP);
  const first=t.p;
  assert.ok(lateWalk(first.x,first.z,t.w));
  assert.ok(!lateWalk(-7,-13,t.w));
  assert.ok(findPath(t.w,first,raw(DEEP,'west-seam')));
  assert.ok(findPath(t.w,first,raw(DEEP,'east-tomb')));
  t.touch('oar-lintel');assert.equal(t.s.region,SEA);
  assert.equal(lateRoomAt(t.p,t.w).id,'headstone');
  t.touch('blank-headstone');assert.equal(t.s.region,DEEP);
  t.touch('unscripted-wall');t.win('nameless-warden');t.touch('first-roster');
  assert.ok(t.s.keys.includes('trang-so-dau'));
  assert.ok(!t.scene().portals.some(a=>a.id==='root-door'));
  t.touch('root-door');t.touch('root-door');
  assert.equal(t.s.region,PEAK);
  assert.equal(lateRoomAt(t.p,t.w).id,'hidden');
  t.touch('root-stair');assert.equal(t.s.region,DEEP);
  assert.equal(lateRoomAt(t.p,t.w).id,'roots');
  t.touch('oar-lintel');t.touch('drained-canal');
  assert.equal(t.s.region,DAM);assert.ok(damWalk(t.p.x,t.p.z,{gate:true,arena:true}));
  t.win('sen-memory');
  assert.equal(t.s.keys.includes('bong-sen'),false);
  t.touch('canal-well');assert.equal(t.s.region,SEA);
  assert.equal(lateRoomAt(t.p,t.w).id,'wreck');
  t.reimport();assert.deepEqual(lateSpawn(t.w),t.p);
});

test('Ordinary court route skips the underground. Three fights unlock three stages in order, no ledge bypass',()=>{
  const t=goCourt(goSea(goCity(track().prep('keep'),'ash')));
  const at=lateSpawn(t.w);
  assert.equal(t.s.region,COURT);
  assert.ok(lateWalk(at.x,at.z,t.w));
  assert.ok(!lateWalk(0,11,t.w));assert.ok(!lateWalk(0,-17,t.w));
  const fakeKing={...LATE_REGIONS[COURT].fighters.at(-1),hp:0};
  assert.ok(!lateDefeat(t.w,fakeKing,fakeKing).ok);
  const first=t.scene().fighters.find(a=>a.id==='stair-warden');
  assert.ok(!lateDefeat(t.w,at,{...first,hp:0}).ok);
  assert.ok(!lateDefeat(t.w,first,{...first,hp:0,x:10}).ok);
  assert.ok(!lateDefeat(t.w,first,{...first,hp:0,region:DEEP}).ok);
  t.win('stair-warden');
  assert.ok(findPath(t.w,at,site(t.w,'east')));
  assert.ok(findPath(t.w,at,site(t.w,'west')));
  assert.ok(!lateWalk(0,-17,t.w));
  t.win('first-shadow');assert.ok(lateWalk(0,-17,t.w));assert.ok(!lateWalk(0,-45,t.w));
  t.win('nail-king');assert.ok(lateWalk(0,-45,t.w));assert.ok(!lateWalk(-32,-35,t.w));assert.ok(!lateWalk(33,-35,t.w));
  t.touch('empty-seat');assert.equal(t.s.ending.id,'giu-bac');
  assert.ok(!t.s.visited.includes(DEEP));
  t.touch('low-pavilion');t.touch('drained-canal');
  assert.equal(t.s.region,DAM);
});

test('Alternate rites require their physical routes and earlier choices. Both sets of consequences survive reload',()=>{
  {
    const t=goCity(track().prep('return','mercy'),'lime');
    t.touch('ash-survivor');t.touch('public-debts');t.touch('common-table');
    goSea(t);
    t.win('still-water-double');t.touch('unbroken-lotus');t.touch('star-map');t.touch('drained-canal');
    t.win('sen-memory');t.touch('canal-well');t.touch('star-stairs');
    t.win('stair-warden');t.win('first-shadow');t.win('nail-king');
    assert.ok(lateWalk(-32,-35,t.w));
    assert.ok(!lateWalk(33,-35,t.w));
    t.touch('two-moon-channel');t.reimport();
    assert.equal(t.s.ending.id,'hai-trang');assert.ok(t.s.world.includes('sen-tends-ferry'));
  }
  {
    const t=goCity(track().prep('keep','shatter'),'ash');
    goSea(t);t.win('still-water-double');t.touch('star-map');t.touch('drained-canal');
    t.win('ford-curse');t.win('mirror-curse');t.touch('ben-den-vigil');
    assert.equal(t.scene().fighters.length,0);
    t.touch('canal-well');t.touch('blank-headstone');t.touch('blank-headstone');
    t.touch('unscripted-wall');t.win('nameless-warden');t.touch('first-roster');t.touch('oar-lintel');
    t.touch('star-stairs');t.win('stair-warden');t.win('first-shadow');t.win('nail-king');
    assert.ok(!lateWalk(-32,-35,t.w));assert.ok(lateWalk(33,-35,t.w));
    t.touch('last-nail');t.reimport();
    assert.equal(t.s.ending.id,'tra-ten');assert.ok(t.s.world.includes('bells-silent'));
    assert.ok(!t.s.keys.includes('trang-so-dau'));
  }
});

test('Local mob and checkpoint state are validated and portable; confirmed route rights cannot be supplied by save fields',()=>{
  const t=goSea(goCity(track().prep(),'ash'));
  const d=t.scene().fighters.find(x=>x.id==='seat-mourner');
  assert.ok(d);
  t.win(d.id);assert.equal(t.w.fallen.includes(d.id),true);
  t.touch('raft-rest');
  assert.equal(lateSpawn(t.w,{rest:true}).x,39.4);
  t.reimport();assert.equal(t.w.fallen.includes(d.id),true);assert.equal(t.w.checkpoint,'raft-rest');
  const fake={...lateSave(t.w),flags:['deep-exit'],facts:['sea-sky'],checkpoint:'not-a-rest',fallen:['still-water-double','reef-pole','__proto__']};
  const w=createLateWorld(t.c,t.s,fake);
  assert.deepEqual(w.fallen,['reef-pole']);
  assert.equal(w.checkpoint,'');assert.ok(!lateWalk(-40,11,w));assert.ok(!lateWalk(0,-21,w));
  assert.equal(createLateWorld(t.c,{...t.s}),null);
  assert.equal(lateWalk(0,0,null),false);
  assert.equal(lateLand(NaN,0,t.w),Infinity);
  assert.equal(nearestLate(null,t.w),null);
  const p={...t.p};assert.ok(!moveLate(p,NaN,0,t.w));assert.deepEqual(t.p,p);
  moveLate(p,0,-65,t.w);
  assert.ok(!lateWalk(0,-21,t.w));assert.ok(lateWalk(p.x,p.z,t.w));
});

test('New Game+ requires approaching the journal and confirmation, resets local geometry and reveals new reflection',()=>{
  const t=goCourt(goSea(goCity(track().prep('keep'),'lime')));
  t.win('stair-warden');t.win('first-shadow');t.win('nail-king');
  t.touch('empty-seat');t.touch('low-pavilion');
  const inherited=lateSave(t.w);
  t.touch('drained-canal');
  const previous=t.s,bench=t.scene().markers.find(a=>a.id==='journal-bench');
  assert.ok(bench);assert.ok(!lateIntent(t.w,t.p,bench.id,'confirm').ok);
  const noConsent=lateIntent(t.w,bench,bench.id);
  assert.equal(noConsent.reason,'choice-needed');
  assert.ok(!lateIntent(t.w,bench,bench.id,'maybe-later').ok);
  assert.equal(t.s,previous);
  const consent=lateIntent(t.w,bench,bench.id,'confirm');
  assert.ok(consent.ok&&consent.requiresNewSave);
  assert.deepEqual(consent.intent,{event:'ng-plus',value:''});
  t.touch('journal-bench','confirm');
  assert.equal(t.s.cycle,2);
  assert.ok(t.s.weapons.some(x=>x.id==='lime-fan'));
  assert.ok(!t.scene().markers.some(a=>a.id==='journal-bench'));
  assert.ok(!t.scene().portals.some(a=>a.id==='canal-well'));
  assert.equal(previous.ending.id,'giu-bac');assert.equal(previous.cycle,1);
  t.prep();goCity(t,'ash');goSea(t);
  const w=createLateWorld(t.c,t.s,{...inherited,checkpoint:'raft-rest',fallen:['seat-mourner']});
  assert.deepEqual(w.fallen,[]);assert.equal(w.checkpoint,'');
  assert.ok(!lateWalk(-32,-14,w));
  t.win('still-water-double');
  assert.ok(lateWalk(-32,-14,t.w));
  t.win('double-without-lantern');
  assert.ok(t.s.weapons.some(x=>x.id==='eclipsed'));
});

test('Each available surface has no decorative actor that is unreachable from its approach',()=>{
  const probes=t=>{
    const s=t.scene();
    const start=t.p,path=findPath(t.w,start);
    for(const marker of [...s.markers,...s.fighters]) {
      assert.ok(lateWalk(marker.x,marker.z,t.w),marker.id+' is on a solid or missing floor');
      assert.ok(path.some(p=>dist(p,marker)<.65),s.id+': '+marker.id+' stranded');
    }
  };
  const t=track().prep();t.touch('ash-road');t.touch('ash-court','lime');probes(t);
  t.touch('debt-ledger');t.win('faceless-general');t.touch('ridge-writ');probes(t);
  t.touch('white-lift');probes(t);t.touch('sky-tethers');probes(t);t.touch('cloud-refuge');probes(t);
  t.win('chained-dragon');t.touch('spring-sluice');t.touch('spring-path');probes(t);
  t.win('still-water-double');t.touch('star-map');probes(t);
  t.touch('blank-headstone');t.touch('blank-headstone');probes(t);
  t.touch('unscripted-wall');probes(t);t.win('nameless-warden');t.touch('first-roster');probes(t);
  t.touch('oar-lintel');t.touch('star-stairs');probes(t);
  t.win('stair-warden');probes(t);t.win('first-shadow');probes(t);t.win('nail-king');probes(t);
});
