(function () {
const STAGE_W = 1600, STAGE_H = 1200;
const SOUND_BASE = '../../shared/sound/';
const MUSIC_BASE = 'https://pub-458fa612ee1e4b929955e64ec40245a2.r2.dev/music/sbg-gem/1996/07/';
const MUSIC_CREDITS = 'https://pub-458fa612ee1e4b929955e64ec40245a2.r2.dev/music/sbg-gem/1995/02-03/credits.opus';
const TX_DURATION = 1000;
let musicVol = 0.15;
let sfxVol = 0.15;

const stage = document.getElementById('stage');
const viewMenu = document.getElementById('view-menu');
const viewSubmenu = document.getElementById('view-submenu');
const viewViewer = document.getElementById('view-viewer');
const menuImage = document.getElementById('menuImage');
const submenuImage = document.getElementById('submenuImage');
const submenuImg = document.getElementById('submenuImg');
const pageImage = document.getElementById('pageImage');
const edgeTop = document.getElementById('edgeTop');
const edgeBottom = document.getElementById('edgeBottom');
const popupOverlay = document.getElementById('popupOverlay');
const popupImage = document.getElementById('popupImage');
const popupHit = document.getElementById('popupHit');
const videoOverlay = document.getElementById('videoOverlay');
const videoFrameWrap = document.getElementById('videoFrameWrap');
const adInterstitial = document.getElementById('adInterstitial');
const adInterstitialImg = document.getElementById('adInterstitialImg');
const adInterstitialVid = document.getElementById('adInterstitialVid');
const splashOverlay = document.getElementById('splashOverlay');
const splashHit = document.getElementById('splashHit');
const splashImg = document.getElementById('splashImg');
const tallScroll = document.getElementById('tallScroll');
const tallContent = document.getElementById('tallContent');
const tallImage = document.getElementById('tallImage');
const overlayScreen = document.getElementById('overlay-screen');
const txOverlay = document.getElementById('tx-overlay');

let currentView = 'menu';
let currentSubmenuId = null;
let submenuStack = [];
let article = null;
let currentPage = 0;
let nestedParent = null;
let pageHotspotEls = [];
let isScrollMode = false;
let overlayMode = null;
let leftPanelOpen = false;
let rightPanelOpen = false;
let draggingSlider = null;
let txBusy = false;
let adBusy = false;

const music = new Audio();
music.loop = true;
music.volume = musicVol;
let currentTrack = null;

function resolveTrack(trackName) {
  if (!trackName) return null;
  if (trackName === 'credits') return MUSIC_CREDITS;
  if (trackName === 'term') return 'https://pub-458fa612ee1e4b929955e64ec40245a2.r2.dev/music/sbg-gem/1996/04/term.opus';
  if (trackName.indexOf('http') === 0) return trackName;
  return MUSIC_BASE + trackName + '.opus';
}

function playMusic(trackName) {
  if (!trackName) return;
  const fullUrl = resolveTrack(trackName);
  if (currentTrack === fullUrl) {
    if (music.paused) music.play().catch(function () {});
    return;
  }
  currentTrack = fullUrl;
  music.src = fullUrl;
  music.volume = musicVol;
  music.play().catch(function () {});
}
function setMusicVolume(v) {
  musicVol = Math.max(0, Math.min(1, v));
  music.volume = musicVol;
}
function setSfxVolume(v) {
  sfxVol = Math.max(0, Math.min(1, v));
}
function playSfx(name) {
  if (!name) return;
  try {
    const a = new Audio(SOUND_BASE + name);
    a.volume = sfxVol;
    a.play().catch(function () {});
  } catch (e) {}
}

function makeSnap(url, fullH, scrollY) {
  return { url: url, fullH: fullH || STAGE_H, scrollY: scrollY || 0 };
}
function currentSnapshot() {
  if (currentView === 'menu') {
    return makeSnap('assets/img/content/cont_07.webp', STAGE_H, 0);
  }
  if (currentView === 'submenu' && currentSubmenuId && SUBMENUS[currentSubmenuId]) {
    return makeSnap(SUBMENUS[currentSubmenuId].image, STAGE_H, 0);
  }
  if (currentView === 'viewer' && article && article.pages && article.pages.length) {
    if (isScrollMode) {
      const file = article.pages[0] || '';
      const url = file.indexOf('assets/') === 0 ? file : ('assets/img/content/' + file);
      return makeSnap(url, article.height || 3000, tallScroll.scrollTop || 0);
    }
    const file = article.pages[currentPage] || '';
    const url = file.indexOf('assets/') === 0 ? file : ('assets/img/content/' + file);
    return makeSnap(url, STAGE_H, 0);
  }
  return null;
}
function applySnap(el, snap, half) {
  if (!snap || !snap.url) { el.style.backgroundImage = 'none'; return; }
  el.style.backgroundImage = 'url("' + snap.url + '")';
  el.style.backgroundSize = STAGE_W + 'px ' + snap.fullH + 'px';
  el.style.backgroundRepeat = 'no-repeat';
  const y = -(snap.scrollY || 0);
  if (half === 'left') el.style.backgroundPosition = '0px ' + y + 'px';
  else if (half === 'right') el.style.backgroundPosition = '-800px ' + y + 'px';
  else el.style.backgroundPosition = '0px ' + y + 'px';
}
function pickAnim(dir) {
  const types = [0, 1, 2, 3, 4, 5, 6];
  return { type: types[Math.floor(Math.random() * types.length)], dir: dir || 'next' };
}
function runTransition(oldSnap, newSnap, dir, onDone) {
  if (txBusy) { if (onDone) onDone(); return; }
  if (!oldSnap || !newSnap || !oldSnap.url || !newSnap.url) { if (onDone) onDone(); return; }
  if (oldSnap.url === newSnap.url && oldSnap.scrollY === newSnap.scrollY && oldSnap.fullH === newSnap.fullH) {
    if (onDone) onDone();
    return;
  }
  txBusy = true;
  const pick = pickAnim(dir);
  const type = pick.type;
  const duration = TX_DURATION;
  txOverlay.innerHTML = '';
  txOverlay.classList.add('active');

  const finish = function () {
    txOverlay.classList.remove('active');
    txOverlay.innerHTML = '';
    txBusy = false;
    if (onDone) onDone();
  };

  if (type === 0) {
    playSfx('anim1.wav');
    const oldL = document.createElement('div');
    oldL.className = 'tx-layer';
    applySnap(oldL, oldSnap);
    txOverlay.appendChild(oldL);
    const left = document.createElement('div');
    left.className = 'tx-half left';
    applySnap(left, newSnap, 'left');
    left.style.transform = 'translateX(-800px)';
    const right = document.createElement('div');
    right.className = 'tx-half right';
    applySnap(right, newSnap, 'right');
    right.style.transform = 'translateX(800px)';
    txOverlay.appendChild(left);
    txOverlay.appendChild(right);
    left.style.transition = 'transform ' + duration + 'ms ease-in-out';
    right.style.transition = 'transform ' + duration + 'ms ease-in-out';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        left.style.transform = 'translateX(0)';
        right.style.transform = 'translateX(0)';
      });
    });
    setTimeout(finish, duration + 30);
  } else if (type === 1) {
    playSfx('anim2.wav');

    const black = document.createElement('div');
    black.className = 'tx-layer';
    black.style.background = '#000';
    const oldEl = document.createElement('div');
    oldEl.className = 'tx-layer';
    applySnap(oldEl, oldSnap);
    oldEl.style.transformOrigin = 'center center';
    const newEl = document.createElement('div');
    newEl.className = 'tx-layer';
    applySnap(newEl, newSnap);
    newEl.style.transformOrigin = 'center center';
    newEl.style.transform = 'scaleY(0)';
    txOverlay.appendChild(black);
    txOverlay.appendChild(newEl);
    txOverlay.appendChild(oldEl);
    const half = duration / 2;
    oldEl.style.transition = 'transform ' + half + 'ms ease-in';
    newEl.style.transition = 'transform ' + half + 'ms ease-out';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        oldEl.style.transform = 'scaleY(0)';
      });
    });
    setTimeout(function () {
      oldEl.style.display = 'none';
      newEl.style.transform = 'scaleY(1)';
    }, half);
    setTimeout(finish, duration + 30);
  } else if (type === 2) {
    playSfx('anim3.wav');
    const oldEl = document.createElement('div');
    oldEl.className = 'tx-layer';
    applySnap(oldEl, oldSnap);
    const newEl = document.createElement('div');
    newEl.className = 'tx-layer';
    applySnap(newEl, newSnap);
    const from = (pick.dir === 'prev') ? -1200 : 1200;
    newEl.style.transform = 'translateY(' + from + 'px)';
    txOverlay.appendChild(oldEl);
    txOverlay.appendChild(newEl);
    newEl.style.transition = 'transform ' + duration + 'ms ease-out';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        newEl.style.transform = 'translateY(0)';
      });
    });
    setTimeout(finish, duration + 30);
  } else if (type === 3) {
    playSfx('anim4.wav');
    const oldEl = document.createElement('div');
    oldEl.className = 'tx-layer';
    applySnap(oldEl, oldSnap);
    const newEl = document.createElement('div');
    newEl.className = 'tx-layer';
    applySnap(newEl, newSnap);
    newEl.style.transform = 'translateY(1200px)';
    txOverlay.appendChild(oldEl);
    txOverlay.appendChild(newEl);
    newEl.style.transition = 'transform ' + duration + 'ms ease-in-out';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        newEl.style.transform = 'translateY(0)';
      });
    });
    setTimeout(finish, duration + 30);
  } else if (type === 4) {
    playSfx('anim5.wav');
    const oldEl = document.createElement('div');
    oldEl.className = 'tx-layer';
    applySnap(oldEl, oldSnap);
    const newEl = document.createElement('div');
    newEl.className = 'tx-layer';
    applySnap(newEl, newSnap);
    newEl.style.transform = 'translateX(1600px)';
    txOverlay.appendChild(oldEl);
    txOverlay.appendChild(newEl);
    oldEl.style.transition = 'transform ' + duration + 'ms ease-in-out';
    newEl.style.transition = 'transform ' + duration + 'ms ease-in-out';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        oldEl.style.transform = 'translateX(-1600px)';
        newEl.style.transform = 'translateX(0)';
      });
    });
    setTimeout(finish, duration + 30);
  } else if (type === 6) {

    playSfx('anim6.wav');
    const oldL = document.createElement('div');
    oldL.className = 'tx-layer';
    applySnap(oldL, oldSnap);
    txOverlay.appendChild(oldL);
    const left = document.createElement('div');
    left.className = 'tx-half left';
    applySnap(left, newSnap, 'left');
    left.style.transform = 'translateX(-800px)';
    const right = document.createElement('div');
    right.className = 'tx-half right';
    applySnap(right, newSnap, 'right');
    right.style.transform = 'translateX(800px)';
    txOverlay.appendChild(left);
    txOverlay.appendChild(right);
    left.style.transition = 'transform ' + duration + 'ms ease-in-out';
    right.style.transition = 'transform ' + duration + 'ms ease-in-out';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        left.style.transform = 'translateX(0)';
        right.style.transform = 'translateX(0)';
      });
    });
    setTimeout(finish, duration + 30);
  } else {

    const black = document.createElement('div');
    black.className = 'tx-layer';
    black.style.background = '#000';
    black.style.opacity = '0';
    const oldEl = document.createElement('div');
    oldEl.className = 'tx-layer';
    applySnap(oldEl, oldSnap);
    txOverlay.appendChild(oldEl);
    txOverlay.appendChild(black);
    const half = duration / 2;
    black.style.transition = 'opacity ' + half + 'ms linear';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        black.style.opacity = '1';
      });
    });
    setTimeout(function () {
      applySnap(oldEl, newSnap);
      black.style.opacity = '0';
    }, half);
    setTimeout(finish, duration + 30);
  }
}

function fadeBlackBrief(then) {
  if (txBusy) { if (then) then(); return; }
  txBusy = true;
  txOverlay.innerHTML = '';
  const black = document.createElement('div');
  black.className = 'tx-layer'; black.style.background = '#000'; black.style.opacity = '0'; black.style.transition = 'none';
  txOverlay.appendChild(black); txOverlay.classList.add('active');
  void black.offsetWidth;
  black.style.transition = 'opacity 320ms ease-in-out';
  requestAnimationFrame(function () { black.style.opacity = '1'; });
  setTimeout(function () {
    if (then) then();
    setTimeout(function () {
      black.style.opacity = '0';
      setTimeout(function () { txOverlay.classList.remove('active'); txOverlay.innerHTML = ''; txBusy = false; }, 340);
    }, 80);
  }, 340);
}

