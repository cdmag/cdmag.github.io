'use strict';
/* Звук, музыка, мозаичные переходы, слайд-шоу «Акелла»/AG и интро. */
const VOLUME={sound:0.4,music:0.4};                                   // громкость: эффекты и музыка (0…1)
const MUSIC_BASE='https://pub-458fa612ee1e4b929955e64ec40245a2.r2.dev/music/other/ge3500/'; // track01.opus … track10.opus
let INTRO_ON=false;

const SFX={};
function sfx(name){
  if(MUTE||OPT.noSound||name==='none')return;
  if(!SFX[name]){SFX[name]=new Audio('assets/snd/'+name+'.mp3');SFX[name].preload='auto';}
  const a=SFX[name].cloneNode();a.volume=VOLUME.sound;a.play().catch(()=>{});
}
['click','photo','ok','cancel','error'].forEach(n=>{SFX[n]=new Audio('assets/snd/'+n+'.mp3');SFX[n].preload='auto';});
/* щелчок по любой активной области; у кнопок с другим звуком стоит data-snd */
document.addEventListener('pointerdown',e=>{
  if(e.button)return;const t=e.target.closest&&e.target.closest('.btn,.row,.crow,.cam,.blue,.clk,.hs,#bosshot');
  if(!t||(t._active&&!t._active()))return;sfx(t.dataset.snd||'click');
},true);

const Music={
  a:new Audio(),queue:[],pos:0,cur:-1,started:false,errors:0,extra:[],
  build(){
    const q=OPT.tracks.map((on,i)=>on?i:-1).filter(i=>i>=0).concat(this.extra);   // бонусные треки (id 10…12), включённые кодами, остаются в плейлисте
    if(OPT.rnd)for(let i=q.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q[i],q[j]]=[q[j],q[i]];}
    this.queue=q;this.pos=0;},
  load(i){this.cur=i;this.a.src=MUSIC_BASE+(i>=10?'bonus'+(i-9):'track'+String(i+1).padStart(2,'0'))+'.opus';},
  bonus(n){const id=9+n;                                              // код: играет бонус-трек до конца, потом плейлист; трек добавляется в плейлист
    if(!this.extra.includes(id)){this.extra.push(id);const at=OPT.rnd?this.pos+Math.floor(Math.random()*(this.queue.length-this.pos+1)):this.queue.length;this.queue.splice(at,0,id);}
    this.start();this.load(id);this.play();},
  reset(){this.a.pause();this.started=false;this.cur=-1;this.extra=[];this.queue=[];this.pos=0;this.errors=0;},
  play(){
    if(!this.started||MUTE||OPT.noMusic||this.cur<0)return;
    this.a.volume=VOLUME.music;
    this.a.play().catch(err=>{if(err.name!=='NotAllowedError')return;       // автозапуск запрещён: ждём первого действия
      const retry=()=>{removeEventListener('pointerdown',retry,true);removeEventListener('keydown',retry,true);this.play();};
      addEventListener('pointerdown',retry,true);addEventListener('keydown',retry,true);});},
  next(){
    if(!this.queue.length){this.cur=-1;this.a.pause();return;}
    if(this.pos>=this.queue.length)this.build();
    this.load(this.queue[this.pos++]);this.play();},
  start(){if(this.started||INTRO_ON)return;this.started=true;this.build();this.next();},
  pause(){this.a.pause();},
  apply(){                                                          // после «Опций»
    if(!this.started)return;this.build();
    if(OPT.noMusic){this.a.pause();return;}
    if(this.cur<0||!(this.cur>=10||OPT.tracks[this.cur]))this.next();else{this.pos=Math.max(0,this.queue.indexOf(this.cur)+1);this.play();}}
};
Music.a.addEventListener('ended',()=>Music.next());
Music.a.addEventListener('playing',()=>{Music.errors=0;});
Music.a.addEventListener('error',()=>{if(++Music.errors<=Music.queue.length)Music.next();});

