/* Обложки рисуются на canvas (а не <img>/фон), чтобы браузерные расширения не показывали на них свой тулбар */
(function(){
  var c=document.getElementById('mags'), im=new Image();
  im.onload=function(){c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);};
  im.src='assets/img/ui/cover-mag.webp';
})();

var CV = window.CDmagVideo || {begin(){},end(){},url:s=>s,watch(){}};
const DEMOS = [
 {
  "label": "Air Hockey",
  "name": "Air Hockey",
  "meta": [
   "Жанр: Arcade",
   "Разработчик: Psi-Games",
   "Издатель: Psi-Games",
   "Системные требования: Pentium 90, 16 Mb RAM, Windows 95"
  ],
  "desc": "Вы когда-нибудь видели воздушный хоккей? Это такой столик с очень гладкой поверхностью, по которому два игрока гоняют специальными битами плоскую шайбу, стремясь засадить ее в ворота противника. Так вот, здесь то же самое, но на компьютере."
 },
 {
  "label": "Battlezone: The Red Odyssey",
  "name": "The Red Odyssey",
  "meta": [
   "Жанр: Strategy",
   "Разработчик: Team Evolve",
   "Издатель: Team Evolve",
   "Системные требования: Pentium-166, 16 MB RAM, Win 95/98, DirectX 5+"
  ],
  "desc": "Официальный набор миссий к Battlezone."
 },
 {
  "label": "Desert Fighters",
  "name": "Desert Fighters",
  "meta": [
   "Жанр: FlightSim",
   "Разработчик: Dynamix",
   "Издатель: Sierra",
   "Системные требования: Pentium 266MHz, 64 MB RAM, Glide or OpenGL Compatible 3D Accelerator"
  ],
  "desc": "Весьма неплохая леталка от Dynamix."
 },
 {
  "label": "Drakan",
  "name": "Drakan",
  "meta": [
   "Жанр: Action/Adventure",
   "Разработчик: Surreal Software",
   "Издатель: Psygnosis",
   "Системные требования: Pentium-166, 32 MB RAM, w/ 4MB, Win 95/98, DirectX 6.0"
  ],
  "desc": "Неплохая фэнтезийная аркада c видом сверху, с весьма симпатичной подружкой в роли главного персонажа."
 },
 {
  "label": "Hell-Copter",
  "name": "Hell-Copter",
  "meta": [
   "Жанр: Arcade",
   "Разработчик: Drago Entertainment",
   "Издатель: UbiSoft",
   "Системные требования: Pentium-166, 16 MB RAM, 3Dfx"
  ],
  "desc": "Представьте себе Jungle Strike с трехмерным антуражем и получите игру, отдаленно напоминающую Hell-Copter."
 },
 {
  "label": "Jack Nicklaus 6",
  "name": "Jack Nicklaus 6",
  "meta": [
   "Жанр: Sport",
   "Разработчик: Hypnos",
   "Издатель: Activision",
   "Системные требования: Pentium-166, 32 MB RAM, mouse, sound board, Windows 95"
  ],
  "desc": "Спортивный симулятор."
 },
 {
  "label": "Need For Speed High Stakes",
  "name": "NFS High Stakes",
  "meta": [
   "Жанр: Driving",
   "Разработчик: Electronic Arts",
   "Издатель: Electronic Arts",
   "Системные требования: Pentium-200, 32 MB RAM, DirectX 6.1"
  ],
  "desc": "NFS - это классика!"
 },
 {
  "label": "Settlers 3",
  "name": "Settlers 3 Multiplayer",
  "meta": [
   "Жанр: Strategy",
   "Разработчик: Blue Byte Software",
   "Издатель: Blue Byte Software",
   "Системные требования: Pentium-100, 32 MB RAM, SVGA w/ 2MB, mouse, Win 95/NT, DirectX 5+"
  ],
  "desc": "Многопользовательская демка известной игры."
 },
 {
  "label": "Sport Cars GT",
  "name": "Sport Cars GT",
  "meta": [
   "Жанр: Racing",
   "Разработчик: Studio 3 Interactive",
   "Издатель: Studio 3 Interactive",
   "Системные требования: Pentium 200, 32 Mb RAM, DirectX 6.0"
  ],
  "desc": "No comments."
 },
 {
  "label": "Star Flee Commander",
  "name": "Starfleet Command",
  "meta": [
   "Жанр: Strategy",
   "Разработчик: QuickSilver Software and 14 East",
   "Издатель: Interplay",
   "Системные требования: Win95, DirectX 6+"
  ],
  "desc": "No comments."
 },
 {
  "label": "Star Wars: Episode I Racer",
  "name": "Episode I - Racer",
  "meta": [
   "Жанр: Arcade",
   "Разработчик: Lucas Arts",
   "Издатель: Lucas Arts",
   "Системные требования: Pentium 200, 32 Mb RAM, Windows 95, D3D"
  ],
  "desc": "Star Wars Racer - новая игра от Lucas Arts с сюжетной привязкой к нашумевшей первой части Star Wars. Гонки на сверхзвуковых шлюпках, масса спецеэффектов, в общем все как обычно - добротно и со вкусом. (!!!) Инсталлировать вручную запуском файла racer.exe из каталога files."
 },
 {
  "label": "Star Wars: Phantom Menace",
  "name": "Phantom Menace",
  "meta": [
   "Жанр: Arcade",
   "Разработчик: Lucas Arts",
   "Издатель: Lucas Arts",
   "Системные требования: Pentium 200, 32 Mb RAM, Windows 95, D3D"
  ],
  "desc": "Еще одна игра по мотивам фильма \"Phantom Menace\". (!!!) Инсталлировать вручную запуском файла pmenace.exe из каталога files."
 },
 {
  "label": "Starsiege",
  "name": "StarSiege",
  "meta": [
   "Жанр: 3D-Action",
   "Sierra On-line",
   "Sierra On-line",
   "Системные требования: Pentium 200, 32 Mb RAM, DirectX 6.0"
  ],
  "desc": "Третья часть серии Earthsiege, великолепного роботосимулятора от Sierra."
 }
];
(function(){
  const stage=document.querySelector('.stage'), menu=document.querySelector('.menu');
  const list=document.getElementById('dList'), info=document.getElementById('dInfo');
  const toast=document.getElementById('toast');
  let timer=null;

  DEMOS.forEach((d,i)=>{
    const li=document.createElement('li'), b=document.createElement('button');
    b.type='button'; b.textContent=d.label;
    b.addEventListener('click',()=>selectDemo(i));
    li.appendChild(b); list.appendChild(li);
  });
  function selectDemo(i){
    const d=DEMOS[i];
    list.querySelectorAll('button').forEach((b,k)=>{
      if(k===i) b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current');
    });
    document.getElementById('dTitle').textContent=d.name;
    const meta=document.getElementById('dMeta'); meta.textContent='';
    d.meta.forEach(t=>{const r=document.createElement('div'); r.textContent=t; meta.appendChild(r);});
    document.getElementById('dDesc').textContent=d.desc;
    info.classList.add('open');
  }

  menu.querySelectorAll('button[data-section]').forEach(b=>{
    b.addEventListener('click',()=>{
      stage.dataset.screen=b.dataset.section;
      menu.classList.add('in-section');
      menu.querySelectorAll('button').forEach(x=>{
        const on=x===b; x.classList.toggle('active',on);
        if(on) x.setAttribute('aria-current','page'); else x.removeAttribute('aria-current');
      });
    });
  });

  menu.querySelectorAll('button[data-url]').forEach(b=>{
    b.addEventListener('click',()=>window.open(b.dataset.url,'_blank','noopener,noreferrer'));
  });
  menu.querySelector('button[data-action="exit"]').addEventListener('click',()=>{
    hideToast();
    stage.removeAttribute('data-screen');
    menu.classList.remove('in-section');
    menu.querySelectorAll('button').forEach(x=>{x.classList.remove('active');x.removeAttribute('aria-current');});
    document.querySelectorAll('.d-info').forEach(x=>x.classList.remove('open'));
    document.querySelectorAll('.d-list button[aria-current]').forEach(x=>x.removeAttribute('aria-current'));
  });

  function hideToast(){clearTimeout(timer);timer=null;toast.classList.remove('show');}
  document.querySelectorAll('.install').forEach(ib=>ib.addEventListener('click',()=>{
    clearTimeout(timer);
    toast.classList.add('show');
    timer=setTimeout(hideToast,1000);
  }));
  toast.addEventListener('click',hideToast);
})();