adBusy = false;
let adOnDone = null;
function showRandomAd(onDone) {
  if (!AD_POOL || !AD_POOL.length) { if (onDone) onDone(null); return; }
  const pool = AD_POOL.filter(function (a) { return a.type === 'img' && !a.special; });
  if (!pool.length) { if (onDone) onDone(null); return; }
  const ad = pool[Math.floor(Math.random() * pool.length)];
  const src = ad.src || '';

  // Interactive ads with hotspots: open as full article pages
  if (src.indexOf('formo_01') >= 0 || src.indexOf('drea1_01') >= 0) {
    const artId = src.indexOf('formo_01') >= 0 ? 'art_46' : 'art_44';
    if (onDone) window._pendingAfterAd = onDone;
    window._adClickGuard = Date.now() + 500;
    openArticle(artId, null, 0);
    return;
  }

  adBusy = true;
  adOnDone = onDone || null;
  window._adClickGuard = Date.now() + 500;

  if (typeof tallDir !== 'undefined') tallDir = 0;
  if (tallScroll) {
    tallScroll.style.overflow = 'hidden';
    tallScroll.style.pointerEvents = 'none';
  }
  closeLeftPanel();
  closeRightPanel();

  adInterstitial.style.opacity = '1';
  adInterstitial.style.transition = '';
  adInterstitial.classList.add('visible');
  adInterstitialImg.style.display = 'none';
  adInterstitialVid.style.display = 'none';
  adInterstitialImg.style.opacity = '0';
  adInterstitialImg.style.transition = 'opacity 0.35s ease';
  adInterstitialImg.style.backgroundImage = 'url("' + src + '")';
  adInterstitialImg.style.backgroundSize = '1600px 1200px';
  adInterstitialImg.style.backgroundPosition = 'center center';
  adInterstitialImg.style.backgroundRepeat = 'no-repeat';
  adInterstitialImg.style.display = 'block';
  requestAnimationFrame(function () {
    adInterstitialImg.style.opacity = '1';
  });
  // no auto-close — only user click / ПКМ / ESC
}
function hideAdInterstitial() {
  if (!adBusy) return;
  const cb = adOnDone;
  adOnDone = null;
  adBusy = false;
  const src = adInterstitialImg.style.backgroundImage;
  let adSrc = null;
  const m = src && src.match(/url\(["']?([^"')]+)/);
  if (m) adSrc = m[1];
  adInterstitial.classList.remove('visible');
  adInterstitialImg.style.backgroundImage = 'none';
  adInterstitialImg.style.opacity = '';
  adInterstitialImg.style.display = 'none';
  if (tallScroll) {
    tallScroll.style.overflow = '';
    tallScroll.style.pointerEvents = '';
  }
  if (cb) cb(adSrc);
}
adInterstitial.addEventListener('click', function (e) {
  e.preventDefault(); e.stopPropagation();
  if (window._adClickGuard && Date.now() < window._adClickGuard) return;
  if (adBusy) hideAdInterstitial();
});

function fitStage() {
  const ww = window.innerWidth, hh = window.innerHeight;
  const scale = Math.min(ww / STAGE_W, hh / STAGE_H);
  stage.style.transform = 'scale(' + scale + ')';
  stage.style.left = ((ww - STAGE_W * scale) / 2) + 'px';
  stage.style.top  = ((hh - STAGE_H * scale) / 2) + 'px';
}
window.addEventListener('resize', fitStage);
fitStage();

function clearHotspots(container) {
  const old = container.querySelectorAll('.hotspot');
  for (let i = 0; i < old.length; i++) old[i].remove();
}

function buildHotspots(container, list, onClick) {
  clearHotspots(container);
  if (!list) return;
  list.forEach(function (hs) {
    const el = document.createElement('div');
    el.className = 'hotspot';
    el.style.left = hs.x + 'px';
    el.style.top = hs.y + 'px';
    el.style.width = hs.w + 'px';
    el.style.height = hs.h + 'px';
    el.dataset.id = hs.id || '';
    el.addEventListener('click', function (e) {
      e.stopPropagation();
      onClick(hs);
    });
    container.appendChild(el);
  });
}

function showView(name) {
  viewMenu.style.display = name === 'menu' ? 'block' : 'none';
  viewSubmenu.style.display = name === 'submenu' ? 'block' : 'none';
  viewViewer.style.display = name === 'viewer' ? 'block' : 'none';
  currentView = name;
}

const MAIN_HOTSPOTS = [{"id": "edit_07", "label": "ОТ РЕДАКЦИИ", "x": 225, "y": 32, "w": 682, "h": 80, "kind": "menu", "music": null}, {"id": "news_07", "label": "НОВОСТИ", "x": 225, "y": 130, "w": 682, "h": 80, "kind": "menu", "music": null}, {"id": "obzor_07", "label": "ОБЗОРЫ", "x": 225, "y": 228, "w": 682, "h": 80, "kind": "menu", "music": null}, {"id": "sol_07", "label": "SOLUTIONS", "x": 225, "y": 325, "w": 682, "h": 80, "kind": "menu", "music": null}, {"id": "che_07", "label": "CHEATS", "x": 225, "y": 422, "w": 682, "h": 80, "kind": "menu", "music": null}, {"id": "art_39", "label": "СТАРОЕ-ДОБРОЕ", "x": 225, "y": 520, "w": 682, "h": 80, "kind": "article", "music": "old"}, {"id": "art_34", "label": "HARDWARE", "x": 225, "y": 618, "w": 682, "h": 80, "kind": "article", "music": "hardw"}, {"id": "art_5", "label": "CHIP & DEL", "x": 225, "y": 712, "w": 682, "h": 80, "kind": "article", "music": "chip_d"}, {"id": "art_33", "label": "FICTION", "x": 225, "y": 815, "w": 682, "h": 80, "kind": "article", "music": "fiction"}, {"id": "rekl_07", "label": "РЕКЛАМА", "x": 225, "y": 912, "w": 682, "h": 80, "kind": "menu", "music": null}, {"id": "demo_07", "label": "ДЕМО-ВЕРСИИ", "x": 225, "y": 1010, "w": 682, "h": 80, "kind": "menu", "music": null}, {"id": "exit", "label": "ВЫХОД", "x": 225, "y": 1108, "w": 682, "h": 52, "kind": "exit", "music": null}];

const SUBMENUS = {"edit_07": {"image": "assets/img/content/edit_07.webp", "hotspots": [{"label": "От редакции", "x": 460, "y": 468, "w": 672, "h": 48, "kind": "article", "music": "intr_edi", "id": "art_30"}, {"label": "E-mail", "x": 460, "y": 542, "w": 672, "h": 48, "kind": "article", "music": "intr_edi", "id": "art_35"}, {"label": "Дистрибьюторы", "x": 460, "y": 618, "w": 672, "h": 48, "kind": "article", "music": null, "id": "magasin"}, {"label": "Credits", "x": 460, "y": 692, "w": 672, "h": 48, "kind": "article", "music": "credits", "id": "art_41"}, {"label": "Dist Sites", "x": 460, "y": 768, "w": 672, "h": 48, "kind": "menu", "music": "intr_edi", "id": "dissites"}]}, "news_07": {"image": "assets/img/content/news_07.webp", "hotspots": [{"label": "News", "x": 460, "y": 545, "w": 672, "h": 48, "kind": "article", "music": "news", "id": "art_47"}, {"label": "Company News", "x": 460, "y": 620, "w": 672, "h": 48, "kind": "article", "music": "news", "id": "art_29"}, {"label": "INTERNET TOP 100", "x": 460, "y": 695, "w": 672, "h": 48, "kind": "menu", "music": "news", "id": "top100_7"}]}, "obzor_07": {"image": "assets/img/content/obzor_07.webp", "hotspots": [{"label": "3D Ultra Pinball: Creep Night", "x": 22, "y": 115, "w": 590, "h": 42, "kind": "article", "music": "arcade", "id": "art_20"}, {"label": "A Fork in The Tale", "x": 22, "y": 188, "w": 590, "h": 42, "kind": "article", "music": "advent", "id": "art_11"}, {"label": "Bedlam", "x": 22, "y": 258, "w": 590, "h": 42, "kind": "article", "music": "action", "id": "art_1"}, {"label": "Cloak: The Naked Mind", "x": 22, "y": 335, "w": 590, "h": 42, "kind": "article", "music": "advent", "id": "art_4"}, {"label": "Comanche III & Armored Fist II", "x": 22, "y": 408, "w": 590, "h": 42, "kind": "article", "music": "simul", "id": "art_2"}, {"label": "Curly's Adventure", "x": 22, "y": 482, "w": 590, "h": 42, "kind": "article", "music": "advent", "id": "art_6"}, {"label": "Cyber Gladiators", "x": 22, "y": 552, "w": 590, "h": 42, "kind": "article", "music": "action", "id": "art_7"}, {"label": "The Elder Scrolls. Part II: DaggerFall", "x": 22, "y": 628, "w": 590, "h": 42, "kind": "article", "music": "rpg", "id": "art_8"}, {"label": "Discworld II: Mission Presumed", "x": 22, "y": 700, "w": 590, "h": 42, "kind": "article", "music": "advent", "id": "art_9"}, {"label": "F-22 Lightning - II", "x": 22, "y": 775, "w": 590, "h": 42, "kind": "article", "music": "simul", "id": "art_32"}, {"label": "Fatty Bear's Birthday Surprise", "x": 22, "y": 848, "w": 590, "h": 42, "kind": "article", "music": "kids", "id": "art_10"}, {"label": "GEX", "x": 22, "y": 920, "w": 590, "h": 42, "kind": "article", "music": "arcade", "id": "art_43"}, {"label": "Harvester", "x": 22, "y": 995, "w": 590, "h": 42, "kind": "article", "music": "advent", "id": "art_12"}, {"label": "Heroes Of Might And Magic II", "x": 22, "y": 1065, "w": 590, "h": 42, "kind": "article", "music": "strat", "id": "art_13"}, {"label": "King's Quest: The Mask of Eternity", "x": 22, "y": 1138, "w": 590, "h": 42, "kind": "article", "music": "advent", "id": "art_14"}, {"label": "Little Big Adventure II", "x": 628, "y": 115, "w": 590, "h": 42, "kind": "article", "music": "advent", "id": "art_15"}, {"label": "Lords Of The Realms II", "x": 628, "y": 185, "w": 590, "h": 42, "kind": "article", "music": "strat", "id": "art_42"}, {"label": "Muppet Treasure Island", "x": 628, "y": 260, "w": 590, "h": 42, "kind": "article", "music": "kids", "id": "art_36"}, {"label": "NHL Hockey'97", "x": 628, "y": 335, "w": 590, "h": 42, "kind": "article", "music": "sport", "id": "art_38"}, {"label": "Noir", "x": 628, "y": 410, "w": 590, "h": 42, "kind": "article", "music": "advent", "id": "art_17"}, {"label": "Norse by Norsewest", "x": 628, "y": 480, "w": 590, "h": 42, "kind": "article", "music": "arcade", "id": "art_18"}, {"label": "Privateer II: The Darkening", "x": 628, "y": 552, "w": 590, "h": 42, "kind": "article", "music": "simul", "id": "art_40"}, {"label": "Pray For Death", "x": 628, "y": 628, "w": 590, "h": 42, "kind": "article", "music": "action", "id": "art_21"}, {"label": "Screamer II", "x": 628, "y": 702, "w": 590, "h": 42, "kind": "article", "music": "simul", "id": "art_23"}, {"label": "Star Control III", "x": 628, "y": 775, "w": 590, "h": 42, "kind": "article", "music": "sc3", "id": "art_22"}, {"label": "Star Fighter 3000", "x": 628, "y": 848, "w": 590, "h": 42, "kind": "article", "music": "simul", "id": "art_26"}, {"label": "Terminator: Skynet Revenge", "x": 628, "y": 922, "w": 590, "h": 42, "kind": "article", "music": "term", "id": "art_25"}, {"label": "The Curse Of Monkey Island", "x": 628, "y": 995, "w": 590, "h": 42, "kind": "article", "music": "advent", "id": "art_16"}, {"label": "The Neverhood", "x": 628, "y": 1065, "w": 590, "h": 42, "kind": "article", "music": "advent", "id": "art_37"}, {"label": "Grand Prix II", "x": 628, "y": 1138, "w": 590, "h": 42, "kind": "article", "music": "simul", "id": "art_31"}, {"label": "ARCADE", "x": 1240, "y": 115, "w": 342, "h": 102, "kind": "menu", "music": null, "id": "arc_07"}, {"label": "ACTION", "x": 1240, "y": 255, "w": 342, "h": 102, "kind": "menu", "music": null, "id": "act_07"}, {"label": "ADVENTURE", "x": 1240, "y": 392, "w": 342, "h": 102, "kind": "menu", "music": null, "id": "adv_07"}, {"label": "STRATEGY", "x": 1240, "y": 530, "w": 342, "h": 102, "kind": "menu", "music": null, "id": "str_07"}, {"label": "SIMULATION", "x": 1240, "y": 668, "w": 342, "h": 102, "kind": "menu", "music": null, "id": "sim_07"}, {"label": "RPG", "x": 1240, "y": 805, "w": 342, "h": 102, "kind": "article", "music": "rpg", "id": "art_8"}, {"label": "SPORTS", "x": 1240, "y": 942, "w": 342, "h": 102, "kind": "article", "music": "sport", "id": "art_38"}, {"label": "FOR KIDS", "x": 1240, "y": 1080, "w": 342, "h": 102, "kind": "menu", "music": null, "id": "f_k_07"}]}, "sol_07": {"image": "assets/img/content/sol_07.webp", "hotspots": [{"label": "Beavis & Butt-Head In Virtual Stupidity", "x": 452, "y": 478, "w": 672, "h": 48, "kind": "article", "music": "sols", "id": "art_0"}, {"label": "Gene Machine", "x": 452, "y": 548, "w": 672, "h": 48, "kind": "article", "music": "sols", "id": "art_27"}, {"label": "Kingdom O'Magic", "x": 452, "y": 618, "w": 672, "h": 48, "kind": "article", "music": "sols", "id": "art_19"}, {"label": "Shivers", "x": 452, "y": 688, "w": 672, "h": 48, "kind": "article", "music": "sols", "id": "art_24"}, {"label": "Three Skulls Of The Toltecs", "x": 452, "y": 758, "w": 672, "h": 48, "kind": "article", "music": "sols", "id": "art_28"}]}, "che_07": {"image": "assets/img/content/che_07.webp", "hotspots": [{"label": "Monty Python", "x": 78, "y": 452, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3"}, {"label": "Fire Fight", "x": 78, "y": 522, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 1}, {"label": "ShellShock", "x": 78, "y": 592, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 1}, {"label": "Crusader: No Regret", "x": 78, "y": 662, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 2}, {"label": "Chasm", "x": 78, "y": 732, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 3}, {"label": "Total Mayhem", "x": 78, "y": 802, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 4}, {"label": "Eradicator", "x": 78, "y": 872, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 5}, {"label": "Ripper", "x": 845, "y": 452, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 6}, {"label": "Gender Wars", "x": 845, "y": 522, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 7}, {"label": "Time Commando", "x": 845, "y": 592, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 7}, {"label": "Harvester", "x": 845, "y": 662, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 8}, {"label": "Mechwarrior 2: Mercenaries", "x": 845, "y": 732, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 9}, {"label": "Quake", "x": 845, "y": 802, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 10}, {"label": "Shattered Steel", "x": 845, "y": 872, "w": 672, "h": 48, "kind": "article", "music": "cheats", "id": "art_3", "startPage": 11}]}, "adv_07": {"image": "assets/img/content/adv_07.webp", "hotspots": [{"label": "A Fork in The Tale", "x": 458, "y": 362, "w": 672, "h": 48, "kind": "article", "music": "advent", "id": "art_11"}, {"label": "Cloak: The Naked Mind", "x": 458, "y": 438, "w": 672, "h": 48, "kind": "article", "music": "advent", "id": "art_4"}, {"label": "Curly's Adventure", "x": 458, "y": 512, "w": 672, "h": 48, "kind": "article", "music": "advent", "id": "art_6"}, {"label": "Discworld II: Mission Presumed", "x": 458, "y": 588, "w": 672, "h": 48, "kind": "article", "music": "advent", "id": "art_9"}, {"label": "Harvester", "x": 458, "y": 660, "w": 672, "h": 48, "kind": "article", "music": "advent", "id": "art_12"}, {"label": "King's Quest: The Mask of Eternity", "x": 458, "y": 735, "w": 672, "h": 48, "kind": "article", "music": "advent", "id": "art_14"}, {"label": "Little Big Adventure II", "x": 458, "y": 810, "w": 672, "h": 48, "kind": "article", "music": "advent", "id": "art_15"}, {"label": "Noir", "x": 458, "y": 885, "w": 672, "h": 48, "kind": "article", "music": "advent", "id": "art_17"}, {"label": "Star Control III", "x": 458, "y": 960, "w": 672, "h": 48, "kind": "article", "music": "sc3", "id": "art_22"}, {"label": "The Curse Of Monkey Island", "x": 458, "y": 1035, "w": 672, "h": 48, "kind": "article", "music": "advent", "id": "art_16"}, {"label": "The Neverhood", "x": 458, "y": 1110, "w": 672, "h": 48, "kind": "article", "music": "advent", "id": "art_37"}]}, "demo_07": {"image": "assets/img/content/demo_07.webp", "hotspots": [{"label": "AMOK", "x": 78, "y": 452, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_15"}, {"label": "Chasm", "x": 78, "y": 522, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_16"}, {"label": "Death Drome", "x": 78, "y": 592, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_17"}, {"label": "Death Rally", "x": 78, "y": 662, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_18"}, {"label": "Diablo", "x": 78, "y": 732, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_19"}, {"label": "Alien Rampage", "x": 78, "y": 802, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_20"}, {"label": "G-Nome", "x": 78, "y": 872, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_21"}, {"label": "Gene Wars", "x": 78, "y": 942, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_22"}, {"label": "Harvester", "x": 845, "y": 452, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_23"}, {"label": "Lords Of The Realms II", "x": 845, "y": 522, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_24"}, {"label": "Nascar II", "x": 845, "y": 592, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_25"}, {"label": "Admiral: Sea Battle", "x": 845, "y": 662, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_26"}, {"label": "Screamer II", "x": 845, "y": 732, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_27"}, {"label": "Syndicate Wars", "x": 845, "y": 802, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_28"}, {"label": "Star General", "x": 845, "y": 872, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_29"}, {"label": "M.A.X.", "x": 845, "y": 942, "w": 672, "h": 48, "kind": "demo", "music": null, "id": "demo_30"}]}, "dissites": {"image": "assets/img/content/dissites.webp", "hotspots": [], "mode": "scroll", "music": "intr_edi", "height": 3625}, "top100_7": {"image": "assets/img/content/top100_7.webp", "hotspots": [], "mode": "scroll", "music": "news", "height": 4625}, "arc_07": {"image": "assets/img/content/arc_07.webp", "hotspots": [{"label": "3D Ultra Pinball: Creep Night", "x": 458, "y": 510, "w": 672, "h": 48, "kind": "article", "music": "arcade", "id": "art_20"}, {"label": "GEX", "x": 458, "y": 582, "w": 672, "h": 48, "kind": "article", "music": "arcade", "id": "art_43"}, {"label": "Norse by Norsewest", "x": 458, "y": 658, "w": 672, "h": 48, "kind": "article", "music": "arcade", "id": "art_18"}]}, "act_07": {"image": "assets/img/content/act_07.webp", "hotspots": [{"label": "Bedlam", "x": 452, "y": 508, "w": 672, "h": 48, "kind": "article", "music": "action", "id": "art_1"}, {"label": "Cyber Gladiators", "x": 452, "y": 582, "w": 672, "h": 48, "kind": "article", "music": "action", "id": "art_7"}, {"label": "Pray For Death", "x": 452, "y": 658, "w": 672, "h": 48, "kind": "article", "music": "action", "id": "art_21"}, {"label": "Terminator: Skynet Revenge", "x": 452, "y": 732, "w": 672, "h": 48, "kind": "article", "music": "term", "id": "art_25"}]}, "str_07": {"image": "assets/img/content/str_07.webp", "hotspots": [{"label": "Lords Of The Realms II", "x": 450, "y": 570, "w": 672, "h": 48, "kind": "article", "music": "strat", "id": "art_42"}, {"label": "Heroes Of Might And Magic II", "x": 450, "y": 495, "w": 672, "h": 48, "kind": "article", "music": "strat", "id": "art_13"}]}, "sim_07": {"image": "assets/img/content/sim_07.webp", "hotspots": [{"label": "Comanche III & Armored Fist II", "x": 455, "y": 478, "w": 672, "h": 48, "kind": "article", "music": "simul", "id": "art_2"}, {"label": "F-22 Lightning - II", "x": 455, "y": 552, "w": 672, "h": 48, "kind": "article", "music": "simul", "id": "art_32"}, {"label": "Privateer II: The Darkening", "x": 455, "y": 628, "w": 672, "h": 48, "kind": "article", "music": "simul", "id": "art_40"}, {"label": "Screamer II", "x": 455, "y": 702, "w": 672, "h": 48, "kind": "article", "music": "simul", "id": "art_23"}, {"label": "Star Fighter 3000", "x": 455, "y": 778, "w": 672, "h": 48, "kind": "article", "music": "simul", "id": "art_26"}, {"label": "Grand Prix II", "x": 455, "y": 852, "w": 672, "h": 48, "kind": "article", "music": "simul", "id": "art_31"}]}, "f_k_07": {"image": "assets/img/content/f_k_07.webp", "hotspots": [{"label": "Fatty Bear's Birthday Surprise", "x": 455, "y": 512, "w": 672, "h": 48, "kind": "article", "music": "kids", "id": "art_10"}, {"label": "Muppet Treasure Island", "x": 455, "y": 588, "w": 672, "h": 48, "kind": "article", "music": "kids", "id": "art_36"}]}, "rekl_07": {"image": "assets/img/content/rekl_07.webp", "hotspots": [{"label": "CompuLink", "x": 452, "y": 378, "w": 672, "h": 48, "kind": "advert", "music": null, "id": "compulin"}, {"label": "Game Land", "x": 452, "y": 448, "w": 672, "h": 48, "kind": "advert", "music": null, "id": "gl"}, {"label": "Формоза", "x": 452, "y": 518, "w": 672, "h": 48, "kind": "advert", "music": null, "id": "art_46"}, {"label": "Техника-Молодежи", "x": 452, "y": 588, "w": 672, "h": 48, "kind": "advert", "music": null, "id": "tm1"}, {"label": "SBG - Подписка", "x": 452, "y": 658, "w": 672, "h": 48, "kind": "advert", "music": null, "id": "podpiska"}, {"label": "SBG - Авторы", "x": 452, "y": 728, "w": 672, "h": 48, "kind": "advert", "music": null, "id": "authors"}, {"label": "SBG Publishing", "x": 452, "y": 798, "w": 672, "h": 48, "kind": "advert", "music": null, "id": "publishi"}, {"label": "Приглашаем на работу", "x": 452, "y": 868, "w": 672, "h": 48, "kind": "advert", "music": null, "id": "work"}, {"label": "Тайны 500 игр", "x": 452, "y": 938, "w": 672, "h": 48, "kind": "advert", "music": null, "id": "sec500"}, {"label": "Энциклопедия динозавров", "x": 452, "y": 1008, "w": 672, "h": 48, "kind": "advert", "music": null, "id": "dinreklm"}, {"label": "Легенды тяжелого рока", "x": 452, "y": 1078, "w": 672, "h": 48, "kind": "advert", "music": null, "id": "rocksbg"}]}};

const PAGE_HOTSPOTS = {"b&b_01": [{"x": 1120, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "full": "b&b_s01.webp"}], "b&b_02": [{"x": 1120, "y": 145, "w": 388, "h": 250, "kind": "screenshot", "full": "b&b_s02.webp"}], "b&b_03": [{"x": 622, "y": 142, "w": 388, "h": 250, "kind": "screenshot", "full": "b&b_s04.webp"}, {"x": 95, "y": 802, "w": 388, "h": 250, "kind": "screenshot", "full": "b&b_s03.webp"}], "b&b_04": [{"x": 588, "y": 760, "w": 388, "h": 250, "kind": "screenshot", "full": "b&b_s05.webp"}], "b&b_05": [{"x": 85, "y": 812, "w": 388, "h": 250, "kind": "screenshot", "full": "b&b_s06.webp"}], "b&b_06": [{"x": 592, "y": 458, "w": 388, "h": 250, "kind": "screenshot", "full": "b&b_s07.webp"}], "b&b_07": [{"x": 870, "y": 175, "w": 388, "h": 250, "kind": "screenshot", "full": "b&b_s08.webp"}], "bedlm_01": [{"x": 1105, "y": 138, "w": 388, "h": 250, "kind": "video", "video": "bedlam1"}], "bedlm_02": [{"x": 275, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "full": "bedlms02.webp"}, {"x": 940, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "full": "bedlms03.webp"}], "bedlm_03": [{"x": 940, "y": 168, "w": 388, "h": 250, "kind": "screenshot", "full": "bedlms05.webp"}, {"x": 268, "y": 808, "w": 388, "h": 250, "kind": "screenshot", "full": "bedlms04.webp"}], "bedlm_04": [{"x": 275, "y": 172, "w": 388, "h": 250, "kind": "screenshot", "full": "bedlms06.webp"}, {"x": 940, "y": 765, "w": 388, "h": 250, "kind": "screenshot", "full": "bedlms07.webp"}], "bedlm_05": [{"x": 940, "y": 192, "w": 388, "h": 250, "kind": "screenshot", "full": "bedlms09.webp"}, {"x": 275, "y": 765, "w": 388, "h": 250, "kind": "screenshot", "full": "bedlms08.webp"}], "bedlm_06": [{"x": 275, "y": 180, "w": 388, "h": 250, "kind": "screenshot", "full": "bedlms10.webp"}, {"x": 935, "y": 800, "w": 388, "h": 250, "kind": "screenshot", "full": "bedlms11.webp"}], "bedlm_07": [{"x": 935, "y": 168, "w": 388, "h": 250, "kind": "screenshot", "full": "bedlms13.webp"}, {"x": 278, "y": 808, "w": 388, "h": 250, "kind": "screenshot", "full": "bedlms12.webp"}], "c3af2_01": [{"x": 1115, "y": 132, "w": 388, "h": 250, "kind": "video", "video": "comanch3"}, {"x": 605, "y": 802, "w": 388, "h": 250, "kind": "video", "video": "arm_fist"}], "c3af2_02": [{"x": 1095, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "full": "c3af2s03.webp"}, {"x": 1095, "y": 462, "w": 388, "h": 250, "kind": "screenshot", "full": "c3af2s04.webp"}, {"x": 1095, "y": 790, "w": 388, "h": 250, "kind": "screenshot", "full": "c3af2s05.webp"}], "c3af2_03": [{"x": 112, "y": 150, "w": 388, "h": 250, "kind": "screenshot", "full": "c3af2s06.webp"}, {"x": 112, "y": 475, "w": 388, "h": 250, "kind": "screenshot", "full": "c3af2s07.webp"}, {"x": 112, "y": 800, "w": 388, "h": 250, "kind": "screenshot", "full": "c3af2s08.webp"}], "c3af2_04": [{"x": 1108, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "full": "c3af2s11.webp"}, {"x": 82, "y": 155, "w": 388, "h": 250, "kind": "screenshot", "full": "c3af2s09.webp"}, {"x": 1112, "y": 755, "w": 388, "h": 250, "kind": "screenshot", "full": "c3af2s12.webp"}, {"x": 102, "y": 812, "w": 388, "h": 250, "kind": "screenshot", "full": "c3af2s10.webp"}], "cloak_01": [{"x": 1115, "y": 140, "w": 388, "h": 250, "kind": "screenshot", "full": "cloaks01.webp"}], "cloak_02": [{"x": 1100, "y": 148, "w": 388, "h": 250, "kind": "video", "video": "cloak1"}, {"x": 98, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "full": "cloaks02.webp"}], "cloak_03": [{"x": 1115, "y": 152, "w": 388, "h": 250, "kind": "screenshot", "full": "cloaks05.webp"}, {"x": 105, "y": 798, "w": 388, "h": 250, "kind": "screenshot", "full": "cloaks04.webp"}], "curly_01": [{"x": 1125, "y": 125, "w": 388, "h": 250, "kind": "screenshot", "full": "curlys01.webp"}], "curly_03": [{"x": 1095, "y": 155, "w": 388, "h": 250, "kind": "screenshot", "full": "curlys04.webp"}, {"x": 102, "y": 168, "w": 388, "h": 250, "kind": "screenshot", "full": "curlys02.webp"}, {"x": 608, "y": 820, "w": 388, "h": 250, "kind": "screenshot", "full": "curlys03.webp"}], "cyber_01": [{"x": 1110, "y": 348, "w": 388, "h": 250, "kind": "screenshot", "full": "cybers02.webp"}, {"x": 605, "y": 668, "w": 388, "h": 250, "kind": "screenshot", "full": "cybers01.webp"}], "cyber_03": [{"x": 100, "y": 172, "w": 388, "h": 250, "kind": "screenshot", "full": "cybers03.webp"}, {"x": 1112, "y": 785, "w": 388, "h": 250, "kind": "screenshot", "full": "cybers04.webp"}], "cyber_04": [{"x": 128, "y": 738, "w": 388, "h": 250, "kind": "screenshot", "full": "cybers05.webp"}, {"x": 608, "y": 738, "w": 388, "h": 250, "kind": "screenshot", "full": "cybers06.webp"}, {"x": 1082, "y": 738, "w": 388, "h": 250, "kind": "screenshot", "full": "cybers07.webp"}], "dfall_01": [{"x": 1120, "y": 140, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls02.webp"}, {"x": 602, "y": 800, "w": 388, "h": 250, "kind": "video", "video": "dager"}], "dfall_02": [{"x": 1110, "y": 130, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls05.webp"}, {"x": 98, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls03.webp"}, {"x": 612, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls04.webp"}], "dfall_03": [{"x": 95, "y": 182, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls06.webp"}], "dfall_04": [{"x": 1112, "y": 125, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls08.webp"}, {"x": 105, "y": 802, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls07.webp"}], "dfall_05": [{"x": 98, "y": 172, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls09.webp"}, {"x": 615, "y": 760, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls10.webp"}], "dfall_06": [{"x": 590, "y": 168, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls12.webp"}, {"x": 105, "y": 785, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls11.webp"}], "dfall_07": [{"x": 1090, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls14.webp"}, {"x": 98, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls13.webp"}], "dfall_08": [{"x": 112, "y": 175, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls15.webp"}, {"x": 588, "y": 780, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls16.webp"}], "dfall_09": [{"x": 1098, "y": 132, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls17.webp"}, {"x": 1098, "y": 465, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls18.webp"}, {"x": 1098, "y": 798, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls19.webp"}], "dfall_10": [{"x": 110, "y": 150, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls20.webp"}, {"x": 110, "y": 482, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls21.webp"}, {"x": 110, "y": 815, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls22.webp"}], "dfall_11": [{"x": 1110, "y": 132, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls25.webp"}, {"x": 95, "y": 152, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls23.webp"}, {"x": 600, "y": 152, "w": 388, "h": 250, "kind": "screenshot", "full": "dfalls24.webp"}], "disc2_01": [{"x": 1120, "y": 725, "w": 388, "h": 250, "kind": "screenshot", "full": "disc2s01.webp"}], "disc2_02": [{"x": 1092, "y": 155, "w": 388, "h": 250, "kind": "screenshot", "full": "disc2s03.webp"}, {"x": 88, "y": 800, "w": 388, "h": 250, "kind": "screenshot", "full": "disc2s02.webp"}], "disc2_03": [{"x": 1112, "y": 132, "w": 388, "h": 250, "kind": "screenshot", "full": "disc2s05.webp"}, {"x": 98, "y": 792, "w": 388, "h": 250, "kind": "screenshot", "full": "disc2s04.webp"}], "disc2_04": [{"x": 988, "y": 150, "w": 388, "h": 250, "kind": "screenshot", "full": "disc2s07.webp"}, {"x": 200, "y": 782, "w": 388, "h": 250, "kind": "screenshot", "full": "disc2s06.webp"}], "fbear_01": [{"x": 1118, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "full": "fbears02.webp"}, {"x": 615, "y": 818, "w": 388, "h": 250, "kind": "screenshot", "full": "fbears01.webp"}], "fbear_02": [{"x": 1108, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "full": "fbears04.webp"}, {"x": 102, "y": 182, "w": 388, "h": 250, "kind": "screenshot", "full": "fbears03.webp"}], "fbear_03": [{"x": 592, "y": 155, "w": 388, "h": 250, "kind": "screenshot", "full": "fbears06.webp"}, {"x": 1118, "y": 745, "w": 388, "h": 250, "kind": "screenshot", "full": "fbears07.webp"}, {"x": 112, "y": 812, "w": 388, "h": 250, "kind": "screenshot", "full": "fbears05.webp"}], "fork_01": [{"x": 1108, "y": 140, "w": 388, "h": 250, "kind": "video", "video": "fork"}], "fork_02": [{"x": 112, "y": 168, "w": 388, "h": 250, "kind": "screenshot", "full": "fork_s02.webp"}, {"x": 1130, "y": 748, "w": 388, "h": 250, "kind": "screenshot", "full": "fork_s03.webp"}], "fork_03": [{"x": 1078, "y": 145, "w": 388, "h": 250, "kind": "screenshot", "full": "fork_s05.webp"}, {"x": 95, "y": 772, "w": 388, "h": 250, "kind": "screenshot", "full": "fork_s04.webp"}], "harv_01": [{"x": 1110, "y": 132, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s01.webp"}], "harv_02": [{"x": 580, "y": 132, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s03.webp"}, {"x": 108, "y": 790, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s02.webp"}], "harv_03": [{"x": 1110, "y": 128, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s05.webp"}, {"x": 85, "y": 780, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s04.webp"}], "harv_04": [{"x": 95, "y": 195, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s06.webp"}, {"x": 1095, "y": 578, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s07.webp"}], "harv_05": [{"x": 90, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s08.webp"}, {"x": 605, "y": 775, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s09.webp"}], "harv_06": [{"x": 1098, "y": 148, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s11.webp"}, {"x": 95, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s10.webp"}], "harv_07": [{"x": 1098, "y": 148, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s13.webp"}, {"x": 610, "y": 772, "w": 388, "h": 250, "kind": "screenshot", "full": "harv_s12.webp"}], "homm_01": [{"x": 1112, "y": 148, "w": 388, "h": 250, "kind": "screenshot", "full": "homm_s02.webp"}, {"x": 612, "y": 770, "w": 388, "h": 250, "kind": "screenshot", "full": "homm_s01.webp"}], "homm_02": [{"x": 125, "y": 170, "w": 388, "h": 250, "kind": "screenshot", "full": "homm_s03.webp"}], "homm_03": [{"x": 1108, "y": 125, "w": 388, "h": 250, "kind": "screenshot", "full": "homm_s04.webp"}, {"x": 1108, "y": 455, "w": 388, "h": 250, "kind": "screenshot", "full": "homm_s05.webp"}, {"x": 1108, "y": 792, "w": 388, "h": 250, "kind": "screenshot", "full": "homm_s06.webp"}], "king8_01": [{"x": 1112, "y": 780, "w": 388, "h": 250, "kind": "screenshot", "full": "king8s01.webp"}], "king8_02": [{"x": 1100, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "full": "king8s03.webp"}, {"x": 102, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "full": "king8s02.webp"}], "king8_03": [{"x": 598, "y": 415, "w": 388, "h": 250, "kind": "screenshot", "full": "king8s04.webp"}], "king8_04": [{"x": 882, "y": 172, "w": 388, "h": 250, "kind": "screenshot", "full": "king8s05.webp"}], "lba2_01": [{"x": 1118, "y": 280, "w": 388, "h": 250, "kind": "screenshot", "full": "lba2_s02.webp"}, {"x": 610, "y": 628, "w": 388, "h": 250, "kind": "screenshot", "full": "lba2_s01.webp"}], "lba2_02": [{"x": 595, "y": 185, "w": 388, "h": 250, "kind": "screenshot", "full": "lba2_s03.webp"}, {"x": 582, "y": 760, "w": 388, "h": 250, "kind": "screenshot", "full": "lba2_s04.webp"}], "lba2_03": [{"x": 595, "y": 170, "w": 388, "h": 250, "kind": "screenshot", "full": "lba2_s05.webp"}, {"x": 605, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "full": "lba2_s06.webp"}], "monk_01": [{"x": 1110, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "full": "monk_s02.webp"}, {"x": 602, "y": 808, "w": 388, "h": 250, "kind": "video", "video": "monkey3"}], "monk_02": [{"x": 930, "y": 140, "w": 388, "h": 250, "kind": "screenshot", "full": "monk_s04.webp"}, {"x": 272, "y": 812, "w": 388, "h": 250, "kind": "screenshot", "full": "monk_s03.webp"}], "monk_03": [{"x": 270, "y": 142, "w": 388, "h": 250, "kind": "screenshot", "full": "monk_s05.webp"}, {"x": 1108, "y": 812, "w": 388, "h": 250, "kind": "screenshot", "full": "monk_s06.webp"}], "monk_04": [{"x": 938, "y": 140, "w": 388, "h": 250, "kind": "screenshot", "full": "monk_s07.webp"}], "noir_01": [{"x": 1095, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "full": "noir_s01.webp"}], "noir_02": [{"x": 105, "y": 760, "w": 388, "h": 250, "kind": "screenshot", "full": "noir_s02.webp"}], "noir_03": [{"x": 1088, "y": 152, "w": 388, "h": 250, "kind": "screenshot", "full": "noir_s04.webp"}, {"x": 102, "y": 770, "w": 388, "h": 250, "kind": "screenshot", "full": "noir_s03.webp"}], "norse_01": [{"x": 1115, "y": 150, "w": 388, "h": 250, "kind": "screenshot", "full": "norses01.webp"}], "norse_02": [{"x": 115, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "full": "norses02.webp"}, {"x": 115, "y": 482, "w": 388, "h": 250, "kind": "screenshot", "full": "norses03.webp"}, {"x": 115, "y": 808, "w": 388, "h": 250, "kind": "screenshot", "full": "norses04.webp"}], "norse_03": [{"x": 1105, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "full": "norses05.webp"}, {"x": 1105, "y": 455, "w": 388, "h": 250, "kind": "screenshot", "full": "norses06.webp"}, {"x": 1105, "y": 780, "w": 388, "h": 250, "kind": "screenshot", "full": "norses07.webp"}], "omag_01": [{"x": 1110, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s01.webp"}], "omag_02": [{"x": 600, "y": 292, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s02.webp"}], "omag_03": [{"x": 205, "y": 808, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s03.webp"}], "omag_05": [{"x": 600, "y": 610, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s04.webp"}], "omag_06": [{"x": 600, "y": 298, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s05.webp"}], "omag_07": [{"x": 110, "y": 782, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s06.webp"}], "omag_08": [{"x": 100, "y": 158, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s07.webp"}], "omag_09": [{"x": 598, "y": 280, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s08.webp"}], "omag_10": [{"x": 598, "y": 282, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s09.webp"}], "omag_12": [{"x": 115, "y": 772, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s10.webp"}], "omag_14": [{"x": 92, "y": 808, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s11.webp"}], "omag_15": [{"x": 588, "y": 780, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s12.webp"}], "omag_17": [{"x": 595, "y": 312, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s13.webp"}], "omag_20": [{"x": 95, "y": 812, "w": 388, "h": 250, "kind": "screenshot", "full": "omag_s14.webp"}], "pball_01": [{"x": 1110, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "full": "pballs01.webp"}], "pball_02": [{"x": 605, "y": 315, "w": 388, "h": 250, "kind": "screenshot", "full": "pballs02.webp"}], "pball_03": [{"x": 600, "y": 632, "w": 388, "h": 250, "kind": "screenshot", "full": "pballs03.webp"}], "pball_04": [{"x": 105, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "full": "pballs04.webp"}, {"x": 1098, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "full": "pballs05.webp"}], "pray_01": [{"x": 1115, "y": 142, "w": 388, "h": 250, "kind": "video", "video": "pray_f_d"}, {"x": 602, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "full": "pray_s01.webp"}], "pray_02": [{"x": 102, "y": 785, "w": 388, "h": 250, "kind": "screenshot", "full": "pray_s03.webp"}], "pray_07": [{"x": 1092, "y": 345, "w": 388, "h": 250, "kind": "screenshot", "full": "pray_s04.webp"}], "pray_08": [{"x": 1115, "y": 148, "w": 388, "h": 250, "kind": "screenshot", "full": "pray_s07.webp"}, {"x": 602, "y": 435, "w": 388, "h": 250, "kind": "screenshot", "full": "pray_s06.webp"}, {"x": 92, "y": 788, "w": 388, "h": 250, "kind": "screenshot", "full": "pray_s05.webp"}], "sc3_01": [{"x": 1120, "y": 140, "w": 388, "h": 250, "kind": "video", "video": "sc3"}], "sc3_06": [{"x": 1110, "y": 142, "w": 388, "h": 250, "kind": "screenshot", "full": "sc3_s04.webp"}, {"x": 95, "y": 180, "w": 388, "h": 250, "kind": "screenshot", "full": "sc3_s02.webp"}, {"x": 615, "y": 800, "w": 388, "h": 250, "kind": "screenshot", "full": "sc3_s03.webp"}], "sc3_10": [{"x": 118, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "full": "sc3_s05.webp"}], "screm_01": [{"x": 1115, "y": 150, "w": 388, "h": 250, "kind": "screenshot", "full": "screms01.webp"}], "screm_02": [{"x": 1120, "y": 152, "w": 388, "h": 250, "kind": "screenshot", "full": "screms04.webp"}, {"x": 102, "y": 170, "w": 388, "h": 250, "kind": "screenshot", "full": "screms02.webp"}, {"x": 598, "y": 782, "w": 388, "h": 250, "kind": "screenshot", "full": "screms03.webp"}], "screm_03": [{"x": 1098, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "full": "screms06.webp"}, {"x": 100, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "full": "screms05.webp"}], "shiv_04": [{"x": 118, "y": 190, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s01.webp"}], "shiv_05": [{"x": 95, "y": 178, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s02.webp"}, {"x": 620, "y": 740, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s03.webp"}, {"x": 1092, "y": 740, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s04.webp"}], "shiv_06": [{"x": 102, "y": 478, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s05.webp"}, {"x": 1118, "y": 478, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s09.webp"}, {"x": 102, "y": 818, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s06.webp"}, {"x": 608, "y": 818, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s07.webp"}, {"x": 1118, "y": 818, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s08.webp"}], "shiv_07": [{"x": 622, "y": 155, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s10.webp"}], "shiv_08": [{"x": 102, "y": 168, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s11.webp"}], "shiv_09": [{"x": 102, "y": 815, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s12.webp"}, {"x": 592, "y": 815, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s13.webp"}], "shiv_11": [{"x": 115, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s14.webp"}], "shiv_12": [{"x": 1118, "y": 758, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s15.webp"}], "shiv_13": [{"x": 105, "y": 798, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s16.webp"}], "shiv_14": [{"x": 110, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s17.webp"}], "shiv_16": [{"x": 1122, "y": 755, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s18.webp"}], "shiv_17": [{"x": 1105, "y": 265, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s19.webp"}], "shiv_20": [{"x": 110, "y": 760, "w": 388, "h": 250, "kind": "screenshot", "full": "shiv_s20.webp"}], "skyn_01": [{"x": 1112, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "full": "skyn_s02.webp"}, {"x": 595, "y": 810, "w": 388, "h": 250, "kind": "screenshot", "full": "skyn_s01.webp"}], "skyn_02": [{"x": 588, "y": 158, "w": 388, "h": 250, "kind": "screenshot", "full": "skyn_s04.webp"}, {"x": 1118, "y": 730, "w": 388, "h": 250, "kind": "screenshot", "full": "skyn_s05.webp"}, {"x": 110, "y": 798, "w": 388, "h": 250, "kind": "screenshot", "full": "skyn_s03.webp"}], "skyn_03": [{"x": 1010, "y": 150, "w": 388, "h": 250, "kind": "screenshot", "full": "skyn_s07.webp"}, {"x": 265, "y": 810, "w": 388, "h": 250, "kind": "screenshot", "full": "skyn_s06.webp"}], "star_01": [{"x": 1102, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "full": "star_s01.webp"}], "star_04": [{"x": 112, "y": 815, "w": 388, "h": 250, "kind": "screenshot", "full": "star_s02.webp"}], "star_06": [{"x": 1110, "y": 605, "w": 388, "h": 250, "kind": "screenshot", "full": "star_s03.webp"}], "star_07": [{"x": 615, "y": 330, "w": 388, "h": 250, "kind": "screenshot", "full": "star_s04.webp"}], "star_08": [{"x": 1112, "y": 735, "w": 388, "h": 250, "kind": "screenshot", "full": "star_s05.webp"}], "gene_02": [{"x": 1118, "y": 152, "w": 388, "h": 250, "kind": "screenshot", "full": "gene_s02.webp"}, {"x": 115, "y": 800, "w": 388, "h": 250, "kind": "screenshot", "full": "gene_s01.webp"}], "gene_03": [{"x": 105, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "full": "gene_s03.webp"}], "gene_05": [{"x": 1100, "y": 142, "w": 388, "h": 250, "kind": "screenshot", "full": "gene_s04.webp"}], "gene_06": [{"x": 1102, "y": 350, "w": 388, "h": 250, "kind": "screenshot", "full": "gene_s05.webp"}], "gene_07": [{"x": 105, "y": 675, "w": 388, "h": 250, "kind": "screenshot", "full": "gene_s06.webp"}], "gene_09": [{"x": 1110, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "full": "gene_s07.webp"}], "gene_10": [{"x": 598, "y": 388, "w": 388, "h": 250, "kind": "screenshot", "full": "gene_s08.webp"}], "3skul_01": [{"x": 1115, "y": 155, "w": 388, "h": 250, "kind": "screenshot", "full": "3skuls02.webp"}, {"x": 608, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "full": "3skuls01.webp"}], "3skul_02": [{"x": 602, "y": 295, "w": 388, "h": 250, "kind": "screenshot", "full": "3skuls03.webp"}], "3skul_03": [{"x": 600, "y": 570, "w": 388, "h": 250, "kind": "screenshot", "full": "3skuls04.webp"}], "3skul_04": [{"x": 602, "y": 365, "w": 388, "h": 250, "kind": "screenshot", "full": "3skuls05.webp"}], "3skul_05": [{"x": 602, "y": 482, "w": 388, "h": 250, "kind": "screenshot", "full": "3skuls06.webp"}], "3skul_06": [{"x": 602, "y": 320, "w": 388, "h": 250, "kind": "screenshot", "full": "3skuls07.webp"}], "3skul_07": [{"x": 602, "y": 608, "w": 388, "h": 250, "kind": "screenshot", "full": "3skuls08.webp"}], "3skul_08": [{"x": 602, "y": 322, "w": 388, "h": 250, "kind": "screenshot", "full": "3skuls09.webp"}], "3skul_09": [{"x": 602, "y": 370, "w": 388, "h": 250, "kind": "screenshot", "full": "3skuls10.webp"}], "3skul_10": [{"x": 602, "y": 295, "w": 388, "h": 250, "kind": "screenshot", "full": "3skuls11.webp"}], "3skul_11": [{"x": 350, "y": 225, "w": 388, "h": 250, "kind": "screenshot", "full": "3skuls12.webp"}], "gp2_01": [{"x": 1115, "y": 160, "w": 388, "h": 250, "kind": "video", "video": "gp2_1"}, {"x": 600, "y": 780, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s01.webp"}], "gp2_02": [{"x": 595, "y": 265, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s03.webp"}, {"x": 595, "y": 602, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s04.webp"}], "gp2_03": [{"x": 595, "y": 278, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s05.webp"}, {"x": 595, "y": 615, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s06.webp"}], "gp2_04": [{"x": 110, "y": 762, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s07.webp"}, {"x": 615, "y": 762, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s08.webp"}], "gp2_05": [{"x": 575, "y": 130, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s09.webp"}, {"x": 1095, "y": 130, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s10.webp"}], "gp2_06": [{"x": 612, "y": 432, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s11.webp"}], "gp2_07": [{"x": 610, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s12.webp"}], "gp2_08": [{"x": 600, "y": 500, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s13.webp"}], "gp2_09": [{"x": 605, "y": 295, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s14.webp"}], "gp2_10": [{"x": 612, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s15.webp"}], "gp2_11": [{"x": 612, "y": 780, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s16.webp"}], "gp2_12": [{"x": 590, "y": 790, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s17.webp"}], "gp2_13": [{"x": 598, "y": 322, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s18.webp"}], "gp2_14": [{"x": 600, "y": 350, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s19.webp"}], "gp2_15": [{"x": 600, "y": 560, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s20.webp"}], "gp2_16": [{"x": 600, "y": 382, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s21.webp"}], "gp2_17": [{"x": 600, "y": 478, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s22.webp"}], "gp2_18": [{"x": 595, "y": 465, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s23.webp"}], "gp2_19": [{"x": 592, "y": 538, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s24.webp"}], "gp2_20": [{"x": 232, "y": 788, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s25.webp"}], "gp2_21": [{"x": 598, "y": 335, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s26.webp"}], "gp2_22": [{"x": 605, "y": 630, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s27.webp"}], "gp2_23": [{"x": 595, "y": 330, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s28.webp"}], "gp2_24": [{"x": 228, "y": 158, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s29.webp"}], "gp2_25": [{"x": 985, "y": 770, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s30.webp"}], "gp2_26": [{"x": 898, "y": 222, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s32.webp"}, {"x": 370, "y": 550, "w": 388, "h": 250, "kind": "screenshot", "full": "gp2_s31.webp"}], "f22_02": [{"x": 152, "y": 425, "w": 388, "h": 250, "kind": "screenshot", "full": "f22_s09.webp"}, {"x": 150, "y": 768, "w": 388, "h": 250, "kind": "screenshot", "full": "f22_s10.webp"}], "f22_03": [{"x": 228, "y": 148, "w": 388, "h": 250, "kind": "screenshot", "full": "f22_s07.webp"}, {"x": 92, "y": 598, "w": 388, "h": 250, "kind": "screenshot", "full": "f22_s08.webp"}], "f22_04": [{"x": 115, "y": 115, "w": 388, "h": 250, "kind": "screenshot", "full": "f22_s06.webp"}], "f22_05": [{"x": 622, "y": 612, "w": 388, "h": 250, "kind": "screenshot", "full": "f22_s05.webp"}], "f22_06": [{"x": 1092, "y": 815, "w": 388, "h": 250, "kind": "screenshot", "full": "f22_s04.webp"}], "f22_07": [{"x": 1118, "y": 155, "w": 388, "h": 250, "kind": "screenshot", "full": "f22_s03.webp"}, {"x": 108, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "full": "f22_s02.webp"}], "f22_10": [{"x": 120, "y": 815, "w": 388, "h": 250, "kind": "screenshot", "full": "f22_s01.webp"}], "f22_12": [{"x": 250, "y": 818, "w": 388, "h": 250, "kind": "screenshot", "full": "f22_s11.webp"}, {"x": 760, "y": 822, "w": 388, "h": 250, "kind": "screenshot", "full": "f22_s12.webp"}], "mupp_01": [{"x": 1110, "y": 132, "w": 388, "h": 250, "kind": "screenshot", "full": "mupp_s02.webp"}, {"x": 595, "y": 798, "w": 388, "h": 250, "kind": "screenshot", "full": "mupp_s01.webp"}], "mupp_02": [{"x": 1100, "y": 125, "w": 388, "h": 250, "kind": "screenshot", "full": "mupp_s03.webp"}, {"x": 1100, "y": 460, "w": 388, "h": 250, "kind": "screenshot", "full": "mupp_s04.webp"}, {"x": 1100, "y": 790, "w": 388, "h": 250, "kind": "screenshot", "full": "mupp_s05.webp"}], "mupp_03": [{"x": 112, "y": 808, "w": 388, "h": 250, "kind": "screenshot", "full": "mupp_s06.webp"}], "never_01": [{"x": 1105, "y": 140, "w": 388, "h": 250, "kind": "screenshot", "full": "nevers02.webp"}, {"x": 608, "y": 792, "w": 388, "h": 250, "kind": "screenshot", "full": "nevers01.webp"}], "never_02": [{"x": 870, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "full": "nevers04.webp"}, {"x": 340, "y": 782, "w": 388, "h": 250, "kind": "screenshot", "full": "nevers03.webp"}], "never_03": [{"x": 888, "y": 312, "w": 388, "h": 250, "kind": "screenshot", "full": "nevers05.webp"}], "nhl97_01": [{"x": 1110, "y": 142, "w": 388, "h": 250, "kind": "screenshot", "full": "nhl97s01.webp"}], "nhl97_02": [{"x": 1110, "y": 132, "w": 388, "h": 250, "kind": "screenshot", "full": "nhl97s03.webp"}, {"x": 585, "y": 755, "w": 388, "h": 250, "kind": "screenshot", "full": "nhl97s02.webp"}], "nhl97_03": [{"x": 1095, "y": 148, "w": 388, "h": 250, "kind": "screenshot", "full": "nhl97s05.webp"}, {"x": 92, "y": 800, "w": 388, "h": 250, "kind": "screenshot", "full": "nhl97s04.webp"}], "nhl97_04": [{"x": 582, "y": 275, "w": 388, "h": 250, "kind": "screenshot", "full": "nhl97s06.webp"}], "nhl97_05": [{"x": 92, "y": 180, "w": 388, "h": 250, "kind": "screenshot", "full": "nhl97s07.webp"}, {"x": 625, "y": 768, "w": 388, "h": 250, "kind": "screenshot", "full": "nhl97s08.webp"}], "nhl97_06": [{"x": 588, "y": 170, "w": 388, "h": 250, "kind": "screenshot", "full": "nhl97s09.webp"}, {"x": 1110, "y": 775, "w": 388, "h": 250, "kind": "screenshot", "full": "nhl97s10.webp"}], "nhl97_07": [{"x": 622, "y": 145, "w": 388, "h": 250, "kind": "screenshot", "full": "nhl97s11.webp"}], "privt_01": [{"x": 988, "y": 562, "w": 388, "h": 250, "kind": "video", "video": "privat2"}], "privt_02": [{"x": 255, "y": 362, "w": 388, "h": 250, "kind": "screenshot", "full": "privts02.webp"}], "privt_03": [{"x": 590, "y": 552, "w": 388, "h": 250, "kind": "screenshot", "full": "privts03.webp"}], "privt_04": [{"x": 988, "y": 725, "w": 388, "h": 250, "kind": "screenshot", "full": "privts04.webp"}], "privt_05": [{"x": 960, "y": 370, "w": 388, "h": 250, "kind": "screenshot", "full": "privts06.webp"}, {"x": 285, "y": 735, "w": 388, "h": 250, "kind": "screenshot", "full": "privts05.webp"}], "privt_06": [{"x": 598, "y": 568, "w": 388, "h": 250, "kind": "screenshot", "full": "privts07.webp"}], "privt_07": [{"x": 235, "y": 720, "w": 388, "h": 250, "kind": "screenshot", "full": "privts08.webp"}], "privt_08": [{"x": 690, "y": 518, "w": 388, "h": 250, "kind": "screenshot", "full": "privts09.webp"}], "lords_01": [{"x": 1115, "y": 592, "w": 388, "h": 250, "kind": "video", "video": "lords2"}], "lords_02": [{"x": 145, "y": 790, "w": 388, "h": 250, "kind": "screenshot", "full": "lordss01.webp"}], "lords_06": [{"x": 285, "y": 760, "w": 388, "h": 250, "kind": "screenshot", "full": "lordss02.webp"}], "gex_01": [{"x": 1110, "y": 148, "w": 388, "h": 250, "kind": "screenshot", "full": "gex_s01.webp"}], "gex_02": [{"x": 250, "y": 322, "w": 388, "h": 250, "kind": "screenshot", "full": "gex_s02.webp"}, {"x": 955, "y": 792, "w": 388, "h": 250, "kind": "screenshot", "full": "gex_s03.webp"}], "gex_03": [{"x": 940, "y": 158, "w": 388, "h": 250, "kind": "screenshot", "full": "gex_s05.webp"}, {"x": 242, "y": 800, "w": 388, "h": 250, "kind": "screenshot", "full": "gex_s04.webp"}], "drea1_01": [{"x": 232, "y": 1092, "w": 1122, "h": 70, "kind": "article_link", "article": "art_45"}], "formo_01": [{"x": 645, "y": 22, "w": 927, "h": 1145, "kind": "video", "video": "formoza"}], "new_01": [{"x": 1110, "y": 130, "w": 388, "h": 250, "kind": "video", "video": "broken"}, {"x": 1110, "y": 488, "w": 388, "h": 250, "kind": "screenshot", "full": "new_s02.webp"}], "new_02": [{"x": 1105, "y": 128, "w": 388, "h": 250, "kind": "screenshot", "full": "new_s03.webp"}], "new_03": [{"x": 1110, "y": 142, "w": 388, "h": 250, "kind": "screenshot", "full": "new_s05.webp"}, {"x": 590, "y": 780, "w": 388, "h": 250, "kind": "screenshot", "full": "new_s04.webp"}], "new_04": [{"x": 225, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "full": "new_s06.webp"}], "new_05": [{"x": 590, "y": 148, "w": 388, "h": 250, "kind": "screenshot", "full": "new_s07.webp"}, {"x": 590, "y": 678, "w": 388, "h": 250, "kind": "screenshot", "full": "new_s08.webp"}], "new_06": [{"x": 620, "y": 410, "w": 388, "h": 250, "kind": "screenshot", "full": "new_s09.webp"}], "new_07": [{"x": 598, "y": 162, "w": 388, "h": 250, "kind": "video", "video": "crusade2"}]};

const ARTICLES = {"art_0": {"pages": ["b&b_01.webp", "b&b_02.webp", "b&b_03.webp", "b&b_04.webp", "b&b_05.webp", "b&b_06.webp", "b&b_07.webp"], "music": "sols"}, "art_1": {"pages": ["bedlm_01.webp", "bedlm_02.webp", "bedlm_03.webp", "bedlm_04.webp", "bedlm_05.webp", "bedlm_06.webp", "bedlm_07.webp"], "music": "action"}, "art_2": {"pages": ["c3af2_01.webp", "c3af2_02.webp", "c3af2_03.webp", "c3af2_04.webp"], "music": "simul"}, "art_3": {"pages": ["cheat_01.webp", "cheat_02.webp", "cheat_03.webp", "cheat_04.webp", "cheat_05.webp", "cheat_06.webp", "cheat_07.webp", "cheat_08.webp", "cheat_09.webp", "cheat_10.webp", "cheat_11.webp", "cheat_12.webp", "cheat_13.webp"], "music": "cheats"}, "art_4": {"pages": ["cloak_01.webp", "cloak_02.webp", "cloak_03.webp"], "music": "advent"}, "art_5": {"pages": ["comic_01.webp", "comic_02.webp", "comic_03.webp", "comic_04.webp", "comic_05.webp", "comic_06.webp", "comic_07.webp", "comic_08.webp", "comic_09.webp", "comic_10.webp", "comic_11.webp", "comic_12.webp", "comic_13.webp", "comic_14.webp", "comic_15.webp", "comic_16.webp", "comic_17.webp", "comic_18.webp", "comic_19.webp"], "music": "chip_d"}, "art_6": {"pages": ["curly_01.webp", "curly_02.webp", "curly_03.webp"], "music": "advent"}, "art_7": {"pages": ["cyber_01.webp", "cyber_02.webp", "cyber_03.webp", "cyber_04.webp"], "music": "action"}, "art_8": {"pages": ["dfall_01.webp", "dfall_02.webp", "dfall_03.webp", "dfall_04.webp", "dfall_05.webp", "dfall_06.webp", "dfall_07.webp", "dfall_08.webp", "dfall_09.webp", "dfall_10.webp", "dfall_11.webp", "dfall_12.webp", "dfall_13.webp", "dfall_14.webp"], "music": "rpg"}, "art_9": {"pages": ["disc2_01.webp", "disc2_02.webp", "disc2_03.webp", "disc2_04.webp"], "music": "advent"}, "art_10": {"pages": ["fbear_01.webp", "fbear_02.webp", "fbear_03.webp"], "music": "kids"}, "art_11": {"pages": ["fork_01.webp", "fork_02.webp", "fork_03.webp"], "music": "advent"}, "art_12": {"pages": ["harv_01.webp", "harv_02.webp", "harv_03.webp", "harv_04.webp", "harv_05.webp", "harv_06.webp", "harv_07.webp", "harv_08.webp", "harv_09.webp"], "music": "advent"}, "art_13": {"pages": ["homm_01.webp", "homm_02.webp", "homm_03.webp"], "music": "strat"}, "art_14": {"pages": ["king8_01.webp", "king8_02.webp", "king8_03.webp", "king8_04.webp"], "music": "advent"}, "art_15": {"pages": ["lba2_01.webp", "lba2_02.webp", "lba2_03.webp"], "music": "advent"}, "art_16": {"pages": ["monk_01.webp", "monk_02.webp", "monk_03.webp", "monk_04.webp"], "music": "advent"}, "art_17": {"pages": ["noir_01.webp", "noir_02.webp", "noir_03.webp"], "music": "advent"}, "art_18": {"pages": ["norse_01.webp", "norse_02.webp", "norse_03.webp"], "music": "arcade"}, "art_19": {"pages": ["omag_01.webp", "omag_02.webp", "omag_03.webp", "omag_04.webp", "omag_05.webp", "omag_06.webp", "omag_07.webp", "omag_08.webp", "omag_09.webp", "omag_10.webp", "omag_11.webp", "omag_12.webp", "omag_13.webp", "omag_14.webp", "omag_15.webp", "omag_16.webp", "omag_17.webp", "omag_18.webp", "omag_19.webp", "omag_20.webp"], "music": "sols"}, "art_20": {"pages": ["pball_01.webp", "pball_02.webp", "pball_03.webp", "pball_04.webp"], "music": "arcade"}, "art_21": {"pages": ["pray_01.webp", "pray_02.webp", "pray_03.webp", "pray_04.webp", "pray_05.webp", "pray_06.webp", "pray_07.webp", "pray_08.webp"], "music": "action"}, "art_22": {"pages": ["sc3_01.webp", "sc3_02.webp", "sc3_03.webp", "sc3_04.webp", "sc3_05.webp", "sc3_06.webp", "sc3_07.webp", "sc3_08.webp", "sc3_09.webp", "sc3_10.webp"], "music": "sc3"}, "art_23": {"pages": ["screm_01.webp", "screm_02.webp", "screm_03.webp"], "music": "simul"}, "art_24": {"pages": ["shiv_01.webp", "shiv_02.webp", "shiv_03.webp", "shiv_04.webp", "shiv_05.webp", "shiv_06.webp", "shiv_07.webp", "shiv_08.webp", "shiv_09.webp", "shiv_10.webp", "shiv_11.webp", "shiv_12.webp", "shiv_13.webp", "shiv_14.webp", "shiv_15.webp", "shiv_16.webp", "shiv_17.webp", "shiv_18.webp", "shiv_19.webp", "shiv_20.webp", "shiv_21.webp"], "music": "sols"}, "art_25": {"pages": ["skyn_01.webp", "skyn_02.webp", "skyn_03.webp", "skyn_04.webp"], "music": "term"}, "art_26": {"pages": ["star_01.webp", "star_02.webp", "star_03.webp", "star_04.webp", "star_05.webp", "star_06.webp", "star_07.webp", "star_08.webp", "star_09.webp", "star_10.webp"], "music": "simul"}, "art_27": {"pages": ["gene_01.webp", "gene_02.webp", "gene_03.webp", "gene_04.webp", "gene_05.webp", "gene_06.webp", "gene_07.webp", "gene_08.webp", "gene_09.webp", "gene_10.webp", "gene_11.webp", "gene_12.webp"], "music": "sols"}, "art_28": {"pages": ["3skul_01.webp", "3skul_02.webp", "3skul_03.webp", "3skul_04.webp", "3skul_05.webp", "3skul_06.webp", "3skul_07.webp", "3skul_08.webp", "3skul_09.webp", "3skul_10.webp", "3skul_11.webp"], "music": "sols"}, "art_29": {"pages": ["news_01.webp", "news_02.webp", "news_03.webp", "news_04.webp", "news_05.webp", "news_06.webp"], "music": "news"}, "art_30": {"pages": ["edit_01.webp"], "music": "intr_edi"}, "art_31": {"pages": ["gp2_01.webp", "gp2_02.webp", "gp2_03.webp", "gp2_04.webp", "gp2_05.webp", "gp2_06.webp", "gp2_07.webp", "gp2_08.webp", "gp2_09.webp", "gp2_10.webp", "gp2_11.webp", "gp2_12.webp", "gp2_13.webp", "gp2_14.webp", "gp2_15.webp", "gp2_16.webp", "gp2_17.webp", "gp2_18.webp", "gp2_19.webp", "gp2_20.webp", "gp2_21.webp", "gp2_22.webp", "gp2_23.webp", "gp2_24.webp", "gp2_25.webp", "gp2_26.webp"], "music": "simul"}, "art_32": {"pages": ["f22_01.webp", "f22_02.webp", "f22_03.webp", "f22_04.webp", "f22_05.webp", "f22_06.webp", "f22_07.webp", "f22_08.webp", "f22_09.webp", "f22_10.webp", "f22_11.webp", "f22_12.webp"], "music": "simul"}, "art_33": {"pages": ["fict_01.webp", "fict_02.webp", "fict_03.webp", "fict_04.webp", "fict_05.webp", "fict_06.webp", "fict_07.webp", "fict_08.webp", "fict_09.webp"], "music": "fiction"}, "art_34": {"pages": ["hardw_01.webp", "hardw_02.webp", "hardw_03.webp", "hardw_04.webp", "hardw_05.webp", "hardw_06.webp", "hardw_07.webp", "hardw_08.webp", "hardw_09.webp", "hardw_10.webp", "hardw_11.webp", "hardw_12.webp", "hardw_13.webp", "hardw_14.webp", "hardw_15.webp", "hardw_16.webp", "hardw_17.webp", "hardw_18.webp", "hardw_19.webp", "hardw_20.webp"], "music": "hardw"}, "art_35": {"pages": ["lett_01.webp", "lett_02.webp", "lett_03.webp"], "music": "intr_edi"}, "art_36": {"pages": ["mupp_01.webp", "mupp_02.webp", "mupp_03.webp"], "music": "kids"}, "art_37": {"pages": ["never_01.webp", "never_02.webp", "never_03.webp"], "music": "advent"}, "art_38": {"pages": ["nhl97_01.webp", "nhl97_02.webp", "nhl97_03.webp", "nhl97_04.webp", "nhl97_05.webp", "nhl97_06.webp", "nhl97_07.webp"], "music": "sport"}, "art_39": {"pages": ["oldg_01.webp", "oldg_02.webp", "oldg_03.webp", "oldg_04.webp", "oldg_05.webp", "oldg_06.webp", "oldg_07.webp", "oldg_08.webp", "oldg_09.webp"], "music": "old"}, "art_40": {"pages": ["privt_01.webp", "privt_02.webp", "privt_03.webp", "privt_04.webp", "privt_05.webp", "privt_06.webp", "privt_07.webp", "privt_08.webp", "privt_09.webp", "privt_10.webp"], "music": "simul"}, "art_41": {"pages": ["credi_01.webp"], "music": "credits"}, "art_42": {"pages": ["lords_01.webp", "lords_02.webp", "lords_03.webp", "lords_04.webp", "lords_05.webp", "lords_06.webp"], "music": "strat"}, "art_43": {"pages": ["gex_01.webp", "gex_02.webp", "gex_03.webp"], "music": "arcade"}, "art_44": {"pages": ["drea1_01.webp"], "music": null, "mode": "ad"}, "art_45": {"pages": ["drea2_01.webp"], "music": null, "mode": "ad"}, "art_46": {"pages": ["formo_01.webp"], "music": null, "mode": "ad"}, "art_47": {"pages": ["new_01.webp", "new_02.webp", "new_03.webp", "new_04.webp", "new_05.webp", "new_06.webp", "new_07.webp"], "music": "news"}, "magasin": {"pages": ["magasin.webp"], "music": "intr_edi"}, "dissites": {"pages": ["dissites.webp"], "music": "intr_edi", "mode": "scroll", "height": 3625}, "top100_7": {"pages": ["top100_7.webp"], "music": "news", "mode": "scroll", "height": 4625}, "compulin": {"pages": ["compulin.webp"], "music": null, "mode": "ad"}, "gl": {"pages": ["gl.webp"], "music": null, "mode": "ad"}, "tm1": {"pages": ["tm1.webp", "tm2.webp"], "music": null, "mode": "ad-pages"}, "podpiska": {"pages": ["drea1_01.webp"], "music": null, "mode": "ad"}, "authors": {"pages": ["authors.webp"], "music": null, "mode": "ad"}, "publishi": {"pages": ["publishi.webp"], "music": null, "mode": "ad"}, "work": {"pages": ["work.webp"], "music": null, "mode": "ad"}, "sec500": {"pages": ["sec500.webp"], "music": null, "mode": "ad"}, "dinreklm": {"pages": ["dinreklm.webp"], "music": null, "mode": "ad"}, "rocksbg": {"pages": ["rocksbg.webp"], "music": null, "mode": "ad"}};

function onMainClick(hs) {
  if (hs.kind === 'exit') {
    playSfx('exit.wav');
    startSplashSequence();
    return;
  }
  if (hs.kind === 'menu') {
    openSubmenu(hs.id, hs.music);
    return;
  }
  if (hs.kind === 'article') {
    openArticle(hs.id, hs.music, hs.startPage || 0);
    return;
  }
}

function openSubmenu(id, musicTrack) {
  const conf = SUBMENUS[id];
  if (!conf) {
    return;
  }

  if (conf.mode === 'scroll') {

    const oldSnap = currentSnapshot();
    article = { id: id, pages: [conf.image.replace('assets/img/content/','')], music: musicTrack || conf.music_on_open, mode: 'scroll', height: conf.height || 3000 };
    currentPage = 0;
    isScrollMode = true;
    if (article.music) playMusic(article.music);
    showView('viewer');
    showScrollPage();
    const newSnap = currentSnapshot();
    if (oldSnap && newSnap) runTransition(oldSnap, newSnap, 'next', null);
    else playSfx('anim1.wav');
    return;
  }
  if (currentView === 'submenu' && currentSubmenuId) {
    submenuStack.push(currentSubmenuId);
  } else {
    submenuStack = [];
  }
  const oldSnap = currentSnapshot();
  currentSubmenuId = id;
  submenuImg.src = conf.image;
  buildHotspots(submenuImage, conf.hotspots, onSubmenuClick);
  showView('submenu');
  if (musicTrack || conf.music_on_open) {
    playMusic(musicTrack || conf.music_on_open);
  }
  const newSnap = currentSnapshot();
  if (oldSnap && newSnap) runTransition(oldSnap, newSnap, 'next', null);
  else playSfx('anim1.wav');
}

function showScrollPage() {
  pageImage.style.display = 'none';
  edgeTop.style.display = 'none';
  edgeBottom.style.display = 'none';
  tallScroll.style.display = 'block';
  const url = 'assets/img/content/' + (article.pages[0] || '');
  const h = article.height || 3000;

  tallContent.style.width = '1600px';
  tallContent.style.height = h + 'px';
  tallImage.style.width = '1600px';
  tallImage.style.height = h + 'px';
  tallImage.style.backgroundImage = 'url("' + url + '")';
  tallImage.style.backgroundSize = '1600px ' + h + 'px';
  tallContent.style.transform = '';
  tallScroll.scrollTop = 0;
  clearHotspots(viewViewer);
}

const SCROLL_SPEED = 5.85;
const EDGE_ZONE = 0.05;
let tallRaf = null, tallDir = 0;
function tallScrollStep() {
  if (tallDir === 0 || !isScrollMode) { tallRaf = null; return; }
  tallScroll.scrollTop += tallDir * SCROLL_SPEED;
  if (tallScroll.scrollTop < 0) tallScroll.scrollTop = 0;
  const max = tallScroll.scrollHeight - tallScroll.clientHeight;
  if (tallScroll.scrollTop > max) tallScroll.scrollTop = max;
  tallRaf = requestAnimationFrame(tallScrollStep);
}
tallScroll.addEventListener('mousemove', function (e) {
  if (currentView !== 'viewer' || !isScrollMode) return;
  const rect = tallScroll.getBoundingClientRect();
  const y = e.clientY - rect.top, h = rect.height, edge = h * EDGE_ZONE;
  if (y <= edge) {
    if (tallDir !== -1) { tallDir = -1; if (!tallRaf) tallRaf = requestAnimationFrame(tallScrollStep); }
  } else if (y >= h - edge) {
    if (tallDir !== 1) { tallDir = 1; if (!tallRaf) tallRaf = requestAnimationFrame(tallScrollStep); }
  } else {
    tallDir = 0;
  }
});
tallScroll.addEventListener('mouseleave', function () { tallDir = 0; });

tallScroll.addEventListener('wheel', function (e) {
  if (!isScrollMode) return;
  e.stopPropagation();
}, { passive: true });
document.addEventListener('wheel', function (e) {
  if (isScrollMode || currentView === 'viewer') {

    if (e.target === document.body || e.target === document.documentElement) {
      e.preventDefault();
    }
  }
}, { passive: false });

function onSubmenuClick(hs) {
  if (hs.kind === 'menu') {
    openSubmenu(hs.id, hs.music);
    return;
  }
  if (hs.kind === 'article') {
    openArticle(hs.id, hs.music, hs.startPage || 0);
    return;
  }
  if (hs.kind === 'advert') {
    openArticle(hs.id, hs.music, hs.startPage || 0);
    return;
  }
  if (hs.kind === 'demo') {
    openDemoPlaceholder();
    return;
  }
}

const AD_POOL = [{"type": "img", "src": "assets/img/content/compulin.webp"}, {"type": "img", "src": "assets/img/content/gl.webp"}, {"type": "img", "src": "assets/img/content/publishi.webp"}, {"type": "img", "src": "assets/img/content/sec500.webp"}, {"type": "img", "src": "assets/img/content/tm1.webp"}, {"type": "img", "src": "assets/img/content/authors.webp"}, {"type": "img", "src": "assets/img/content/work.webp"}, {"type": "img", "src": "assets/img/content/dinreklm.webp"}, {"type": "img", "src": "assets/img/content/rocksbg.webp"}, {"type": "img", "src": "assets/img/content/formo_01.webp"}, {"type": "img", "src": "assets/img/content/drea1_01.webp"}];

function openDemoPlaceholder() {
  article = { id: 'demo', pages: [], music: null, mode: 'demo' };
  currentPage = 0;
  isScrollMode = false;
  showView('viewer');
  pageImage.style.display = 'block';
  tallScroll.style.display = 'none';
  pageImage.style.backgroundImage = 'url(../../shared/img/demo.webp)';
  edgeTop.className = 'edge-zone top inactive';
  edgeBottom.className = 'edge-zone bottom inactive';
  clearHotspots(viewViewer);
}

pageImage.addEventListener('click', function (e) {
  if (!article) return;
  if (article.mode === 'ad' || article.mode === 'demo') {
    if (window._adClickGuard && Date.now() < window._adClickGuard) return;
    e.preventDefault();
    e.stopPropagation();
    goBack();
  }
});

function openArticle(id, musicTrack, startPage) {
  startPage = startPage || 0;
  const conf = ARTICLES[id];
  if (!conf) {
    return;
  }
  if (txBusy || adBusy) return;
  // guard against click-through when opening ad pages
  if (conf.mode === 'ad' || conf.mode === 'ad-pages' || conf.mode === 'demo') {
    window._adClickGuard = Date.now() + 500;
  }
  const oldSnap = currentSnapshot();
  article = {
    id: id,
    pages: conf.pages,
    music: musicTrack || conf.music,
    mode: conf.mode || '',
    height: conf.height || 0
  };
  currentPage = Math.max(0, Math.min(startPage, article.pages.length - 1));
  nestedParent = null;
  if (conf.mode === 'scroll') {
    isScrollMode = true;
    if (article.music) playMusic(article.music);
    showView('viewer');
    showScrollPage();
  } else {
    isScrollMode = false;
    if (article.music) playMusic(article.music);
    showView('viewer');
    showPage(currentPage);
  }
  const newSnap = currentSnapshot();
  if (oldSnap && newSnap) runTransition(oldSnap, newSnap, 'next', null);
  else playSfx('anim1.wav');
}

function showPage(n) {
  if (!article || !article.pages.length) return;
  currentPage = n;
  isScrollMode = false;
  const file = article.pages[n];
  const stem = file.replace(/\.webp$/i, '');
  const url = 'assets/img/content/' + file;
  pageImage.style.display = 'block';
  tallScroll.style.display = 'none';
  edgeTop.style.display = 'block';
  edgeBottom.style.display = 'block';
  pageImage.style.backgroundImage = 'url(' + url + ')';
  const mode = article.mode || '';
  const canPage = (mode === '' || mode === 'ad-pages');
  edgeTop.className = 'edge-zone top' + (canPage && n > 0 ? ' active' : ' inactive');
  edgeBottom.className = 'edge-zone bottom' + (canPage && n < article.pages.length - 1 ? ' active' : ' inactive');
  clearHotspots(viewViewer);

  if (mode === 'ad-pdp' && n === 0) {
    const el = document.createElement('div');
    el.className = 'hotspot';
    el.style.left = '235px';
    el.style.top = '1090px';
    el.style.width = '1123px';
    el.style.height = '73px';
    el.style.cursor = 'url("../../shared/img/cursor-green.webp") 2 8, auto';
    el.addEventListener('click', function (e) {
      e.stopPropagation();
      if (currentPage < article.pages.length - 1) showPage(currentPage + 1);
    });
    viewViewer.appendChild(el);
  }

  // PAGE_HOTSPOTS also for ad pages (formo video, drea1 link, etc.)
  const list = PAGE_HOTSPOTS[stem] || [];
  list.forEach(function (hs) {
    const el = document.createElement('div');
    el.className = 'hotspot';
    el.style.left = hs.x + 'px';
    el.style.top = hs.y + 'px';
    el.style.width = hs.w + 'px';
    el.style.height = hs.h + 'px';
    if (hs.kind === 'screenshot') {
      el.style.cursor = 'url("../../shared/img/cursor-zoom.webp") 16 14, auto';
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        openScreenshotPopup(hs);
      });
    } else if (hs.kind === 'video') {
      el.style.cursor = 'url("../../shared/img/cursor-video.webp") 16 14, auto';
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        const key = hs.video || stem;
        const info = (typeof VIDEO_MAP !== 'undefined' && VIDEO_MAP[key]) || VIDEO_BY_PAGE[key] || VIDEO_BY_PAGE[stem];
        if (info) openVkVideo(info);
      });
    } else if (hs.kind === 'article_link') {
      el.style.cursor = 'url("../../shared/img/cursor-green.webp") 2 8, auto';
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        if (hs.article) openArticle(hs.article, null, 0);
      });
    }
    viewViewer.appendChild(el);
  });
}

