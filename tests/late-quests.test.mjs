import test from 'node:test';
import assert from 'node:assert/strict';
import {createObservedLedger} from '../game/late-ledger.mjs';
import {LATE_REGIONS,LATE_LOWER_MARKERS,createLateWorld,lateScene,lateLowerScene,lateIntent,lateDefeat,lateWalk} from '../game/late-world.mjs';
import {lateArrival,lateChoices,lateEncounter,lateHint,lateJournal,lateOutcome,lateWords} from '../game/late-quests.mjs';

const D='dam-vong', F='rung-chuong-mu', C='kinh-thanh-tro',
  P='thien-son-vo', S='bien-guong', H='dia-cung-vo-danh', N='nguyet-dai';
const fixture=(vow,mask)=>({
  profile:{win:true,gate:true,seals:['non','ran'],seen:true,senFallen:true,drained:true,
    cryptEntered:true,cryptCleared:true,bosses:['husk','undertow'],bellOwned:true,vow,oath:true},
  chuong:{win:true,reed:true,dew:true,fort:false,village:true,decree:true,mask,
    fallen:['reed-guard','dew-guard','mask-broken','mist-lord']},
});
const allTargets = new Set(Object.values({...LATE_LOWER_MARKERS,...LATE_REGIONS})
  .flatMap(r=>[...r.findings,...r.fighters,...(r.actors||[])]).map(a=>a.id));
const physical = (w)=>lateScene(w)||lateLowerScene(w);
const near = (w,mark,check)=>{
  // These tests drive the actual geometry/observation API at a reachable
  // spot. Positioning near actors is a fixture, not an end-to-end playthrough.
  const offsets=[[0,0]];
  for(let r=.25;r<=2.55;r+=.25)for(let angle=0;angle<Math.PI*2;angle+=Math.PI/10)
    offsets.push([r*Math.cos(angle),r*Math.sin(angle)]);
  for(const [x,z] of offsets){
    const p={x:mark.x+x,z:mark.z+z,region:w.region};
    if((!lateScene(w)||lateWalk(p.x,p.z,w))&&check(p))return p;
  }
  throw new Error('Không tìm được điểm tương tác: '+mark.id);
};
function harness(vow='return',mask='mercy'){
  const source=fixture(vow,mask), ledger=createObservedLedger(source), {api}=ledger;
  assert.equal(ledger.failure,'');
  assert.equal(ledger.state.region,F);
  function interaction(id,value='',engaged=false){
    const w=createLateWorld(api,ledger.state);
    const scene=physical(w);
    const marker=scene.markers.find(m=>m.id===id);
    if(!marker)return {ok:false,reason:'target-unavailable'};
    let result;
    const p=near(w,marker,p=>{
      const attempt=lateIntent(w,p,id,value,engaged);
      if(attempt.reason==='too-far-or-hidden')return false;
      result=attempt;return true;
    });
    return {result,ctx:{region:w.region,p,target:marker}};
  }
  function finish(intent,ctx){
    assert.ok(intent,JSON.stringify(ctx));
    const got=ledger.observe(intent,ctx);
    assert.equal(got.ok,true,JSON.stringify([intent,ctx,got]));
    const after=lateOutcome(api,got.previous,got.state);
    assert.notEqual(after,null);
    assert.ok(after.receiptId);
    return after;
  }
  function tap(id,value=''){
    const {result,ctx}=interaction(id,value);
    assert.equal(result?.ok,true,JSON.stringify([id,result]));
    return finish(result.intent,ctx);
  }
  function strike(id){
    const w=createLateWorld(api,ledger.state);
    const enemy=physical(w).fighters.find(m=>m.id===id);
    assert.ok(enemy,id+' is not active in '+w.region);
    const p=near(w,enemy,p=>lateDefeat(w,p,{...enemy,hp:0}).ok);
    const result=lateDefeat(w,p,{...enemy,hp:0});
    assert.equal(result.ok,true,JSON.stringify(result));
    return finish(result.intent,{region:w.region,p,target:{...enemy,hp:0}});
  }
  return {source,ledger,api,tap,strike,interaction,get state(){return ledger.state},
    get scene(){const world=createLateWorld(api,ledger.state);return physical(world)},
    get journal(){return lateJournal(api,ledger.state)},
    hint:()=>lateHint(api,ledger.state),
  };
}
function capital(h,faction='ash',{witness=false}={}){
  h.tap('ash-road');
  h.tap('ash-court',faction);
  h.tap(faction==='ash'?'fallen-banner':'debt-ledger');
  h.strike('faceless-general');
  h.tap('ridge-writ');
  if(witness){h.tap('ash-survivor');h.tap('public-debts');h.tap('common-table');}
  h.tap(faction==='ash'?'red-stairs':'white-lift');
}
function mountain(h,{pilgrim=false}={}){
  h.tap('sky-tethers');
  if(pilgrim)h.tap('cloud-refuge');
  h.strike('chained-dragon');
  h.tap('spring-sluice');
  h.tap('spring-path');
}
function mirror(h){
  h.strike('still-water-double');
  h.tap('star-map');
}
function palace(h){
  h.tap('star-stairs');
  h.strike('stair-warden');
  h.strike('first-shadow');
  return h.strike('nail-king');
}
function seen(h,region,size){
  const cards=lateJournal(h.api,h.state,region);
  assert.equal(cards.length,size,region+' '+cards.map(c=>c.id));
  assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
  for(const c of cards){
    assert.ok(c.objective.length>8 && c.reward.length>4,c.id);
    assert.ok(c.progress>=0&&c.progress<=1);
    assert.ok(!c.target||allTargets.has(c.target),c.id+' → '+c.target);
  }
  return cards;
}

