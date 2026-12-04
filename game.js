(()=>{
const c=document.querySelector('#game'),g=c.getContext('2d'),W=960,H=540,$=id=>document.getElementById(id);
const chapters=[
 {n:'CHAPTER 1',name:'WINDSWEPT MEADOW',title:'바람의 초원',sky:['#51c9ed','#c7f4f3'],ground:'#65bd4e',top:'#a5e65d',soil:'#8b5944',hill:'#63cda0',hills:['#63cda0','#77cda2','#3b9c79']},
 {n:'CHAPTER 2',name:'SLEEPING MUSHROOM FOREST',title:'잠든 버섯 숲',sky:['#2c6f6f','#a8d8b4'],ground:'#2f7a5e',top:'#7fd36f',soil:'#5e4338',hill:'#2c7d6d',hills:['#2c7d6d','#25695d','#1d5a4e']},
 {n:'CHAPTER 3',name:'ICE & LAVA CANYON',title:'얼음과 용암의 협곡',sky:['#6f8fd8','#f2b9a0'],ground:'#5e86ad',top:'#d8f5ff',soil:'#4c5f83',hill:'#9aa6d6',hills:['#9aa6d6','#7e88b8','#5a3b4d']},
 {n:'CHAPTER 4',name:'STARLIGHT TERMINUS',title:'별빛의 종착지',sky:['#150f3a','#6a4bb0'],ground:'#4b3f8a',top:'#a9a0ff',soil:'#2e2760',hill:'#3a2f7a',hills:['#3a2f7a','#2e2566','#241c55']}
];
const defs=[];chapters.forEach((ch,ci)=>{for(let n=0;n<10;n++)defs.push({...ch,ch:ci,n,name:`${ci+1}-${n+1} ${ch.name}`,length:4600+n*160+ci*200});});
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const KCI={sprout:0,wave:0,mpop:1,poison:1,patch:2,meteor:3,vine:0,tree:0,spike:0,bed:0,trap:1,icicle:2,root:1,plant:1,vent:2,heat:2,laser:3,energy:3};
const PAL={spike:['#f17e70','#f28aa0','#9fd8ff','#c7a4ff'],plant:['#4fb05a','#e0457e','#7fe3ff','#7affd0'],tree:['#6e4a36','#6e4a36','#6a86a8','#6f5bd8'],root:['#5a3d2d','#5a3d2d','#566f94','#5b4bb0']};

let MAX_AMMO=5,ammo=5,ammoFlash=0;
const dev={on:false,god:false,box:false,slow:false};let stage=0,coins=0,keys={},mode='menu',camera=0,last=0,player,plats,items,spikes,enemies,shots,goal,checkpoint,checkpointSpots,checkpointIndex,particles,decor,moving,springPads,goalFloorY=455,dyn=[],haz=[],fogs=[],worldZones=[],petals=[],clouds=[],warp=0,gt=0,fade=1.5,banner=null,fogLvl=0,maxStage=0,saveToast=0,saveDone=false,bossStartX=0,bossStartY=455;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// 실제 배경음: 버튼을 누른 사용자 동작에서 AudioContext를 열어 브라우저 자동재생 제한을 준수한다.
let audioCtx=null,musicTimer=null,musicOn=false,musicStep=0,musicGain=null;
let shopOwned={mint:false,star:false,shield:false},equipped='default',accessory=false,shieldReady=true,shieldTime=0;
function sfx(freq=880,duration=.12,type='sine'){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!audioCtx)audioCtx=new AC();if(audioCtx.state==='suspended')audioCtx.resume();const o=audioCtx.createOscillator(),v=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(freq,audioCtx.currentTime);o.frequency.exponentialRampToValueAtTime(freq*.72,audioCtx.currentTime+duration);v.gain.setValueAtTime(.0001,audioCtx.currentTime);v.gain.exponentialRampToValueAtTime(.13,audioCtx.currentTime+.012);v.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+duration);o.connect(v);v.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration+.02);}catch(e){}}
const melodies=[[392,494,587,494,440,523,659,523],[330,392,494,392,349,440,523,440],[294,349,440,349,330,392,466,392],[392,523,659,784,659,523,587,494]];
function musicTick(){if(!audioCtx||!musicGain||!musicOn)return;const notes=melodies[defs[stage].ch],freq=notes[musicStep%notes.length];musicStep++;const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type='square';osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.035,audioCtx.currentTime+.025);gain.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+.22);osc.connect(gain);gain.connect(musicGain);osc.start();osc.stop(audioCtx.currentTime+.24);}
async function toggleMusic(){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC){$('soundBtn').textContent='×';$('soundBtn').title='이 브라우저는 오디오를 지원하지 않습니다';return;}if(!audioCtx)audioCtx=new AC();if(audioCtx.state==='suspended')await audioCtx.resume();musicOn=!musicOn;if(musicOn){musicGain=audioCtx.createGain();musicGain.gain.value=.55;musicGain.connect(audioCtx.destination);musicStep=0;musicTick();musicTimer=setInterval(musicTick,260);$('soundBtn').textContent='♫ ON';$('soundBtn').title='음악 끄기';}else{clearInterval(musicTimer);musicTimer=null;if(musicGain){musicGain.gain.setTargetAtTime(.0001,audioCtx.currentTime,.04);musicGain=null;}$('soundBtn').textContent='♫ OFF';$('soundBtn').title='음악 켜기';}}catch(err){$('soundBtn').textContent='♫';$('soundBtn').title='오디오를 시작하지 못했습니다';console.error(err);}}
function pool(ci,n){
 // 챕터별 장애물은 서로 섞이지 않는다. 후반으로 갈수록 같은 테마 안에서만 패턴이 조금 복잡해진다.
 if(ci===0)return n<3?['vine','tree']:['vine','tree','spike'];
 if(ci===1)return n<3?['mpop','poison']:['mpop','poison','root','plant'];
 if(ci===2)return n<3?['patch','vent']:['patch','vent','heat','icicle'];
 return n<3?['meteor','laser']:['meteor','laser','energy'];}
function skyBridge(gx,gw,fy,t,R,ci){const pw=Math.round(98-t*24),k=Math.max(2,Math.ceil((gw-80)/(pw+80))),TY=['wood','mushroom','ice','star'][ci],hs=new Set([Math.floor(R()*k)]);
 const kinds=[...Array(k)].map((_,j)=>{if(!hs.has(j))return null;return ci===1?(R()<.5?'mpop':'poison'):ci===2?'patch':ci===3?'meteor':(t>.25?'vine':null);});
 const ws=kinds.map(q=>q==='sprout'||q==='poison'||q==='vine'?Math.max(pw,92):pw),tot=ws.reduce((a,b)=>a+b,0),d=(gw-tot)/(k+1);let x=gx+d;
 for(let j=0;j<k;j++){const w=ws[j],y=fy-(j%2?52:18)-Math.round(R()*8),cx=x+w/2,q=kinds[j],ph=R()*4;plats.push({x,y,w,type:TY,floating:true,baseY:y,phase:0});
  if(q==='vine')haz.push({k:'vine',ci:0,x:cx-15,y:y-48,w:30,h:48});
  else if(q==='sprout')haz.push({k:'sprout',ci:0,x:cx-17,w:34,base:y,H:84,T:2.8-t*.8,ph});
  else if(q==='mpop')haz.push({k:'mpop',ci:1,x:cx-30,w:60,base:y,T:3.4-t*.9,ph});
  else if(q==='poison')haz.push({k:'poison',ci:1,x:cx-4,y:y-8,w:8,h:8});
  else if(q==='patch')haz.push({k:'patch',kind:j%2?'ice':'lava',ci:2,x,w,base:y,T:4-t*1,ph});
  else if(q==='meteor')haz.push({k:'meteor',ci:3,zx:x-10,zw:w+20,base:y,T:3.2-t*.8,ph,seed:R()*100,sz:Math.round(26+t*10)});
  x+=w+d;}
 for(let i=0;i<5;i++)items.push({x:gx+gw*(i+1)/6,y:fy-105-Math.sin(i/4*Math.PI)*40,got:false,bob:i});}

// 고난도 '시련 구간': 작은 발판을 점프 한계 근처 간격으로 이어 정확한 점프를 요구하고,
// 챕터별 기존 장애물을 '타이밍을 맞춰야 하는 발판'에만 붙인다. (모든 간격은 점프 가능 범위 안)
function gauntPlan(t,R,ci){
 const m=3+(t>.45?1:0)+(R()<.45?1:0),gapT=Math.round(112+t*32),plain=Math.round(56-t*10);
 const hazOn=t>=.2,os=[],ws=[],hz=[];let o=0;
 for(let j=0;j<m;j++){o=Math.max(-28,Math.min(28,o+[-28,0,28][Math.floor(R()*3)]));os.push(o);
  const h=hazOn&&j%2===1;hz.push(h);ws.push(h?(ci===2?84:ci===3?96:104):plain);}
 if(Math.abs(os[m-1])>28)os[m-1]=0;
 const gw=ws.reduce((a,b)=>a+b,0)+(m+1)*gapT;
 return {m,gapT,os,ws,hz,gw};}
function gauntBuild(gp,gx,fy,t,R,ci){
 const TY=['wood','mushroom','ice','star'][ci];let x=gx+gp.gapT;
 for(let j=0;j<gp.m;j++){
  const w=gp.ws[j],y=fy+gp.os[j],cx=x+w/2,ph=R()*4;
  plats.push({x,y,w,type:TY,floating:true,baseY:y,phase:0,ice:ci===2,gnt:1});
  if(gp.hz[j]){
   if(ci===0){if(R()<.5)haz.push({k:'sprout',ci:0,x:cx-17,w:34,base:y,H:84,T:2.8-t*.8,ph});else haz.push({k:'vine',ci:0,x:cx-15,y:y-48,w:30,h:48});}
   else if(ci===1){if(R()<.5)haz.push({k:'plant',ci:1,x:cx-20,w:40,base:y,H:64,T:2.7-t*1.3-.12,ph});else haz.push({k:'mpop',ci:1,x:cx-30,w:60,base:y,T:3.4-t*.9,ph});}
   else if(ci===2)haz.push({k:'patch',kind:R()<.65?'lava':'ice',ci:2,x,w,base:y,T:4-t*1,ph});
   else haz.push({k:'meteor',ci:3,zx:x-10,zw:w+20,base:y,T:3.2-t*.8,ph,seed:R()*100,sz:Math.round(26+t*10)});
  }
  items.push({x:cx,y:y-42,got:false,bob:j});
  x+=w+gp.gapT;}
}
function finalChallengeBridge(gx,gw,fy,ci){
 // 마지막 구간은 기존 게임의 발판/장애물만 사용한다.
 // 발판은 넓고 간격을 일정하게 두며, 장애물은 발판 표면이나 그 위의
 // 정해진 위험 구역에만 배치해 공중에 떠 있는 것처럼 보이지 않게 한다.
 const k=7,w=84,d=(gw-k*w)/(k+1),TY=['wood','mushroom','ice','star'][ci],R=rng(stage*31+7);
 const levels=[16,38,20,44,22,36,14];
 let x=gx+d;
 bossStartX=gx-54;bossStartY=fy;
 for(let j=0;j<k;j++){
  const y=fy-levels[j],cx=x+w/2;
  plats.push({x,y,w,type:TY,floating:true,baseY:y,phase:0});
  // 네 챕터의 원래 장애물만 사용하고, 두 발판마다 하나 정도만 배치한다.
  // 장애물의 기준 높이는 항상 해당 발판의 윗면(y)이다.
  if(j===1||j===3||j===5){
   if(ci===0){
    // 뾰족한 가시 대신 초원 챕터의 기존 이동 나무 장애물로 교체
    haz.push({k:'tree',ci:0,x:cx-17,y0:y-72,w:34,h:56,amp:34,sp:3.2+stage*.035,ph:R()*6});
   }else if(ci===1){
    haz.push({k:'mpop',ci:1,x:cx-30,w:60,base:y,T:2.25,ph:R()*2.25});
   }else if(ci===2){
    haz.push({k:'patch',kind:j===3?'lava':'ice',ci:2,x:x+5,w:w-10,base:y,T:3.25,ph:R()*3.25});
   }else{
    const zoneW=92;
    haz.push({k:'meteor',ci:3,zx:cx-zoneW/2,zw:zoneW,base:y,T:2.65,ph:R()*2.65,seed:R()*100,sz:30});
   }
  }
  // 두 발판에는 기존 몬스터를 배치해 마지막 구간의 긴장감은 유지한다.
  // 몬스터는 발판 위에서만 좌우로 순찰하며, 점프하거나 X 공격으로 처치할 수 있다.
  if(j===2||j===6||(ci>=2&&j===4)){
   const ex=x+8, ew=30, lo=ex, hi=x+w-ew-2;
   enemies.push({x:ex,y:y-29,lo,hi,dir:j===2?1:-1,alive:true,homeY:y-29,speed:(2.65+stage*.035)*(ci>=2?1.22:1)});
  }
  x+=w+d;
 }
 // 코인은 발판 위를 따라 배치해 점프 경로를 자연스럽게 안내한다.
 for(let i=0;i<4;i++){
  const px=gx+gw*(i+1)/5;
  items.push({x:px,y:fy-94-(i%2)*10,got:false,bob:i});
 }
}
function filler(kind,gx,gw,fy,t,R,oci){const STY=['wood','mush','ice','star'];if(kind==='sky'){skyBridge(gx,gw,fy,t,R,oci);return;}
 if(kind==='move'){const w=Math.round(84-t*24-oci*3);dyn.push({kind:'move',style:STY[oci===1?0:oci],ci:oci,w,h:14,cx:gx+gw/2,cy:fy-4,ax:(gw-w)/2+10,ay:oci===3?28:0,sp:1+t*1.1+oci*.1,ph:R()*6,x:0,y:0,solid:true});return;}
 if(kind==='tele'){const w=Math.round(80-t*18);dyn.push({kind:'tele',style:'star',ci:3,w,h:14,pos:[[gx-10,fy],[gx+gw-w+10,fy]],T:2.6-t*.9,ph:R()*3,x:0,y:0,solid:true});return;}
 if(kind==='lift'||kind==='sink'){const k=gw>=205?3:2,sw=Math.round(76-t*14),sp=(gw-sw*k)/(k+1),sty=STY[oci];for(let j=0;j<k;j++){const x=gx+sp*(j+1)+sw*j;if(kind==='lift')dyn.push({kind:'lift',style:sty,ci:oci,x,y:0,w:sw,h:14,cy:fy-22,ay:34+t*8,sp:.9+t*.7,ph:j*2.1,solid:true});else dyn.push({kind:'sink',style:sty,ci:oci,x,y:fy-8,by:fy-8,off:0,w:sw,h:14,solid:true});}return;}
 const k=gw>=205?3:2,sw=Math.round(64-t*16-oci*2),sp=(gw-sw*k)/(k+1),on=2.4-t*.7-oci*.05,per=on+1+t*.25;
 for(let j=0;j<k;j++){const x=gx+sp*(j+1)+sw*j;
  if(kind==='mush')plats.push({x,y:fy+(j%2?-24:0),w:sw+6,type:'mushroom',floating:true,baseY:fy,phase:0});
  else if(kind==='crumble')dyn.push({kind:'crumble',style:STY[oci],ci:oci,x,y:fy,w:sw,h:14,state:0,timer:0,delay:.48-t*.18-oci*.03,solid:true});
  else dyn.push({kind:'blink',style:'ice',ci:2,x,y:fy,w:sw,h:14,on,per,ph:j*per/k,solid:true});}}
