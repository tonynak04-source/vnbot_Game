import test from 'node:test';
import assert from 'node:assert/strict';
import {cryptWalk} from '../game/undercrypt.mjs';
import {canWalk} from '../game/region.mjs';
import {
  chuongEntrance,chuongReturn,chuongSpawn,chuongFighters,chuongFindings,chuongRooms,
  chuongLand,chuongHeightAt,chuongWalk,moveChuong,chuongScene,chuongRoomAt,
  canEnterChuong,createChuong,enterChuong,nearestChuong,chuongDefeat,chuongInteract,
  chuongRespawn,chuongRewards,chuongHaunt,chuongQuests,chuongHint,
} from '../game/chuong-world.mjs';

const prior={win:true,cryptCleared:true,cryptEntered:true,senFallen:true,vow:'return',
  oath:true,bosses:['husk','undertow']};
const world=(raw={})=>createChuong(prior,{version:1,...raw});
const bells={reed:true,dew:true,fallen:['reed-guard','dew-guard']};
const both={...bells,braid:true};
const fully={...both,fort:true,heard:true,child:true,barter:true,decree:true,village:true,
  pledge:'seal',rescue:true,mask:'execute',fallen:[...both.fallen,'dry-post','mask-broken','jailer']};
const item=id=>chuongFindings.find(x=>x.id===id);
const enemy=id=>chuongFighters.find(x=>x.id===id);
const diff=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Test actual collider, not an advisory route graph. Cardinal half-metre steps
// permit measuring both the locked and unlocked shortest paths. Verify paths
// intended for gameplay a second time through the swept movement function.
function explore(s,start,goal=null) {
  assert.ok(chuongWalk(start.x,start.z,s),JSON.stringify(start));
  const code=(x,z)=>x+z*1000,first={x:Math.round(start.x*2)/2,z:Math.round(start.z*2)/2,d:0};
  const queue=[first],seen=new Set([code(first.x,first.z)]);
  for(let i=0;i<queue.length;i++) {
    const a=queue[i];
    if(goal && diff(a,goal)<.61)return a;
    for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]) {
      const x=a.x+dx,z=a.z+dz,k=code(x,z);
      if(seen.has(k))continue;
      if(!chuongWalk(x,z,s)){seen.add(k);continue}
      if(![.125,.25,.375,.5,.625,.75,.875].every(t=>chuongWalk(x-dx*t,z-dz*t,s)))continue;
      seen.add(k);queue.push({x,z,d:a.d+.5,pre:a});
    }
  }
  return goal?null:queue;
}
function length(s,start,goal){return explore(s,start,goal)?.d??Infinity}
function walk(s,p,goal) {
  assert.ok(goal,'Missing marker or enemy in active scene');
  const end=explore(s,p,goal);
  assert.ok(end,goal.id+' inaccessible from '+JSON.stringify(p));
  const path=[];
  for(let a=end;a;a=a.pre)path.push(a);
  for(const a of path.reverse()) {
    moveChuong(p,a.x-p.x,a.z-p.z,s);
    assert.ok(diff(p,a)<.001,'Swept walk rejected path to '+goal.id+' near '+[p.x,p.z]);
  }
}
// No teleport shortcuts here. Death messages only stand in for the host
// combat system after the player reaches that enemy's real spawn location.
function journey(vow=prior.vow) {
  const base={...prior,vow};
  let {state:s,warp:p}=enterChuong(base,chuongEntrance);
  const apply=res=>{
    assert.ok(res.ok,res.reason); s=res.state;
    if(res.warp)p={...res.warp};
    assert.deepEqual(createChuong(base,JSON.parse(JSON.stringify(s))),s,'progress must survive save');
    assert.ok(chuongWalk(p.x,p.z,s),'transition stranded the player');
    return res;
  };
  return {
    get s(){return s},get p(){return p},
    die(){return apply(chuongRespawn(s))},
    use(id,d=''){
      const a=chuongScene(s).markers.find(v=>v.id===id);
      assert.ok(a,'inactive marker '+id);
      walk(s,p,a);
      assert.equal(nearestChuong(p,s)?.id,id);
      return apply(chuongInteract(s,p,id,d));
    },
    win(id){
      const a=chuongScene(s).fighters.find(v=>v.id===id);
      assert.ok(a,'inactive enemy '+id);
      walk(s,p,a);
      return apply(chuongDefeat(s,p,{...a,hp:0}));
    },
  };
}
test('Giếng Triều entrance requires the V1 ending, a real doorway and the correct realm',()=>{
  assert.ok(cryptWalk(chuongEntrance.x,chuongEntrance.z,prior));
  assert.ok(canEnterChuong({...prior,vow:'keep'}));
  for(const bad of [{}, {win:false},{cryptCleared:false},{oath:false},{vow:'bogus'},
      {bosses:['husk']},{senFallen:false},{cryptEntered:false}]) {
    const q=Object.keys(bad).length?{...prior,...bad}:{};
    const res=enterChuong(q,chuongEntrance,fully);
    assert.ok(!res.ok);
    assert.equal(chuongScene(res.state).markers.length,0);
    assert.equal(chuongWalk(0,68,res.state),false);
    assert.deepEqual(chuongRewards(res.state),[]);
  }
  assert.ok(!enterChuong(prior,chuongSpawn).ok);
  assert.ok(!enterChuong(prior,{...chuongEntrance,realm:'surface'}).ok);
  const state=world();
  assert.deepEqual(chuongInteract(state,item('return'),'return').warp,chuongReturn);
  assert.ok(!chuongInteract(state,item('return'),'return','',true).ok);
});
test('Ringing the fork really swaps paths; no north or dungeon bypass on single bell or stale layer',()=>{
  const w=world(),e=chuongInteract(w,item('fork'),'fork').state;
  assert.equal(w.tone,'west');assert.equal(e.tone,'east');
  for(const [s,yes,no] of [[w,'climb','sink'],[e,'sink','climb']]) {
    assert.ok(Number.isFinite(length(s,chuongSpawn,item(yes))));
    assert.equal(length(s,chuongSpawn,item(no)),Infinity);
    assert.equal(length(s,chuongSpawn,chuongRooms.grave),Infinity);
    assert.ok(!chuongInteract(s,item(no),no).ok);
    assert.ok(!chuongInteract(s,chuongSpawn,'fork').ok);
    assert.ok(!chuongInteract(s,{...item('fork'),layer:'well'},'fork').ok);
    assert.equal(chuongLand(0,18,s)>0,true);
    assert.equal(chuongRoomAt(chuongSpawn,s),chuongRooms.ford);
  }
  assert.ok(!chuongInteract(e,item('sink'),'sink').ok);
  assert.ok(!chuongWalk(40,55,e));
  assert.ok(chuongWalk(40,55,chuongInteract(e,item('listen'),'listen').state));
  for(const tone of ['west','east'])for(const missing of ['reed','dew']){
    const s=world({...both,tone,[missing]:false,rope:'bridge',mask:'execute',win:true});
    assert.equal(length(s,chuongSpawn,chuongRooms.grave),Infinity);
    assert.equal(s.rope,'');assert.equal(s.mask,'');assert.ok(!s.win);
  }
});
test('No wall or wrong-layer shortcuts by large movement, dash or invalid numeric input',()=>{
  const s=world({tone:'east'}),p={...item('sink')};
  moveChuong(p,0,-9.2,s);
  assert.ok(p.z>44,'crossed the entire solid well in one dash');
  const keep={...p};
  for(const n of [NaN,Infinity,-Infinity,Number.MAX_VALUE]) {
    assert.ok(!moveChuong(p,n,0,s));
    assert.deepEqual(p,keep);
  }
  assert.ok(!moveChuong({...p,layer:'canopy'},1,0,s));
  const c=world({layer:'canopy'});
  assert.equal(chuongWalk(-24,29.5,c),true);
  assert.equal(chuongWalk(-22.91,29.5,c),false);
  assert.equal(chuongHeightAt(-24,29.5,c),5.4);
  assert.equal(chuongHeightAt(25,44.6,world({...both,tone:'east',layer:'well'})),-7.2);
  assert.ok(!chuongInteract(c,item('climb'),'climb').ok);
  assert.ok(!chuongInteract(s,item('lift'),'lift').ok);
});
test('Every active interaction and enemy can be reached in the sweep of world variants',()=>{
  const cases=[
    {},{night:true,heard:true,tone:'east'}, {...both},{...fully,tone:'east',rope:'light',mask:'mercy'},
    {...fully,tone:'west',rope:'bridge',flag:true,fallen:[...fully.fallen,'watchman']},
    {layer:'canopy'},{...both,tone:'east',layer:'well'},
    {...both,tone:'east',layer:'well',pledge:'seal'},
    {...both,tone:'east',layer:'well',pledge:'give'},
    {...fully,tone:'east',layer:'well',vault:true},
  ];
  for(const raw of cases) {
    const s=world(raw),sc=chuongScene(s);
    const start=s.layer==='forest'?chuongSpawn:s.layer==='canopy'?item('down'):item('lift');
    const points=explore(s,start);
    for(const item of [...sc.markers,...sc.fighters]){
      assert.ok(chuongWalk(item.x,item.z,s),item.id+' intersects a prop');
      assert.ok(points.some(p=>diff(p,item)<.61),item.id+' unreachable '+JSON.stringify(raw));
    }
  }
});
test('Both tones lead north; the one rope cuts real walking distance OR saves at the grave',()=>{
  for(const tone of ['west','east']) {
    const s=world({...both,tone});
    assert.ok(Number.isFinite(length(s,chuongSpawn,chuongRooms.grave)));
    assert.equal(length(s,chuongSpawn,chuongRooms.temple),Infinity);
    const boat=chuongScene(s).actors.find(a=>a.id==='ferry');
    const a=chuongInteract(s,boat,'ferry','bridge').state;
    const b=chuongInteract(s,boat,'ferry','light').state;
    const shortcut=length(a,item('fork'),chuongRooms.grave),normal=length(b,item('fork'),chuongRooms.grave);
    assert.ok(shortcut+23<normal,JSON.stringify({shortcut,normal}));
    assert.equal(chuongInteract(a,boat,'ferry','light').state,a);
    assert.ok(!chuongInteract(a,item('rest-north'),'rest-north').ok);
    const lit=chuongInteract(b,item('rest-north'),'rest-north').state;
    assert.equal(chuongRespawn(lit).warp.z,16);
    assert.equal(chuongRespawn(a).warp.z,72);
    assert.equal(length(a,item('fork'),chuongRooms.temple),Infinity);
  }
});
test('Minimal east-first chapter route avoids all side quests and never teleports past a locked gate',()=>{
  const t=journey();
  t.use('fork');t.win('dew-guard');t.use('dew');
  t.use('fork');t.use('climb');t.win('reed-guard');t.use('reed');t.use('down');
  assert.ok(!chuongInteract(t.s,item('finish'),'finish').ok);
  t.win('mask-broken');t.use('mask','mercy');
  assert.ok(!t.s.mask);
  assert.ok(!chuongWalk(0,-8,t.s));
  t.use('leaves','credit');t.use('mask','mercy');
  assert.ok(chuongWalk(0,-8,t.s));
  t.win('mist-lord');t.use('finish');
  assert.equal(t.s.mask,'mercy');
  assert.ok(t.s.win);assert.equal(t.s.pledge,'');
  assert.deepEqual(chuongRewards(t.s),['reed-tone','dew-tone','mask-broken','mask-mercy','mist-lord']);
});
test('Western fort, banner lift, child, requested evidence, night hunt, smith rescue, mercy and chimney',()=>{
  const t=journey();
  t.win('dry-post');t.use('fort');t.use('climb');t.use('braid');t.win('watchman');
  t.use('watch');t.use('watch');assert.equal(t.s.layer,'forest');
  t.use('tail');t.win('reed-guard');t.use('reed');t.use('down');
  t.use('lamp','wait');t.use('moth');t.use('coat');t.win('bell-hunt');t.use('leaves','barter');
  assert.deepEqual(t.use('leaves','shop').events,[{kind:'shop',id:'leaves'}]);
  t.use('fork');t.use('listen');t.use('ghost','ring');
  assert.equal(t.s.child,false);
  t.use('ghost','silence');t.use('fireflies');t.win('dew-guard');t.use('dew');
  t.use('decree');t.use('village','wind-dew');t.win('mask-broken');t.use('ferry','light');
  const options=t.use('mask').events[0].options;
  assert.deepEqual(options.map(a=>a.id),['mercy','execute','shatter']);
  t.use('mask','mercy');t.use('summon');t.use('sink');t.use('ash','seal');
  t.win('jailer');t.use('captive');t.use('shaft');t.use('shaft');
  assert.equal(t.s.layer,'forest');assert.deepEqual(t.use('coal').events,[{kind:'forge',id:'coal'}]);
  assert.ok(t.s.rescue&&t.s.mask==='mercy'&&t.s.chimney&&t.s.flag);
  assert.ok(!t.s.vault);
  assert.ok(chuongRewards(t.s).includes('memories-complete'));
  assert.ok(!chuongRewards(t.s).includes('anvil-fall'));
});
test('Opposite pledge spawns the adversary not the smith. Execution, and only execution, opens the vault',()=>{
  const t=journey();
  t.use('fork');t.win('dew-guard');t.use('dew');t.use('sink');t.use('ash','give');
  assert.ok(!chuongScene(t.s).markers.some(x=>x.id==='captive'));
  assert.ok(!chuongWalk(-8,6,t.s));
  t.win('anvil-fall');t.use('lift');t.use('leaves','barter');
  assert.ok(!chuongScene(t.s).actors.some(a=>a.id==='coal'));
  for(const mask of ['mercy','execute','shatter']) {
    let s=world({...fully,mask:'',tone:'east',pledge:'give',fallen:[...fully.fallen,'anvil-fall']});
    const a=chuongScene(s).actors.find(a=>a.id==='mask');
    s=chuongInteract(s,a,'mask',mask).state;
    assert.equal(s.mask,mask);
    assert.ok(!chuongInteract(s,a,'mask','mercy').ok);
    const haunt=chuongHaunt(s);
    assert.equal(haunt.length,mask==='shatter'?2:0);
    for(const f of haunt)assert.ok(canWalk(f.x,f.z,{arena:true,gate:true}));
    s=chuongInteract(s,item('sink'),'sink').state;
    assert.ok(!chuongWalk(-8,6,s));
    const unlock=chuongInteract(s,item('vault'),'vault');
    assert.equal(unlock.ok,mask==='execute');
    assert.equal(Number.isFinite(length(unlock.state,item('lift'),chuongRooms.tomb)),mask==='execute');
    if(mask==='execute') {
      const e=enemy('hollow-below');
      const result=chuongDefeat(unlock.state,e,{...e,hp:0});
      assert.ok(chuongRewards(result.state).includes('hollow-below'));
    }
  }
});
test('No stale NPC, invalid enemy or duplicated death can grant progression',()=>{
  const s=world(),e=enemy('dry-post');
  for(const invalid of [e,{...e,hp:0,layer:'well'},{...e,hp:0,id:'hollow-below'},
      {...e,hp:0,x:0,z:68},{...e,hp:0,x:NaN}])assert.ok(!chuongDefeat(s,e,invalid).ok);
  assert.ok(!chuongDefeat(s,chuongSpawn,{...e,hp:0}).ok);
  const result=chuongDefeat(s,e,{...e,hp:0});
  assert.ok(result.ok);
  assert.ok(!chuongDefeat(result.state,e,{...e,hp:0}).ok);
  assert.equal(s.fallen.length,0);
  const bad=world({...fully,reed:false,dew:false,layer:'well',rope:'bridge',vault:true,win:true,
      checkpoint:'grave',fallen:['hollow-below','mist-lord','anvil-fall','__proto__','jailer','mask-broken']});
  assert.deepEqual(chuongRewards(bad),[]);
  assert.equal(bad.layer,'forest');assert.equal(bad.checkpoint,'ford');
  assert.ok(!bad.mask&&!bad.rope&&!bad.vault&&!bad.win);
  const none=world({...fully,fort:false,barter:false,village:false,win:true,fallen:[...fully.fallen,'mist-lord']});
  assert.equal(none.mask,'');assert.equal(none.win,false);assert.ok(!none.fallen.includes('mist-lord'));
  for(const key of ['fort','child','barter','village']){
    const sparse=world({...fully,[key]:false});
    assert.equal(sparse.mask,'execute');
    assert.ok(!chuongRewards(sparse).includes('memories-complete'));
  }
});