test('Only authentic, visited regions produce cards, NPC copy and decisions; forged UI flags do not',()=>{
  const h=harness();
  assert.deepEqual(lateJournal(h.api,h.state,C),[]);
  assert.equal(lateWords(h.api,h.state,'ash-court'),null);
  assert.deepEqual(lateChoices(h.api,h.state,'ash-court'),[]);
  assert.match(h.hint(),/Kinh Thành/);
  assert.equal(lateArrival(h.api,{...h.state,region:N,ending:{id:'hai-trang'}}),null);
  assert.equal(lateOutcome(h.api,h.state,{...h.state,ending:{id:'hai-trang'}}),null);
  assert.ok(Object.isFrozen(lateJournal(h.api,h.state,C)));
  assert.ok(Object.isFrozen(lateEncounter('chained-dragon').lines));
  assert.equal(lateEncounter('__proto__'),null);
});

test('City choice is localized, belongs at Án Cũ, and holds real alternative roads and combat loot',()=>{
  for (const side of ['ash','lime']){
    const h=harness();
    const before=h.state;
    const arrival=h.tap('ash-road');
    assert.equal(arrival.arrival.kicker,'KINH THÀNH TRO');
    assert.notEqual(before,h.state);
    assert.equal(lateOutcome(h.api,before,h.state).receiptId,arrival.receiptId);
    assert.match(h.hint(),/Án Cũ/);
    const p=h.interaction('ash-court');
    assert.equal(p.result.reason,'choice-needed');
    assert.equal(h.interaction('ash-court',side,true).result.reason,'engaged');
    assert.deepEqual(lateChoices(h.api,h.state,'ash-court').map(c=>c.id),p.result.options.map(c=>c.id));
    assert.equal(h.state.decisions.faction,'');
    const chosen=h.tap('ash-court',side);
    assert.equal(chosen.victory,null);
    assert.equal(lateChoices(h.api,h.state,'ash-court').length,0);
    const banner=side==='ash'?'fallen-banner':'debt-ledger';
    const outcome=h.tap(banner);
    assert.deepEqual(outcome.changed.gear,side==='ash'?['ash-spear']:['lime-fan']);
    assert.match(h.hint(),/Đại Tướng/);
    h.strike('faceless-general');
    assert.match(h.hint(),/lệnh thông hành/);
    h.tap('ridge-writ');
    assert.equal(h.scene.markers.some(m=>m.id===(side==='ash'?'red-stairs':'white-lift')&&m.open),true);
    h.tap('ash-survivor');h.tap('public-debts');
    const meeting=h.tap('common-table');
    assert.ok(meeting.changed.world.includes('city-shared-kiln'));
    assert.ok(h.scene.actors.some(x=>x.id==='kiln-smith'));
    const choiceGate=side==='ash'?'red-stairs':'white-lift';
    h.tap(choiceGate);
    const journal=seen(h,C,4);
    assert.ok(journal.every(c=>c.status==='done'));
    assert.equal(h.state.region,P);
  }
});

test('Peak rescue visibly changes the am, keeps four distinct objectives and opens only earned routes',()=>{
  const h=harness();
  capital(h);
  assert.equal(h.scene.markers.some(m=>m.id==='refuge-rest'),false);
  h.tap('sky-tethers');
  const rescued=h.tap('cloud-refuge');
  assert.ok(rescued.changed.world.includes('peak-refuge-open'));
  assert.ok(h.scene.markers.some(m=>m.id==='refuge-rest'));
  assert.ok(h.scene.actors.some(x=>x.id==='pilgrim-vendor'));
  assert.equal(h.scene.portals.some(m=>m.id==='spring-path'&&m.open),false);
  assert.deepEqual(h.strike('chained-dragon').changed.gear,['dragon']);
  const water=h.tap('spring-sluice');
  assert.ok(water.changed.opened.includes('peak-sea'));
  assert.ok(h.scene.portals.some(m=>m.id==='spring-path'&&m.open));
  assert.ok(seen(h,P,4).every(r=>r.status==='done'));
});