/* ---------- мозаика ---------- */
const loadImg=url=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=url;});
async function mosaic(url,done,ms=700){
  const img=await loadImg(url);
  if(!img){done&&done();return;}
  const c=document.createElement('canvas');c.className='mosaic';c.width=640;c.height=480;stage.appendChild(c);
  const x=c.getContext('2d'),T=32,cells=[];
  for(let j=0;j<480/T;j++)for(let i=0;i<640/T;i++)cells.push([i*T,j*T]);
  for(let i=cells.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]];}
  const kx=img.width/640,ky=img.height/480;let n=0;const t0=performance.now();
  await new Promise(res=>{const step=()=>{                           // таймер, а не rAF: не замирает в фоновой вкладке
    const want=Math.min(cells.length,Math.ceil((performance.now()-t0)/ms*cells.length));
    for(;n<want;n++){const [a,b]=cells[n];x.drawImage(img,a*kx,b*ky,T*kx,T*ky,a,b,T,T);}
    if(n<cells.length)setTimeout(step,16);else res();};step();});
  done&&done();c.remove();
}

/* ---------- слайд-шоу «Акелла» и AG ---------- */
const THANKS=['Привет !','','Александре Стекольщиковой','Александру Купцову','Алексею Голубеву','Алексею Любчикову','Владимиру Альбертьяну',
  'Денису Борнякову','Жене Борисову (АКА Manowar]','Кириллу Бокуняеву','Ксюше Кнорpe','Насте Агаповой','Сергею Куприну',
  'и всем остальным моим друзьям и знакомым !'];
const SHOWS={
  akella:{slides:['akella-promo1.webp','akella-promo2.webp'],end:['reklama.webp','#/reklama']},
  ag:{slides:[1,2,3,4,5,6].map(n=>`credits${n}.webp`),end:['mainmenu.webp','#/menu']}
};
let SHOW=null;
function closeShow(){if(SHOW){SHOW.el.remove();SHOW=null;}}
async function openShow(kind){
  if(SHOW)return;const S_=SHOWS[kind],box=el('div','show clk');let k=0,busy=true;
  SHOW={el:box};const prevK=keyHandler;keyHandler=()=>{};
  const put=i=>{box.innerHTML='';box.appendChild(el('div','simg','',{backgroundImage:`url(assets/${S_.slides[i]})`}));
    if(S_.slides[i]==='credits2.webp'){
      const vp=el('div','roll'),tx=el('div','rolltx',THANKS.map(t=>`<div>${esc(t)||'&nbsp;'}</div>`).join(''));vp.appendChild(tx);box.appendChild(vp);
      requestAnimationFrame(()=>{const h=tx.offsetHeight;tx.animate([{transform:'translateY(134px)'},{transform:`translateY(${-h}px)`}],{duration:(134+h)/24*1000,iterations:Infinity});});}};
  const mine=SHOW;
  await mosaic('assets/'+S_.slides[0],()=>{if(SHOW!==mine)return;stage.appendChild(box);put(0);});busy=false;
  box.onclick=async()=>{
    if(busy)return;busy=true;
    if(k+1<S_.slides.length){k++;await mosaic('assets/'+S_.slides[k],()=>put(k));busy=false;}
    else await mosaic('assets/'+S_.end[0],()=>{closeShow();keyHandler=prevK;if(location.hash!==S_.end[1])go(S_.end[1]);});
  };
}

