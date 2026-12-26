'use strict';
/* Энциклопедия 3500 игр — этап A2: меню, список, карточка, предварительно компания.
   Координаты в родных пикселях 640×480; масштабирование — transform: scale() (целевой вид 2,5× = 1600×1200). */
const stage=document.getElementById('stage'),scene=document.getElementById('scene');
const full=document.getElementById('full'),fimg=full.querySelector('.fimg');
const INCLUDE_DEV_IN_COMPANY_LIST=true;   // ❓ учитывается ли разработчик в списке игр компании (§8-7)
const MAX_VIDEO_ROWS=3;                    // 🟡 максимум 3 видеорежима (§3.3)
let SCALE=1;

function fit(){SCALE=Math.min(innerWidth/640,innerHeight/480);
  stage.style.transform='scale('+SCALE+')';
  stage.style.left=(innerWidth-640*SCALE)/2+'px';stage.style.top=(innerHeight-480*SCALE)/2+'px';buildCursorsSoon();}

/* ---------- курсоры (масштабируются вместе со сценой) ---------- */
const CURS=[['arrow','cursor_default_arrow_green.webp',0,0],['hand','cursor_hand_point.webp',5,0],['camera','cursor_camera.webp',15,15],['bar','bar_orange.webp',4,9],['open','cursor_hand_open.webp',9,8]];
const curImgs={};let curT;
function buildCursorsSoon(){clearTimeout(curT);curT=setTimeout(buildCursors,150);}
async function buildCursors(){
  const k=Math.max(1,Math.min(SCALE,128/22));
  for(const [name,file,hx,hy] of CURS){
    if(!curImgs[name]){curImgs[name]=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='assets/'+file;});}
    const im=curImgs[name];if(!im)continue;
    const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
    const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(im,0,0,c.width,c.height);
    document.documentElement.style.setProperty('--cur-'+name,`url(${c.toDataURL()}) ${Math.round(hx*k)} ${Math.round(hy*k)}, ${name==='hand'?'pointer':'default'}`);
  }
}
addEventListener('resize',fit);fit();

/* ---------- данные ---------- */
async function gz(name){
  const r=await fetch('data/'+name+'.json.gz');
  if(!r.ok)throw new Error('Не загрузился data/'+name+'.json.gz ('+r.status+')');
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
}
let CORE,GAMES,COMP,COMP_BY_SLUG,BY_SLUG,SHOTS=null;
const descCache={};
async function getDesc(i){const k=(i/100)|0;
  if(!descCache[k])descCache[k]=gz('d'+String(k).padStart(2,'0'));
  return (await descCache[k])[i%100];}
async function getShots(){if(!SHOTS)SHOTS=gz('shots').catch(()=>[]);return SHOTS;}
async function loadBase(){
  const [core,comp]=await Promise.all([gz('core'),gz('companies')]);
  CORE=core;COMP=comp;
  GAMES=core.g.map((r,i)=>({i,name:r[0],slug:r[1],pub:r[2],dev:r[3],year:r[4]+1980,gm:r[5],cpu:r[6],ram:r[7],os:r[8],vm:r[9],sm:r[10],cm:r[11],z:r[12]|0}));
  BY_SLUG=new Map(GAMES.map(g=>[g.slug,g]));ORD=GAMES.map((g,i)=>i);reindex();
  COMP_BY_SLUG=new Map(comp.map(c=>[c.slug,c]));
  getCens();
}
const cname=i=>i<0?'':CORE.c[i];
const cslug=i=>i<0?null:CORE.cp[i];
const compText=g=>compParts(g).map(cname).join(' / ');
function compParts(g){const a=[];if(g.pub>=0)a.push(g.pub);if(g.dev>=0&&g.dev!==g.pub)a.push(g.dev);return a;}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hlWrap=(t,st,len)=>esc(t.slice(0,st))+'<span class="hl">'+esc(t.slice(st,st+len))+'</span>'+esc(t.slice(st+len));
function compHTML(g,link,hl){return compParts(g).map((i,k)=>{const s=cslug(i);
  const txt=hl&&hl.k===k?hlWrap(cname(i),hl.st,hl.len):esc(cname(i));
  return s&&link?`<span class="blue" data-co="${s}">${txt}</span>`:txt;}).join(' / ');}

/* ---------- справочники ---------- */
const GENRE=['3D','Action','Addition','Adventure','Arcade','Board game','Card game','Casino','Child game','Educational','Fighting','Jump & Run','Logic','Management','Online','Racing','RPG','RTS','Sex','Simulation','Sport','Scroll-shooter','Strategy','Wargame'];
const CPU=['286','386','486','Pentium','Pentium MMX'],OSN=['DOS','Win 3.1','Win 95','OS/2','DOS + Win 95'];
const SND=['Sound Blaster AWE32','Sound Blaster 8/PRO/16','General MIDI','Gravis UltraSound','AdLib','PC Speaker'];
const VID=['CGA','EGA','VGA','VGA (hi-res)','VGA (X-mode)','SVGA','SVGA (16/24 bit)','3D ускоритель'];
const BADGE={0:['DOS'],1:['WIN31'],2:['WIN95'],3:['OS2'],4:['DOS','WIN95']};
const genreList=g=>GENRE.filter((n,b)=>g.gm>>b&1);
const videoList=g=>{const a=[];for(let b=7;b>=0;b--)if(g.vm>>b&1)a.push(VID[b]);return a.slice(0,MAX_VIDEO_ROWS);};
const soundList=g=>{const a=[];SND.forEach((n,b)=>{if(g.sm>>b&1)a.push(n)});if(g.sm&64)a.push('Поддерживаемые Windows');return a;};

/* ---------- состояние сессии ---------- */
const S={b1:0,b2:0,b3:0};                      // случайные фоны; сбрасываются при выходе в главное меню
const rnd=n=>(Math.random()*n)|0;
function bgFile(k){
  if(OPT.noAuto){if(k===1){S.b1=1;return '1st_01.webp';}if(k===2){S.cur2='2nd_01.webp';return S.cur2;}if(k===3)return '3rd_01.webp';}
  if(k===1){if(!S.b1)S.b1=1+rnd(5);return '1st_0'+S.b1+'.webp';}   // основной раздел: один фон до выхода в главное меню
  if(k===2){let f=S.hold;S.hold=null;if(!f)f='2nd_0'+(1+rnd(5))+'.webp';S.cur2=f;return f;}   // карточка игры: новый случайный при каждом открытии (при листании скроллом фон сохраняется)
  if(k===3)return '3rd_0'+(1+rnd(5))+'.webp';                       // текстовый раздел (этап C)
  if(k===4)return '4th_00.webp';                                    // карточка компании
  return '5st_00.webp';                                             // Z-FILEZ (этап C)
}
const L={top:0,sel:0,col:0};
/* порядок игр (сортировка) и результат поиска */
let ORD=[],POS=[],SORT=0,HL=null,ACTIVE_TAB=null,CTX=null;
const FILT0=()=>({company:null,name:'',years:[],cpu:[],ram:[],os:[],video:[],genre:[],desc:[]});
let FILT=FILT0();
const clone=o=>JSON.parse(JSON.stringify(o));
function filterMatch(g,F){
  if(F.company&&![g.pub,g.dev].some(i=>i>=0&&cname(i)===F.company))return false;
  if(F.name&&!norm(g.name).includes(norm(F.name)))return false;
  if(F.years.length&&!F.years.includes(g.year%100))return false;
  if(F.cpu.length&&!F.cpu.includes(g.cpu))return false;
  if(F.ram.length&&!F.ram.includes(g.ram))return false;
  if(F.os.length&&!F.os.some(k=>g.os===k||(g.os===4&&(k===0||k===2))))return false;
  if(F.video.length&&!F.video.some(b=>g.vm>>b&1))return false;
  if(F.genre.length&&!F.genre.some(b=>g.gm>>b&1))return false;
  if(F.desc.length&&!F.desc.some(b=>g.z>>b&1))return false;
  return true;
}
function reindex(){POS=new Array(GAMES.length).fill(-1);ORD.forEach((gi,p)=>POS[gi]=p);}
function rebuildOrder(){
  const key=[g=>0,g=>compText(g).toLowerCase(),g=>g.year,g=>g.cpu*1000+g.ram,g=>g.os][SORT];
  const all=GAMES.map((g,i)=>i).sort((a,b)=>{const ka=key(GAMES[a]),kb=key(GAMES[b]);return ka<kb?-1:ka>kb?1:a-b;});
  ORD=all.filter(i=>filterMatch(GAMES[i],FILT));reindex();
}
function sortGames(mode){SORT=mode;rebuildOrder();}
/* настройки (сохраняются в localStorage) */
const OPT_DEF={tracks:[1,1,1,1,1,1,1,1,1,1],rnd:1,noMusic:0,noSound:0,boss:[1,1,1],slideRnd:1,noAuto:0};
let OPT=JSON.parse(JSON.stringify(OPT_DEF));
try{const o=JSON.parse(localStorage.getItem('ge3500.opts')||'null');if(o)OPT=Object.assign(OPT,o);}catch(e){}
const saveOpt=()=>{try{localStorage.setItem('ge3500.opts',JSON.stringify(OPT));}catch(e){}};
const SRCH={names:1,comp:1,desc:0,q:''};
const ROWS=18,Y0=94,RH=18;
const COLNAME=['Компания','Жанр игры','Система','Требования'];

/* ---------- примитивы интерфейса ---------- */
function el(tag,cls,html,css){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null&&html!=='')e.innerHTML=html;if(css)Object.assign(e.style,css);return e;}
const px=o=>{const r={};for(const k in o)r[k]=typeof o[k]==='number'?o[k]+'px':o[k];return r;};
/* смена экрана без мерцания: старый экран остаётся на виду (ghost), пока фон нового не загружен и не декодирован; затем подмена за один кадр */
const BGC=new Map();
function bgReady(f){if(!BGC.has(f)){const i=new Image();i.src='assets/'+f;BGC.set(f,(i.decode?i.decode():new Promise(r=>{i.onload=r;i.onerror=r;})).catch(()=>{}).then(()=>i));}return BGC.get(f);}
const ghost=el('div','','',{position:'absolute',left:0,top:0,width:'640px',height:'480px',overflow:'hidden',pointerEvents:'none'});ghost.id='ghost';stage.insertBefore(ghost,scene);
let CLR=0;const dropGhost=()=>{ghost.innerHTML='';scene.style.visibility='';};
function bg(file){const d=el('div','bg');d.style.backgroundImage=`url(assets/${file})`;scene.appendChild(d);
  const k=CLR;bgReady(file).then(()=>{if(k===CLR)dropGhost();});setTimeout(()=>{if(k===CLR)dropGhost();},2500);return d;}