function place(kd,s,px,t,R,ci){const n_=Math.round(t*9);const oci=ci,y=s.y,sp=1.8+t*1.65,ph=R()*6;
 if(kd==='vine')haz.push({k:'vine',ci:oci,x:px-15,y:y-48,w:30,h:48});
 else if(kd==='spike')haz.push({k:'spike',ci:oci,x:px-24,y:y-14,w:48,h:14});
 else if(kd==='tree')haz.push({k:'tree',ci:oci,x:px-17,w:34,h:56,y0:y-85,amp:45,sp:2.35+t*2.0+ci*.18,ph});
 else if(kd==='root')haz.push({k:'root',ci:oci,x0:px-62,x1:px+62,y:y-44,w:72,h:44,sp:sp,ph});
 else if(kd==='plant')haz.push({k:'plant',ci:oci,x:px-20,w:40,base:y,H:64,T:2.7-t*1.3-ci*.12,ph});
 else if(kd==='trap')haz.push({k:'trap',ci:oci,x:px-36,w:72,base:y,H:26,T:2.6-t*.8-ci*.08,ph});
 else if(kd==='bed')haz.push({k:'spike',ci:oci,x:px-44,y:y-14,w:88,h:14});
 else if(kd==='icicle')haz.push({k:'icicle',ci:oci,x:px-14,w:28,yt:y-172,base:y,T:3.4-t*1-ci*.1,ph});
 else if(kd==='sprout')haz.push({k:'sprout',ci:oci,x:px-17,w:34,base:y,H:84,T:2.8-t*.8-ci*.05,ph});
 else if(kd==='wave'){const T=3-t*.8,b=R()*3;for(let i=-1;i<=1;i++)haz.push({k:'sprout',ci:oci,x:px+i*72-17,w:34,base:y,H:84,T,ph:b+(i+1)*.42});}
 else if(kd==='mpop')haz.push({k:'mpop',ci:oci,x:px-30,w:60,base:y,T:3.6-t*1-ci*.05,ph});
 else if(kd==='poison')haz.push({k:'poison',ci:oci,x:px-4,y:y-8,w:8,h:8});
 else if(kd==='patch')haz.push({k:'patch',kind:R()<.5?'lava':'ice',ci:oci,x:px-70,w:140,base:y,T:4.2-t*1.1,ph});
 else if(kd==='meteor'){const zw=Math.min(s.w-100,300),m0={k:'meteor',ci:oci,zx:px-zw/2,zw,base:y,T:3.4-t*.9,ph,seed:R()*100,sz:Math.round(28+t*12)};haz.push(m0);if(n_>=5)haz.push({...m0,ph:ph+1.7,seed:R()*100});}
 else if(kd==='vent')haz.push({k:'vent',ci:oci,x:px-18,w:36,base:y,H:125,T:3-t*1.3-ci*.12,ph});
 else if(kd==='heat'||kd==='laser'){const hot=kd==='heat';haz.push({k:'bar',style:kd,ci:oci,x:px-8,y:y-150,w:16,h:150,T:hot?2.9-t*1.2-ci*.1:2.3-t*1,f:hot?.54:.6,ph});}
 else{const v=['v','h','d'][Math.floor(R()*3)],a=sp;
  haz.push(v==='v'?{k:'energy',v,ci:oci,w:72,h:12,cx:px,cy:y-70,ax:0,ay:48+t*8,sp:a+.2,ph}:v==='h'?{k:'energy',v,ci:oci,w:12,h:76,cx:px,cy:y-42,ax:55+t*12,ay:0,sp:a,ph}:{k:'energy',v,ci:oci,w:30,h:30,cx:px,cy:y-62,ax:46,ay:36,sp:a,ph});}}
function resetStage(){const d=defs[stage],ci=d.ch,n=d.n,t=n/9,R=rng(stage*7919+17),L=d.length,fin=stage===39,challengeLen=(stage%10===9)?800:0;
 ammo=MAX_AMMO;ammoFlash=0;player={x:45,y:419,w:28,h:34,vx:0,vy:0,on:false,face:1,atk:0,inv:0,anim:0,ice:false,stun:0,stunCd:0,slow:0,blind:0,pcd:0};camera=0;gt=0;fogLvl=0;
 plats=[];dyn=[];haz=[];worldZones=[];petals=[];clouds=[];warp=0;pfx=[];fogs=[];springPads=[];moving=[];enemies=[];items=[];shots=[];particles=[];decor=[];
 checkpoint={x:34,y:455};checkpointIndex=0;checkpointSpots=[];goal=L-105;goalFloorY=455;goalY=goalFloorY-105;
 const mk=(x,y,w)=>{const q={x,y,w,type:'grass',floating:false,baseY:y,phase:0};plats.push(q);return q;};
 const segs=[mk(0,455,380)];segs[0].first=true;
 const fp=fin?['move','crumble','blink','tele','sky','sky','sky','lift','sink']:[['move','crumble','sky','sky','lift'],['mush','crumble','sky','sky','sink'],['blink','crumble','sky','sky','lift'],['tele','move','sky','sky','sink']][ci];
 const iceP=fin?.45:ci===2?.45+t*.45:(ci===3&&n>=4)?.25:0;
 let x=380,y=455,k=0,al=false,gi=0;const gTarget=[2,5,8,11];
 while(true){const a=al;al=false;const wide=n>=1&&k>0&&!a&&R()<(.4+t*.3+(ci>=2?.10:0)),rise=ci===1&&n>=2&&k%4===3&&!wide&&!a,wk=wide?fp[Math.floor(R()*fp.length)]:null;
  let gap=ci===3?(wide?(wk==='sky'?Math.round(214+R()*58+t*22):Math.round(158+R()*38+t*14)):Math.round(Math.min(150,68+t*56+R()*26))):wide?(wk==='sky'?Math.round(235+R()*75+t*30):Math.round(175+R()*45+t*20)):Math.round(Math.min(176,74+t*74+ci*9+R()*30));
  const gapN=gap;let gp=(!fin&&!rise&&!a&&n>=1&&k>0&&gi<(n>=5?3:2)&&k>=gTarget[gi])?gauntPlan(t,R,ci):null;if(gp)gap=gp.gw;
  let ny=(wide||gp)?y:clamp(y+Math.round((R()-.5)*3)*28,395,455);if(a)ny=455;if(rise){gap=76;ny=y-150;}else if(!wide&&!gp){const up=y-ny,cap=up>=56?145:up>=28?160:up<=-56?186:up<=-28?179:168;if(gap>cap)gap=cap;}
  const w=Math.round(Math.max(175,276-t*126-ci*15+R()*58));if(gp){if(x+gap+w>L-330-challengeLen){gp=null;gap=gapN;}else gi++;}if(x+gap+w>L-330-challengeLen)break;
  const prev=segs[segs.length-1];
  if(wide&&!gp)filler(wk,x,gap,y,t,R,fin?{move:3,crumble:0,mush:1,blink:2,tele:3,sky:3,lift:3,sink:3}[wk]:ci);
  if(gp)gauntBuild(gp,x,y,t,R,ci);
  const s=mk(x+gap,ny,w);if(R()<iceP&&!rise&&!gp)s.ice=true;
  if(rise){springPads.push({x:prev.x+prev.w-82,y:prev.y-13,platformY:prev.y,w:76,h:13,phase:0,pow:18.8,big:true});prev.busy=true;s.busy=true;al=true;}
  segs.push(s);x+=gap+w;y=ny;k++;}
 const lastS=segs[segs.length-1],fx=x+(challengeLen||70),ex=mk(fx,455,L+10-fx);ex.isExit=true;segs.push(ex);if(challengeLen){finalChallengeBridge(x,challengeLen,y,ci);}
 const spots=(ci===1?[.2,.4,.6,.8]:[.24,.5,.76]).map(f=>{const tg=L*f;return segs.filter(q=>!q.first&&!q.busy&&!q.isExit&&q.w>=175&&q.x>180&&q.x<L-330).sort((p1,p2)=>Math.abs(p1.x+p1.w/2-tg)-Math.abs(p2.x+p2.w/2-tg))[0];}).filter(Boolean).map(q=>({x:Math.round(q.x+q.w/2-17),y:q.y,supportX:q.x,supportW:q.w,seg:q})).filter((q,i,a)=>a.findIndex(v=>Math.abs(v.x-q.x)<150)===i);
 if(challengeLen&&!lastS.cp&&!lastS.busy&&lastS.w>=175&&!lastS.first){spots.push({x:Math.round(lastS.x+lastS.w/2-17),y:lastS.y,supportX:lastS.x,supportW:lastS.w,seg:lastS});spots.sort((a,b)=>a.x-b.x);}
 spots.forEach(q=>q.seg.cp=true);checkpointSpots=spots;
 // 챕터별 환경 기믹: 장애물이 배치되기 전에 안전 구간을 예약해서 그 챕터에서만 생성한다.
 {const cand=segs.filter(q=>!q.first&&!q.isExit&&!q.cp&&!q.busy&&q.w>=190&&q.x>520&&q.x<L-500-challengeLen).map(q=>[R()-(ci===2&&q.ice?.35:0),q]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]),used=[];
  const pick=gap=>{const q=cand.find(v=>!v.busy&&used.every(x=>Math.abs(x-v.x)>gap));if(q){q.busy=true;q.gz=true;used.push(q.x);}return q;};
  if(ci<3){const cnt=n===0?1:n<7?2:3;for(let i=0;i<cnt;i++){const q=pick(620);if(!q)break;const base=q.y;
    if(ci===0){const dir=R()<.5?-1:1,T=6.6-t*2;worldZones.push({k:'flower',x:q.x+10,w:q.w-20,base,dir,fx:dir>0?q.x+42:q.x+q.w-42,T,ph:R()*T,push:(n<2?1.9:2.4)+t*1.5,lvl:1+Math.round(t*2)});}
    else if(ci===1)worldZones.push({k:'sporecap',x:q.x,w:q.w,base,cx:q.x+q.w/2,T:5.4-t*1.4,ph:R()*6,cnt:14+Math.round(t*8),fired:-1});
    else{const zx=q.x+24,zw=q.w-48,nc=n<5||zw<170?2:3,T=5.0-t*1.5;worldZones.push({k:'rift',x:zx,w:zw,base,ice:!!q.ice,T,ph:R()*T,cx:[...Array(nc)].map((_,j)=>zx+zw*(j+1)/(nc+1))});}}
  }else{const gc=n<7?1:2,pc=n<1?1:n<4?2:n<8?3:4;
   for(let i=0;i<gc;i++){const q=pick(480);if(!q)break;const cx=q.x+q.w/2+(n>=3?(R()-.5)*q.w*.4:0),Rr=Math.round(120+t*35);worldZones.push({k:'gravity',x:cx-Rr,w:Rr*2,cx,cy:q.y-85,R:Rr,base:q.y,pull:.15+t*.1});}
   for(let i=0;i<pc;i++){const a=segs.filter(v=>!v.first&&!v.isExit&&!v.cp&&!v.busy&&v.w>=130&&v.x>420&&v.x<L-500-challengeLen&&used.every(u=>Math.abs(u-v.x)>420)).sort(()=>R()-.5)[0];if(!a)break;a.busy=true;a.gz=true;used.push(a.x);a.portalSeg=true;worldZones.push({k:'portal',x:Math.round(a.x+a.w/2-17),w:34,base:a.y,col:i,armed:true,flash:0,dests:[]});}}
 }

  // 용암은 '얼음과 용암의 협곡' 챕터 전체에서 총 2~4회만 발생한다.
  // 등장 스테이지는 고정 시드로 정해져 매번 플레이해도 같은 챕터 안에서만 무작위 배치된다.
  if(ci===2){
   const planR=rng(90210),total=5+Math.floor(planR()*3),chosen=new Set();
   while(chosen.size<total)chosen.add(Math.floor(planR()*10));
   if(chosen.has(n)){
    const eligible=segs.filter(v=>!v.first&&!v.isExit&&v.x>520&&v.x<L-360);
    if(eligible.length){
     const q=eligible[Math.floor(R()*eligible.length)];
     worldZones.push({k:'flood',x:0,w:L,base:455,trig:Math.round(q.x+q.w*.35),entered:false,st:0,tm:0,wait:1.2+R()*2.2,ly:H+24,peak:Math.round(H*.62),D:6.5,hold:4.2,rec:3.2,done:false});
    }
   }
  }
 const P=pool(ci,n);
 segs.forEach((s,i)=>{if(s.first||s.isExit||s.cp||s.busy)return;const rest=n<9&&(n===0?i%3===0:n<3?i%5===0:false);
  if(rest){if(s.w>=200&&R()<.6){const big=ci===1,pw=big?56:36;springPads.push({x:s.x+s.w*.55-pw/2,y:s.y-13,platformY:s.y,w:pw,h:13,phase:i*.9,pow:big?17.6:15.6,big});plats.push({x:s.x+s.w*.55-50,y:s.y-(big?215:150),w:100,type:['wood','mushroom','ice','star'][ci],floating:true,baseY:s.y-150,phase:0});s.busy=true;}
   else if(s.w>=190&&R()<.8)s.rest=true;return;}
  let c=1+(n>=4&&s.w>=300&&R()<(.4+(ci>=2?.18:0))?1:0);c=Math.min(c,s.w>=300?2:1);while(c>1&&(s.w-160)/(c-1)<170)c--;
  const WIDE=['wave','patch','meteor','bed'];let ks=[];for(let j=0;j<c;j++)ks.push(P[Math.floor(R()*P.length)]);if(c>1&&ks.some(q=>WIDE.includes(q))){ks=[ks.find(q=>WIDE.includes(q))];c=1;}
  for(let j=0;j<c;j++){const hx=c===1?s.x+s.w/2+(R()-.5)*20:s.x+70+j*(s.w-140)/(c-1);(s.hp=s.hp||[]).push(hx);place(ks[j],s,hx,t,R,ci);}s.hz=true;});
 // 버섯 숲에는 독버섯이 한두 개만 등장하지 않도록 여러 발판에 묶음 배치한다.
 if(ci===1){const candidates=segs.filter(q=>!q.first&&!q.isExit&&!q.cp&&!q.busy&&!q.rest&&!q.hz&&q.w>=190).sort(()=>R()-.5);const groups=Math.min(candidates.length,3+Math.floor(n/3));for(let i=0;i<groups;i++){const q=candidates[i];const x1=q.x+q.w*.34,x2=q.x+q.w*.69;place('poison',q,x1,t,R,ci);place('poison',q,x2,t,R,ci);q.hz=true;}}
 segs.forEach(s=>{if(s.first||s.isExit||s.cp||s.busy||s.w<170)return;let iv=[[s.x+20,s.x+s.w-20]];(s.hp||[]).forEach(px=>{iv=iv.flatMap(([a,b])=>[[a,Math.min(b,px-78)],[Math.max(a,px+78),b]]).filter(q=>q[1]-q[0]>0);});iv.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));const q=iv[0];
  if(q&&q[1]-q[0]>=80&&R()<(s.hp?.85+t*.15:.95))enemies.push({x:(q[0]+q[1])/2-15,y:s.y-29,lo:q[0],hi:q[1]-30,dir:R()<.5?1:-1,alive:true,homeY:s.y-29,speed:(1.8+t*1.1+ci*.3)*(ci>=2?1.28:1)});
  if(stage>0&&R()<Math.min(.98,.55+t*.4+(ci>=2?.12:0)))enemies.push({fly:true,x:s.x+s.w*.5,y:s.y-95,homeY:s.y-95,amp:44,lo:s.x+30,hi:s.x+s.w-60,dir:R()<.5?1:-1,alive:true,speed:(1.45+t*.8+ci*.15)*(ci>=2?1.25:1),ph:R()*6});});
 const UT=fin?['star']:['wood','mushroom','ice','star'];
 let lu=-9;segs.forEach((s,i)=>{if(s.first||s.isExit||s.busy||i-lu<3||R()>.3+t*.12)return;lu=i;const uw=Math.round(66-t*12),bw=Math.round(116-t*18),y=s.y,ut=fin?UT[Math.floor(R()*4)]:UT[ci];
  plats.push({x:s.x+4,y:y-92,w:uw,type:ut,floating:true,baseY:y-92,phase:0},{x:s.x+s.w-uw-4,y:y-92,w:uw,type:ut,floating:true,baseY:y-92,phase:0});
  const bx=s.x+s.w/2-bw/2,by=y-185,r=R(),co=[.2,.5,.8].map(f=>({x:bx+bw*f,y:by-34,got:false,bob:f*9}));
  if(n<2||r<.4){plats.push({x:bx,y:by,w:bw,type:ut,floating:true,baseY:by,phase:0});if(n>=3){const ucx=bx+bw/2;if(ci===0)haz.push({k:'spike',ci:0,x:ucx-15,y:by-14,w:30,h:14});else if(ci===1)haz.push({k:'poison',ci:1,x:ucx-4,y:by-8,w:8,h:8});else if(ci===2)haz.push({k:'patch',kind:'lava',ci:2,x:bx,w:bw,base:by,T:4.4-t*1.1,ph:R()*4});else haz.push({k:'meteor',ci:3,zx:bx-10,zw:bw+20,base:by,T:3.4-t*.8,ph:R()*4,seed:R()*100,sz:Math.round(26+t*8)});}}
  else if(r<.75){dyn.push({kind:'crumble',style:ut==='plank'?'wood':ut==='mushroom'?'mush':ut,ci,x:bx,y:by,w:bw,h:14,state:0,timer:0,delay:.5-t*.15,solid:true});items.push(...co);}
  else{dyn.push({kind:'move',style:ut==='wood'?'wood':ut==='mushroom'?'mush':ut,ci,w:bw-10,h:14,cx:bx+bw/2,cy:by,ax:36,ay:0,sp:1.1+t*.8,ph:R()*6,x:0,y:0,solid:true});items.push(...co);}});
 if(ci===1&&n>=1){const nf=2+(n>>1);for(let i=0;i<nf;i++)fogs.push({x:Math.round(700+R()*(L-1700)),w:460,T:5.2-t*1.3,ph:R()*6});}
 plats.forEach((p,i)=>{const nn=Math.max(1,Math.floor(p.w/90));for(let j=0;j<nn;j++){if((i+j)%3!==1||p.floating)items.push({x:p.x+32+j*(p.w-64)/Math.max(1,nn-1),y:p.y-(p.floating?30:38)-(j%2)*12,got:false,bob:(i+j)*.7});}});
 segs.forEach(s=>{for(let dx=s.x+34;dx<s.x+s.w-30;dx+=92){if(dx>goal-70&&dx<goal+80)continue;decor.push({x:dx,y:s.y,type:Math.floor(dx/92)%4,ice:!!s.ice});}});
 haz.forEach(h=>{if(h.T)h.T*=ci>=2?.72:.8;if(h.sp)h.sp*=ci>=2?1.38:1.22;});
 enemies.forEach(e=>{e.speed=(e.speed||1.05)*1.15;if(e.fly)e.amp=52;});dyn.forEach(m=>{if(m.kind==='crumble')m.delay*=.82;});
 {const safe=segs.filter(q=>!q.isExit&&!q.portalSeg&&q.w>=150&&(q.first||q.cp||q.rest||(q.gz&&!q.flood)||(!q.hz&&!q.busy))&&!enemies.some(e=>!e.fly&&e.x>=q.x-4&&e.x<=q.x+q.w)).map(q=>({x:Math.round(q.x+q.w/2),y:q.y}));
  worldZones.forEach(z=>{if(z.k==='portal')z.dests=safe.filter(q=>Math.abs(q.x-(z.x+17))>260);});}
 dyn.forEach(m=>{m.dx=0;m.dy=0;});stepDyn(0);
 banner=n===0?{t:4.4,t0:4.4,top:chapters[ci].n,sub:chapters[ci].title,hint:['꽃이 흔들리면 곧 바람이 불어요 · 화살표 방향을 확인하세요','버섯이 부풀면 포자가 퍼져요 · 닿으면 시야가 가려지고 느려져요','바닥이 빛나면 용암이 솟아요 · 바닥이 흔들리면 높은 곳으로!','중력장은 중심으로 끌어당기고 포털은 앞이나 뒤로 무작위 이동해요'][ci]}:{t:2.2,t0:2.2,top:`STAGE ${stage+1} / 40`,sub:`${chapters[ci].title} ${n+1}/10${n===9?' · FINAL CHALLENGE':' '}`};fade=n===0?1.6:.9;
 $('stageName').textContent=`CH.${ci+1} ${chapters[ci].title} ${n+1}/10`;$('stageNo').textContent=String(stage+1).padStart(2,'0');$('chapNo').textContent=ci+1;updateHud();}