const FILES = [
 {
  "label": "Audio CD MP3 Studio",
  "name": "Audio CD MP3 Studio",
  "desc": "Данная программа позволит вам с легкостью переписать понравившиеся треки с компакт-диска и преобразовать их в формат Mp3. Интуитивный интерфейс и масса возможностей - вот ее основные достоинства."
 },
 {
  "label": "Download Accelerator",
  "name": "Download Accelerator",
  "desc": "Очередной менеджер скачки, с возможностью перехватывать ссылки на необходимые файлы прямо из браузера. Поддерживает докачку по FTP и HTTP."
 },
 {
  "label": "Lines 98",
  "name": "Lines 98",
  "desc": "Улучшенная и дополненная версия игры Lines. Появилось множество дополнительных режимов. Великолепный способ убить свободное и рабочее время."
 },
 {
  "label": "mIRC",
  "name": "mIRC ver 5.6",
  "desc": "Очередная версия самого популярного IRC-клиента. Как всегда много нового, и как всегда по мелочам."
 },
 {
  "label": "Opera",
  "name": "Opera",
  "desc": "Данная программа ориентирована, в первую очередь, на тех, кому никогда не понадобятся все навороты монстроподобных браузеров от Microsoft и Netscape. Удобный интерфейс, скорость и многофункциональность, а что еще надо? Пользуйтесь Opera."
 },
 {
  "label": "Q3 Video Drivers",
  "name": "Q3 Arena 3Dfx Drivers",
  "desc": "Подборка оптимизированных под Quake 3 Arena драйверов для всех чипсетов от фирмы 3Dfx."
 },
 {
  "label": "Quick Time 4",
  "name": "Quick Time 4",
  "desc": "Мультимедийная библиотека от Apple для работы со стандартом видео Quick Time. На данный момент этот стандарт повсеместно используется для передачи видеоинформации в Интернет. Во время инсталляции требуется скачивание дополнительных файлов из Интернет."
 },
 {
  "label": "Reg Clean",
  "name": "Registry Cleaner",
  "desc": "Полезная утилита для работы с системным реестром, позволяющая удалять оттуда весь ненужный хлам, дабы не загружать систему бесполезной информацией."
 },
 {
  "label": "Sonique",
  "name": "Sonique",
  "desc": "Многофункциональный проигрыватель мультимедийных форматов. На данный момент практически сравнялся по популярности с лидером - Winamp'ом."
 },
 {
  "label": "Windows 98 Lite",
  "name": "Windows 98 Lite",
  "desc": "Данная утилита может пригодиться всем, кто дорожит местом на жестком диске. С помощью Win98lite вы сможете вычистить из системы инсталлируемые по умолчанию компоненты, которые вам абсолютно не нужны."
 },
 {
  "label": "WinRAR 2.05",
  "name": "WinRaR 2.05",
  "desc": "В представлении не нуждается. Версия первой свежести."
 },
 {
  "label": "Yamaha VQF Player",
  "name": "Yamaha VQF Player",
  "desc": "Проигрыватель файлов в формате VQF, сжатых по алгоритму TWIN VQ. Данный стандарт превосходит общепризнанный MP3 по все параметрам, но еще не получил широкого распространения."
 }
];
(function(){
  const list=document.getElementById('fList'), info=document.getElementById('fInfo');
  FILES.forEach((d,i)=>{
    const li=document.createElement('li'), b=document.createElement('button');
    b.type='button'; b.textContent=d.label;
    b.addEventListener('click',()=>{
      list.querySelectorAll('button').forEach((x,k)=>{
        if(k===i) x.setAttribute('aria-current','true'); else x.removeAttribute('aria-current');
      });
      document.getElementById('fTitle').textContent=d.name;
      document.getElementById('fDesc').textContent=d.desc;
      info.classList.add('open');
    });
    li.appendChild(b); list.appendChild(li);
  });
})();

