const DEFAULT_COVER = "/assets/img/cover-default.webp";
    const DEFAULT_DISC = "/assets/img/disc-default.webp";

    const MEDIA_BASE = "https://pub-458fa612ee1e4b929955e64ec40245a2.r2.dev/";

    /** Пути из discs.json → от корня сайта (иначе на /view/... ломаются relative). */
    function rootAssetUrl(path) {
      if (path == null || path === "") return path;
      const p = String(path).trim();
      if (!p || p === "about:blank") return p;
      if (/^(https?:|data:|blob:)/i.test(p)) return p;
      if (p.startsWith("/")) return p;
      return "/" + p.replace(/^\.\//, "");
    }
    const DEFAULT_PLAYER = "webamp";
    const AUTOPLAY_KEY = "cdmag-autoplay";
    const VOLUME_KEY = "cdmag-volume";
    /** Громкость Webamp по умолчанию (0–100), если пользователь ещё не менял */
    const DEFAULT_VOLUME = 20;

    let activePlayer = DEFAULT_PLAYER;
    let webampInstance = null;
    let autoplayEnabled = true; // по умолчанию включено

    // Пропорции текущей оболочки; на главной — как 1600×1200 (4:3)
    let currentDiscAspect = 1600 / 1200;

    let discsDatabase = [];
    let state = {
      selectedMagazine: null,
      selectedYear: null,
      selectedIssue: null
    };

    function isAutoplayOn() {
      return autoplayEnabled;
    }

    function getStoredVolume() {
      try {
        const raw = localStorage.getItem(VOLUME_KEY);
        if (raw === null || raw === "") return DEFAULT_VOLUME;
        const n = parseInt(raw, 10);
        if (!Number.isFinite(n)) return DEFAULT_VOLUME;
        return Math.max(0, Math.min(100, n));
      } catch (e) {
        return DEFAULT_VOLUME;
      }
    }

    function setStoredVolume(vol) {
      try {
        const n = Math.max(0, Math.min(100, Math.round(Number(vol))));
        localStorage.setItem(VOLUME_KEY, String(n));
      } catch (e) {}
    }

    function applyWebampVolume(webamp) {
      if (!webamp || !webamp.store) return;
      // Читаем сохранённое ИЛИ дефолт 20% (не полагаемся на дефолт Webamp ~78%)
      let vol = DEFAULT_VOLUME;
      try {
        const raw = localStorage.getItem(VOLUME_KEY);
        if (raw !== null && raw !== "") {
          const n = parseInt(raw, 10);
          if (Number.isFinite(n)) vol = Math.max(0, Math.min(100, n));
        } else {
          localStorage.setItem(VOLUME_KEY, String(DEFAULT_VOLUME));
        }
      } catch (e) {}
      try {
        webamp.store.dispatch({ type: "SET_VOLUME", volume: vol });
      } catch (e) {}
    }

    function bindWebampVolumeTracking(webamp) {
      if (!webamp || !webamp.store || webamp._cdmagVolumeBound) return;
      webamp._cdmagVolumeBound = true;
      // Стартуем с нашего значения, чтобы дефолт Webamp (~78%) не перезаписал storage
      let lastVol = getStoredVolume();
      webamp.store.subscribe(() => {
        try {
          const media = webamp.store.getState().media || {};
          const v = media.volume;
          if (typeof v === "number" && v !== lastVol) {
            lastVol = v;
            setStoredVolume(v);
          }
        } catch (e) {}
      });
    }

    function initAutoplayToggle() {
      const check = document.getElementById("autoplay-check");
      if (!check) return;

      try {
        const stored = localStorage.getItem(AUTOPLAY_KEY);
        // Нет записи — Auto включён по умолчанию
        if (stored === null) {
          autoplayEnabled = true;
          localStorage.setItem(AUTOPLAY_KEY, "1");
        } else {
          autoplayEnabled = stored === "1";
        }
      } catch (e) {
        autoplayEnabled = true;
      }
      check.checked = autoplayEnabled;

      check.addEventListener("change", () => {
        autoplayEnabled = check.checked;
        try {
          localStorage.setItem(AUTOPLAY_KEY, autoplayEnabled ? "1" : "0");
        } catch (e) {}

        // Включение Auto при уже загруженном плейлисте — сразу старт воспроизведения
        if (autoplayEnabled) {
          startWebampPlaybackIfPossible();
        }
      });
    }

    function startWebampPlaybackIfPossible() {
      if (!webampInstance || !webampInstance.store) return;
      try {
        const status =
          (typeof webampInstance.getMediaStatus === "function" && webampInstance.getMediaStatus()) ||
          (typeof webampInstance.getPlayerMediaStatus === "function" && webampInstance.getPlayerMediaStatus());
        if (status === "PLAYING") return;

        const pl = webampInstance.store.getState().playlist || {};
        if (pl.currentTrack != null) {
          if (typeof webampInstance.play === "function") {
            webampInstance.play();
          } else {
            webampInstance.store.dispatch({ type: "PLAY" });
          }
          return;
        }
        if (Array.isArray(pl.trackOrder) && pl.trackOrder.length > 0) {
          webampInstance.store.dispatch({ type: "PLAY_TRACK", id: pl.trackOrder[0] });
        }
      } catch (e) {}
    }

    // ── Пауза Webamp на время VK-видео внутри диска ─────────────────────────
    // Диск шлёт postMessage { type: "cdmag:video", state: "begin"|"end", key }.
    // Пока есть хотя бы одно активное видео (videoHolds), музыка стоит на паузе.
    //
    // Нюансы Webamp, из-за которых всё устроено так:
    //  • webamp.pause() — ПЕРЕКЛЮЧАТЕЛЬ: вне статуса PLAYING он запускает музыку.
    //    Поэтому паузим только напрямую и только когда статус PLAYING.
    //  • Статус PLAYING появляется лишь после буферизации файла, а после загрузки
    //    Webamp сам вызывает play(). Поставить на паузу «в полёте» нельзя.
    // Поэтому автоплей стартует не сразу, а когда диск загрузился (его сплэш
    // успел объявить видео) либо по таймауту.
    const AUTOSTART_MAX_WAIT_MS = 3000;
    const videoHolds = new Set();
    let resumeAfterVideo = false;  // музыка играла, когда началось видео
    let autostartDeferred = false; // автоплей ждёт загрузки диска / конца видео
    let autoplayInFlight = false;  // старт дан, но Webamp ещё не начал играть
    let discReady = true;          // загрузился ли документ диска в iframe
    let autostartTimer = null;

    function getWebampStatus() {
      try {
        if (!webampInstance) return null;
        return (
          (typeof webampInstance.getMediaStatus === "function" && webampInstance.getMediaStatus()) ||
          (typeof webampInstance.getPlayerMediaStatus === "function" && webampInstance.getPlayerMediaStatus()) ||
          null
        );
      } catch (e) {
        return null;
      }
    }

    function pauseWebampForVideo() {
      try {
        if (webampInstance && webampInstance.store && getWebampStatus() === "PLAYING") {
          webampInstance.store.dispatch({ type: "PAUSE" });
        }
      } catch (e) {}
    }

    function onVideoBegin(key) {
      const first = videoHolds.size === 0;
      videoHolds.add(key);
      if (!first) return;
      resumeAfterVideo = false;
      if (getWebampStatus() === "PLAYING") {
        resumeAfterVideo = true;
        pauseWebampForVideo();
      } else if (autoplayInFlight) {
        // Старт уже дан, трек ещё грузится: паузу поставит watchAutoplayStart
        resumeAfterVideo = true;
      }
    }

    function resumeWebampAfterVideo() {
      const needResume = resumeAfterVideo;
      const needStart = autostartDeferred && isAutoplayOn();
      resumeAfterVideo = false;
      autostartDeferred = false;
      clearTimeout(autostartTimer);
      if (needResume || needStart) startWebampPlaybackIfPossible();
    }

    function onVideoEnd(key) {
      if (key == null) videoHolds.clear();
      else videoHolds.delete(key);
      if (videoHolds.size === 0) resumeWebampAfterVideo();
    }

    // Диск закрыт/сменён: активных видео больше нет. resume=true — вернуть музыку.
    function resetVideoHolds(resume) {
      videoHolds.clear();
      if (resume) {
        resumeWebampAfterVideo();
      } else {
        resumeAfterVideo = false;
        autostartDeferred = false;
        clearTimeout(autostartTimer);
      }
    }

    // Если видео началось, пока трек автоплея ещё грузился: как только Webamp
    // начнёт играть — ставим на паузу (небольшая задержка, чтобы Webamp успел
    // закончить собственный play()).
    function watchAutoplayStart() {
      const webamp = webampInstance;
      if (!webamp || !webamp.store) return;
      autoplayInFlight = true;
      const unsubscribe = webamp.store.subscribe(() => {
        if (webamp !== webampInstance || !autoplayInFlight) {
          unsubscribe();
          return;
        }
        if (getWebampStatus() !== "PLAYING") return;
        autoplayInFlight = false;
        unsubscribe();
        if (videoHolds.size > 0) {
          resumeAfterVideo = true;
          setTimeout(() => {
            if (videoHolds.size > 0) pauseWebampForVideo();
          }, 80);
        }
      });
    }

    function tryAutostart() {
      if (!autostartDeferred || !discReady || videoHolds.size > 0) return;
      if (!isAutoplayOn() || !webampInstance) return;
      autostartDeferred = false;
      clearTimeout(autostartTimer);
      startWebampPlaybackIfPossible();
      watchAutoplayStart();
    }

    // Треки кладём в плейлист сразу, а сам автоплей запускаем, когда диск
    // загрузился и убедились, что видео не идёт.
    function loadWebampTracks(tracks) {
      webampInstance.appendTracks(tracks);
      if (!isAutoplayOn()) return;
      autostartDeferred = true;
      clearTimeout(autostartTimer);
      autostartTimer = setTimeout(() => {
        discReady = true;
        tryAutostart();
      }, AUTOSTART_MAX_WAIT_MS);
      tryAutostart();
    }

    // Документ диска загрузился (его скрипты уже выполнились и могли объявить видео)
    document.addEventListener("load", (e) => {
      const t = e.target;
      if (!t || t.id !== "disc-frame") return;
      const src = t.getAttribute("src") || "";
      if (!src || src === "about:blank") return;
      setTimeout(() => {
        discReady = true;
        tryAutostart();
      }, 60);
    }, true);

    window.addEventListener("message", (e) => {
      const frame = document.getElementById("disc-frame");
      if (!frame || e.source !== frame.contentWindow) return;
      if (e.origin !== window.location.origin) return;
      const d = e.data;
      if (!d || d.type !== "cdmag:video") return;
      if (d.state === "begin") onVideoBegin(String(d.key || "video"));
      else if (d.state === "end") onVideoEnd(d.key == null ? null : String(d.key));
    });

    document.addEventListener("DOMContentLoaded", () => {
      const selectBtn = document.getElementById("select-btn");
      const logoBtn = document.getElementById("logo-btn");

      if (selectBtn) selectBtn.addEventListener("click", toggleIssueMenu);
      if (logoBtn) logoBtn.addEventListener("click", showWelcomeScreen);

      initResponsiveLayout();
      initAutoplayToggle();
      initDiscViewportFit();
      initMetrikaContentGoals();

      document.addEventListener("click", (e) => {
        const menu = document.getElementById("dropdown-menu");
        if (!menu || !selectBtn) return;

        if (!menu.contains(e.target) && !selectBtn.contains(e.target)) {
          menu.classList.remove("show");
          selectBtn.classList.remove("active");
        }
      });

      fetch('/assets/data/discs.json')
        .then(response => {
          if (!response.ok) throw new Error("Не удалось загрузить discs.json");
          return response.json();
        })
        .then(data => {
          discsDatabase = data;
          initUpdatesUI();
          initApp();
        })
        .catch(err => {
          console.error("Ошибка загрузки данных:", err);
          document.getElementById("disc-note").innerText = "Ошибка загрузки файла assets/data/discs.json.";
        });
    });

    function parseDiscLocation() {
      // 1) boot с SEO-страницы /view/.../index.html
      if (window.__CDMAG_BOOT__ && window.__CDMAG_BOOT__.magazine != null) {
        const b = window.__CDMAG_BOOT__;
        return {
          magazine: String(b.magazine),
          year: parseInt(b.year, 10),
          issue: String(b.issue)
        };
      }
      // 2) path /view/{mag}/{year}/{issue}/
      const pathMatch = window.location.pathname.match(
        /\/view\/([^/]+)\/([^/]+)\/([^/]+)\/?$/
      );
      if (pathMatch) {
        return {
          magazine: decodeURIComponent(pathMatch[1]),
          year: parseInt(pathMatch[2], 10),
          issue: decodeURIComponent(pathMatch[3])
        };
      }
      // 3) старый query ?mag=&year=&issue=
      const urlParams = new URLSearchParams(window.location.search);
      const magParam = urlParams.get("mag");
      const yearParam = parseInt(urlParams.get("year"), 10);
      const issueParam = urlParams.get("issue");
      if (magParam && yearParam && issueParam) {
        return { magazine: magParam, year: yearParam, issue: String(issueParam) };
      }
      return null;
    }

    function initApp() {
      const fromUrl = parseDiscLocation();
      let loadedFromUrl = false;

      if (fromUrl) {
        const discExists = discsDatabase.some(
          (d) =>
            d.magazine === fromUrl.magazine &&
            d.year === fromUrl.year &&
            String(d.issue) === String(fromUrl.issue)
        );

        if (discExists) {
          state.selectedMagazine = fromUrl.magazine;
          state.selectedYear = fromUrl.year;
          state.selectedIssue = fromUrl.issue;
          loadSelectedDisc();
          loadedFromUrl = true;
        }
      }

      if (!loadedFromUrl) {
        if (discsDatabase.length > 0) {
          state.selectedMagazine = discsDatabase[0].magazine;
          const magDiscs = discsDatabase.filter((d) => d.magazine === state.selectedMagazine);
          state.selectedYear = magDiscs[0].year;
          state.selectedIssue = magDiscs[0].issue;
        }
        showWelcomeScreen();
      }
    }

    function setLegalBarVisible(visible) {
      const bar = document.querySelector(".legal-bar");
      if (!bar) return;
      bar.classList.toggle("hidden", !visible);
    }

    /** Компактный layout: CSS-ширина/высота, не физические пиксели. */
    function isCompactLayout() {
      return window.matchMedia("(max-width: 1000px), (max-height: 720px)").matches;
    }

    function getUiScale() {
      const raw = getComputedStyle(document.documentElement).getPropertyValue("--ui-scale").trim();
      const n = parseFloat(raw);
      return n > 0 ? n : 1;
    }

    /** Масштаб UI выше базы ~1920×1080; compact всегда 1. */
    function updateUiScale() {
      let scale = 1;
      if (!isCompactLayout()) {
        const { w, h } = getVisibleLayoutSize();
        scale = Math.min(w / 1920, h / 1080);
        scale = Math.max(1, Math.min(1.45, scale));
        // мелкий шаг, чтобы не дёргалось
        scale = Math.round(scale * 100) / 100;
      }
      document.documentElement.style.setProperty("--ui-scale", String(scale));
      return scale;
    }


    function isWelcomeVisible() {
      const welcome = document.getElementById("welcome-screen");
      const updates = document.getElementById("updates-screen");
      const welcomeOn = welcome && !welcome.classList.contains("hidden");
      const updatesOn = updates && !updates.classList.contains("hidden");
      return !!(welcomeOn || updatesOn);
    }

    function setSidebarExpanded(expanded) {
      if (!isCompactLayout()) {
        document.body.classList.remove("sidebar-expanded", "sidebar-collapsed");
        const backdrop = document.getElementById("sidebar-backdrop");
        if (backdrop) backdrop.hidden = true;
        return;
      }
      document.body.classList.toggle("sidebar-expanded", !!expanded);
      document.body.classList.toggle("sidebar-collapsed", !expanded);
      const backdrop = document.getElementById("sidebar-backdrop");
      if (backdrop) backdrop.hidden = !expanded;
    }

    function setLegalCollapsed(collapsed) {
      const bar = document.getElementById("legal-bar");
      if (!bar) return;
      bar.classList.toggle("is-collapsed", !!collapsed);
      const toggle = document.getElementById("legal-bar-toggle");
      if (toggle) toggle.setAttribute("aria-expanded", collapsed ? "false" : "true");
    }

    function syncCompactLayout() {
      updateUiScale();
      const compact = isCompactLayout();
      document.body.classList.toggle("layout-compact", compact);
      if (compact) {
        // Сайдбар по умолчанию свёрнут; открытие только через «Меню»
        setSidebarExpanded(false);
        if (isWelcomeVisible()) {
          setLegalCollapsed(true);
        }
      } else {
        document.body.classList.remove("sidebar-expanded", "sidebar-collapsed");
        const backdrop = document.getElementById("sidebar-backdrop");
        if (backdrop) backdrop.hidden = true;
        setLegalCollapsed(false);
      }
      applyViewportSize(currentDiscAspect);
    }

    function initResponsiveLayout() {
      const mq = window.matchMedia("(max-width: 1000px), (max-height: 720px)");
      const onChange = () => syncCompactLayout();
      if (typeof mq.addEventListener === "function") mq.addEventListener("change", onChange);
      else if (typeof mq.addListener === "function") mq.addListener(onChange);

      const rail = document.getElementById("sidebar-rail");
      const collapseBtn = document.getElementById("sidebar-collapse-btn");
      const backdrop = document.getElementById("sidebar-backdrop");
      const legalToggle = document.getElementById("legal-bar-toggle");

      if (rail) {
        rail.addEventListener("click", (e) => {
          e.stopPropagation();
          setSidebarExpanded(true);
          applyViewportSize(currentDiscAspect);
        });
      }
      if (collapseBtn) {
        collapseBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          setSidebarExpanded(false);
          applyViewportSize(currentDiscAspect);
        });
      }
      if (backdrop) {
        backdrop.addEventListener("click", () => {
          setSidebarExpanded(false);
          applyViewportSize(currentDiscAspect);
        });
      }
      if (legalToggle) {
        legalToggle.addEventListener("click", (e) => {
          e.stopPropagation();
          const bar = document.getElementById("legal-bar");
          if (!bar || bar.classList.contains("hidden")) return;
          setLegalCollapsed(!bar.classList.contains("is-collapsed"));
          applyViewportSize(currentDiscAspect);
        });
      }

      // Клик вне legal-бара — свернуть (только compact + развёрнутый legal)
      document.addEventListener("click", (e) => {
        if (!isCompactLayout()) return;
        const bar = document.getElementById("legal-bar");
        if (!bar || bar.classList.contains("hidden") || bar.classList.contains("is-collapsed")) {
          return;
        }
        if (bar.contains(e.target)) return;
        setLegalCollapsed(true);
        applyViewportSize(currentDiscAspect);
      });

      if (window.visualViewport) {
        const onVv = () => {
          updateUiScale();
          applyViewportSize(currentDiscAspect);
          if (webampInstance && document.getElementById("webamp-host")) {
            applyWebampScale();
          }
        };
        window.visualViewport.addEventListener("resize", onVv);
        window.visualViewport.addEventListener("scroll", onVv);
      }

      syncCompactLayout();
    }

    function isViewSeoPage() {
      // Страницы /view/.../ — отдельный HTML с SEO-текстом выпуска, не настоящая главная
      if (/\/view\//.test(window.location.pathname || "")) return true;
      if (document.querySelector(".seo-disc-article")) return true;
      return false;
    }

    function showWelcomeScreen() {
      // С /view/... нужен полный переход на index.html, иначе остаётся SEO-карточка выпуска
      if (isViewSeoPage()) {
        try {
          destroyPlayers();
        } catch (e) {}
        window.location.assign("/");
        return;
      }

      document.getElementById("welcome-screen").classList.remove("hidden");
      const updatesScreen = document.getElementById("updates-screen");
      if (updatesScreen) updatesScreen.classList.add("hidden");
      setLegalBarVisible(true);
      if (isCompactLayout()) {
        setLegalCollapsed(true);
        setSidebarExpanded(false);
      } else {
        setLegalCollapsed(false);
      }
      currentDiscAspect = 1600 / 1200;
      applyViewportSize(currentDiscAspect);
      resetVideoHolds(true);
      document.getElementById("disc-frame").src = "about:blank";

      const menu = document.getElementById("dropdown-menu");
      const selectBtn = document.getElementById("select-btn");
      if (menu) menu.classList.remove("show");
      if (selectBtn) selectBtn.classList.remove("active");

      document.getElementById("disc-title").innerText = "Выберите диск";
      document.getElementById("disc-note").innerText = "Нажмите кнопку «Выбрать выпуск» слева сверху, чтобы открыть нужную интерактивную оболочку.";

      document.getElementById("cover-img").src = DEFAULT_COVER;
      document.getElementById("disc-img").src = DEFAULT_DISC;
      document.getElementById("magazine-link").style.display = "none";
      document.getElementById("iso-link").style.display = "none";

      destroyPlayers();
      renderWelcomeUpdates();
      setDocumentMeta(null);
      try {
        window.__CDMAG_BOOT__ = null;
      } catch (e) {}
      window.history.pushState(null, "", "/");
    }

    const DEFAULT_DOC_TITLE = "CDmag — Архив дисковых оболочек";
    const DEFAULT_DOC_DESCRIPTION =
      "Онлайн-архив оцифрованных дисковых оболочек игровых журналов 90-х и 2000-х: Игромания, Game.EXE, Навигатор игрового мира, ЛКИ и другие. Запуск оригинальных оболочек в браузере.";

    function setDocumentMeta(disc) {
      const meta = document.getElementById("meta-description") ||
        document.querySelector('meta[name="description"]');
      if (!disc) {
        document.title = DEFAULT_DOC_TITLE;
        if (meta) meta.setAttribute("content", DEFAULT_DOC_DESCRIPTION);
        return;
      }
      const title = disc.title || formatUpdateLabel(disc);
      document.title = `${title} — CDmag`;
      if (meta) {
        const note = (disc.note || "").trim();
        const desc = note
          ? `${title}. ${note}`
          : `${title} — дисковая оболочка онлайн в архиве CDmag.`;
        meta.setAttribute("content", desc.slice(0, 300));
      }
    }

    function compareDiscsByAdded(a, b) {
      const da = a.added || "";
      const db = b.added || "";
      if (da !== db) return db.localeCompare(da); // новее сверху
      const ta = (a.magazine_title || a.magazine || "").toString();
      const tb = (b.magazine_title || b.magazine || "").toString();
      if (ta !== tb) return ta.localeCompare(tb, "ru");
      if (a.year !== b.year) return a.year - b.year;
      return String(a.issue).localeCompare(String(b.issue), "ru", { numeric: true });
    }

    function formatUpdateDate(iso) {
      if (!iso) return "";
      const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (!m) return String(iso);
      return `${m[3]}.${m[2]}.${m[1]}`;
    }

    function formatUpdateLabel(disc) {
      // «Разное»: диск без номера выпуска — показываем только название
      if (disc.magazine === "other") return `${disc.title || disc.issue_label || disc.issue} · ${disc.year}`;
      const title = disc.magazine_title || disc.magazine || "";
      return `${title} №${disc.issue} · ${disc.year}`;
    }

    function sortedDiscsByAdded() {
      return discsDatabase.slice().sort(compareDiscsByAdded);
    }

    function discPageHref(magazine, year, issue) {
      const mag = encodeURIComponent(String(magazine));
      const y = encodeURIComponent(String(year));
      const iss = encodeURIComponent(String(issue));
      return `/view/${mag}/${y}/${iss}/`;
    }

    /** @deprecated query; оставлен для совместимости */
    function discQueryHref(magazine, year, issue) {
      const q = new URLSearchParams({
        mag: String(magazine),
        year: String(year),
        issue: String(issue)
      });
      return `?${q.toString()}`;
    }

    function renderUpdatesInto(container, discs) {
      if (!container) return;
      container.innerHTML = discs.map((disc) => {
        const date = formatUpdateDate(disc.added);
        const label = formatUpdateLabel(disc);
        const mag = String(disc.magazine).replace(/"/g, "");
        const year = String(disc.year).replace(/"/g, "");
        const issue = String(disc.issue).replace(/"/g, "");
        const href = discPageHref(mag, year, issue);
        return `<a class="updates-item" href="${href}" data-mag="${mag}" data-year="${year}" data-issue="${issue}"><span class="updates-item-date">${date}</span>${label}</a>`;
      }).join("");
    }

    function renderWelcomeUpdates() {
      renderUpdatesInto(
        document.getElementById("welcome-updates-list"),
        sortedDiscsByAdded().slice(0, 5)
      );
    }

    function renderAllUpdates() {
      renderUpdatesInto(
        document.getElementById("all-updates-list"),
        sortedDiscsByAdded()
      );
    }

    function showAllUpdatesScreen() {
      renderAllUpdates();
      document.getElementById("welcome-screen").classList.add("hidden");
      document.getElementById("updates-screen").classList.remove("hidden");
      setLegalBarVisible(true);
      if (isCompactLayout()) {
        setLegalCollapsed(true);
        setSidebarExpanded(false);
      }
      resetVideoHolds(false);
      document.getElementById("disc-frame").src = "about:blank";
      destroyPlayers();
      applyViewportSize(currentDiscAspect);
    }

    function openDiscFromUpdate(magazine, year, issue) {
      state.selectedMagazine = magazine;
      state.selectedYear = parseInt(year, 10);
      state.selectedIssue = issue;
      renderMenuGrids();
      const menu = document.getElementById("dropdown-menu");
      const selectBtn = document.getElementById("select-btn");
      if (menu) menu.classList.remove("show");
      if (selectBtn) selectBtn.classList.remove("active");
      loadSelectedDisc();
      window.history.pushState(
        null,
        "",
        discPageHref(state.selectedMagazine, state.selectedYear, state.selectedIssue)
      );
    }

    function initUpdatesUI() {
      const welcomeList = document.getElementById("welcome-updates-list");
      const allList = document.getElementById("all-updates-list");
      const allBtn = document.getElementById("show-all-updates-btn");
      const backBtn = document.getElementById("updates-back-btn");

      const onListClick = (e) => {
        const link = e.target && e.target.closest ? e.target.closest("a.updates-item") : null;
        if (!link) return;
        // Обычный href оставляем для поисковиков; без перезагрузки страницы
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1) return;
        e.preventDefault();
        openDiscFromUpdate(link.dataset.mag, link.dataset.year, link.dataset.issue);
      };

      if (welcomeList) welcomeList.addEventListener("click", onListClick);
      if (allList) allList.addEventListener("click", onListClick);
      if (allBtn) allBtn.addEventListener("click", showAllUpdatesScreen);
      if (backBtn) backBtn.addEventListener("click", showWelcomeScreen);

      renderWelcomeUpdates();
    }

    function toggleIssueMenu(event) {
      if (event) event.stopPropagation();
      const menu = document.getElementById('dropdown-menu');
      const selectBtn = document.getElementById('select-btn');

      const isShowing = menu.classList.contains('show');
      if (isShowing) {
        menu.classList.remove('show');
        selectBtn.classList.remove('active');
      } else {
        renderMenuGrids();
        menu.classList.add('show');
        selectBtn.classList.add('active');
      }
    }

    function renderMenuGrids() {
      const magContainer = document.getElementById("magazines-grid");
      const yearsContainer = document.getElementById("years-grid");
      const issuesContainer = document.getElementById("issues-grid");

      if (!discsDatabase || discsDatabase.length === 0) {
        magContainer.innerHTML = '<span style="font-size:0.75rem; color:#f87171;">Файл discs.json не загружен.</span>';
        yearsContainer.innerHTML = '';
        issuesContainer.innerHTML = '';
        return;
      }

      if (!state.selectedMagazine) {
        state.selectedMagazine = discsDatabase[0].magazine;
      }

      const uniqueMags = [...new Set(discsDatabase.map(d => d.magazine))];
      magContainer.innerHTML = uniqueMags.map(magKey => {
        const item = discsDatabase.find(d => d.magazine === magKey);
        const isActive = magKey === state.selectedMagazine ? "active" : "";
        return `<button class="pill-btn ${isActive}" onclick="selectMagazine(event, '${magKey}')">${item.magazine_title}</button>`;
      }).join("");

      const currentMagDiscs = discsDatabase.filter(d => d.magazine === state.selectedMagazine);
      if (!state.selectedYear && currentMagDiscs.length > 0) {
        state.selectedYear = currentMagDiscs[0].year;
      }

      // «Разное»: строка «Год» скрыта, вместо «Выпуск» — «Диск»
      const isOther = state.selectedMagazine === "other";
      const yearsRow = yearsContainer.closest(".popover-row");
      if (yearsRow) yearsRow.style.display = isOther ? "none" : "";
      const issuesLabel = issuesContainer.closest(".popover-row")?.querySelector(".popover-label");
      if (issuesLabel) issuesLabel.textContent = isOther ? "Диск:" : "Выпуск:";

      const years = [...new Set(currentMagDiscs.map(d => d.year))].sort((a, b) => a - b);
      yearsContainer.innerHTML = years.map(y => {
        const isActive = y === state.selectedYear ? "active" : "";
        return `<button class="pill-btn ${isActive}" onclick="selectYear(event, ${y})">${y}</button>`;
      }).join("");

      const currentYearDiscs = currentMagDiscs.filter(d => d.year === state.selectedYear);
      if (!state.selectedIssue && currentYearDiscs.length > 0) {
        state.selectedIssue = currentYearDiscs[0].issue;
      }

      issuesContainer.innerHTML = currentYearDiscs.map(d => {
        const isActive = d.issue === state.selectedIssue ? "active" : "";
        const btnText = isOther ? (d.issue_label || d.title || d.issue) : `№ ${d.issue}`;
        return `<button class="pill-btn ${isActive}" onclick="selectIssue('${d.issue}')">${btnText}</button>`;
      }).join("");
    }

    function selectMagazine(event, magKey) {
      if (event) event.stopPropagation();
      state.selectedMagazine = magKey;
      
      const available = discsDatabase.filter(d => d.magazine === magKey);
      if (available.length > 0) {
        state.selectedYear = available[0].year;
        state.selectedIssue = available[0].issue;
      }
      renderMenuGrids();
    }

    function selectYear(event, year) {
      if (event) event.stopPropagation();
      state.selectedYear = year;
      
      const available = discsDatabase.filter(d => d.magazine === state.selectedMagazine && d.year === year);
      if (available.length > 0) state.selectedIssue = available[0].issue;
      renderMenuGrids();
    }

    function selectIssue(issue) {
      state.selectedIssue = issue;
      renderMenuGrids();
      
      document.getElementById('dropdown-menu').classList.remove('show');
      document.getElementById('select-btn').classList.remove('active');
      loadSelectedDisc();

      window.history.pushState(
        null,
        "",
        discPageHref(state.selectedMagazine, state.selectedYear, state.selectedIssue)
      );
    }

    function loadSelectedDisc() {
      const disc = discsDatabase.find(d => 
        d.magazine === state.selectedMagazine && 
        d.year === state.selectedYear && 
        d.issue === state.selectedIssue
      );

      if (!disc) return;

      setDocumentMeta(disc);

      if (typeof ym === "function") {
        const params = getCurrentDiscMetricParams();
        if (params) {
          ym(111827753, "reachGoal", "open_disc", params);
        } else {
          ym(111827753, "reachGoal", "open_disc");
        }
      }

      document.getElementById("welcome-screen").classList.add("hidden");
      const updatesScreen = document.getElementById("updates-screen");
      if (updatesScreen) updatesScreen.classList.add("hidden");
      setLegalBarVisible(false);
      if (isCompactLayout()) {
        setSidebarExpanded(false);
      }

      document.getElementById("disc-title").innerText = disc.title;
      document.getElementById("disc-note").innerText = disc.note || "Описание отсутствует.";

      if (disc.width && disc.height) {
        currentDiscAspect = disc.width / disc.height;
        applyViewportSize(currentDiscAspect);
      } else if (disc.aspect) {
        currentDiscAspect = Number(disc.aspect) || (4 / 3);
        applyViewportSize(currentDiscAspect);
      }

      resetVideoHolds(false);
      discReady = false;
      document.getElementById("disc-frame").src = rootAssetUrl(disc.path);

      const coverImg = document.getElementById("cover-img");
      coverImg.src =
        disc.cover_image && disc.cover_image.trim() !== ""
          ? rootAssetUrl(disc.cover_image)
          : DEFAULT_COVER;

      const magLink = document.getElementById("magazine-link");
      if (disc.magazine_url) {
        magLink.href = disc.magazine_url;
        magLink.style.display = "inline";
      } else {
        magLink.style.display = "none";
      }

      const discImg = document.getElementById("disc-img");
      discImg.src =
        disc.disc_image && disc.disc_image.trim() !== ""
          ? rootAssetUrl(disc.disc_image)
          : DEFAULT_DISC;

      const isoLink = document.getElementById("iso-link");
      if (disc.download_iso) {
        isoLink.href = disc.download_iso;
        isoLink.style.display = "inline";
      } else {
        isoLink.style.display = "none";
      }

      renderPlayer(disc);
    }

    function parseVkPlaylistRef(urlOrCode) {
      // Старые: audio_playlist-240437459_1
      // Новые:  music/playlist/-240437459_10_11deed3133699b9c62
      //         playlist/-240437459_10/hash  или ?access_hash=hash
      const s = String(urlOrCode || "").trim();
      if (!s) return null;

      let ownerId, playlistId, hash = "";

      let m = s.match(/(?:music\/)?playlist\/(-?\d+)_(\d+)(?:[_/]|%2F)([a-f0-9]+)/i);
      if (m) {
        ownerId = parseInt(m[1], 10);
        playlistId = parseInt(m[2], 10);
        hash = m[3] || "";
      } else {
        m = s.match(/audio_playlist\/?(-?\d+)_(\d+)(?:(?:[_/]|%2F)([a-f0-9]+))?/i);
        if (m) {
          ownerId = parseInt(m[1], 10);
          playlistId = parseInt(m[2], 10);
          hash = m[3] || "";
        } else {
          m = s.match(/(-?\d+)[_\s,](\d+)/);
          if (!m) return null;
          ownerId = parseInt(m[1], 10);
          playlistId = parseInt(m[2], 10);
        }
      }

      const hashQ = s.match(/[?&]access_hash=([a-f0-9]+)/i);
      if (hashQ) hash = hashQ[1];

      if (!Number.isFinite(ownerId) || !Number.isFinite(playlistId)) return null;
      return { ownerId, playlistId, hash: hash || "" };
    }

    function renderVkPlaylist(urlOrCode) {
      const playerDiv = document.getElementById("player-container");
      playerDiv.innerHTML = '<div id="vk_playlist_widget"></div>';

      if (!urlOrCode || !urlOrCode.trim()) return;

      const parsed = parseVkPlaylistRef(urlOrCode);
      if (!parsed) {
        playerDiv.innerHTML = `<div style="color:#9ca3af; font-size:11px; padding:10px;">Неверный формат плейлиста</div>`;
        return;
      }

      const { ownerId, playlistId, hash } = parsed;
      // width — единственная опция API; высота = по числу треков
      const width = Math.max(280, Math.floor(playerDiv.clientWidth || 320));

      const initWidget = () => {
        if (window.VK && window.VK.Widgets && window.VK.Widgets.Playlist) {
          // hash обязателен в API; для старых публичных ссылок часто достаточно ""
          window.VK.Widgets.Playlist(
            "vk_playlist_widget",
            ownerId,
            playlistId,
            hash || "",
            { width: width }
          );
        }
      };

      if (window.VK && window.VK.Widgets) {
        initWidget();
      } else {
        setTimeout(initWidget, 200);
      }
    }

    window.addEventListener('popstate', () => {
      initApp();
    });

    function openImageModal(imgSrc) {
      if (!imgSrc || imgSrc.includes('cover-default.webp') || imgSrc.includes('disc-default.webp')) return;
      const modal = document.getElementById('image-modal');
      const modalImg = document.getElementById('image-modal-img');
      modalImg.src = imgSrc;
      modal.style.display = 'flex';
    }

    function closeImageModal(event) {
      if (event.target.id === 'image-modal' || event.target.classList.contains('image-modal-close')) {
        document.getElementById('image-modal').style.display = 'none';
      }
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const modal = document.getElementById('image-modal');
        if (modal) modal.style.display = 'none';
      }
    });

    function destroyPlayers() {
      if (webampInstance) {
        try { webampInstance.dispose(); } catch(e) {}
        webampInstance = null;
      }
      if (contextMenuObserver) {
        try { contextMenuObserver.disconnect(); } catch(e) {}
        contextMenuObserver = null;
      }
      if (marqueeObserver) {
        try { marqueeObserver.disconnect(); } catch(e) {}
        marqueeObserver = null;
      }
      const ctx = document.getElementById("webamp-context-menu");
      if (ctx) {
        try { ctx.remove(); } catch(e) {}
      }
      const orphan = document.getElementById("webamp");
      if (orphan) {
        try { orphan.remove(); } catch(e) {}
      }
      const container = document.getElementById("player-container");
      if (container) {
        container.innerHTML = "";
        container.style.removeProperty('--webamp-scale');
        container.style.removeProperty('--webamp-host-height');
      }
    }

    function switchPlayer(playerType) {
      activePlayer = playerType;
      updateToggleButtons();
      
      const disc = discsDatabase.find(d => 
        d.magazine === state.selectedMagazine && 
        d.year === state.selectedYear && 
        d.issue === state.selectedIssue
      );
      if (disc) renderPlayer(disc);
    }

    function updateToggleButtons() {
      document.getElementById('toggle-webamp').classList.toggle('active', activePlayer === 'webamp');
      document.getElementById('toggle-vk').classList.toggle('active', activePlayer === 'vk');
    }

    function renderPlayer(disc) {
      destroyPlayers();
      updateToggleButtons();

      if (activePlayer === 'webamp') {
        renderWebampPlaylist(disc ? disc.webamp_tracks : null);
      } else {
        renderVkPlaylist(disc ? disc.vk_playlist_url : null);
      }
    }

    function getWebampLayoutMetrics() {
      const container = document.getElementById("player-container");
      if (!container) {
        return {
          scale: 1, playlistHeightPx: 116, extraHeight: 0,
          hostHeight: 246, eqShade: true, eqHeight: 14, playlistTop: 130
        };
      }

      const w = container.clientWidth || 275;
      const h = Math.max(container.clientHeight || 0, 180);

      // Эквалайзер по умолчанию свёрнут (shade) — редко нужен
      const eqShade = true;
      const eqHeight = 14;
      const mainHeight = 116;
      const headerBlock = mainHeight + eqHeight; // 130
      const playlistTop = headerBlock;
      const minPlaylist = 116;
      const minNativeTotal = headerBlock + minPlaylist; // 246

      // Нативная ширина 275px; вниз — всегда, вверх — умеренно на больших экранах
      const scaleByWidth = w / 275;
      const scaleByHeight = h / minNativeTotal;
      const maxScale = isCompactLayout() ? 1 : Math.min(1.4, Math.max(1, getUiScale() * 1.05));
      const scale = Math.max(0.35, Math.min(maxScale, scaleByWidth, scaleByHeight));

      // Плейлист: тянем вниз, но с потолком (~6 видимых строк как на 1080p)
      const availableNative = Math.floor(h / scale);
      const roomForPlaylist = Math.max(minPlaylist, availableNative - headerBlock);
      const maxExtraHeight = isCompactLayout() ? 99 : 5; // 116 + 5*29 ≈ эталон
      const extraHeight = Math.min(
        maxExtraHeight,
        Math.max(0, Math.floor((roomForPlaylist - minPlaylist) / 29))
      );
      const playlistHeightPx = minPlaylist + 29 * extraHeight;
      const hostHeight = headerBlock + playlistHeightPx;

      return { scale, playlistHeightPx, extraHeight, hostHeight, eqShade, eqHeight, playlistTop };
    }

    function applyWebampScale() {
      const container = document.getElementById("player-container");
      const host = document.getElementById("webamp-host");
      if (!container || !host) return;

      const { scale, hostHeight, extraHeight, eqShade, playlistTop } = getWebampLayoutMetrics();
      container.style.setProperty("--webamp-scale", scale);
      container.style.setProperty("--webamp-host-height", hostHeight + "px");
      host.style.transform = `scale(${scale})`;
      host.style.height = hostHeight + "px";

      if (webampInstance && webampInstance.store) {
        try {
          const state = webampInstance.store.getState();
          const eqWin = state.windows && state.windows.genWindows
            ? state.windows.genWindows.equalizer
            : (state.genWindows && state.genWindows.equalizer);
          const currentlyShaded = !!(eqWin && eqWin.shade);

          // Синхронизируем shade эквалайзера с желаемым состоянием
          if (currentlyShaded !== eqShade) {
            webampInstance.store.dispatch({
              type: "TOGGLE_WINDOW_SHADE_MODE",
              windowId: "equalizer"
            });
          }

          // Позиция плейлиста (под main + eq/shade)
          webampInstance.store.dispatch({
            type: "UPDATE_WINDOW_POSITIONS",
            positions: {
              main: { x: 0, y: 0 },
              equalizer: { x: 0, y: 116 },
              playlist: { x: 0, y: playlistTop }
            }
          });

          webampInstance.store.dispatch({
            type: "WINDOW_SIZE_CHANGED",
            windowId: "playlist",
            size: [0, extraHeight]
          });
        } catch (e) {
          console.warn("Webamp layout update:", e);
        }
      }
    }

    function renderWebampPlaylist(tracks) {
      const container = document.getElementById("player-container");

      if (!tracks || tracks.length === 0) {
        container.innerHTML = '<div style="color:var(--text-muted); font-size:0.75rem; padding:10px;">Саундтрек Webamp не добавлен.</div>';
        return;
      }

      if (!window.Webamp) {
        container.innerHTML = '<div style="color:var(--text-muted); font-size:0.75rem; padding:10px;">Ошибка загрузки библиотеки Webamp.</div>';
        return;
      }

      const formattedTracks = tracks.map(t => ({
        metaData: t.metaData,
        url: t.url.startsWith('http') ? t.url : MEDIA_BASE + t.url,
        duration: t.duration
      }));

      resumeAfterVideo = false;
      autostartDeferred = false;
      autoplayInFlight = false;
      clearTimeout(autostartTimer);
      container.innerHTML = "";
      const host = document.createElement("div");
      host.id = "webamp-host";
      container.appendChild(host);
      container.style.position = "relative";

      const { scale, extraHeight, hostHeight, eqShade, playlistTop } = getWebampLayoutMetrics();
      container.style.setProperty("--webamp-scale", scale);
      container.style.setProperty("--webamp-host-height", hostHeight + "px");
      host.style.transform = `scale(${scale})`;
      host.style.height = hostHeight + "px";

      // Без initialTracks: иначе Webamp сразу делает BUFFER_TRACK → HTTP-запрос,
      // а при 404 шлёт ended и листает весь плейлист, дергая сервер по очереди.
      //
      // Кастомные middleware идут ПОСЛЕ media-слоя, поэтому подменить PLAY нельзя.
      // После PLAY, если трек не выбран — дополнительно диспатчим PLAY_TRACK.
      const playFirstTrackMiddleware = store => next => action => {
        const result = next(action);
        if (action && action.type === "PLAY") {
          try {
            const state = store.getState();
            const pl = state.playlist || {};
            if (pl.currentTrack == null && Array.isArray(pl.trackOrder) && pl.trackOrder.length > 0) {
              store.dispatch({ type: "PLAY_TRACK", id: pl.trackOrder[0] });
            }
          } catch (e) {}
        }
        return result;
      };

      webampInstance = new window.Webamp({
        __customMiddlewares: [playFirstTrackMiddleware],
        windowLayout: {
          main: {
            position: { top: 0, left: 0 }
          },
          equalizer: {
            position: { top: 116, left: 0 },
            shadeMode: eqShade
          },
          playlist: {
            position: { top: playlistTop, left: 0 },
            size: { extraHeight: extraHeight, extraWidth: 0 }
          }
        }
      });

      bindWebampPlayMusicTracking(webampInstance);

      webampInstance.renderInto(host).then(() => {
        applyWebampScale();
        requestAnimationFrame(applyWebampScale);
        setTimeout(applyWebampScale, 50);
        setTimeout(applyWebampScale, 200);

        // PLAY-режим: один запрос + воспроизведение первого трека.
        // NONE-режим (или идёт VK-видео): только список, без сетевых запросов.
        try {
          loadWebampTracks(formattedTracks);
        } catch (e) {
          console.warn("Webamp tracks:", e);
        }

        // Громкость после треков: иначе дефолт Webamp (~78%) перебивает наш 20%
        applyWebampVolume(webampInstance);
        setTimeout(() => applyWebampVolume(webampInstance), 50);
        setTimeout(() => applyWebampVolume(webampInstance), 200);
        bindWebampVolumeTracking(webampInstance);

        // Fallback: перехват клика по Play, если трек ещё не выбран
        bindPlayStartsFirstTrack(host);

        // Контекстное меню Presets выносим в body, иначе overflow/transform его режут
        ensureContextMenuEscapes();
        // Кириллица в бегущей строке
        ensureMarqueeUnicodeFix();
        setTimeout(fixMarqueeUnicode, 100);
        setTimeout(fixMarqueeUnicode, 500);
      }).catch(err => {
        console.error("Webamp renderInto failed:", err);
        webampInstance.renderWhenReady(host).then(() => {
          applyWebampScale();
          try {
            loadWebampTracks(formattedTracks);
          } catch (e) {}
          applyWebampVolume(webampInstance);
          setTimeout(() => applyWebampVolume(webampInstance), 50);
          bindWebampVolumeTracking(webampInstance);
          bindPlayStartsFirstTrack(host);
          ensureMarqueeUnicodeFix();
        });
      });
    }

    // Клик по Play / кнопке play в плейлисте без выбранного трека → первый трек
    function bindPlayStartsFirstTrack(root) {
      if (!root || root._cdmagPlayBound) return;
      root._cdmagPlayBound = true;

      root.addEventListener("click", (e) => {
        const btn = e.target && e.target.closest
          ? e.target.closest("#play, .playlist-play-button")
          : null;
        if (!btn || !webampInstance || !webampInstance.store) return;

        try {
          const state = webampInstance.store.getState();
          const pl = state.playlist || {};
          if (pl.currentTrack != null) return;
          if (!Array.isArray(pl.trackOrder) || pl.trackOrder.length === 0) return;

          e.preventDefault();
          e.stopPropagation();
          webampInstance.store.dispatch({ type: "PLAY_TRACK", id: pl.trackOrder[0] });
        } catch (err) {}
      }, true);
    }

    // Следим за появлением #webamp-context-menu и поднимаем его в document.body
    let contextMenuObserver = null;
    function ensureContextMenuEscapes() {
      if (contextMenuObserver) return;
      contextMenuObserver = new MutationObserver(() => {
        const menu = document.getElementById("webamp-context-menu");
        if (!menu) return;
        if (menu.parentElement === document.body) return;

        // Сохраняем экранные координаты до переноса
        const rect = menu.getBoundingClientRect();
        document.body.appendChild(menu);
        menu.style.position = "fixed";
        menu.style.top = rect.top + "px";
        menu.style.left = rect.left + "px";
        menu.style.right = "auto";
        menu.style.bottom = "auto";
        menu.style.transform = "none";
        menu.style.zIndex = "100000";
      });
      contextMenuObserver.observe(document.body, { childList: true, subtree: true });
    }

    // Бегущая строка: помечаем non-ASCII символы (кириллица и др.)
    let marqueeObserver = null;
    function fixMarqueeUnicode() {
      const marquee = document.querySelector("#webamp #marquee");
      if (!marquee) return;
      marquee.querySelectorAll(".character").forEach(el => {
        const ch = el.textContent || "";
        // Всё, что вне базовой латиницы/цифр скина TEXT.BMP
        if (ch && /[^\x00-\x7F]/.test(ch)) {
          el.classList.add("cdmag-unicode");
        } else {
          el.classList.remove("cdmag-unicode");
        }
      });
    }

    function ensureMarqueeUnicodeFix() {
      fixMarqueeUnicode();
      if (marqueeObserver) return;
      const root = document.getElementById("webamp-host") || document.body;
      marqueeObserver = new MutationObserver(() => {
        fixMarqueeUnicode();
      });
      marqueeObserver.observe(root, { childList: true, subtree: true, characterData: true });
    }

    window.addEventListener("resize", () => {
      updateUiScale();
      applyViewportSize(currentDiscAspect);
      if (webampInstance && document.getElementById("webamp-host")) {
        applyWebampScale();
      }
    });

    // --- Подгонка viewport под пропорции оболочки ---

    function getVisibleLayoutSize() {
      // На мобильных/планшетах 100vh часто больше видимой области (адресная строка).
      // Берём минимум из inner* и visualViewport.
      let w = window.innerWidth || document.documentElement.clientWidth || 320;
      let h = window.innerHeight || document.documentElement.clientHeight || 480;
      const vv = window.visualViewport;
      if (vv && vv.width && vv.height) {
        w = Math.min(w, vv.width);
        h = Math.min(h, vv.height);
      }
      return { w: Math.round(w), h: Math.round(h) };
    }

    function applyViewportSize(aspect) {
      // Вписать правый блок целиком в видимую область (без обрезки сверху/снизу).
      const a = aspect && aspect > 0.3 && aspect < 5 ? aspect : 4 / 3;
      currentDiscAspect = a;

      const { w: winW, h: winH } = getVisibleLayoutSize();
      const compact = isCompactLayout();
      // В compact — rail; иначе ширина сайдбара с учётом --ui-scale
      const sidebarReserve = compact ? 48 : Math.round(360 * getUiScale());
      // Небольшой запас под округление и UI браузера на планшетах
      const pad = compact ? 8 : 0;
      const maxW = Math.max(160, winW - sidebarReserve - pad);
      const maxH = Math.max(120, winH - pad);

      let h = maxH;
      let w = h * a;
      if (w > maxW) {
        w = maxW;
        h = w / a;
      }
      if (h > maxH) {
        h = maxH;
        w = Math.min(maxW, h * a);
      }

      const vp = document.querySelector(".viewport");
      if (!vp) return;
      vp.style.width = Math.round(w) + "px";
      vp.style.height = Math.round(h) + "px";
    }

    function extractBgUrls(styleBg) {
      if (!styleBg || styleBg === "none") return [];
      const urls = [];
      const re = /url\(\s*["']?([^"')]+)["']?\s*\)/gi;
      let m;
      while ((m = re.exec(styleBg))) urls.push(m[1]);
      return urls;
    }

    function naturalAspectFromUrl(url, baseHref) {
      return new Promise((resolve) => {
        try {
          const abs = new URL(url, baseHref).href;
          const img = new Image();
          img.onload = () => {
            if (img.naturalWidth > 0 && img.naturalHeight > 0) {
              resolve({ w: img.naturalWidth, h: img.naturalHeight });
            } else resolve(null);
          };
          img.onerror = () => resolve(null);
          img.src = abs;
        } catch (e) {
          resolve(null);
        }
      });
    }

    async function detectAspectFromDoc(doc) {
      if (!doc || !doc.defaultView) return null;
      const base = doc.baseURI || doc.location?.href;
      const candidates = [];

      // Фоновые картинки у html/body и крупных контейнеров
      const els = [doc.documentElement, doc.body, ...Array.from(doc.querySelectorAll("body > *"))].filter(Boolean);
      for (const el of els) {
        try {
          const bg = doc.defaultView.getComputedStyle(el).backgroundImage;
          for (const u of extractBgUrls(bg)) candidates.push(u);
        } catch (e) {}
      }

      // Крупные <img>
      doc.querySelectorAll("img").forEach((img) => {
        if (img.src) candidates.push(img.src);
      });

      let best = null;
      for (const u of candidates) {
        const dim = await naturalAspectFromUrl(u, base);
        if (!dim) continue;
        // Берём самую крупную «подложку» (отсекаем иконки)
        if (dim.w < 400 || dim.h < 300) continue;
        if (!best || dim.w * dim.h > best.w * best.h) best = dim;
      }
      if (best) return best.w / best.h;

      // Фиксированные размеры корневого блока в px
      for (const el of els) {
        try {
          const st = doc.defaultView.getComputedStyle(el);
          const w = parseFloat(st.width);
          const h = parseFloat(st.height);
          if (w >= 640 && h >= 480) {
            const ratio = w / h;
            if (ratio > 0.5 && ratio < 3) return ratio;
          }
        } catch (e) {}
      }
      return null;
    }

    function getCurrentDisc() {
      return discsDatabase.find(
        (d) =>
          d.magazine === state.selectedMagazine &&
          d.year === state.selectedYear &&
          d.issue === state.selectedIssue
      ) || null;
    }

    function getCurrentDiscMetricParams() {
      const disc = getCurrentDisc();
      if (!disc) return null;

      return {
        disc: `${disc.magazine}_${disc.year}_${disc.issue}`
      };
    }

    function reachPlayMusicGoal() {
      if (typeof ym !== "function") return;
      try {
        const params = getCurrentDiscMetricParams();
        if (params) {
          ym(111827753, "reachGoal", "play_music", params);
        } else {
          ym(111827753, "reachGoal", "play_music");
        }
      } catch (e) {}
    }

    // play_music: факт статуса PLAYING в store Webamp, а не Redux PLAY/PLAY_TRACK
    function bindWebampPlayMusicTracking(webamp) {
      if (!webamp || !webamp.store || webamp._cdmagPlayMusicBound) return;
      webamp._cdmagPlayMusicBound = true;

      let lastEmittedTrackId = null;

      webamp.store.subscribe(() => {
        try {
          const status =
            (typeof webamp.getMediaStatus === "function" && webamp.getMediaStatus()) ||
            (typeof webamp.getPlayerMediaStatus === "function" && webamp.getPlayerMediaStatus());
          const state = webamp.store.getState();
          const pl = state.playlist || {};
          const trackId = pl.currentTrack;
          const isPlaying = status === "PLAYING";

          if (isPlaying && trackId != null) {
            if (lastEmittedTrackId !== trackId) {
              lastEmittedTrackId = trackId;
              reachPlayMusicGoal();
            }
          } else {
            lastEmittedTrackId = null;
          }
        } catch (e) {}
      });
    }

    function initMetrikaContentGoals() {
      const magLink = document.getElementById("magazine-link");
      if (magLink) {
        magLink.addEventListener("click", () => {
          if (typeof ym !== "function") return;
          try {
            const params = getCurrentDiscMetricParams();
            if (params) {
              ym(111827753, "reachGoal", "read_magazine", params);
            } else {
              ym(111827753, "reachGoal", "read_magazine");
            }
          } catch (e) {}
        });
      }

      const isoLink = document.getElementById("iso-link");
      if (isoLink) {
        isoLink.addEventListener("click", () => {
          if (typeof ym !== "function") return;
          try {
            const params = getCurrentDiscMetricParams();
            if (params) {
              ym(111827753, "reachGoal", "download_iso", params);
            } else {
              ym(111827753, "reachGoal", "download_iso");
            }
          } catch (e) {}
        });
      }

      const donateLink = document.querySelector(".sidebar-donate a");
      if (donateLink) {
        donateLink.addEventListener("click", () => {
          if (typeof ym !== "function") return;
          try {
            ym(111827753, "reachGoal", "donate_click");
          } catch (e) {}
        });
      }
    }

    function initDiscViewportFit() {
      const frame = document.getElementById("disc-frame");
      if (!frame || frame._cdmagFitBound) return;
      frame._cdmagFitBound = true;

      frame.addEventListener("load", async () => {
        if (!frame.src || frame.src === "about:blank" || frame.src.endsWith("about:blank")) {
          applyViewportSize(4 / 3);
          return;
        }

        const disc = getCurrentDisc();
        if (disc && disc.width && disc.height) {
          applyViewportSize(disc.width / disc.height);
          return;
        }
        if (disc && disc.aspect) {
          applyViewportSize(Number(disc.aspect) || 4 / 3);
          return;
        }

        try {
          const doc = frame.contentDocument;
          if (!doc) {
            applyViewportSize(currentDiscAspect || 4 / 3);
            return;
          }
          // Дать оболочке чуть времени отрисовать фоны
          await new Promise((r) => setTimeout(r, 50));
          const detected = await detectAspectFromDoc(doc);
          applyViewportSize(detected || currentDiscAspect || 4 / 3);
        } catch (e) {
          applyViewportSize(currentDiscAspect || 4 / 3);
        }
      });

      applyViewportSize(currentDiscAspect);
    }
