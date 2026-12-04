// Runs at document_start. The whole job is: keep one <style> tag in sync with
// your settings. No observers, no timers, no per-element work.
(() => {
  const B = globalThis.BLINDERS;
  const ext = globalThis.browser ?? globalThis.chrome;
  const CACHE = 'blinders:settings';

  let state = { ...B.DEFAULTS };
  // localStorage is synchronous, so the cached copy lets styles land before
  // the first paint. Extension storage catches up a moment later.
  try {
    Object.assign(state, JSON.parse(localStorage.getItem(CACHE)) || {});
  } catch (_) {}

  const style = document.createElement('style');
  style.id = 'blinders-style';

  function redirectShorts() {
    if (!state.enabled || !state.redirectShorts) return;
    const m = location.pathname.match(/^\/shorts\/([\w-]+)/);
    if (m) location.replace('/watch?v=' + m[1]);
  }

  // Theater mode by default. The cookie is YouTube's own preference, so most
  // loads start wide with no work. The button click is the backup, checked a
  // few times per navigation and then left alone, so you can still shrink a
  // video by hand.
  let theaterTimer = null;
  function theater() {
    clearInterval(theaterTimer);
    if (!state.enabled || !state.theaterDefault) return;
    if (!/(^|; )wide=1/.test(document.cookie)) {
      document.cookie = 'wide=1; domain=.youtube.com; path=/; max-age=31536000';
    }
    if (location.pathname !== '/watch') return;
    let tries = 0;
    let seen = 0;
    theaterTimer = setInterval(() => {
      const flexy = document.querySelector('ytd-watch-flexy');
      const button = document.querySelector('.ytp-size-button');
      if (flexy && button) {
        const wide = flexy.hasAttribute('theater') || flexy.hasAttribute('fullscreen');
        // Wait for two looks in a row so a page that's about to go wide on
        // its own doesn't get toggled back.
        if (wide || ++seen >= 2) {
          if (!wide) button.click();
          clearInterval(theaterTimer);
        }
      } else if (++tries > 40) {
        clearInterval(theaterTimer);
      }
    }, 250);
  }

  function apply() {
    const css = B.buildCSS(state);
    if (style.textContent !== css) style.textContent = css;
    if (!style.isConnected) document.documentElement.appendChild(style);
    redirectShorts();
    theater();
    if (state.enabled && state.watchTimer) startTimer();
    else stopTimer();
  }

  // Time wasted today. One timer, one querySelector per second, and a write
  // to storage every few seconds while a video is playing. The day rolls over
  // at 6am so a late night counts against the day you started it.
  const LOG = 'watchLog';
  let log = {}; // { 'YYYY-MM-DD': seconds }, one entry per 6am-to-6am day
  let pending = 0;
  let lastTick = 0;
  let wasPlaying = false;
  let ticker = null;
  let badge = null;
  let badgeTheme = null;

  const pad = (n) => String(n).padStart(2, '0');
  const fmtDay = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  // Shift the clock back six hours so "today" starts at 6am.
  const shifted = () => new Date(Date.now() - 6 * 3600 * 1000);
  const dayKey = () => fmtDay(shifted());
  function weekStartKey() {
    const d = shifted();
    d.setDate(d.getDate() - ((d.getDay() - (Number(state.weekResetDay) || 0) + 7) % 7));
    return fmtDay(d);
  }
  const clock = (sec) => {
    const t = Math.floor(sec);
    return Math.floor(t / 3600) + ':' + pad(Math.floor(t / 60) % 60) + ':' + pad(t % 60);
  };

  function render() {
    if (!badge) return;
    let text = 'Wasted: ' + clock((log[dayKey()] || 0) + pending);
    if (state.showWeekly) {
      const start = weekStartKey();
      let week = pending;
      for (const k in log) if (k >= start) week += log[k];
      text += '   Week: ' + clock(week);
    }
    if (badge.textContent !== text) badge.textContent = text;
    if (!badge.isConnected) {
      // Sits inside the header, just left of the search box. If YouTube
      // rebuilds the header, the next tick puts it back.
      const center = document.querySelector('ytd-masthead #center');
      if (center) center.insertBefore(badge, center.firstChild);
      badgeTheme = null;
    }
    // Borrow the color of the "Search" placeholder so the counter reads the
    // same in light and dark mode. Only redone when the theme flips.
    const theme = document.documentElement.hasAttribute('dark') ? 'dark' : 'light';
    if (badge.isConnected && theme !== badgeTheme) {
      badgeTheme = theme;
      let color = theme === 'dark' ? '#aaa' : '#606060';
      const input = document.querySelector('ytd-masthead input[name="search_query"], ytd-masthead input');
      if (input) {
        const ph = getComputedStyle(input, '::placeholder');
        if (ph.color) color = ph.color;
        badge.style.fontFamily = getComputedStyle(input).fontFamily;
      }
      badge.style.color = color;
    }
  }

  // The log lives in the page's localStorage first, because that write is
  // synchronous: it survives a refresh mid-video and tabs can't race each
  // other. Extension storage keeps a second copy in case the site data is
  // cleared.
  const LOG_CACHE = 'blinders:watchLog';
  function readLocal() {
    try {
      return JSON.parse(localStorage.getItem(LOG_CACHE)) || {};
    } catch (_) {
      return {};
    }
  }
  function writeLocal() {
    try {
      localStorage.setItem(LOG_CACHE, JSON.stringify(log));
    } catch (_) {}
  }
  // Counts only go up within a day, so the larger number is the newer one.
  function merge(other) {
    let changed = false;
    for (const k in other || {}) {
      if (typeof other[k] === 'number' && other[k] > (log[k] || 0)) {
        log[k] = other[k];
        changed = true;
      }
    }
    return changed;
  }

  function flush() {
    const add = pending;
    if (!add) return;
    pending = 0;
    const today = dayKey();
    log = readLocal();
    log[today] = (log[today] || 0) + add;
    // A week of history is all the weekly total ever needs.
    const cutoff = shifted();
    cutoff.setDate(cutoff.getDate() - 8);
    const oldest = fmtDay(cutoff);
    for (const k in log) if (k < oldest) delete log[k];
    writeLocal();
    try {
      Promise.resolve(ext.storage.local.set({ [LOG]: log })).catch(() => {});
    } catch (_) {}
  }

  function tick() {
    const now = Date.now();
    const v = document.querySelector('video.html5-main-video') || document.querySelector('video');
    const playing = !!v && !v.paused && !v.ended && v.readyState > 2;
    // Background tabs get their timers slowed down, so count real elapsed
    // time instead of ticks. The cap keeps a slept laptop from counting.
    if (playing && wasPlaying) pending += Math.min((now - lastTick) / 1000, 90);
    wasPlaying = playing;
    lastTick = now;
    if (pending >= 5 || (!playing && pending)) flush();
    render();
  }

  function startTimer() {
    if (ticker) return render();
    badge = document.createElement('div');
    badge.id = 'blinders-timer';
    badge.style.cssText =
      'flex:none;align-self:center;margin-right:16px;white-space:pre;pointer-events:none;' +
      'font:500 20px Roboto,Arial,sans-serif;font-variant-numeric:tabular-nums';
    lastTick = Date.now();
    wasPlaying = false;
    log = readLocal();
    ext.storage.local.get(LOG).then((r) => {
      if (merge(r[LOG])) writeLocal();
      render();
    });
    ticker = setInterval(tick, 1000);
    render();
  }

  function stopTimer() {
    if (!ticker) return;
    clearInterval(ticker);
    ticker = null;
    flush();
    badge.remove();
    badge = null;
  }

  addEventListener('pagehide', flush);
  // Another YouTube tab wrote a new total.
  addEventListener('storage', (e) => {
    if (e.key === LOG_CACHE && ticker) {
      merge(readLocal());
      render();
    }
  });

  function adopt(stored) {
    state = { ...B.DEFAULTS, ...(stored || {}) };
    try {
      localStorage.setItem(CACHE, JSON.stringify(state));
    } catch (_) {}
    apply();
  }

  apply();

  ext.storage.local.get(B.STORAGE_KEY).then((r) => adopt(r[B.STORAGE_KEY]));
  ext.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes[B.STORAGE_KEY]) adopt(changes[B.STORAGE_KEY].newValue);
    if (changes[LOG] && merge(changes[LOG].newValue)) render();
  });

  // YouTube is a single-page app, so catch in-app navigation to Shorts too.
  document.addEventListener('yt-navigate-start', redirectShorts, true);
  document.addEventListener('yt-navigate-finish', redirectShorts, true);
  document.addEventListener('yt-navigate-finish', theater, true);
})();
