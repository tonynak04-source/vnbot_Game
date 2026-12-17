import test from 'node:test';
import assert from 'node:assert/strict';
import {questLog, lines, routeHint} from '../game/campaign-content.mjs';
import {Campaign} from '../game/campaign.mjs';
import {actors, findings} from '../game/region.mjs';
import {createRpg, rewardRpg, upgradeRpg, rpgView} from '../game/rpg.mjs';
import {activeRoute, cryptRoutes, cryptFindings} from '../game/undercrypt.mjs';

const journal = (q, id, rpg) => questLog(q, rpg).find(row => row.id === id);
const story = q => questLog(q).filter(row => row.category === 'Chính' && row.status === 'active');
const seen = {seals:['non','ran'], gate:true, seen:true};
const sen = {...seen, senFallen:true, drained:true};
const crypt = {...sen, cryptEntered:true};
const husk = {...crypt, bosses:['husk']};
const bell = {...husk, bellOwned:true};
const loot = (...ids) => ids.reduce((s,id) => rewardRpg(s,id), createRpg());
const branches = ['return', 'keep'];

test('Each entry represents a distinct undertaking; hidden scenes contain no spoilers', () => {
  const rows = questLog();
  assert.equal(rows.length, 10);
  assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
  assert.deepEqual(rows.filter(r => r.status !== 'hidden').map(r => r.id), ['gate','lanterns','jar','forge']);
  for (const r of rows.filter(r => r.status === 'hidden')) {
    assert.equal(r.title, 'Chưa khám phá');
    assert.equal(r.objective + r.reward, '');
  }
  assert.deepEqual(story({}).map(r => r.id), ['gate']);
  assert.doesNotMatch(routeHint(), /Hậu Lăng|Điện Chuông|Triều Ngầm/);
  // A legacy win is not proof the newly added crypt has been visited.
  assert.equal(journal({...seen,win:true}, 'undertow').status, 'hidden');
});

test('Both seal orders, duplicate pickups and a closed gate point to the remaining action', () => {
  for (const [first, second, target] of [['non','ran','Rằn'], ['ran','non','Nón']]) {
    const q = {seals:[first,first]};
    assert.match(lines('gate', q)[0], /thiếu 1 ấn/);
    assert.ok(routeHint(q).includes(target));
    q.seals.push(second);
    assert.match(routeHint(q), /Khảm hai ấn/);
    assert.equal(journal(q,'gate').status, 'active');
    q.gate = true;
    assert.equal(journal(q,'gate').status, 'done');
    assert.equal(story(q)[0].id, 'sen');
    assert.match(routeHint(q), /Điện Hoa/);
  }
  assert.match(lines('gate')[0], /thiếu 2 ấn/);
});

test('Lanterns and jar may be found before speaking; neither is cashed in by the journal', () => {
  const q = {jar:true, lanterns:['lamp3','lamp1','lamp1','other']};
  assert.match(journal(q,'lanterns').objective, /2\/3.*Đèn Lá/);
  assert.match(lines('ao',q)[0], /Đèn Lá/);
  assert.match(journal(q,'jar').objective, /Trả vò men/);
  q.lanterns.push('lamp2');
  assert.match(journal(q,'lanterns').objective, /Áo Dài/);
  for (const id of ['lanterns','jar']) {
    assert.equal(journal(q,id).status,'active');
    assert.equal(journal({...q,lit:true,shortcut:true},id).status,'done');
  }
  for (const vow of branches) {
    assert.match(lines('lost',{...q,vow}).join(' '), /Đúng vò/);
    assert.doesNotMatch(lines('lost',{...q,vow,shortcut:true}).join(' '), /Đem về|Đúng vò/);
  }
});

test('Finding ore does not complete an upgrade; forged weapons count from save or view', () => {
  const q = {seals:['non']};
  const bag = loot('non','ore-cache');
  assert.equal(journal(q,'forge',bag).status,'active');
  assert.match(journal(q,'forge',bag).objective, /Lò Chênh/);
  const forged = upgradeRpg(bag, 'broken');
  assert.equal(journal(q,'forge',forged).status,'done');
  assert.equal(journal({rpg:forged},'forge').status,'done');
  assert.equal(journal(q,'forge',rpgView(forged)).status,'done');
  assert.equal(journal({tempered:true},'forge').status,'done');
  assert.match(journal({...q,oreTaken:true},'forge').objective,/nâng một vũ khí/);
  assert.match(routeHint(q), /Rằn/);
});