function stepDyn(dt){dyn.forEach(m=>{m.dx=0;m.dy=0;
 if(m.kind==='move'){const a=gt*m.sp+m.ph,nx=m.cx+Math.sin(a)*m.ax-m.w/2,ny=m.cy+Math.cos(a)*m.ay;m.dx=nx-m.x;m.dy=ny-m.y;m.x=nx;m.y=ny;}
 else if(m.kind==='crumble'){if(m.state===1){m.timer-=dt;if(m.timer<=0){m.state=2;m.timer=2.4;}}else if(m.state===2){m.timer-=dt;if(m.timer<=0)m.state=0;}m.solid=m.state!==2;}
 else if(m.kind==='blink'){const u=(gt+m.ph)%m.per;m.solid=u<m.on;m.warn=m.solid&&u>m.on-.7;}
 else if(m.kind==='lift'){const ny=m.cy+Math.cos(gt*m.sp+m.ph)*m.ay;m.dy=ny-m.y;m.y=ny;}else if(m.kind==='sink'){const o=m.off;m.off=clamp(o+(m.touch?46:-70)*dt,0,130);const ny=m.by+m.off;m.dy=ny-m.y;m.y=ny;}
 else if(m.kind==='tele'){const q=gt+m.ph,i=Math.floor(q/m.T)%2,pos=m.pos[i];if(m.idx!==i){if(m.idx!==undefined&&m.touch){player.x+=pos[0]-m.x;player.y+=pos[1]-m.y;}m.idx=i;m.x=pos[0];m.y=pos[1];}m.warn=(q%m.T)>m.T-.7;}});}
function pulse(h){const u=((gt+h.ph)%h.T)/h.T;if(u<.5)return{s:0,up:0};if(u<.68)return{s:1,up:0};if(u<.95)return{s:2,up:Math.min(1,(u-.68)/.06)};return{s:2,up:Math.max(0,1-(u-.95)/.05)};}
function barSt(h){const u=(gt+h.ph)%h.T,o=h.T*h.f;return u>=h.T-o?2:u>=h.T-o-.7?1:0;}
function frac(v){return v-Math.floor(v);}
function pst(h){const u=((gt+h.ph)%h.T)/h.T;return u<.4?0:u<.55?1:u<.9?2:0;}
function mt(h){const q=gt+h.ph,k=Math.floor(q/h.T),c=q-k*h.T,lx=h.zx+frac(Math.sin(k*12.9898+h.seed)*43758.5453)*h.zw;return{k,c,lx,st:c<.9?0:c<1.45?1:c<1.75?2:3,f:(c-.9)/.55};}
function hr(h){switch(h.k){case'vine':case'poison':return h;case'mpop':return null;
 case'patch':return h.kind==='lava'&&pst(h)===2?{x:h.x,y:h.base-9,w:h.w,h:12}:null;
 case'meteor':{const m=mt(h);if(m.st===1){const f=m.f;return{x:m.lx+170*(1-f)-h.sz/2,y:-60+(h.base-h.sz+60)*f*f,w:h.sz,h:h.sz};}if(m.st===2)return{x:m.lx-34,y:h.base-18,w:68,h:18};return null;}case'spike':return{x:h.x+5,y:h.y+2,w:h.w-10,h:h.h-2};
 case'tree':{const cy=h.y0+Math.sin(gt*h.sp+h.ph)*h.amp;return{x:h.x,y:cy-h.h/2,w:h.w,h:h.h};}
 case'root':{const cx=(h.x0+h.x1)/2+Math.sin(gt*h.sp+h.ph)*(h.x1-h.x0)/2;return{x:cx-h.w/2,y:h.y,w:h.w,h:h.h};}
 case'plant':case'vent':case'trap':case'sprout':{const s=pulse(h);return s.up>.2?{x:h.x,y:h.base-s.up*h.H,w:h.w,h:s.up*h.H}:null;}
 case'icicle':{const u=((gt+h.ph)%h.T)/h.T;if(u<.68||u>.9)return null;if(u<.82){const f=(u-.68)/.14;return{x:h.x,y:h.yt+(h.base-40-h.yt)*f*f,w:h.w,h:40};}return{x:h.x,y:h.base-40,w:h.w,h:40};}
 case'bar':return barSt(h)===2?{x:h.x,y:h.y,w:h.w,h:h.h}:null;
 case'energy':{const a=gt*h.sp+h.ph,s=Math.sin(a);return{x:h.cx+s*h.ax-h.w/2,y:h.cy+s*h.ay-h.h/2,w:h.w,h:h.h};}}return null;}
let goalY=350;
function updateHud(){$('coins').textContent=coins;$('checkpointCount').textContent=`${checkpointIndex}/${checkpointSpots.length}`;}
function pxRect(x,y,w,h,col){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),w,h)}
function tri(a,b,c,d,e,f,col){g.fillStyle=col;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.lineTo(e,f);g.closePath();g.fill();}
function wrap(v,m,o){return((v%m)+m)%m-o;}
function bg(){const d=defs[stage],ci=d.ch,gr=g.createLinearGradient(0,0,0,H),T=gt;gr.addColorStop(0,d.sky[0]);gr.addColorStop(1,d.sky[1]);g.fillStyle=gr;g.fillRect(0,0,W,H);
 if(ci===0){g.fillStyle='#fff4a8';g.fillRect(785,66,38,38);g.fillRect(777,74,54,22);for(let i=0;i<7;i++){let x=wrap(i*190-camera*.14,W+150,70),y=65+(i%3)*63;pxRect(x+14,y,48,16,'#fffdf4');pxRect(x+5,y+8,68,14,'#fffdf4');pxRect(x+24,y-8,27,17,'#fffdf4');}}
 else if(ci===1){g.fillStyle='rgba(255,255,190,.09)';for(let i=0;i<4;i++){const x=wrap(i*260-camera*.1,W+300,150);g.beginPath();g.moveTo(x,0);g.lineTo(x+60,0);g.lineTo(x+170,H);g.lineTo(x+60,H);g.fill();}
  for(let i=0;i<6;i++){const x=wrap(i*210-camera*.2,W+300,150),y=200+(i%3)*30;pxRect(x+55,y,36,H-y,'#1f5f58');pxRect(x,y-8,146,26,'#2b7a73');pxRect(x+20,y-24,106,18,'#2b7a73');pxRect(x+44,y-36,58,14,'#2b7a73');pxRect(x+24,y,10,6,'#7fe0d0');pxRect(x+100,y+2,10,6,'#7fe0d0');}}
 else if(ci===2){for(let i=0;i<6;i++){const x=wrap(i*220-camera*.1,W+360,180),ice=i%2;g.fillStyle=ice?'rgba(190,208,244,.55)':'rgba(120,92,126,.5)';g.beginPath();g.moveTo(x,420);g.bezierCurveTo(x+40,240+(i%3)*20,x+190,240+(i%3)*20,x+230,420);g.fill();if(!ice)pxRect(x+95,270+(i%3)*20+Math.sin(T*2+i)*2,40,5,'rgba(255,150,80,.45)');}}
 else{for(let i=0;i<70;i++){const x=wrap(i*137.5-camera*(.03+(i%3)*.02),W,0),y=(i*61.8)%400,tw=Math.sin(T*2+i)>.2?3:2;pxRect(x,y,tw,tw,'#fff');}
  const px=wrap(700-camera*.05,W+200,100),py=130;for(let dy=-46;dy<=46;dy+=4){const hw=Math.floor(Math.sqrt(46*46-dy*dy));pxRect(px-hw,py+dy,hw*2,4,dy<-10?'#9b7bff':'#6f52c8');}pxRect(px-86,py-4,172,8,'#ffd98aaa');
  const u=(T%7)/7;if(u<.1)pxRect(W*(1-u/.1),60+u*400,24,3,'#fff');g.fillStyle='rgba(255,120,220,.08)';g.fillRect(0,200,W,60);g.fillStyle='rgba(120,200,255,.07)';g.fillRect(0,280,W,50);}
 for(let l=0;l<3;l++){g.fillStyle=d.hills[l];g.beginPath();g.moveTo(0,H);for(let x=-20;x<=W+20;x+=10){let q=x+camera*(.08+l*.12);g.lineTo(x,350+l*42+Math.sin(q*.0035+l)*38+Math.sin(q*.009)*15)}g.lineTo(W,H);g.fill();}
 if(ci===2){const lg=g.createLinearGradient(0,380,0,H);lg.addColorStop(0,'rgba(255,90,40,0)');lg.addColorStop(1,'rgba(255,90,40,.45)');g.fillStyle=lg;g.fillRect(0,380,W,H-380);}
 for(let i=0;i<13;i++){const x=wrap(i*117-camera*.3,W+100,40),y=365+(i%3)*23;
  if(ci===0){pxRect(x,y,7,38,'#328d68');pxRect(x-9,y-12,15,10,'#64c76b');pxRect(x+4,y-23,17,12,'#7bdc73');}
  else if(ci===1){pxRect(x,y,7,40,'#1d5a4e');pxRect(x-9,y-12,25,14,['#d9558a','#55c8b8','#e89a4a'][i%3]);pxRect(x-3,y-8,4,4,'#fff');}
  else if(ci===2){if(i%2){pxRect(x,y+20,26,18,'#b7c8ee88');pxRect(x+5,y+13,16,9,'#b7c8ee88');}else{pxRect(x,y+22,24,16,'#4a2f4088');pxRect(x+4,y+17,12,6,'#ff8a3a66');}}
  else{pxRect(x+6,y,6,40,'#7a5cff44');pxRect(x,y-4,18,8,'#a9f4ff44');}}
 if(ci===1)for(let i=0;i<22;i++)pxRect(wrap(i*61+Math.sin(T+i)*20-camera*.25,W,0),(i*37+T*(8+i%4*4))%(H-120),3,3,'#fff6a8aa');
 if(ci===2)for(let i=0;i<26;i++)pxRect(wrap(i*43+Math.sin(T*.8+i)*14-camera*.3,W,0),(i*53+T*(24+i%5*9))%H,3,3,i%2?'#ffffffcc':'#ffb066cc');}
function drawPlatform(p){const x=Math.round(p.x-camera),y=Math.round(p.y);if(x+p.w<0||x>W)return;const d=defs[stage],ci=d.ch;
 if(p.type==='plank'){pxRect(x,y,p.w,13,'#805044');pxRect(x+3,y+2,p.w-6,7,'#d58b53');pxRect(x,y,p.w,3,'#ffe09a');return;}
 if(p.type==='mushroom'){pxRect(x+8,y+7,p.w-16,15,'#f1c5a4');pxRect(x,y,p.w,12,['#e79c69','#e66d88','#e79c69','#b07dff'][ci]);for(let k=12;k<p.w;k+=27)pxRect(x+k,y+3,7,5,'#fff0d4');pxRect(x+12,y+20,p.w-24,5,'#a66d58');return;}
 if(p.type==='ice'){pxRect(x,y+4,p.w,12,'#7fb4d8');pxRect(x,y,p.w,8,'#dff7ff');pxRect(x+4,y+2,Math.max(6,p.w*.4),2,'#fff');pxRect(x+p.w*.6,y+9,6,3,'#bfe6f7');return;}
 if(p.type==='star'){pxRect(x,y+5,p.w,9,'#3a2f7a');pxRect(x,y,p.w,6,'#a9a0ff');pxRect(x+3,y+1,p.w-6,2,'#fff');pxRect(x-3,y+2,5,5,'#ffe27a');pxRect(x+p.w-2,y+2,5,5,'#ffe27a');return;}
 const ice=p.ice,rock=ci===2&&!ice,wood=p.type==='wood';
 const s1=rock?'#573a4c':['#9a654e','#7a5648','#5f7396','#4a3f94'][ci],s2=rock?'#3f2938':['#754c43','#5e4238','#4c5f83','#3a3078'][ci],hl=rock?'#8a5a6a':['#d29365','#b88f6a','#a9d4f0','#8a7cff'][ci];
 const topc=ice?'#e6fbff':rock?'#7a5566':wood?'#c17b4b':d.top,gc=ice?'#9fd3ee':rock?'#5a3b4d':wood?'#8b513c':d.ground,base=p.floating?18:Math.min(42,H-y+80);
 pxRect(x,y,p.w,base,wood?'#a96845':rock?'#4a2f40':d.soil);for(let k=0;k<p.w;k+=28){pxRect(x+k+2,y+17,24,base-19,wood?'#bd8050':(k/28%2?s1:s2));pxRect(x+k+4,y+20,16,3,hl);}
 pxRect(x,y,p.w,9,topc);pxRect(x,y+8,p.w,4,gc);
 if(ice){for(let k=12;k<p.w;k+=38)pxRect(x+k,y+2,14,2,'#fff');}else if(rock){for(let k=10;k<p.w;k+=30)pxRect(x+k,y+3,4,3,'#ff8a3a');}else for(let k=8;k<p.w;k+=24){pxRect(x+k,y-3,4,5,topc);pxRect(x+k+4,y-1,3,3,topc);}}
function drawDyn(m){const x=Math.round(m.x-camera);if(x>W+90||x+m.w<-90)return;
 if(m.kind==='crumble'&&m.state===2){const off=(2.4-m.timer)*300;if(off<220){g.globalAlpha=Math.max(0,1-off/200);drawPlatform({x:m.x,y:m.y+off,w:m.w,type:m.style==='wood'?'plank':m.style==='mush'?'mushroom':m.style});g.globalAlpha=1;}pxRect(x,m.y+6,m.w,2,'#ffffff30');return;}
 if(m.kind==='blink'&&!m.solid){pxRect(x,m.y+6,m.w,2,'#dff7ff55');return;}
 const sh=m.kind==='crumble'&&m.state===1?(Math.floor(gt*40)%2?2:-2):0;
 if(m.warn&&Math.floor(gt*16)%2)g.globalAlpha=.4;
 drawPlatform({x:m.x+sh,y:m.y,w:m.w,type:m.style==='wood'?'plank':m.style==='mush'?'mushroom':m.style});g.globalAlpha=1;
 if(m.kind==='crumble'){pxRect(x+m.w/2-1+sh,m.y+2,2,9,'#00000055');pxRect(x+m.w/2+2+sh,m.y+7,6,2,'#00000055');}}