test('Night tracks require a return by day, the injured must be carried without ringing, scales reveal a dealer',()=>{
  const t=journey();
  t.use('lamp','wait');
  assert.ok(!chuongScene(t.s).fighters.some(e=>e.id==='bell-hunt'));
  t.use('tracks');t.use('trail');
  assert.ok(!chuongWalk(-39,51,t.s));
  t.use('lamp','wait');t.win('swordsman');t.use('spars');
  t.use('climb');t.win('watchman');t.use('wounded');
  assert.equal(t.s.patient,'carry');
  assert.equal(chuongRespawn(t.s).state.patient,'');
  assert.ok(!chuongInteract(t.s,item('down'),'down').ok);
  t.win('reed-guard');t.use('reed');
  assert.equal(t.s.patient,'');assert.equal(t.s.reed,false);
  t.use('wounded');t.use('hammock');
  assert.equal(t.s.patient,'safe');
  t.die();
  assert.equal(t.s.layer,'canopy');assert.equal(t.s.checkpoint,'hammock');
  t.use('reed');t.use('down');t.use('fork');t.win('dew-guard');t.use('dew');
  t.use('sink');t.use('weight');t.use('lift');
  assert.ok(!chuongInteract(t.s,item('balance'),'balance','left').ok);
  t.use('balance','right');
  assert.equal(t.use('dealer').events[0].kind,'dialogue');
  for(const key of ['scale','aid','track'])assert.equal(chuongQuests(t.s).find(a=>a.id===key).status,'done',key);
});

