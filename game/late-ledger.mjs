// Offline chronicle bridge. Old campaign saves prove only their existing
// validated flags. New receipts are minted by the world/combat host after a
// real observation; a checksum catches damaged saves, not malicious editing.
import {createChronicle} from './tan-nguyet-chronicle.mjs';

const allowedRun=/^[a-zA-Z0-9_-]{1,72}$/;
const inBounds=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<300&&Math.abs(z)<300;
const tiny=n=>Math.round(n*1000)/1000;
const mint=()=> 'hanh-trinh-'+Date.now().toString(36)+'-'+Math.floor(Math.random()*0xffffffff).toString(36);
const ty=(r)=>r==='fight'?9.35:3.3;
const fingerprint=(r,w)=>{
 let n=2166136261;
 for(const c of JSON.stringify([r,w])){
  n^=c.charCodeAt(0);n=Math.imul(n,16777619);
 }
 return (n>>>0).toString(36);
};
const note=(event,value='')=>({event,value});
const fight=(truth,e,id)=>{if(truth)e.push(note(id))};

export function legacySequence(q,s,warded=[]){
 if(!q?.win||!s?.win)return [];
 const l=[];
 fight(q.metBlacksmith,l,'dam-forge');
 fight(q.seals.includes('non'),l,'dam-leaf');fight(q.seals.includes('ran'),l,'dam-mirror');
 fight(q.gate,l,'dam-gate');fight(q.senFallen,l,'dam-sen');fight(q.cryptEntered,l,'dam-stairs');
 fight(q.bosses.includes('husk'),l,'dam-husk');fight(q.bellOwned,l,'dam-bell');
 if(q.vow)l.push(note('dam-vow',q.vow));
 if(q.oath)l.push(note('dam-oath'));
 fight(q.bosses.includes('undertow'),l,'dam-tide');
 l.push(note('dam-rite'),note('cross','dam-forest'));
 const has=id=>s.fallen.includes(id);
 fight(has('reed-guard'),l,'forest-reed-ward');fight(has('dew-guard'),l,'forest-dew-ward');
 fight(s.reed,l,'forest-reed');fight(s.dew,l,'forest-dew');fight(has('mask-broken'),l,'forest-mask-break');
 fight(has('dry-post'),l,'forest-fort-ward');fight(s.fort,l,'forest-fort');fight(s.heard,l,'forest-listen');fight(s.child,l,'forest-child');
 fight(has('bell-hunt'),l,'forest-hunt');
 if(s.pledge)l.push(note('forest-smith-pledge',s.pledge));
 fight(has('jailer'),l,'forest-smith-guard');fight(s.rescue,l,'forest-smith-save');fight(has('anvil-fall'),l,'forest-smith-fall');
 if(s.trade)l.push(note('forest-third',s.trade));
 fight(s.decree,l,'forest-decree');fight(s.village,l,'forest-village');
 if(s.mask)l.push(note('forest-mask',s.mask));
 fight(s.fort&&s.child&&s.barter&&s.village&&s.mask,l,'forest-round');
 fight(s.vault,l,'forest-vault');fight(has('hollow-below'),l,'forest-tomb-ward');
 fight(has('mist-lord'),l,'forest-mist');l.push(note('forest-rite'));
 if(s.mask==='shatter'&&warded.some(x=>x==='ford-curse'||x==='mirror-curse')){
  l.push(note('cross','forest-dam'));
  fight(warded.includes('ford-curse'),l,'dam-ford-mourner');fight(warded.includes('mirror-curse'),l,'dam-field-mourner');
  l.push(note('cross','dam-forest'));
 }
 return l;
}