function drawHaz(h){const ci=h.ci,cm=camera;
 switch(h.k){
 case'vine':{const x=Math.round(h.x-cm),y=h.y;if(x<-60||x>W+60)return;pxRect(x+10,y+8,10,h.h-8,'#2c6f38');pxRect(x+4,y+22,22,7,'#3f9c4a');pxRect(x+6,y+34,18,6,'#2c6f38');const c='#f3f08a';tri(x,y+22,x+9,y+17,x+9,y+30,c);tri(x+30,y+22,x+21,y+17,x+21,y+30,c);tri(x+8,y+9,x+15,y-4,x+22,y+9,c);tri(x+2,y+38,x+9,y+33,x+9,y+43,c);tri(x+28,y+38,x+21,y+33,x+21,y+43,c);pxRect(x+2,y+h.h-5,26,5,'#5a3d2d');return;}
 case'spike':{const x=Math.round(h.x-cm);if(x<-60||x>W+60)return;const c=PAL.spike[ci];for(let k=0;k<h.w;k+=16){pxRect(x+k+1,h.y+9,14,7,'#51445d');tri(x+k-1,h.y+11,x+k+8,h.y-6,x+k+17,h.y+11,'#2a2140');tri(x+k,h.y+10,x+k+8,h.y-4,x+k+16,h.y+10,c);}return;}
 case'sprout':{const s=pulse(h),x=Math.round(h.x-cm),b=h.base;if(x<-60||x>W+60)return;const hs=[.7,1,.85,.6];for(let i=0;i<4;i++){const bx=x+i*9,hh=s.s===0?8+(i%2)*3:s.s===1?13+Math.sin(gt*34+i)*3:s.up*h.H*hs[i];if(s.s===2&&hh>3)tri(bx-2,b-4,bx+4.5,b-4-hh-3,bx+11,b-4,'#1f5a2e');tri(bx,b-4,bx+4.5,b-4-hh,bx+9,b-4,i%2?'#7bdc73':'#4fb05a');}if(s.s===1&&Math.floor(gt*10)%2)pxRect(x+h.w/2-2,b-32,4,4,'#fff06a');return;}
 case'poison':{const x=Math.round(h.x-cm),y=h.y;if(x<-30||x>W+30)return;
   // 8x8 미니 독버섯: 작은 장애물 점처럼 보이도록 픽셀 수를 제한
   pxRect(x+3,y+4,2,3,'#ead9f1');
   pxRect(x+1,y+2,6,3,'#57247f');
   pxRect(x+2,y+1,4,2,'#a65bd6');
   pxRect(x+2,y+2,1,1,'#fff0ff');
   if(Math.floor(gt*5)%4===0)pxRect(x+7,y,1,1,'#d9a8ff');return;}
 case'mpop':{const x=Math.round(h.x-cm),b=h.base;if(x<-80||x>W+80)return;const q=gt+h.ph,u=(q%h.T)/h.T;
  if(u<.45){pxRect(x+10,b-3,40,3,'#3a2a2a');pxRect(x+22,b-4,3,2,'#7a5a4a');}
  else if(u<.65){const sh=Math.sin(gt*30)*1.5;pxRect(x+8,b-12+sh,44,12,'#5e4338');pxRect(x+14,b-16+sh,32,6,'#6e5043');for(let i=0;i<3;i++)pxRect(x+12+i*16,b-20-((gt*25+i*8)%12),3,3,'#fff6a8');if(Math.floor(gt*10)%2)pxRect(x+28,b-34,4,4,'#fff06a');}
  else{const f=u<.72?(u-.65)/.07:u<.9?1:Math.max(0,(1-u)/.1);const hh=46*f;if(hh>2){pxRect(x+22,b-hh,16,hh,'#f1c5a4');pxRect(x-1,b-hh-13,62,16,'#2a1a30');pxRect(x,b-hh-12,60,14,'#e0527a');pxRect(x+8,b-hh-20,44,10,'#f58ab1');pxRect(x+10,b-hh-9,6,5,'#fff0d4');pxRect(x+38,b-hh-9,6,5,'#fff0d4');pxRect(x+25,b-hh-17,5,4,'#fff0d4');}}return;}
 case'patch':{const st=pst(h),x=Math.round(h.x-cm),b=h.base;if(x<-160||x>W+160||st===0)return;const lava=h.kind==='lava',fl=Math.floor(gt*12)%2;
  if(st===1){if(fl){if(lava){for(let k=8;k<h.w-8;k+=22){pxRect(x+k,b-3,10,3,'#ff6a2a');pxRect(x+k+4,b+2,3,6,'#ff6a2a');}}else{for(let k=8;k<h.w-8;k+=22)pxRect(x+k,b-2,12,3,'#bfe9ff');}}
    // 위험 지형이 켜지기 직전 바닥 전체가 깜빡여 전환 타이밍을 알려준다.
    if(Math.floor(gt*12)%2===0)pxRect(x,b-5,h.w,3,lava?'#ffd06a':'#ffffff');return;}
  if(lava){pxRect(x,b-6,h.w,12,'#c2381a');pxRect(x,b-8,h.w,6,'#ff5a2a');pxRect(x,b-8,h.w,2,'#ffd06a');for(let k=6;k<h.w;k+=26){const o=Math.sin(gt*5+k)*3;pxRect(x+k,b-14+o,5,5,'#ffd06a');}}
  else{pxRect(x,b-3,h.w,8,'#bfe9ff');pxRect(x,b-4,h.w,3,'#f2fdff');for(let k=10;k<h.w;k+=30)pxRect(x+k,b-3,14,2,'#fff');}return;}
 case'meteor':{const m=mt(h),b=h.base;const lx=Math.round(m.lx-cm);if(lx<-260||lx>W+260)return;
  if(m.st===0){const fl=Math.floor(gt*10)%2;pxRect(lx-26,b-3,52,3,fl?'#ff5a5a':'#ff9a9a');if(m.c>.2&&fl){pxRect(lx-2,b-26,4,14,'#ff5a5a');pxRect(lx-2,b-8,4,4,'#ff5a5a');}}
  else if(m.st===1){const r=hr(h),x=Math.round(r.x-cm),y=Math.round(r.y),z=h.sz;for(let i=1;i<=7;i++){g.globalAlpha=.6-i*.07;pxRect(x+i*13+z*.2,y-i*8+z*.2,z*.7,z*.7,i<3?'#ffd06a':'#ff7a3a');}g.globalAlpha=1;pxRect(x-2,y+4,z+4,z-8,'#2a2140');pxRect(x+4,y-2,z-8,z+4,'#2a2140');pxRect(x+4,y,z-8,z,'#6a5a7a');pxRect(x,y+4,z,z-8,'#6a5a7a');pxRect(x+6,y+4,z*.3,z*.25,'#9a88b0');pxRect(x+z*.55,y+z*.55,z*.25,z*.2,'#4a3a5a');pxRect(x+z-6,y+z*.3,6,5,'#ff9a3a');if(m.k%3===0)pxRect(x-8,y+z/2-2,z+16,4,'#ffd98a');}
  else if(m.st===2){const f=(m.c-1.45)/.3,w=34+f*26;g.globalAlpha=1-f*.6;pxRect(lx-w,b-18,w*2,18,'#ff7a3a');pxRect(lx-w*.6,b-26,w*1.2,12,'#ffd06a');for(let i=0;i<6;i++)pxRect(lx+(i-3)*12,b-30-f*30-(i%2)*8,5,5,'#fff');g.globalAlpha=1;}return;}
 case'trap':{const s=pulse(h),x=Math.round(h.x-cm),b=h.base;if(x<-90||x>W+90)return;pxRect(x,b-6,h.w,6,'#3b3050');pxRect(x+2,b-4,h.w-4,3,'#1b1530');const c=PAL.spike[ci],n=5,sw=h.w/n,hh=s.s===0?0:s.s===1?9+Math.sin(gt*30)*2:s.up*h.H;for(let i=0;i<n;i++){if(hh>1){tri(x+i*sw-1,b-5,x+i*sw+sw/2,b-5-hh-2,x+(i+1)*sw+1,b-5,'#2a2140');tri(x+i*sw,b-5,x+i*sw+sw/2,b-5-hh,x+(i+1)*sw,b-5,c);}else pxRect(x+i*sw+sw/2-1,b-5,3,3,'#6a5a8a');}if(s.s===1&&Math.floor(gt*10)%2)pxRect(x+h.w/2-2,b-26,4,4,'#ff5a5a');return;}
 case'icicle':{const x=Math.round(h.x-cm);if(x<-60||x>W+60)return;const u=((gt+h.ph)%h.T)/h.T,yt=h.yt,c=PAL.spike[ci];pxRect(x-8,yt-14,h.w+16,14,'#4a5678');pxRect(x-4,yt-10,h.w+8,5,'#6a7aa0');const shk=u>.5&&u<.68?(Math.floor(gt*30)%2?2:-2):0;
  if(u>.5&&u<.68)pxRect(x+4,h.base-3,h.w-8,3,'#00000055');
  if(u<.68||u>.9){const len=u>.9?(u-.9)/.1*24:24,y=yt;tri(x-2+shk,y-1,x+h.w+2+shk,y-1,x+h.w/2+shk,y+len+3,'#2a2140');tri(x+shk,y,x+h.w+shk,y,x+h.w/2+shk,y+len,c);if(u>.5&&u<.68&&Math.floor(gt*12)%2)pxRect(x+h.w/2-2+shk,y+len+6,4,4,'#fff06a');}
  else{const r=hr(h),y=r.y;tri(x-2,y-1,x+h.w+2,y-1,x+h.w/2,y+r.h+3,'#2a2140');tri(x,y,x+h.w,y,x+h.w/2,y+r.h,c);}return;}
 case'tree':{const r=hr(h),x=Math.round(r.x-cm),y=Math.round(r.y);if(x<-60||x>W+60)return;pxRect(x+h.w/2-1,0,3,y,'#6a5040');pxRect(x,y,h.w,h.h,'#3b2a2a');pxRect(x+2,y+2,h.w-4,h.h-4,PAL.tree[ci]);pxRect(x+6,y+6,5,h.h-12,'#ffffff30');pxRect(x+3,y+h.h-8,h.w-6,6,'#e8c48a');pxRect(x+h.w/2-3,y+h.h-6,6,2,'#a87a4a');pxRect(x+8,y+22,6,6,'#2e2020');pxRect(x+2,y-6,h.w-4,8,ci===0?'#4fb05a':'#7fa5e0');return;}
 case'root':{const r=hr(h),x=Math.round(r.x-cm),y=r.y;if(x<-90||x>W+90)return;const c=PAL.root[ci];pxRect(x,y+16,r.w,r.h-16,'#33241c');pxRect(x+2,y+18,r.w-4,r.h-20,c);pxRect(x+8,y+6,r.w-16,14,c);pxRect(x+10,y+2,14,8,c);pxRect(x+r.w-26,y+4,14,8,c);pxRect(x+4,y+r.h-6,10,6,'#33241c');pxRect(x+r.w-14,y+r.h-6,10,6,'#33241c');pxRect(x+20,y+8,5,4,'#bdf6a0');pxRect(x+42,y+12,4,4,'#bdf6a0');return;}
 case'plant':case'vent':{const s=pulse(h),x=Math.round(h.x-cm),b=h.base;if(x<-60||x>W+60)return;
  if(h.k==='plant'){const c=PAL.plant[ci],nn=3,sw=h.w/nn,hh=s.s===0?7:s.s===1?14+Math.sin(gt*30)*2:s.up*h.H;pxRect(x,b-6,h.w,6,'#2c5a3f');for(let i=0;i<nn;i++)tri(x+i*sw,b-5,x+i*sw+sw/2,b-5-hh*(i===1?1:.78),x+(i+1)*sw,b-5,c);if(s.s===1&&Math.floor(gt*10)%2)pxRect(x+h.w/2-2,b-30,4,4,'#fff06a');}
  else{const lc=ci===2?['#ff5a2a','#ffd06a']:['#b04dff','#8affff'];pxRect(x-2,b-6,h.w+4,6,'#3a2a3a');pxRect(x+4,b-5,h.w-8,5,s.s===0?'#7a3b3b':lc[0]);
   if(s.s===1){pxRect(x+8,b-5,h.w-16,5,lc[1]);for(let i=0;i<3;i++)pxRect(x+6+i*10,b-12-((gt*50+i*7)%14),4,4,lc[1]);}
   if(s.s===2&&s.up>.05){const hh=s.up*h.H;pxRect(x+3,b-hh,h.w-6,hh,lc[0]);pxRect(x+10,b-hh+6,h.w-20,Math.max(0,hh-6),lc[1]);pxRect(x,b-hh-4,h.w,8,lc[0]);}}return;}
 case'bar':{const x=Math.round(h.x-cm),st=barSt(h);if(x<-40||x>W+40)return;const hot=h.style==='heat',c1=hot?['#ff6a2a','#ffd06a']:['#ff3d8b','#ffe0f0'],cx=x+h.w/2;
  pxRect(x-6,h.y-8,h.w+12,12,'#3b3050');pxRect(x-6,h.y+h.h-4,h.w+12,12,'#3b3050');pxRect(cx-2,h.y-4,4,4,st?c1[0]:'#777');pxRect(cx-2,h.y+h.h,4,4,st?c1[0]:'#777');
  if(st===2){if(hot){for(let yy=h.y+4;yy<h.y+h.h-4;yy+=8){const o=((yy/8|0)+Math.floor(gt*12))%2?3:-3;pxRect(x+o,yy,h.w,8,c1[0]);pxRect(x+o+4,yy,h.w-8,8,c1[1]);}}else{pxRect(cx-6,h.y+4,12,h.h-8,'#ff3d8b44');pxRect(cx-3,h.y+4,6,h.h-8,c1[0]);pxRect(cx-1,h.y+4,2,h.h-8,c1[1]);}}
  else if(st===1){if(Math.floor(gt*14)%2)pxRect(cx-1,h.y+4,3,h.h-8,c1[0]);}else pxRect(cx-1,h.y+4,2,h.h-8,'#ffffff22');return;}
 case'energy':{const r=hr(h),x=Math.round(r.x-cm),y=Math.round(r.y);if(x<-90||x>W+90)return;pxRect(x-2,y-2,r.w+4,r.h+4,'#2a1d5a');pxRect(x,y,r.w,r.h,'#7a5cff');pxRect(x+2,y+2,r.w-4,r.h-4,'#a9f4ff');const f=Math.floor(gt*10)%2;pxRect(x+(f?3:r.w-6),y+(f?3:r.h-6),3,3,'#fff');
  if(h.v==='v'){for(let k=8;k<r.w-8;k+=16)pxRect(x+k,y-5,4,4,'#a9f4ff');}else if(h.v==='h'){for(let k=8;k<r.h-8;k+=16)pxRect(x-5,y+k,4,4,'#a9f4ff');}else{tri(x+r.w/2,y-8,x+r.w/2-4,y,x+r.w/2+4,y,'#ffe27a');tri(x+r.w/2,y+r.h+8,x+r.w/2-4,y+r.h,x+r.w/2+4,y+r.h,'#ffe27a');}return;}}}
function drawDecor(o){const x=Math.round(o.x-camera),y=o.y,ci=defs[stage].ch;if(x<-30||x>W+30)return;
 if(ci===0){pxRect(x,y-25,8,25,'#368f61');pxRect(x-8,y-34,12,9,'#61c96b');pxRect(x+5,y-43,13,10,'#8cda66');if(o.type%2)pxRect(x+14,y-8,4,4,o.type===1?'#ff8aa8':'#fff08a');}
 else if(ci===1){pxRect(x+3,y-22,6,22,'#e8d6b5');pxRect(x-5,y-32,22,12,['#e66e91','#7fe0d0','#ffb35a','#b07dff'][o.type]);pxRect(x,y-29,5,4,'#fff');pxRect(x+9,y-27,4,3,'#fff');}
 else if(ci===2){if(o.ice){pxRect(x-2,y-10,22,10,'#e6fbff');pxRect(x+2,y-15,14,6,'#fff');pxRect(x+6,y-6,4,3,'#bfe6f7');}else{pxRect(x,y-14,18,14,'#5a3b4d');pxRect(x+3,y-16,10,4,'#ff8a3a');pxRect(x+6,y-10,3,3,'#ffd06a');}}
 else{pxRect(x+6,y-12,3,12,'#6b5fd0');pxRect(x,y-22,15,5,'#a9f4ff');pxRect(x+5,y-27,5,15,'#a9f4ff');if(Math.sin(gt*3+o.x)>0)pxRect(x+6,y-23,3,3,'#fff');}}