setTimeout(()=>{['1st_01','1st_02','1st_03','1st_04','1st_05','2nd_01','2nd_02','2nd_03','2nd_04','2nd_05','3rd_01','3rd_02','3rd_03','3rd_04','3rd_05','4th_00','5st_00'].forEach(f=>bgReady(f+'.webp'));},1500);
let toastT;function toast(t){let e=document.getElementById('toast');
  if(!e){e=el('div','','',{position:'absolute',left:'120px',right:'120px',bottom:'92px',padding:'6px 10px',background:'rgba(0,0,0,.82)',color:'#ffd84a',font:'bold 12px Play,Arial',textAlign:'center',borderRadius:'6px',zIndex:99,pointerEvents:'none',transition:'opacity .3s'});e.id='toast';stage.appendChild(e);}
  e.textContent=t;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,1800);}
const soon=t=>()=>toast(t+' — в следующих этапах');
let noticeT;function notice(t){let e=document.getElementById('notice');
  if(!e){e=el('div','notice');e.id='notice';stage.appendChild(e);}
  e.textContent=t;e.style.opacity=1;clearTimeout(noticeT);noticeT=setTimeout(()=>e.style.opacity=0,2800);}
let keyHandler=null,wheelHandler=null,REFRESH=[];
const refreshUI=()=>REFRESH.forEach(f=>f());
scene.addEventListener('wheel',e=>{if(wheelHandler){e.preventDefault();wheelHandler(e.deltaY>0?1:-1);}},{passive:false});
addEventListener('keydown',e=>{if(BOSS){e.preventDefault();return;}if(fullState){e.preventDefault();fullState.click();return;}if(keyHandler)keyHandler(e);});
function clear(){++CLR;ghost.innerHTML='';while(scene.firstChild)ghost.appendChild(scene.firstChild);if(ghost.firstChild)scene.style.visibility='hidden';keyHandler=wheelHandler=null;REFRESH=[];}
const go=h=>{location.hash=h;};
const val=v=>typeof v==='function'?v():v;

/* автоповтор: общий таймер, живёт при перерисовке экрана и гарантированно гасится при отпускании кнопки в любом месте окна */
const REP={t:null,i:null};
function stopRep(){clearTimeout(REP.t);clearInterval(REP.i);REP.t=REP.i=null;}
['mouseup','pointerup','blur','dragend'].forEach(ev=>addEventListener(ev,stopRep));
/* кнопка со спрайтами состояний: hover (наведение), press (показывается ~1 с после клика), rest (постоянное, напр. «предел») */
function ui(o){
  const P=o.parent||scene;
  const sp=el('div','sp','',px({left:o.sx,top:o.sy,width:o.sw,height:o.sh}));sp.style.display='none';
  const hot=el('div','btn','',px({left:o.hx??o.sx,top:o.hy??o.sy,width:o.hw??o.sw,height:o.hh??o.sh}));
  if(o.snd)hot.dataset.snd=o.snd;if(o.active)hot._active=o.active;
  P.appendChild(sp);P.appendChild(hot);
  let over=false,pressed=false,t;
  const paint=()=>{const img=pressed&&o.press?val(o.press):over?val(o.hover):val(o.rest);
    if(img){sp.style.backgroundImage=`url(assets/${img})`;sp.style.display='block';}else sp.style.display='none';
  };
  const flash=()=>{pressed=true;paint();clearTimeout(t);t=setTimeout(()=>{pressed=false;paint()},1000);};
  hot.onmouseenter=()=>{over=true;paint()};
  hot.onmouseleave=()=>{over=false;paint()};
  if(o.repeat){
    hot.onmousedown=e=>{e.preventDefault();flash();stopRep();o.fn(e);REP.t=setTimeout(()=>{REP.i=setInterval(()=>o.fn(e),90)},350);};
    hot.onclick=e=>e.stopPropagation();
  }else hot.onclick=e=>{e.stopPropagation();flash();o.fn(e);};
  REFRESH.push(paint);paint();return {hot,sp,paint};
}

/* ---------- полноэкранный просмотр: скриншоты игры, слайдшоу ---------- */
let fullState=null,slideT=null,FTok=0;
/* ---------- цензура: чёрные прямоугольники рисуются на канве ДО показа, поэтому открытый кадр никогда не мелькает без них ---------- */
/* скриншоты лежат в отдельном репозитории контента; путь от index.html (\discs\other\ge3500) → /cdmag-content01/other/ge3500/shots/ */
const SHOTS_BASE='../../../cdmag-content01/other/ge3500/shots/';
const CENSOR={on:true};                    // включена при каждом запуске оболочки; выключается кодом через setCensor(false)
const setCensor=v=>{CENSOR.on=!!v;};
let CENS=null;const getCens=()=>{if(!CENS)CENS=gz('censor').catch(e=>{CENS=null;console.warn('censor data:',e.message);return null;});return CENS;};   // при сбое загрузки не кэшируем «пусто», повторим
const shotCache=new Map();
async function shotURL(slug,n){
  const f=`${slug}-screenshot-${n}.webp`,url=SHOTS_BASE+f;
  if(!CENSOR.on)return url;
  let all=await getCens();if(!all)all=await getCens();if(!all)return url;
  const rects=all[f];if(!rects)return url;
  if(!shotCache.has(f))shotCache.set(f,(async()=>{
    const im=await loadImg(url);if(!im){shotCache.delete(f);return url;}
    const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
    const x=c.getContext('2d'),kx=c.width/640,ky=c.height/480;x.drawImage(im,0,0);x.fillStyle='#000';
    rects.forEach(r=>x.fillRect(Math.floor(r[0]*kx),Math.floor(r[1]*ky),Math.ceil(r[2]*kx),Math.ceil(r[3]*ky)));
    const b=await new Promise(r=>c.toBlob(r,'image/png'));return b?URL.createObjectURL(b):url;})());
  return shotCache.get(f);
}
async function showShot(slug,n){const k=++FTok;const u=await shotURL(slug,n);if(k===FTok)showFull(u);}
function closeFull(){FTok++;full.style.display='none';fullState=null;clearInterval(slideT);slideT=null;}
full.onclick=()=>fullState&&fullState.click();
function showFull(src){fimg.style.backgroundImage=`url(${src})`;full.style.display='block';}
async function openShot(g,n){
  const list=await getShots();
  if(!list.includes(g.slug)){toast('Для этой игры нет скриншотов в сборке');return;}
  fullState={click(){sfx('click');closeFull();}};showShot(g.slug,n);
}
async function openCamera(g){
  if(!g)return;const list=await getShots();
  if(!list.includes(g.slug)){toast('Для этой игры нет скриншотов в сборке');return;}
  let n=1;showShot(g.slug,1);
  fullState={click(){if(n===1){sfx('photo');n=2;showShot(g.slug,2);}else{sfx('click');closeFull();}}};
}
async function openSlideshow(){
  const slugs=await getShots();if(!slugs.length){toast('Скриншоты не найдены');return;}
  const pairs=[];slugs.forEach(s=>{pairs.push([s,1],[s,2]);});
  const shuffle=()=>{for(let i=pairs.length-1;i>0;i--){const j=rnd(i+1);[pairs[i],pairs[j]]=[pairs[j],pairs[i]];}};
  if(OPT.slideRnd)shuffle();let k=0,last=null;
  const next=()=>{if(k>=pairs.length){if(OPT.slideRnd)shuffle();k=0;}const [s,n]=pairs[k++];last=s;showShot(s,n);};
  next();slideT=setInterval(next,4000);
  // по клику выходим на игру последнего показанного скриншота: в списке выделяется она, на карточке открывается её карточка
  fullState={click(){sfx('click');closeFull();const g=last&&BY_SLUG.get(last);if(!g||!CTX)return;
    if(CTX.kind==='list'){if(POS[g.i]>=0)CTX.resort(g.i);}
    else if(CTX.kind==='card'&&CTX.cur()!==g.i)go('#/game/'+g.slug);}};
}

