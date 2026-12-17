import test from 'node:test';
import assert from 'node:assert/strict';
import {LateCampaign} from '../game/late-campaign.mjs';
import {createRpg,rewardRpg} from '../game/rpg.mjs';
import {createForestRpg} from '../game/forest-rpg.mjs';

test('new-cycle early rewards advance the fresh ledger without dropping carried vitals',()=>{
 const r=Object.create(LateCampaign.prototype);
 r.rpg=createRpg();r.forestRpg=null;r.lateRpg=Object.freeze({version:3});
 r._limits={maxHp:136,maxEnergy:120,defense:.19};r.player={hp:115,energy:62};
 let writes=0;r.change=()=>writes++;
 const next=rewardRpg(r.rpg,'lamp1');
 assert.equal(r.updateRpg(next),true);
 assert.ok(r.rpg.claimed.includes('lamp1'));
 assert.deepEqual([r.player.hp,r.player.energy,r.limits.maxHp,r.limits.maxEnergy],[115,62,136,120]);
 assert.equal(writes,1);
 assert.equal(r.updateRpg(next),false);assert.equal(writes,1);
});

test('the forest shop keeps its own wallet instead of mixing in New Game+ carry',()=>{
 const r=new LateCampaign(false);
 r.forestRpg=createForestRpg(r.rpg,null);
 Object.defineProperty(r,'view',{value:{materials:{coin:50,cash:19}}});
 r.realm='chuong';
 assert.equal(r.shopView.materials.coin,0);
 assert.equal(r.shopView.materials.cash,undefined);
 r.realm='late';
 assert.equal(r.shopView.materials.cash,19);
});