test('All five memories open a new moonlit grave even after an early verdict. Light toggles cannot bypass it',()=>{
  const t=journey('keep');
  t.use('leaves','steal');t.use('climb');t.win('reed-guard');t.use('reed');
  t.use('down');t.use('fork');t.win('dew-guard');t.use('dew');t.win('mask-broken');t.use('mask','shatter');
  assert.ok(!chuongScene(t.s).markers.some(m=>m.id==='shadow'));
  t.use('decree');t.use('village','wind-dew');
  t.use('fork');t.win('dry-post');t.use('fort');
  t.use('fork');t.use('listen');t.use('ghost','silence');
  assert.ok(chuongRewards(t.s).includes('memories-complete'));
  assert.ok(!chuongInteract(t.s,item('shadow'),'shadow','together').ok);
  t.use('lamp','wait');
  assert.ok(!chuongInteract(t.s,item('shadow'),'shadow','apart').ok);
  t.use('shadow','together');t.use('sleeper');
  assert.equal(t.s.shade,true);assert.ok(chuongWalk(-20,0,t.s));
  t.use('lamp','wait');assert.ok(!chuongWalk(-20,0,t.s));
  assert.ok(t.s.shade);assert.equal(t.s.mask,'shatter');
  assert.equal(chuongQuests(t.s).find(x=>x.id==='shade').status,'done');
});

