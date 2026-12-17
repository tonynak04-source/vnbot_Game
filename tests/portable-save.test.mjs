import assert from 'node:assert/strict';
import test from 'node:test';
import {MAX_SAVE_BYTES,writeSave,readSave,readSaveFile} from '../game/portable-save.mjs';
const game={hard:false,profile:{seals:['non','ran'],checkpoint:'bellRest',vow:'return'},rpg:{claimed:['non','ran'],forge:['broken'],equipped:'broken'}};
test('Portable save round-trips Vietnamese RPG data independent of storage origin',()=>{
  const original={...game,profile:{...game.profile,description:'Hậu Lăng · Đầm Vọng'}};
  assert.deepEqual(readSave(writeSave(original)),original);
});
test('Files from other games, versions, malformed JSON and types are not imported',()=>{
  for(const src of ['nonsense','null','[]','{"format":"another-game"}',writeSave(game).replace('"version": 1','"version": 2'),writeSave(game).replace('"hard": false','"hard": 0')])
    assert.throws(()=>readSave(src));
});
test('Size checks count UTF-8 and reject a large file before reading it',async()=>{
  let touched=false;
  await assert.rejects(readSaveFile({size:MAX_SAVE_BYTES+1,text(){touched=true;return ''}}),RangeError);
  assert.equal(touched,false);
  assert.throws(()=>readSave('ế'.repeat(MAX_SAVE_BYTES/2)),RangeError);
});

test('A multi-cycle expedition can export a larger causal record without a format change',()=>{
  const save={hard:true,profile:{lateLedger:{records:Array.from({length:300},(_,step)=>({
    id:'turn-'+step,cycle:Math.floor(step/60)+1,subject:'người giữ bậc',annotation:'tối qua mở bậc dưới và giữ lời thề '.repeat(12)
  }))}}};
  const packed=writeSave(save);
  assert.ok(new TextEncoder().encode(packed).length>128*1024);
  assert.deepEqual(readSave(packed),save);
});