/* ---------- модальные окна ---------- */
function modal(o){
  const prevK=keyHandler,prevW=wheelHandler,prevR=REFRESH;REFRESH=[];
  const layer=el('div','','',{position:'absolute',left:0,top:0,width:'640px',height:'480px',zIndex:20});
  layer.appendChild(el('div','shade'));layer.onclick=e=>e.stopPropagation();
  const X=Math.round((640-o.w)/2),Y=Math.round((480-o.h)/2)+(o.dy||0);
  const d=el('div','dlg','',px({left:X,top:Y,width:o.w,height:o.h}));d.style.backgroundImage=`url(assets/${o.img})`;layer.appendChild(d);scene.appendChild(layer);
  const api={layer,d,X,Y,setImg:f=>{d.style.backgroundImage=`url(assets/${f})`;}};
  let closed=false;
  api.close=()=>{if(closed)return;closed=true;layer.remove();keyHandler=prevK;wheelHandler=prevW;REFRESH=prevR;if(!o.keepTab)ACTIVE_TAB=null;refreshUI();};
  const no=()=>{api.close();o.onNo&&o.onNo(api);};
  const yes=()=>{if(o.yesKeep){o.onYes&&o.onYes(api);return;}api.close();o.onYes&&o.onYes(api);};
  api.yes=yes;api.no=no;
  if(!o.noButtons){
    const nA=o.noAt||[7,o.h-30],yA=o.yesAt||[o.w-29,o.h-33];
    if(!o.noLeft)ui({parent:layer,sx:X+nA[0],sy:Y+nA[1],sw:24,sh:26,hx:X,hy:Y+o.h-40,hw:40,hh:40,hover:'button_X_hover_red_big.webp',snd:'cancel',fn:no,tip:'Нет'});
    ui({parent:layer,sx:X+yA[0],sy:Y+yA[1],sw:24,sh:29,hx:X+o.w-40,hy:Y+o.h-40,hw:40,hh:40,hover:'icon_checkmark_green_b.webp',press:'icon_checkmark_green.webp',snd:'ok',fn:yes,tip:'Да'});}
  if(!o.noX){const xx=o.xx!=null?o.xx:o.w-25;const xy=o.xy!=null?o.xy:8;ui({parent:layer,sx:X+xx,sy:Y+xy,sw:16,sh:14,hx:X+xx-2,hy:Y+xy-2,hw:20,hh:18,hover:'icon_x_small_c.webp',snd:'cancel',fn:no,tip:'Закрыть'});}
  api.zone=(x,y,w,h,fn,tip)=>{const z=el('div','btn','',px({left:X+x,top:Y+y,width:w,height:h}));z.onclick=e=>{e.stopPropagation();fn(e);};layer.appendChild(z);return z;};
  api.sprite=(f,x,y,w,h)=>{const s_=el('div','sp','',px({left:X+x,top:Y+y,width:w,height:h}));s_.style.backgroundImage=`url(assets/${f})`;layer.appendChild(s_);return s_;};
  keyHandler=e=>{if(o.keys&&o.keys(e,api))return;if(e.key==='Escape'){sfx('cancel');no();}else if(e.key==='Enter'&&!o.noEnter){sfx('ok');yes();}else return;e.preventDefault();};
  wheelHandler=null;return api;
}
function showExit(){modal({w:333,h:258,xx:308,img:'EXIT_0'+(1+rnd(9))+'.webp',onYes:restartShell});}
/* «выход» = перезапуск оболочки: музыка off, сброс кодов, интро, затем главный экран */
function resetCheats(){setCensor(true);setHandB(false);Music.reset();}
/* выход возвращает ВСЕ настройки к значениям по умолчанию (музыка, звуки, слайдшоу, босс и т.д.), в том числе сохранённые */
function resetSettings(){OPT=JSON.parse(JSON.stringify(OPT_DEF));try{localStorage.removeItem('ge3500.opts');}catch(e){}Object.assign(SRCH,{names:1,comp:1,desc:0,q:''});Object.assign(STC,{q:'',cs:0});}
function restartShell(){resetCheats();resetSettings();closeFull();closeShow();runIntro();if(location.hash!=='#/menu')go('#/menu');}
/* ---------- секретное меню и коды ---------- */
const SH={L:0,R:0};
addEventListener('keydown',e=>{if(e.code==='ShiftLeft')SH.L=1;else if(e.code==='ShiftRight')SH.R=1;},true);
addEventListener('keyup',e=>{if(e.code==='ShiftLeft')SH.L=0;else if(e.code==='ShiftRight')SH.R=0;},true);
addEventListener('blur',()=>{SH.L=SH.R=0;});
function setHandB(v){CURS[1][1]=v?'cursor_hand_point_b.webp':'cursor_hand_point.webp';curImgs.hand=null;buildCursors();}
const BONUS_CODES={CUL8R:1,BEEBEEP:2,'4ROOMS':3};
function runCode(c){
  if(BONUS_CODES[c])Music.bonus(BONUS_CODES[c]);
  else if(c==='NR')setHandB(true);
  else if(c==='FREESEXFREE')setCensor(false);
  else return false;
  sfx('bonus');
  const d=el('div','cheat'),im=new Image();im.draggable=false;im.onerror=()=>d.remove();im.src='assets/CHEAT!.webp';d.appendChild(im);stage.appendChild(d);setTimeout(()=>d.remove(),2500);
  return true;
}
function showSecret(){
  const inp=document.createElement('input');inp.type='text';inp.className='sinp secin';inp.maxLength=16;inp.spellcheck=false;inp.autocomplete='off';inp.name='x'+Math.random().toString(36).slice(2);
  const mask=el('div','secmask');
  const m=modal({w:242,h:141,img:'PI_MENU.webp',noButtons:true,noX:true,noEnter:true,keys:()=>true});   // клики и клавиши (Enter, Esc) игнорируются
  const box=px({left:m.X+8,top:m.Y+66,width:135,height:19});Object.assign(inp.style,box);Object.assign(mask.style,box);
  m.layer.appendChild(mask);m.layer.appendChild(inp);
  inp.oninput=()=>{mask.textContent='*'.repeat(inp.value.length);};
  inp.onblur=()=>setTimeout(()=>{if(inp.isConnected)inp.focus();},0);setTimeout(()=>inp.focus(),30);
  const face=m.sprite('thumb_unknown_face.webp',171,46,62,75);face.style.display='none';
  const z=m.zone(171,46,62,75,()=>{const c=inp.value.trim().toUpperCase();m.close();if(!runCode(c))sfx('cancel');});
  z.dataset.snd='none';z.onmouseenter=()=>face.style.display='block';z.onmouseleave=()=>face.style.display='none';
}

/* окно «Опции» */
const TRACKS=['Alien Trilogy','Blade Runner','Fifth Element','Monkey Island','Mortal Kombat 2','Plane Crazy','StarCraft','Test Drive 4','Total Annihilation','Wipeout XL'];
function showOptions(){
  ACTIVE_TAB='options';refreshUI();
  const W=JSON.parse(JSON.stringify(OPT));let tab=1,items=[];
  const m=modal({w:402,h:297,xx:377,img:'OPTS1.webp',onYes:()=>{Object.assign(OPT,W);saveOpt();Music.apply();}});
  const render=()=>{
    items.forEach(n=>n.remove());items=[];
    m.setImg(tab===1?'OPTS1.webp':'OPTS2.webp');
    const chk=(x,y,on)=>{if(on)items.push(m.sprite('checkbox_checked_v1.webp',x,y,11,11));};
    const tgl=(x,y,w,h,get,set)=>{items.push(m.zone(x,y,w,h,()=>{set(!get());render();}));};
    if(tab===1){
      TRACKS.forEach((n,i)=>{const y=63+15*i;chk(199,y,W.tracks[i]);tgl(197,y-2,160,15,()=>W.tracks[i],v=>W.tracks[i]=v?1:0);});
      [['rnd',231],['noMusic',244],['noSound',257]].forEach(([k,y])=>{chk(100,y,W[k]);tgl(98,y-2,250,15,()=>W[k],v=>W[k]=v?1:0);});
      items.push(m.sprite('checkbox_unchecked_grey.webp',100,270,11,11));            // секретные треки: заблокировано
      items.push(m.zone(122,26,110,22,()=>{tab=2;render();},'Прочее'));
    }else{
      ['Word For Windows','Norton Commander','Netscape Navigator'].forEach((n,i)=>{const y=97+17*i;chk(186,y,W.boss[i]);tgl(184,y-2,170,16,()=>W.boss[i],v=>W.boss[i]=v?1:0);});
      chk(66,221,W.slideRnd);tgl(64,219,290,15,()=>W.slideRnd,v=>W.slideRnd=v?1:0);
      items.push(m.sprite('checkbox_unchecked_grey.webp',66,235,11,11));              // screen-saver: всегда серый
      chk(66,249,W.noAuto);tgl(64,247,290,15,()=>W.noAuto,v=>W.noAuto=v?1:0);
      items.push(m.zone(10,26,110,22,()=>{tab=1;render();},'Музыка/звуки'));
    }
  };
  render();
}

/* окно «Поиск» */
async function loadAllDesc(){const a=[];for(let k=0;k<Math.ceil(GAMES.length/100);k++){if(!descCache[k])descCache[k]=gz('d'+String(k).padStart(2,'0'));a.push(descCache[k]);}return Promise.all(a);}
function showSearch(){
  ACTIVE_TAB='search';refreshUI();
  const C=Object.assign({},SRCH);
  let items=[];
  const inp=document.createElement('input');inp.type='text';inp.className='sinp';inp.value=SRCH.q;inp.spellcheck=false;
  const m=modal({w:333,h:258,xx:308,img:'SEARCH_B.webp',
    onYes:()=>{SRCH.q=inp.value.trim();Object.assign(SRCH,{names:C.names,comp:C.comp,desc:C.desc});inp.remove();if(SRCH.q)runSearch();},
    onNo:()=>{inp.remove();},keys:(e)=>false});
  Object.assign(inp.style,px({left:m.X+22,top:m.Y+101,width:288,height:24}));m.layer.appendChild(inp);setTimeout(()=>inp.focus(),30);
  const render=()=>{items.forEach(n=>n.remove());items=[];
    [['names',175],['comp',192],['desc',209]].forEach(([k,y])=>{if(C[k])items.push(m.sprite('checkbox_checked_v1.webp',114,y,11,11));
      items.push(m.zone(112,y-2,160,15,()=>{C[k]=C[k]?0:1;render();}));});};
  render();
}
async function runSearch(){
  const q=norm(SRCH.q);if(!q||!CTX)return;
  if(CTX.kind==='zlist'){const N=ZROWS.length,p0=CTX.pos();
    for(let off=1;off<=N;off++){const p=(p0+off)%N,st=norm(ZROWS[p][0]).indexOf(q);if(st>=0){CTX.show(p,{field:'name',st,len:q.length});return;}}
    (sfx('error'),toast('Ничего не найдено'));return;}
  if(SRCH.desc){toast('Загружаю описания для поиска…');await loadAllDesc();}
  const N=ORD.length,p0=CTX.pos();
  for(let off=1;off<=N;off++){
    const p=(p0+off)%N,g=GAMES[ORD[p]];
    if(SRCH.names){const st=norm(g.name).indexOf(q);if(st>=0){CTX.show(p,{gi:g.i,field:'name',st,len:q.length});return;}}
    if(SRCH.comp){const ps=compParts(g);for(let k=0;k<ps.length;k++){const st=norm(cname(ps[k])).indexOf(q);if(st>=0){CTX.show(p,{gi:g.i,field:'comp',k,st,len:q.length});return;}}}
    if(SRCH.desc){const d=norm((await getDesc(g.i))||'');if(d.indexOf(q)>=0){CTX.show(p,{gi:g.i,field:'desc'});return;}}
  }
  (sfx('error'),toast('Ничего не найдено'));
}

/* ---------- окно «Фильтр» ---------- */
const VIDSHORT=['CGA','EGA','VGA','VGA(hi-res)','VGA(X-mode)','SVGA','SVGA(16/24)','3D Card'];
const FROWS={company:67,name:94,years:121,cpu:148,ram:175,video:202,os:229,genre:256,desc:283};
const FGROUPS={
  years:{y:111,w:[15,16,15,15,15,15,15,15,15,15,14,14,14,14,14],val:[84,85,86,87,88,89,90,91,92,93,94,95,96,97,98],spr:[84,85,86,87,88,89,90,91,92,93,94,95,96,97,98].map(y=>'filter_year_'+y+'.webp')},
  cpu:{y:138,w:[46,46,46,47,46],val:[0,1,2,3,4],spr:['filter_cpu_286.webp','filter_cpu_386.webp','filter_cpu_486.webp','filter_cpu_pent.webp','filter_mmx.webp']},
  ram:{y:165,w:[46,46,46,47,46],val:[1,2,4,8,16],spr:['filter_ram_1mb.webp','filter_ram_2mb.webp','filter_ram_4mb.webp','filter_ram_8mb.webp','filter_ram_16mb.webp']},
  os:{y:219,w:[58,58,58,58],val:[0,1,2,3],spr:['filter_os_DOS.webp','filter_os_win31.webp','filter_os_win95.webp','filter_os_OS2.webp']},
  desc:{y:273,w:[77,78,78],val:[0,1,2],spr:['tab_russian_description.webp','tab_english_description.webp','tab_trainer_program.webp']}};
