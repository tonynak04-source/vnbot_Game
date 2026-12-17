import test from 'node:test';
import assert from 'node:assert/strict';
import {Campaign} from '../game/campaign.mjs';
import {readSave,writeSave} from '../game/portable-save.mjs';
test('Đầm Vọng portable save preserves live HP/stamina/flasks; actual retry replenishes them',()=>{
 const c=new Campaign();
 Object.assign(c.player,{hp:72,energy:39,potions:0});
 const json=readSave(writeSave(c.save())),r=new Campaign(json.hard,json.profile,json.rpg);
 assert.deepEqual([r.player.hp,r.player.energy,r.player.potions],[72,39,0]);
 const retry=r.restart();
 assert.deepEqual([retry.player.hp,retry.player.energy,retry.player.potions],[retry.limits.maxHp,retry.limits.maxEnergy,retry.maxPotions]);
});
test('zero-health or corrupt portable records do not start an unwinnable fight',()=>{
 const c=new Campaign();
 for(const vitals of [{hp:0,energy:0,potions:0},{hp:'anything',energy:0,potions:0}]){
  const r=new Campaign(false,{...c.profile,vitals},c.rpg);
  assert.deepEqual([r.player.hp,r.player.energy,r.player.potions],[r.limits.maxHp,r.limits.maxEnergy,r.maxPotions]);
 }
});