test('Sea journal propels a real return to Sen, with no hidden portal in the journal until found',()=>{
  const h=harness('return');
  capital(h);mountain(h);
  h.strike('still-water-double');
  h.tap('star-map');
  const before=seen(h,S,4);
  const quiet=before.find(r=>r.id==='sea-hidden');
  assert.equal(quiet.status,'open');
  assert.equal(quiet.target,'');
  assert.doesNotMatch(quiet.objective+quiet.reward,/Địa Cung/);
  assert.ok(!h.scene.portals.some(m=>m.route==='sea-deep'));
  const object=h.tap('unbroken-lotus');
  assert.ok(object.changed.keys.includes('bong-sen'));
  h.tap('drained-canal');
  assert.equal(h.state.region,D);
  assert.ok(h.scene.fighters.some(m=>m.id==='sen-memory'));
  assert.match(h.journal[0].objective,/Điện Hoa/);
  const ren=h.strike('sen-memory');
  assert.ok(ren.changed.used.includes('bong-sen'));
  assert.ok(ren.changed.world.includes('sen-remembered'));
  assert.ok(h.state.world.includes('dam-water-down'));
  assert.equal(h.scene.fighters.some(m=>m.id==='sen-memory'),false);
  h.tap('canal-well');
  const after=seen(h,S,4);
  assert.equal(after.find(r=>r.id==='sea-sen').status,'done');
});

test('Deep layout opens a named two-way shortcut only from actual physical actions',()=>{
  const h=harness();
  capital(h);mountain(h);mirror(h);
  const clue=h.tap('blank-headstone');
  assert.ok(clue.changed.opened.includes('sea-deep'));
  h.tap('blank-headstone');
  assert.match(h.hint(),/Vách|tường/);
  const first=seen(h,H,1);
  assert.equal(first[0].target,'unscripted-wall');
  h.tap('unscripted-wall');
  h.strike('nameless-warden');
  const prize=h.tap('first-roster');
  assert.ok(prize.changed.keys.includes('trang-so-dau'));
  assert.ok(prize.changed.gear.includes('nameless'));
  const opening=h.tap('root-door');
  assert.ok(opening.changed.opened.includes('deep-peak'));
  assert.ok(seen(h,H,4).every(r=>r.status==='done'));
  h.tap('root-door');
  assert.equal(h.state.region,P);
  h.tap('root-stair');
  assert.equal(h.state.region,H);
});

test('Only an in-world rite can open a victory overlay; three results instead of one generic caption',()=>{
  const pictures=new Set(), titles=new Set(), staging=new Set();
  for (const mode of ['watch','light','release']){
    const restore=mode==='light', release=mode==='release';
    const h=harness(restore?'return':'keep',release?'shatter':'mercy');
    capital(h,'lime',{witness:restore});
    mountain(h);mirror(h);
    if(restore){
      h.tap('unbroken-lotus');h.tap('drained-canal');h.strike('sen-memory');h.tap('canal-well');
    }
    if(release){
      h.tap('blank-headstone');h.tap('blank-headstone');h.tap('unscripted-wall');h.strike('nameless-warden');
      h.tap('first-roster');h.tap('oar-lintel');h.tap('drained-canal');h.strike('ford-curse');
      h.strike('mirror-curse');h.tap('ben-den-vigil');h.tap('canal-well');
    }
    const fight=palace(h), postBoss=h.state;
    assert.equal(fight.victory,null);
    assert.equal(postBoss.ending,null);
    assert.equal(seen(h,N,4).at(-1).status,'active');
    const marker=restore?'two-moon-channel':release?'last-nail':'empty-seat';
    assert.equal(h.scene.markers.some(m=>m.id===marker),true);
    assert.equal(seen(h,N,4).at(-1).target,marker);
    const inaccessible=restore?'last-nail':'two-moon-channel';
    assert.equal(h.interaction(inaccessible).reason,'target-unavailable');
    assert.equal(lateChoices(h.api,h.state,marker).length,0);
    assert.equal(lateWords(h.api,h.state,marker).lines.length,1);
    assert.equal(lateOutcome(h.api, postBoss, {...postBoss,ending:{id:'hai-trang'}}),null);
    const concluded=h.tap(marker);
    assert.ok(concluded.victory);
    assert.equal(concluded.victory.id,h.state.ending.id);
    assert.equal(concluded.victory.lines.length,2);
    assert.match(concluded.victory.kicker,/KẾT THÚC/);
    assert.equal(seen(h,N,4).at(-1).status,'done');
    assert.ok(h.state.keepsakes.length===1);
    const stored=h.ledger.pack();
    const next=createObservedLedger({...h.source,saved:stored});
    assert.deepEqual(next.state.ending,h.state.ending);
    assert.equal(lateOutcome(next.api,postBoss,next.state),null);
    assert.equal(lateOutcome(h.api,h.state,h.state),null);
    pictures.add(concluded.victory.scene);
    titles.add(concluded.victory.title);
    staging.add(concluded.victory.world);
    h.tap('low-pavilion');h.tap('drained-canal');
    assert.equal(lateOutcome(h.api,postBoss,postBoss),null);
    assert.notEqual(lateArrival(h.api,h.state).title,'Mực nước của đêm cũ');
  }
  assert.deepEqual([...pictures].sort(),['giu-bac','hai-trang','tra-ten']);
  assert.equal(titles.size,3);
  assert.equal(staging.size,3);
});
