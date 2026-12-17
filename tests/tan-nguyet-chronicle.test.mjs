import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {REGIONS, CONNECTIONS, createChronicle} from '../game/tan-nguyet-chronicle.mjs';

const D='dam-vong', F='rung-chuong-mu', C='kinh-thanh-tro',
  P='thien-son-vo', S='bien-guong', H='dia-cung-vo-danh', N='nguyet-dai';
const plain = o => JSON.parse(JSON.stringify(o));
const secret='test-host-evidence-only';
const sign=(record,key=secret)=>createHmac('sha256',key).update(JSON.stringify(record)).digest('hex');
const evidence = ({proof,...binding})=>proof===sign(binding);
function harness(config={}) {
  const run=config.run||'fixture-chronicle';
  const key=config.key||secret;
  const api=createChronicle({run,verifyReceipt:config.verifyReceipt||(({proof,...binding})=>proof===sign(binding,key))});
  let state=api.begin(), id=0;
  const testProof=(event,value)=> {
    const r=api.proposal(state,{event,value});
    assert.equal(r.ok,true,event+': '+JSON.stringify(r));
    const binding={...r.expected,id:'obs-'+(++id)};
    return {...binding,proof:sign(binding,key)};
  };
  const play=(event,value)=>{
    const r=testProof(event,value), result=api.record(state,r);
    assert.ok(result.ok,event+': '+JSON.stringify(result));
    state=result.state;
    return result.effects;
  };
  const check=(event,value)=>api.proposal(state,{event,value});
  const go=value=>play('cross',value);
  const series=(...steps)=>steps.forEach(step=>Array.isArray(step)?play(...step):play(step));
  return {api, testProof, play, check, go, series, get state(){return state}};
}

const forestMemory = h => h.series('forest-fort-ward','forest-fort','forest-listen','forest-child',
  ['forest-third','credit'],'forest-decree','forest-village');
const damSteps = ['dam-leaf','dam-mirror','dam-gate','dam-sen','dam-stairs','dam-husk','dam-bell'];
const dam = (h,vow='return')=>h.series(...damSteps,['dam-vow',vow],'dam-oath','dam-tide','dam-rite');
const forest = (h,mask='')=>{
  h.series('forest-dew-ward','forest-dew','forest-reed-ward','forest-reed','forest-mask-break');
  if (mask) forestMemory(h); else h.series('forest-decree','forest-village');
  h.play('forest-mask',mask||'mercy');
  h.series('forest-mist','forest-rite');
};
const city = (h,faction='ash',witness=false)=>{
  h.series(['city-faction',faction],faction==='ash'?'city-banner':'city-debt','city-general','city-writ');
  if (witness) h.series('city-ash-witness','city-lime-witness','city-witness');
};
const peak = h=>h.series('peak-tethers','peak-dragon','peak-water');
const sea = h=>h.series('sea-reflection','sea-sky');
const court = h=>h.series('court-ward','court-shadow','court-king');
const allCore = (h,{vow='return',mask='',faction='ash',witness=false}={})=>{
  dam(h,vow);h.go('dam-forest');
  forest(h,mask);h.go('forest-city');
  city(h,faction,witness);h.go('city-peak-'+faction);
  peak(h);h.go('peak-sea');sea(h);
};
const no = (h,event,value) => assert.equal(h.check(event,value).ok,false);
const done = (h,r) => assert.ok(h.state.completed.includes(r));
const sword = (h,id) => h.state.weapons.find(w=>w.id===id);
const output = (types,key,list)=>list.some(e=>e.type===types && e.id===key);

test('World uses the seven canonical regions, two ways out of most corridors, one hidden realm',()=>{
  assert.deepEqual(REGIONS.map(r=>r.id),[D,F,C,P,S,H,N]);
  assert.equal(new Set(CONNECTIONS.map(r=>r.route)).size,CONNECTIONS.length);
  assert.equal(REGIONS.filter(r=>r.optional).length,1);
  for (const {from,to,port,arrival} of CONNECTIONS) {
    assert.ok(REGIONS.find(r=>r.id===from));
    assert.ok(REGIONS.find(r=>r.id===to));
    assert.ok(CONNECTIONS.find(r=>r.from===to && r.to===from));
    assert.ok(port.length>2 && arrival.length>2);
  }
  const h=harness();
  assert.deepEqual(h.state.visited,[D]);
  assert.equal(h.api.routes(h.state).length,1);
  assert.equal(h.api.routes(h.state)[0].open,false);
  assert.ok(h.api.journal(h.state).some(e=>e.id==='dam-leaf'&&!e.done));
  assert.ok(!h.api.journal(h.state).some(e=>e.id==='dam-sen'));
  assert.ok(Object.isFrozen(REGIONS[0]));
  assert.ok(Object.isFrozen(CONNECTIONS[0].needs[0]));
  assert.ok(Object.isFrozen(h.api.routes(h.state)[0].missing));
});