function companyNames(){
  const extra=['21st Century Entertainment','3D Realms'];   // профили без игр, но присутствуют в списке оригинала
  const set=new Map();CORE.c.forEach((n,i)=>set.set(n,!!CORE.cp[i]));extra.forEach(n=>{if(!set.has(n))set.set(n,true);});
  return [...set.entries()].map(([n,b])=>({n,b})).sort((a,b)=>{const x=a.n.toLowerCase(),y=b.n.toLowerCase();return x<y?-1:x>y?1:0;});
}
function showFilter(){
  ACTIVE_TAB='filter';refreshUI();
  const W=clone(FILT);let items=[];
  const m=modal({w:485,h:396,xx:461,noAt:[7,367],yesAt:[457,364],img:'FILTR.webp',yesKeep:true,onYes:()=>{
    const cnt=GAMES.filter(g=>filterMatch(g,W)).length;if(!cnt)sfx('error');
    filtDone(cnt,()=>{if(cnt>0){FILT=clone(W);m.close();applyFilterUI();}});},onNo:()=>{}});
  const X=m.X,Y=m.Y;
  const txt=(k,t)=>{const d=el('div','ftxt',esc(t),px({left:X+217,top:Y+FROWS[k]-10,width:225,height:20}));m.layer.appendChild(d);items.push(d);};
  const nameInp=document.createElement('input');nameInp.className='finp';nameInp.value=W.name;nameInp.spellcheck=false;
  const render=()=>{
    items.forEach(n=>n.remove());items=[];
    Object.keys(FGROUPS).forEach(k=>{const G=FGROUPS[k];let x=217;
      G.w.forEach((w,i)=>{const on=W[k].includes(G.val[i]);const x0=x;
        if(on){if(G.spr[i])items.push(m.sprite(G.spr[i],x0,G.y,w,20));else{const t=m.sprite('filter_cpu_386.webp',x0,G.y,w,20);t.style.backgroundImage='none';t.style.background='rgba(70,210,70,.55)';t.style.mixBlendMode='multiply';t.style.borderRadius='3px';items.push(t);}}
        items.push(m.zone(x0,G.y,w,20,()=>{const a=W[k],j=a.indexOf(G.val[i]);j>=0?a.splice(j,1):a.push(G.val[i]);render();}));
        x+=w+1;});});
    txt('company',W.company||'');txt('video',W.video.map(b=>VIDSHORT[b]).join(', '));txt('genre',W.genre.map(b=>GENRE[b]).join(', '));
  };
  // строки с подменю и ручным вводом + подсветка названия при наведении
  const hlRow=(k,fn)=>{const cy=FROWS[k];const hl=el('div','sp','',px({left:X+5,top:Y+cy-10,width:200,height:20}));hl.style.backgroundImage=`url(assets/filter_${{company:'company',name:'name',video:'video',genre:'genre'}[k]}.webp)`;hl.style.display='none';m.layer.appendChild(hl);
    const z=m.zone(5,cy-13,440,26,fn,'');z.onmouseenter=()=>hl.style.display='block';z.onmouseleave=()=>hl.style.display='none';return z;};
  hlRow('company',()=>pickCompany(W,render));hlRow('video',()=>pickGraph(W,render));hlRow('genre',()=>pickGenre(W,render));
  const nz=hlRow('name',()=>nameInp.focus());
  Object.assign(nameInp.style,px({left:X+217,top:Y+FROWS.name-10,width:225,height:20}));nameInp.oninput=()=>{W.name=nameInp.value;};m.layer.appendChild(nameInp);
  render();
  // сброс строки (крестик справа) и «Сбросить всё»
  Object.keys(FROWS).forEach(k=>{const cy=FROWS[k];
    ui({parent:m.layer,sx:X+466,sy:Y+cy-5,sw:10,sh:10,hx:X+458,hy:Y+cy-10,hw:24,hh:20,hover:'icon_x_yellow_small.webp',tip:'Сбросить',
      fn:()=>{if(k==='company')W.company=null;else if(k==='name'){W.name='';nameInp.value='';}else W[k]=[];render();}});});
  ui({parent:m.layer,sx:X+188,sy:Y+349,sw:109,sh:39,hx:X+196,hy:Y+353,hw:93,hh:31,hover:'button_reset_all.webp',tip:'Сбросить всё',
    fn:()=>{Object.assign(W,FILT0());nameInp.value='';render();}});
}
function applyFilterUI(){
  rebuildOrder();HL=null;
  if(CTX&&CTX.kind==='list'){L.top=0;L.sel=0;route();}
  else if(CTX&&(CTX.kind==='card'||CTX.kind==='text')){const gi=CTX.cur();S.hold=S.cur2;
    if(POS[gi]>=0)route();else location.replace('#/game/'+GAMES[ORD[0]].slug);}
  else route();
}
function filtDone(cnt,after){
  const m=modal({w:333,h:69,img:'FILTDONE.webp',noButtons:true,noX:true,keepTab:true,noEnter:true,keys:()=>{m.close();after();return true;}});
  m.layer.appendChild(el('div','fcount',String(cnt),px({left:m.X,top:m.Y+43,width:333,height:18})));
  m.layer.onclick=()=>{m.close();after();};
}
function pickCompany(W,onDone,open){
  const list=companyNames(),N=list.length,RC=19;let top=0,sel=Math.max(-1,list.findIndex(o=>o.n===W.company));
  if(sel>=0)top=Math.max(0,Math.min(N-RC,sel-RC+1));
  const m=modal({w:351,h:412,xx:326,img:'COMPANY.webp',noButtons:true,keepTab:!open,noEnter:true,onNo:()=>{},keys:e=>{
    const k=e.key;if(k==='ArrowDown'){sel=Math.min(N-1,sel+1);vis();}else if(k==='ArrowUp'){sel=Math.max(0,sel-1);vis();}
    else if(k==='PageDown'){sel=Math.min(N-1,sel+RC);vis();}else if(k==='PageUp'){sel=Math.max(0,sel-RC);vis();}
    else if(k==='Enter'&&sel>=0){pick(list[sel]);}else return false;e.preventDefault();return true;}});
  const pick=o=>{if(open)open(o,m);else{W.company=o.n;m.close();onDone();}};
  const box=el('div','','',Object.assign(px({left:m.X,top:m.Y,width:351,height:412}),{position:'absolute',pointerEvents:'none'}));m.layer.appendChild(box);
  const thumb=el('div','btn scr','',px({left:m.X+326,top:m.Y+48,width:18,height:11}));thumb.style.backgroundImage='url(assets/rect_grey.webp)';thumb.style.backgroundSize='100% 100%';
  const TY=48,TH=338;
  const vis=()=>{if(sel>=0){if(sel<top)top=sel;if(sel>=top+RC)top=sel-RC+1;}draw();};
  function draw(){top=Math.max(0,Math.min(Math.max(0,N-RC),top));box.innerHTML='';
    for(let r=0;r<RC&&top+r<N;r++){const idx=top+r,o=list[idx];
      const row=el('div','crow'+(idx===sel?' sel':'')+(o.b?' blue':''),esc(o.n),px({left:6,top:45+r*18,width:316,height:18}));row.style.pointerEvents='auto';
      row.onclick=()=>{if(sel===idx)pick(o);else{sel=idx;draw();}};box.appendChild(row);}
    thumb.style.top=(m.Y+TY+(N>RC?top/(N-RC):0)*(TH-11))+'px';}
  m.layer.appendChild(thumb);
  const hot=m.zone(328,48,14,338,()=>{},'');hot.classList.add('scr');
  const fromEv=ev=>{const r=scene.getBoundingClientRect(),y=(ev.clientY-r.top)/(r.height/480)-m.Y;top=Math.round(Math.max(0,Math.min(1,(y-TY-5.5)/(TH-11)))*(N-RC));draw();};
  hot.onpointerdown=thumb.onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation();const t=ev.currentTarget;t.setPointerCapture(ev.pointerId);fromEv(ev);t.onpointermove=fromEv;t.onpointerup=()=>{t.onpointermove=null;};};
  ui({parent:m.layer,sx:m.X+326,sy:m.Y+28,sw:18,sh:18,fn:()=>{top--;draw();},repeat:1});
  ui({parent:m.layer,sx:m.X+326,sy:m.Y+388,sw:18,sh:18,fn:()=>{top++;draw();},repeat:1});
  wheelHandler=d=>{top+=d*3;draw();};draw();
}
/* кнопка «Фирмы» (карточка компании): список всех компаний, второй клик открывает карточку */
const EXTRA_SLUG={'21st Century Entertainment':'21st','3D Realms':'3drealm'};
function showFirms(){
  ACTIVE_TAB='firms';refreshUI();
  pickCompany({company:null},()=>{},(o,m)=>{
    const i=CORE.c.indexOf(o.n),s=EXTRA_SLUG[o.n]||(i>=0?(CORE.cp[i]||'@'+i):null);
    if(!s){sfx('error');return;}
    m.close();go('#/company/'+s);});
}
function pickGraph(W,onDone){
  const tops=[51,68,85,102,119,136,153,170];let items=[];
  const m=modal({w:168,h:259,xx:144,img:'GRAPH.webp',noButtons:true,keepTab:true,noEnter:true,onNo:()=>onDone()});
  const render=()=>{items.forEach(n=>n.remove());items=[];
    tops.forEach((t,b)=>{if(W.video.includes(b))items.push(m.sprite('checkbox_checked_green_a.webp',149,t,11,11));
      items.push(m.zone(8,t-3,152,17,()=>{const j=W.video.indexOf(b);j>=0?W.video.splice(j,1):W.video.push(b);W.video.sort((x,y)=>x-y);render();}));});};
  render();
  ui({parent:m.layer,sx:m.X+64,sy:m.Y+230,sw:44,sh:18,hx:m.X+56,hy:m.Y+226,hw:60,hh:26,hover:'button_OK_text.webp',tip:'OK',snd:'ok',fn:()=>{m.close();onDone();}});
}
function pickGenre(W,onDone){
  let items=[];
  const m=modal({w:340,h:259,xx:318,img:'JANR.webp',noLeft:true,keepTab:true,onYes:()=>onDone(),onNo:()=>onDone()});
  const render=()=>{items.forEach(n=>n.remove());items=[];
    GENRE.forEach((n,b)=>{const col=b<13?0:1,row=col?b-13:b,x=col?170:12,y=34+17*row;
      if(W.genre.includes(b))items.push(m.sprite('checkbox_checked_v1.webp',x,y,11,11));
      items.push(m.zone(x-2,y-3,col?150:150,17,()=>{const j=W.genre.indexOf(b);j>=0?W.genre.splice(j,1):W.genre.push(b);W.genre.sort((a,c)=>a-c);render();}));});};
  render();
}