function drawWorld(){const d=defs[stage],ci=d.ch;
 plats.forEach(drawPlatform);decor.forEach(drawDecor);
 springPads.forEach(b=>{const x=Math.round(b.x-camera),pu=Math.sin(gt*5+b.phase)*2,pY=b.platformY;if(x<-70||x>W+70)return;
  if(b.big){pxRect(x+20,pY-18,16,18,'#f1c5a4');pxRect(x,pY-32+pu,56,14,'#e0527a');pxRect(x+8,pY-42+pu,40,12,'#f58ab1');pxRect(x+12,pY-36+pu,6,5,'#fff0d4');pxRect(x+34,pY-38+pu,6,5,'#fff0d4');pxRect(x+24,pY-26+pu,5,4,'#fff0d4');}
  else{pxRect(x,b.y+4,36,9,'#9d4e76');pxRect(x+3,b.y+1+pu,30,8,'#f58ab1');pxRect(x+8,b.y-2+pu,20,5,'#ffd5a0');pxRect(x+14,b.y-3+pu,8,3,'#fff2d2');}});
 dyn.forEach(drawDyn);drawWorldZones();
 items.forEach(it=>{if(it.got)return;let x=Math.round(it.x-camera),y=Math.round(it.y+Math.sin(performance.now()/350+it.bob)*4);pxRect(x-6,y-9,12,18,'#d98b24');pxRect(x-4,y-10,8,17,'#ffd34d');pxRect(x-1,y-6,3,7,'#fff3b4');});
 haz.forEach(drawHaz);
 fogs.forEach(f=>{const x=f.x-camera;if(x>W||x+f.w<0)return;const u=((gt+f.ph)%f.T)/f.T,on=u>.3&&u<.85;g.fillStyle=on?'rgba(120,200,140,.22)':'rgba(170,230,170,.07)';for(let i=0;i<6;i++)g.fillRect(x+i*70+Math.sin(gt+i)*14,300+(i%3)*40,110,34);});
 enemies.forEach(e=>{if(!e.alive)return;let x=Math.round(e.x-camera),y=Math.round(e.y);const fur=['#b4c5d8','#a9e1bc','#c4e9f5','#c7b6f2'][ci];if(e.fly){const wf=Math.floor(gt*8)%2;pxRect(x+8,y+8,16,14,'#3c344c');pxRect(x+10,y+10,12,10,fur);pxRect(x+12,y+13,3,3,'#fff8df');pxRect(x+18,y+13,3,3,'#fff8df');pxRect(x-4,y+(wf?4:10),14,6,'#3c344c');pxRect(x+22,y+(wf?4:10),14,6,'#3c344c');pxRect(x+8,y+3,4,6,'#3c344c');pxRect(x+20,y+3,4,6,'#3c344c');return;}pxRect(x+5,y+7,22,19,'#3c344c');pxRect(x+9,y+2,14,9,'#3c344c');pxRect(x+7,y+8,20,16,fur);pxRect(x+10,y+12,4,5,'#fff8df');pxRect(x+21,y+12,4,5,'#fff8df');pxRect(x+12,y+14,2,3,'#332d43');pxRect(x+22,y+14,2,3,'#332d43');pxRect(x+14,y+21,5,2,'#d77d8a');pxRect(x+7,y+25,7,4,'#3c344c');pxRect(x+21,y+25,7,4,'#3c344c');});
 shots.forEach(s=>{pxRect(s.x-camera-5,s.y-5,10,10,'#fff0a0');pxRect(s.x-camera-2,s.y-2,4,4,'#ff9f56');});
 const flag=(x,y,active)=>{let fx=Math.round(x-camera);if(fx>-40&&fx<W+40){pxRect(fx,y-47,5,48,'#604b52');pxRect(fx+5,y-46,27,15,active?'#ff9a69':'#68c98b');pxRect(fx+5,y-46,9,5,'#fff0c8');pxRect(fx-5,y-2,15,4,'#604b52');pxRect(fx+8,y-28,4,4,'#fff4b0');}};flag(checkpoint.x,checkpoint.y,true);checkpointSpots.forEach((cp,i)=>flag(cp.x+17,cp.y,i===checkpointIndex));
 let gx=goal-camera;
 pxRect(gx-28,goalFloorY-8,120,8,'#60465f');pxRect(gx-20,goalFloorY-13,104,5,'#f2c879');
 pxRect(gx-12,goalFloorY-20,16,7,'#c18b62');pxRect(gx+67,goalFloorY-20,16,7,'#c18b62');
 pxRect(gx,goalY,64,105,'#59466f');pxRect(gx+5,goalY+4,54,101,'#e8b96f');pxRect(gx+10,goalY+9,44,96,'#6b9ca7');
 pxRect(gx+16,goalY+16,32,89,'#b7ead6');pxRect(gx+20,goalY+22,24,83,'#79c9c0');
 const shimmer=Math.sin(performance.now()/170)*3;pxRect(gx+22,goalY+29+shimmer,20,4,'#e9fff0');pxRect(gx+26,goalY+42-shimmer,12,4,'#fff3b0');
 pxRect(gx+37,goalY+55,5,6,'#fff0a0');pxRect(gx-5,goalY-7,8,8,'#fff0b0');pxRect(gx+61,goalY-7,8,8,'#fff0b0');drawPlayer();drawSlowFx();
 if(player.stun>0){for(let i=0;i<3;i++){const a=gt*6+i*2.1;pxRect(player.x-camera+12+Math.cos(a)*14,player.y-8+Math.sin(a)*4,5,5,'#ffe27a');}for(let i=0;i<4;i++)pxRect(player.x-camera+4+i*7,player.y+8-((gt*30+i*7)%20),3,3,'#d9a8ff');}}
function drawPlayer(){let p=player,x=Math.round(p.x-camera),y=Math.round(p.y);g.save();if(p.inv>0&&Math.floor(p.inv*12)%2===0)g.globalAlpha=.45;pxRect(x+5,y+32,20,4,'#33465a55');const dark='#343448',light=equipped==='mint'?'#8de3c2':['#d6dce5','#e8d6b5','#cfe6f5','#d8c9f0'][defs[stage].ch];pxRect(x+3,y+9,23,21,dark);pxRect(x+5,y+3,7,10,dark);pxRect(x+18,y+3,7,10,dark);pxRect(x+6,y+8,20,19,light);pxRect(x+8,y+5,14,5,light);pxRect(x+8,y+16,5,6,'#fff6df');pxRect(x+19,y+16,5,6,'#fff6df');pxRect(x+10,y+18,2,4,dark);pxRect(x+20,y+18,2,4,dark);pxRect(x+14,y+24,4,2,'#e98b88');pxRect(x+1,y+25,7,5,dark);pxRect(x+22,y+26,7,5,dark);if(accessory){pxRect(x+8,y-1,13,4,'#ffd34d');pxRect(x+13,y-5,5,5,'#fff0a0');}if(p.atk>0){pxRect(x+(p.face>0?27:-8),y+14,10,5,'#fff2a6');pxRect(x+(p.face>0?33:-3),y+10,5,13,'#ffb85a');}g.restore();}
function burst(x,y,col){for(let i=0;i<12;i++)particles.push({x,y,vx:(Math.random()-.5)*4,vy:(Math.random()-.7)*4,life:1,col});}
function respawn(){player.x=checkpoint.x;player.y=checkpoint.y-player.h;player.vx=0;player.vy=0;player.stun=0;player.slow=0;player.blind=0;player.inv=1.1;player.on=false;camera=clamp(player.x-W*.34,0,defs[stage].length-W);burst(player.x+14,player.y+15,'#fff0a0');}
function hurt(force=false){if((player.inv>0&&!force)||dev.god)return;sfx(180,.18,'sawtooth');respawn();}
function lavaCollision(){
 if(dev.god)return false;
 const p=player,px=p.x+4,py=p.y+3,pw=p.w-8,ph=p.h-5;
 // 용암 패치는 위험 단계에서 표면 전체를 즉사 판정으로 처리한다.
 for(const h of haz){if(h.k!=='patch'||h.kind!=='lava'||pst(h)!==2)continue;
  const r={x:h.x,y:h.base-17,w:h.w,h:20};
  if(px<r.x+r.w&&px+pw>r.x&&py<r.y+r.h&&py+ph>r.y){hurt(true);return true;}
 }
 // 화면을 가로지르는 상승 용암도 플레이어와 실제로 겹치는 순간 즉시 리스폰.
 for(const z of worldZones){if(z.k!=='flood'||z.st<2||z.st>4)continue;
  const left=Math.max(0,z.x),right=Math.min(defs[stage].length,z.x+z.w);
  if(px<right&&px+pw>left&&p.y+p.h>z.ly-1&&py< H+24){hurt(true);return true;}
 }
 return false;
}
function windAmt(z){const u=((gt+z.ph)%z.T)/z.T;return u<.56?0:u<.64?(u-.56)/.08:u<.94?1:u<1?Math.max(0,(1-u)/.06):0;}
function globalWind(){const gust=.72+.18*Math.sin(gt*.72)+.10*Math.sin(gt*1.63);return {strength:clamp(gust,.42,1),dir:(Math.floor(gt/10)%2===0?1:-1)};}
function riftCracks(z){return z.cx.map((cx,i)=>{const u=((gt+z.ph)%z.T)/z.T,t0=.62+.04*i;let up=0;if(u>=t0&&u<t0+.03)up=(u-t0)/.03;else if(u>=t0+.03&&u<.84+.04*i)up=1;else if(u>=.84+.04*i&&u<.92+.04*i)up=1-(u-.84-.04*i)/.08;
 const glow=u<.40?0:Math.min(1,(u-.40)/.08)*(u>.93?Math.max(0,1-(u-.93)/.05):1);return{cx,up,glow,u,t0,warn:u>=.40&&u<t0};});}
function riftRects(z){const r=[];riftCracks(z).forEach(c=>{if(c.up<=.2)return;if(z.ice){const f=c.u<c.t0+.03?(c.u-c.t0)/.03:1,h=44*(f<1?1:c.up),y=f<1?z.base-200+(200-44)*f*f:z.base-h;r.push({x:c.cx-13,y,w:26,h});}else{const h=150*c.up;r.push({x:c.cx-14,y:z.base-h,w:28,h});r.push({x:c.cx-30,y:z.base-14,w:60,h:14});}});return r;}
let windHud=null;
function updateGimmicks(p,d,dt){windHud=null;if(defs[stage].ch===0){const w=globalWind();if(w.strength>0){p.vx=clamp(p.vx+w.dir*.055*w.strength,-5.8,5.8);/* 바람 방향 안내 문구는 표시하지 않음 */}}pfx.forEach(f=>f.t-=dt);pfx=pfx.filter(f=>f.t>0);warp=Math.max(0,warp-dt);p.pcd=Math.max(0,(p.pcd||0)-dt);
 const hx=p.x+5,hy=p.y+4,hw=p.w-10,hh=p.h-7,cxp=p.x+p.w/2,cyp=p.y+p.h/2;
 worldZones.forEach(z=>{
  if(z.k==='flower'){/* 바람은 초원 전체에 공통 적용 */}
  else if(z.k==='sporecap'){const q=gt+z.ph,c=Math.floor(q/z.T),u=(q-c*z.T)/z.T;
   if(u>=.62&&z.fired!==c){z.fired=c;sfx(260,.25,'sine');for(let i=0;i<z.cnt;i++){const a=-Math.PI*(.04+.92*Math.random()),sp=1+Math.random()*2.3,life=3.4+Math.random()*1.2;clouds.push({x:z.cx+(Math.random()-.5)*30,y:z.base-112,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,r:10,life,max:life});}if(clouds.length>70)clouds.splice(0,clouds.length-70);}
   if(u>=.38&&u<.62&&Math.floor(gt*14)%6===0&&particles.length<120)particles.push({x:z.cx+(Math.random()-.5)*110,y:z.base-90,vx:(Math.random()-.5)*.8,vy:-.4,life:.7,col:'#e8ffa0'});}
  else if(z.k==='rift'){const cr=riftCracks(z);cr.forEach(c=>{if(c.warn&&Math.floor(gt*20)%5===0&&particles.length<120)particles.push({x:c.cx+(Math.random()-.5)*30,y:z.base-4,vx:(Math.random()-.5)*.8,vy:-1.3,life:.6,col:z.ice?'#bfe9ff':'#ffb45e'});});
   if(p.inv<=0)for(const r of riftRects(z)){if(hx<r.x+r.w&&hx+hw>r.x&&hy<r.y+r.h&&hy+hh>r.y){hurt();break;}}}
  else if(z.k==='gravity'){const dx=z.cx-cxp,dy=z.cy-cyp,dist=Math.hypot(dx,dy);
   if(dist<z.R&&dist>16){const k=z.pull*(1-dist/z.R*.5);p.vx+=dx/dist*k*1.6;p.vy+=dy/dist*k*.9;p.vx=clamp(p.vx,-6.2,6.2);if(Math.random()<dt*14&&particles.length<120)particles.push({x:z.cx+(Math.random()-.5)*z.R*1.4,y:z.cy+(Math.random()-.5)*z.R*1.4,vx:0,vy:0,life:.6,col:'#cbbcff'});}
   items.forEach(it=>{if(it.got)return;const ix=z.cx-it.x,iy=z.cy-it.y,di=Math.hypot(ix,iy);if(di<z.R&&di>10){const sp=Math.min(di-8,(10+34*(1-di/z.R))*dt);it.x+=ix/di*sp;it.y+=iy/di*sp;}});
   particles.forEach(q=>{const ix=z.cx-q.x,iy=z.cy-q.y,di=Math.hypot(ix,iy);if(di<z.R&&di>6){q.vx+=ix/di*.2;q.vy+=iy/di*.2;}});}
  else if(z.k==='flood'){
   if(!z.entered&&p.x+p.w>=z.trig)z.entered=true;
   if(z.st===0&&z.entered&&!z.done){z.wait-=dt;if(z.wait<=0){z.st=1;z.tm=0;banner={t:1.8,t0:1.8,top:'⚠ WARNING',sub:'아래에서 용암이 올라온다! 높은 발판으로!'};sfx(120,.5,'sawtooth');}}
   else if(z.st>0){z.tm+=dt;
    if(z.st===1){if(z.tm>=1.1){z.st=2;z.tm=0;z.ly=H+24;sfx(95,.6,'sawtooth');}}
    else if(z.st===2){z.ly=(H+24)+(z.peak-(H+24))*clamp(z.tm/z.D,0,1);if(z.tm>=z.D){z.st=3;z.tm=0;}}
    else if(z.st===3){z.ly=z.peak+Math.sin(gt*4)*3;if(z.tm>=z.hold){z.st=4;z.tm=0;}}
    else if(z.st===4){z.ly=z.peak+(H+24-z.peak)*clamp(z.tm/z.rec,0,1);if(z.tm>=z.rec){z.st=0;z.tm=0;z.ly=H+24;z.done=true;}}
    if(z.st>=2&&p.y+p.h>z.ly-1)hurt(true);}}
  else if(z.k==='portal'){z.flash=Math.max(0,(z.flash||0)-dt);const ov=p.x+p.w>z.x&&p.x<z.x+z.w&&p.y+p.h>z.base-64&&p.y<z.base+10;
   if(!ov)z.armed=true;else if(z.armed&&p.pcd<=0&&z.dests&&z.dests.length){
    const fw=z.dests.filter(d=>d.x>p.x+260),bk=z.dests.filter(d=>d.x<p.x-260),goF=fw.length>0&&(bk.length===0||Math.random()<.5),L=goF?fw:bk,m=L.length?L[Math.floor(Math.random()*L.length)]:null;
    if(m){const ax=z.x+17,ay=z.base-30;z.armed=false;z.flash=.6;p.x=clamp(m.x-p.w/2,0,d.length-p.w);p.y=m.y-p.h;p.vx*=.3;p.vy=0;p.on=false;p.pcd=1.2;p.inv=Math.max(p.inv,1.2);camera=clamp(p.x-W*.34,0,d.length-W);warp=.7;pfx.push({x:ax,y:ay,t:.8,col:goF?'#8ff4ff':'#ffb86b'},{x:p.x+14,y:p.y+17,t:.8,col:'#fff0a8'});
     banner={t:1.5,t0:1.5,top:goF?'▶ FORWARD':'◀ BACKWARD',sub:goF?'앞으로 순간이동!':'뒤로 튕겨났어…'};
     const col=goF?'#8ff4ff':'#ffb86b';for(let i=0;i<48;i++){const an=i/48*Math.PI*2,sp=2+Math.random()*5;particles.push({x:ax,y:ay,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp,life:1,col});particles.push({x:p.x+14,y:p.y+17,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp,life:1,col:'#fff0a8'});}
     sfx(goF?880:520,.22,'triangle');setTimeout(()=>sfx(goF?1318:392,.15,'triangle'),90);}}}
 });
 petals.length=0;
 clouds.forEach(c=>{c.x+=c.vx;c.y+=c.vy;c.vx*=.985;c.vy=c.vy*.985+.012;c.r=Math.min(30,c.r+.12);c.life-=dt;const dd=Math.hypot(c.x-cxp,c.y-cyp);if(dd<c.r+10){p.slow=Math.max(p.slow||0,2.4);p.blind=Math.max(p.blind||0,1.8);}});clouds=clouds.filter(c=>c.life>0&&c.y<H+40);}