test('A prompt, plain story flags, or plausible but unobserved interaction cannot grant progression',()=>{
  assert.throws(()=>createChronicle({run:'fixture'}),/verifier/);
  const h=harness();
  const before=h.state;
  assert.equal(h.api.record({...h.state,won:true},{id:'made-up',proof:'fake'}).code,'unknown-state');
  const offer=h.check('dam-leaf').expected;
  assert.equal(h.api.record(before,{...offer,id:'made-up',proof:'looks-valid'}).code,'world-proof');
  assert.equal(h.api.record(before,{...offer,id:'made-up',proof:'looks-valid',gate:true}).code,'world-proof');
  assert.equal(h.api.record(before,{...offer,id:'made-up',proof:'ñ'}).code,'receipt');
  assert.equal(h.api.record(before,{...offer,id:'made-up',proof:'looks-valid',kind:'merchant'}).code,'receipt-binding');
  assert.equal(h.api.restore({version:1,run:before.run,receipts:[],state:{ending:'hai-trang'}}).state.ending,null);
  no(h,'dam-gate');
  no(h,'dam-bell');
  no(h,'dam-vow','keep');
  no(h,'dam-rite');
  no(h,'cross','dam-forest');
  assert.deepEqual(h.state.completed,[]);
});

test('Each real-action request binds to run, step, region, subject, kind, preceding receipt and cycle',()=>{
  const h=harness();
  const p=h.testProof('dam-leaf');
  for (const [key,value] of Object.entries({
    run:'other',step:5,cycle:9,kind:'loot',region:F,subject:'sen',previous:'other',rank:1,
  })) {
    assert.equal(h.api.record(h.state,{...p,[key]:value}).code,'receipt-binding',key);
  }
  for (const [key,value] of Object.entries({id:'wrong-id',proof:'abcdecaf'})) {
    assert.equal(h.api.record(h.state,{...p,[key]:value}).code,'world-proof',key);
  }
  const prepared=h.state;
  const won=h.api.record(prepared,p);
  assert.equal(won.ok,true);
  assert.equal(h.api.record(prepared,p).code,'stale-state');
  assert.equal(h.api.record(won.state,p).code,'duplicate-receipt');
  assert.equal(h.api.begin(),won.state);
  assert.equal(h.api.proposal(won.state,{event:'dam-leaf'}).code,'already-done');
  const another=createChronicle({run:p.run,verifyReceipt:evidence});
  assert.equal(another.proposal(won.state,{event:'dam-sen'}).code,'unknown-state');
  assert.equal(another.restore(h.api.pack(won.state)).ok,true);
  assert.equal(another.record(another.begin(),p).code,'duplicate-receipt');
});

test('The passage to Rừng Chuông requires the last rite; vows are exclusive and return works',()=>{
  for (const v of ['return','keep']) {
    const h=harness();
    h.series(...damSteps);
    assert.ok(h.state.world.includes('dam-water-down'));
    assert.ok(sword(h,'reed'));
    assert.ok(!sword(h,'vow'));
    h.play('dam-vow',v);
    assert.equal(h.state.decisions.bell,v);
    assert.equal(!!sword(h,'bell'),v==='keep');
    assert.equal(h.state.awards.includes('ward'),v==='return');
    assert.equal(h.state.world.includes('ky-bridge-open'),v==='return');
    no(h,'dam-vow',v==='return'?'keep':'return');
    h.series('dam-oath','dam-tide');
    assert.ok(sword(h,'vow'));
    no(h,'cross','dam-forest');no(h,'forest-rite');
    h.play('dam-rite');
    h.go('dam-forest');
    assert.equal(h.state.region,F);
    h.go('forest-dam');
    assert.equal(h.state.arrival,'Giếng Triều');
    assert.deepEqual(h.state.visited,[D,F]);
    done(h,D);
  }
});