/* окно «Сортировка по параметру» */
function showSort(){
  ACTIVE_TAB='sort';refreshUI();
  const m=modal({w:333,h:258,xx:308,img:'SORT.webp',noButtons:true,noEnter:true});
  [82,107,131,156,181].forEach((c,i)=>{
    const bar=el('div','sortbar','',px({left:m.X+13,top:m.Y+c-12,width:305,height:24}));bar.style.display='none';
    bar.style.backgroundImage=`url(assets/sort_row_${i}.webp), linear-gradient(#eceef3,#b5b8c4)`;bar.style.backgroundSize='100% 100%, 100% 100%';m.layer.appendChild(bar);
    const z=m.zone(13,c-12,305,24,()=>{const gi=CTX?CTX.cur():null;m.close();sortGames(i);CTX&&CTX.resort(gi);},'');
    z.onmouseenter=()=>bar.style.display='block';z.onmouseleave=()=>bar.style.display='none';
  });
}

/* ---------- общая рамка: верхние кнопки, нижние кнопки, вложения, стрелки ---------- */
const TABS={options:['upper-buttons-options.webp',92],search:['upper-buttons-search.webp',214],filter:['upper-buttons-filter.webp',338],sort:['upper-buttons-sort.webp',461],firms:['upper-buttons-firms.webp',461],print:['upper-buttons-print.webp',338],save:['upper-buttons-save.webp',461]};
function chrome(o){
  ui({sx:20,sy:16,sw:27,sh:27,hover:'button_nav_left_yellow_b.webp',press:'button_nav_left_yellow_a.webp',fn:()=>go('#/menu'),tip:'В главное меню'});
  for(const k of o.tabs){const [f,x]=TABS[k];
    const act=({options:showOptions,search:o.onSearch||showSearch,sort:showSort,filter:showFilter,print:o.onPrint,save:o.onSave,firms:showFirms})[k]||soon({firms:'Список фирм',print:'Печать',save:'Запись в файл'}[k]);
    ui({sx:x,sy:10,sw:110,sh:35,hx:x+6,hy:14,hw:98,hh:27,rest:()=>ACTIVE_TAB===k?f:null,hover:f,fn:act});}
  ui({sx:616,sy:11,sw:15,sh:22,hover:'icon_question_red_b.webp',press:'icon_question_red.webp',fn:()=>showHelp(o.help||'msg'),tip:'Помощь'});
  ui({sx:19,sy:434,sw:27,sh:27,hover:'button_X_hover_red_b.webp',press:'button_X_hover_red_a.webp',fn:showExit,tip:'Выход'});
  if(o.shots)ui({sx:69,sy:434,sw:27,sh:27,hover:'button_A_hover_green_b.webp',press:'button_A_hover_green.webp',fn:openSlideshow,tip:'Слайдшоу'});
  if(o.shots)ui({sx:447,sy:437,sw:43,sh:38,hover:'button_camera_circle_b.webp',press:'button_camera_circle_a.webp',snd:'photo',fn:()=>openCamera(o.cur()),tip:'Скриншоты игры'});
  if(o.back)ui({sx:361,sy:440,sw:56,sh:40,hover:'button_nav_left_green_b.webp',press:'button_nav_left_green_a.webp',fn:()=>go(o.backTo||'#/list'),tip:o.backTip||'К списку игр'});
  // вложения Z-FILEZ: подсвечиваются, если у выбранной игры они есть
  const has=m=>()=>{const g=o.cur();return g&&(g.z&m);};
  ui({sx:207,sy:433,sw:138,sh:15,active:has(1),rest:()=>has(1)()?'russian_sol.webp':null,hover:()=>has(1)()?'russian_sol_hover.webp':null,fn:()=>{const g=o.cur();if(has(1)()){if(o.onText){o.onText('rus');return;}S.from=location.hash.startsWith('#/text')?S.from:location.hash;go('#/text/'+g.slug+'/rus');}}});
  ui({sx:218,sy:450,sw:120,sh:14,active:has(2),rest:()=>has(2)()?'tab_english_text_b.webp':null,hover:()=>has(2)()?'tab_english_text.webp':null,fn:()=>{const g=o.cur();if(has(2)()){if(o.onText){o.onText('eng');return;}S.from=location.hash.startsWith('#/text')?S.from:location.hash;go('#/text/'+g.slug+'/eng');}}});
  ui({sx:221,sy:466,sw:110,sh:14,active:has(4),rest:()=>has(4)()?'tab_trainer_utility_b.webp':null,hover:()=>has(4)()?'tab_trainer_utility.webp':null,fn:()=>has(4)()&&notice('Все файлы доступны в образе диска')});
  ui({sx:627,sy:469,sw:6,sh:5,hx:618,hy:462,hw:20,hh:14,hover:'icon_small_red_pt.webp',fn:()=>{if(SH.L&&SH.R&&CTX&&CTX.kind==='list')showSecret();},tip:'π'});
  // стрелки справа снизу
  const A=o.arrows;
  ui({sx:524,sy:434,sw:107,sh:19,hx:530,hy:434,hw:95,hh:19,rest:()=>A.limUp()?'scroll_up_green.webp':null,hover:'scroll_up_grey.webp',press:'scroll_up_red.webp',fn:A.up,tip:A.upTip});
  ui({sx:524,sy:454,sw:107,sh:19,hx:530,hy:454,hw:95,hh:19,rest:()=>A.limDown()?'scroll_down_red.webp':null,hover:'scroll_down_green.webp',press:'scroll_down_grey.webp',fn:A.down,tip:A.downTip});
}

/* ---------- главное меню ---------- */
function screenMenu(){
  clear();Music.start();S.b1=S.b2=S.b3=0;FILT=FILT0();SORT=0;HL=null;rebuildOrder();L.top=L.sel=0;ZL.top=ZL.sel=0;bg('mainmenu.webp');
  const item=(x,y,w,h,f,fn,t)=>ui({sx:x,sy:y,sw:w,sh:h,hover:f,fn,tip:t});
  item(130,170,210,80,'menu-main-hover.webp',()=>go('#/list'),'Основной раздел');
  item(346,215,175,75,'menu-zfiles-hover.webp',()=>go('#/zfiles'),'Z-FILEZ 3');
  item(95,290,320,65,'menu-quiz-hover.webp',()=>go('#/quiz'),'Викторина');
  item(303,355,215,100,'menu-ad-hover.webp',()=>go('#/reklama'),'Реклама');
  ui({sx:37,sy:440,sw:32,sh:32,hover:'button_X_hover_red_d.webp',fn:showExit,tip:'Выход'});
  ui({sx:25,sy:5,sw:78,sh:74,hx:40,hy:14,hw:52,hh:58,hover:'logo_akella_red.webp',fn:()=>openShow('akella'),tip:'Akella'});
  ui({sx:545,sy:5,sw:77,sh:72,hx:556,hy:5,hw:56,hh:66,hover:'logo_absolute_games_red.webp',fn:()=>openShow('ag'),tip:'Absolute Games'});
}

/* ---------- универсальный экран со списком (основной раздел и компания) ---------- */
function listScreen(cfg){
  const st=cfg.st,N=cfg.N,ROWS=cfg.rows,maxTop=Math.max(0,N-ROWS);
  const box=el('div','','',{position:'absolute',left:0,top:0,width:'640px',height:'480px'});scene.appendChild(box);
  // ползунок: область на фоне 615,70 16×323, ползунок по её центру (x=623)
  const TX=615,TY=70,TW=16,TH=323,thumb=el('div','btn scr','',px({left:TX+TW/2-10,top:TY,width:20,height:9}));
  thumb.style.backgroundImage='url(assets/bar_blue.webp)';thumb.style.backgroundSize='100% 100%';
  const hotTrack=el('div','btn scr','',px({left:TX,top:TY,width:TW,height:TH}));scene.appendChild(hotTrack);scene.appendChild(thumb);
  const clampTop=()=>{st.top=Math.max(0,Math.min(maxTop,st.top));};
  const ensureVisible=()=>{if(st.sel<st.top)st.top=st.sel;if(st.sel>=st.top+ROWS)st.top=st.sel-ROWS+1;clampTop();};
  const setFromY=ev=>{const r=scene.getBoundingClientRect(),y=(ev.clientY-r.top)/(r.height/480);
    const f=Math.max(0,Math.min(1,(y-TY-4.5)/(TH-9)));st.top=Math.round(f*maxTop);draw();};
  hotTrack.onpointerdown=thumb.onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation();const t=ev.currentTarget;t.setPointerCapture(ev.pointerId);setFromY(ev);
    t.onpointermove=setFromY;t.onpointerup=()=>{t.onpointermove=null;};};
  function draw(){clampTop();box.innerHTML='';
    for(let r=0;r<ROWS;r++){const idx=st.top+r;if(idx>=N)break;
      const row=el('div','row'+(idx===st.sel?' sel':''),cfg.rowHTML(idx),{left:cfg.x+'px',width:cfg.w+'px',top:(cfg.y+r*18-.5)+'px'});
      row.onclick=e=>{const c=e.target.closest('[data-co]');if(c){go('#/company/'+c.dataset.co);return;}
        if(st.sel===idx)cfg.open(idx);else{st.sel=idx;draw();}};
      box.appendChild(row);}
    thumb.style.top=(TY+(maxTop?st.top/maxTop:0)*(TH-9))+'px';refreshUI();}
  const move=d=>{st.sel=Math.max(0,Math.min(N-1,st.sel+d));ensureVisible();draw();};
  const pageUp=()=>{if(st.sel>st.top)st.sel=st.top;else{st.top=Math.max(0,st.top-ROWS);st.sel=st.top;}draw();};
  const pageDown=()=>{const bot=Math.min(N-1,st.top+ROWS-1);if(st.sel<bot)st.sel=bot;else{st.top=Math.min(maxTop,st.top+ROWS);st.sel=Math.min(N-1,st.top+ROWS-1);}draw();};
  const scrollBy=d=>{st.top+=d;draw();};
  chrome({shots:cfg.shots,back:cfg.back,rusSprite:cfg.rusSprite,tabs:cfg.tabs,help:cfg.help,onText:cfg.onText,cur:()=>cfg.game(st.sel),
    arrows:{up:pageUp,down:pageDown,limUp:()=>st.top<=0,limDown:()=>st.top+ROWS>=N,upTip:'На страницу вверх',downTip:'На страницу вниз'}});
  ui({sx:608,sy:41,sw:30,sh:30,hover:'button_up_arrow_silver_circle.webp',fn:()=>scrollBy(-1),repeat:1,tip:'Вверх'});
  ui({sx:608,sy:392,sw:30,sh:30,hover:'button_down_arrow_silver_circle.webp',fn:()=>scrollBy(1),repeat:1,tip:'Вниз'});
  wheelHandler=d=>scrollBy(d*3);
  keyHandler=e=>{const k=e.key;
    if(k==='ArrowDown')move(1);else if(k==='ArrowUp')move(-1);else if(k==='PageDown')pageDown();else if(k==='PageUp')pageUp();
    else if(k==='Home'){st.sel=0;ensureVisible();draw();}else if(k==='End'){st.sel=N-1;ensureVisible();draw();}
    else if(k==='Enter')cfg.open(st.sel);else if(k==='Escape')cfg.esc();else return;e.preventDefault();};
  ensureVisible();draw();return {draw,ensureVisible,st};
}

