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

  function apply() {
    const css = B.buildCSS(state);
    if (style.textContent !== css) style.textContent = css;
    if (!style.isConnected) document.documentElement.appendChild(style);
    redirectShorts();
  }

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
    if (area === 'local' && changes[B.STORAGE_KEY]) adopt(changes[B.STORAGE_KEY].newValue);
  });

  // YouTube is a single-page app, so catch in-app navigation to Shorts too.
  document.addEventListener('yt-navigate-start', redirectShorts, true);
  document.addEventListener('yt-navigate-finish', redirectShorts, true);
})();
