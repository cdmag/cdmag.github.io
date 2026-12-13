const DATA=(()=>{
'use strict';
const S=2;
const UI='assets/img/ui/',CT='assets/img/content/',SN='assets/sound/';
const DOORS=[
 {f:'gatesleft03.webp',x:293,w:145,g:0,to:149},
 {f:'gatesleft02.webp',x:167,w:148,g:1,to:19},
 {f:'gatesleft01.webp',x:-1,w:197,g:2,to:-197},
 {f:'gatesright03.webp',x:376,w:141,g:0,to:515},
 {f:'gatesright02.webp',x:493,w:145,g:1,to:641},
 {f:'gatesright01.webp',x:607,w:193,g:2,to:800}
];
const FRAMES=['btn01.jpg','btn02.jpg','btn03.jpg','btn04.jpg'];
const SOUNDS=['bkg','lhit','stndr1','ddoor2','drclos4'];
const EXIT_SEQ=['philips_screen.webp','techmarket_screen.webp','viewsonic_screen.webp','uralad.webp','omdad.webp','exit_screen.webp'];
const AD_MS=8250;

const DEMOS=[
 ['annodem',1,'Anno 1602','ann',6,null],['descdem',1,'Descent 3','desc',6,'techmarket_screen.webp'],
 ['lapddem',2,'Future Cop: L.A.P.D.','lapd',6,null],['hgdem',1,'Heavy Gear II','hgear',6,null],
 ['kqdem',2,'King\u2019s Quest: Mask of Eternity','kq',6,null],['motordem',1,'Moto Racer 2','mracer',6,null],
 ['powersdem',1,'Powerslide','powers',6,null],['requdem',2,'Requiem: Avenging Angel','req',6,null],
 ['rsqdem',2,'Star Wars: Rogue Squadron 3D','rogs',6,null],['redgdem',1,'Redguard','redgu',6,'uralad.webp'],
 ['setdem',1,'The Settlers 3','settl',6,'philips_screen.webp'],['thidem',2,'Thief: The Dark Project','thie',6,'zenon.webp'],
 ['uprdem',2,'Uprising 2: Lead and Destroy','upr',6,null],['warzdem',1,'Warzone 2100','warz',6,'omdad.webp'],
 ['wwdem',1,'WWII Fighters','ww2',6,null],['pildem',3,'Братья Пилоты','pilot',4,'viewsonic_screen.webp'],
 ['pgdem',1,'Демки от ПэЖэ',null,0,'worldcraft_screen.webp']
];
const PATCHES=[
 ['bloodptc','Blood 2: The Chosen'],['deltaptc','Delta Force'],['f15ptc','F-15'],['fall2ptc','Fallout 2'],
 ['halfptc','Half-Life'],['iafptc','Israeli Air Force'],['kq8ptc','King\u2019s Quest 8: Mask of Eternity'],
 ['monacoptc','Monaco Grand Prix Racing Simulation 2'],['monstptc','Monster Truck Madness 2'],['rt2ptc','Railroad Tycoon 2'],
 ['sinptc','SiN'],['nfs3ptc','The Need For Speed 3'],['settptc','The Settlers 3'],['tr3ptc','Tomb Raider 3'],
 ['tresptc','Trespasser'],['chaosptc','Warhammer 40,000: Chaos Gate']
];
const UTILS=[
 ['acdseeutl',150,20,'ACDSee 3.0'],['wcutl',178,24,'Worldcraft 2.0'],['monitutl',208,42,'Утилиты для работы с мониторами'],
 ['netscutl',253,26,'Netscape Communicator 4.5'],['regetutl',284,24,'ReGet 1.3.2 Pro'],['ziputl',313,26,'WinZip 7.0']
];
const TL={
 open:{snd:[['stndr1',0],['stndr1',1.12],['ddoor2',1.97],['stndr1',2.55],['stndr1',3.67],['ddoor2',4.58],['stndr1',5.16],['stndr1',6.28],['drclos4',7.86]],
  mot:[{at:.06,dur:1.9,g:0,dir:1},{at:2.61,dur:2,g:1,dir:1},{at:5.25,dur:2.65,g:2,dir:1}]},
 close:{snd:[['stndr1',0],['stndr1',1.12],['ddoor2',2.7],['stndr1',3.23],['stndr1',4.36],['ddoor2',5.28],['stndr1',5.85],['stndr1',6.98],['drclos4',7.8]],
  mot:[{at:.06,dur:2.65,g:2,dir:-1},{at:3.29,dur:2,g:1,dir:-1},{at:5.91,dur:1.9,g:0,dir:-1}]}
};
const BONUS_ADS={i76:'i82ad_screen.webp',outlaws:'indi_ad.webp'};
const VOLUME={bgm:.2,sfx:.3};
const MSG={install:['Все файлы доступны в образе диска',2000],play:['Музыка включается в плеере слева от оболочки',4000]};
return {S,UI,CT,SN,DOORS,FRAMES,SOUNDS,EXIT_SEQ,AD_MS,DEMOS,PATCHES,UTILS,TL,BONUS_ADS,VOLUME,MSG};
})();