/* ---------- список игр (основной раздел) ---------- */
function col2(g){
  switch(L.col){
    case 0:return compHTML(g,1);
    case 1:return esc(genreList(g).join(', '));
    case 2:return esc(OSN[g.os]);
    default:return esc(`${CPU[g.cpu]}, ${g.ram} Mb, ${videoList(g)[0]||''}`);}
}
function screenList(){
  clear();bg(bgFile(1));
  const eng=listScreen({shots:1,st:L,N:ORD.length,rows:ROWS,x:22,y:Y0,w:577,help:'main',tabs:['options','search','filter','sort'],
    rowHTML:i=>{const g=GAMES[ORD[i]];const h=(i===L.sel&&HL&&HL.gi===g.i)?HL:null;
      const nm=h&&h.field==='name'?hlWrap(g.name,h.st,h.len):esc(g.name);
      const c2=L.col===0&&h&&h.field==='comp'?compHTML(g,1,h):col2(g);
      return `<span class="c1">${nm}</span><span class="c2">${c2}</span><span class="c3">${g.year}</span>`;},
    game:i=>GAMES[ORD[i]],open:i=>go('#/game/'+GAMES[ORD[i]].slug),esc:showExit});
  CTX={kind:'list',pos:()=>L.sel,cur:()=>ORD[L.sel],
    show:(p,hl)=>{HL=hl&&hl.field!=='desc'?hl:null;L.sel=p;eng.ensureVisible();eng.draw();},
    resort:gi=>{HL=null;if(gi!=null){L.sel=POS[gi];L.top=Math.max(0,Math.min(ORD.length-ROWS,L.sel));}eng.draw();}};
  // заголовок второго столбца: Компания → Жанр → Система → Требования (фон содержит «Компания»)
  const KEY=['company','genre','system','req'];
  ui({sx:335,sy:60,sw:220,sh:25,hx:345,hy:62,hw:200,hh:21,rest:()=>L.col?`main-tab-${KEY[L.col]}.webp`:null,hover:()=>`main-tab-${KEY[L.col]}-hover.webp`,
    fn:()=>{L.col=(L.col+1)%4;eng.draw();refreshUI();},tip:'Переключить содержимое столбца'});
}

/* ---------- карточка игры ---------- */
let CARD_POS=0;
function cardNav(p){p=Math.max(0,Math.min(ORD.length-1,p));if(p===CARD_POS)return;S.hold=S.cur2;location.replace('#/game/'+GAMES[ORD[p]].slug);}
let cardMode='desc';
async function screenGame(g){
  clear();bg(bgFile(2));if(POS[g.i]<0){FILT=FILT0();rebuildOrder();}
  const idx=g.i,pos=POS[g.i];
  CARD_POS=pos;const step=d=>cardNav(CARD_POS+d);
  chrome({shots:1,back:1,rusSprite:1,help:'game',tabs:['options','search','filter','sort'],cur:()=>g,
    arrows:{up:()=>step(-1),down:()=>step(1),limUp:()=>pos<=0,limDown:()=>pos>=ORD.length-1,upTip:'Предыдущая игра',downTip:'Следующая игра'}});
  // скролл на карточке: кружки и палка листают игры, как скролл основной базы
  ui({sx:608,sy:41,sw:30,sh:30,hover:'button_up_arrow_silver_circle.webp',fn:()=>step(-1),repeat:1,tip:'Предыдущая игра'});
  ui({sx:608,sy:392,sw:30,sh:30,hover:'button_down_arrow_silver_circle.webp',fn:()=>step(1),repeat:1,tip:'Следующая игра'});
  {const NN=ORD.length,TX=615,TY=70,TW=16,TH=323;
   const th=el('div','btn scr','',px({left:TX+TW/2-10,top:TY+(NN>1?pos/(NN-1):0)*(TH-9),width:20,height:9}));
   th.style.backgroundImage='url(assets/bar_blue.webp)';th.style.backgroundSize='100% 100%';
   const ht=el('div','btn scr','',px({left:TX,top:TY,width:TW,height:TH}));scene.appendChild(ht);scene.appendChild(th);
   const fromEv=ev=>{const r=scene.getBoundingClientRect(),y=(ev.clientY-r.top)/(r.height/480);return Math.max(0,Math.min(1,(y-TY-4.5)/(TH-9)));};
   const down=ev=>{ev.preventDefault();ev.stopPropagation();cardNav(Math.round(fromEv(ev)*(NN-1)));
     const mv=e=>cardNav(Math.round(fromEv(e)*(NN-1)));const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);};
     addEventListener('pointermove',mv);addEventListener('pointerup',up);};
   ht.onpointerdown=th.onpointerdown=down;}
  wheelHandler=d=>step(d);
  for(const [n,y] of [[1,62],[2,154]]){
    const t=el('div','thumb','',{top:y+'px'});scene.appendChild(t);shotURL(g.slug,n).then(u=>{if(t.isConnected)t.style.backgroundImage=`url(${u})`;});
    const cm=el('div','cam','',px({left:22,top:y,width:110,height:80}));cm.dataset.snd='photo';
    cm.onclick=()=>openShot(g,n);scene.appendChild(cm);}
  {const tt=el('div','title'),ts=el('span','',esc(g.name));tt.appendChild(ts);scene.appendChild(tt);
   const fitT=()=>{ts.style.transform='';const w=ts.offsetWidth,bw=tt.clientWidth;if(w>bw)ts.style.transform=`scaleX(${bw/w})`;};   // длинное название сжимается по ширине, чтобы влезть целиком
   fitT();if(document.fonts)document.fonts.load('700 26px FiraXC').then(fitT);}
  const c=el('div','comp',compHTML(g,1));c.onclick=e=>{const t=e.target.closest('[data-co]');if(t)go('#/company/'+t.dataset.co);};scene.appendChild(c);
  scene.appendChild(el('div','year',g.year));
  const gb=el('div','genbox');genreList(g).forEach(n=>gb.appendChild(el('div','gen',esc(n))));scene.appendChild(gb);
  const bd=BADGE[g.os];bd.forEach((b,k)=>{const d=el('div','sp','',{left:(bd.length===1?62:40+k*38)+'px',top:'364px',width:'31px',height:'40px'});d.style.backgroundImage=`url(assets/badge_system_${b}.webp)`;scene.appendChild(d);});
  [['icon_keyboard',1,196,403,31,28],['icon_mouse_white',2,239,403,27,28],['icon_joystick',4,280,399,31,32]].forEach(([f,m,x,y,w,h])=>{
    if(g.cm&m){const d=el('div','sp','',px({left:x,top:y,width:w,height:h}));d.style.backgroundImage=`url(assets/${f}.webp)`;scene.appendChild(d);}});
  const panel=el('div','','',{position:'absolute',left:0,top:0,width:'640px',height:'480px',pointerEvents:'none'});scene.appendChild(panel);
  const reqBtn=ui({sx:408,sy:398,sw:121,sh:32,hx:413,hy:401,hw:111,hh:26,
    rest:()=>cardMode==='req'?'bottom-button-desc.webp':null,hover:()=>cardMode==='req'?'bottom-button-desc-hover.webp':'bottom-button-req-hover.webp',
    fn:()=>{cardMode=cardMode==='desc'?'req':'desc';draw();reqBtn.paint();},tip:'Требования / описание'});
  const btn={onclick:()=>reqBtn.hot.click()};
  const draw=async()=>{panel.innerHTML='';
    if(cardMode==='desc'){
      const d=el('div','desc');d.lang='ru';panel.appendChild(d);
      const t=await getDesc(idx);if(location.hash!=='#/game/'+g.slug)return;
      d.innerHTML=t?t.split(/\r?\n\s*/).filter(s=>s.trim()).map(s=>'<p>'+esc(s.trim().replace(/\s{2,}/g,' '))+'</p>').join(''):'';
    }else{
      const lens=(txt,x,y,w)=>panel.appendChild(el('div','lens',txt,{left:x+'px',top:y+'px',width:w+'px'}));
      const vals=(arr,x,y,w)=>arr.forEach((t,k)=>panel.appendChild(el('div','val',esc(t),{left:x+'px',top:(y+k*18)+'px',width:w+'px'})));
      lens('Процессор',163,171,170);vals([CPU[g.cpu]],163,198,170);
      lens('Память',163,225,170);vals([g.ram+' Mb'],163,252,170);
      lens('Видеорежим(ы)',163,279,170);vals(videoList(g),163,306,170);
      lens('Звуковые карты',363,171,215);vals(soundList(g),363,198,215);}};
  keyHandler=e=>{if(e.key==='ArrowRight'||e.key==='PageDown')step(1);else if(e.key==='ArrowLeft'||e.key==='PageUp')step(-1);
    else if(e.key==='Escape'||e.key==='Backspace')go('#/list');else if(e.key===' '||e.key==='Tab')btn.onclick();else return;e.preventDefault();};
  L.sel=pos;L.top=Math.max(0,Math.min(ORD.length-ROWS,pos-(ROWS>>1)));
  CTX={kind:'card',pos:()=>CARD_POS,cur:()=>ORD[CARD_POS],show:p=>cardNav(p),resort:gi=>{S.hold=S.cur2;route();}};
  draw();
}

/* ---------- карточка компании ---------- */
/* компания без профиля (нет логотипа/адреса): карточка собирается из базы — название и список её игр; адрес вида @<индекс в CORE.c> */
function synthComp(a){const i=/^@\d+$/.test(a||'')?+a.slice(1):-1;if(i<0||!CORE.c[i])return null;
  return {slug:a,names:[CORE.c[i]],address:'',website:'',synth:1,pub:GAMES.filter(g=>g.pub===i).map(g=>g.i),dev:GAMES.filter(g=>g.dev===i&&g.pub!==i).map(g=>g.i)};}