test('There is one actionable story objective until the rite, not just until the last hit', () => {
  for (const vow of branches) {
    const chosen = {...bell, vow, bellOwned:false};
    const oath = {...chosen, oath:true};
    const still = {...oath, bosses:['husk','undertow'], cryptCleared:true, win:false};
    for (const [q,id,pattern] of [
      [sen,'husk',/tây bắc Điện Hoa/],
      [crypt,'husk',/Hộ Chuông/],
      [{...crypt,realm:'surface'}, 'husk',/Xuống Hậu Lăng/],
      [husk,'husk',/Nhặt chuông/],
      [bell,'vow',/Người Giữ Ký/],
      [chosen,'oath',/Gương Lời Thề/],
      [oath,'undertow',/Triều Ngầm/],
      [still,'undertow',/rước trăng về/]
    ]) {
      const active = story(q);
      assert.deepEqual(active.map(r => r.id), [id]);
      assert.equal(active[0].objective, routeHint(q));
      assert.match(routeHint(q), pattern);
    }
    const done = {...still, cryptCleared:true, win:true};
    assert.equal(story(done).length,0);
    assert.match(routeHint(done),/Hết chương.*Rừng Chuông Mù/);
    assert.equal(journal(done, 'undertow').status, 'done');
    // No optional weapons, lamps, jar or inscriptions are assumed complete.
    assert.equal(questLog(done).filter(r => r.status === 'done').length,6);
    const all = {...done,lit:true,shortcut:true,tempered:true,echoes:['verse1','verse2','verse3'],chime:true};
    assert.ok(questLog(all).every(r => r.status === 'done'));
    assert.equal(new Set(questLog(all).map(r => r.title)).size, 10);
  }
});

test('Vow text agrees with real rewards and shortcut availability; the long path is never gated', () => {
  for (const vow of branches) {
    const q = {...bell, vow};
    const bag = rpgView(loot('non','ran','gate','sen','husk','memorial-'+vow));
    const ward = bag.gear.find(g => g.id === 'ward');
    const weapon = bag.weapons.find(w => w.id === 'bell');
    assert.equal(!!ward, vow === 'return');
    assert.equal(!!weapon, vow === 'keep');
    assert.ok(journal(q,'vow').reward.includes((ward || weapon).name));
    assert.equal(activeRoute(cryptRoutes.find(r => r.needs === 'returned'),q), vow === 'return');
    assert.ok(activeRoute(cryptRoutes.find(r => r.id === 'northern'),q));
  }
  for (const speaker of ['oath','ending','lost']) {
    assert.notDeepEqual(lines(speaker,{vow:'keep'}),lines(speaker,{vow:'return'}));
  }
});

test('Stone inscriptions identify missing locations in any order; duplicates do not grant completion', () => {
  const stones = cryptFindings.filter(f => f.kind === 'verse');
  assert.equal(stones.length, 3);
  for (const {id,name} of stones) {
    const echoes = stones.filter(s => s.id !== id).map(s => s.id);
    const q = {...crypt, echoes:[...echoes,echoes[0]]};
    const hint = journal(q,'echoes');
    assert.equal(hint.status, 'active');
    assert.match(hint.objective, /2\/3/);
    assert.ok(hint.objective.includes(name.split(' · ').at(-1)), hint.objective);
    q.echoes.push(id);
    assert.equal(journal(q,'echoes').status, 'done');
    assert.equal(routeHint(q),routeHint(crypt));
  }
});