test('Forest judgement requires one remembered witness, not every clue; relic looting has a second gate',()=>{
  for (const mask of ['', 'mercy','execute','shatter']) {
    const h=harness();
    dam(h);h.go('dam-forest');
    no(h,'forest-dew');
    h.series('forest-dew-ward','forest-dew');
    no(h,'forest-mask-break');
    h.series('forest-reed-ward','forest-reed','forest-mask-break');
    no(h,'forest-mask','execute');no(h,'forest-tomb-ward');no(h,'forest-rite');
    no(h,'forest-mist');
    if (mask) {
      no(h,'forest-third','barter');
      h.play('forest-third','credit');
      assert.equal(h.state.decisions.merchant,'credit');
      no(h,'forest-third','steal');
      no(h,'forest-child');
      h.play('forest-mask',mask);
      no(h,'forest-round');
      h.series('forest-fort-ward','forest-fort','forest-listen','forest-child','forest-decree','forest-village','forest-round');
      no(h,'forest-mask',mask==='execute'?'mercy':'execute');
      assert.equal(h.state.world.includes('forest-summon-non'), mask==='mercy');
      assert.equal(h.state.world.includes('dam-haunted'), mask==='shatter');
      no(h,'forest-vault');no(h,'forest-tomb-ward');
      assert.equal(!!sword(h,'deathbell'),mask==='execute');
      if (mask==='execute') {
        h.series(['forest-smith-pledge','seal'],'forest-smith-guard','forest-smith-save','forest-vault');
        assert.equal(h.state.decisions.smith,'seal');
        assert.ok(h.state.world.includes('forest-smith-open'));
        const effects=h.play('forest-tomb-ward');
        assert.ok(output('award','hollow-below',effects));
      }
    } else {
      h.series('forest-decree','forest-village',['forest-mask','mercy']);
      no(h,'forest-round');
    }
    h.series('forest-mist','forest-rite');
    h.go('forest-city');done(h,F);
  }
});

test('Two capital approaches are genuinely asymmetric, but both return and reach the mountain',()=>{
  for (const faction of ['ash','lime']) {
    const h=harness();
    dam(h);h.go('dam-forest');forest(h);h.go('forest-city');
    no(h,'city-general');
    h.play('city-faction',faction);
    no(h,'city-faction',faction==='ash'?'lime':'ash');
    no(h,faction==='ash'?'city-debt':'city-banner');
    const good=faction==='ash'?'city-banner':'city-debt';
    assert.equal(sword(h,'ash-spear'),undefined);
    assert.equal(sword(h,'lime-fan'),undefined);
    h.play(good);
    no(h,'cross','city-peak-'+faction);
    h.series('city-general','city-writ');
    no(h,'cross','city-peak-'+(faction==='ash'?'lime':'ash'));
    h.go('city-peak-'+faction);
    no(h,'cross','peak-sea');
    h.go('peak-city-'+faction);
    assert.match(h.state.arrival,faction==='ash'?/Hội Tro/:/Hội Vôi/);
    h.go('city-peak-'+faction);
    peak(h);h.go('peak-sea');h.go('sea-peak');h.go('peak-sea');
    for (const r of [D,F,C,P]) done(h,r);
  }
});

test('Optional Biển Gương returns and guessed hidden corridors require exploration first',()=>{
  const h=harness();
  allCore(h);
  assert.equal(h.check('cross','sea-deep').code,'unseen-crossing');
  assert.ok(!h.api.routes(h.state).some(e=>e.route==='sea-deep'));
  assert.ok(!h.api.journal(h.state).some(e=>e.id==='sea-stone'));
  h.play('sea-stone');
  h.go('sea-deep');
  no(h,'deep-page');
  no(h,'cross','deep-peak');
  h.go('deep-sea');h.go('sea-dam');
  no(h,'dam-memory');
  h.go('dam-sea');h.go('sea-deep');
  h.play('deep-lesson');
  no(h,'deep-page');
  h.series('deep-warden','deep-page','deep-exit');
  h.go('deep-peak');h.go('peak-deep');h.go('deep-sea');
  done(h,H);
  assert.ok(sword(h,'nameless'));
  assert.ok(h.state.keys.includes('trang-so-dau'));
});

test('Ordinary ending needs the sequential court fights and physical event, not optional memories or a menu',()=>{
  const h=harness();
  allCore(h,{vow:'keep',faction:'lime'});h.go('sea-court');
  no(h,'end-watch');no(h,'court-shadow');no(h,'court-king');
  h.play('court-ward');no(h,'court-king');
  h.series('court-shadow','court-king');
  assert.equal(h.state.ending,null);
  no(h,'end-release');no(h,'end-light');no(h,'political-win','giu-bac');
  const c=h.check('end-watch').expected;
  assert.equal(c.kind,'interact');
  assert.equal(c.subject,'empty-seat');
  assert.equal(h.api.record(h.state,{...c,id:'menu',proof:'click'}).code,'world-proof');
  const effects=h.play('end-watch');
  assert.deepEqual(h.state.ending,{id:'giu-bac',title:'Người giữ bấc'});
  assert.ok(output('cinematic','giu-bac',effects));
  assert.ok(h.state.world.includes('ferry-guarded'));
  assert.ok(!h.state.visited.includes(H));
  assert.deepEqual(h.state.completed,[D,F,C,P,S,N]);
  no(h,'end-watch');no(h,'end-release');
});

