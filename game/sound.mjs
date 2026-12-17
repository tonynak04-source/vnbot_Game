// Original real-time score: pentatonic plucks, drum membrane, resonant bronze.
export class Sound{
 constructor(){this.muted=false;this.beat=0;this.next=0}
 start(){
  if(!this.ctx){
   try{
    const c=this.ctx=new AudioContext(),main=this.main=c.createGain();
    const compressor=c.createDynamicsCompressor();main.connect(compressor);compressor.connect(c.destination);
    main.gain.value=this.muted?0:.30;
    this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
    const a=this.noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1;
   }catch{this.ctx=null;return}
  }
  if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
 }
 toggle(){this.muted=!this.muted;this.start();if(this.ctx)this.main.gain.setTargetAtTime(this.muted?0:.30,this.ctx.currentTime,.035)}
 tone(f,end,len,amp,offset=0,type='sine',attack=.006){
  const c=this.ctx;if(this.muted||!c)return;
  const t=c.currentTime+offset,o=c.createOscillator(),v=c.createGain();o.type=type;
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(amp,t+attack);v.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(v);v.connect(this.main);o.start(t);o.stop(t+len+.02);
 }
 sweep(f,len,amp){
  const c=this.ctx;if(this.muted||!c)return;
  const t=c.currentTime,b=c.createBufferSource(),fl=c.createBiquadFilter(),v=c.createGain();
  b.buffer=this.noise;fl.type='bandpass';fl.Q.value=.81;
  fl.frequency.setValueAtTime(f,t);fl.frequency.exponentialRampToValueAtTime(f*.18,t+len);
  v.gain.setValueAtTime(.001,t);v.gain.exponentialRampToValueAtTime(amp,t+.014);v.gain.exponentialRampToValueAtTime(.0001,t+len);
  b.connect(fl);fl.connect(v);v.connect(this.main);b.start(t);b.stop(t+len);
 }
 drum(strength=1){this.tone(148,37,.48,.82*strength);this.tone(81,38,.77,.36*strength);this.sweep(1550,.18,.38*strength)}
 bell(f,a=.28){
  for(const [r,k] of [[1,1],[2.022,.53],[2.83,.18],[4.32,.08]])this.tone(f*r,f*r*.997,1.53/k**.15,a*k);
 }
 event(e){
  switch(e.kind){
   case 'wind':this.tone(64,e.id==='bloom'?244:122,.98,.15,0,'triangle',.34);break;
   case 'cue':if(e.red)this.tone(253,80,.26,.34,0,'triangle');else this.bell(836,.31);break;
   case 'slash':this.sweep(e.action==='cut'?5400:3050,.26,.69);break;
   case 'impact':this.drum(.87);this.sweep(3390,.29,.65);break;
   case 'hit':this.drum(e.finisher?1.5:e.heavy?1.02:.68);this.tone(474,64,.13,.43,0,'triangle');this.sweep(4260,.13,.62);break;
   case 'dodge':this.sweep(2400,.37,.42);break;
   case 'wound':this.drum(1.15);this.tone(311,33,.56,.29,0,'sawtooth');break;
   case 'guard':this.tone(580,677,.12,.11);break;
   case 'counter':case 'break':this.bell(663,.41);this.bell(991,.20);this.sweep(6100,.13,.84);break;
   case 'evade':this.tone(278,732,.41,.31);break;
   case 'heal':case 'bless':this.bell(497);this.tone(740,744,.62,.18,.14);break;
   case 'enter':case 'phase':this.drum(1.45);this.bell(e.kind==='phase'?110:164,.44);break;
   case 'loss':this.bell(73,.49);this.tone(110,41,2,.38);break;
   case 'collect':this.bell(566,.25);break;
   case 'seal':this.bell(266,.35);this.tone(587,588,1.42,.21,.29,'sine',.04);break;
   case 'deflect':this.sweep(5650,.18,.54);this.tone(521,161,.239,.28,0,'triangle');break;
   case 'gate':this.drum(1.95);this.tone(54,32,1.68,.29,0,'triangle',.32);this.sweep(510,.97,.29);break;
   case 'cinematic':this.bell(110,.35);this.tone(55,52,2.0,.36,0,'triangle',.21);break;
   case 'shortcut':case 'rest':case 'restore':
    [294,392,587].forEach((f,j)=>this.tone(f,f,1.1,.233,j*.16,'triangle',.043));break;
   case 'fall-of-sen':this.drum(1.64);this.bell(193,.29);this.tone(72,46,2,.43,0,'sine',.14);break;
   case 'cross-layer':this.bell(e.layer==='well'?109:392,.23);this.sweep(1410,.48,.23);break;
   case 'ring':this.bell(301,.31);this.bell(454,.11);break;
   case 'alarm':this.drum(.96);this.bell(187,.29);break;
   case 'judgement':case 'summon':this.bell(277,.33);[440,587,660].forEach((f,j)=>this.tone(f,f,1.33,.18,.21+j*.13,'sine',.021));break;
   case 'cross-realm':this.tone(289,59,1.14,.24,0,'sine',.12);this.sweep(1802,.64,.18);break;
   case 'loot':case 'bell-loot':this.tone(588,589,.35,.16,0,'triangle',.08);break;
   case 'oath':case 'chime':case 'vow':this.bell(352,.35);this.tone(522,523,.63,.08,.18,'sine',.11);break;
   case 'major':case 'forest-phase':case 'undertow-phase':this.tone(67,46,1,.44,.011,'triangle',.13);this.drum(.97);break;
   case 'chapter-boss':this.bell(299,.20);this.bell(561,.12);break;
   case 'temper':this.sweep(4990,.27,.54);this.tone(621,380,.31,.34);break;
   case 'win':[220,330,440,494,660,880].forEach((f,j)=>this.tone(f,f,2.75,.27,j*.162,'sine',.03));break;
  }
 }
 tick(run){
  const c=this.ctx;if(!c||this.muted||run.outcome||c.currentTime<this.next)return;
  const inForest=run.realm==='chuong',under=inForest&&run.chuong?.layer==='well',night=inForest&&run.chuong?.night;
  const n=this.beat++,deep=run.realm==='crypt'||under,speed=run.boss.phase===2?.31:deep?.48:night?.457:.411;
  this.next=c.currentTime+speed;
  if(n%8===0){this.tone(55,55,4,.20,0,'sine',.35);this.tone(83,82.5,3,.11,0,'sine',.47)}
  if(run.mode==='battle'&&[0,6,9,12].includes(n%16))this.drum(n%4===0?.41:.205);
  const pattern=inForest?[294,0,440,0,0,523,0,0,0,392,0,0,349,0,294,0,0,440,523,0,0,660,0,0,0,523,0,0,392,0,349,0]:[330,0,247,0,220,0,0,165,0,0,220,0,294,0,247,0,165,0,0,330,0,370,440,0,494,0,0,440,0,330,294,0];
  const f=pattern[n%32]*(deep?.75:1);if(f){this.tone(f*1.012,f,1.16,.115,0,'triangle',.019);this.tone(f*2,f*2,1.64,.041,.167)}
 }
}