function cleanObservation(w,r,migrations){
 if(!w||typeof w!=='object')return null;
 if(w.via==='legacy'){
  return migrations.get(r.cycle)?.has(r.event+'\u0000'+r.value)?Object.freeze({via:'legacy'}):null;
 }
 if(w.via!=='world'||w.subject!==r.subject||w.region!==r.region||w.kind!==r.kind||
   !inBounds(w.x,w.z)||!inBounds(w.tx,w.tz)||Math.hypot(w.x-w.tx,w.z-w.tz)>ty(r.kind))return null;
 if(r.kind==='fight'&&w.hp!==0)return null;
 if(r.kind!=='fight'&&w.hp!==null)return null;
 return Object.freeze({via:'world',region:w.region,subject:w.subject,kind:w.kind,x:tiny(w.x),z:tiny(w.z),tx:tiny(w.tx),tz:tiny(w.tz),hp:w.hp});
}
export function createObservedLedger({profile,chuong,haunts,saved,origins=[]}={}){
 const prefix=legacySequence(profile,chuong,haunts),migrations=new Map();
 function authorize(cycle,rows){migrations.set(cycle,new Set(rows.map(r=>r.event+'\u0000'+r.value)));}
 if(prefix.length)authorize(1,prefix);
 for(const o of origins){
  const rows=legacySequence(o.profile,o.chuong,o.haunts);
  if(rows.length&&Number.isInteger(o.cycle)&&o.cycle>0&&o.cycle<=5)authorize(o.cycle,rows);
 }
 const run=allowedRun.test(saved?.run??'')?saved.run:mint();
 let current=null,verified=null,records=[],failure='';
 const api=createChronicle({run,verifyReceipt(given){
  if(!verified)return false;
  const {proof,...body}=given;
  return proof===verified.r.proof&&JSON.stringify(body)===JSON.stringify(verified.body);
 }});
 current=api.begin();
 function commit(intent,witness,stored=null){
  const prop=api.proposal(current,intent);
  if(!prop.ok)return prop;
  const id='step-'+prop.expected.cycle+'-'+prop.expected.step;
  const body=Object.freeze({...prop.expected,id});
  const w=cleanObservation(witness,body,migrations);
  if(!w)return {ok:false,code:'invalid-observation'};
  // Migration is only accepted during conversion/replay; a live controller
  // supplies an observed in-world object of the correct type and range.
  const r=Object.freeze({...body,proof:'scene-'+fingerprint(body,w)});
  if(stored){
   if(Object.keys(r).some(k=>r[k]!==stored[k]))return {ok:false,code:'damaged-observation'};
  }
  verified={r,body};
  let result;
  try{result=api.record(current,r);}
  finally{verified=null;}
  if(result.ok){
   const previous=current;current=result.state;records.push(Object.freeze({r,w}));
   return {ok:true,previous,state:current,observation:w,effects:result.effects};
  }
  return result;
 }
 if(saved?.version===1&&Array.isArray(saved.records)&&saved.records.length<=640){
  for(const e of saved.records){
   const got=commit(e?.r,e?.w,e?.r);
   if(!got.ok){failure='Mốc lưu '+(records.length+1)+' chưa khớp với hành trình.';break;}
  }
 }
 if(records.length===0)for(const n of prefix){
  const r=commit(n,{via:'legacy'});
  if(!r.ok){failure='Bản lưu cũ thiếu một mốc để mở Kinh Thành Tro.';break;}
 }
 const convert=(profile,chuong,haunts)=>{
  if(current.region!=='dam-vong'||current.completed.length||current.cycle<2)return false;
  const rows=legacySequence(profile,chuong,haunts);
  if(!rows.length)return false;
  authorize(current.cycle,rows);
  for(const intent of rows){
   const result=commit(intent,{via:'legacy'});
   if(!result.ok){failure='Không thể chuyển toàn bộ mốc của lượt mới.';return false;}
  }
  return true;
 };
 const observe=(intent,ctx)=>{
  const prop=api.proposal(current,intent);if(!prop.ok)return prop;
  const e=prop.expected;
  if(!ctx?.p||!ctx?.target||ctx.region!==e.region||ctx.target.id!==e.subject||
    (e.kind==='fight'&&ctx.target.hp!==0))return {ok:false,code:'wrong-observation'};
  return commit(intent,{via:'world',kind:e.kind,region:e.region,subject:e.subject,
   x:ctx.p.x,z:ctx.p.z,tx:ctx.target.x,tz:ctx.target.z,hp:e.kind==='fight'?ctx.target.hp:null});
 };
 return Object.freeze({api,get state(){return current},get failure(){return failure},observe,convert,
  pack:()=>Object.freeze({version:1,run,records:Object.freeze([...records])})});
}