let popupBusy = false;
function openScreenshotPopup(hs) {
  if (!hs || !(hs.full || hs.src) || popupBusy) return;
  popupBusy = true;
  playSfx('anim1.wav');
  const src = 'assets/img/content/' + (hs.full || hs.src);
  popupImage.style.backgroundImage = 'url("' + src + '")';
  popupImage.style.backgroundSize = '100% 100%';
  popupImage.style.backgroundRepeat = 'no-repeat';
  popupImage.style.backgroundPosition = 'center center';

  popupImage.style.transition = 'none';
  popupImage.style.left = (hs.x || 0) + 'px';
  popupImage.style.top = (hs.y || 0) + 'px';
  popupImage.style.width = (hs.w || 400) + 'px';
  popupImage.style.height = (hs.h || 250) + 'px';
  popupOverlay.style.background = 'rgba(0,0,0,0)';
  popupOverlay.classList.add('visible');
  void popupImage.offsetWidth;
  popupImage.style.transition = 'left 1s ease, top 1s ease, width 1s ease, height 1s ease';
  popupOverlay.style.transition = 'background 1s ease';
  popupImage.style.left = '0px';
  popupImage.style.top = '0px';
  popupImage.style.width = '1600px';
  popupImage.style.height = '1200px';
  popupOverlay.style.background = 'rgba(0,0,0,0.85)';
  setTimeout(function () {
    popupBusy = false;
    popupImage.style.transition = '';
    popupOverlay.style.transition = '';
    popupImage.style.backgroundSize = '1600px 1200px';
  }, 1050);
}
function closePopup() {
  if (popupBusy) return;
  popupOverlay.classList.remove('visible');
  popupImage.style.backgroundImage = 'none';
  popupImage.style.left = '0px';
  popupImage.style.top = '0px';
  popupImage.style.width = '1600px';
  popupImage.style.height = '1200px';
  popupImage.style.backgroundSize = '1600px 1200px';
  popupOverlay.style.background = 'rgba(0,0,0,0.85)';
}
popupHit.addEventListener('click', function (e) {
  e.preventDefault();
  closePopup();
});

