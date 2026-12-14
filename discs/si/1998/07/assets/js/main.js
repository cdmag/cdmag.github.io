(function() {
  document.fonts.load('400 16px "IBM Plex Mono"', 'Aa');
  document.fonts.load('400 16px "PT Sans"', 'Aa');
  document.fonts.load('italic 400 16px "PT Sans"', 'Aa');

  const btns = {
    igry:  document.getElementById('btn-igry'),
    video: document.getElementById('btn-video'),
    soft:  document.getElementById('btn-soft'),
    exit:  document.getElementById('btn-exit')
  };
  const textArea = document.getElementById('text-area');
  const screen = document.getElementById('screen');
  const popup = document.getElementById('popup');
  const videoOverlay = document.getElementById('video-overlay');
  const videoFrame = document.getElementById('video-frame');
  let popupTimer = null;

  const defaultText = 'Для выбора подведите мышку к одному\nиз желтых шариков,  для выхода\nнажмите на шарик-выход...';

  const gamesHTML = `
    <div class="games-list">
      <div class="games-col">
        <a href="#">Incoming (English settings)</a>
        <a href="#">Mech Commander</a>
        <a href="#">Panzer Commander</a>
        <a href="#">Tyrannizer</a>
        <a href="#">Beast War</a>
        <a href="#">Commandos</a>
        <a href="#">ES3: Starsiege</a>
        <a href="#">iF-16</a>
      </div>
      <div class="games-col">
        <a href="#">Monster Truck Madness 2</a>
      </div>
    </div>
    <div class="games-footer">Демоверсии к играм</div>`;

  const videoHTML = `
    <div class="games-list">
      <div class="games-col">
        <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239184&hash=a558218c2bd7710c&hd=3&autoplay=1">Blade</a>
        <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239185&hash=fdd08960a0513a4a&hd=3&autoplay=1">The Fifth Element</a>
        <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239177&hash=efaa386b671ef305&hd=3&autoplay=1">Grim Fandango</a>
        <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239181&hash=34e19c4c81f4dab5&hd=3&autoplay=1">Half-Life</a>
        <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239186&hash=10ffa1641acf1cc9&hd=3&autoplay=1">Dundeon Keeper 2</a>
        <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239178&hash=7e51b1d5e8d8ee03&hd=3&autoplay=1">Requiem</a>
      </div>
      <div class="games-col">
        <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239182&hash=84aebf1840e47a97&hd=3&autoplay=1">Road Rash 3D</a>
        <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239187&hash=78ca518f88580314&hd=3&autoplay=1">Sin</a>
        <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239083&hash=10a4df3a48cfea0d&hd=3&autoplay=1">Tenchu</a>
        <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239179&hash=9f626528f0f7fe82&hd=3&autoplay=1">Tiberian Sun</a>
        <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239180&hash=18df3e54700f73f7&hd=3&autoplay=1">Vigilante 8</a>
        <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239183&hash=e816b127e3aa6da1&hd=3&autoplay=1">SoulBringer</a>
      </div>
    </div>
    <div class="games-footer">Видео ролики к играм</div>`;

  const softHTML = `
    <div class="games-list single">
      <a href="#">Drivers</a>
      <a href="#">Sounds</a>
      <a href="#">Utils for 3dfx and Voodoo</a>
    </div>
    <div class="games-footer">Программное обеспечение</div>`;

  function scaleFonts() {
    const h = screen.clientHeight || 1250;
    const s = h / 1250;
    if (textArea.classList.contains('list-mode')) {
      textArea.style.fontSize = (36 * s) + 'px';
    } else {
      textArea.style.fontSize = (40 * s) + 'px';
    }
    const msg = popup.querySelector('.popup-msg');
    if (msg) msg.style.fontSize = (36 * s) + 'px';
  }

  function showBtn(name) {
    Object.keys(btns).forEach(k => {
      btns[k].style.display = (k === name) ? 'block' : 'none';
    });
  }

  function hidePopup() {
    popup.classList.remove('show');
    if (popupTimer) { clearTimeout(popupTimer); popupTimer = null; }
  }

  function showPopup() {
    popup.classList.add('show');
    scaleFonts();
    if (popupTimer) clearTimeout(popupTimer);
    popupTimer = setTimeout(hidePopup, 1000);
  }

  popup.addEventListener('click', hidePopup);

  function closeVideo() {
    videoOverlay.classList.remove('show');
    videoFrame.innerHTML = '';
  }

  function openVideo(src) {
    videoFrame.innerHTML = '';
    const iframe = document.createElement('iframe');
    iframe.src = src;
    iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture; screen-wake-lock;';
    iframe.allowFullscreen = true;
    iframe.frameBorder = '0';
    iframe.setAttribute('referrerpolicy', 'no-referrer');
    videoFrame.appendChild(iframe);
    videoOverlay.classList.add('show');
  }

  videoOverlay.addEventListener('click', (e) => {
    if (e.target === videoOverlay) closeVideo();
  });

  function bindListClicks(mode) {
    textArea.querySelectorAll('.games-list a').forEach(a => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        if (!a.textContent.trim()) return;
        if (mode === 'video') {
          const src = a.getAttribute('data-video');
          if (src) openVideo(src);
        } else {
          showPopup();
        }
      });
    });
  }

  function showDefaultText() {
    textArea.className = 'text-area';
    textArea.style.display = 'flex';
    textArea.textContent = defaultText;
    scaleFonts();
  }

  function showGamesList() {
    textArea.className = 'text-area list-mode';
    textArea.style.display = 'block';
    textArea.innerHTML = gamesHTML;
    bindListClicks('games');
    scaleFonts();
  }

  function showVideoList() {
    textArea.className = 'text-area list-mode';
    textArea.style.display = 'block';
    textArea.innerHTML = videoHTML;
    bindListClicks('video');
    scaleFonts();
  }

  function showSoftList() {
    textArea.className = 'text-area list-mode';
    textArea.style.display = 'block';
    textArea.innerHTML = softHTML;
    bindListClicks('soft');
    scaleFonts();
  }

  document.querySelectorAll('.hot').forEach(hot => {
    const name = hot.dataset.btn;
    hot.addEventListener('mouseenter', () => {
      showBtn(name);
      if (name === 'exit') showDefaultText();
      else if (name === 'igry') showGamesList();
      else if (name === 'video') showVideoList();
      else if (name === 'soft') showSoftList();
    });
  });

  window.addEventListener('resize', scaleFonts);
  showDefaultText();
  scaleFonts();
})();