const MOVIES = [
 {
  "label": "Drakan",
  "src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239175&hash=71486226ce81739b&hd=3&autoplay=1"
 },
 {
  "label": "Omikron",
  "src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239173&hash=bc777310244f9b5c&hd=3&autoplay=1"
 },
 {
  "label": "Planet Racer",
  "src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239176&hash=f2cd252e0bccb566&hd=3&autoplay=1"
 },
 {
  "label": "Seed",
  "src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239174&hash=500a67be12a27e92&hd=3&autoplay=1"
 },
 {
  "label": "System Shock 2",
  "src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239172&hash=68ddebb4d73966f8&hd=3&autoplay=1"
 }
];
(function(){
  const list=document.getElementById('mList'), player=document.getElementById('player'), frame=document.getElementById('pFrame');
  MOVIES.forEach(m=>{
    const li=document.createElement('li'), b=document.createElement('button');
    b.type='button'; b.textContent=m.label;
    b.addEventListener('click',()=>openPlayer(m.src));
    li.appendChild(b); list.appendChild(li);
  });
  function openPlayer(src){
    frame.textContent='';
    const f=document.createElement('iframe');
    f.setAttribute('referrerpolicy','no-referrer');
    f.setAttribute('allow','autoplay; encrypted-media; fullscreen; picture-in-picture; screen-wake-lock;');
    f.src=CV.url(src);
    frame.appendChild(f);
    player.classList.add('open');
    CV.begin('video');
    CV.watch(f,'video');
  }
  function closePlayer(){player.classList.remove('open');frame.textContent='';CV.end();}
  player.addEventListener('click',e=>{if(e.target!==frame && !frame.contains(e.target)) closePlayer();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&player.classList.contains('open')) closePlayer();});
})();