test('Reading dialogue and journal does not mutate the save or leak edits to later players', () => {
  const q = Object.freeze({...bell,seals:Object.freeze([...bell.seals]),bosses:Object.freeze(['husk']),vow:'return'});
  const before = JSON.stringify(q);
  for (const key of ['opening','senFall','crypt','bellChoice','bellReturn','bellKeep','ao','lost','smith',
    'ending','husk','undertow','echo1','echo2','echo3','gate','oath','non','ran','boss1','boss2','boss3']) {
    const page = lines(key,q);
    assert.ok(page.length > 0 && page.length <= 3, key);
    assert.ok(page.every(line => typeof line === 'string' && line.length > 0 && line.length <= 125 && line === line.normalize('NFC')), key);
    page[0] = 'edited';
    assert.notEqual(lines(key,q)[0], 'edited');
  }
  assert.deepEqual(lines('constructor'),[]);
  assert.deepEqual(lines('__proto__'),[]);
  questLog(q)[0].title = 'edited';
  assert.notEqual(questLog(q)[0].title, 'edited');
  assert.equal(JSON.stringify(q), before);
});

// These fixtures exercise real campaign interactions and saves, not movement
// or combat. Walking routes and battles are tested separately.
function useAt(run, id) {
  const target = [...actors,...findings,...cryptFindings].find(x => x.id === id);
  Object.assign(run.player, {x:target.x, z:target.z});
  assert.equal(run.interaction?.id, id);
  run.command('interact');
  return run.take();
}

test('Each choice changes Đốm on the surface without consuming his separate jar errand', () => {
  for (const vow of branches) {
    const run = new Campaign(false,{...bell, checkpoint:'crypt'});
    const prompt = useAt(run,'memorial').find(e => e.kind === 'choice');
    assert.deepEqual(prompt.lines,lines('bellChoice'));
    run.command('choice-' + vow);
    run.command('choice-' + (vow === 'return' ? 'keep' : 'return'));
    assert.equal(run.profile.vow,vow);
    run.take();
    useAt(run,'back');
    assert.equal(run.realm,'surface');
    const dialogue = () => useAt(run,'lost').find(e => e.kind === 'dialogue').lines;
    assert.match(dialogue().join(' '), /vò men/i);
    assert.equal(journal(run.profile,'jar').status,'active');
    useAt(run,'jar');
    dialogue();
    assert.equal(journal(run.profile,'jar').status,'done');
    const after = dialogue();
    assert.deepEqual(after,lines('lost',run.profile));
    assert.equal(run.maxPotions,3);
    const saved = JSON.parse(JSON.stringify(run.save()));
    const next = new Campaign(saved.hard,saved.profile,saved.rpg);
    assert.equal(next.profile.vow,vow);
    assert.equal(next.maxPotions,3);
    assert.deepEqual(useAt(next,'lost').find(e => e.kind === 'dialogue').lines, after);
    assert.equal(next.view.totalXp,run.view.totalXp);
  }
});

test('The physical last rite, not the boss flag, resolves the journal and grants the final relic', () => {
  const run = new Campaign(false,{...bell, vow:'keep', oath:true,
    bosses:['husk','undertow'], checkpoint:'crypt'});
  assert.equal(run.profile.cryptCleared,true);
  assert.equal(run.profile.win,false);
  assert.match(routeHint(run.profile),/rước trăng về/);
  assert.ok(!run.view.gear.some(g => g.id === 'eye'));
  const end = useAt(run,'moon-rise');
  assert.ok(end.some(e => e.kind === 'win'));
  assert.ok(run.view.gear.some(g => g.id === 'eye'));
  assert.equal(journal(run.profile, 'undertow').status,'done');
  assert.equal(run.interaction?.kind === 'epilogue',false);
  assert.deepEqual(questLog(run.restart().profile),questLog(run.profile));
});

test('Leaving the memorial unanswered spends nothing; the choice survives as a pending errand', () => {
  const run = new Campaign(false,{...bell, checkpoint:'crypt'});
  useAt(run,'memorial');
  const before = run.view.totalXp;
  run.command('choice-invalid');
  assert.equal(run.profile.vow,'');
  const next = run.restart();
  assert.equal(next.profile.vow,'');
  assert.equal(next.view.totalXp,before);
  assert.equal(journal(next.profile,'vow').status,'active');
  assert.ok(useAt(next,'memorial').some(e => e.kind === 'choice'));
  next.command('choice-keep');
  assert.equal(next.profile.vow,'keep');
  assert.ok(!useAt(next,'memorial').some(e => e.kind === 'choice'));
  assert.equal(journal(next.profile,'vow').status,'done');
  assert.equal(journal(next.profile,'oath').status,'active');
});