test('Saving Sen for Hai vầng trăng requires a real revisit and a cooperative capital on either faction',()=>{
  for (const faction of ['ash','lime']) {
    const h=harness();
    allCore(h,{vow:'return',faction,witness:true});
    h.play('sea-glass');assert.ok(h.state.keys.includes('bong-sen'));
    no(h,'dam-memory');
    h.go('sea-court');court(h);no(h,'end-light');h.go('court-sea');
    h.go('sea-dam');h.play('dam-memory');
    assert.ok(!h.state.keys.includes('bong-sen'));
    assert.ok(h.state.world.includes('dam-water-down'));
    assert.ok(h.state.world.includes('sen-remembered'));
    h.go('dam-sea');h.go('sea-court');
    assert.equal(h.check('end-light').expected.subject,'two-moon-channel');
    const effects=h.play('end-light');
    assert.ok(output('cinematic','hai-trang',effects));
    assert.ok(h.state.world.includes('sen-tends-ferry'));
    assert.ok(h.state.world.includes('moon-paired'));
    no(h,'end-watch');
  }
  const h=harness();
  allCore(h,{vow:'keep',witness:true});
  h.play('sea-glass');h.go('sea-dam');h.play('dam-memory');h.go('dam-sea');h.go('sea-court');court(h);
  no(h,'end-light');
});

test('Trả lại tên depends on the haunting, the return to the bến and the hidden ledger',()=>{
  const h=harness();
  allCore(h,{mask:'shatter'});h.play('sea-stone');h.go('sea-deep');
  h.series('deep-lesson','deep-warden','deep-page');
  h.go('deep-sea');h.go('sea-court');court(h);
  no(h,'end-release');
  assert.ok(h.state.world.includes('dam-haunted'));
  h.go('court-sea');h.go('sea-dam');no(h,'dam-vigil');
  h.play('dam-ford-mourner');no(h,'dam-vigil');h.series('dam-field-mourner','dam-vigil');
  assert.ok(!h.state.world.includes('dam-haunted'));
  assert.ok(h.state.world.includes('dam-haunt-quiet'));
  h.go('dam-sea');h.go('sea-court');
  const effects=h.play('end-release');
  assert.ok(output('cinematic','tra-ten',effects));
  assert.ok(!h.state.keys.includes('trang-so-dau'));
  assert.ok(h.state.world.includes('bells-silent'));
  assert.equal(h.state.completed.length,7);
  h.go('court-sea');h.go('sea-dam');
  assert.equal(h.state.ending.id,'tra-ten');
  no(h,'dam-memory');
});

test('A failed restore is atomic; edited, moved or spliced observations cannot deliver a relic or cinematic',()=>{
  const h=harness();
  allCore(h,{vow:'return'});h.go('sea-court');court(h);h.play('end-watch');
  const save=h.api.pack(h.state), good=plain(save);
  const other=createChronicle({run:h.state.run,verifyReceipt:evidence});
  const loaded=other.restore(JSON.stringify(good));
  assert.equal(loaded.ok,true);
  assert.deepEqual(loaded.state,h.state);
  assert.deepEqual(loaded.effects,[]);
  const trials=[
    s=>{s.receipts[0].proof='altered'},
    s=>{s.receipts[2].previous='obs-1'},
    s=>{s.receipts[4].cycle++},
    s=>{[s.receipts[2],s.receipts[3]]=[s.receipts[3],s.receipts[2]]},
    s=>{s.receipts.splice(3,1)},
    s=>{s.receipts.push(s.receipts.at(-1))},
    s=>{s.receipts.at(-1).event='end-light'},
  ];
  for (const mutate of trials) {
    const input=plain(save);mutate(input);
    assert.ok(!other.restore(input).ok, JSON.stringify(mutate.toString()));
    assert.equal(other.begin(),loaded.state);
  }
  const forged=plain(save);
  forged.receipts=[];
  Object.assign(forged,{ending:'hai-trang',armory:{moon:10},cycle:27});
  const bare=other.restore(forged);
  assert.equal(bare.state.ending,null);
  assert.equal(bare.state.cycle,1);
  assert.deepEqual(bare.state.weapons.map(w=>w.id),['broken']);
  assert.equal(other.restore("{").code,'save-format');
  assert.equal(other.restore('x'.repeat(3_000_001)).code,'save-size');
  assert.equal(other.restore({version:1,run:'someone-else',receipts:save.receipts}).code,'save-format');
});