/* ---------- интро ---------- */
function runIntro(){
  INTRO_ON=true;
  const box=el('div','intro');stage.appendChild(box);
  const v=document.createElement('video');v.src='assets/intro/intro.webm';v.playsInline=true;v.preload='auto';v.volume=VOLUME.sound;v.muted=!!OPT.noSound;box.appendChild(v);
  let over=false,playing=false,timers=[],booting=true,vBad=false;
  const wait=ms=>new Promise(r=>timers.push(setTimeout(r,ms)));
  const finish=()=>{if(over)return;over=true;timers.forEach(clearTimeout);v.pause();box.remove();
    document.querySelectorAll('canvas.mosaic').forEach(c=>c.remove());removeEventListener('keydown',onKey,true);INTRO_ON=false;Music.start();};
  const onKey=e=>{e.stopPropagation();e.preventDefault();if(e.key==='Escape')finish();else if(booting)endBoot();};
  addEventListener('keydown',onKey,true);
  const show=f=>mosaic('assets/intro/'+f,()=>{if(!over){box.innerHTML='';box.appendChild(el('div','simg','',{backgroundImage:`url(assets/intro/${f})`}));}});
  const after=async()=>{await wait(500);if(over)return;await show('intro1.webp');await wait(2000);if(over)return;await show('intro2.webp');await wait(2000);if(over)return;
    await mosaic('assets/mainmenu.webp',finish);};
  let done=false;const next=()=>{if(!done){done=true;after();}};
  v.onended=next;v.onerror=()=>{vBad=true;if(!booting)next();};
  const start=()=>v.play().then(()=>{playing=true;box.querySelector('.press')?.remove();}).catch(err=>{
    if(err.name==='NotAllowedError'){if(!box.querySelector('.press'))box.appendChild(el('div','press','Нажмите, чтобы начать'));}else next();});
  box.onclick=()=>{if(booting){endBoot();return;}if(!playing&&!done)start();else finish();};
  /* ---------- экран загрузки в стиле DOS (до заставки): консольное сообщение → VFS/Sound → Loading с точками → Initialization complete ---------- */
  const boot=el('div','boot');box.appendChild(boot);
  const endBoot=()=>{if(!booting)return;booting=false;boot.remove();if(vBad)next();else start();};
  const bootScreen=async()=>{
    const ok=async ms=>{await wait(ms);return booting&&!over;};
    timers.push(setTimeout(endBoot,12000));                                  // страховка: загрузка не может висеть бесконечно
    await Promise.race([document.fonts.load('16px GE3500','Aa Яя').catch(()=>{}),wait(1500)]);
    if(!booting||over)return;
    // точки отражают реальную загрузку: шрифты, фоны, база, видео интро
    const tasks=[...FONT_SPECS.map(f=>document.fonts.load(f,'ААяя Aa09 ─')),...BG_FILES.map(bgReady),
      new Promise(r=>{const t=setInterval(()=>{if(typeof GAMES!=='undefined'&&GAMES&&GAMES.length){clearInterval(t);r();}},50);timers.push(t);}),
      new Promise(r=>{if(v.readyState>=3)return r();v.addEventListener('canplay',r,{once:true});v.addEventListener('error',r,{once:true});timers.push(setTimeout(r,5000));})];
    let loaded=0;tasks.forEach(p=>Promise.resolve(p).catch(()=>{}).then(()=>{loaded++;}));
    // консольное сообщение выводится кусками с неровными паузами, как при старом DOS/BIOS-старте; всего 1 секунда
    const con=el('div','bt-c');boot.innerHTML='';boot.appendChild(con);
    const T0=performance.now();let at=0;
    for(const [t,ms] of [['GE3500/W32 ',90],['DirectX Engine   ',140],['- 1.07.003 ',60],['with MMX\n',220],['Copyright (c) 1996-98 ',70],['by Alexander M. Albertian\n',260],['All Rights Reserved',160]]){
      con.textContent+=t;at+=ms;if(!await ok(Math.max(0,T0+at-performance.now())))return;}   // расписание по абсолютному времени: нагрузка при старте не растягивает секунду
    boot.innerHTML='<div class="bt-bar">ЭНЦИКЛОПЕДИЯ ИГР 3500 (tm)</div><div class="bt-l"></div><div class="bt-l"></div><div class="bt-l"></div><div class="bt-logo"></div>';
    const [l1,l2,l3]=boot.querySelectorAll('.bt-l');
    const set=(l,c,t)=>{l.className='bt-l '+c;l.textContent=t;};
    set(l1,'g','VFS initialization');if(!await ok(300))return;
    set(l1,'w','VFS initialized successfully');if(!await ok(150))return;
    set(l2,'g','Sound initialization');if(!await ok(300))return;
    set(l2,'w','Sound device - CD quality');if(!await ok(150))return;
    set(l3,'g','Loading');
    const N=24;let dots=0;
    while(dots<N){if(dots<Math.floor(loaded/tasks.length*N)){dots++;l3.textContent='Loading'+'.'.repeat(dots);}if(!await ok(90))return;}
    set(l3,'w','Initialization complete');
    if(!await ok(500))return;
    endBoot();
  };
  bootScreen();
}
