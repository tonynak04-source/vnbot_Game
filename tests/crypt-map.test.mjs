import test from 'node:test';
import assert from 'node:assert/strict';
import { cryptSpawn,cryptWalk,cryptRooms,cryptFindings } from '../game/undercrypt.mjs';

function distanceFrom(p, profile={}) {
  const rate=2, row=8192, key=(x,z)=>x+z*row;
  const grid=[Math.round(p.x*rate),Math.round(p.z*rate)];
  const map=new Map([[key(...grid),0]]),q=[grid];
  for(let i=0;i<q.length;i++){
    const [x,z]=q[i],d=map.get(key(x,z));
    for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
      const k=key(x+dx,z+dz);
      if(map.has(k))continue;
      if(![.2,.4,.6,.8,1].every(t=>cryptWalk((x+dx*t)/rate,(z+dz*t)/rate,profile)))continue;
      map.set(k,d+1/rate);q.push([x+dx,z+dz]);
    }
  }
  return (goal, range=.85)=>{
    let a=Infinity;for(const [x,z] of q){
      if(Math.hypot(x/rate-goal.x,z/rate-goal.z)<=range)a=Math.min(a,map.get(key(x,z)));
    }
    return a;
  };
}
const point=id=>cryptFindings.find(p=>p.id===id);

test('Hậu Lăng has an exit and the three inscriptions are not stranded by collision',()=>{
  const near=distanceFrom(cryptSpawn);
  for(const id of ['back','verse1','verse2','verse3','bell-drop','memorial','bell-rest','oath']){
    assert.ok(Number.isFinite(near(point(id),2.6)),id);
  }
  assert.equal(near(cryptRooms.tide),Infinity);
});
test('Neither memorial branch lets Chưng bypass Gương Lời Thề',()=>{
  for(const vow of ['return','keep']){
    const before=distanceFrom(cryptSpawn,{vow,chime:true});
    const after=distanceFrom(cryptSpawn,{vow,chime:true,oath:true});
    assert.equal(before(cryptRooms.tide),Infinity);
    assert.ok(Number.isFinite(after(cryptRooms.tide)));
    assert.ok(Number.isFinite(after(point('moon-rise'),2.6)));
  }
});
test('Returning the memorial bell opens a shorter physical path',()=>{
  const keep=distanceFrom(point('bell-rest'),{vow:'keep'});
  const returned=distanceFrom(point('bell-rest'),{vow:'return'});
  assert.ok(returned(cryptRooms.echo)+2<keep(cryptRooms.echo),JSON.stringify([returned(cryptRooms.echo),keep(cryptRooms.echo)]));
});