function goPage(dir) {
  if (txBusy || !article) return;
  const next = currentPage + dir;
  if (next < 0 || next >= article.pages.length) return;
  const oldSnap = currentSnapshot();
  showPage(next);
  const newSnap = currentSnapshot();
  if (oldSnap && newSnap) runTransition(oldSnap, newSnap, dir > 0 ? 'next' : 'prev', null);
  else playSfx('anim1.wav');
}
function pagePrev() { goPage(-1); }
function pageNext() { goPage(1); }

edgeTop.addEventListener('click', function () {
  if (edgeTop.classList.contains('active')) pagePrev();
});
edgeBottom.addEventListener('click', function () {
  if (edgeBottom.classList.contains('active')) pageNext();
});

document.addEventListener('keydown', function (e) {
  if (currentView !== 'viewer') return;
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); pagePrev(); }
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); pageNext(); }
});

function goBack() {
  if (txBusy) return;
  if (currentView === 'splash') { advanceSplash(); return; }
  if (adBusy) { hideAdInterstitial(); return; }
  if (popupOverlay.classList.contains('visible')) { closePopup(); return; }
  if (videoOverlay.classList.contains('visible')) { closeVideo(); return; }
  if (overlayMode) { closeOverlay(); return; }

  if (currentView === 'viewer') {
    if (nestedParent) { nestedParent = null; return; }
    const isAdArticle = article && (article.mode === 'ad' || article.mode === 'ad-pages' || article.mode === 'ad-pdp' || article.mode === 'demo');
    const pageSnap = currentSnapshot();

    function clearViewer() {
      isScrollMode = false;
      tallDir = 0;
      pageImage.style.display = 'block';
      pageImage.style.backgroundImage = '';
      tallScroll.style.display = 'none';
      tallImage.style.backgroundImage = '';
      tallImage.style.height = '';
      edgeTop.style.display = 'block';
      edgeBottom.style.display = 'block';
      article = null;
      clearHotspots(viewViewer);
      closeRightPanel();
    }

    if (currentSubmenuId && SUBMENUS[currentSubmenuId] && SUBMENUS[currentSubmenuId].mode !== 'scroll') {

      function goSub(adSrc) {
        clearViewer();
        showView('submenu');
        const conf = SUBMENUS[currentSubmenuId];
        submenuImg.src = conf.image;
        buildHotspots(submenuImage, conf.hotspots, onSubmenuClick);
        const newSnap = currentSnapshot();
        const fromSnap = adSrc ? makeSnap(adSrc, STAGE_H, 0) : pageSnap;
        if (fromSnap && newSnap) runTransition(fromSnap, newSnap, 'prev', null);
      }
      if (isAdArticle) {
        if (window._pendingAfterAd) {
          const cb = window._pendingAfterAd; window._pendingAfterAd = null;
          const adSrc = (pageSnap && pageSnap.url) ? pageSnap.url : null;
          clearViewer();
          cb(adSrc);
        } else goSub(null);
      } else showRandomAd(goSub);
    } else {

      function goMenu(adSrc) {
        clearViewer();
        currentSubmenuId = null;
        submenuStack = [];
        showView('menu');
        buildHotspots(menuImage, MAIN_HOTSPOTS, onMainClick);
        const newSnap = currentSnapshot();
        if (adSrc) {
          const fromSnap = makeSnap(adSrc, STAGE_H, 0);
          if (fromSnap && newSnap) runTransition(fromSnap, newSnap, 'prev', null);
        }
      }
      if (isAdArticle) {
        if (window._pendingAfterAd) {
          const cb = window._pendingAfterAd; window._pendingAfterAd = null;
          const adSrc = (pageSnap && pageSnap.url) ? pageSnap.url : null;
          clearViewer();
          cb(adSrc);
        } else goMenu(null);
      } else showRandomAd(goMenu);
    }
    return;
  }

  if (currentView === 'submenu') {

    if (submenuStack.length) {
      const parent = submenuStack.pop();
      const oldSnap = currentSnapshot();
      currentSubmenuId = parent;
      const conf = SUBMENUS[parent];
      function applyParent() {
        if (conf) {
          submenuImg.src = conf.image;
          buildHotspots(submenuImage, conf.hotspots, onSubmenuClick);
          showView('submenu');
        }
      }
      fadeBlackBrief(function () {
        applyParent();
      });
    } else {
      fadeBlackBrief(function () {
        currentSubmenuId = null;
        showView('menu');
        buildHotspots(menuImage, MAIN_HOTSPOTS, onMainClick);
      });
    }
    return;
  }
}