let pfx=[];
function drawPfx(){pfx.forEach(f=>{const u=1-f.t/.8,x=Math.round(f.x-camera),r=18+u*110;g.globalAlpha=Math.max(0,f.t/.8)*.9;g.strokeStyle=f.col;g.lineWidth=5;g.beginPath();g.arc(x,f.y,r,0,Math.PI*2);g.stroke();g.lineWidth=2;g.beginPath();g.arc(x,f.y,r*.6,0,Math.PI*2);g.stroke();g.globalAlpha=Math.max(0,f.t/.8)*.35;g.fillStyle=f.col;g.beginPath();g.arc(x,f.y,r*.5,0,Math.PI*2);g.fill();g.globalAlpha=1;});}
function drawFlood(){worldZones.forEach(z=>{if(z.k!=='flood'||z.st===0)return;const left=Math.max(0,Math.round(z.x-camera)),right=Math.min(W,Math.round(z.x+z.w-camera));if(right<=left)return;
 g.save();g.beginPath();g.rect(left,0,right-left,H);g.clip();
 if(z.st===1){const gr=g.createLinearGradient(0,H-230,0,H);gr.addColorStop(0,'rgba(255,90,30,0)');gr.addColorStop(1,`rgba(255,90,30,${.72+.18*Math.sin(gt*22)})`);g.fillStyle=gr;g.fillRect(left,H-230,right-left,230);for(let i=0;i<18;i++){const bx=left+((i*47+gt*55)%Math.max(1,right-left));pxRect(bx,H-10-(i%4)*13,10,4,'#ffb13a');}g.restore();return;}
 const ly=Math.round(z.ly);if(ly>=H){g.restore();return;}const gr=g.createLinearGradient(0,ly,0,H);gr.addColorStop(0,'#ffcf62');gr.addColorStop(.10,'#ff6a2a');gr.addColorStop(1,'#8f1d16');g.fillStyle=gr;g.beginPath();g.moveTo(left,H);g.lineTo(left,ly);for(let x=left;x<=right;x+=10)g.lineTo(x,ly+Math.sin((x+camera)*.05+gt*5)*4);g.lineTo(right,H);g.closePath();g.fill();
 for(let x=left;x<right;x+=22)pxRect(x+((gt*40)%22),ly-2+Math.sin((x+camera)*.05+gt*5)*4,12,3,'#ffe27a');
 for(let i=0;i<18;i++){const bx=left+((i*83+gt*20*(i%3+1))%Math.max(1,right-left)),by=ly+12+((i*37+gt*60)%Math.max(20,H-ly));if(by<H)pxRect(bx,by,4,4,'#ffd06a');}g.restore();});}
function drawGimmickFx(){drawPfx();
 if(defs[stage].ch===0){const w=globalWind();g.globalAlpha=.13+.04*w.strength;for(let i=0;i<6;i++){const span=W+180,speed=gt*(w.dir*82)+i*173,x=((speed%span)+span)%span-90,y=54+(i*79)%420,len=30+(i%2)*14;pxRect(x,y,len,1,'#effff7');if(i===2||i===5)pxRect(x+(w.dir>0?len-5:0),y-2,5,1,'#d9fbff');}g.globalAlpha=1;}
 drawFlood();
 clouds.forEach(c=>{const x=Math.round(c.x-camera),y=Math.round(c.y);if(x<-60||x>W+60)return;const r=c.r;g.globalAlpha=Math.min(.55,c.life/c.max*.8);pxRect(x-r,y-r*.5,r*2,r,'#8fe2a8');pxRect(x-r*.6,y-r,r*1.2,r*2,'#8fe2a8');pxRect(x-r*.35,y-r*.35,r*.7,r*.7,'#e6ffc8');g.globalAlpha=1;});}
function drawSlowFx(){if(!(player.slow>0))return;const x=player.x-camera;for(let i=0;i<5;i++){const a=gt*3+i*1.3;pxRect(x+14+Math.cos(a)*17,player.y+16+Math.sin(a)*14,3,3,i%2?'#9fe6b4':'#e6ffc8');}}
function drawWorldZones(){
 worldZones.forEach(z=>{const y=z.base;
  if(z.k==='flower'){/* 꽃 오브젝트 없이 바람 효과만 표시 */}
  else if(z.k==='sporecap'){const cx=Math.round(z.cx-camera),b=y;if(cx<-150||cx>W+150)return;const u=((gt+z.ph)%z.T)/z.T;let s=1,glow=0;if(u>=.38&&u<.62){glow=(u-.38)/.24;s=1+.38*glow;}else if(u>=.62&&u<.74){glow=Math.max(0,1-(u-.62)/.12);s=1+.38*glow;}
   const shake=u>=.38&&u<.62?Math.round(Math.sin(gt*45)*(1+glow*3)):0,cw=Math.round(104*s),ch=Math.round(46*s),top=b-70-ch;
   if(glow>0){g.globalAlpha=.1+.25*glow;pxRect(cx-cw/2-16,top-16,cw+32,ch+30,'#d6ff8a');pxRect(cx-cw/2-30,top-6,cw+60,ch+10,'#a8ff9a');g.globalAlpha=1;}
   pxRect(cx-17+shake,b-72,34,72,'#d8efe0');pxRect(cx-17+shake,b-72,6,72,'#b4d8c4');pxRect(cx+8+shake,b-60,4,10,'#a8cdb8');
   const rows=[.5,.78,.94,1,1],rh=ch/5;for(let i=0;i<5;i++){const w=Math.round(cw*rows[i]);pxRect(cx-w/2+shake,top+i*rh,w,rh+1,i<2?'#6fe0b0':'#2e9b78');}
   pxRect(cx-cw/2+shake,top+ch-4,cw,8,'#1f6f58');for(let i=0;i<5;i++)pxRect(cx-cw*.4+i*cw*.2+shake,top+8+(i%2)*10,9,7,glow>0.3&&Math.floor(gt*10)%2?'#ffffff':'#e8ffa0');
   if(u>=.5&&u<.62&&Math.floor(gt*8)%2){pxRect(cx-3,top-30,6,14,'#e8ffa0');pxRect(cx-3,top-12,6,6,'#e8ffa0');}}
  else if(z.k==='rift'){if(z.x-camera>W+240||z.x+z.w-camera<-240)return;const cr=riftCracks(z);
   cr.forEach(c=>{const cx=Math.round(c.cx-camera);if(c.glow<=0)return;const L=Math.round(10+c.glow*44),fl=Math.floor(gt*(c.warn?16:8))%2,col=z.ice?(fl?'#bfe9ff':'#ffffff'):(fl?'#ff8b4a':'#ffd36b');
    for(let k=0;k<L;k+=6)pxRect(cx-L/2+k,y-3-((k/6|0)%2)*2,6,3,col);pxRect(cx-L/2-2,y-1,L+4,2,z.ice?'#5fb4e0':'#a82a14');
    if(c.warn){for(let k=0;k<3;k++)pxRect(cx-10+((gt*40+k*13)%20),y-6-((gt*30+k*7)%20),2,2,col);if(z.ice)pxRect(cx-12,y-2,24,2,'#00000055');}
    if(!z.ice&&c.up>0){const h=Math.round(150*c.up);pxRect(cx-30,y-14,60,14,'#ff7a2a88');pxRect(cx-15,y-h,30,h,'#c2381a');pxRect(cx-12,y-h,24,h,'#ff6a2a');pxRect(cx-6,y-h+4,12,Math.max(0,h-4),'#ffd06a');pxRect(cx-18,y-h-6,36,10,'#ff9a3a');for(let k=0;k<4;k++)pxRect(cx-16+((k*9+gt*25)%32),y-h-10-((gt*50+k*11)%24),3,3,'#ffe27a');}});
   riftRects(z).forEach(r=>{if(!z.ice)return;const x=Math.round(r.x-camera);tri(x-2,r.y-1,x+r.w+2,r.y-1,x+r.w/2,r.y+r.h+3,'#2a2140');tri(x,r.y,x+r.w,r.y,x+r.w/2,r.y+r.h,'#bfe9ff');tri(x+4,r.y+2,x+r.w/2,r.y+2,x+r.w/2,r.y+r.h-6,'#f2fdff');if(r.h>=44&&r.y<z.base-46)pxRect(x+r.w/2-2,r.y-40,4,40,'#ffffff66');});}
  else if(z.k==='gravity'){const cx=Math.round(z.cx-camera),cy=z.cy;if(cx<-220||cx>W+220)return;
   const gr=g.createRadialGradient(cx,cy,8,cx,cy,z.R);gr.addColorStop(0,'rgba(170,130,255,.42)');gr.addColorStop(1,'rgba(120,80,220,0)');g.fillStyle=gr;g.fillRect(cx-z.R,cy-z.R,z.R*2,z.R*2);
   for(let i=0;i<40;i++){const a=i/40*Math.PI*2+gt*.25;pxRect(cx+Math.cos(a)*z.R,cy+Math.sin(a)*z.R,3,3,i%2?'#b8a4ff':'#e8deff');}
   for(let i=0;i<28;i++){const ang=i*2.4+gt*(.9+(i%3)*.25),rr=((gt*.2+i*.037)%1),r=z.R*(1-rr);pxRect(cx+Math.cos(ang)*r,cy+Math.sin(ang)*r,3,3,i%3?'#fff0a8':'#a9f4ff');}
   for(let i=0;i<8;i++){const a=i/8*Math.PI*2,r=z.R*(.82-((gt*.5+i*.125)%1)*.4);pxRect(cx+Math.cos(a)*r-2,cy+Math.sin(a)*r-2,5,5,'#d8caff');}
   pxRect(cx-11,cy-11,22,22,'#cbbcff');pxRect(cx-9,cy-9,18,18,'#1a1038');pxRect(cx-6,cy-6,12,12,'#3b2a7a');pxRect(cx-2,cy-2,5,5,'#fff0a8');if(Math.sin(gt*6)>0)pxRect(cx-16,cy-1,32,2,'#ffffff66');}
  else if(z.k==='portal'){const x=Math.round(z.x-camera);if(x<-80||x>W+80)return;const pal=[['#6fe8ff','#c8f8ff','#2a2a70'],['#ffb86b','#ffe6b4','#6a2a50']][z.col%2],hgt=58,top=y-hgt-6;
   for(let dy=0;dy<=hgt;dy+=4){const t=dy/hgt*2-1,hw=Math.floor(15*Math.sqrt(Math.max(0,1-t*t)))+3;pxRect(x+17-hw,top+dy,hw*2,4,pal[2]);const h2=hw-3;if(h2>0)pxRect(x+17-h2,top+dy,h2*2,4,((dy+gt*34)%16<8)?pal[0]:pal[1]);}
   for(let i=0;i<8;i++){const an=gt*2.2+i*.8,rx=4+(i%3)*4;pxRect(x+17+Math.cos(an)*rx,top+hgt/2+Math.sin(an)*(10+(i%4)*5),2,2,'#fff');}
   g.globalAlpha=.22+.1*Math.sin(gt*4);pxRect(x-16,top-12,66,hgt+22,pal[0]);g.globalAlpha=1;g.font='bold 16px Galmuri11,monospace';g.textAlign='center';g.fillStyle='#fff';g.fillText('?',x+17,top-14);g.textAlign='left';pxRect(x-4,y-4,42,4,pal[2]);pxRect(x,y-6,34,3,pal[0]);for(let i=0;i<4;i++)pxRect(x+6+i*7,y-10-((gt*28+i*11)%56),2,2,pal[1]);
   if(z.flash>0){g.globalAlpha=Math.min(1,z.flash*1.4);pxRect(x-12,top-8,58,hgt+16,'#fff');g.globalAlpha=1;}}
  if(dev.box){g.lineWidth=2;g.strokeStyle='#ff2aff';if(z.k==='rift')riftRects(z).forEach(r=>g.strokeRect(Math.round(r.x-camera),Math.round(r.y),r.w,r.h));else if(z.k==='gravity'){g.beginPath();g.arc(z.cx-camera,z.cy,z.R,0,Math.PI*2);g.stroke();}else if(z.k==='portal')g.strokeRect(Math.round(z.x-camera),z.base-64,z.w,74);else if(z.k==='flower')g.strokeRect(Math.round(z.x-camera),z.base-260,z.w,300);}
 });}
function update(dt){if(mode!=='play')return;gt+=dt;let p=player,max=keys.Shift?5.1:3.7;const d=defs[stage];if(p.blind>0)p.blind=Math.max(0,p.blind-dt);if(p.slow>0){max*=.45;p.slow=Math.max(0,p.slow-dt);}if(keys.KeyC&&shopOwned.shield&&shieldReady){shieldReady=false;shieldTime=2.2;p.inv=2.2;sfx(660,.18,'triangle');setTimeout(()=>{shieldReady=true;},8000);}
 const onIce=p.on&&p.ice,acc=onIce?.17:.62,fr=onIce?.98:.78;
 const stn=p.stun>0;p.stun=Math.max(0,p.stun-dt);p.stunCd=Math.max(0,p.stunCd-dt);if(stn)p.vx=0;else if(keys.ArrowRight||keys.KeyD){p.vx=Math.min(max,p.vx+acc);p.face=1;}else if(keys.ArrowLeft||keys.KeyA){p.vx=Math.max(-max,p.vx-acc);p.face=-1;}else{p.vx*=fr;if(Math.abs(p.vx)<.05)p.vx=0;}
 if(p.slow>0)p.vx=clamp(p.vx,-max,max);
 if((keys.Space||keys.ArrowUp||keys.KeyW)&&p.on&&!stn){p.vy=-11.5;p.on=false;burst(p.x+14,p.y+32,'#fff0a0');}
 if((keys.KeyX||keys.KeyJ)&&p.atk<=0&&!stn){p.atk=.22;if(ammo>0){ammo--;shots.push({x:p.x+p.w/2+p.face*23,y:p.y+17,vx:p.face*10.5,life:1.05});}else{sfx(120,.06,'square');ammoFlash=.5;}}
 stepDyn(dt);
 const oldBottom=p.y+p.h;p.vy=Math.min(13,p.vy+.55);p.x+=p.vx;p.y+=p.vy;p.x=clamp(p.x,0,d.length-30);p.on=false;p.ice=false;dyn.forEach(m=>m.touch=false);
 [...plats,...dyn.filter(m=>m.solid)].forEach(pl=>{if(p.x+p.w>pl.x&&p.x<pl.x+pl.w&&oldBottom<=pl.y+5&&p.y+p.h>=pl.y-(pl.dy>0?pl.dy+1:0)&&p.vy>=0){p.y=pl.y-p.h;p.vy=0;p.on=true;if(pl.dx)p.x+=pl.dx;if(pl.ice)p.ice=true;if(pl.kind)pl.touch=true;}});
 updateGimmicks(p,d,dt);
 if(lavaCollision())return;
 dyn.forEach(m=>{if(m.kind==='crumble'&&m.touch&&m.state===0){m.state=1;m.timer=m.delay;sfx(240,.08,'square');}});
 haz.forEach(h=>{if(h.k==='mpop'){const q=gt+h.ph,k=Math.floor(q/h.T),u=(q%h.T)/h.T;if(u>=.65&&u<.9&&h.fired!==k){h.fired=k;if(p.on&&Math.abs(p.y+p.h-h.base)<4&&p.x+p.w>h.x&&p.x<h.x+h.w){p.vy=-15;p.on=false;burst(h.x+30,h.base-10,'#ff9ac0');sfx(520,.2,'triangle');}}}
  else if(h.k==='patch'&&h.kind==='ice'&&pst(h)===2&&p.on&&Math.abs(p.y+p.h-h.base)<3&&p.x+p.w>h.x&&p.x<h.x+h.w)p.ice=true;});
 if(p.on){const spring=springPads.find(b=>p.x+p.w>b.x&&p.x<b.x+b.w&&Math.abs((p.y+p.h)-b.platformY)<2);if(spring){p.vy=-spring.pow;p.on=false;burst(spring.x+spring.w/2,spring.platformY-5,'#ffb5d1');sfx(780,.14,'triangle');}}
 if(p.y>H+35)respawn();
 if(p.inv<=0){const px=p.x+5,py=p.y+4,pw=p.w-10,ph=p.h-7;for(const h of haz){const r=hr(h);if(r&&px<r.x+r.w&&px+pw>r.x&&py<r.y+r.h&&py+ph>r.y){if(h.k==='poison'){if(p.stunCd<=0){p.blind=Math.max(p.blind,3);p.slow=Math.max(p.slow,3.5);p.stunCd=1.5;sfx(150,.3,'sawtooth');burst(p.x+14,p.y+10,'#c27aff');}continue;}hurt();break;}}}
 enemies.forEach(e=>{if(!e.alive)return;e.x+=e.dir*(e.speed||1.05);if(e.x<e.lo||e.x>e.hi)e.dir*=-1;if(e.fly)e.y=e.homeY+Math.sin(gt*2.2+e.ph)*e.amp;if(p.inv<=0&&p.x+p.w>e.x&&p.x<e.x+30&&p.y+p.h>e.y&&p.y<e.y+29){if(p.vy>1&&p.y+p.h<e.y+17){e.alive=false;p.vy=-7.5;burst(e.x,e.y,'#e5d3ff');}else hurt();}});
 shots.forEach(s=>{s.x+=s.vx;s.life-=dt;enemies.forEach(e=>{if(e.alive&&Math.abs(s.x-e.x-15)<22&&Math.abs(s.y-e.y-14)<22){e.alive=false;s.life=0;burst(e.x,e.y,'#fff0a2');}});});shots=shots.filter(s=>s.life>0);
 items.forEach(it=>{if(!it.got&&Math.abs(p.x+14-it.x)<19&&Math.abs(p.y+17-it.y)<25){it.got=true;coins++;$('coins').textContent=coins;burst(it.x,it.y,'#ffd45c');}});
 if(checkpointIndex<checkpointSpots.length){const cp=checkpointSpots[checkpointIndex],feet=p.y+p.h;const ground=plats.find(pl=>!pl.floating&&Math.abs(pl.y-cp.y)<2&&cp.x>=pl.x&&cp.x<=pl.x+pl.w);if(ground&&p.on&&p.x+p.w>=cp.x-12&&p.x<=cp.x+42&&Math.abs(feet-cp.y)<7){checkpoint={x:cp.x-17,y:ground.y};checkpointIndex++;updateHud();burst(cp.x+17,cp.y-30,'#8be0a4');saveGame(true);sfx(1046,.1);setTimeout(()=>sfx(1397,.13),90);}}
 let ft=0;fogs.forEach(f=>{const u=((gt+f.ph)%f.T)/f.T;if(u>.3&&u<.85&&p.x>f.x-30&&p.x<f.x+f.w+30)ft=1;});fogLvl+=(ft-fogLvl)*.08;
 if(p.inv>0)p.inv-=dt;if(shieldTime>0){shieldTime-=dt;if(shieldTime<=0)p.inv=0;}if(p.atk>0)p.atk-=dt;p.anim+=Math.abs(p.vx)*.08;camera=clamp(p.x-W*.34,0,d.length-W);
 if(p.on&&p.x+p.w>goal-8&&p.x<goal+66&&Math.abs((p.y+p.h)-goalFloorY)<5){mode='clear';sfx(1318,.2);onClear();if(stage===39){showEnding();return;}$('clear').classList.remove('hidden');const ci=d.ch;
  if(stage===39){$('clearTitle').textContent='🎉 모든 모험 완료! 🎉';$('clearDesc').textContent=`축하해! 원더 트레일 40단계를 모두 정복했어! 코인 ${coins}개를 모았어.`;$('nextBtn').textContent='처음부터 다시 모험하기 ↻';}
  else if(d.n===9){$('clearTitle').textContent=`${chapters[ci].n} 클리어!`;$('clearDesc').textContent=`${chapters[ci].title} 정복! 다음은 ‘${chapters[ci+1].title}’. 코인 ${coins}개 보유.`;$('nextBtn').textContent='다음 챕터 →';}
  else{$('clearTitle').textContent=`STAGE ${stage+1} 클리어!`;$('clearDesc').textContent=`코인 ${coins}개를 모았어. 다음 코스가 기다리고 있어!`;$('nextBtn').textContent='다음 스테이지 →';}}
 particles.forEach(q=>{q.x+=q.vx;q.y+=q.vy;q.vy+=.1;q.life-=.04;});particles=particles.filter(q=>q.life>0);}
