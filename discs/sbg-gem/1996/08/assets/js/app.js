(function () {
const STAGE_W = 1600, STAGE_H = 1200;
const SOUND_BASE = '../../shared/sound/';
const MUSIC_BASE = 'https://pub-458fa612ee1e4b929955e64ec40245a2.r2.dev/music/sbg-gem/1996/08/';
const IMG_BASE = '/cdmag-content01/sbg-gem/1996/08/';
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
    return makeSnap((IMG_BASE + 'cont_08.webp'), STAGE_H, 0);
  }
  if (currentView === 'submenu' && currentSubmenuId && SUBMENUS[currentSubmenuId]) {
    return makeSnap(SUBMENUS[currentSubmenuId].image, STAGE_H, 0);
  }
  if (currentView === 'viewer' && article && article.pages && article.pages.length) {
    if (isScrollMode) {
      const file = article.pages[0] || '';
      const url = file.indexOf('http') === 0 || file.indexOf('/') === 0 ? file : (IMG_BASE + file);
      return makeSnap(url, article.height || 3000, tallScroll.scrollTop || 0);
    }
    const file = article.pages[currentPage] || '';
    const url = file.indexOf('http') === 0 || file.indexOf('/') === 0 ? file : (IMG_BASE + file);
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
  if (src.indexOf('formo_01') >= 0 || src.indexOf('drea1_01') >= 0 || src.indexOf('650___01') >= 0 || src.indexOf('650_01') >= 0) {
    const artId = src.indexOf('formo_01') >= 0 ? 'art_39' : (src.indexOf('650') >= 0 ? 'art_40' : 'art_41');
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

const MAIN_HOTSPOTS = [{"x": 225, "y": 140, "w": 682, "h": 80, "label": "От редакции", "kind": "menu", "id": "edit_08"}, {"x": 225, "y": 250, "w": 682, "h": 80, "label": "Новости", "kind": "menu", "id": "news_08"}, {"x": 225, "y": 360, "w": 682, "h": 80, "label": "Обзоры", "kind": "menu", "id": "obzor_08"}, {"x": 225, "y": 468, "w": 682, "h": 80, "label": "Solutions", "kind": "menu", "id": "sol_08"}, {"x": 225, "y": 578, "w": 682, "h": 80, "label": "RPG — История жанра", "kind": "article", "id": "art_38", "music": "rpg"}, {"x": 225, "y": 685, "w": 682, "h": 80, "label": "CHEATS", "kind": "menu", "id": "che_08"}, {"x": 225, "y": 795, "w": 682, "h": 80, "label": "FICTION", "kind": "article", "id": "art_33", "music": "fiction"}, {"x": 225, "y": 905, "w": 682, "h": 80, "label": "РЕКЛАМА", "kind": "menu", "id": "rekl_08"}, {"x": 225, "y": 1022, "w": 682, "h": 52, "label": "ВЫХОД", "kind": "exit", "id": "exit"}];

const SUBMENUS = {"act_08": {"image": (IMG_BASE + "act_08.webp"), "hotspots": [{"x": 450, "y": 432, "w": 672, "h": 48, "label": "Amok", "kind": "article", "id": "art_1", "music": "action"}, {"x": 450, "y": 508, "w": 672, "h": 48, "label": "Dark Vengeance", "kind": "article", "id": "art_8", "music": "action"}, {"x": 450, "y": 558, "w": 672, "h": 48, "label": "Death Rally", "kind": "article", "id": "art_36", "music": "action"}, {"x": 450, "y": 658, "w": 672, "h": 48, "label": "Hexen II", "kind": "article", "id": "art_12", "music": "action"}, {"x": 450, "y": 735, "w": 672, "h": 48, "label": "Megarace II", "kind": "article", "id": "art_15", "music": "action"}, {"x": 450, "y": 810, "w": 672, "h": 48, "label": "Reverence", "kind": "article", "id": "art_20", "music": "action"}]}, "adv_08": {"image": (IMG_BASE + "adv_08.webp"), "hotspots": [{"x": 468, "y": 430, "w": 672, "h": 48, "label": "Broken Sword: Shadows of the Templars", "kind": "article", "id": "art_25", "music": "advent"}, {"x": 468, "y": 505, "w": 672, "h": 48, "label": "Drowned God", "kind": "article", "id": "art_6", "music": "advent"}, {"x": 468, "y": 580, "w": 672, "h": 48, "label": "Neo Hunter: Calia 2095", "kind": "article", "id": "art_13", "music": "advent"}, {"x": 468, "y": 655, "w": 672, "h": 48, "label": "Pyst", "kind": "article", "id": "art_18", "music": "advent"}, {"x": 468, "y": 728, "w": 672, "h": 48, "label": "Quest For Glory V: Dragon Fire", "kind": "article", "id": "art_35", "music": "advent"}, {"x": 468, "y": 802, "w": 672, "h": 48, "label": "Rama", "kind": "article", "id": "art_19", "music": "advent"}, {"x": 468, "y": 878, "w": 672, "h": 48, "label": "Realms of the Haunting", "kind": "article", "id": "art_21", "music": "advent"}, {"x": 468, "y": 952, "w": 672, "h": 48, "label": "The Incredible Shrinking Man", "kind": "article", "id": "art_23", "music": "advent"}]}, "edit_08": {"image": (IMG_BASE + "edit_08.webp"), "hotspots": [{"x": 460, "y": 468, "w": 672, "h": 48, "label": "От редакции", "kind": "article", "id": "art_28", "music": "intro_ed"}, {"x": 460, "y": 542, "w": 672, "h": 48, "label": "E-mail", "kind": "article", "id": "art_14", "music": "intro_ed"}, {"x": 460, "y": 618, "w": 672, "h": 48, "label": "Дистрибьюторы", "kind": "article", "id": "magasin"}, {"x": 460, "y": 692, "w": 672, "h": 48, "label": "Credits", "kind": "article", "id": "art_29", "music": "intro_ed"}]}, "news_08": {"image": (IMG_BASE + "news_08.webp"), "hotspots": [{"x": 460, "y": 545, "w": 672, "h": 48, "label": "News", "kind": "article", "id": "art_43", "music": "news"}, {"x": 460, "y": 620, "w": 672, "h": 48, "label": "Company News", "kind": "menu", "id": "cnmenu"}, {"x": 460, "y": 695, "w": 672, "h": 48, "label": "INTERNET TOP 100", "kind": "article", "id": "top100_8", "music": "news"}]}, "sim_08": {"image": (IMG_BASE + "sim_08.webp"), "hotspots": [{"x": 455, "y": 478, "w": 672, "h": 48, "label": "Archimedean Dynasty", "kind": "article", "id": "art_0", "music": "simul"}, {"x": 455, "y": 552, "w": 672, "h": 48, "label": "Creation", "kind": "article", "id": "art_3", "music": "simul"}, {"x": 455, "y": 628, "w": 672, "h": 48, "label": "Flying Corps", "kind": "article", "id": "art_32", "music": "simul"}, {"x": 455, "y": 702, "w": 672, "h": 48, "label": "Mechwarrior II: Mercenaries", "kind": "article", "id": "art_16", "music": "simul"}]}, "sol_08": {"image": (IMG_BASE + "sol_08.webp"), "hotspots": [{"x": 452, "y": 478, "w": 672, "h": 48, "label": "Broken Sword: Shadows Of The Templars", "kind": "article", "id": "art_2", "music": "sols"}, {"x": 452, "y": 548, "w": 672, "h": 48, "label": "Star Control III", "kind": "article", "id": "art_22", "music": "sols"}, {"x": 452, "y": 618, "w": 672, "h": 48, "label": "Fable", "kind": "article", "id": "art_9", "music": "sols"}]}, "str_08": {"image": (IMG_BASE + "str_08.webp"), "hotspots": [{"x": 450, "y": 420, "w": 672, "h": 48, "label": "BattleTech: Mech Commander", "kind": "article", "id": "art_37", "music": "strat"}, {"x": 450, "y": 495, "w": 672, "h": 48, "label": "Close Combat", "kind": "article", "id": "art_34", "music": "strat"}, {"x": 450, "y": 572, "w": 672, "h": 48, "label": "Dark Reign", "kind": "article", "id": "art_4", "music": "strat"}, {"x": 450, "y": 648, "w": 672, "h": 48, "label": "Destiny", "kind": "article", "id": "art_5", "music": "strat"}, {"x": 450, "y": 725, "w": 672, "h": 48, "label": "Steel Panthers II: Modern Battles", "kind": "article", "id": "art_17", "music": "strat"}, {"x": 450, "y": 800, "w": 672, "h": 48, "label": "Syndicate Wars", "kind": "article", "id": "art_24", "music": "strat"}, {"x": 450, "y": 880, "w": 672, "h": 48, "label": "Wages of War: The Business of Battle", "kind": "article", "id": "art_26", "music": "strat"}, {"x": 450, "y": 955, "w": 672, "h": 48, "label": "Wooden Ships & Iron Men", "kind": "article", "id": "art_27", "music": "strat"}]}, "obzor_08": {"image": (IMG_BASE + "obzor_08.webp"), "hotspots": [{"x": 22, "y": 115, "w": 590, "h": 42, "label": "Amok", "kind": "article", "id": "art_1", "music": "action"}, {"x": 22, "y": 188, "w": 590, "h": 42, "label": "Archimedean Dynasty", "kind": "article", "id": "art_0", "music": "simul"}, {"x": 22, "y": 258, "w": 590, "h": 42, "label": "BattleTech: Mech Commander", "kind": "article", "id": "art_37", "music": "strat"}, {"x": 22, "y": 335, "w": 590, "h": 42, "label": "Broken Sword: Shadows of the Templars", "kind": "article", "id": "art_25", "music": "advent"}, {"x": 22, "y": 408, "w": 590, "h": 42, "label": "Close Combat", "kind": "article", "id": "art_34", "music": "strat"}, {"x": 22, "y": 482, "w": 590, "h": 42, "label": "Creation", "kind": "article", "id": "art_3", "music": "simul"}, {"x": 22, "y": 552, "w": 590, "h": 42, "label": "Dark Reign", "kind": "article", "id": "art_4", "music": "strat"}, {"x": 22, "y": 628, "w": 590, "h": 42, "label": "Dark Vengeance", "kind": "article", "id": "art_8", "music": "action"}, {"x": 22, "y": 700, "w": 590, "h": 42, "label": "Death Rally", "kind": "article", "id": "art_36", "music": "action"}, {"x": 22, "y": 775, "w": 590, "h": 42, "label": "Destiny", "kind": "article", "id": "art_5", "music": "strat"}, {"x": 22, "y": 848, "w": 590, "h": 42, "label": "Drowned God", "kind": "article", "id": "art_6", "music": "advent"}, {"x": 22, "y": 920, "w": 590, "h": 42, "label": "Flying Corps", "kind": "article", "id": "art_32", "music": "simul"}, {"x": 22, "y": 995, "w": 590, "h": 42, "label": "Grid Runner", "kind": "article", "id": "art_10", "music": "arcade"}, {"x": 22, "y": 1065, "w": 590, "h": 42, "label": "Hexen II", "kind": "article", "id": "art_12", "music": "action"}, {"x": 628, "y": 115, "w": 590, "h": 42, "label": "Mechwarrior II: Mercenaries", "kind": "article", "id": "art_16", "music": "simul"}, {"x": 628, "y": 185, "w": 590, "h": 42, "label": "Megarace II", "kind": "article", "id": "art_15", "music": "action"}, {"x": 628, "y": 260, "w": 590, "h": 42, "label": "Neo Hunter: Calia 2095", "kind": "article", "id": "art_13", "music": "advent"}, {"x": 628, "y": 335, "w": 590, "h": 42, "label": "Pyst", "kind": "article", "id": "art_18", "music": "advent"}, {"x": 628, "y": 410, "w": 590, "h": 42, "label": "Quest For Glory V: Dragon Fire", "kind": "article", "id": "art_35", "music": "advent"}, {"x": 628, "y": 480, "w": 590, "h": 42, "label": "Rama", "kind": "article", "id": "art_19", "music": "advent"}, {"x": 628, "y": 552, "w": 590, "h": 42, "label": "Realms of the Haunting", "kind": "article", "id": "art_21", "music": "advent"}, {"x": 628, "y": 628, "w": 590, "h": 42, "label": "Reverence", "kind": "article", "id": "art_20", "music": "action"}, {"x": 628, "y": 702, "w": 590, "h": 42, "label": "Steel Panthers II: Modern Battles", "kind": "article", "id": "art_17", "music": "strat"}, {"x": 628, "y": 775, "w": 590, "h": 42, "label": "Syndicate Wars", "kind": "article", "id": "art_24", "music": "strat"}, {"x": 628, "y": 848, "w": 590, "h": 42, "label": "The Incredible Shrinking Man", "kind": "article", "id": "art_23", "music": "advent"}, {"x": 628, "y": 922, "w": 590, "h": 42, "label": "The Time Warp of Dr. Brain", "kind": "article", "id": "art_7", "music": "logic"}, {"x": 628, "y": 995, "w": 590, "h": 42, "label": "Wages of War: The Business of Battle", "kind": "article", "id": "art_26", "music": "strat"}, {"x": 628, "y": 1065, "w": 590, "h": 42, "label": "Wooden Ships & Iron Men", "kind": "article", "id": "art_27", "music": "strat"}, {"x": 1240, "y": 170, "w": 342, "h": 102, "label": "ARCADE", "kind": "article", "id": "art_10", "music": "arcade"}, {"x": 1240, "y": 330, "w": 342, "h": 102, "label": "ACTION", "kind": "menu", "id": "act_08"}, {"x": 1240, "y": 488, "w": 342, "h": 102, "label": "ADVENTURE", "kind": "menu", "id": "adv_08"}, {"x": 1240, "y": 645, "w": 342, "h": 102, "label": "LOGIC", "kind": "article", "id": "art_7", "music": "logic"}, {"x": 1240, "y": 802, "w": 342, "h": 102, "label": "STRATEGY", "kind": "menu", "id": "str_08"}, {"x": 1240, "y": 960, "w": 342, "h": 102, "label": "SIMULATION", "kind": "menu", "id": "sim_08"}, {"x": 318, "y": 1132, "w": 682, "h": 52, "label": "NEWS", "kind": "menu", "id": "news_08"}]}, "rekl_08": {"image": (IMG_BASE + "rekl_08.webp"), "hotspots": [{"x": 452, "y": 378, "w": 672, "h": 48, "label": "CompuLink", "kind": "article", "id": "compulin"}, {"x": 452, "y": 448, "w": 672, "h": 48, "label": "Формоза", "kind": "article", "id": "art_39"}, {"x": 452, "y": 518, "w": 672, "h": 48, "label": "Game Land", "kind": "article", "id": "gl"}, {"x": 452, "y": 588, "w": 672, "h": 48, "label": "Техника-Молодежи", "kind": "article", "id": "tm1"}, {"x": 452, "y": 658, "w": 672, "h": 48, "label": "SBG - Gold", "kind": "article", "id": "goldrekl"}, {"x": 452, "y": 728, "w": 672, "h": 48, "label": "SBG - Подписка", "kind": "article", "id": "podpiska"}, {"x": 452, "y": 798, "w": 672, "h": 48, "label": "SBG - Авторы", "kind": "article", "id": "authors"}, {"x": 452, "y": 868, "w": 672, "h": 48, "label": "SBG Publishing", "kind": "article", "id": "publishi"}, {"x": 452, "y": 938, "w": 672, "h": 48, "label": "Тайны 650 игр", "kind": "article", "id": "art_40"}, {"x": 452, "y": 1008, "w": 672, "h": 48, "label": "Энциклопедия динозавров", "kind": "article", "id": "dinreklm"}, {"x": 452, "y": 1078, "w": 672, "h": 48, "label": "Легенды тяжелого рока", "kind": "article", "id": "rocksvg"}]}, "top100_8": {"image": (IMG_BASE + "top100_8.webp"), "hotspots": [], "music": "news", "mode": "scroll"}, "che_08": {"image": (IMG_BASE + "che_08.webp"), "hotspots": [{"x": 470, "y": 402, "w": 672, "h": 48, "label": "Hellbender", "kind": "article", "id": "art_30", "music": "cheats"}, {"x": 470, "y": 472, "w": 672, "h": 48, "label": "Death Rally", "kind": "article", "id": "art_30", "music": "cheats", "startPage": 1}, {"x": 470, "y": 542, "w": 672, "h": 48, "label": "Monster Truck Madness", "kind": "article", "id": "art_30", "music": "cheats"}, {"x": 470, "y": 612, "w": 672, "h": 48, "label": "SkyNET", "kind": "article", "id": "art_30", "music": "cheats", "startPage": 2}, {"x": 470, "y": 682, "w": 672, "h": 48, "label": "Deadlock", "kind": "article", "id": "art_30", "music": "cheats", "startPage": 3}, {"x": 470, "y": 752, "w": 672, "h": 48, "label": "Tracer", "kind": "article", "id": "art_30", "music": "cheats", "startPage": 4}, {"x": 470, "y": 822, "w": 672, "h": 48, "label": "War Wind", "kind": "article", "id": "art_30", "music": "cheats", "startPage": 4}, {"x": 470, "y": 892, "w": 672, "h": 48, "label": "CyberGladiators", "kind": "article", "id": "art_30", "music": "cheats", "startPage": 5}]}, "cnmenu": {"image": (IMG_BASE + "cnmenu.webp"), "hotspots": [{"x": 258, "y": 305, "w": 672, "h": 48, "label": "Из 3D Realms ушли разработчики Prey'я", "kind": "article", "id": "art_31", "music": "news"}, {"x": 258, "y": 352, "w": 672, "h": 48, "label": "Microleague Multimedia: спорт — наше призвание", "kind": "article", "id": "art_31", "music": "news", "startPage": 1}, {"x": 258, "y": 400, "w": 672, "h": 48, "label": "Доходы GT Interactive достигли рекордной цифры", "kind": "article", "id": "art_31", "music": "news", "startPage": 2}, {"x": 258, "y": 448, "w": 672, "h": 48, "label": "Рады id снова редеют", "kind": "article", "id": "art_31", "music": "news", "startPage": 3}, {"x": 258, "y": 495, "w": 672, "h": 48, "label": "Molyneux переходит в Dream Design?", "kind": "article", "id": "art_31", "music": "news", "startPage": 3}, {"x": 258, "y": 542, "w": 672, "h": 48, "label": "Судебный процесс \"Acclaim против Spectrum Holobyte\" завершен", "kind": "article", "id": "art_31", "music": "news", "startPage": 4}, {"x": 258, "y": 588, "w": 672, "h": 48, "label": "Бунтарский дух и море андреналина", "kind": "article", "id": "art_31", "music": "news", "startPage": 5}, {"x": 258, "y": 632, "w": 672, "h": 48, "label": "Соглашение Broderbund и Raven", "kind": "article", "id": "art_31", "music": "news", "startPage": 6}, {"x": 258, "y": 678, "w": 672, "h": 48, "label": "Alice Cooper — исчадие ада", "kind": "article", "id": "art_31", "music": "news", "startPage": 7}, {"x": 258, "y": 725, "w": 672, "h": 48, "label": "Spectrum Holobyte лицензировал engine Unreal'a", "kind": "article", "id": "art_31", "music": "news", "startPage": 8}, {"x": 258, "y": 772, "w": 672, "h": 48, "label": "Пожитнов теперь работает на Microsoft", "kind": "article", "id": "art_31", "music": "news", "startPage": 9}, {"x": 258, "y": 820, "w": 672, "h": 48, "label": "Новый руководитель Prey'я", "kind": "article", "id": "art_31", "music": "news", "startPage": 10}, {"x": 258, "y": 868, "w": 672, "h": 48, "label": "Warcraft II — бестселлер 1996 года", "kind": "article", "id": "art_31", "music": "news", "startPage": 10}, {"x": 258, "y": 915, "w": 672, "h": 48, "label": "Red Storm Entertainment", "kind": "article", "id": "art_31", "music": "news", "startPage": 11}, {"x": 258, "y": 958, "w": 672, "h": 48, "label": "Activision ставит на Titanic Entertainment", "kind": "article", "id": "art_31", "music": "news", "startPage": 11}, {"x": 258, "y": 1008, "w": 672, "h": 48, "label": "Печальная новость", "kind": "article", "id": "art_31", "music": "news", "startPage": 12}]}};

const PAGE_HOTSPOTS = {"adyn__01": [{"x": 1118, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "src": "adyn_s01.webp"}], "adyn__02": [{"x": 610, "y": 172, "w": 388, "h": 250, "kind": "screenshot", "src": "adyn_s03.webp"}, {"x": 120, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "src": "adyn_s02.webp"}], "adyn__03": [{"x": 1038, "y": 168, "w": 388, "h": 250, "kind": "screenshot", "src": "adyn_s04.webp"}], "amok__01": [{"x": 1110, "y": 138, "w": 388, "h": 250, "kind": "video", "video": "amok__01", "poster": "amok_s01.webp"}], "amok__03": [{"x": 1115, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s02.webp"}, {"x": 1115, "y": 468, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s03.webp"}, {"x": 1115, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s04.webp"}], "amok__06": [{"x": 100, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s05.webp"}, {"x": 1090, "y": 780, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s06.webp"}], "amok__07": [{"x": 595, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s08.webp"}, {"x": 1110, "y": 780, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s09.webp"}, {"x": 112, "y": 790, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s07.webp"}], "amok__08": [{"x": 98, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s10.webp"}, {"x": 98, "y": 495, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s11.webp"}, {"x": 98, "y": 825, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s12.webp"}], "amok__09": [{"x": 848, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s14.webp"}, {"x": 372, "y": 618, "w": 388, "h": 250, "kind": "screenshot", "src": "amok_s13.webp"}], "bswor_01": [{"x": 1115, "y": 118, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors02.webp"}, {"x": 610, "y": 818, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors01.webp"}, {"x": 1112, "y": 818, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors03.webp"}], "bswor_03": [{"x": 92, "y": 170, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors04.webp"}, {"x": 1100, "y": 345, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors05.webp"}], "bswor_05": [{"x": 102, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors06.webp"}, {"x": 1100, "y": 778, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors07.webp"}], "bswor_06": [{"x": 1100, "y": 815, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors08.webp"}], "bswor_07": [{"x": 105, "y": 810, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors09.webp"}], "bswor_09": [{"x": 118, "y": 790, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors10.webp"}], "bswor_10": [{"x": 628, "y": 452, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors11.webp"}], "bswor_12": [{"x": 95, "y": 168, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors12.webp"}], "bswor_13": [{"x": 120, "y": 760, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors13.webp"}], "bswor_14": [{"x": 105, "y": 815, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors14.webp"}], "bswor_15": [{"x": 1098, "y": 292, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors15.webp"}], "bswor_16": [{"x": 98, "y": 818, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors16.webp"}], "bswor_17": [{"x": 628, "y": 478, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors17.webp"}], "bswor_18": [{"x": 1110, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors18.webp"}, {"x": 1110, "y": 462, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors19.webp"}, {"x": 1110, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "src": "bswors20.webp"}], "creat_01": [{"x": 610, "y": 802, "w": 388, "h": 250, "kind": "video", "video": "creat_01", "poster": "creats01.webp"}], "creat_02": [{"x": 375, "y": 172, "w": 388, "h": 250, "kind": "screenshot", "src": "creats02.webp"}], "creat_03": [{"x": 850, "y": 132, "w": 388, "h": 250, "kind": "screenshot", "src": "creats03.webp"}], "dark__01": [{"x": 1095, "y": 132, "w": 388, "h": 250, "kind": "screenshot", "src": "dark_s02.webp"}, {"x": 600, "y": 802, "w": 388, "h": 250, "kind": "video", "video": "dark__01", "poster": "dark_s01.webp"}], "dark__02": [{"x": 365, "y": 155, "w": 388, "h": 250, "kind": "screenshot", "src": "dark_s03.webp"}, {"x": 835, "y": 800, "w": 388, "h": 250, "kind": "screenshot", "src": "dark_s04.webp"}], "dark__03": [{"x": 868, "y": 168, "w": 388, "h": 250, "kind": "screenshot", "src": "dark_s06.webp"}, {"x": 332, "y": 482, "w": 388, "h": 250, "kind": "screenshot", "src": "dark_s05.webp"}], "dest__01": [{"x": 1108, "y": 125, "w": 388, "h": 250, "kind": "screenshot", "src": "dest_s01.webp"}], "dest__02": [{"x": 1105, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "src": "dest_s02.webp"}, {"x": 1105, "y": 472, "w": 388, "h": 250, "kind": "screenshot", "src": "dest_s03.webp"}, {"x": 1105, "y": 808, "w": 388, "h": 250, "kind": "screenshot", "src": "dest_s04.webp"}], "dest__03": [{"x": 618, "y": 772, "w": 388, "h": 250, "kind": "screenshot", "src": "dest_s05.webp"}], "dest__04": [{"x": 592, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "dest_s06.webp"}], "dest__06": [{"x": 1110, "y": 132, "w": 388, "h": 250, "kind": "screenshot", "src": "dest_s08.webp"}, {"x": 122, "y": 788, "w": 388, "h": 250, "kind": "screenshot", "src": "dest_s07.webp"}], "dest__07": [{"x": 1090, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "src": "dest_s10.webp"}, {"x": 98, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "dest_s09.webp"}], "dest__08": [{"x": 395, "y": 130, "w": 388, "h": 250, "kind": "screenshot", "src": "dest_s11.webp"}], "dest__09": [{"x": 865, "y": 520, "w": 388, "h": 250, "kind": "screenshot", "src": "dest_s12.webp"}], "dgod__01": [{"x": 1110, "y": 132, "w": 388, "h": 250, "kind": "screenshot", "src": "dgod_s02.webp"}, {"x": 600, "y": 802, "w": 388, "h": 250, "kind": "screenshot", "src": "dgod_s01.webp"}], "dgod__02": [{"x": 950, "y": 172, "w": 388, "h": 250, "kind": "screenshot", "src": "dgod_s04.webp"}, {"x": 272, "y": 750, "w": 388, "h": 250, "kind": "screenshot", "src": "dgod_s03.webp"}], "dgod__03": [{"x": 358, "y": 270, "w": 388, "h": 250, "kind": "screenshot", "src": "dgod_s05.webp"}], "drbrn_02": [{"x": 1098, "y": 130, "w": 388, "h": 250, "kind": "screenshot", "src": "drbrns02.webp"}, {"x": 95, "y": 175, "w": 388, "h": 250, "kind": "screenshot", "src": "drbrns01.webp"}], "drbrn_03": [{"x": 520, "y": 712, "w": 388, "h": 250, "kind": "screenshot", "src": "drbrns03.webp"}], "dv____01": [{"x": 1110, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "src": "dv___s02.webp"}, {"x": 612, "y": 810, "w": 388, "h": 250, "kind": "screenshot", "src": "dv___s01.webp"}], "dv____02": [{"x": 98, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "dv___s03.webp"}, {"x": 1100, "y": 478, "w": 388, "h": 250, "kind": "screenshot", "src": "dv___s04.webp"}], "dv____03": [{"x": 598, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "dv___s05.webp"}], "dv____04": [{"x": 1098, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "src": "dv___s06.webp"}], "fable_01": [{"x": 992, "y": 768, "w": 388, "h": 250, "kind": "screenshot", "src": "fables01.webp"}], "fable_02": [{"x": 1000, "y": 810, "w": 388, "h": 250, "kind": "screenshot", "src": "fables02.webp"}], "fable_03": [{"x": 230, "y": 155, "w": 388, "h": 250, "kind": "screenshot", "src": "fables03.webp"}], "fable_04": [{"x": 228, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "src": "fables04.webp"}], "fable_05": [{"x": 1008, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "src": "fables05.webp"}], "fable_06": [{"x": 222, "y": 810, "w": 388, "h": 250, "kind": "screenshot", "src": "fables06.webp"}], "fable_07": [{"x": 1008, "y": 150, "w": 388, "h": 250, "kind": "screenshot", "src": "fables07.webp"}], "fable_09": [{"x": 995, "y": 792, "w": 388, "h": 250, "kind": "screenshot", "src": "fables08.webp"}], "fable_11": [{"x": 1008, "y": 150, "w": 388, "h": 250, "kind": "screenshot", "src": "fables09.webp"}], "fable_12": [{"x": 245, "y": 168, "w": 388, "h": 250, "kind": "screenshot", "src": "fables10.webp"}, {"x": 230, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "src": "fables11.webp"}], "gridr_01": [{"x": 1115, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "src": "gridrs01.webp"}], "gridr_02": [{"x": 115, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "gridrs02.webp"}, {"x": 115, "y": 782, "w": 388, "h": 250, "kind": "screenshot", "src": "gridrs03.webp"}], "gridr_03": [{"x": 342, "y": 660, "w": 388, "h": 250, "kind": "screenshot", "src": "gridrs04.webp"}], "gridr_04": [{"x": 988, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "gridrs05.webp"}], "hardw_01": [{"x": 1110, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "src": "hardws02.webp"}, {"x": 602, "y": 810, "w": 388, "h": 250, "kind": "screenshot", "src": "hardws01.webp"}], "hardw_02": [{"x": 582, "y": 278, "w": 388, "h": 250, "kind": "screenshot", "src": "hardws03.webp"}], "hardw_03": [{"x": 625, "y": 145, "w": 388, "h": 250, "kind": "screenshot", "src": "hardws04.webp"}], "hexen_02": [{"x": 1100, "y": 285, "w": 388, "h": 250, "kind": "screenshot", "src": "hexens02.webp"}, {"x": 620, "y": 712, "w": 388, "h": 250, "kind": "screenshot", "src": "hexens01.webp"}], "hexen_03": [{"x": 110, "y": 182, "w": 388, "h": 250, "kind": "screenshot", "src": "hexens03.webp"}, {"x": 990, "y": 605, "w": 388, "h": 250, "kind": "screenshot", "src": "hexens04.webp"}], "hunt__01": [{"x": 1095, "y": 142, "w": 388, "h": 250, "kind": "screenshot", "src": "hunt_s02.webp"}, {"x": 618, "y": 615, "w": 388, "h": 250, "kind": "screenshot", "src": "hunt_s01.webp"}], "hunt__02": [{"x": 360, "y": 595, "w": 388, "h": 250, "kind": "screenshot", "src": "hunt_s03.webp"}], "hunt__03": [{"x": 838, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "hunt_s04.webp"}], "m2____01": [{"x": 1115, "y": 140, "w": 388, "h": 250, "kind": "video", "video": "m2____01", "poster": "m2___s01.webp"}], "m2____02": [{"x": 1110, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "src": "m2___s03.webp"}, {"x": 108, "y": 505, "w": 388, "h": 250, "kind": "screenshot", "src": "m2___s02.webp"}], "m2____03": [{"x": 95, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "src": "m2___s04.webp"}, {"x": 622, "y": 750, "w": 388, "h": 250, "kind": "screenshot", "src": "m2___s05.webp"}], "m2____04": [{"x": 598, "y": 822, "w": 388, "h": 250, "kind": "screenshot", "src": "m2___s07.webp"}, {"x": 100, "y": 828, "w": 388, "h": 250, "kind": "screenshot", "src": "m2___s06.webp"}], "m2____05": [{"x": 1110, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "src": "m2___s08.webp"}, {"x": 1110, "y": 468, "w": 388, "h": 250, "kind": "screenshot", "src": "m2___s09.webp"}, {"x": 1110, "y": 800, "w": 388, "h": 250, "kind": "screenshot", "src": "m2___s10.webp"}], "mech2_01": [{"x": 1112, "y": 135, "w": 388, "h": 250, "kind": "screenshot", "src": "mech2s02.webp"}, {"x": 605, "y": 808, "w": 388, "h": 250, "kind": "video", "video": "mech2_01", "poster": "mech2s01.webp"}], "mech2_05": [{"x": 102, "y": 482, "w": 388, "h": 250, "kind": "video", "video": "mech2_05", "poster": "mech2s03.webp"}, {"x": 608, "y": 482, "w": 388, "h": 250, "kind": "screenshot", "src": "mech2s04.webp"}, {"x": 1110, "y": 482, "w": 388, "h": 250, "kind": "screenshot", "src": "mech2s05.webp"}], "mech2_06": [{"x": 1110, "y": 140, "w": 388, "h": 250, "kind": "screenshot", "src": "mech2s06.webp"}, {"x": 1110, "y": 472, "w": 388, "h": 250, "kind": "video", "video": "mech2_06", "poster": "mech2s07.webp"}, {"x": 1110, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "src": "mech2s08.webp"}], "mech2_07": [{"x": 1108, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "src": "mech2s10.webp"}, {"x": 118, "y": 812, "w": 388, "h": 250, "kind": "video", "video": "mech2_07", "poster": "mech2s09.webp"}], "mech2_08": [{"x": 1110, "y": 772, "w": 388, "h": 250, "kind": "screenshot", "src": "mech2s11.webp"}], "pant2_01": [{"x": 1010, "y": 152, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s01.webp"}], "pant2_02": [{"x": 942, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s03.webp"}, {"x": 262, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s02.webp"}], "pant2_03": [{"x": 255, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s04.webp"}, {"x": 952, "y": 798, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s05.webp"}], "pant2_04": [{"x": 942, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s07.webp"}, {"x": 262, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s06.webp"}], "pant2_05": [{"x": 255, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s08.webp"}, {"x": 952, "y": 798, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s09.webp"}], "pant2_06": [{"x": 942, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s11.webp"}, {"x": 262, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s10.webp"}], "pant2_07": [{"x": 255, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s12.webp"}, {"x": 942, "y": 820, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s13.webp"}], "pant2_08": [{"x": 942, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s15.webp"}, {"x": 262, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s14.webp"}], "pant2_09": [{"x": 255, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s16.webp"}, {"x": 952, "y": 798, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s17.webp"}], "pant2_10": [{"x": 942, "y": 165, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s19.webp"}, {"x": 262, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s18.webp"}], "pant2_11": [{"x": 260, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s20.webp"}], "pant2_12": [{"x": 605, "y": 178, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s21.webp"}], "pant2_13": [{"x": 600, "y": 798, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s22.webp"}], "pant2_14": [{"x": 590, "y": 432, "w": 388, "h": 250, "kind": "screenshot", "src": "pant2s23.webp"}], "pyst__01": [{"x": 1115, "y": 505, "w": 388, "h": 250, "kind": "screenshot", "src": "pyst_s01.webp"}], "pyst__02": [{"x": 610, "y": 452, "w": 388, "h": 250, "kind": "screenshot", "src": "pyst_s02.webp"}], "pyst__03": [{"x": 610, "y": 542, "w": 388, "h": 250, "kind": "screenshot", "src": "pyst_s03.webp"}], "rama__01": [{"x": 615, "y": 760, "w": 388, "h": 250, "kind": "screenshot", "src": "rama_s01.webp"}], "rama__02": [{"x": 608, "y": 182, "w": 388, "h": 250, "kind": "screenshot", "src": "rama_s02.webp"}, {"x": 608, "y": 505, "w": 388, "h": 250, "kind": "screenshot", "src": "rama_s03.webp"}], "rama__03": [{"x": 160, "y": 182, "w": 388, "h": 250, "kind": "screenshot", "src": "rama_s04.webp"}, {"x": 1082, "y": 182, "w": 388, "h": 250, "kind": "screenshot", "src": "rama_s06.webp"}, {"x": 605, "y": 535, "w": 388, "h": 250, "kind": "screenshot", "src": "rama_s05.webp"}], "rama__04": [{"x": 172, "y": 180, "w": 388, "h": 250, "kind": "screenshot", "src": "rama_s07.webp"}, {"x": 172, "y": 502, "w": 388, "h": 250, "kind": "screenshot", "src": "rama_s08.webp"}], "rever_01": [{"x": 602, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "src": "revers01.webp"}], "rever_02": [{"x": 588, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "revers03.webp"}, {"x": 112, "y": 795, "w": 388, "h": 250, "kind": "screenshot", "src": "revers02.webp"}], "rever_03": [{"x": 1095, "y": 775, "w": 388, "h": 250, "kind": "screenshot", "src": "revers04.webp"}], "roth__01": [{"x": 1112, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "src": "roth_s02.webp"}, {"x": 615, "y": 810, "w": 388, "h": 250, "kind": "screenshot", "src": "roth_s01.webp"}], "roth__04": [{"x": 115, "y": 818, "w": 388, "h": 250, "kind": "screenshot", "src": "roth_s03.webp"}, {"x": 615, "y": 818, "w": 388, "h": 250, "kind": "screenshot", "src": "roth_s04.webp"}, {"x": 1100, "y": 818, "w": 388, "h": 250, "kind": "screenshot", "src": "roth_s05.webp"}], "roth__05": [{"x": 982, "y": 168, "w": 388, "h": 250, "kind": "screenshot", "src": "roth_s06.webp"}, {"x": 982, "y": 485, "w": 388, "h": 250, "kind": "screenshot", "src": "roth_s07.webp"}], "sc3sl_01": [{"x": 1098, "y": 375, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls01.webp"}], "sc3sl_02": [{"x": 200, "y": 770, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls02.webp"}], "sc3sl_05": [{"x": 1000, "y": 152, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls03.webp"}], "sc3sl_06": [{"x": 582, "y": 760, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls04.webp"}], "sc3sl_08": [{"x": 1000, "y": 145, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls06.webp"}, {"x": 600, "y": 805, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls05.webp"}], "sc3sl_09": [{"x": 232, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls07.webp"}, {"x": 988, "y": 780, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls08.webp"}], "sc3sl_11": [{"x": 238, "y": 170, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls09.webp"}], "sc3sl_12": [{"x": 582, "y": 325, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls10.webp"}], "sc3sl_13": [{"x": 992, "y": 742, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls11.webp"}], "sc3sl_14": [{"x": 230, "y": 170, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls12.webp"}, {"x": 1000, "y": 750, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls13.webp"}], "sc3sl_16": [{"x": 242, "y": 158, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls14.webp"}], "sc3sl_17": [{"x": 220, "y": 782, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls15.webp"}], "sc3sl_18": [{"x": 1000, "y": 742, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls16.webp"}], "sc3sl_19": [{"x": 1000, "y": 742, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls17.webp"}], "sc3sl_20": [{"x": 230, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls18.webp"}], "sc3sl_22": [{"x": 228, "y": 170, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls19.webp"}], "sc3sl_23": [{"x": 240, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls20.webp"}], "sc3sl_24": [{"x": 980, "y": 768, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls21.webp"}], "sc3sl_25": [{"x": 992, "y": 148, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls22.webp"}], "sc3sl_26": [{"x": 985, "y": 762, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls23.webp"}], "sc3sl_28": [{"x": 230, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls24.webp"}], "sc3sl_29": [{"x": 978, "y": 772, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls25.webp"}], "sc3sl_30": [{"x": 988, "y": 142, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls26.webp"}], "sc3sl_31": [{"x": 982, "y": 785, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls27.webp"}], "sc3sl_33": [{"x": 298, "y": 170, "w": 388, "h": 250, "kind": "screenshot", "src": "sc3sls28.webp"}], "shrin_02": [{"x": 98, "y": 175, "w": 388, "h": 250, "kind": "screenshot", "src": "shrins01.webp"}, {"x": 1085, "y": 512, "w": 388, "h": 250, "kind": "screenshot", "src": "shrins02.webp"}], "shrin_03": [{"x": 110, "y": 255, "w": 388, "h": 250, "kind": "screenshot", "src": "shrins03.webp"}, {"x": 250, "y": 680, "w": 388, "h": 250, "kind": "screenshot", "src": "shrins04.webp"}, {"x": 855, "y": 720, "w": 388, "h": 250, "kind": "screenshot", "src": "shrins05.webp"}], "swars_02": [{"x": 102, "y": 175, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss01.webp"}, {"x": 1112, "y": 540, "w": 388, "h": 250, "kind": "video", "video": "swars_02", "poster": "swarss02.webp"}], "swars_03": [{"x": 1115, "y": 268, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss04.webp"}, {"x": 100, "y": 618, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss03.webp"}], "swars_04": [{"x": 72, "y": 420, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss05.webp"}], "swars_05": [{"x": 1110, "y": 168, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss07.webp"}, {"x": 105, "y": 408, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss06.webp"}, {"x": 1108, "y": 640, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss08.webp"}], "swars_06": [{"x": 1115, "y": 460, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss10.webp"}, {"x": 608, "y": 755, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss09.webp"}], "swars_07": [{"x": 98, "y": 432, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss11.webp"}, {"x": 610, "y": 432, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss12.webp"}, {"x": 1112, "y": 432, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss13.webp"}], "swars_08": [{"x": 98, "y": 175, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss14.webp"}], "swars_09": [{"x": 100, "y": 175, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss15.webp"}, {"x": 858, "y": 568, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss16.webp"}], "swars_17": [{"x": 92, "y": 752, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss17.webp"}], "swars_18": [{"x": 598, "y": 445, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss18.webp"}], "swars_19": [{"x": 598, "y": 732, "w": 388, "h": 250, "kind": "screenshot", "src": "swarss19.webp"}], "sword_01": [{"x": 618, "y": 765, "w": 388, "h": 250, "kind": "video", "video": "sword_01", "poster": "swords01.webp"}], "sword_02": [{"x": 698, "y": 142, "w": 388, "h": 250, "kind": "video", "video": "sword_02", "poster": "swords03.webp"}, {"x": 212, "y": 788, "w": 388, "h": 250, "kind": "screenshot", "src": "swords02.webp"}], "sword_03": [{"x": 1090, "y": 142, "w": 388, "h": 250, "kind": "screenshot", "src": "swords05.webp"}, {"x": 98, "y": 792, "w": 388, "h": 250, "kind": "screenshot", "src": "swords04.webp"}], "sword_04": [{"x": 92, "y": 402, "w": 388, "h": 250, "kind": "screenshot", "src": "swords06.webp"}, {"x": 1110, "y": 772, "w": 388, "h": 250, "kind": "screenshot", "src": "swords07.webp"}], "sword_05": [{"x": 1098, "y": 312, "w": 388, "h": 250, "kind": "screenshot", "src": "swords08.webp"}], "sword_06": [{"x": 362, "y": 260, "w": 388, "h": 250, "kind": "video", "video": "sword_06", "poster": "swords09.webp"}], "wages_01": [{"x": 1110, "y": 148, "w": 388, "h": 250, "kind": "screenshot", "src": "wagess01.webp"}], "wages_02": [{"x": 1110, "y": 148, "w": 388, "h": 250, "kind": "screenshot", "src": "wagess03.webp"}, {"x": 120, "y": 785, "w": 388, "h": 250, "kind": "screenshot", "src": "wagess02.webp"}], "wages_03": [{"x": 88, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "src": "wagess04.webp"}, {"x": 1092, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "wagess05.webp"}], "woods_01": [{"x": 1110, "y": 128, "w": 388, "h": 250, "kind": "screenshot", "src": "woodss01.webp"}], "woods_02": [{"x": 230, "y": 800, "w": 388, "h": 250, "kind": "screenshot", "src": "woodss02.webp"}], "woods_06": [{"x": 868, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "src": "woodss03.webp"}], "cnews_09": [{"x": 948, "y": 352, "w": 388, "h": 250, "kind": "screenshot", "src": "cnewss01.webp"}, {"x": 948, "y": 680, "w": 388, "h": 250, "kind": "screenshot", "src": "cnewss02.webp"}], "fcorp_02": [{"x": 1095, "y": 175, "w": 388, "h": 250, "kind": "screenshot", "src": "fcorps01.webp"}, {"x": 118, "y": 815, "w": 388, "h": 250, "kind": "screenshot", "src": "fcorps02.webp"}], "fcorp_04": [{"x": 1098, "y": 770, "w": 388, "h": 250, "kind": "screenshot", "src": "fcorps03.webp"}], "fict8_04": [{"x": 212, "y": 170, "w": 388, "h": 250, "kind": "screenshot", "src": "fict8s01.webp"}], "fict8_08": [{"x": 222, "y": 815, "w": 388, "h": 250, "kind": "screenshot", "src": "fict8s02.webp"}], "fict8_11": [{"x": 1000, "y": 145, "w": 388, "h": 250, "kind": "screenshot", "src": "fict8s03.webp"}], "fict8_14": [{"x": 992, "y": 138, "w": 388, "h": 250, "kind": "screenshot", "src": "fict8s04.webp"}], "fict8_15": [{"x": 990, "y": 782, "w": 388, "h": 250, "kind": "screenshot", "src": "fict8s05.webp"}], "fict8_21": [{"x": 258, "y": 385, "w": 388, "h": 250, "kind": "screenshot", "src": "fict8s06.webp"}], "ccomb_01": [{"x": 1112, "y": 352, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs01.webp"}, {"x": 608, "y": 780, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs02.webp"}], "ccomb_02": [{"x": 605, "y": 452, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs03.webp"}], "ccomb_03": [{"x": 1092, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs05.webp"}, {"x": 98, "y": 430, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs04.webp"}], "ccomb_05": [{"x": 95, "y": 410, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs06.webp"}, {"x": 1110, "y": 460, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs07.webp"}], "ccomb_06": [{"x": 108, "y": 695, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs08.webp"}], "ccomb_07": [{"x": 95, "y": 270, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs09.webp"}], "ccomb_09": [{"x": 1110, "y": 160, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs11.webp"}, {"x": 110, "y": 395, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs10.webp"}], "ccomb_10": [{"x": 108, "y": 358, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs12.webp"}], "ccomb_12": [{"x": 618, "y": 460, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs13.webp"}], "ccomb_14": [{"x": 100, "y": 315, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs14.webp"}, {"x": 1102, "y": 600, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs15.webp"}], "ccomb_15": [{"x": 600, "y": 178, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs16.webp"}, {"x": 598, "y": 785, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs17.webp"}], "ccomb_16": [{"x": 1110, "y": 645, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs19.webp"}, {"x": 95, "y": 648, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs18.webp"}], "ccomb_17": [{"x": 1115, "y": 270, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs20.webp"}], "ccomb_18": [{"x": 98, "y": 460, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs21.webp"}, {"x": 1112, "y": 765, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs22.webp"}], "ccomb_19": [{"x": 100, "y": 192, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs23.webp"}, {"x": 1100, "y": 772, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs24.webp"}], "ccomb_20": [{"x": 102, "y": 410, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs25.webp"}, {"x": 1100, "y": 462, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs26.webp"}], "ccomb_21": [{"x": 98, "y": 435, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs27.webp"}], "ccomb_22": [{"x": 622, "y": 272, "w": 388, "h": 250, "kind": "screenshot", "src": "ccombs28.webp"}], "drall_01": [{"x": 1110, "y": 422, "w": 388, "h": 250, "kind": "video", "video": "drall_01", "poster": "dralls01.webp"}], "drall_02": [{"x": 602, "y": 222, "w": 388, "h": 250, "kind": "screenshot", "src": "dralls02.webp"}], "drall_06": [{"x": 332, "y": 830, "w": 388, "h": 250, "kind": "screenshot", "src": "dralls03.webp"}, {"x": 865, "y": 830, "w": 388, "h": 250, "kind": "screenshot", "src": "dralls04.webp"}], "drall_09": [{"x": 1118, "y": 270, "w": 388, "h": 250, "kind": "screenshot", "src": "dralls05.webp"}, {"x": 1118, "y": 690, "w": 388, "h": 250, "kind": "screenshot", "src": "dralls06.webp"}], "drall_10": [{"x": 335, "y": 272, "w": 388, "h": 250, "kind": "screenshot", "src": "dralls07.webp"}, {"x": 870, "y": 272, "w": 388, "h": 250, "kind": "screenshot", "src": "dralls08.webp"}], "drall_11": [{"x": 110, "y": 158, "w": 388, "h": 250, "kind": "screenshot", "src": "dralls09.webp"}, {"x": 110, "y": 492, "w": 388, "h": 250, "kind": "screenshot", "src": "dralls10.webp"}, {"x": 110, "y": 828, "w": 388, "h": 250, "kind": "screenshot", "src": "dralls11.webp"}], "mechc_04": [{"x": 112, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "mechcs01.webp"}], "mechc_05": [{"x": 1082, "y": 812, "w": 388, "h": 250, "kind": "screenshot", "src": "mechcs02.webp"}], "mechc_06": [{"x": 595, "y": 270, "w": 388, "h": 250, "kind": "screenshot", "src": "mechcs03.webp"}], "mechc_10": [{"x": 892, "y": 162, "w": 388, "h": 250, "kind": "screenshot", "src": "mechcs04.webp"}], "rpg___11": [{"x": 1102, "y": 192, "w": 388, "h": 250, "kind": "screenshot", "src": "rpg__s02.webp"}, {"x": 208, "y": 802, "w": 388, "h": 250, "kind": "screenshot", "src": "rpg__s01.webp"}], "rpg___12": [{"x": 188, "y": 185, "w": 388, "h": 250, "kind": "screenshot", "src": "rpg__s03.webp"}, {"x": 1100, "y": 822, "w": 388, "h": 250, "kind": "screenshot", "src": "rpg__s04.webp"}], "rpg___13": [{"x": 1100, "y": 470, "w": 388, "h": 250, "kind": "screenshot", "src": "rpg__s05.webp"}], "formo_01": [{"x": 645, "y": 22, "w": 928, "h": 1145, "kind": "video", "video": "formo_01"}], "650___01": [{"x": 22, "y": 162, "w": 918, "h": 918, "kind": "video", "video": "650___01"}], "drea1_01": [{"x": 232, "y": 1092, "w": 1122, "h": 70, "kind": "article_link", "article": "art_42"}], "new8__01": [{"x": 1110, "y": 138, "w": 388, "h": 250, "kind": "video", "video": "new8__01", "poster": "new8_s02.webp"}, {"x": 98, "y": 808, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s01.webp"}], "new8__02": [{"x": 1098, "y": 772, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s04.webp"}, {"x": 98, "y": 808, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s03.webp"}], "new8__03": [{"x": 1092, "y": 785, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s05.webp"}], "new8__04": [{"x": 1092, "y": 490, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s07.webp"}, {"x": 98, "y": 808, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s06.webp"}], "new8__05": [{"x": 590, "y": 428, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s08.webp"}], "new8__06": [{"x": 1105, "y": 130, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s09.webp"}], "new8__07": [{"x": 98, "y": 152, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s10.webp"}, {"x": 1090, "y": 435, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s11.webp"}], "new8__08": [{"x": 1110, "y": 132, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s12.webp"}], "new8__09": [{"x": 1090, "y": 775, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s13.webp"}], "new8__10": [{"x": 368, "y": 752, "w": 388, "h": 250, "kind": "screenshot", "src": "new8_s14.webp"}], "new8__11": [{"x": 885, "y": 405, "w": 388, "h": 250, "kind": "video", "video": "new8__11", "poster": "new8_s15.webp"}]};

const ARTICLES = {"art_0": {"pages": ["adyn__01.webp", "adyn__02.webp", "adyn__03.webp"], "music": "simul"}, "art_1": {"pages": ["amok__01.webp", "amok__02.webp", "amok__03.webp", "amok__04.webp", "amok__05.webp", "amok__06.webp", "amok__07.webp", "amok__08.webp", "amok__09.webp"], "music": "action"}, "art_2": {"pages": ["bswor_01.webp", "bswor_02.webp", "bswor_03.webp", "bswor_04.webp", "bswor_05.webp", "bswor_06.webp", "bswor_07.webp", "bswor_08.webp", "bswor_09.webp", "bswor_10.webp", "bswor_11.webp", "bswor_12.webp", "bswor_13.webp", "bswor_14.webp", "bswor_15.webp", "bswor_16.webp", "bswor_17.webp", "bswor_18.webp"], "music": "sols"}, "art_3": {"pages": ["creat_01.webp", "creat_02.webp", "creat_03.webp"], "music": "simul"}, "art_4": {"pages": ["dark__01.webp", "dark__02.webp", "dark__03.webp"], "music": "strat"}, "art_5": {"pages": ["dest__01.webp", "dest__02.webp", "dest__03.webp", "dest__04.webp", "dest__05.webp", "dest__06.webp", "dest__07.webp", "dest__08.webp", "dest__09.webp"], "music": "strat"}, "art_6": {"pages": ["dgod__01.webp", "dgod__02.webp", "dgod__03.webp"], "music": "advent"}, "art_7": {"pages": ["drbrn_01.webp", "drbrn_02.webp", "drbrn_03.webp"], "music": "logic"}, "art_8": {"pages": ["dv____01.webp", "dv____02.webp", "dv____03.webp", "dv____04.webp"], "music": "action"}, "art_9": {"pages": ["fable_01.webp", "fable_02.webp", "fable_03.webp", "fable_04.webp", "fable_05.webp", "fable_06.webp", "fable_07.webp", "fable_08.webp", "fable_09.webp", "fable_10.webp", "fable_11.webp", "fable_12.webp"], "music": "sols"}, "art_10": {"pages": ["gridr_01.webp", "gridr_02.webp", "gridr_03.webp", "gridr_04.webp"], "music": "arcade"}, "art_11": {"pages": ["hardw_01.webp", "hardw_02.webp", "hardw_03.webp"], "music": null}, "art_12": {"pages": ["hexen_01.webp", "hexen_02.webp", "hexen_03.webp"], "music": "action"}, "art_13": {"pages": ["hunt__01.webp", "hunt__02.webp", "hunt__03.webp"], "music": "advent"}, "art_14": {"pages": ["lett__01.webp", "lett__02.webp", "lett__03.webp", "lett__04.webp", "lett__05.webp", "lett__06.webp", "lett__07.webp", "lett__08.webp", "lett__09.webp"], "music": "intro_ed"}, "art_15": {"pages": ["m2____01.webp", "m2____02.webp", "m2____03.webp", "m2____04.webp", "m2____05.webp"], "music": "action"}, "art_16": {"pages": ["mech2_01.webp", "mech2_02.webp", "mech2_03.webp", "mech2_04.webp", "mech2_05.webp", "mech2_06.webp", "mech2_07.webp", "mech2_08.webp", "mech2_09.webp"], "music": "simul"}, "art_17": {"pages": ["pant2_01.webp", "pant2_02.webp", "pant2_03.webp", "pant2_04.webp", "pant2_05.webp", "pant2_06.webp", "pant2_07.webp", "pant2_08.webp", "pant2_09.webp", "pant2_10.webp", "pant2_11.webp", "pant2_12.webp", "pant2_13.webp", "pant2_14.webp", "pant2_15.webp"], "music": "strat"}, "art_18": {"pages": ["pyst__01.webp", "pyst__02.webp", "pyst__03.webp"], "music": "advent"}, "art_19": {"pages": ["rama__01.webp", "rama__02.webp", "rama__03.webp", "rama__04.webp"], "music": "advent"}, "art_20": {"pages": ["rever_01.webp", "rever_02.webp", "rever_03.webp", "rever_04.webp", "rever_05.webp"], "music": "action"}, "art_21": {"pages": ["roth__01.webp", "roth__02.webp", "roth__03.webp", "roth__04.webp", "roth__05.webp"], "music": "advent"}, "art_22": {"pages": ["sc3sl_01.webp", "sc3sl_02.webp", "sc3sl_03.webp", "sc3sl_04.webp", "sc3sl_05.webp", "sc3sl_06.webp", "sc3sl_07.webp", "sc3sl_08.webp", "sc3sl_09.webp", "sc3sl_10.webp", "sc3sl_11.webp", "sc3sl_12.webp", "sc3sl_13.webp", "sc3sl_14.webp", "sc3sl_15.webp", "sc3sl_16.webp", "sc3sl_17.webp", "sc3sl_18.webp", "sc3sl_19.webp", "sc3sl_20.webp", "sc3sl_21.webp", "sc3sl_22.webp", "sc3sl_23.webp", "sc3sl_24.webp", "sc3sl_25.webp", "sc3sl_26.webp", "sc3sl_27.webp", "sc3sl_28.webp", "sc3sl_29.webp", "sc3sl_30.webp", "sc3sl_31.webp", "sc3sl_32.webp", "sc3sl_33.webp", "sc3sl_34.webp"], "music": "sols"}, "art_23": {"pages": ["shrin_01.webp", "shrin_02.webp", "shrin_03.webp"], "music": "advent"}, "art_24": {"pages": ["swars_01.webp", "swars_02.webp", "swars_03.webp", "swars_04.webp", "swars_05.webp", "swars_06.webp", "swars_07.webp", "swars_08.webp", "swars_09.webp", "swars_10.webp", "swars_11.webp", "swars_12.webp", "swars_13.webp", "swars_14.webp", "swars_15.webp", "swars_16.webp", "swars_17.webp", "swars_18.webp", "swars_19.webp", "swars_20.webp", "swars_21.webp"], "music": "strat"}, "art_25": {"pages": ["sword_01.webp", "sword_02.webp", "sword_03.webp", "sword_04.webp", "sword_05.webp", "sword_06.webp"], "music": "advent"}, "art_26": {"pages": ["wages_01.webp", "wages_02.webp", "wages_03.webp"], "music": "strat"}, "art_27": {"pages": ["woods_01.webp", "woods_02.webp", "woods_03.webp", "woods_04.webp", "woods_05.webp", "woods_06.webp", "woods_07.webp"], "music": "strat"}, "art_28": {"pages": ["otred_01.webp", "otred_02.webp"], "music": "intro_ed"}, "art_29": {"pages": ["credi_01.webp"], "music": "intro_ed"}, "art_30": {"pages": ["che_8_01.webp", "che_8_02.webp", "che_8_03.webp", "che_8_04.webp", "che_8_05.webp", "che_8_06.webp"], "music": "cheats"}, "art_31": {"pages": ["cnews_01.webp", "cnews_02.webp", "cnews_03.webp", "cnews_04.webp", "cnews_05.webp", "cnews_06.webp", "cnews_07.webp", "cnews_08.webp", "cnews_09.webp", "cnews_10.webp", "cnews_11.webp", "cnews_12.webp", "cnews_13.webp"], "music": "news"}, "art_32": {"pages": ["fcorp_01.webp", "fcorp_02.webp", "fcorp_03.webp", "fcorp_04.webp", "fcorp_05.webp", "fcorp_06.webp", "fcorp_07.webp", "fcorp_08.webp", "fcorp_09.webp", "fcorp_10.webp", "fcorp_11.webp", "fcorp_12.webp", "fcorp_13.webp", "fcorp_14.webp", "fcorp_15.webp", "fcorp_16.webp"], "music": "simul"}, "art_33": {"pages": ["fict8_01.webp", "fict8_02.webp", "fict8_03.webp", "fict8_04.webp", "fict8_05.webp", "fict8_06.webp", "fict8_07.webp", "fict8_08.webp", "fict8_09.webp", "fict8_10.webp", "fict8_11.webp", "fict8_12.webp", "fict8_13.webp", "fict8_14.webp", "fict8_15.webp", "fict8_16.webp", "fict8_17.webp", "fict8_18.webp", "fict8_19.webp", "fict8_20.webp", "fict8_21.webp", "fict8_22.webp"], "music": "fiction"}, "art_34": {"pages": ["ccomb_01.webp", "ccomb_02.webp", "ccomb_03.webp", "ccomb_04.webp", "ccomb_05.webp", "ccomb_06.webp", "ccomb_07.webp", "ccomb_08.webp", "ccomb_09.webp", "ccomb_10.webp", "ccomb_11.webp", "ccomb_12.webp", "ccomb_13.webp", "ccomb_14.webp", "ccomb_15.webp", "ccomb_16.webp", "ccomb_17.webp", "ccomb_18.webp", "ccomb_19.webp", "ccomb_20.webp", "ccomb_21.webp", "ccomb_22.webp"], "music": "strat"}, "art_35": {"pages": ["qfg5__01.webp", "qfg5__02.webp", "qfg5__03.webp", "qfg5__04.webp", "qfg5__05.webp"], "music": "advent"}, "art_36": {"pages": ["drall_01.webp", "drall_02.webp", "drall_03.webp", "drall_04.webp", "drall_05.webp", "drall_06.webp", "drall_07.webp", "drall_08.webp", "drall_09.webp", "drall_10.webp", "drall_11.webp"], "music": "action"}, "art_37": {"pages": ["mechc_01.webp", "mechc_02.webp", "mechc_03.webp", "mechc_04.webp", "mechc_05.webp", "mechc_06.webp", "mechc_07.webp", "mechc_08.webp", "mechc_09.webp", "mechc_10.webp"], "music": "strat"}, "art_38": {"pages": ["rpg___01.webp", "rpg___02.webp", "rpg___03.webp", "rpg___04.webp", "rpg___05.webp", "rpg___06.webp", "rpg___07.webp", "rpg___08.webp", "rpg___09.webp", "rpg___10.webp", "rpg___11.webp", "rpg___12.webp", "rpg___13.webp", "rpg___14.webp"], "music": "rpg"}, "art_39": {"pages": ["formo_01.webp"], "music": null, "mode": "ad"}, "art_40": {"pages": ["650___01.webp"], "music": null, "mode": "ad"}, "art_41": {"pages": ["drea1_01.webp"], "music": null, "mode": "ad"}, "art_42": {"pages": ["drea2_01.webp"], "music": null, "mode": "ad"}, "art_43": {"pages": ["new8__01.webp", "new8__02.webp", "new8__03.webp", "new8__04.webp", "new8__05.webp", "new8__06.webp", "new8__07.webp", "new8__08.webp", "new8__09.webp", "new8__10.webp", "new8__11.webp"], "music": "news"}, "magasin": {"pages": ["magaz.webp"], "music": "intro_ed"}, "top100_8": {"pages": ["top100_8.webp"], "music": "news", "mode": "scroll", "height": 4625}, "compulin": {"pages": ["compulin.webp"], "music": null, "mode": "ad"}, "gl": {"pages": ["gl.webp"], "music": null, "mode": "ad"}, "goldrekl": {"pages": ["goldrekl.webp"], "music": null, "mode": "ad"}, "podpiska": {"pages": ["drea1_01.webp"], "music": null, "mode": "ad"}, "authors": {"pages": ["authors.webp"], "music": null, "mode": "ad"}, "publishi": {"pages": ["publishi.webp"], "music": null, "mode": "ad"}, "dinreklm": {"pages": ["dinreklm.webp"], "music": null, "mode": "ad"}, "rocksvg": {"pages": ["rocksvg.webp"], "music": null, "mode": "ad"}, "formo_01": {"pages": ["formo_01.webp"], "music": null, "mode": "ad"}, "650___01": {"pages": ["650___01.webp"], "music": null, "mode": "ad"}, "tm1": {"pages": ["tm1.webp", "tm2.webp"], "music": null, "mode": "ad-pages"}};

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
    article = { id: id, pages: [conf.image.replace(IMG_BASE,'')], music: musicTrack || conf.music_on_open, mode: 'scroll', height: conf.height || 3000 };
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
  const url = IMG_BASE + (article.pages[0] || '');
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

const AD_POOL = [{"type": "img", "src": IMG_BASE + "compulin.webp"}, {"type": "img", "src": IMG_BASE + "gl.webp"}, {"type": "img", "src": IMG_BASE + "formo_01.webp"}, {"type": "img", "src": IMG_BASE + "tm1.webp"}, {"type": "img", "src": IMG_BASE + "goldrekl.webp"}, {"type": "img", "src": IMG_BASE + "drea1_01.webp"}, {"type": "img", "src": IMG_BASE + "authors.webp"}, {"type": "img", "src": IMG_BASE + "publishi.webp"}, {"type": "img", "src": IMG_BASE + "650___01.webp"}, {"type": "img", "src": IMG_BASE + "dinreklm.webp"}, {"type": "img", "src": IMG_BASE + "rocksvg.webp"}];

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


function openNestedArticle(id) {
  const conf = ARTICLES[id];
  if (!conf) return;
  if (txBusy || adBusy) return;
  nestedParent = {
    id: article ? article.id : null,
    pages: article ? article.pages.slice() : null,
    music: article ? article.music : null,
    mode: article ? article.mode : '',
    height: article ? article.height : 0,
    page: currentPage
  };
  if (conf.mode === 'ad' || conf.mode === 'ad-pages' || conf.mode === 'demo') {
    window._adClickGuard = Date.now() + 500;
  }
  const oldSnap = currentSnapshot();
  article = {
    id: id,
    pages: conf.pages,
    music: conf.music,
    mode: conf.mode || '',
    height: conf.height || 0
  };
  currentPage = 0;
  isScrollMode = false;
  if (article.music) playMusic(article.music);
  showView('viewer');
  showPage(0);
  const newSnap = currentSnapshot();
  if (oldSnap && newSnap) runTransition(oldSnap, newSnap, 'next', null);
  else playSfx('anim1.wav');
}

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
  const url = IMG_BASE + file;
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
        if (hs.article) openNestedArticle(hs.article);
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
  const src = IMG_BASE + (hs.full || hs.src);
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
    if (nestedParent) {
      const parent = nestedParent;
      nestedParent = null;
      const oldSnap = currentSnapshot();
      article = {
        id: parent.id,
        pages: parent.pages,
        music: parent.music,
        mode: parent.mode || '',
        height: parent.height || 0
      };
      currentPage = parent.page || 0;
      isScrollMode = false;
      if (article.music) playMusic(article.music);
      showPage(currentPage);
      const newSnap = currentSnapshot();
      if (oldSnap && newSnap) runTransition(oldSnap, newSnap, 'prev', null);
      return;
    }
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
  showOverlay((IMG_BASE + 'help.webp'), 'help');
});
document.getElementById('btnBoss').addEventListener('click', function (e) {
  e.preventDefault(); e.stopPropagation();
  showOverlay((IMG_BASE + 'boss.webp'), 'boss');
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

const VIDEO_MAP = {"amok__01": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239196&hash=62f9126cbbc09e8c&hd=3&autoplay=1", "w": 1280, "h": 720}, "amok": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239196&hash=62f9126cbbc09e8c&hd=3&autoplay=1", "w": 1280, "h": 720}, "sword_01": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239203&hash=58a9d04a89a4493e&hd=3&autoplay=1", "w": 1280, "h": 720}, "sword_02": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239194&hash=e2bbc88de7419cc1&hd=3&autoplay=1", "w": 1280, "h": 720}, "sword_06": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239207&hash=f58be556ac2a74d8&hd=3&autoplay=1", "w": 1280, "h": 720}, "creat_01": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239193&hash=e313ebcfed9a306d&hd=3&autoplay=1", "w": 1280, "h": 720}, "dark__01": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239191&hash=48d548f4f9cef7f9&hd=3&autoplay=1", "w": 1280, "h": 720}, "drall_01": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239199&hash=9f6020311646468c&hd=3&autoplay=1", "w": 1280, "h": 720}, "mech2_01": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239198&hash=6eccc65d26099d53&hd=3&autoplay=1", "w": 1280, "h": 720}, "mech2_05": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239197&hash=8760324f237053b7&hd=3&autoplay=1", "w": 1280, "h": 720}, "mech2_06": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239201&hash=9a54d649e4f52303&hd=3&autoplay=1", "w": 1280, "h": 720}, "mech2_07": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239200&hash=cfcb4a7137a64916&hd=3&autoplay=1", "w": 1280, "h": 720}, "m2____01": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239205&hash=ac413e7074f0e3fd&hd=3&autoplay=1", "w": 1280, "h": 720}, "new8__01": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239202&hash=fce489a6d5461ca7&hd=3&autoplay=1", "w": 1280, "h": 720}, "new8__11": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239206&hash=2b4fd18dd0273da5&hd=3&autoplay=1", "w": 1280, "h": 720}, "formoza": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239166&hash=eaaba66212a1ebd8&hd=3&autoplay=1", "w": 1280, "h": 720}, "formo_01": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239166&hash=eaaba66212a1ebd8&hd=3&autoplay=1", "w": 1280, "h": 720}, "650": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239204&hash=89a6d42f7f608d6b&hd=3&autoplay=1", "w": 1280, "h": 720}, "650___01": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239204&hash=89a6d42f7f608d6b&hd=3&autoplay=1", "w": 1280, "h": 720}, "cre8dem1": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239193&hash=e313ebcfed9a306d&hd=3&autoplay=1", "w": 1280, "h": 720}, "dreign": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239191&hash=48d548f4f9cef7f9&hd=3&autoplay=1", "w": 1280, "h": 720}, "drally": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239199&hash=9f6020311646468c&hd=3&autoplay=1", "w": 1280, "h": 720}, "meg2intr": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239205&hash=ac413e7074f0e3fd&hd=3&autoplay=1", "w": 1280, "h": 720}, "mintro": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239198&hash=6eccc65d26099d53&hd=3&autoplay=1", "w": 1280, "h": 720}, "mend": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239197&hash=8760324f237053b7&hd=3&autoplay=1", "w": 1280, "h": 720}, "mdeath": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239201&hash=9a54d649e4f52303&hd=3&autoplay=1", "w": 1280, "h": 720}, "mland2": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239200&hash=cfcb4a7137a64916&hd=3&autoplay=1", "w": 1280, "h": 720}, "larry7": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239202&hash=fce489a6d5461ca7&hd=3&autoplay=1", "w": 1280, "h": 720}, "wwiyh": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239206&hash=2b4fd18dd0273da5&hd=3&autoplay=1", "w": 1280, "h": 720}, "ferrari": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239203&hash=58a9d04a89a4493e&hd=3&autoplay=1", "w": 1280, "h": 720}, "montfcon": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239194&hash=e2bbc88de7419cc1&hd=3&autoplay=1", "w": 1280, "h": 720}, "finale": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239207&hash=f58be556ac2a74d8&hd=3&autoplay=1", "w": 1280, "h": 720}, "swars_02": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239208&hash=5919f37e6e18687a&hd=3&autoplay=1", "w": 1280, "h": 720}, "synd_w": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239208&hash=5919f37e6e18687a&hd=3&autoplay=1", "w": 1280, "h": 720}, "synd_w.anm": {"src": "https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239208&hash=5919f37e6e18687a&hd=3&autoplay=1", "w": 1280, "h": 720}};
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

const SPLASH_KEY = 'sbg-1996-08-splash';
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
  if (!currentTrack) playMusic('intro_ed');
}
function startSplashSequence() {
  viewMenu.style.display = 'none';
  viewSubmenu.style.display = 'none';
  viewViewer.style.display = 'none';
  currentView = 'splash';
  splashStep = 1;
  splashBusy = false;
  setSplashBg((IMG_BASE + 'title.webp'));
  splashImg.style.opacity = '1';
  splashOverlay.classList.add('visible');
  playMusic('intro_ed');
}
function advanceSplash() {
  if (splashBusy || splashStep === 0) return;
  if (splashStep === 1) {
    splashStep = 2;
    fadeSplashTo((IMG_BASE + 'compulin.webp'), null);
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
    if (!currentTrack) playMusic('intro_ed');
  }
} catch (err) {
  startSplashSequence();
}

})();