function closeOverlay() {
  hideOverlay();
}

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    e.preventDefault();
    goBack();
  }
});
document.addEventListener('contextmenu', function (e) {
  e.preventDefault();
  goBack();
});

const PANEL_W = 235;
const RIGHT_PANEL_W = 248;
const SLIDER_TOP = 261;
const SLIDER_BOT = 774;
const SLIDER_W = 40;
const SLIDER_H = 14;
const SLIDER_Y_NUDGE = 6;

const leftPanel = document.getElementById('left-panel');
const rightPanel = document.getElementById('right-panel');
const sliderSfx = document.getElementById('sliderSfx');
const sliderMusic = document.getElementById('sliderMusic');

function cursorHidden() {
  return overlayMode !== null || txBusy || popupOverlay.classList.contains('visible') || videoOverlay.classList.contains('visible');
}
function volToY(vol) {
  return SLIDER_TOP + (1 - vol) * (SLIDER_BOT - SLIDER_TOP);
}
function yToVol(y) {
  const t = (y - SLIDER_TOP) / (SLIDER_BOT - SLIDER_TOP);
  return Math.max(0, Math.min(1, 1 - t));
}
function placeSlider(el, centerX, vol) {
  const cy = volToY(vol) + SLIDER_Y_NUDGE;
  el.style.left = (centerX - SLIDER_W / 2) + 'px';
  el.style.top = (cy - SLIDER_H / 2) + 'px';
  el.style.width = SLIDER_W + 'px';
  el.style.height = SLIDER_H + 'px';
  el.style.backgroundSize = SLIDER_W + 'px 14px';
}
function updateSliderPositions() {
  placeSlider(sliderMusic, 120, musicVol);
  placeSlider(sliderSfx, 175, sfxVol);
}
updateSliderPositions();