test('All 18 vow × merchant × judgment paths from the entrance to boss, with respawn, save roundtrip and return',()=>{
  for(const vow of ['keep','return'])for(const trade of ['credit','steal','barter'])for(const mask of ['mercy','execute','shatter']) {
    const t=journey(vow);
    assert.ok(chuongHint(t.s).length>0);
    if(trade==='barter') {
      t.use('lamp','wait');t.use('moth');t.use('coat');t.win('bell-hunt');
    }
    t.use('leaves',trade);
    t.use('climb');t.win('reed-guard');t.use('reed');t.use('down');
    t.use('fork');t.win('dew-guard');t.use('dew');
    t.win('mask-broken');
    assert.ok(!chuongWalk(0,-8,t.s));
    t.use('mask',mask);t.die();
    assert.equal(t.s.trade,trade);assert.equal(t.s.mask,mask);
    assert.equal(chuongHaunt(t.s).length,mask==='shatter'?2:0);
    if(mask==='execute') {
      t.use('sink');t.use('ash','give');t.win('anvil-fall');
      t.use('vault');t.win('hollow-below');t.use('lift');
    }else if(mask==='mercy') {
      assert.ok(t.use('summon').events[0].lines[0].includes('T'));
    }
    t.win('mist-lord');
    assert.ok(!t.s.win);
    t.use('finish');
    assert.ok(t.s.win);
    assert.ok(chuongHint(t.s).includes('Giếng Triều'));
    assert.ok(!chuongRewards(t.s).includes('memories-complete'));
    assert.deepEqual(chuongRewards(t.s).filter(x=>x.startsWith('mask-')),['mask-broken','mask-'+mask]);
    assert.equal(chuongQuests(t.s).find(x=>x.id==='lord').status,'done');
    t.die();
    const back=chuongInteract(t.s,item('return'),'return');
    assert.deepEqual(back.warp,chuongReturn);
    const next=enterChuong({...prior,vow},back.warp,back.state);
    assert.ok(next.ok&&next.state.win);assert.equal(next.state.mask,mask);
  }
});