function screenCompany(c){
  clear();bg(bgFile(4));
  const ids=[...new Set(INCLUDE_DEV_IN_COMPANY_LIST?c.pub.concat(c.dev):c.pub)].sort((a,b)=>a-b);
  const logo=el('div','logo','',{display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',font:'bold 20px FiraXC,Arial',textAlign:'center'});
  logo.textContent=(c.names[0]||c.slug);scene.appendChild(logo);
  const pr=new Image();pr.onload=()=>{logo.textContent='';logo.style.backgroundImage=`url(logos/${c.slug}-logo.webp)`;};if(!c.synth)pr.src=`logos/${c.slug}-logo.webp`;
  scene.appendChild(el('div','addr',esc((c.address||'').split(/\r?\n/).map(x=>x.trim()).join('\n'))));
  scene.appendChild(el('div','url',esc(c.website||'')));
  const ceng=listScreen({st:{top:0,sel:0},N:ids.length,rows:16,x:297,y:93,w:292,back:1,rusSprite:1,help:'msg',tabs:['options','search','firms'],
    rowHTML:i=>`<span class="cc">${esc(GAMES[ids[i]].name)}</span>`,
    game:i=>GAMES[ids[i]],open:i=>go('#/game/'+GAMES[ids[i]].slug),esc:()=>go('#/list')});
  CTX={kind:'company',pos:()=>POS[ids[ceng.st.sel]],cur:()=>ids[ceng.st.sel],show:p=>go('#/game/'+GAMES[ORD[p]].slug),resort:()=>{}};
}

/* ---------- текстовый раздел (основная база и Z-FILEZ) ---------- */
let TINDEX=null;const tcache={};
async function getText(gi,lang){
  if(!TINDEX)TINDEX=gz('tindex');const ix=(await TINDEX)[lang==='rus'?'r':'e'][gi];if(!ix)return null;
  const k=ix[0];if(!tcache[k])tcache[k]=gz('t'+String(k).padStart(3,'0'));return (await tcache[k])[ix[1]];
}
let ZROWS=null;const ztcache={};
async function loadZ(){if(!ZROWS)ZROWS=await gz('zcore');return ZROWS;}
async function getZText(zi,lang){
  const r=ZROWS[zi];if(!ztcache[r[2]])ztcache[r[2]]=gz('zt'+String(r[2]).padStart(3,'0'));return (await ztcache[r[2]])[r[3]][lang==='rus'?0:1];
}
const GLYPH=/[►◄▲▼•◘♫↑↓→←]/g;
async function textScreen(T){
  clear();bg(bgFile(3));
  const TOPY=54,VH=364,LH=15,R=Math.floor(VH/12);   // LH — шаг строки в раскладке 8×16, на экране 12 px (scale .75)
  let top=0,max=0,raw='',lastEnd=0;
  const fmt=t=>esc(t).replace(GLYPH,c=>'<i class="g">'+c+'</i>');
  const vp=el('div','txtv','',px({left:31,top:TOPY,width:566,height:VH}));const tw=el('div','txts'),tx=el('div','txt');tw.appendChild(tx);vp.appendChild(tw);scene.appendChild(vp);
  const TX=615,TY=70,TW=16,TH=323,thumb=el('div','btn scr','',px({left:TX+TW/2-10,top:TY,width:20,height:9}));
  thumb.style.backgroundImage='url(assets/bar_blue.webp)';thumb.style.backgroundSize='100% 100%';
  const hot=el('div','btn scr','',px({left:TX,top:TY,width:TW,height:TH}));scene.appendChild(hot);scene.appendChild(thumb);
  const place=()=>{top=Math.max(0,Math.min(max,top));tx.style.transform=`translateY(${-top*LH}px)`;thumb.style.top=(TY+(max?top/max:0)*(TH-9))+'px';refreshUI();};
  const fromEv=ev=>{const r=scene.getBoundingClientRect(),y=(ev.clientY-r.top)/(r.height/480);const f=Math.max(0,Math.min(1,(y-TY-4.5)/(TH-9)));top=Math.round(f*max);place();};
  hot.onpointerdown=thumb.onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation();const t=ev.currentTarget;t.setPointerCapture(ev.pointerId);fromEv(ev);t.onpointermove=fromEv;t.onpointerup=()=>{t.onpointermove=null;};};
  const by=d=>{top+=d;place();};
  const findText=(q,cs)=>{
    if(!raw||!q)return;const hay=norm(raw,cs),nd=norm(q,cs);
    let i=hay.indexOf(nd,lastEnd);if(i<0&&lastEnd>0)i=hay.indexOf(nd,0);
    if(i<0){(sfx('error'),toast('Ничего не найдено'));return;}
    lastEnd=i+nd.length;
    tx.innerHTML=fmt(raw.slice(0,i))+'<span class="hl">'+fmt(raw.slice(i,i+nd.length))+'</span>'+fmt(raw.slice(i+nd.length));
    const sp=tx.querySelector('.hl');top=Math.max(0,Math.floor(sp.offsetTop/LH)-3);place();};
  const onSearch=()=>showTextSearch(findText);
  const onPrint=()=>showPrint(()=>raw);
  const onSave=()=>showWrite(()=>raw,T.fname);
  chrome({back:1,backTo:T.backTo,backTip:'Назад',help:'text',tabs:['options','search','print','save'],cur:()=>T.cur,rusSprite:1,onText:T.onText,onSearch,onPrint,onSave,
    arrows:{up:()=>by(-R),down:()=>by(R),limUp:()=>top<=0,limDown:()=>top>=max,upTip:'Страница вверх',downTip:'Страница вниз'}});
  ui({sx:608,sy:41,sw:30,sh:30,hover:'button_up_arrow_silver_circle.webp',fn:()=>by(-1),repeat:1,tip:'Строка вверх'});
  ui({sx:608,sy:392,sw:30,sh:30,hover:'button_down_arrow_silver_circle.webp',fn:()=>by(1),repeat:1,tip:'Строка вниз'});
  wheelHandler=d=>by(d*3);
  keyHandler=e=>{const k=e.key;
    if(k==='ArrowDown')by(1);else if(k==='ArrowUp')by(-1);else if(k==='PageDown'||k===' ')by(R);else if(k==='PageUp')by(-R);
    else if(k==='Home'){top=0;place();}else if(k==='End'){top=max;place();}
    else if(k==='Escape'||k==='Backspace')go(T.backTo);else return;e.preventDefault();};
  CTX=T.ctx;
  const t=await T.load();if(location.hash!==T.hash)return;
  raw=t==null?'':t;tx.innerHTML=fmt(raw);
  if(document.fonts&&document.fonts.ready)await document.fonts.ready;
  max=Math.max(0,Math.round(tx.offsetHeight/LH)-R);place();
}
function screenText(g,lang){
  return textScreen({fname:g.name+'.'+(lang==='rus'?'rus':'eng')+'.txt',hash:'#/text/'+g.slug+'/'+lang,load:()=>getText(g.i,lang),backTo:S.from||('#/game/'+g.slug),cur:g,
    ctx:{kind:'text',pos:()=>POS[g.i],cur:()=>g.i,show:p=>go('#/game/'+GAMES[ORD[p]].slug),resort:()=>{}}});
}
async function screenZText(zi,lang){
  await loadZ();const r=ZROWS[zi];
  return textScreen({fname:r[0]+'.'+(lang==='rus'?'rus':'eng')+'.txt',hash:'#/ztext/'+zi+'/'+lang,load:()=>getZText(zi,lang),backTo:'#/zfiles',cur:{z:r[1],slug:null},onText:l=>go('#/ztext/'+zi+'/'+l),
    ctx:{kind:'ztext',pos:()=>zi,cur:()=>zi,show:()=>{},resort:()=>{}}});
}

/* ---------- Z-FILEZ 3 ---------- */
const ZL={top:0,sel:0};
async function screenZList(){
  await loadZ();clear();bg(bgFile(5));
  const open=i=>{const m=ZROWS[i][1];S.from='#/zfiles';
    if(m&1)go('#/ztext/'+i+'/rus');else if(m&2)go('#/ztext/'+i+'/eng');else notice('Все файлы доступны в образе диска');};
  const eng=listScreen({st:ZL,N:ZROWS.length,rows:ROWS,x:22,y:Y0,w:577,help:'msg',tabs:['options','search'],
    onText:lang=>{const i=ZL.sel;S.from='#/zfiles';go('#/ztext/'+i+'/'+lang);},
    rowHTML:i=>{const h=(i===ZL.sel&&HL&&HL.z)?HL:null;const nm=h?hlWrap(ZROWS[i][0],h.st,h.len):esc(ZROWS[i][0]);return `<span class="c1" style="width:560px">${nm}</span>`;},
    game:i=>({z:ZROWS[i][1],slug:null}),open,esc:showExit});
  CTX={kind:'zlist',pos:()=>ZL.sel,cur:()=>ZL.sel,show:(p,hl)=>{HL=hl?Object.assign({z:1},hl):null;ZL.sel=p;eng.ensureVisible();eng.draw();},resort:()=>{}};
}

/* ---------- печать, запись, поиск в тексте ---------- */
/* в DOS-текстах русские слова часто набраны с латинскими «двойниками» (Рyка, кypсоp) — при поиске приводим их к одному виду; длина строки не меняется */
const LK_I={a:'а',b:'в',c:'с',e:'е',h:'н',k:'к',m:'м',o:'о',p:'р',t:'т',x:'х',y:'у','ё':'е'};
const LK_S={a:'а',c:'с',e:'е',k:'к',o:'о',p:'р',x:'х',y:'у',A:'А',B:'В',C:'С',E:'Е',H:'Н',K:'К',M:'М',O:'О',P:'Р',T:'Т',X:'Х','ё':'е','Ё':'Е'};
const norm=(t,cs)=>cs?t.replace(/[aceikopxyABCEHKMOPTXёЁ]/g,c=>LK_S[c]||c):t.toLowerCase().replace(/[abcehkmoptxyё]/g,c=>LK_I[c]||c);
const STC={q:'',cs:0};
function showTextSearch(find){
  ACTIVE_TAB='search';refreshUI();
  let on=STC.cs;const inp=document.createElement('input');inp.type='text';inp.className='sinp sinpt';inp.value=STC.q;inp.spellcheck=false;
  let items=[];
  const m=modal({w:333,h:258,xx:308,img:'SEARCH_T.webp',onYes:()=>{STC.q=inp.value;STC.cs=on;inp.remove();find(STC.q,!!STC.cs);},onNo:()=>inp.remove()});
  Object.assign(inp.style,px({left:m.X+26,top:m.Y+112,width:281,height:22}));m.layer.appendChild(inp);setTimeout(()=>inp.focus(),30);
  const render=()=>{items.forEach(n=>n.remove());items=[];if(on)items.push(m.sprite('checkbox_checked_v1.webp',23,171,11,11));items.push(m.zone(21,168,210,16,()=>{on=on?0:1;render();}));};
  render();
}
function showPrint(getRaw){
  ACTIVE_TAB='print';refreshUI();
  modal({w:333,h:258,xx:308,img:'PRINT.webp',onYes:()=>{
    let pa=document.getElementById('printarea');if(!pa){pa=document.createElement('pre');pa.id='printarea';document.body.appendChild(pa);}
    pa.textContent=getRaw();document.body.classList.add('printing');setTimeout(()=>{window.print();},50);}});
}
addEventListener('afterprint',()=>document.body.classList.remove('printing'));
function showWrite(getRaw,fname){
  ACTIVE_TAB='save';refreshUI();
  const inp=document.createElement('input');inp.type='text';inp.className='sinp sinpw';inp.value=fname;inp.spellcheck=false;
  const m=modal({w:333,h:258,xx:308,img:'WRITE.webp',onYes:()=>{
    const name=(inp.value.trim()||fname).replace(/[\\/:*?"<>|]/g,'_');inp.remove();
    const blob=new Blob(['\ufeff'+getRaw().replace(/\n/g,'\r\n')],{type:'text/plain;charset=utf-8'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);},onNo:()=>inp.remove()});
  Object.assign(inp.style,px({left:m.X+16,top:m.Y+130,width:301,height:20}));m.layer.appendChild(inp);setTimeout(()=>{inp.focus();inp.select();},30);
}

/* ---------- справка ---------- */
function showHelp(kind){
  if(kind==='msg'){
    const m=modal({w:333,h:69,img:'4TH_HELP.webp',noButtons:true,noX:true,keepTab:true,noEnter:true,keys:()=>{m.close();return true;}});
    m.layer.onclick=()=>m.close();setTimeout(()=>m.close(),2000);return;}
  const m=modal({w:640,h:480,img:'help-'+kind+'.webp',noButtons:true,noX:true,keepTab:true,noEnter:true,keys:()=>true});
  m.layer.firstChild.style.display='none';
  ui({parent:m.layer,sx:621,sy:3,sw:16,sh:14,hx:619,hy:1,hw:20,hh:18,hover:'icon_x_small_c.webp',snd:'cancel',fn:m.close,tip:'Закрыть'});
}

/* ---------- экран босса ---------- */
let BOSS=null,MUTE=false;
function showBoss(){
  if(BOSS)return;
  const en=[0,1,2].filter(i=>OPT.boss[i]),list=en.length?en:[0,1,2],k=list[rnd(list.length)];
  const lay=el('div','boss');lay.style.backgroundImage=`url(assets/boss_0${k+1}.webp)`;stage.appendChild(lay);BOSS=lay;MUTE=true;Music.pause();
  const prevR=REFRESH;REFRESH=[];
  const close=()=>{lay.remove();BOSS=null;MUTE=false;Music.play();REFRESH=prevR;refreshUI();};
  const cx=(x,y)=>ui({parent:lay,sx:x,sy:y,sw:16,sh:14,hx:x-1,hy:y-1,hw:18,hh:16,hover:'icon_x_small_c.webp',fn:close,tip:''});
  if(k===0){cx(590,4);cx(606,4);cx(622,4);}
  else if(k===2)cx(622,2);
  else{lay.style.cursor='var(--cur-bar,default)';
    const z=el('div','btn','',px({left:592,top:463,width:48,height:17}));z.onclick=close;lay.appendChild(z);}
}

/* ---------- реклама ---------- */
function screenReklama(){
  clear();bg('reklama.webp');
  const T=[];[20,140,258,378,498].forEach(x=>T.push([x,150,112,102]));
  [20,140,258,378].forEach(x=>T.push([x,258,112,102]));
  [20,140,258,378].forEach(x=>T.push([x,363,112,102]));
  T.push([498,258,112,182]);           // №14: большая картинка про пиво
  T.forEach((r,i)=>{const z=el('div','btn','',px({left:r[0],top:r[1],width:r[2],height:r[3]}));
    z.onclick=()=>{showFull(`assets/reklama${i+1}.webp`);fullState={click:closeFull};};scene.appendChild(z);});
  ui({sx:501,sy:448,sw:112,sh:20,hover:'label_MENU.webp',fn:()=>go('#/menu'),tip:'Меню'});
}

/* ---------- викторина ---------- */
function sha256(str){
  const b=new TextEncoder().encode(str),K=[],H=[];let n=2,c=0;
  while(c<64){let p=true;for(let d=2;d*d<=n;d++)if(n%d===0){p=false;break;}if(p){if(c<8)H.push(Math.floor((Math.sqrt(n)%1)*4294967296)>>>0);K.push(Math.floor((Math.cbrt(n)%1)*4294967296)>>>0);c++;}n++;}
  const l=b.length,t=((l+9+63)>>6)<<6,m=new Uint8Array(t);m.set(b);m[l]=128;const dv=new DataView(m.buffer);dv.setUint32(t-4,(l*8)>>>0);dv.setUint32(t-8,Math.floor(l*8/4294967296));
  const w=new Uint32Array(64),h=Uint32Array.from(H),r=(x,k)=>(x>>>k)|(x<<(32-k));
  for(let o=0;o<t;o+=64){for(let i=0;i<16;i++)w[i]=dv.getUint32(o+i*4);
    for(let i=16;i<64;i++){const a=r(w[i-15],7)^r(w[i-15],18)^(w[i-15]>>>3),e=r(w[i-2],17)^r(w[i-2],19)^(w[i-2]>>>10);w[i]=(w[i-16]+a+w[i-7]+e)>>>0;}
    let [a,b2,c2,d,e,f,g,hh]=h;
    for(let i=0;i<64;i++){const s1=r(e,6)^r(e,11)^r(e,25),ch=(e&f)^(~e&g),t1=(hh+s1+ch+K[i]+w[i])>>>0,s0=r(a,2)^r(a,13)^r(a,22),mj=(a&b2)^(a&c2)^(b2&c2),t2=(s0+mj)>>>0;hh=g;g=f;f=e;e=(d+t1)>>>0;d=c2;c2=b2;b2=a;a=(t1+t2)>>>0;}
    h[0]+=a;h[1]+=b2;h[2]+=c2;h[3]+=d;h[4]+=e;h[5]+=f;h[6]+=g;h[7]+=hh;}
  return [...h].map(x=>(x>>>0).toString(16).padStart(8,'0')).join('');
}
let QDATA=null;
async function screenQuiz(){
  if(!QDATA)QDATA=await gz('quiz');
  clear();bg('VICTOR.webp');
  const Q=QDATA.q.map((q,i)=>({q,i}));for(let i=Q.length-1;i>0;i--){const j=rnd(i+1);[Q[i],Q[j]]=[Q[j],Q[i]];}   // вопросы в случайном порядке
  const st={k:0,asked:0,right:0,done:false};
  ui({sx:16,sy:13,sw:31,sh:36,hover:'button_nav_left_red_circle.webp',fn:()=>go('#/menu'),tip:'В главное меню'});
  const qd=el('div','qq','',px({left:170,top:92,width:440,height:44}));scene.appendChild(qd);
  const c1=el('div','qc qr','0',px({left:556,top:434,width:50,height:18}));const c2=el('div','qc qg','0',px({left:556,top:452,width:50,height:18}));scene.appendChild(c1);scene.appendChild(c2);
  const rows=[];
  [226,263,300,337,373].forEach((y,r)=>{
    const sp=el('div','sp','',px({left:215,top:y-5,width:11,height:11}));sp.style.backgroundImage='url(assets/checkbox_empty_black.webp)';scene.appendChild(sp);
    const tx=el('div','qa','',px({left:230,top:y-10,width:360,height:20}));scene.appendChild(tx);
    const z=el('div','btn','',px({left:212,top:y-11,width:380,height:22}));scene.appendChild(z);
    z.onmouseenter=()=>{if(!tx.textContent)return;sp.style.backgroundImage='url(assets/checkbox_checked_green_a.webp)';};
    z.onmouseleave=()=>{sp.style.backgroundImage='url(assets/checkbox_empty_black.webp)';};
    z.onclick=()=>answer(r);rows.push({sp,tx,z});});
  const show=()=>{const it=Q[st.k];qd.textContent=it.q.t;c1.textContent=st.asked;c2.textContent=st.right;
    rows.forEach((o,r)=>{const t=it.q.a[r];o.tx.textContent=t==null?'':t;o.z.style.display=t==null?'none':'block';o.sp.style.display=t==null?'none':'block';o.sp.style.backgroundImage='url(assets/checkbox_empty_black.webp)';});};
  const answer=r=>{if(st.done)return;const it=Q[st.k],ok=sha256(QDATA.s+'|'+it.i+'|'+r+'|'+it.q.a[r])===it.q.h;
    st.asked++;if(ok)st.right++;
    if(st.k+1<Q.length){st.k++;show();}
    else{st.done=true;
      if(st.right===Q.length){const w=modal({w:257,h:154,img:'WINNER.webp',noButtons:true,noX:true,keepTab:true,noEnter:true,keys:()=>{go('#/menu');return true;}});w.layer.onclick=()=>go('#/menu');return;}
      const m=modal({w:333,h:210,xx:308,xy:7,img:'STATISTK.webp',noLeft:true,keepTab:true,noEnter:false,onYes:()=>go('#/menu'),onNo:()=>go('#/menu')});
      m.layer.appendChild(el('div','qs',String(st.asked),px({left:m.X+155,top:m.Y+51,width:60,height:18})));
      m.layer.appendChild(el('div','qs',String(st.right),px({left:m.X+18,top:m.Y+80,width:60,height:18})));}};
  keyHandler=e=>{if(e.key==='Escape')go('#/menu');};
  show();
}

/* ---------- маршрутизация ---------- */
async function route(){
  const [p,a]=location.hash.replace(/^#\/?/,'').split('/');
  try{
    if(!GAMES)await loadBase();
    if(p==='list')screenList();
    else if(p==='game'&&BY_SLUG.get(a))await screenGame(BY_SLUG.get(a));
    else if(p==='company'&&(COMP_BY_SLUG.get(a)||synthComp(a)))screenCompany(COMP_BY_SLUG.get(a)||synthComp(a));
    else if(p==='text'&&BY_SLUG.get(a))await screenText(BY_SLUG.get(a),location.hash.split('/')[3]==='eng'?'eng':'rus');
    else if(p==='ztext')await screenZText(+a,location.hash.split('/')[3]==='eng'?'eng':'rus');
    else if(p==='zfiles')await screenZList();
    else if(p==='quiz')await screenQuiz();
    else if(p==='reklama')screenReklama();
    else screenMenu();
  }catch(e){const x=document.getElementById('err');x.hidden=false;
    x.textContent=location.protocol==='file:'?'Откройте сайт через http (локальный сервер или хостинг): браузер не даёт читать данные с file://.':e.message;}
}
addEventListener('hashchange',()=>{closeFull();closeShow();route();});
if(!location.hash||location.hash==='#/'||location.hash==='#/menu')runIntro();
route();

/* активный уголок 0,0 7×7: экран босса работает на любом экране */
(function(){const z=document.createElement('div');z.id='bosshot';z.dataset.snd='none';z.onclick=()=>showBoss();stage.appendChild(z);})();