function drawOverlay(){const d=defs[stage],ci=d.ch;
 drawGimmickFx();
 if(warp>0){const a=Math.min(1,warp*2);g.fillStyle=`rgba(170,140,255,${a*.4})`;g.fillRect(0,0,W,H);const px=player.x-camera+14,py=player.y+17;g.strokeStyle=`rgba(255,255,255,${a*.8})`;g.lineWidth=2;for(let i=0;i<18;i++){const an=i/18*Math.PI*2+warp*3,r0=24+(.55-warp)*260,r1=r0+30+i%3*14;g.beginPath();g.moveTo(px+Math.cos(an)*r0,py+Math.sin(an)*r0);g.lineTo(px+Math.cos(an)*r1,py+Math.sin(an)*r1);g.stroke();}}
 {const pills=[];if(player.slow>0)pills.push([`이동 느림 ${player.slow.toFixed(1)}s`,'#2e7a5a']);if(player.blind>0)pills.push([`시야 차단 ${player.blind.toFixed(1)}s`,'#5a3a7a']);
  const tw=pills.map(([t])=>t.length*10+26);let ox=W/2-(tw.reduce((a,b)=>a+b+6,0)-6)/2;pills.forEach(([t,c],i)=>{pxRect(ox,64,tw[i],18,'#2a2140');pxRect(ox+2,66,tw[i]-4,14,c);g.fillStyle='#fff';g.font='bold 10px Galmuri11,monospace';g.textAlign='center';g.fillText(t,ox+tw[i]/2,77);g.textAlign='left';ox+=tw[i]+6;});}
 if(saveToast>0){g.globalAlpha=clamp(saveToast,0,1);pxRect(W-122,64,108,20,'#34435d');g.fillStyle='#fffdf2';g.font='bold 10px Galmuri11,monospace';g.textAlign='center';g.fillText('✓ 저장됨',W-68,78);g.textAlign='left';g.globalAlpha=1;}
 if(dev.box){g.lineWidth=2;g.strokeStyle='#ff2a2a';haz.forEach(h=>{const r=hr(h);if(r)g.strokeRect(Math.round(r.x-camera),Math.round(r.y),r.w,r.h);});enemies.forEach(e=>{if(e.alive)g.strokeRect(Math.round(e.x-camera),Math.round(e.y),30,29);});g.strokeStyle='#ffe27a';plats.forEach(p=>g.strokeRect(Math.round(p.x-camera),Math.round(p.y),p.w,6));dyn.forEach(m=>{if(m.solid)g.strokeRect(Math.round(m.x-camera),Math.round(m.y),m.w,6);});g.strokeStyle='#2aff6a';g.strokeRect(Math.round(player.x+5-camera),Math.round(player.y+4),player.w-10,player.h-7);}
 if(fogLvl>.02){const px=player.x-camera+14,py=player.y+17,gr=g.createRadialGradient(px,py,45,px,py,190);gr.addColorStop(0,'rgba(40,70,60,0)');gr.addColorStop(1,`rgba(36,60,52,${.94*fogLvl})`);g.fillStyle=gr;g.fillRect(0,0,W,H);}
 if(player.blind>0){const a=clamp(player.blind*2,0,1),px=player.x-camera+14,py=player.y+17,gb=g.createRadialGradient(px,py,12,px,py,76);gb.addColorStop(0,'rgba(18,10,36,0)');gb.addColorStop(1,`rgba(18,10,36,${.99*a})`);g.fillStyle=gb;g.fillRect(0,0,W,H);}
 const cw=14,gp=2,cg=8,tw=40*cw+39*gp+3*(cg-gp),x0=(W-tw)/2;let cx=x0;
 for(let i=0;i<40;i++){const done=i<stage,cur=i===stage;pxRect(cx,H-14,cw,5,'#00000055');if(done)pxRect(cx,H-14,cw,5,'#ffd34d');else if(cur)pxRect(cx,H-14,Math.max(2,cw*clamp(player.x/d.length,0,1)),5,'#fff');cx+=cw+gp+(i%10===9?cg-gp:0);}
 g.font='9px Galmuri11,monospace';g.textAlign='center';g.fillStyle='#ffffffdd';g.fillText(`${chapters[ci].n}  ·  STAGE ${stage+1}/40  ·  ${d.n+1}/10`,W/2,H-20);
 if(fade>0){const pal=d.sky[0];if(d.n===0){const w=W/16;for(let i=0;i<16;i++){const hh=H*clamp(fade*1.2-i*.04,0,1);pxRect(i*w,H-hh,w+1,hh,i%2?pal:'#fffdf2');}}else{g.globalAlpha=clamp(fade,0,1);g.fillStyle='#2b3a55';g.fillRect(0,0,W,H);g.globalAlpha=1;}
 if(et>=END_TOTAL+1&&Math.floor(et*1.5)%2===0){g.textAlign='center';g.font='bold 12px Galmuri11,monospace';g.fillStyle='#fffdf2';g.fillText('아무 키나 누르거나 화면을 클릭하면 처음으로',W/2,H-22);g.textAlign='left';}}
 if(mode==='play'){ammoFlash=Math.max(0,ammoFlash-.016);const bx=16,by=H-40;pxRect(bx,by,132,28,'#34435d');pxRect(bx+2,by+2,128,24,ammoFlash>0&&Math.floor(ammoFlash*12)%2?'#ffc9bd':'#fffdf2');g.textAlign='left';g.font='bold 10px Galmuri11,monospace';g.fillStyle=ammo>0?'#30475c':'#e0574a';g.fillText('ENERGY',bx+8,by+18);for(let i=0;i<MAX_AMMO;i++)pxRect(bx+62+i*13,by+9,9,10,i<ammo?'#ff9b72':'#d9e2e6');g.textAlign='center';}
 if(banner&&banner.t>0&&mode==='play'){const a=clamp(Math.min(banner.t*2,(banner.t0-banner.t)*3),0,1);g.globalAlpha=a;{const bh=banner.hint?88:66;pxRect(W/2-216,86,432,bh,'#34435d');pxRect(W/2-213,89,426,bh-6,'#fffdf2');}g.fillStyle='#e58a70';g.font='bold 11px Galmuri11,monospace';g.fillText(banner.top,W/2,112);g.fillStyle='#30475c';const subText=String(banner.sub||'');let subSize=20;g.font=`bold ${subSize}px Galmuri11,monospace`;while(g.measureText(subText).width>400&&subSize>11){subSize--;g.font=`bold ${subSize}px Galmuri11,monospace`;}g.fillText(subText,W/2,138,400);if(banner.hint){g.font='10px Galmuri11,monospace';g.fillStyle='#6a7f92';g.fillText(banner.hint,W/2,162);}g.globalAlpha=1;}
 g.textAlign='left';}
function render(){if(mode==='ending'){drawEnding();return;}bg();drawWorld();particles.forEach(q=>{g.globalAlpha=q.life;pxRect(q.x-camera,q.y,4,4,q.col);g.globalAlpha=1;});drawOverlay();}

let endPage=0,et=0,endFull='',capScene=-1,capT=0;const END_D=[9,8,8,8,9,12],END_TOTAL=END_D.reduce((a,b)=>a+b,0);
const endTexts=()=>[['탈출','별빛의 종착지가 무너져 내리기 시작했다. 발밑의 별들이 흩어지는 길을 모험가는 있는 힘껏 달렸다. 그리고… 마지막 문이 활짝 열렸다.'],['새로운 아침','눈부신 빛이 걷히자 익숙한 초록 언덕이었다. 40개의 세계를 지나온 발걸음은 가벼웠고, 하늘에는 새들이 날고 있었다.'],['뜻밖의 배웅','길을 막던 몬스터들이 언덕까지 따라와 손을 흔들었다. 그들도 사실은 이 길을 지키던 수호자였는지도 모른다.'],['집으로',`주머니 속에는 모험 내내 모은 코인 ${coins}개가 짤랑거렸다. 모험가는 문을 열고 환하게 외쳤다. “다녀왔어!”`],['별이 된 이야기','그날 밤, 하늘에 새로운 별자리가 떠올랐다. 네모난 얼굴의 작은 모험가를 닮은 별들. 사람들은 그 별자리를 ‘원더 트레일’이라 불렀다.'],['THE END','40개의 스테이지, 4개의 세계, 그리고 끝까지 포기하지 않은 당신. 함께 걸어 줘서 고마워요. 모험은 언제든 다시 시작할 수 있어요!']];
function showEnding(){mode='ending';endPage=0;et=0;capScene=-1;}
function endRestart(){if(mode==='ending'&&et>=END_TOTAL+1){stage=0;coins=0;resetStage();start();}}
c.addEventListener('click',endRestart);
function drawEnding(){let a=et,p=0;while(p<5&&a>=END_D[p]){a-=END_D[p];p++;}endPage=p;
 drawScene(a);const rem=END_D[p]-a;if(p<5&&rem<.8){g.globalAlpha=clamp(1-rem/.8,0,1);g.fillStyle=p===0?'#fff':'#000';g.fillRect(0,0,W,H);g.globalAlpha=1;}}
function heroAt(x,y){const o={x:player.x,y:player.y,inv:player.inv,atk:player.atk},c=camera;player.x=x;player.y=y;player.inv=0;player.atk=0;camera=0;drawPlayer();player.x=o.x;player.y=o.y;player.inv=o.inv;player.atk=o.atk;camera=c;}
function endSky(a,b){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,a);gr.addColorStop(1,b);g.fillStyle=gr;g.fillRect(0,0,W,H);}
function endStars(T,n,h){for(let i=0;i<n;i++)pxRect((i*137)%W,(i*61)%h,2+i%2,2+i%2,Math.sin(T*2+i)>-.2?'#fff':'#ffffff55');}
function endHouse(x,y,lit){pxRect(x,y-70,120,70,'#e8c8a0');pxRect(x,y-70,120,6,'#c9a47a');tri(x-14,y-70,x+60,y-130,x+134,y-70,'#c4574f');pxRect(x+92,y-122,14,34,'#8a6a5a');pxRect(x+48,y-44,26,44,'#7a4a36');pxRect(x+58,y-22,4,4,'#ffd34d');pxRect(x+12,y-52,24,22,lit?'#ffe27a':'#9edff2');pxRect(x+23,y-52,2,22,'#7a4a36');pxRect(x+84,y-52,24,22,lit?'#ffe27a':'#9edff2');}
function endHills(c1,c2,y,T=0){[[c1,0,.004,36],[c2,1,.007,22]].forEach(([c,l,f,a])=>{g.fillStyle=c;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=10)g.lineTo(x,y+l*30+Math.sin(x*f+l*2)*a);g.lineTo(W,H);g.fill();});}
function endMon(x,y,fly,fur,T){const bob=Math.round(Math.sin(T*4+x)*3);y+=bob;if(fly){const wf=Math.floor(T*8)%2;pxRect(x+8,y+8,16,14,'#3c344c');pxRect(x+10,y+10,12,10,fur);pxRect(x+12,y+13,3,3,'#fff8df');pxRect(x+18,y+13,3,3,'#fff8df');pxRect(x-4,y+(wf?4:10),14,6,'#3c344c');pxRect(x+22,y+(wf?4:10),14,6,'#3c344c');}
 else{pxRect(x+5,y+7,22,19,'#3c344c');pxRect(x+9,y+2,14,9,'#3c344c');pxRect(x+7,y+8,20,16,fur);pxRect(x+10,y+12,4,5,'#fff8df');pxRect(x+21,y+12,4,5,'#fff8df');pxRect(x+12,y+14,2,3,'#332d43');pxRect(x+22,y+14,2,3,'#332d43');pxRect(x+14,y+21,5,2,'#d77d8a');pxRect(x+7,y+25,7,4,'#3c344c');pxRect(x+21,y+25,7,4,'#3c344c');const w=Math.floor(T*4+x)%2;pxRect(x+28,y+(w?0:6),4,10,'#3c344c');}
 const k=(T*.8+x*.01)%1;pxRect(x+12,y-14-k*14,3,3,'#ff7aa8');pxRect(x+16,y-14-k*14,3,3,'#ff7aa8');pxRect(x+13,y-11-k*14,5,2,'#ff7aa8');}