test('A complete journey discharges every authored quest via its interaction and checks the immutable journal',()=>{
  const t=journey();
  const journal=()=>chuongQuests(t.s);
  const before=JSON.stringify(t.s);
  assert.ok(journal().every(q=>q.status!=='done'));
  assert.ok(journal().filter(q=>q.status==='hidden').every(q=>!q.objective&&!q.reward));
  assert.equal(new Set(journal().map(q=>q.id)).size,journal().length);
  assert.equal(JSON.stringify(t.s),before);
  t.use('lamp','wait');t.use('moth');t.use('coat');t.win('bell-hunt');
  t.use('leaves','barter');t.use('tracks');t.use('trail');t.win('dry-post');t.use('fort');
  t.use('lamp','wait');t.win('swordsman');
  t.use('climb');t.win('watchman');t.use('wounded');t.use('hammock');
  t.use('braid');t.win('reed-guard');t.use('reed');t.use('watch');t.use('watch');
  t.use('lamp','wait');t.use('fork');
  assert.ok(!chuongScene({...t.s,layer:'canopy'}).routes.length);
  t.use('listen');t.use('ghost','silence');t.use('fireflies');
  t.win('dew-guard');t.use('dew');t.use('decree');t.use('village','wind-dew');
  t.win('mask-broken');t.use('ferry','bridge');t.use('mask','execute');
  t.use('shadow','together');t.use('sleeper');
  t.use('sink');t.use('weight');t.use('ash','seal');t.win('jailer');t.use('captive');
  t.use('vault');t.win('hollow-below');t.use('shaft');t.use('shaft');
  t.use('balance','right');t.use('dealer');
  t.win('mist-lord');t.use('finish');
  const unfinished=journal().filter(q=>q.status!=='done');
  assert.deepEqual(unfinished,[]);
  assert.equal(journal().length,15);
  assert.ok(nearEnd(journal()));
  function nearEnd(entries) {
    const single=entries.filter(q=>q.id==='sentence');
    return single.length===1&&entries.every(q=>q.objective&&q.reward);
  }
});
