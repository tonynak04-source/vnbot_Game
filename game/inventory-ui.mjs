import {uiIcon} from "./ui-icons.mjs";
/* Read-only presentation. The expedition owns equip/upgrade legality and persistence. */
const HTML = (tag, className, content) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content != null) node.textContent = String(content);
  return node;
};
const pick = (...a) => a.find(v => v !== undefined && v !== null);
const finite = (x, fallback = 0) => Number.isFinite(Number(x)) ? Number(x) : fallback;
const materialNames = {
  ore: 'Quặng trăng', ember: 'Tàn lửa', coin:'Đồng chuông', moonOre: 'Quặng Nguyệt', moon_ore: 'Quặng trăng', ember: 'Tàn lửa', coin:'Đồng chuông',
  shard: 'Mảnh Chuông', bellShard: 'Mảnh Chuông', bell_shard: 'Mảnh Chuông',
  essence: 'Nguyệt Tinh', echo: 'Dư Âm', petals: 'Cánh Sen', petal: 'Cánh Sen'
};
const labelMaterial = key => materialNames[key] || String(key).replaceAll('_',' ');
const glyphs = {
  sword: ['M16 38l4-11L39 8l5-1-1 6-18 19-11 6z','M16 33l15 15M20 40l-7 7'],
  moon: ['M11 10c12 9 19 9 37 4-4 13-13 20-28 21l-3 8-5 5 2-15C8 27 8 18 11 10z','M18 31c10 1 18-2 22-10M13 46l7-6'],
  spear: ['M12 46l25-26 3-10 7-3-3 12-7 1','M8 49l4-3M32 24l5 5'],
  vow: ['M18 33L38 8l9-1-1 9-21 21-11 4z','M16 34l15 13m-11-8l-8 8M37 13l6-4'],
  bell: ['M17 18l7-9h8l7 9v12l6 9H11l6-9V18z','M23 40c0 4 2 6 5 6s5-2 5-6M17 23h22']
};
function weaponGlyph(id, entry, cls = '') {
  const kind = entry?.style || entry?.kind || (entry?.family==='saber'?'moon':entry?.family) || (/bell|chuong/i.test(id)?'bell':/moon|nguyet|vong/i.test(id)?'moon':id==='reed'?'spear':id==='vow'?'vow':'sword');
  const [a,b] = glyphs[kind] || glyphs.sword;
  const frame = HTML('span', 'gear-glyph '+cls);
  frame.dataset.kind = kind;frame.setAttribute('aria-hidden','true');
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 56 56');svg.setAttribute('fill','none');
  for(const [i,d] of [a,b].entries()){
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',d);path.setAttribute('stroke','currentColor');
    path.setAttribute('stroke-width',i?'2':'2.6');path.setAttribute('stroke-linecap','round');
    path.setAttribute('stroke-linejoin','round');if (!i)path.setAttribute('fill','currentColor'),path.setAttribute('fill-opacity','.11');
    svg.append(path);
  }
  frame.append(svg);
  return frame;
}
function asList(value) {
  if (Array.isArray(value)) return [...value];
  if (value && typeof value==='object') return Object.entries(value).map(([id,v]) => typeof v==='object'&&v ? {id,...v} : {id,amount:v});
  return [];
}
function iconButton(title, text, action, extra) {
  const b=HTML('button','gear-button '+(extra??''),text);
  b.type='button'; b.title=title; if(action)b.dataset.gearAction=action;
  return b;
}
export class InventoryUI {
  constructor({onEquip,onUpgrade,onBuy,onClose,onAllocate,onCraft,onEquipSlot,onArt,onSummon}={}) {
    this.onEquip=onEquip;this.onUpgrade=onUpgrade;this.onBuy=onBuy;this.onClose=onClose;
    Object.assign(this,{onAllocate,onCraft,onEquipSlot,onArt,onSummon});
    this.gearTab='arms';this.selected='';this.forge=false;this.shop=false;this.engaged=false;this.view=null;this.lastFocus=null;
    this.root=HTML('aside','gear-overlay');this.root.hidden=true;this.root.id='inventoryOverlay';
    this.root.setAttribute('role','dialog');this.root.setAttribute('aria-modal','true');this.root.setAttribute('aria-labelledby','gearTitle');
    this.panel=HTML('section','gear-panel');this.root.append(this.panel);
    (document.getElementById('viewport')||document.body).append(this.root);
    this.root.addEventListener('click',e=>{
      if (e.target===this.root){this.requestClose();return;}
      const b=e.target.closest('[data-gear-action]');if(!b||b.disabled)return;
      const action=b.dataset.gearAction,id=b.dataset.gearId;
      if(action==='close')this.requestClose();
      if(action==='select'){this.selected=id;this.paint(id);return;}
      if(action==='equip')this.route(this.onEquip,id);
      if(action==='upgrade')this.route(this.onUpgrade,id);
      if(action==='buy')this.route(this.onBuy,id);
      if(action==='tab'){this.gearTab=id;this.paint(id,'tab');this.panel.scrollTop=0;return;}
      if(action==='allocate')this.route(this.onAllocate,id);
      if(action==='craft')this.route(this.onCraft,id);
      if(action==='slot')this.route(this.onEquipSlot,id,b.dataset.gearArg);
      if(action==='art')this.route(this.onArt,id,b.dataset.gearArg);
      if(action==='summon')this.route(this.onSummon,id);
    });
    this.root.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.requestClose();return;}
      if(e.key!=='Tab')return;
      const nodes=[...this.panel.querySelectorAll('button:not(:disabled),summary,[tabindex="0"]')].filter(n=>n.getClientRects().length);
      if(!nodes.length)return;
      const first=nodes[0],last=nodes.at(-1);
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();e.stopPropagation();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();e.stopPropagation();first.focus();}
      else e.stopPropagation();
    });
  }
  open(view,{forge=false,shop=false,engaged=false}={}) {
    this.lastFocus=document.activeElement;this.view=view;this.forge=forge;this.shop=shop;this.engaged=engaged;
    this.gearTab='arms';this.selected=shop?(view?.merchant?.[0]?.id||''):this.equipped;this.message='';this.root.hidden=false;
    this.paint();this.root.querySelector('[data-gear-action="close"]')?.focus({preventScroll:true});
  }
  update(view,{forge=this.forge,shop=this.shop,engaged=this.engaged}={}) {
    this.view=view;this.forge=forge;this.shop=shop;this.engaged=engaged;
    if(!this.root.hidden)this.paint(document.activeElement?.dataset?.gearId,document.activeElement?.dataset?.gearAction);
  }
  close() {
    this.root.hidden=true;
    if(this.lastFocus?.isConnected && !this.root.contains(this.lastFocus))this.lastFocus.focus?.({preventScroll:true});
  }
  requestClose(){this.close();this.onClose?.();}
  route(fn,id,arg) {
    const action=document.activeElement?.dataset?.gearAction;
    const result=fn?.(id,arg);
    if (typeof result==='string')this.message=result;
    else if (result?.message||result?.reason||result?.text)this.message=result.message||result.reason||result.text;
    else this.message='';
    if(!this.root.hidden)this.paint(id,action);
  }
  get equipped(){return pick(this.view?.equippedId,this.view?.equipped?.id,this.view?.equipped,this.view?.weapon?.id,'')}
  get weaponRows(){return asList(pick(this.view?.weapons,this.view?.inventory?.weapons,[])).filter(o=>o&&o.id)}
  materialName(id){return this.view?.currencyNames?.[id]?.name||labelMaterial(id);}
  get materials(){return asList(pick(this.view?.materials,this.view?.resources,this.view?.inventory?.materials,[])).filter(o=>o?.id)}
  paint(focusId,focusAction='select') {
    if(!this.view)return;
    if(this.shop){this.paintShop(focusId,focusAction);return;}
    const header=HTML('header','gear-header'), heading=HTML('div','gear-headtext');
    heading.append(HTML('p','gear-breadcrumb',this.view.active?'MỘ TRĂNG · KỶ NGUYÊN TÀN NGUYỆT':'MỘ TRĂNG · ĐẦM VỌNG'),HTML('h2','gear-title',this.forge?'Lò rèn':'Hành trang'));
    heading.lastElementChild.id='gearTitle';
    heading.append(HTML('p','gear-subtitle',this.forge?'Dùng nguyên liệu nhặt được để nâng vũ khí.':'Đổi vũ khí để thay đổi lối đánh và xem quá trình lên cấp.'));
    const close=iconButton('Đóng hành trang','Đóng','close','gear-secondary');close.prepend(uiIcon('x',{size:14}));close.setAttribute('aria-label','Đóng hành trang');
    header.append(heading,close);
    const summary=HTML('section','gear-summary');
    const grade=HTML('div','gear-level');
    const v=this.view, level=pick(v.level,v.progress?.level,1);
    grade.append(HTML('strong','gear-level-title','Cấp '+level));
    const xp=pick(v.xp,v.xpInLevel,v.progress?.current,0);
    const next=pick(v.progress?.required,v.xpToNext,v.nextXp);
    if(finite(next)>0){
      const meter=HTML('progress','gear-xp');
      meter.max=finite(next);meter.value=Math.max(0,Math.min(finite(xp),meter.max));meter.setAttribute('aria-label','Kinh nghiệm đến cấp sau');
      grade.append(meter,HTML('small','gear-muted',meter.value+' / '+meter.max+' XP'));
    }else grade.append(HTML('small','gear-muted',next===0?'Tối đa · '+finite(pick(v.totalXp,xp))+' XP':finite(xp)+' XP'));
    const tokens=HTML('div','gear-resources');tokens.setAttribute('aria-label','Nguyên liệu');
    const mats=this.materials.filter(m=>finite(pick(m.amount,m.count,m.quantity,0))>0);
    for (const m of mats) {
      const chip=HTML('span','gear-chip');chip.append(HTML('span','gear-material',pick(m.name,m.label,this.materialName(m.id))),HTML('b','gear-count',finite(pick(m.amount,m.count,m.quantity,0))));
      tokens.append(chip);
    }
    if(!mats.length)tokens.append(HTML('span','gear-muted','Chưa có nguyên liệu'));
    summary.append(grade,tokens);

    const rows=this.weaponRows;
    const current=rows.find(x=>x.id===this.selected)||rows.find(x=>x.id===this.equipped)||rows[0];
    this.selected=current?.id||'';
    const list=HTML('section','gear-list');list.setAttribute('aria-label','Danh sách vũ khí');
    list.append(HTML('h3','gear-section-title','Vũ khí'));
    for(const w of rows) {
      const b=iconButton(w.name||w.label||w.id,'','select','gear-weapon');
      b.dataset.gearId=w.id;b.setAttribute('aria-pressed',String(w.id===this.selected));
      const subs=HTML('span','gear-weapon-copy'), main=HTML('span','gear-weapon-title',pick(w.name,w.label,w.id));
      const tier=finite(pick(w.rank,w.plus,w.level,w.upgradeLevel,0));
      if(tier>0)main.append(HTML('b','gear-plus',' +'+tier));
      const detail=pick(w.art?.name,w.artName,typeof w.art==='string'?w.art:undefined,w.className,w.rarityName,'Vũ khí');
      subs.append(main,HTML('span','gear-muted',w.id===this.equipped?'Đang sử dụng · '+detail:detail));
      b.append(weaponGlyph(w.id,w),subs);list.append(b);
    }
    if(!rows.length)list.append(HTML('p','gear-muted','Chưa có vũ khí.'));
    const accessories=asList(v.gear), bag=asList(v.items).filter(row=>!mats.some(m=>m.id===row.id));
    if(!v.active&&(accessories.length||bag.length)){
      const more=HTML('details','gear-extras');
      more.open=this.extrasOpen??!matchMedia('(max-width: 595px)').matches;
      more.append(HTML('summary','gear-section-title gear-section-minor','Bùa và đồ nhiệm vụ'));
      more.addEventListener('toggle',()=>{if(more.isConnected)this.extrasOpen=more.open;});
      const things=HTML('ul','gear-things');
      for(const item of [...accessories,...bag]){
        const li=HTML('li','gear-thing');
        li.append(HTML('strong','',pick(item.name,item.label,item.id)+(finite(item.count)>1?' ×'+item.count:'')));
        if(item.description)li.append(HTML('small','gear-muted',item.description));
        things.append(li);
      }
      more.append(things);list.append(more);
    }
    const page=HTML('section','gear-details');if(current)this.detail(page,current);
    const grid=HTML('div','gear-grid');grid.append(list,page);
    const foot=HTML('footer','gear-footer');
    foot.append(HTML('span','gear-muted',this.engaged?'Thoát giao tranh để đổi hoặc nâng vũ khí.':'Esc hoặc I để đóng'));
    this.live=HTML('span','gear-feedback',this.message);
    this.live.setAttribute('role','status');foot.append(this.live);
    const tabs=HTML('nav','gear-tabs');tabs.setAttribute('aria-label','Mục hành trang');
    for(const [id,label] of [['arms','Vũ khí'],['gear','Giáp & bùa'],['growth','Chỉ số'],['allies','Đồng hành'],...(this.forge?[['craft','Chế đồ']]:[])]){
      const b=this.lateButton('tab',id,label);b.setAttribute('aria-pressed',String(this.gearTab===id));tabs.append(b);
    }
    if(v.active&&this.gearTab!=='arms'&&(this.gearTab!=='craft'||this.forge)){
      const sheet=this.paintLate();this.panel.replaceChildren(header,summary,tabs,sheet,foot);
    }else if(v.active)this.panel.replaceChildren(header,summary,tabs,grid,foot);
    else this.panel.replaceChildren(header,summary,grid,foot);
    if(focusId){
      const target=[...this.panel.querySelectorAll('[data-gear-id]')].find(b=>b.dataset.gearId===focusId&&b.dataset.gearAction===focusAction&&!b.disabled)
        || [...this.panel.querySelectorAll('[data-gear-id]')].find(b=>b.dataset.gearId===focusId);
      target?.focus({preventScroll:true});
    }
  }
  lateButton(action,id,label,{arg,disabled=false,desc}={}){
    const b=iconButton(desc||label,label,action,'gear-secondary');
    b.dataset.gearId=id;if(arg!=null)b.dataset.gearArg=arg;b.disabled=disabled;
    return b;
  }
  lateRow(name,info,buttons=[]){
    const li=HTML('div','gear-stat-row'),copy=HTML('div','gear-stat-copy');
    copy.append(HTML('strong','',name));
    if(info)copy.append(HTML('small','gear-muted',info));
    li.append(copy);
    if(buttons.length){const group=HTML('div','gear-stat-actions');group.append(...buttons);li.append(group);}
    return li;
  }
  paintLate(){
    const v=this.view, sheet=HTML('section','gear-late-sheet');
    const title=(name,detail)=>{sheet.append(HTML('h3','gear-section-title',name));if(detail)sheet.append(HTML('p','gear-muted',detail));};
    if(this.gearTab==='growth'){
      title('Điểm hành trình','Còn '+finite(v.points)+' điểm để phân bổ.');
      for(const [id,a] of Object.entries(v.attributes||{}))
        sheet.append(this.lateRow(a.name+' · '+finite(v.stats?.[id]),a.detail,[this.lateButton('allocate',id,'Thêm 1 điểm',{disabled:!a.canAllocate||this.engaged,desc:'Tăng '+a.name})]));
    }else if(this.gearTab==='gear'){
      title('Trang bị đang mang','Trang bị có đánh đổi. Đọc tác dụng trước khi đổi.');
      const slots={head:'Đầu',body:'Thân',arms:'Tay',feet:'Chân',relic1:'Bùa I',relic2:'Bùa II',relic3:'Bùa III'};
      const stash=asList(v.stash);
      for(const [slot,name] of Object.entries(slots)){
        const worn=stash.find(item=>item.id===v.loadout?.[slot]);
        const choices=stash.filter(item=>item.slot===(slot.startsWith('relic')?'relic':slot)&&!item.equippedIn);
        const box=HTML('details','gear-loadout');box.id='slot-'+slot;
        box.open=this.lateExpanded===slot;
        box.addEventListener('toggle',()=>{if(box.isConnected&&(box.open||this.lateExpanded===slot))this.lateExpanded=box.open?slot:null;});
        box.append(HTML('summary','gear-slot-summary',name+' · '+(worn?.name||'Trống')));
        if(worn)box.append(this.lateRow(worn.name,worn.description,[this.lateButton('slot','','Tháo',{arg:slot,disabled:this.engaged,desc:'Tháo '+worn.name})]));
        for(const a of choices)box.append(this.lateRow(a.name,a.description,[this.lateButton('slot',a.id,'Trang bị',{arg:slot,disabled:this.engaged,desc:'Trang bị '+a.name+' vào '+name})]));
        if(!worn&&!choices.length)box.append(HTML('p','gear-muted','Chưa có món phù hợp.'));
        sheet.append(box);
      }
      const keepsakes=asList(v.gear).filter(item=>!item.slot);
      if(keepsakes.length){
        title('Kỷ vật và dấu ấn');
        for(const a of keepsakes)sheet.append(this.lateRow(a.name||a.id,a.description));
      }
    }else if(this.gearTab==='allies'){
      title('Đồng hành','Chọn trước khi giao chiến. Nhấn T để gọi.');
      const list=asList(v.lateSummons);
      for(const a of list)sheet.append(this.lateRow(a.name+(a.armed?' · Đã chọn':''),a.description+(a.charges?'':' Đã dùng.'),[
        this.lateButton('summon',a.id,a.armed?'Đã chọn':'Chọn',{disabled:a.armed||this.engaged,desc:'Chọn '+a.name})
      ]));
      if(!list.length)sheet.append(HTML('p','gear-muted','Chưa có ai đồng hành. Gặp người trong chuyến đi để mở lựa chọn.'));
    }else if(this.gearTab==='craft'){
      title('Chế tại lò','Nguyên liệu chế đồ cũng có thể dùng để nâng vũ khí.');
      for(const item of asList(v.craft)){
        const cost=Object.entries(item.cost||{}).map(([id,n])=>n+' '+this.materialName(id)).join(' · ');
        sheet.append(this.lateRow(item.name,[item.description,cost].filter(Boolean).join('  /  '),[
          this.lateButton('craft',item.id,item.stock<1?'Đã chế':'Chế',{disabled:!item.canBuy||this.engaged,desc:'Chế '+item.name})
        ]));
      }
      if(!v.craft?.length)sheet.append(HTML('p','gear-muted','Chưa có công thức tại lò này.'));
    }
    return sheet;
  }
  paintShop(focusId,focusAction='select') {
    const header=HTML('header','gear-header'), h=HTML('div','gear-headtext');
    const title=HTML('h2','gear-title',this.view.active?'Hàng của người đi đường':'Sạp Bà Lựu');title.id='gearTitle';
    h.append(HTML('p','gear-breadcrumb',this.view.active?'MỘ TRĂNG · KỶ NGUYÊN TÀN NGUYỆT':'MỘ TRĂNG · RỪNG CHUÔNG MÙ'),title,
      HTML('p','gear-subtitle',this.view.active?'Đổi nguyên liệu lấy đồ dùng cho chuyến đi.':'Đổi Đồng chuông lấy đồ dùng cho chuyến đi.'));
    const back=iconButton('Đóng sạp hàng','Đóng','close','gear-secondary');back.prepend(uiIcon('x',{size:14}));header.append(h,back);
    const tender=this.view.active?'cash':'coin',wallet=finite(this.view.materials?.[tender]??0),currency=this.materialName(tender);
    const account=this.view.account??{};
    const summary=HTML('div','gear-summary gear-market-summary');
    const value=HTML('span','gear-chip');value.append(HTML('span','gear-material',currency),HTML('b','gear-count',wallet));
    summary.append(value,HTML('span',account.debt?'gear-market-debt':'gear-muted',account.line));
    const body=HTML('div','gear-grid'), list=HTML('section','gear-list'), itemPanel=HTML('section','gear-details');
    const offers=[...asList(this.view.merchant),...(this.view.active?asList(this.view.craft).filter(o=>o.spot===this.view.shop).map(o=>({...o,recipe:true})):[])];
    const item=offers.find(row=>row.id===this.selected)??offers[0];
    this.selected=item?.id??'';
    list.append(HTML('h3','gear-section-title','Hàng trong sạp'));
    for(const o of offers){
      const b=iconButton(o.name,'','select','gear-weapon');
      b.dataset.gearId=o.id;b.setAttribute('aria-pressed',String(this.selected===o.id));
      const ico=HTML('span','gear-glyph gear-glyph-market');ico.append(uiIcon(o.id==='resin'?'hammer':o.id==='settle'?'scroll-text':'backpack'));
      const copy=HTML('span','gear-weapon-copy');
      copy.append(HTML('span','gear-weapon-title',o.name),HTML('span','gear-muted',o.stock>0?Object.entries(o.cost||{}).map(([id,n])=>n+' '+this.materialName(id)).join(' · '):'Đã bán hết'));
      b.append(ico,copy);list.append(b);
    }
    if(item){
      const entries=Object.entries(item.cost||{});
      itemPanel.append(HTML('span','gear-label',item.id==='settle'?'SỔ NỢ':item.recipe?'CÔNG THỨC':'VẬT DỤNG'),
        HTML('h3','gear-item-name',item.name),HTML('p','gear-muted',item.description));
      const box=HTML('div','gear-cost');
      for(const [id,cost] of entries){
        const line=HTML('div','gear-cost-line');
        line.append(HTML('span','',item.id==='settle'?'Số cần trả':this.materialName(id)),
          HTML('b',finite(this.view.materials?.[id])<cost?'gear-missing':'',item.id==='settle'?cost+' '+this.materialName(id):cost));
        box.append(line);
      }
      itemPanel.append(box);
      const actions=HTML('div','gear-actions');
      const b=iconButton('Xác nhận giao dịch',item.stock<1?'Hết hàng':item.id==='settle'?'Thanh toán':item.recipe?'Chế':'Đổi lấy',item.recipe?'craft':'buy','gear-primary');
      b.dataset.gearId=item.id;b.disabled=!item.canBuy||this.engaged;actions.append(b);
      if(!item.canBuy&&item.stock>0)actions.append(HTML('span','gear-muted',account.debt&&item.id!=='settle'?'Trả nợ trước khi mua.':this.view.active?'Chưa đủ nguyên liệu.':'Chưa đủ Đồng chuông.'));
      itemPanel.append(actions);
    }else itemPanel.append(HTML('p','gear-muted','Chưa có món nào để đổi.'));
    body.append(list,itemPanel);
    const foot=HTML('footer','gear-footer');foot.append(HTML('span','gear-muted','Esc hoặc I để đóng'));this.live=HTML('span','gear-feedback',this.message);this.live.setAttribute('role','status');foot.append(this.live);
    this.panel.replaceChildren(header,summary,body,foot);
    if(focusId){
      const b=[...this.panel.querySelectorAll('[data-gear-id]')].find(x=>x.dataset.gearId===focusId&&x.dataset.gearAction===focusAction&&!x.disabled);
      b?.focus({preventScroll:true});
    }
  }
  detail(page,w) {
    const tier=finite(pick(w.rank,w.plus,w.level,w.upgradeLevel,0)), name=pick(w.name,w.label,w.id);
    const cap=finite(pick(w.cap,w.maxLevel,this.view?.maxUpgrade,10),10);
    const head=HTML('div','gear-hero'), descr=HTML('div','gear-hero-copy');
    descr.append(HTML('h3','gear-item-name',name+(tier?' +'+tier:'')));
    descr.append(HTML('p','gear-muted',pick(w.rarity,w.rarityName,w.className,'Vũ khí')));
    head.append(weaponGlyph(w.id,w,'gear-glyph-large'),descr);page.append(head);
    const art=w.art;
    const artName=pick(art?.name,w.artName,typeof art==='string'?art:undefined);
    if(artName){
      const g=HTML('div','gear-art');g.append(HTML('span','gear-label','NGUYỆT THỨC'),HTML('strong','gear-art-name',artName));
      const desc=pick(art?.description,art?.detail,w.artDescription,w.description);if(desc)g.append(HTML('p','gear-muted',desc));
      page.append(g);
    }
    const metrics=asList(w.stats);
    if(Number.isFinite(w.attack))metrics.push({id:'attack',label:'Sức đánh',value:w.attack+'%'});
    if(Number.isFinite(this.view?.stats?.maxHp))metrics.push({id:'maxHp',label:'Máu tối đa',value:this.view.stats.maxHp});
    if(Number.isFinite(this.view?.stats?.maxEnergy))metrics.push({id:'maxEnergy',label:'Thể lực tối đa',value:this.view.stats.maxEnergy});
    if(metrics.length){
      const bar=HTML('dl','gear-metrics');for(const stat of metrics.slice(0,4)){
        const pair=HTML('div','gear-metric');pair.append(HTML('dt','gear-muted',pick(stat.label,stat.name,stat.id)),HTML('dd','',pick(stat.value,stat.amount,'—')));bar.append(pair);
      }page.append(bar);
    }
    const next=pick(w.nextUpgrade,w.upgrade,w.next,w.cost?{cost:w.cost,canUpgrade:w.canUpgrade}:undefined);
    const costs=asList(pick(next?.cost,next?.costs,w.upgradeCost,next?.materials)).filter(m=>finite(pick(m.required,m.need,m.cost,m.amount,m.count,m.quantity))>0);
    const need=HTML('div','gear-cost');
    if(tier>=cap)need.append(HTML('p','gear-muted','Vũ khí đã đạt cấp nâng tối đa.'));
    else if(costs.length){
      need.append(HTML('span','gear-label','NÂNG LÊN +'+(tier+1)));
      for(const m of costs){
        const quantity=finite(pick(m.required,m.need,m.cost,m.amount,m.count,m.quantity));
        const holds=this.materials.find(x=>x.id===m.id);
        const have=finite(pick(m.owned,m.have,holds?.amount,holds?.count,holds?.quantity,0));
        const line=HTML('div','gear-cost-line');line.append(HTML('span','',pick(m.name,m.label,this.materialName(m.id))),HTML('b',have<quantity?'gear-missing':'',have+' / '+quantity));need.append(line);
      }
    }
    if(need.childNodes.length)page.append(need);
    const actions=HTML('div','gear-actions');
    const selected=w.id===this.equipped;
    const equip=iconButton('Cầm vũ khí này',selected?'Đang sử dụng':'Trang bị','equip','gear-secondary');
    equip.prepend(uiIcon('swords',{size:14}));equip.dataset.gearId=w.id;equip.disabled=selected||this.engaged;actions.append(equip);
    if(tier<cap&&(costs.length||next)){
      const up=iconButton('Nâng vũ khí',this.forge?'Nâng lên +'+(tier+1):'Nâng tại lò rèn','upgrade','gear-primary');
      up.prepend(uiIcon('hammer',{size:14}));up.dataset.gearId=w.id;
      const affordable=pick(next?.canUpgrade,next?.affordable,w.canUpgrade,true);
      up.disabled=!this.forge||this.engaged||!affordable;
      if(up.disabled)up.title=this.engaged?'Chờ giao tranh kết thúc':!this.forge?'Đến lò rèn để nâng':'Chưa đủ nguyên liệu';
      actions.append(up);
    }
    page.append(actions);
    if(Array.isArray(w.styles)&&w.styles.length>1){
      const list=HTML('div','gear-art gear-alt-arts');list.append(HTML('span','gear-label','ĐỔI NGUYỆT THỨC'));
      for(const a of w.styles){
        const active=a.id===w.artId;
        list.append(this.lateRow(a.name,a.description,[this.lateButton('art',w.id,active?'Đang dùng':'Dùng',{arg:a.id,disabled:active||this.engaged,desc:'Chọn '+a.name})]));
      }
      page.append(list);
    }
  }
}
