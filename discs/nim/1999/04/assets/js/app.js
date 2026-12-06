var CV = window.CDmagVideo || { begin: function () {}, end: function () {}, url: function (s) { return s; }, watch: function () {} };
document.addEventListener('contextmenu',function(e){e.preventDefault()});
Promise.all([document.fonts.load('400 16px Michroma','Aa'),document.fonts.load('400 16px Arimo','Аа'),document.fonts.load('700 16px Arimo','Аа'),document.fonts.load('400 16px Arimo','Aa'),document.fonts.load('700 16px Arimo','Aa'),document.fonts.load('400 16px "Russo One"','Аа')]).catch(function(){}).finally(function(){document.documentElement.classList.add('fonts-ready')});
var P='assets/img/content/';
var DEMOS=[
{m:['Swarog'],n:'Swarog',g:'Жанр: RTS',d:'Разработчик: Alawar',p:'Издатель: Явь',s:'Системные требования: Pentium 166, 32 Mb RAM, Windows 95',t:'Очередная российская разработка в жанре Strategy. Очередная попытка разработчиков стилилизоваться под "русскую  старину". Будем ждать, может быть выйдет что-нибудь путное.',f:['svarog_screen1','svarog_screen2','svarog_screen3']},
{m:['Quake 3: Arena'],n:'Quake 3: Arena',g:'Жанр: FPS',d:'Разработчик: id Software',p:'Издатель: Activision',s:'Системные требования: Pentium 266, 32 Mb RAM, DirectX 6.0, Open-GL',t:'3D-Action. Просто хороший 3D-Action. Ну очень хороший 3D-Action. В общем, если вы не знаете, что это такое, то мы вам здесь ничем помочь не можем. Клинический диагноз.',f:['q3test_screen1','q3test_screen2','q3test_screen3']},
{m:['Descent 3'],n:'Descent III',g:'Жанр: 3D-Action',d:'Разработчик: Outrage Entertainment',p:'Издатель: Interplay',s:'Системные требования: Pentium II 266, 64 Mb RAM, DirectX 6.0, D3D',t:'Третья часть знаменитой "битвы с роботами". Превосходное графическое оформление, поддержка большинства 3D-ускорителей, 3D-звук и прочие прелести третьего тысячелетия.',f:['d3d_screen1','d3d_screen2','d3d_screen3']},
{m:['Slave Zero'],n:'Slave Zero',g:'Жанр: 3D-Action',d:'Разработчик: Accolade',p:'Издатель: Accolade',s:'Системные требования: Pentium II 266, 64 Mb RAM, DirectX 6.0, D3D',t:'Дело Лары живет и...тьфу! В общем, еще один 3D-Action, вид сзади-сверху. Огромный робот и куча маленьких людишек. Мощное оружие и не менее мощные противники. Неплохая графика и красивые спецэффекты.',f:['sz_screen1','sz_screen2','sz_screen3']},
{m:['Killer Tanks'],n:'Killer Tanks',g:'Жанр: 3D-Action',d:'Разработчик: Alter Ego',p:'Издатель: ElectroTECH Multimedia',s:'Системные требования: Pentium 233, 32 Mb RAM, DirectX 6.0, D3D',t:'Неплохой 3D-Action, где игроку предоставляется возможность "порулить" многотонным монстром. Добротный графический движок является гордостью разработчиков, а физическая модель заслуживает всяческих похвал.',f:['ktank_screen1','ktank_screen2','ktank_screen3']},
{m:['Gromada'],n:'Громада: Отомщение',g:'Жанр: Arcade',d:'Разработчик: Gromada Inc.',p:'Издатель: Buka Entertainment',s:'Системные требования: Pentium 166, 32 Mb RAM, DirectX 6.0,',t:'Top-down view аркада, с очень симпатичной графикой и красивыми спецэффектами. Игрок получает возможность примерить на себя роль испытателя новых видов боевой техники, высадившись на одной из планет-полигонов.',f:['gromada_screen1','gromada_screen2','gromada_screen3']},
{m:['Russian Roullete 2'],n:'Русская Рулетка 2',g:'Жанр: 3D-Action',d:'Разработчик: Logos Entertainment',p:'Издатель: Buka Entertainмent',s:'Системные требования: Pentium 233, 32 Mb RAM, DirectX 6.0, D3D',t:'Продолжение весьма неординарного клона Descent, сделанного российскими разработчиками. Новый графический движок и улучшенная физическая модель. Еще обещают доработать AI компьютерных противников, но пока сдвигов в этой области не замечено.',f:['rrol_screen1','rrol_screen2','rrol_screen3']},
{m:['Star Wars:','The Gungan Frontier'],n:'The Gungan Frontier',g:'Жанр: Strategy',d:'Разработчик: Lucas Learning',p:'Издатель: Lucas Arts',s:'Системные требования: Pentium 200, 32 Mb RAM, DirectX 6.0',t:'Э-э-э? Дело Лукaса живет и здравствует. Даже в таких мелких игрушечках чувствуется воля великого комбинатора.',f:['gund_screen1','gund_screen2','gund_screen3']},
{m:['Hidden and Dangerous'],n:'Hidden and Dangerous',g:'Жанр: 3D-Action',d:'Разработчик: Take 2 Interactive',p:'Издатель: TalonSoft',s:'Системные требования: Pentium 233, 32 Mb RAM, DirectX 6.0, D3D',t:'Попытка известного издателя воргеймов, создать нечто класса Spec-Ops. Или даже лучше. Во всяком случае, демка оставляет весьма благоприятные впечатления.',f:['hdd_screen1','hdd_screen2','hdd_screen3']},
{m:['Shadow Company'],n:'Shadow Company',g:'Жанр: Strategy',d:'Разработчик: Sinister Games',p:'Издатель: Interactive Magic',s:'Системные требования: Pentium II 266, 64 Mb RAM, DirectX 6.0, D3D',t:'Трехмерная стратегия а-ля Commandos, с весьма претенциозной графикой. Вы управляете небольшим отрядом, и используя тактические преимущества, должны вырезать численно превосходящего вас противника.',f:['sc1','sc2','sc3']},
{m:['Street Wars'],n:'Street Wars',g:'Жанр: Strategy',d:'Разработчик: Studio 3 Interactive',p:'Издатель: Studio 3 Interactive',s:'Системные требования: Pentium 200, 32 Mb RAM, DirectX 6.0',t:'Еще одна "гангстерская" стратегия, правда, приправленная изрядной долей юмора. Приятная рисованная графика и комичные персонажи, незамысловатый сюжет и прочие мелкие радости.',f:['sw_screen1','sw_screen2','sw_screen3']}
];
var FILES=[
{m:['AD&D'],n:'AD&D',t:'Подборка разнообразных файлов, связанных с AD&D. Правила, описания, справочные материалы, программы и восемь десятков игровых модулей для групп разной степени крутости. В том числе и на русском языке (из коллекции Chaos Mage, расположенной на сайте rpg.gamenavigator.com).'},
{m:['Adobe Acrobat Reader 4.0'],n:'Adobe Acrobat Reader 4.0',t:'Программа, позволяющая читать файлы формата .PDF, который используется для создания электронных копий книг, руководств, схем и пр. На этом диске такие файлы есть в разделе AD&D.'},
{m:['AVP Toolkits'],n:'Антивирусы Каcперского',t:'avpo2000.exe - Plug-in для MS Office 2000; avp30lit.zip - AVPLite Version 3.0 Build 129 для DOS; avp30w32.zip - AntiViral Toolkit Pro для Windows 95/98/NT, версия 3.0 Build 129; patch1.zip - Патч для AntiViral Toolkit Pro для Windows 95/98/NT. Устраняет ошибку в 129 билде, связанную с невозможностью AVP сканера загрузить файл с русским интерфейсом; nocih.exe - Антивирус для борьбы с новой версией CIH "Чернобыль".'},
{m:["Baldur's Gate Patch"],n:"Baldur's Gate Patch ver. 1297",t:'Данный патч исправляет ряд мелких багов, а также повышает стабильность игры при установке Tales of the Coast.'},
{m:['Bullet Proof FTP v. 1.12'],n:'Bullet Prof Ftp',t:'Последняя версия одного из лучших shareware FTP-клиентов с автоматическим возобновлением скачивания файлов после реконнекта.'},
{m:['Cheat'],n:"Cheats' Book",t:'Выполненный в форме справочного файла Windows сборник читов для 432 игрушек - Absolute Cheat Maj 1999. Freeware.'},
{m:['Forte Free Agent'],n:'Forte Free Agent',t:'32-битная версия (v. 1.11/32) популярной программы для чтения сообщений новостных сайтов в оффлайне.'},
{m:['HyperSnap-DX Pro v. 3.40'],n:'HyperSnap-DX Pro',t:'Отличный граббер экранов, позволяющий снимать скриншоты для игр, использующих DirectX или  3Dfx GLIDE. Разнообразные функции, удобные шорткаты, автоматический съем картинок в различных форматах и т.д. Shareware, незарегистрированная версия оставляет на screenshot’ах подпись.'},
{m:['ICQ'],n:'ICQ 99',t:'Последняя бета-версия популярного он-лайнового пейджера.'},
{m:['Magic Suitcase v. 5.0'],n:'Magic Suitcase v. 5.0',t:'Программа, которая очень пригодится любителям Magic the Gathering. С ее помощью можно получить справку по любой карте любого издания, вести учет карт из собственной коллекции, сформировать сбалансированную колоду, протестировать ее и т.д.'},
{m:['Netscape Navigator'],n:'Netscape Navigator',t:'Если у вас нет желания устанавливать Netscape Communicator в полном объеме - можно ограничиться последней версией Netscape Navigator 4.08.'},
{m:['The Bat v. 1.32'],n:'The Bat v. 1.32',t:'Программа shareware (без регистрации функционирует в течение 30 дней), которая рекомендуется для работы с электронной почтой всей русскоязычной общественности. Основное достоинство - удобный сервис, включающий множество перекодировок, позволяющих в большинстве случаев распознавать нечитабельный бред, который иногда приходит по "мылу". Мультиязычная поддержка.'},
{m:['WinAMP Skin Wizard 1.1'],n:'WinAMP Skin Wizard 1.1',t:'Программа для создания скинов для WinAMP.'},
{m:['Windows Media Player'],n:'Windows Media Player',t:'Свежая версия универсального мультимедийного проигрывателя под Windows 95.'},
{m:['zMUD v. 5.53'],n:'zMUD v. 5.53',t:'Один из лучших shareware клиентов для онлайнового баловства с MUD’ами.'}
];
var stage=document.querySelector('.stage');
var list=document.querySelector('.list');
var info=document.querySelector('.info');
var thumbs=document.querySelectorAll('.thumb');
var viewer=document.querySelector('.viewer');
var items=[];
function url(f){return 'url('+P+f+'.webp)'}
function select(e,btn){
items.forEach(function(b){b.classList.toggle('is-sel',b===btn)});
info.querySelector('h2').textContent=e.n;
['g','d','p','s'].forEach(function(k){var el=info.querySelector('.'+k);el.hidden=!e[k];el.textContent=e[k]||''});
var ds=info.querySelector('.desc');ds.textContent=e.t;ds.style.marginTop=e.g?'':'0';
if(e.f)thumbs.forEach(function(t,k){t.style.backgroundImage=url(e.f[k]);t.dataset.f=e.f[k]});
stage.classList.toggle('no-thumbs',!e.f);
stage.classList.add('has-sel');
}
var MOVIES=[
{m:['Planescape Tourment'],v:'https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239152&hd=3&autoplay=1'},
{m:['Anachronox'],v:'https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239149&hash=0a5e3b93a96bde24&hd=3&autoplay=1'},
{m:['Wheel of Time'],v:'https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239150&hash=7cce12a43fdce307&hd=3&autoplay=1'},
{m:['Phantom Menance:','Star Wars Trailer'],v:'https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239151&hash=0ee1e37e06983573&hd=3&autoplay=1'}
];
var mlist=document.querySelector('.mlist');
var flist=document.querySelector('.flist');
var vi=document.querySelector('.vi');
var player=document.querySelector('.player');
var dim=document.querySelector('.dim');
var inst=document.querySelector('.install');
var tm=0;
function fill(b,lines){
lines.forEach(function(line,k){
if(k)b.appendChild(document.createElement('br'));
line.split(/([a-zа-яё]+)/).forEach(function(p,j){
if(!p)return;
if(j%2){var c=document.createElement('span');c.className='sc';c.textContent=p;b.appendChild(c)}else b.appendChild(document.createTextNode(p));
});
});
}
function mk(lines,click){
var b=document.createElement('button');
b.type='button';b.className='li';
fill(b,lines);
b.addEventListener('click',click);
return b;
}
function closePlayer(){player.classList.remove('is-open','is-splash');player.textContent='';CV.end()}
function hideMsg(){clearTimeout(tm);dim.classList.remove('is-open');inst.classList.remove('is-msg')}
function reset(){
stage.classList.remove('is-demos','is-movies','is-files','is-bonus','has-sel','no-thumbs');
setBonusOpen(false);
items.forEach(function(b){b.classList.remove('is-sel')});
viewer.classList.remove('is-open');
closePlayer();hideMsg();
}
function play(src){
var f=document.createElement('iframe');
f.setAttribute('referrerpolicy','no-referrer');
f.setAttribute('allow','autoplay; encrypted-media; fullscreen; picture-in-picture; screen-wake-lock;');
f.setAttribute('frameborder','0');
f.setAttribute('allowfullscreen','');
f.src=CV.url(src);
player.appendChild(f);
player.classList.add('is-open');
CV.begin('video');CV.watch(f,'video');
return f;
}
function build(box,arr){arr.forEach(function(e){var b=mk(e.m,function(){select(e,b)});box.appendChild(b);items.push(b)})}
build(list,DEMOS);build(flist,FILES);
MOVIES.forEach(function(e){mlist.appendChild(mk(e.m,function(){click();play(e.v)}))});
document.querySelector('.menu .demos').addEventListener('click',function(){reset();stage.classList.add('is-demos')});
document.querySelector('.menu .movies').addEventListener('click',function(){reset();stage.classList.add('is-movies')});
document.querySelector('.menu .files').addEventListener('click',function(){reset();stage.classList.add('is-files')});
document.querySelector('.menu .internet').addEventListener('click',function(){window.open('https://web.archive.org/web/199904/http://195.2.82.5/chat','_blank','noopener')});
document.querySelector('.menu .exit').addEventListener('click',reset);
thumbs.forEach(function(t){t.addEventListener('click',function(){vi.style.backgroundImage=url(t.dataset.f);viewer.classList.add('is-open')})});
viewer.addEventListener('click',function(){viewer.classList.remove('is-open')});
player.addEventListener('click',function(e){if(e.target===player)closePlayer()});
var snd=new Audio('assets/sound/click.mp3');
snd.volume=0.4;
function click(){try{snd.currentTime=0;var r=snd.play();if(r&&r.catch)r.catch(function(){})}catch(e){}}
function showMsg(){click();clearTimeout(tm);dim.classList.add('is-open');tm=setTimeout(hideMsg,1200)}
inst.addEventListener('click',function(){inst.classList.add('is-msg');showMsg()});
document.querySelector('.nip').addEventListener('click',showMsg);
document.querySelector('.kick').addEventListener('click',showMsg);
document.querySelector('.bonus').addEventListener('click',function(){reset();stage.classList.add('is-bonus');setBonusOpen(true)});
dim.addEventListener('click',hideMsg);
document.addEventListener('keydown',function(e){if(e.key==='Escape'){viewer.classList.remove('is-open');closePlayer();hideMsg()}});
function startSplash(withApi){
if(!player.classList.contains('is-splash'))return;
var f=play('https://vk.ru/video_ext.php?oid=-240437459&id=456239153&hash=ec1978feb1959df2&hd=3&autoplay=1'+(withApi?'&js_api=1':''));
if(!withApi)return;
var done=false;
function finish(){
if(done)return;
done=true;
setTimeout(function(){if(player.contains(f))closePlayer()},2000);
}
var vp=VK.VideoPlayer(f);
vp.on('ended',finish);
vp.on('timeupdate',function(st){if(st&&st.duration>0&&st.time>=st.duration-0.5)finish()});
}
try{
if(!sessionStorage.getItem('nim-1999-04-splash')){
sessionStorage.setItem('nim-1999-04-splash','1');
player.classList.add('is-splash','is-open');
CV.begin('video');
var api=document.createElement('script');
api.src='https://vk.ru/js/api/videoplayer.js';
api.onload=function(){startSplash(true)};
api.onerror=function(){startSplash(false)};
document.head.appendChild(api);
}
}catch(e){}
window.setBonusOpen=function(open){document.querySelector('.bonus').classList.toggle('is-open',!!open)};
