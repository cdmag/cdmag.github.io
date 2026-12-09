(function() {
  document.fonts.load('400 16px "IBM Plex Mono"', 'Aa');
  document.fonts.load('400 16px "PT Sans"', 'Aa');
  document.fonts.load('italic 400 16px "PT Sans"', 'Aa');

  const btns = {
    igry:  document.getElementById('btn-igry'),
    soft:  document.getElementById('btn-soft'),
    exit:  document.getElementById('btn-exit')
  };
  const textArea = document.getElementById('text-area');
  const screen = document.getElementById('screen');
  const popup = document.getElementById('popup');
  let popupTimer = null;

  const defaultText = 'Для выбора подведите мышку к одному\nиз желтых шариков,  для выхода\nнажмите на шарик-выход...';

  const gamesHTML = `
    <div class="games-list">
      <a href="#">Die by the sword</a>
      <a href="#">Deadlock 2</a>
      <a href="#">Звездный Судья</a>
      <a href="#">Розовая Пантера</a>
      <a href="#">Vangers</a>
      <a href="#">Longbow 2</a>
    </div>
    <div class="games-footer">Демоверсии к играм</div>`;

  const softHTML = `
    <div class="games-list">
      <a href="#">Microsoft Internet Explorer 4.01 English (PanEuro)</a>
      <a href="#">Microsoft Internet Explorer 4.01 (Russian)</a>
      <a href="#">Драйвера</a>
      <a href="#">Патчи</a>
      <a href="#">Тесты</a>
    </div>
    <div class="games-footer">Программное обеспечение</div>`;

  function scaleFonts() {
    const h = screen.clientHeight || 1250;
    const s = h / 1250;
    if (textArea.classList.contains('list-mode')) {
      textArea.style.fontSize = (39 * s) + 'px';
    } else {
      textArea.style.fontSize = (43 * s) + 'px';
    }
    const msg = popup.querySelector('.popup-msg');
    if (msg) msg.style.fontSize = (39 * s) + 'px';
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

  function bindListClicks() {
    textArea.querySelectorAll('.games-list a').forEach(a => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        showPopup();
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
    bindListClicks();
    scaleFonts();
  }

  function showSoftList() {
    textArea.className = 'text-area list-mode';
    textArea.style.display = 'block';
    textArea.innerHTML = softHTML;
    bindListClicks();
    scaleFonts();
  }

  document.querySelectorAll('.hot').forEach(hot => {
    const name = hot.dataset.btn;
    hot.addEventListener('mouseenter', () => {
      showBtn(name);
      if (name === 'exit') showDefaultText();
      else if (name === 'igry') showGamesList();
      else if (name === 'soft') showSoftList();
    });
  });

  window.addEventListener('resize', scaleFonts);
  showDefaultText();
  scaleFonts();
})();
