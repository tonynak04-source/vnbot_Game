// Portable single-player save file, independent of file:// localStorage scope.
// The world constructor remains responsible for validating gameplay flags.
export const SAVE_FORMAT='vnbot.mo-trang';
export const SAVE_VERSION=1;
// Sequential New Game+ runs retain earlier causal receipts. A campaign that
// crosses all five supported cycles can exceed the V1 128 KiB envelope.
export const MAX_SAVE_BYTES=512*1024;
const own=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function boundedPayload(r) {
  if(!record(r)||!record(r.profile)||typeof r.hard!=='boolean')
    throw new TypeError('Bản lưu không đúng định dạng Mộ Trăng.');
  // Pass a decoded JSON record with a fixed envelope to the game sanitizer.
  // JSON.parse keeps any proto-named key literal; never merge into prototypes.
  const data = {hard:r.hard,profile:r.profile};
  if(own(r,'rpg')&&record(r.rpg))data.rpg=r.rpg;
  return data;
}
export function writeSave(bundle){
  const payload=boundedPayload(bundle);
  const text=JSON.stringify({format:SAVE_FORMAT,version:SAVE_VERSION,payload},null,2)+'\n';
  if(new TextEncoder().encode(text).length>MAX_SAVE_BYTES)throw new RangeError('Bản lưu vượt quá kích thước cho phép.');
  return text;
}
export function readSave(text){
  if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_SAVE_BYTES){
    throw new RangeError('Bản lưu vượt quá kích thước cho phép.');
  }
  let data;try{data=JSON.parse(text);}catch{throw new TypeError('Tệp không phải bản lưu JSON hợp lệ.');}
  if(!record(data)||data.format!==SAVE_FORMAT||data.version!==SAVE_VERSION)
    throw new TypeError('Đây không phải bản lưu Mộ Trăng mà phiên bản này đọc được.');
  return boundedPayload(data.payload);
}
export async function readSaveFile(file){
  if(!file||typeof file.text!=='function')throw new TypeError('Chưa chọn bản lưu.');
  if(file.size>MAX_SAVE_BYTES)throw new RangeError('Bản lưu vượt quá kích thước cho phép.');
  return readSave(await file.text());
}
export function downloadSave(bundle,fileName='Mo-Trang-Ban-Luu.json'){
  const url=URL.createObjectURL(new Blob([writeSave(bundle)],{type:'application/json;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;a.download=fileName;a.hidden=true;document.body.append(a);
  try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);}
}
