(() => {
  // Сетка 4x4 (% от сцены), измерена по оригиналу
  const COLS = [2.126, 27.32, 51.89, 76.93], ROWS = [1.258, 23.69, 46.33, 68.76], CW = 20.94, CH = 20.96;
  // Блоки (1..16), в которые выводится текст при наведении на скриншот
  const PAIRS = [[2,6],[3,7],[7,11],[3,7],[6,10],[5,9],[8,12],[11,12],[10,11],[9,13],[10,14],[11,15],[10,14],[11,15],[10,14],[14,15]];
  // Строка вида "Метка: значение"; "~текст" — строка без метки
  const GAMES = [
    ['1s3','SETTLERS III',['Разработчик: Blue Byte','Издатель: Blue Byte','Жанр: стратегия в реальном времени','Технические требования: Pentium-100, 16 Mb RAM, Windows 95/98, DirectX 6']],
    ['2gruntz','GRUNTZ',['Разработчик: Monolith','Издатель: Monolith','Жанр: головоломка - аркада','Технические требования: Pentium-90, 16 Mb RAM, Windows 95/98, DirectX 6.0']],
    ['3fifa','FIFA 99',['Разработчик: EA Sports','Издатель: EA Sports','Жанр: футбол','Технические требования: Pentium-133, 16 Mb RAM, SVGA 2Mb, Windows 95/98, рекомендуется 3D-ускоритель']],
    ['4dawn','DAWN OF ACES',['Разработчик: Interactive Magic','Издатель: Interactive Magic','Жанр: авиасимулятор','Технические требования: Pentium-166, 16 Mb, Windows 95/98']],
    ['5re2','RESIDENT EVIL 2',['Разработчик: Capcom','Издатель: Capcom','Жанр: action - adventure','Технические требования: Pentium-166, 16 Mb, Windows 95/96, DirectX 6.0']],
    ['6gang','GANGSTERS',['Разработчик: Hothouse Productions','Издатель: Eidos','Жанр: action - strategy','Технические требования: Pentium-166, 32 Mb RAM, 2 Mb SVGA, Windows 95']],
    ['7exs','EXCESSIVE SPEED',['Разработчик: Chaos Works','Издатель: Iridon Interactive','Жанр: гонки на микромашинках','Технические требования: Pentium-90, 16 Mb, Windows 95/98, DirectX']],
    ['8alpha',"SID MEIER'S ALPHA CENTAURI",['Разработчик: Firaxis','Издатель: EA','Жанр: пошаговая стратегия','Технические требования: Pentium-133, 16 Mb, Windows 95/98, DirectX']],
    ['9redline','REDLINE four player network demo',['Разработчик: Accolade','Издатель: Accolade','Жанр: 3D-action','Технические требования: Pentium-200, 32 Mb RAM, 3D-ускоритель, Windows 95/98, DirectX 6.0']],
    ['10fatal','FATAL ABYSS',['Разработчик: Humansoft','Издатель: SegaSoft','Жанр: 3D-action','Технические требования: Pentium-166, 32 Mb RAM, 50 Mb на диске, Windows 95, DirectX 5.0 или позднее']],
    ['11bivis','BEAVIS AND BUTT-HEAD: BANGHOLE IN ONE',['Разработчик/Издатель: GT Interactive','Жанр: квест','Технические требования: Pentium-133, 16 Mb RAM, Windows 95']],
    ['12carn','CARNIVORES',['Разработчик: Wizard Works','Издатель: Wizard Works','Жанр: симулятор охоты на динозавров','Технические требования: Pentium-150, 16 Mb, Windows 95/98, DirectX 6, рекомендуется 3D-ускоритель']],
    ['13avp','ALIENS VERSUS PREDATOR',['~Marine Demo','Разработчик/Издатель: Fox Interactive','Жанр: 3D-action','Технические требования: Pentium-200, 32 Mb, Windows 95/98, рекомендуется 3D-ускоритель']],
    ['14warzone','WARZONE 2100',['Разработчик: Pumpkin Studios','Издатель: Eidos Interactive','Жанр: action + стратегия','Технические требования: Windows 95/98, рекомендуется 3D-ускоритель']],
    ['15motor','MOTORHEAD',['Разработчик: Digital Illusions','Издатель: Fox Inetractive','Жанр: автогонки','Технические требования: Pentium-133, 24 Mb RAM, Windows 95']],
    ['16myth','MYTH II: SOULBLIGHTER',['Разработчик/Издатель: Bungie Software','Жанр: 3D стратегия в реальном времени','Технические требования: Pentium-133, 32 Mb RAM, Winodows 95, рекомендуется 3D-ускоритель']]
  ];
  const GREEN = '#72fa46', FF = 'Arimo, Arial, sans-serif', DUR = 380, PAD = 2;
  const stage = document.getElementById('stage'), scrDemos = document.getElementById('scrDemos'), panel = document.getElementById('panel'), pctx = panel.getContext('2d');
  const cell = i => [(i - 1) % 4, Math.floor((i - 1) / 4)];
  let cur = -1, stopRun = null, cache = {};

  // ---- миниатюры ----
  const thumbs = GAMES.map((g, i) => {
    const el = document.createElement('div');
    el.className = 'thumb';
    const [c, r] = cell(i + 1);
    el.style.cssText = `left:${COLS[c]}%;top:${ROWS[r]}%;width:${CW}%;height:${CH}%`;
    const img = new Image();
    img.alt = g[1]; img.draggable = false; img.src = `assets/img/content/${g[0]}.webp`;
    const cv = document.createElement('canvas');
    el.append(img, cv);
    scrDemos.insertBefore(el, panel);
    el.addEventListener('mouseenter', () => show(i));
    el.addEventListener('click', popup);
    el.addEventListener('mouseleave', e => { if (e.relatedTarget !== panel) hide(); });
    return { el, img, cv, cx: cv.getContext('2d') };
  });
  panel.addEventListener('mouseleave', e => {
    const t = thumbs[cur];
    if (!t || !t.el.contains(e.relatedTarget)) hide();
  });

  // ---- всплывающее сообщение ----
  const pop = document.getElementById('pop'); let popT = 0;
  function popup() { clearTimeout(popT); pop.classList.add('on'); popT = setTimeout(() => pop.classList.remove('on'), 1000); }
  pop.addEventListener('click', () => { clearTimeout(popT); pop.classList.remove('on'); });
  document.querySelectorAll('.t,.pl div,.pr div,.th-i').forEach(t => t.addEventListener('click', popup));

  // ---- переключение разделов ----
  const screens = { demos: scrDemos, doom: document.getElementById('scrDoom'), dlh: document.getElementById('scrDlh'), patches: document.getElementById('scrPatches'), themes: document.getElementById('scrThemes') };
  function go(name) {
    hide();
    for (const k in screens) screens[k].classList.toggle('active', k === name);
    document.querySelectorAll('.n[data-s]').forEach(m => m.classList.toggle('active', m.dataset.s === name));
  }
  document.querySelectorAll('.n[data-s]').forEach(n => n.addEventListener('click', () => go(n.dataset.s)));

  // ---- текст на canvas ----
  function layout(x, g, cw, ch, S, f) {
    const T = S * .0295 * f, B = S * .0186 * f, LH = S * .025 * f, TL = T * 1.15, l = [];
    const fT = `700 ${T}px ${FF}`, fB = `700 ${B}px ${FF}`, fR = `400 ${B}px ${FF}`;
    let y = S * .002 * f, ok = true;
    const flow = (toks, lh, fs, fsp) => {
      x.font = fsp; const sp = x.measureText(' ').width; let cx = 0;
      for (const [w, fo] of toks) {
        x.font = fo; const wd = x.measureText(w).width;
        if (wd > cw) ok = false;
        if (cx > 0 && cx + wd > cw) { cx = 0; y += lh; }
        l.push({ t: w, f: fo, x: cx, y: y + (lh - 1.117 * fs) / 2 + .905 * fs });
        cx += wd + sp;
      }
      y += lh;
    };
    flow(g[1].split(' ').map(w => [w, fT]), TL, T, fT);
    y += S * .001 * f;
    for (const r of g[2]) {
      const k = r[0] === '~' ? -1 : r.indexOf(':');
      const toks = [];
      if (k >= 0) r.slice(0, k + 1).split(' ').forEach(w => toks.push([w, fB]));
      r.slice(k + 1).replace(/^~/, '').trim().split(' ').forEach(w => toks.push([w, fR]));
      flow(toks, LH, B, fR);
    }
    return { l, ok: ok && y <= ch + 1 };
  }
  function build(i, cw, ch, rects, S, dpr) {
    const c = document.createElement('canvas');
    c.width = Math.round((cw + 2 * PAD) * dpr); c.height = Math.round((ch + 2 * PAD) * dpr);
    const x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(PAD, PAD);
    x.fillStyle = '#000'; rects.forEach(r => x.fillRect(r[0] - PAD, r[1] - PAD, r[2] + 2 * PAD, r[3] + 2 * PAD));
    let res;
    for (let f = 1; f >= .5; f -= .04) { res = layout(x, GAMES[i], cw, ch, S, f); if (res.ok) break; }
    x.fillStyle = GREEN; x.textBaseline = 'alphabetic';
    res.l.forEach(o => { x.font = o.f; x.fillText(o.t, o.x, o.y); });
    return c;
  }

  // ---- пиксельное проявление ----
  function run(jobs, done, dur = DUR) {
    const t0 = performance.now(); let id = 0;
    jobs.forEach(j => {
      const n = j.gw * j.gh, o = new Uint32Array(n);
      for (let k = 0; k < n; k++) o[k] = k;
      for (let k = n - 1; k > 0; k--) { const m = Math.random() * (k + 1) | 0, t = o[k]; o[k] = o[m]; o[m] = t; }
      j.o = o; j.n = 0;
    });
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      for (const j of jobs) {
        const to = Math.ceil(j.o.length * p);
        for (; j.n < to; j.n++) {
          const k = j.o[j.n], cx = k % j.gw, cy = (k / j.gw) | 0;
          const x0 = Math.round(cx * j.c), y0 = Math.round(cy * j.c);
          const w = Math.min(Math.round((cx + 1) * j.c), j.W) - x0, h = Math.min(Math.round((cy + 1) * j.c), j.H) - y0;
          if (w > 0 && h > 0) j.ctx.drawImage(j.src, x0, y0, w, h, x0, y0, w, h);
        }
      }
      if (p < 1) id = requestAnimationFrame(step); else if (done) done();
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }

  function show(i) {
    hide(); cur = i;
    const t = thumbs[i], S = stage.clientWidth, H = stage.clientHeight, dpr = window.devicePixelRatio || 1;
    const jobs = [], im = t.img;
    if (im.naturalWidth) {
      t.cv.width = im.naturalWidth; t.cv.height = im.naturalHeight;
      jobs.push({ ctx: t.cx, src: im, gw: t.cv.width, gh: t.cv.height, c: 1, W: t.cv.width, H: t.cv.height });
    }
    const [a, b] = PAIRS[i].map(cell);
    const x0 = COLS[Math.min(a[0], b[0])], x1 = COLS[Math.max(a[0], b[0])] + CW;
    const y0 = ROWS[Math.min(a[1], b[1])], y1 = ROWS[Math.max(a[1], b[1])] + CH;
    const cw = (x1 - x0) / 100 * S, ch = (y1 - y0) / 100 * H;
    const key = i + '|' + S + '|' + dpr;
    if (!cache[key]) {
      const rects = [a, b].map(([c, r]) => [(COLS[c] - x0) / 100 * S, (ROWS[r] - y0) / 100 * H, CW / 100 * S, CH / 100 * H]);
      cache[key] = build(i, cw, ch, rects, S, dpr);
    }
    const src = cache[key], cs = S / 640 * dpr;
    panel.style.cssText = `display:block;left:calc(${x0}% - ${PAD}px);top:calc(${y0}% - ${PAD}px);width:calc(${x1 - x0}% + ${2 * PAD}px);height:calc(${y1 - y0}% + ${2 * PAD}px)`;
    panel.width = src.width; panel.height = src.height;
    jobs.push({ ctx: pctx, src, gw: Math.ceil(src.width / cs), gh: Math.ceil(src.height / cs), c: cs, W: src.width, H: src.height });
    stopRun = run(jobs);
  }
  function hide() {
    if (stopRun) { stopRun(); stopRun = null; }
    if (cur < 0) return;
    const t = thumbs[cur];
    t.cx.clearRect(0, 0, t.cv.width, t.cv.height);
    panel.style.display = 'none';
    cur = -1;
  }

  // ---- вступление: логотип -> легал-инфо ----
  const scrSplash = document.getElementById('scrSplash'), scrLegal = document.getElementById('scrLegal');
  const spl = document.getElementById('splashCv'), sctx = spl.getContext('2d');
  const SPLASH_DUR = 2200, LEGAL = ["Все представленные на данном компакт-диске программы являются демонстрационны­ми версиями соответствующих продуктов и не предназначены для совершения каких-либо действий, отличных от демонстрационных. Данные программные продукты, являясь соб­ственностью соответствующих компаний, защищены законами об авторских и смежных правах и международными соглашениями.", "Конечный пользователь, установивший данные программы, ИМЕЕТ право:", "– использовать эти программы на отдельном компьютере;", "– использовать программы в локальной сети с обязательным соблюдением наличия у каждого пользователя копии данного лицензионного соглашения, если это не проти­воречит условиям соответствующей лицензии данного продукта;", "– использовать программы на другом компьютере, если на первом они уже не используются;", "– копировать программы с целью резервного сохранения с обязательным соблюде­нием наличия в каждом архиве соответствующей лицензии и данного лицензионного соглашения.", "Конечный пользователь, установивший данные программы, НЕ ИМЕЕТ права:", "– допускать других пользователей к использованию данных продуктов по основа­ниям, не предусмотренным данным лицензионным соглашением;", "– допускать одновременное использование программ, если иное не предусмотрено условиями соответствующей лицензии данного продукта;", "– изменять, преобразовывать, вносить поправки в исходный код, декомпилировать, дисассемблировать или создавать производные продукты на основе данных программ;", "– копировать программы по основаниям, не предусмотренным данным лицензион­ным соглашением;", "– продавать, тиражировать или как-либо распространять программы с целью полу­чения прибыли;", "– давать напрокат, сдавать в наем или каким-либо иным образом передавать права на использование этих программ;", "– удалять любые товарные знаки, торговые марки и лицензионные документы, со­держащиеся в данных программах, равно как и уничтожать данное лицензионное соглашение.", "Распространение данных программ разрешено только с письменного согласия соответствующих компаний, если иное не предусмотрено условиями соответствующей лицензии данного продукта.", "Программы, являющиеся условно-бесплатными (Shareware) разрешено исполь­зовать только в течение срока действия лицензии соответствующего продукта (если таковой указан), по истечении данного срока вы обязаны либо приобрести данный продукт, тем самым заключив новое соглашение, либо прекратить его дальнейшее использование, удалить его и не устанавливать вновь. Несоблюдение данного требования будет расцениваться как нарушение авторских и смежных прав соответствующих компаний.", "ВНИМАНИЕ! Нарушение данного лицензионного соглашения или его части, равно как и нарушение условий соответствующей лицензии любой из программ, влечет гражданскую и уголовную ответственность.", "Если вы не согласны с данным лицензионным соглашением или его частью, то вы должны НЕМЕДЛЕННО прекратить использование любых программных продуктов, представленных на данном компакт-диске программ.", "Все указанные товарные знаки и торговые марки являются зарегистрированной собственностью соответствующих компаний.", "Все программы были протестированны, тем не менее пользователь использует их на свой риск. Игромания не несет ответственности за любой ущерб, который может произойти от использования размещенных на диске программ."];
  let legalT = 0, stopSplash = null, audio = null, audioWait = null;
  const logo = new Image(); let logoState = 0; const logoCbs = [];
  logo.onload = () => { logoState = 1; logoCbs.splice(0).forEach(f => f()); };
  logo.onerror = () => { logoState = 2; logoCbs.splice(0).forEach(f => f()); };
  logo.src = 'assets/img/ui/logo.webp';
  function buildSplash() {
    const c = document.createElement('canvas'); c.width = 1600; c.height = 1200;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 1600, 1200);
    if (logoState === 1) x.drawImage(logo, 173.1, 163.1, 1279, 1279 * logo.naturalHeight / logo.naturalWidth);
    x.fillStyle = '#fff'; x.fillRect(1121, 1079, 323.5, 79.4);
    x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const F = '"Arial Black", "Arial Black Gadget", Arimo, Arial, sans-serif';
    x.font = '900 100px ' + F; const w = x.measureText('ФЕВРАЛЬ').width;
    x.font = '900 ' + (100 * 306 / w) + 'px ' + F; x.fillText('ФЕВРАЛЬ', 1121 + 323.5 / 2, 1138.8);
    return c;
  }
  const SND_KEY = 'igromania-99-02-intro';
  const soundDone = () => { try { return sessionStorage.getItem(SND_KEY) === '1'; } catch (e) { return false; } };
  const soundMark = () => { try { sessionStorage.setItem(SND_KEY, '1'); } catch (e) {} };
  function playSplash() {
    if (soundDone()) return;
    try {
      if (!audio) { audio = new Audio('../../shared/sound/splash98.wav'); audio.volume = .2; }
      audio.currentTime = 0;
      const p = audio.play();
      if (p && p.then) p.then(soundMark, () => {
        if (audioWait) return;
        audioWait = () => {
          document.removeEventListener('pointerdown', audioWait); document.removeEventListener('keydown', audioWait); audioWait = null;
          if (stage.classList.contains('intro')) { audio.currentTime = 0; audio.play().then(soundMark, () => {}); }
        };
        document.addEventListener('pointerdown', audioWait); document.addEventListener('keydown', audioWait);
      });
    } catch (e) {}
  }
  function stopAudio() {
    if (audioWait) { document.removeEventListener('pointerdown', audioWait); document.removeEventListener('keydown', audioWait); audioWait = null; }
    if (audio) audio.pause();
  }
  function startIntro() {
    hide(); clearTimeout(legalT); if (stopSplash) stopSplash();
    stage.classList.add('intro');
    for (const k in screens) screens[k].classList.remove('active');
    scrLegal.classList.remove('active'); scrSplash.classList.add('active');
    sctx.clearRect(0, 0, 1600, 1200);
    playSplash();
    const go1 = () => {
      stopSplash = run([{ ctx: sctx, src: buildSplash(), gw: 640, gh: 480, c: 2.5, W: 1600, H: 1200 }],
        () => { legalT = setTimeout(showLegal, 1500); }, SPLASH_DUR);
    };
    if (logoState) go1(); else logoCbs.push(go1);
  }
  function showLegal() {
    scrSplash.classList.remove('active'); scrLegal.classList.add('active');
    lgScroll.scrollTop = 0; updateSb();
  }
  document.getElementById('btnYes').addEventListener('click', () => {
    stopAudio(); stage.classList.remove('intro'); scrLegal.classList.remove('active'); go('demos');
  });
  document.getElementById('btnExit').addEventListener('click', startIntro);

  // ---- легал-текст и скроллбар в стиле старой системы ----
  const lgScroll = document.getElementById('lgScroll'), lgText = document.getElementById('lgText');
  const sbTrack = document.getElementById('sbTrack'), sbThumb = document.getElementById('sbThumb');
  LEGAL.forEach(t => { const p = document.createElement('p'); p.textContent = t; lgText.appendChild(p); });
  function updateSb() {
    const th = sbTrack.clientHeight, ch = lgScroll.clientHeight, sh = lgScroll.scrollHeight, max = sh - ch;
    if (!th || max <= 0) { sbThumb.style.display = 'none'; return; }
    sbThumb.style.display = 'block';
    const h = stage.clientWidth * .0221;
    sbThumb.style.height = h + 'px';
    sbThumb.style.top = (lgScroll.scrollTop / max * (th - h)) + 'px';
  }
  lgScroll.addEventListener('scroll', updateSb);
  const hold = (el, dir) => el.addEventListener('pointerdown', e => {
    e.preventDefault();
    const step = () => { lgScroll.scrollTop += dir * stage.clientWidth * .0252; };
    step(); let iv = 0; const t = setTimeout(() => { iv = setInterval(step, 60); }, 350);
    const stop = () => { clearTimeout(t); clearInterval(iv); document.removeEventListener('pointerup', stop); };
    document.addEventListener('pointerup', stop);
  });
  hold(document.getElementById('sbUp'), -1); hold(document.getElementById('sbDown'), 1);
  sbTrack.addEventListener('pointerdown', e => {
    if (e.target === sbThumb) return;
    const r = sbThumb.getBoundingClientRect();
    lgScroll.scrollTop += (e.clientY < r.top ? -1 : 1) * lgScroll.clientHeight * .9;
  });
  sbThumb.addEventListener('pointerdown', e => {
    e.preventDefault(); sbThumb.setPointerCapture(e.pointerId);
    const y0 = e.clientY, s0 = lgScroll.scrollTop;
    const mv = ev => {
      const th = sbTrack.clientHeight - sbThumb.offsetHeight, max = lgScroll.scrollHeight - lgScroll.clientHeight;
      if (th > 0) lgScroll.scrollTop = s0 + (ev.clientY - y0) / th * max;
    };
    const up = () => { sbThumb.removeEventListener('pointermove', mv); sbThumb.removeEventListener('pointerup', up); };
    sbThumb.addEventListener('pointermove', mv); sbThumb.addEventListener('pointerup', up);
  });
  document.getElementById('lgSb').addEventListener('wheel', e => { lgScroll.scrollTop += e.deltaY; e.preventDefault(); }, { passive: false });

  if (document.fonts) Promise.all([document.fonts.load('700 20px Arimo'), document.fonts.load('400 20px Arimo')]).then(() => { cache = {}; }).catch(() => {});
  new ResizeObserver(() => { cache = {}; hide(); if (scrLegal.classList.contains('active')) updateSb(); }).observe(stage);
  startIntro();
})();
