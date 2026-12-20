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
        <a href="#">Grim Fandango</a>
        <a href="#">Settlers 3</a>
        <a href="#">Ancient Conquest</a>
        <a href="#">Baldur's Gate</a>
        <a href="#">Warlords III: Darklords Rising</a>
        <a href="#">Gex: Enter the Gecko (3DFx only)</a>
        <a href="#">Homeland</a>
        <a href="#">House of the Dead</a>
      </div>
      <div class="games-col">
        <a href="#">RoboRumble</a>
        <a href="#">Starcraft Shareware</a>
        <a href="#">SWAT 2</a>
      </div>
    </div>
    <div class="games-footer">Демоверсии к играм</div>`;

  const videoHTML = `
    <div class="games-list single">
      <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239190&hash=c84e507a8aa18c04&hd=3&autoplay=1">Петька и Василий Иванович</a>
      <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239189&hash=fdd8bccf8fea15c7&hd=3&autoplay=1">Baldur's Gate</a>
      <a href="#" data-video="https://vkvideo.ru/video_ext.php?oid=-240437459&id=456239188&hash=0641efc5046f5cd1&hd=3&autoplay=1">Tribalore</a>
    </div>
    <div class="games-footer">Видео ролики к играм</div>`;

  const softHTML = `
    <div class="games-list single">
      <a href="#">Patches and Utilities</a>
      <a href="#">Starcraft Maps</a>
      <a href="#">Internet Explorer 4.01 SP1 (PanEuro)</a>
      <a href="#">Internet Explorer 4.01 SP1 (Russian)</a>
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
