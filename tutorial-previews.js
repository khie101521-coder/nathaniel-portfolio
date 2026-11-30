(() => {
  'use strict';
  const section = document.getElementById('pixar-3d-tutorial');
  if (!section || !('HTMLVideoElement' in window)) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = Boolean(navigator.connection?.saveData);
  const dialog = document.getElementById('portfolio-video-dialog');
  const controllers = [];
  let returnPosition = null;

  section.querySelectorAll('.nw-tutorial-player[data-preview-src]').forEach(player => {
    const panel = player.closest('[role="tabpanel"]');
    const fullSource = player.querySelector('source')?.getAttribute('src');
    if (!panel || !fullSource || !player.poster) return;
    const title = player.dataset.previewTitle;
    const wrap = document.createElement('div');
    wrap.className = 'nw-tutorial-preview-wrap';
    const link = document.createElement('a');
    link.className = 'nw-tutorial-preview-link';
    link.href = fullSource;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.dataset.video = fullSource;
    link.dataset.title = title;
    link.setAttribute('aria-label', `Watch ${title} with sound`);
    const poster = document.createElement('img');
    poster.src = player.poster;
    poster.alt = '';
    poster.width = player.width;
    poster.height = player.height;
    const preview = document.createElement('video');
    preview.className = 'nw-tutorial-motion';
    preview.muted = true;
    preview.defaultMuted = true;
    preview.loop = true;
    preview.playsInline = true;
    preview.preload = 'none';
    preview.tabIndex = -1;
    preview.setAttribute('muted', '');
    preview.setAttribute('playsinline', '');
    preview.setAttribute('aria-hidden', 'true');
    preview.poster = player.poster;
    const hint = document.createElement('span');
    hint.className = 'nw-tutorial-preview-hint';
    hint.textContent = 'WATCH WITH SOUND ↗';
    hint.setAttribute('aria-hidden', 'true');
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'nw-tutorial-preview-control';
    control.textContent = 'Play preview';
    link.append(poster, preview, hint);
    wrap.append(link, control);

    let inView = false;
    let requested = false;
    let failed = false;
    let pausedByUser = false;
    let motionOverride = false;
    let blocked = false;
    let version = 0;
    let pending = null;
    const eligible = () => inView && !panel.hidden && !document.hidden && !dialog?.open;
    const shouldPlay = () => eligible() && !failed && !blocked && !pausedByUser
      && (motionOverride || (!reduced.matches && !saveData));
    const updateControl = () => {
      const action = pending || !preview.paused ? 'Pause preview' : 'Play preview';
      control.textContent = action;
      control.setAttribute('aria-label', `${action}: ${title}`);
    };
    const stop = () => {
      version += 1;
      pending = null;
      preview.pause();
      updateControl();
    };
    const sync = () => {
      if (!shouldPlay()) { stop(); return; }
      if (!requested) {
        requested = true;
        preview.preload = 'metadata';
        preview.src = player.dataset.previewSrc;
        preview.load();
      }
      if (pending || !preview.paused) return;
      const requestVersion = ++version;
      const playback = preview.play();
      pending = playback;
      updateControl();
      playback.then(() => {
        if (requestVersion !== version) return;
        if (!shouldPlay()) stop();
        updateControl();
      }).catch(error => {
        if (requestVersion !== version || error.name === 'AbortError') return;
        blocked = true;
        updateControl();
      }).finally(() => {
        if (pending === playback) {
          pending = null;
          updateControl();
        }
      });
    };
    preview.addEventListener('playing', () => {
      if (!shouldPlay()) { stop(); return; }
      link.classList.add('nw-is-playing');
      updateControl();
    });
    preview.addEventListener('pause', updateControl);
    preview.addEventListener('error', () => {
      failed = true;
      stop();
      link.classList.remove('nw-is-playing');
      control.hidden = true;
    });
    control.addEventListener('click', () => {
      if (!preview.paused || pending) pausedByUser = true;
      else { pausedByUser = false; blocked = false; motionOverride = true; }
      sync();
    });
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
        || typeof window.openPortfolioVideo !== 'function' || !dialog?.showModal) return;
      event.preventDefault();
      stop();
      returnPosition = {left: window.scrollX, top: window.scrollY};
      dialog.classList.add('nw-tutorial-landscape');
      const fullPlayer = dialog.querySelector('video');
      if (fullPlayer) {
        fullPlayer.muted = false;
        if (fullPlayer.volume === 0) fullPlayer.volume = 1;
      }
      window.openPortfolioVideo(link);
    });
    player.before(wrap);
    player.hidden = true;
    player.preload = 'none';
    updateControl();
    const controller = {sync, motionChanged: () => { motionOverride = false; sync(); }};
    controllers.push(controller);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio >= .35;
        sync();
      }, {threshold: [0, .35]}).observe(wrap);
    } else {
      inView = true;
      sync();
    }
  });

  const syncAll = () => controllers.forEach(controller => controller.sync());
  section.addEventListener('nw:tutorial-change', syncAll);
  document.addEventListener('visibilitychange', syncAll);
  reduced.addEventListener?.('change', () => controllers.forEach(controller => controller.motionChanged()));
  dialog?.addEventListener('toggle', syncAll);
  dialog?.addEventListener('close', () => {
    dialog.classList.remove('nw-tutorial-landscape');
    const position = returnPosition;
    returnPosition = null;
    if (position) {
      requestAnimationFrame(() => {
        window.scrollTo({...position, behavior: 'instant'});
        syncAll();
      });
    } else syncAll();
  });
})();