function fireworks(T){for(let b=0;b<9;b++){const age=(T-b*.8)%7;if(age<0||age>1.5)continue;const bx=120+(b*191)%720,by=90+(b*67)%140,col=['#ffe27a','#ff7aa8','#8affff','#b79bff','#9bff9b'][b%5];for(let a=0;a<16;a++){const an=a*Math.PI/8,r=age*95;pxRect(bx+Math.cos(an)*r,by+Math.sin(an)*r+age*age*40,4,4,col);}g.globalAlpha=1;}}
function drawScene(T){g.textAlign='left';
 if(endPage===0){endSky('#150f3a','#6a4bb0');endStars(T,70,330);const cx=800,cy=300;g.fillStyle='rgba(255,240,170,.14)';for(let i=0;i<6;i++){const a=i*1.05+T*.3;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*800,cy+Math.sin(a)*800);g.lineTo(cx+Math.cos(a+.22)*800,cy+Math.sin(a+.22)*800);g.fill();}
  for(let i=0;i<24;i++){const ft=T-i*.2;const off=ft>0?ft*ft*160:0;if(off<300){g.globalAlpha=Math.max(0,1-off/260);pxRect(i*40,400+off,38,140,'#2e2760');pxRect(i*40,400+off,38,8,'#a9a0ff');g.globalAlpha=1;}}
  for(let i=0;i<30;i++){const k=(T*.9+i*.13)%1;pxRect((i*83)%W,k*H,2,6+i%4*3,'#ffe27a88');}
  pxRect(cx-62,cy-102,124,204,'#59466f');pxRect(cx-52,cy-92,104,192,'#e8b96f');pxRect(cx-40,cy-80,80,180,'#fff6c8');pxRect(cx-24,cy-64,48,164,'#fff');
  const hx=Math.min(720,60+T*100);heroAt(hx,366-Math.abs(Math.sin(T*10))*5);
  const fl=clamp((T-6)*.9,0,1);if(fl>0){g.globalAlpha=fl;g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalAlpha=1;}}
 else if(endPage===1){endSky('#ff9f7a','#bfe9f0');endStars(T,30,150);const sy=400-Math.min(T*18,230);g.fillStyle='rgba(255,244,168,.25)';for(let i=0;i<8;i++){g.beginPath();g.moveTo(780,sy+30);const a=i*.4+T*.1+3.3;g.lineTo(780+Math.cos(a)*500,sy+30+Math.sin(a)*500);g.lineTo(780+Math.cos(a+.12)*500,sy+30+Math.sin(a+.12)*500);g.fill();}
  pxRect(750,sy,64,64,'#fff4a8');pxRect(742,sy+8,80,48,'#fff4a8');for(let i=0;i<6;i++){const x=wrap(i*210-T*14,W+200,100),y=70+(i%3)*45;pxRect(x+14,y,48,14,'#fffdf4cc');pxRect(x+5,y+7,68,12,'#fffdf4cc');}
  endHills('#8fd9a8','#63cda0',330);pxRect(0,430,W,110,'#65bd4e');pxRect(0,430,W,8,'#a5e65d');endHouse(690,430,true);
  for(let i=0;i<5;i++){const k=(T*.6+i*.2)%1;pxRect(784+Math.sin(k*6+i)*8,300-k*90,8+k*8,8+k*8,`rgba(255,255,255,${.7-k*.6})`);}
  for(let i=0;i<4;i++){const x=wrap(i*300+T*60,W+100,50),y=90+i*22+Math.sin(T*3+i)*8;pxRect(x,y,8,3,'#34435d');pxRect(x+8,y-3,8,3,'#34435d');}
  for(let i=0;i<6;i++){const x=(i*173+T*20)%W,y=380+Math.sin(T*2+i)*12;pxRect(x,y,4,4,'#ff8aa8');pxRect(x+4,y+2,4,4,'#ffd34d');}
  heroAt(Math.min(560,60+T*70),396-Math.abs(Math.sin(T*8))*3);}
 else if(endPage===2){endSky('#6cc7ee','#d6f4ff');endHills('#9be0b0','#7fd39a',320);pxRect(0,430,W,110,'#65bd4e');pxRect(0,430,W,8,'#a5e65d');for(let i=0;i<5;i++){const x=wrap(i*230+T*10,W+200,100);pxRect(x+14,70+i%2*40,48,14,'#fffdf4');pxRect(x+5,77+i%2*40,68,12,'#fffdf4');}
  heroAt(260,396);endMon(450,401,false,'#b4c5d8',T);endMon(540,401,false,'#a9e1bc',T+1);endMon(630,401,false,'#c4e9f5',T+2);endMon(720,401,false,'#c7b6f2',T+3);endMon(500,300,true,'#c7b6f2',T);endMon(640,270,true,'#a9e1bc',T+1);
  for(let i=0;i<20;i++)pxRect((i*97+T*30)%W,420+(i%4)*20,3,3,'#ffffff99');}
 else if(endPage===3){endSky('#4a3a7a','#f2a07a');endStars(T,30,220);endHills('#5b4a8a','#46397a',340);pxRect(0,440,W,100,'#4f9a4a');pxRect(0,440,W,8,'#7fc870');
  endHouse(500,440,true);g.fillStyle='rgba(255,226,122,.25)';g.beginPath();g.moveTo(548,440);g.lineTo(520,540);g.lineTo(620,540);g.lineTo(572,440);g.fill();
  for(let i=0;i<14;i++){const x=(i*131+Math.sin(T+i)*30)%W,y=360+(i*37)%90+Math.sin(T*2+i)*10;if(Math.sin(T*3+i)>-.3)pxRect(x,y,3,3,'#e8ff8a');}
  heroAt(Math.min(440,60+T*70),406);
  for(let i=0;i<Math.min(coins,15);i++){const r=Math.floor((Math.sqrt(8*i+1)-1)/2),c0=i-r*(r+1)/2,x=170+c0*14-r*7,y=470-r*12;pxRect(x,y,12,10,'#d98b24');pxRect(x+2,y-1,8,9,'#ffd34d');if(Math.sin(T*3+i)>.8)pxRect(x+4,y-8,3,3,'#fff');}
  g.fillStyle='#fffdf2';g.font='bold 13px Galmuri11,monospace';g.fillText(`✦ ${coins}`,150,500);}
 else{endSky(endPage===4?'#0d0a2e':'#080620',endPage===4?'#3a2f7a':'#2a2060');endStars(T,100,380);
  if(endPage===4){g.fillStyle='rgba(120,255,200,.07)';for(let i=0;i<3;i++){g.beginPath();g.moveTo(0,120+i*30);for(let x=0;x<=W;x+=20)g.lineTo(x,120+i*30+Math.sin(x*.01+T*.6+i)*24);g.lineTo(W,200+i*30);g.lineTo(0,200+i*30);g.fill();}
   const P=[[400,110],[480,110],[560,110],[400,190],[560,190],[400,270],[480,270],[560,270],[440,160],[520,160],[460,225],[500,225]];
   g.strokeStyle='#ffe27a88';g.lineWidth=2;[[0,1],[1,2],[2,4],[4,7],[7,6],[6,5],[5,3],[3,0],[8,9],[10,11]].forEach(([a,b])=>{if(T>Math.max(a,b)*.3+.3){g.beginPath();g.moveTo(P[a][0],P[a][1]);g.lineTo(P[b][0],P[b][1]);g.stroke();}});
   P.forEach((q,i)=>{if(T>i*.3){const s=4+Math.sin(T*4+i)*1.5;pxRect(q[0]-s/2,q[1]-s/2,s,s,'#fff4b0');pxRect(q[0]-1,q[1]-s,2,s*2,'#ffe27a');}});
   const u=(T%4)/4;pxRect(W*(1-u),40+u*160,28,3,'#fff');pxRect(W*(1-u)+28,40+u*160-2,14,2,'#ffffff66');}
  else{fireworks(T);g.textAlign='center';const a=clamp((T-.5)/1.2,0,1);g.globalAlpha=a;g.fillStyle='#ffe27a';g.font='bold 44px Galmuri11,monospace';g.fillText('WONDER TRAIL',W/2,100);g.font='bold 14px Galmuri11,monospace';g.fillStyle='#fffdf2';g.globalAlpha=clamp((T-1.8)/1,0,1);g.fillText('ALL 40 STAGES CLEARED',W/2,135);g.globalAlpha=clamp((T-2.6)/1,0,1);g.fillText(`COINS ✦ ${coins}`,W/2,160);g.globalAlpha=clamp((T-3.4)/1,0,1);g.fillText('THANK YOU FOR PLAYING',W/2,185);g.globalAlpha=1;g.textAlign='left';}
  endHills('#1d1850','#141040',400);pxRect(0,470,W,70,'#141040');endHouse(120,470,true);heroAt(endPage===5?W/2-14:300,endPage===5?436:436);}
 const fo=Math.max(0,1-T*1.4);if(fo>0){g.globalAlpha=fo;g.fillStyle=endPage===1?'#fff':'#000';g.fillRect(0,0,W,H);g.globalAlpha=1;}}
const STEP=1/60;let accT=0;
function loop(t){let rdt=Math.min(.1,(t-last)/1000||0);last=t;if(saveToast>0)saveToast-=rdt;accT=Math.min(accT+rdt*(dev.slow?.5:1),.1);if(dev.on&&mode!=='ending')$('devInfo').textContent=`${defs[stage].name} | x ${Math.round(player.x)}/${defs[stage].length} | 장애물 ${haz.length} · 몬스터 ${enemies.filter(e=>e.alive).length} · 코인 ${coins}`;
 /* 고정 60fps 물리 스텝: 120/144Hz 모니터에서도 게임 속도가 동일하게 유지됨 */
 while(accT>=STEP){update(STEP);if(mode==='ending')et+=STEP;if(mode==='play'){fade=Math.max(0,fade-STEP*(defs[stage].n===0?.9:1.6));if(banner)banner.t-=STEP;}accT-=STEP;}
 render();requestAnimationFrame(loop);}
const SAVE_KEY='wondertrail_save_v1';
function saveGame(toast,over={}){if(dev.on||mode==='menu')return false;try{if(over.done)saveDone=true;localStorage.setItem(SAVE_KEY,JSON.stringify({v:1,stage:over.stage??stage,cp:over.cp??checkpointIndex,coins,maxStage,done:saveDone,shop:shopOwned,equipped,accessory,t:Date.now()}));if(toast)saveToast=1.8;return true;}catch(e){return false;}}
function loadGame(){try{const d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!d||d.v!==1)return null;d.stage=clamp(d.stage|0,0,39);d.cp=Math.max(0,d.cp|0);d.coins=Math.max(0,d.coins|0);d.maxStage=clamp(d.maxStage|0,0,39);return d;}catch(e){return null;}}
function onClear(){maxStage=Math.max(maxStage,Math.min(39,stage+1));saveGame(true,stage===39?{stage:39,cp:0,done:true}:{stage:stage+1,cp:0});}
function chapterLabel(i){return `CH.${(i/10|0)+1} ${chapters[i/10|0].title}`;}
function start(){mode='play';['start','pause','clear','shop'].forEach(id=>$(id).classList.add('hidden'));saveGame();}
$('startBtn').onclick=()=>{if(loadGame()&&!confirm('저장된 진행 상황이 사라집니다. 처음부터 새로 시작할까요?'))return;try{localStorage.removeItem(SAVE_KEY);}catch(e){}shopOwned={mint:false,star:false,shield:false};equipped='default';accessory=false;maxStage=0;saveDone=false;stage=0;coins=0;resetStage();start();};
$('continueBtn').onclick=()=>{const sv=loadGame();if(!sv)return;stage=sv.stage;coins=sv.coins;resetStage();if(sv.cp>0&&sv.cp<=checkpointSpots.length){checkpointIndex=sv.cp;const c=checkpointSpots[sv.cp-1];checkpoint={x:c.x-17,y:c.y};respawn();player.inv=0;}updateHud();start();};
$('goStage').onclick=()=>{const sv=loadGame();stage=+$('stageSel').value;coins=sv?sv.coins:coins;resetStage();updateHud();start();};
$('saveBtn').onclick=()=>{const ok=saveGame(true);$('saveMsg').textContent=ok?`저장 완료 · ${new Date().toLocaleTimeString('ko-KR')}`:'이 브라우저에서는 저장할 수 없어요';};
{const sv=loadGame();if(sv){Object.assign(shopOwned,sv.shop||{});equipped=sv.equipped||'default';accessory=!!sv.accessory;coins=sv.coins;maxStage=sv.maxStage;saveDone=!!sv.done;
 $('continueBtn').textContent=`이어하기 · STAGE ${sv.stage+1}${sv.cp?` (체크포인트 ${sv.cp})`:''}`;$('continueBtn').classList.remove('hidden');$('startBtn').textContent='처음부터 새로 시작';$('startBtn').classList.add('alt');$('saveInfo').textContent=`${chapterLabel(sv.stage)} · 코인 ${sv.coins}${sv.done?' · 엔딩 달성 ★':''}`;
 if(maxStage>0||sv.stage>0){const top=Math.max(maxStage,sv.stage);for(let i=0;i<=top;i++){const o=document.createElement('option');o.value=i;o.textContent=`${i+1}. ${chapterLabel(i)} ${i%10+1}/10`;$('stageSel').appendChild(o);}$('stageSel').value=sv.stage;$('stageRow').classList.remove('hidden');}}}
addEventListener('beforeunload',()=>saveGame());$('resumeBtn').onclick=start;$('pauseBtn').onclick=()=>{if(mode==='play'){mode='pause';$('pause').classList.remove('hidden');}};$('nextBtn').onclick=()=>{if(stage===39){stage=0;coins=0;}else{stage++;}resetStage();start();};$('soundBtn').onclick=toggleMusic;
$('shopBtn').onclick=()=>{if(mode==='play'||mode==='pause'){mode='shop';$('shop').classList.remove('hidden');renderShop();}};
$('shopClose').onclick=()=>{$('shop').classList.add('hidden');mode='play';};
function renderShop(){ $('shopCoins').textContent=coins; document.querySelectorAll('[data-buy]').forEach(b=>{const id=b.dataset.buy,owned=!!shopOwned[id];b.textContent=owned?(id==='mint'?'보유 · 장착':'보유 완료'):({mint:'구매 · 35 코인',star:'구매 · 20 코인',shield:'구매 · 60 코인'}[id]);b.disabled=owned||coins<({mint:35,star:20,shield:60}[id]);});$('equipMint').textContent=equipped==='mint'?'민트 캐릭터 장착 중':'민트 캐릭터 장착';$('equipStar').textContent=accessory?'별 장신구 장착 중':'별 장신구 장착';}
document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{const id=b.dataset.buy,cost={mint:35,star:20,shield:60}[id];if(!shopOwned[id]&&coins>=cost){coins-=cost;shopOwned[id]=true;if(id==='mint')equipped='mint';if(id==='star')accessory=true;updateHud();renderShop();sfx(1175,.16);saveGame(true);}});$('equipMint').onclick=()=>{if(shopOwned.mint){equipped='mint';renderShop();saveGame(true);}};$('equipStar').onclick=()=>{if(shopOwned.star){accessory=true;renderShop();saveGame(true);}};

(function(){const pw=$('devPw'),pn=$('devPanel'),sel=$('devStage');
 for(let i=0;i<40;i++){const o=document.createElement('option');o.value=i;o.textContent=`${i+1}. ${chapters[i/10|0].title} ${i%10+1}/10`;sel.appendChild(o);}
 const veils=()=>['start','pause','clear','shop'].forEach(id=>$(id).classList.add('hidden'));
 const bl=()=>{if(document.activeElement)document.activeElement.blur();};
 const go=n=>{stage=n;resetStage();veils();mode='play';};
 const turn=on=>{dev.on=on;pn.classList.toggle('hidden',!on);pw.classList.toggle('hidden',on);if(!on){dev.god=dev.box=dev.slow=false;['devGod','devBox','devSlow'].forEach(id=>$(id).checked=false);}};
 pw.addEventListener('input',()=>{if(pw.value==='qazz'){pw.value='';turn(true);bl();}});
 $('devOff').onclick=()=>{turn(false);bl();};
 $('devGo').onclick=()=>{go(+sel.value);bl();};
 $('devPrev').onclick=()=>{go(Math.max(0,stage-1));sel.value=stage;bl();};
 $('devNext').onclick=()=>{go(Math.min(39,stage+1));sel.value=stage;bl();};
 $('devGoal').onclick=()=>{if(mode!=='play')return;player.x=goal-110;player.y=goalFloorY-player.h;player.vx=player.vy=0;camera=clamp(player.x-W*.34,0,defs[stage].length-W);bl();};
 $('devCp').onclick=()=>{if(mode!=='play'||checkpointIndex>=checkpointSpots.length)return;const c=checkpointSpots[checkpointIndex];player.x=c.x;player.y=c.y-player.h-2;player.vx=player.vy=0;camera=clamp(player.x-W*.34,0,defs[stage].length-W);bl();};
 $('devBoss').onclick=()=>{
  if(mode!=='play'||stage%10!==9)return;
  player.x=Math.max(0,bossStartX-62);player.y=bossStartY-player.h;
  player.vx=player.vy=0;player.inv=1.2;player.on=false;
  camera=clamp(player.x-W*.34,0,defs[stage].length-W);bl();
};
 $('devCoin').onclick=()=>{coins+=100;$('coins').textContent=coins;bl();};
 $('devEnd0').onclick=()=>{stage=39;resetStage();veils();showEnding();bl();};
 $('devGod').onchange=e=>{dev.god=e.target.checked;bl();};$('devBox').onchange=e=>{dev.box=e.target.checked;bl();};$('devSlow').onchange=e=>{dev.slow=e.target.checked;bl();};
})();
addEventListener('keydown',e=>{if(/^(INPUT|SELECT)$/.test(e.target.tagName))return;if(mode==='ending'){endRestart();return;}if(['ArrowLeft','ArrowRight','ArrowUp','Space'].includes(e.code))e.preventDefault();keys[e.code]=true;if(e.code==='KeyP'&&mode==='play')$('pauseBtn').click();});addEventListener('keyup',e=>keys[e.code]=false);resetStage();requestAnimationFrame(loop);
})();