function openLeftPanel() {
  if (cursorHidden() || leftPanelOpen) return;
  leftPanel.classList.add('open');
  leftPanelOpen = true;
}
function closeLeftPanel() {
  if (!leftPanelOpen) return;
  leftPanel.classList.remove('open');
  leftPanelOpen = false;
  draggingSlider = null;
}
function openRightPanel() {
  if (cursorHidden() || rightPanelOpen) return;
  if (currentView !== 'viewer' || isScrollMode) return;
  buildPgBtns();
  rightPanel.classList.add('open');
  rightPanelOpen = true;
}
function closeRightPanel() {
  if (!rightPanelOpen) return;
  rightPanel.classList.remove('open');
  rightPanelOpen = false;
  resetPgBtns();
}

const PG_BTNS = {
  '1': { x: 40, y: 255, w: 108, h: 63 },
  '2': { x: 41, y: 328, w: 107, h: 73 },
  '3': { x: 41, y: 401, w: 107, h: 73 },
  '4': { x: 41, y: 473, w: 107, h: 73 },
  '5': { x: 41, y: 546, w: 107, h: 73 },
  '6': { x: 41, y: 618, w: 107, h: 73 },
  '7': { x: 41, y: 691, w: 107, h: 73 },
  '8': { x: 41, y: 763, w: 107, h: 73 },
  '9': { x: 41, y: 836, w: 107, h: 73 },
  '0': { x: 41, y: 908, w: 107, h: 73 },
  '-': { x: 41, y: 981, w: 107, h: 73 }
};
let pgBtnEls = {};
let pgMulti = false;
let pgFirstDigit = null;

