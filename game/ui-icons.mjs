// Selected original SVG paths from https://github.com/lucide-icons/lucide/icons.
 // ISC and Feather notices: ./LUCIDE-LICENSE.txt. No library runtime or URL fetch.
const PATHS = {
  "backpack": [
    "M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z",
    "M8 10h8",
    "M8 18h8",
    "M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6",
    "M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"
  ],
  "hammer": [
    "m15 12-9.373 9.373a1 1 0 0 1-3.001-3L12 9",
    "m18 15 4-4",
    "m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"
  ],
  "scroll-text": [
    "M15 12h-5",
    "M15 8h-5",
    "M19 17V5a2 2 0 0 0-2-2H4",
    "M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"
  ],
  "map": [
    "M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z",
    "M15 5.764v15",
    "M9 3.236v15"
  ],
  "swords": [
    "m13 19 6-6",
    "M14.5 17.5 3.586 6.586A2 2 0 0 1 3 5.172V3h2.172a2 2 0 0 1 1.414.586L17.5 14.5",
    "m14.828 6.172 2.586-2.586A2 2 0 0 1 18.828 3H21v2.172a2 2 0 0 1-.586 1.414l-2.586 2.586",
    "m16 16 4 4",
    "m19 21 2-2",
    "m5 14 4 4",
    "m5 21-2-2",
    "M7.5 16.5 4 20"
  ],
  "chevron-right": [
    "m9 18 6-6-6-6"
  ],
  "pause": ["M15 3h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z","M6 3h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"],
  "x": [
    "M18 6 6 18",
    "m6 6 12 12"
  ]
};
export function uiIcon(name,{size=16,className="ui-icon"}={}){
  if(!Object.hasOwn(PATHS,name))return null;
  const n="http://www.w3.org/2000/svg";
  const icon=document.createElementNS(n,"svg");
  Object.entries({viewBox:"0 0 24 24",width:size,height:size,fill:"none",stroke:"currentColor",
    "stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round",
    class:className,"aria-hidden":"true",focusable:"false"}).forEach(([k,v])=>icon.setAttribute(k,String(v)));
  for(const d of PATHS[name]){
    const path=document.createElementNS(n,"path");path.setAttribute("d",d);icon.append(path);
  }
  return icon;
}
export function decorateGameControls(root=document){
  for(const [id,name,replace] of [["inventoryToggle","backpack",true],["openMap","map",true],["pause","pause",true],["mapClose","x",false]]){
    const b=root.querySelector("#"+id);
    if(!b||b.dataset.uiIcon)continue;
    const icon=uiIcon(name);
    if(replace){
      if(!b.getAttribute("aria-label"))continue;
      b.replaceChildren(icon);
    }else b.prepend(icon);
    b.dataset.uiIcon=name;
  }
}