test('New Game+ requires an ending and return to the bến; verified arms carry, world choices and loot reset',()=>{
  const h=harness();
  no(h,'ng-plus');
  no(h,'temper','broken');
  h.play('dam-forge');
  no(h,'temper','eclipsed');
  for (let rank=1;rank<=10;rank++) {
    const p=h.check('temper','broken').expected;
    assert.equal(p.rank,rank);
    assert.ok(output('tempered','broken',h.play('temper','broken')));
  }
  no(h,'temper','broken');
  allCore(h,{vow:'keep',mask:'mercy',faction:'lime'});
  no(h,'ng-sky-duel');
  h.play('sea-glass');
  h.go('sea-court');court(h);h.play('end-watch');
  no(h,'ng-plus');
  h.go('court-sea');h.go('sea-dam');
  const old=h.state, oldSave=plain(h.api.pack(old));
  const fx=h.play('ng-plus');
  assert.ok(fx.some(e=>e.type==='new-journey'&&e.cycle===2));
  assert.deepEqual(h.state.visited,[D]);
  assert.deepEqual(h.state.world,[]);
  assert.deepEqual(h.state.completed,[]);
  assert.deepEqual(h.state.keys,[]);
  assert.deepEqual(h.state.awards,[]);
  assert.deepEqual(h.state.decisions,{bell:'',non:'',faction:'',merchant:'',smith:''});
  assert.deepEqual(h.state.weapons,old.weapons);
  assert.deepEqual(h.state.keepsakes,old.keepsakes);
  assert.equal(h.state.ending,null);
  assert.equal(old.ending.id,'giu-bac');
  assert.ok(oldSave.receipts.length<h.api.pack(h.state).receipts.length);
  assert.equal(h.api.record(h.state,oldSave.receipts[0]).code,'duplicate-receipt');
  no(h,'ng-plus');no(h,'cross','dam-forest');
  const branch=h.state;
  const reloader=createChronicle({run:h.state.run,verifyReceipt:evidence});
  assert.deepEqual(reloader.restore(h.api.pack(branch)).state,branch);
  assert.deepEqual(reloader.restore(oldSave).state,old);
  h.series('dam-leaf','dam-mirror','dam-gate');
  assert.ok(!output('gear','moon',h.play('dam-sen'))); // held gear does not drop twice
  h.series(...damSteps.slice(4),['dam-vow','return'],'dam-oath','dam-tide','dam-rite');
  h.go('dam-forest');forest(h);h.go('forest-city');city(h);h.go('city-peak-ash');peak(h);h.go('peak-sea');
  no(h,'ng-sky-duel');
  h.play('sea-reflection');
  assert.ok(output('gear','eclipsed',h.play('ng-sky-duel')));
});

test('Accidental async or reentrant witness verification cannot commit a second state',()=>{
  const asyncHost=harness({verifyReceipt:async()=>true});
  assert.equal(asyncHost.api.record(asyncHost.state,asyncHost.testProof('dam-leaf')).code,'world-proof');
  const throwing=harness({verifyReceipt(){throw new Error('proof database unavailable')}});
  assert.equal(throwing.api.record(throwing.state,throwing.testProof('dam-leaf')).code,'world-proof');
  let h, inside=[];
  h=harness({verifyReceipt(receipt){
    inside.push(h.api.record(h.state,receipt).code);
    inside.push(h.api.restore(h.api.pack(h.state)).code);
    return evidence(receipt);
  }});
  h.play('dam-leaf');
  assert.deepEqual(inside,['busy','busy']);
  assert.equal(h.state.step,1);
});


test('Each Bà Lựu path alters the world once; barter demands a real dùi source',()=>{
  for (const method of ['credit','steal','barter']) {
    const h=harness();
    dam(h);h.go('dam-forest');
    no(h,'forest-third','pick');
    if (method==='barter') {
      no(h,'forest-third','barter');
      h.play('forest-hunt');
    }
    h.play('forest-third',method);
    assert.equal(h.state.decisions.merchant,method);
    assert.equal(h.state.world.includes('forest-debt'),method==='credit');
    assert.equal(h.state.world.includes('forest-merchant-wary'),method==='steal');
    no(h,'forest-third',method==='credit'?'steal':'credit');
    h.series('forest-dew-ward','forest-dew','forest-reed-ward','forest-reed','forest-mask-break');
    h.play('forest-mask','mercy'); // merchant's memory alone qualifies
    no(h,'forest-round');
    assert.deepEqual(h.api.restore(h.api.pack(h.state)).state,h.state);
  }
});