function pageCount() {
  return (article && article.pages) ? article.pages.length : 0;
}
function setPgBtnState(key, on) {
  const el = pgBtnEls[key];
  if (!el) return;
  const name = (key === '-') ? 'btn-' : ('btn' + key);
  el.style.backgroundImage = 'url("../../shared/img/' + name + (on ? '_on' : '_off') + '.webp")';
}
function resetPgBtns() {
  pgMulti = false;
  pgFirstDigit = null;
  Object.keys(pgBtnEls).forEach(function (k) { setPgBtnState(k, false); });
}
function clearPgBtns() {
  Object.keys(pgBtnEls).forEach(function (k) { pgBtnEls[k].remove(); });
  pgBtnEls = {};
  pgMulti = false;
  pgFirstDigit = null;
}
function buildPgBtns() {
  clearPgBtns();
  const n = pageCount();
  if (n < 1) return;
  const multi = n >= 10;
  let keys = multi ? ['1','2','3','4','5','6','7','8','9','0','-'] : [];
  if (!multi) for (let i = 1; i <= n; i++) keys.push(String(i));
  keys.forEach(function (key) {
    const spec = PG_BTNS[key];
    if (!spec) return;
    const el = document.createElement('div');
    el.className = 'pg-btn';
    el.dataset.key = key;
    el.style.left = spec.x + 'px';
    el.style.top = spec.y + 'px';
    el.style.width = spec.w + 'px';
    el.style.height = spec.h + 'px';
    const name = (key === '-') ? 'btn-' : ('btn' + key);
    el.style.backgroundImage = 'url("../../shared/img/' + name + '_off.webp")';
    el.style.backgroundSize = spec.w + 'px ' + spec.h + 'px';
    el.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      onPgBtn(key);
    });
    rightPanel.appendChild(el);
    pgBtnEls[key] = el;
  });
}
function jumpToPageNum(num1based) {
  const n = pageCount();
  if (num1based < 1 || num1based > n) { resetPgBtns(); return; }
  const idx = num1based - 1;
  if (idx === currentPage) { resetPgBtns(); return; }
  showPage(idx);
  resetPgBtns();
  closeRightPanel();
}
function onPgBtn(key) {
  const n = pageCount();
  if (n < 1) return;
  if (n < 10) {
    if (key === '-' || key === '0') return;
    jumpToPageNum(parseInt(key, 10));
    return;
  }
  if (key === '-') {
    if (pgMulti) { resetPgBtns(); return; }
    pgMulti = true;
    pgFirstDigit = null;
    setPgBtnState('-', true);
    return;
  }
  if (!pgMulti) {
    const num = (key === '0') ? 10 : parseInt(key, 10);
    if (num <= n) jumpToPageNum(num);
    else resetPgBtns();
    return;
  }
  if (pgFirstDigit === null) {
    pgFirstDigit = key;
    setPgBtnState(key, true);
    return;
  }
  jumpToPageNum(parseInt(pgFirstDigit + key, 10));
}

