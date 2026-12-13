(()=>{
'use strict';
const {S,UI,CT,SN,DOORS,FRAMES,SOUNDS,EXIT_SEQ,AD_MS,DEMOS,PATCHES,UTILS,TL,BONUS_ADS,VOLUME,MSG}=DATA;
const px=v=>v*S+'px';
const wrap=document.getElementById('wrap');
const need=new Set();
const wait=ms=>new Promise(r=>setTimeout(r,ms));

const snd={};
let bgm=null,bgmOn=false,bgmHold=false;
function sfx(n){const a=snd[n];if(!a)return;const c=a.cloneNode();c.volume=VOLUME.sfx;c.play().catch(()=>{});}
function startBgm(){if(bgmOn||bgmHold||!bgm)return;bgmOn=true;bgm.play().catch(()=>{bgmOn=false;});}
addEventListener('pointerdown',startBgm,{passive:true});
addEventListener('keydown',startBgm);

const st={busy:false,adNext:null,demoSel:null,demoIdx:-1,view:'none'};
const scr={};
const panes={};
let demoView=null;
function show(id){for(const k in scr)scr[k].classList.toggle('on',k===id);}
function img(parent,src,x,y,w,h){
 const e=document.createElement('img');e.alt='';e.draggable=false;
 if(src){e.src=src;need.add(src);}
 e.style.left=px(x);e.style.top=px(y);if(w!=null){e.style.width=px(w);e.style.height=px(h);}
 parent.appendChild(e);return e;
}
function frames(e){
 e.classList.remove('hid');
 return (async()=>{for(const f of FRAMES){e.src=UI+f;await wait(75);}e.classList.add('hid');})();
}
function hs(parent,x,y,w,h,label,run,at){
 const b=document.createElement('button');b.type='button';b.className='hs';b.setAttribute('aria-label',label);
 b.style.left=px(x);b.style.top=px(y);b.style.width=px(w);b.style.height=px(h);
 let fr=null;
 if(at){fr=img(parent,UI+FRAMES[0],at[0],at[1],60,60);fr.classList.add('hid');}
 parent.appendChild(b);
 b.addEventListener('click',async()=>{
  if(st.busy)return;
  if(fr){st.busy=true;sfx('lhit');await frames(fr);st.busy=false;}
  run();
 });
 return b;
}
const crate=(p,x,y,label,run)=>hs(p,x-12,y-4,84,88,label,run,[x,y]);
function pane(s,id,x,y,w,h){const e=img(s,null,x,y,w,h);e.classList.add('hid');e._r=[x,y,w,h];panes[id]=e;return e;}
function setPane(id,src){const e=panes[id];if(src){e.src=src;e.classList.remove('hid');}else e.classList.add('hid');if(e._bt)e._bt.classList.toggle('hid',!src);}
function backPane(s,id){
 const e=panes[id],r=e._r;s.appendChild(e);
 e._bt=hs(s,r[0],r[1],r[2],r[3],'Вернуться к списку',()=>setPane(id,null));e._bt.classList.add('hid');
}
function mkScreen(id,bg){
 const s=document.createElement('div');s.className='scr';s.dataset.id=id;wrap.appendChild(s);scr[id]=s;
 if(bg)img(s,UI+bg[0],bg[1],bg[2],bg[3],bg[4]);
 return s;
}

const doorEls=DOORS.map(d=>{
 const e=document.createElement('img');e.src=UI+d.f;e.alt='';need.add(UI+d.f);
 e.style.left=px(d.x);e.style.top='0px';e.style.width=px(d.w);e.style.height=px(600);return e;
});
const doors=document.createElement('div');doors.id='doors';
const tx=v=>'translateX('+v*S+'px)';
function doorsReset(closed){
 DOORS.forEach((d,i)=>{const e=doorEls[i];e.style.transform=closed?'none':tx(d.to-d.x);e.style.visibility=closed?'visible':'hidden';});
}
function stage(g,dir,dur){
 return Promise.all(DOORS.map((d,i)=>{
  if(d.g!==g)return null;
  const e=doorEls[i],a=tx(dir>0?0:d.to-d.x),b=tx(dir>0?d.to-d.x:0);
  e.style.visibility='visible';e.style.transform=a;
  const end=()=>{e.style.transform=b;e.style.visibility=dir>0?'hidden':'visible';};
  if(!e.animate)return wait(dur).then(end);
  const an=e.animate([{transform:a},{transform:b}],{duration:dur,easing:'linear',fill:'forwards'});
  return an.finished.then(()=>{end();an.cancel();},end);
 }));
}
async function runDoors(tl){
 const t0=performance.now();
 tl.snd.forEach(([n,t])=>setTimeout(()=>sfx(n),t*1000));
 for(const m of tl.mot){
  const w=t0+m.at*1000-performance.now();if(w>0)await wait(w);
  await stage(m.g,m.dir,m.dur*1000);
 }
}
function resetSections(){
 for(const k in panes)setPane(k,null);
 st.demoSel=null;st.demoIdx=-1;if(demoView)demoView('none');
}
function holdBgm(){bgmHold=true;if(bgm){bgm.pause();bgmOn=false;}}
function releaseBgm(){bgmHold=false;startBgm();}
async function openSection(id){
 st.busy=true;resetSections();
 doorsReset(true);doors.classList.add('on');show(id);
 await runDoors(TL.open);
 doors.classList.remove('on');st.busy=false;
 if(id==='i76')holdBgm();
}
async function closeToMenu(){
 st.busy=true;releaseBgm();
 doorsReset(false);doors.classList.add('on');
 await runDoors(TL.close);
 resetSections();show('menu');
 doors.classList.remove('on');st.busy=false;
}

function build(){
 let s=mkScreen('menu',['gates.jpg',0,0,800,600]);
 crate(s,47,160,'Игры',()=>openSection('demos'));
 crate(s,47,267,'Патчи',()=>openSection('patches'));
 crate(s,47,374,'Утилиты',()=>openSection('utils'));
 crate(s,47,481,'Бонус',()=>openSection('i76'));
 crate(s,695,374,'Выход',exitOpen);

 s=mkScreen('demos',['demos.jpg',0,0,800,600]);
 pane(s,'demos',280,143,357,375);
 const thumbs=[],GX=[306,468],GY=[165,278,392];
 for(let i=0;i<6;i++){
  const im=img(s,null,GX[i%2],GY[i>>1],150,107);im.classList.add('hid');
  const bt=hs(s,GX[i%2],GY[i>>1],150,107,'Скриншот '+(i+1),()=>demoView('full',i));bt.classList.add('hid');
  thumbs.push({im,bt});
 }
 const full=img(s,null,306,165,311,232);full.classList.add('hid');
 const fullBt=hs(s,306,165,311,232,'Вернуться к списку скриншотов',()=>demoView('grid'));fullBt.classList.add('hid');
 const shot=(d,i)=>CT+d[3]+(i+1)+'.webp';
 demoView=(mode,i)=>{
  const d=DEMOS[st.demoIdx];st.view=mode;
  if(mode==='text'&&d)setPane('demos',CT+d[0]+'.jpg');else setPane('demos',null);
  thumbs.forEach((t,k)=>{
   const on=mode==='grid'&&d&&k<d[4];
   t.im.classList.toggle('hid',!on);t.bt.classList.toggle('hid',!on);
   if(on)t.im.src=shot(d,k);
  });
  const fo=mode==='full'&&d;
  full.classList.toggle('hid',!fo);fullBt.classList.toggle('hid',!fo);
  if(fo)full.src=shot(d,i);
 };
 let y=160;
 DEMOS.forEach((d,idx)=>{
  const h=13*d[1];
  hs(s,84,y,134,h,d[2],()=>{
   st.demoSel=d[0];st.demoIdx=idx;demoView('none');
   if(d[5])showAd(d[5],()=>{show('demos');demoView('text');});else demoView('text');
  });
  need.add(CT+d[0]+'.jpg');
  for(let k=1;k<=d[4];k++)need.add(CT+d[3]+k+'.webp');
  if(d[5])need.add(UI+d[5]);
  y+=h;
 });
 crate(s,696,127,'Текст / картинки',()=>{
  if(!st.demoSel)return;
  demoView(st.view==='text'?'grid':'text');
 });
 crate(s,696,232,'Установить',installMsg);
 crate(s,696,323,'Закрыть',closeToMenu);

 s=mkScreen('patches',['patches.jpg',-6,-4,812,609]);
 pane(s,'patches',205,142,376,363);
 PATCHES.forEach((p,i)=>{
  hs(s,209,147+22*i,366,22,p[1],()=>setPane('patches',CT+p[0]+'.jpg'));need.add(CT+p[0]+'.jpg');
 });
 backPane(s,'patches');
 crate(s,696,189,'Установить',installMsg);
 crate(s,696,280,'Закрыть',closeToMenu);

 s=mkScreen('utils',['utils.jpg',0,0,800,600]);
 pane(s,'utils',210,141,376,366);
 UTILS.forEach(u=>{
  hs(s,225,u[1],340,u[2],u[3],()=>setPane('utils',CT+u[0]+'.jpg'));need.add(CT+u[0]+'.jpg');
 });
 backPane(s,'utils');
 crate(s,703,196,'Установить',installMsg);
 crate(s,703,287,'Закрыть',closeToMenu);

 s=mkScreen('i76',['iterstate_screen.webp',0,0,800,600]);
 hs(s,414,8,86,28,'Activision',()=>showAd(BONUS_ADS.i76,()=>show('i76')));
 hs(s,672,542,110,48,'Outlaws',()=>show('outlaws'));
 hs(s,218,520,82,72,'Закрыть',()=>{sfx('lhit');closeToMenu();});
 hs(s,322,500,90,92,'Играть все треки',playMsg);

 s=mkScreen('outlaws',['outlaws_screen.webp',0,0,800,600]);
 hs(s,654,26,108,54,'Interstate \u201976',()=>show('i76'));
 hs(s,20,372,84,94,'LucasArts',()=>showAd(BONUS_ADS.outlaws,()=>show('outlaws')));
 hs(s,590,520,76,68,'Закрыть',()=>{sfx('lhit');closeToMenu();});
 hs(s,688,492,80,96,'Играть все треки',playMsg);

 s=mkScreen('ad',null);
 adImg=img(s,null,0,0,800,600);
 hs(s,0,0,800,600,'Закрыть',finishAd);
 clockEl=document.createElementNS(NS,'svg');
 clockEl.setAttribute('viewBox','0 0 32 32');
 clockEl.style.cssText='position:absolute;left:'+px(5)+';top:'+px(543)+';width:'+px(32)+';height:'+px(32)+';pointer-events:none;shape-rendering:crispEdges';
 clockEl.innerHTML='<circle cx="16" cy="17" r="13" fill="#000"/><path fill="#fff"/>';
 clockPath=clockEl.lastChild;s.appendChild(clockEl);

 wrap.appendChild(doors);
 msgEl=document.createElement('div');msgEl.id='msg';msgEl.appendChild(document.createElement('p'));wrap.appendChild(msgEl);
 msgEl.addEventListener('click',hideMsg);
 doorEls.forEach(e=>doors.appendChild(e));doorsReset(true);
}
const NS='http://www.w3.org/2000/svg';
let adImg,clockEl,clockPath,msgEl,adRaf=0,msgT=0;
function wedge(p){
 const r=11,cx=16,cy=17,th=p*2*Math.PI;
 if(p<=0)return '';
 if(p>=1)return 'M'+(cx-r)+' '+cy+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0z';
 return 'M'+cx+' '+cy+'L'+cx+' '+(cy-r)+'A'+r+' '+r+' 0 '+(th>Math.PI?1:0)+' 0 '+(cx-r*Math.sin(th)).toFixed(2)+' '+(cy-r*Math.cos(th)).toFixed(2)+'Z';
}
function clearAd(){cancelAnimationFrame(adRaf);adRaf=0;}
function finishAd(){clearAd();const f=st.adNext;st.adNext=null;if(f)f();}
function armAd(){
 clearAd();const t0=performance.now();clockPath.setAttribute('d','');
 const tick=now=>{
  const p=Math.min(1,(now-t0)/AD_MS);clockPath.setAttribute('d',wedge(p));
  if(p>=1)finishAd();else adRaf=requestAnimationFrame(tick);
 };
 adRaf=requestAnimationFrame(tick);
}
function setAd(file,next,clock){adImg.src=UI+file;need.add(UI+file);st.adNext=next;clockEl.style.display=clock===false?'none':'';}
function showAd(file,next,clock){setAd(file,next,clock);show('ad');armAd();}
function exitStep(i){
 if(i>=EXIT_SEQ.length){closeToMenu();return;}
 showAd(EXIT_SEQ[i],()=>exitStep(i+1),i<EXIT_SEQ.length-1);
}
async function exitOpen(){
 setAd(EXIT_SEQ[0],()=>exitStep(1),true);
 await openSection('ad');
 armAd();
}
function hideMsg(){clearTimeout(msgT);msgEl.classList.remove('on');}
function showMsg(text,ms){
 clearTimeout(msgT);msgEl.firstChild.textContent=text;msgEl.classList.add('on');
 msgT=setTimeout(hideMsg,ms);
}
const installMsg=()=>showMsg(...MSG.install);
const playMsg=()=>{sfx('lhit');showMsg(...MSG.play);};

function fit(){
 const s=Math.min(innerWidth/1600,innerHeight/1200);
 wrap.style.transform='translate('+(-800*s)+'px,'+(-600*s)+'px) scale('+s+')';
}
addEventListener('resize',fit);

function preload(){
 const bar=document.querySelector('#bar i');
 const urls=[...need];
 [...EXIT_SEQ,...Object.values(BONUS_ADS),...FRAMES].forEach(f=>urls.push(UI+f));
 const all=[...new Set(urls)];
 const total=all.length+SOUNDS.length;let n=0;
 const tick=()=>{n++;bar.style.width=(100*n/total)+'%';};
 const jobs=all.map(u=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>{tick();r();};i.src=u;}));
 SOUNDS.forEach(k=>{
  const a=new Audio();a.preload='auto';
  jobs.push(new Promise(r=>{
   let done=false;const fin=()=>{if(done)return;done=true;tick();r();};
   a.addEventListener('canplaythrough',fin,{once:true});a.addEventListener('error',fin,{once:true});
   setTimeout(fin,8000);a.src=SN+k+'.wav';a.load();
  }));
  snd[k]=a;
 });
 bgm=snd.bkg;bgm.loop=true;bgm.volume=VOLUME.bgm;
 if(document.fonts&&document.fonts.load)jobs.push(Promise.race([document.fonts.load('24px "Press Start 2P"','Все файлы доступны').catch(()=>{}),wait(4000)]));
 return Promise.all(jobs);
}

build();fit();
preload().then(()=>{
 show('menu');
 wrap.classList.add('ready');
 document.getElementById('loader').remove();
});
})();