stage.addEventListener('mousemove', function (e) {
  if (cursorHidden()) { closeLeftPanel(); closeRightPanel(); return; }
  if (draggingSlider) return;
  const rect = stage.getBoundingClientRect();
  const scale = rect.width / STAGE_W;
  const x = (e.clientX - rect.left) / scale;
  if (!leftPanelOpen) {
    if (x <= STAGE_W * 0.05) openLeftPanel();
  } else {
    if (x > PANEL_W + STAGE_W * 0.05) closeLeftPanel();
  }
  if (currentView === 'viewer' && !isScrollMode) {
    if (!rightPanelOpen) {
      if (x >= STAGE_W * (1 - 0.05)) openRightPanel();
    } else {
      if (x < STAGE_W - RIGHT_PANEL_W - STAGE_W * 0.05) closeRightPanel();
    }
  } else {
    closeRightPanel();
  }
});

function onSliderDown(which, e) {
  e.preventDefault(); e.stopPropagation();
  draggingSlider = which;
}
sliderSfx.addEventListener('mousedown', function (e) { onSliderDown('sfx', e); });
sliderMusic.addEventListener('mousedown', function (e) { onSliderDown('music', e); });
document.addEventListener('mousemove', function (e) {
  if (!draggingSlider) return;
  const rect = stage.getBoundingClientRect();
  const scale = rect.height / STAGE_H;
  const y = (e.clientY - rect.top) / scale;
  const cy = Math.max(SLIDER_TOP, Math.min(SLIDER_BOT, y - SLIDER_Y_NUDGE));
  const vol = yToVol(cy);
  if (draggingSlider === 'sfx') {
    setSfxVolume(vol);
    placeSlider(sliderSfx, 175, sfxVol);
  } else {
    setMusicVolume(vol);
    placeSlider(sliderMusic, 120, musicVol);
  }
});
document.addEventListener('mouseup', function () { draggingSlider = null; });

function showOverlay(url, mode) {
  closeLeftPanel();
  closeRightPanel();
  overlayMode = mode;
  overlayScreen.style.backgroundImage = 'url("' + url + '")';
  overlayScreen.style.display = 'block';
  overlayScreen.style.opacity = '0';
  void overlayScreen.offsetWidth;
  overlayScreen.classList.add('visible');
  overlayScreen.style.opacity = '1';
}
function hideOverlay() {
  if (!overlayMode) return;
  const wasBoss = (overlayMode === 'boss');
  overlayScreen.style.opacity = '0';
  setTimeout(function () {
    overlayScreen.classList.remove('visible');
    overlayScreen.style.display = 'none';
    overlayScreen.style.backgroundImage = '';
    overlayMode = null;
    if (wasBoss && currentTrack) {
      try { music.play().catch(function(){}); } catch (e) {}
    }
  }, 400);
}
document.getElementById('btnHelp').addEventListener('click', function (e) {
  e.preventDefault(); e.stopPropagation();
  showOverlay('assets/img/content/help.webp', 'help');
});
document.getElementById('btnBoss').addEventListener('click', function (e) {
  e.preventDefault(); e.stopPropagation();
  showOverlay('assets/img/content/boss.webp', 'boss');
  try { music.pause(); } catch (err) {}
});
document.getElementById('btnOs').addEventListener('click', function (e) {
  e.preventDefault(); e.stopPropagation();
  closeLeftPanel();
  playSfx('exit.wav');
  startSplashSequence();
});
document.getElementById('overlayHit').addEventListener('click', function (e) {
  e.preventDefault();
  hideOverlay();
});

const VIDEO_MAP = {"fork": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239159&hash=11aecce5579986bd&hd=3&autoplay=1", "w": 1280, "h": 720}, "bedlam1": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239157&hash=e5f8396d2114cd18&hd=3&autoplay=1", "w": 1280, "h": 720}, "cloak1": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239154&hash=f9b5809e278e94dd&hd=3&autoplay=1", "w": 1280, "h": 720}, "comanch3": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239155&hash=a8eb41ada13841b5&hd=3&autoplay=1", "w": 1280, "h": 720}, "arm_fist": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239156&hash=8f69411aff2c8f74&hd=3&autoplay=1", "w": 1280, "h": 720}, "gp2_1": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239163&hash=c75615921ca6a975&hd=3&autoplay=1", "w": 1280, "h": 720}, "lords2": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239165&hash=ec9428303bf542aa&hd=3&autoplay=1", "w": 1280, "h": 720}, "broken": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239160&hash=6094303b7ac5ac16&hd=3&autoplay=1", "w": 1280, "h": 720}, "crusade2": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239161&hash=532b330be80d4d32&hd=3&autoplay=1", "w": 1280, "h": 720}, "pray_f_d": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239167&hash=2bbd7845ff2d7715&hd=3&autoplay=1", "w": 1280, "h": 720}, "privat2": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239162&hash=4406baf7d5898648&hd=3&autoplay=1", "w": 1280, "h": 720}, "sc3": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239158&hash=9e0f2428f327b597&hd=3&autoplay=1", "w": 1280, "h": 720}, "monkey3": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239168&hash=9c6ffc7e1961b25d&hd=3&autoplay=1", "w": 1280, "h": 720}, "dager": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239164&hash=4f0421d094a4e41b&hd=3&autoplay=1", "w": 1280, "h": 720}, "formoza": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239166&hash=eaaba66212a1ebd8&hd=3&autoplay=1", "w": 1280, "h": 720}};
const VIDEO_BY_PAGE = VIDEO_MAP;

function openVkVideo(info) {
  if (!info || !info.src) return;
  closeRightPanel();
  closePopup();
  try { music.pause(); } catch (e) {}
  const vw = info.w || 1280, vh = info.h || 720;
  const maxW = 1500, maxH = 1100;
  const scale = Math.min(maxW / vw, maxH / vh, 1);
  const dispW = Math.round(vw * scale);
  const dispH = Math.round(vh * scale);
  videoFrameWrap.style.width = dispW + 'px';
  videoFrameWrap.style.height = dispH + 'px';
  videoFrameWrap.style.left = '50%';
  videoFrameWrap.style.top = '50%';
  videoFrameWrap.style.transform = 'translate(-50%, -50%)';
  videoFrameWrap.style.position = 'absolute';
  videoFrameWrap.style.boxShadow = '0 0 40px #000';
  videoFrameWrap.innerHTML = '';
  const iframe = document.createElement('iframe');
  iframe.src = info.src;
  iframe.width = String(dispW);
  iframe.height = String(dispH);
  iframe.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture; screen-wake-lock;');
  iframe.setAttribute('allowfullscreen', '');
  iframe.setAttribute('frameborder', '0');
  iframe.setAttribute('referrerpolicy', 'no-referrer');
  iframe.style.border = '0';
  iframe.style.width = dispW + 'px';
  iframe.style.height = dispH + 'px';
  iframe.style.background = '#000';
  videoFrameWrap.appendChild(iframe);
  videoOverlay.classList.add('visible');
}
function closeVideo() {
  videoOverlay.classList.remove('visible');
  videoFrameWrap.innerHTML = '';
  if (music.paused && currentTrack) music.play().catch(function () {});
}
videoOverlay.addEventListener('click', function (e) {
  if (e.target === videoOverlay) {
    e.preventDefault();
    closeVideo();
  }
});
videoFrameWrap.addEventListener('click', function (e) { e.stopPropagation(); });

const SPLASH_KEY = 'sbg-1996-07-splash';
let splashStep = 0;
let splashBusy = false;
function setSplashBg(url) {
  splashImg.style.backgroundImage = url ? 'url("' + url + '")' : 'none';
}
function fadeSplashTo(url, then) {
  splashBusy = true;
  splashImg.style.opacity = '0';
  setTimeout(function () {
    setSplashBg(url);
    void splashImg.offsetWidth;
    splashImg.style.opacity = '1';
    setTimeout(function () {
      splashBusy = false;
      if (then) then();
    }, 450);
  }, 450);
}
function enterMenuFromSplash() {
  splashStep = 0;
  splashOverlay.classList.remove('visible');
  setSplashBg(null);
  splashImg.style.opacity = '1';
  viewMenu.style.display = 'block';
  currentView = 'menu';
  buildHotspots(menuImage, MAIN_HOTSPOTS, onMainClick);
  if (!currentTrack) playMusic('intr_edi');
}
function startSplashSequence() {
  viewMenu.style.display = 'none';
  viewSubmenu.style.display = 'none';
  viewViewer.style.display = 'none';
  currentView = 'splash';
  splashStep = 1;
  splashBusy = false;
  setSplashBg('assets/img/content/title.webp');
  splashImg.style.opacity = '1';
  splashOverlay.classList.add('visible');
  playMusic('intr_edi');
}
function advanceSplash() {
  if (splashBusy || splashStep === 0) return;
  if (splashStep === 1) {
    splashStep = 2;
    fadeSplashTo('assets/img/content/compulin.webp', null);
  } else if (splashStep === 2) {
    splashBusy = true;
    splashImg.style.opacity = '0';
    setTimeout(function () {
      enterMenuFromSplash();
      splashBusy = false;
    }, 450);
  }
}
if (splashHit) {
  splashHit.addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    advanceSplash();
  });
  splashHit.addEventListener('mousedown', function (e) { e.preventDefault(); });
}
if (splashOverlay) {
  splashOverlay.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  splashOverlay.addEventListener('dragstart', function (e) { e.preventDefault(); });
}

buildHotspots(menuImage, MAIN_HOTSPOTS, onMainClick);
try {
  if (!sessionStorage.getItem(SPLASH_KEY)) {
    sessionStorage.setItem(SPLASH_KEY, '1');
    startSplashSequence();
  } else {
    showView('menu');
    if (!currentTrack) playMusic('intr_edi');
  }
} catch (err) {
  startSplashSequence();
}

})();

