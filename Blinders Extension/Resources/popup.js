(() => {
  const B = globalThis.BLINDERS;
  const ext = globalThis.browser ?? globalThis.chrome;
  const $ = (id) => document.getElementById(id);

  let state = { ...B.DEFAULTS };
  const inputs = new Map();
  const rows = [];

  function save() {
    ext.storage.local.set({ [B.STORAGE_KEY]: state });
    paint();
  }

  function paint() {
    $('master').checked = state.enabled;
    document.body.classList.toggle('paused', !state.enabled);
    $('tagline').textContent = state.enabled ? 'YouTube, minus the bait.' : "Paused. YouTube is back to its old tricks.";
    for (const sel of document.querySelectorAll('select[data-id]')) sel.value = String(state[sel.dataset.id]);
    let total = 0;
    for (const group of document.querySelectorAll('details')) {
      let n = 0;
      for (const input of group.querySelectorAll('input')) {
        input.checked = !!state[input.dataset.id];
        if (input.checked) n++;
      }
      group.querySelector('.n').textContent = n ? n + ' on' : '';
      total += n;
    }
    $('count').textContent = total === 1 ? '1 thing switched off' : total + ' things switched off';
  }

  function build() {
    const list = $('list');
    for (const g of B.GROUPS) {
      const details = document.createElement('details');
      details.open = g.id === 'general' || g.id === 'home' || g.id === 'video';
      const summary = document.createElement('summary');
      summary.append(g.label);
      const n = document.createElement('span');
      n.className = 'n';
      summary.append(n);
      details.append(summary);

      for (const s of B.SETTINGS.filter((x) => x.group === g.id)) {
        const row = document.createElement('label');
        row.className = 'row';
        const text = document.createElement('span');
        text.textContent = s.label;
        if (s.hint) {
          const hint = document.createElement('span');
          hint.className = 'hint';
          hint.textContent = s.hint;
          text.append(hint);
        }
        let sw;
        if (s.type === 'select') {
          sw = document.createElement('select');
          sw.dataset.id = s.id;
          s.options.forEach((name, i) => sw.add(new Option(name, i)));
          sw.addEventListener('change', () => {
            state[s.id] = Number(sw.value);
            save();
          });
        } else {
          sw = document.createElement('span');
          sw.className = 'switch';
          const input = document.createElement('input');
          input.type = 'checkbox';
          input.dataset.id = s.id;
          input.addEventListener('change', () => {
            state[s.id] = input.checked;
            save();
          });
          const track = document.createElement('span');
          track.className = 'track';
          sw.append(input, track);
          inputs.set(s.id, input);
        }
        row.append(text, sw);
        details.append(row);
        rows.push({ row, details, text: (s.label + ' ' + (s.hint || '')).toLowerCase() });
      }
      list.append(details);
    }
  }

  function filter() {
    const q = $('search').value.trim().toLowerCase();
    const shown = new Map();
    for (const r of rows) {
      const hit = !q || r.text.includes(q);
      r.row.hidden = !hit;
      shown.set(r.details, (shown.get(r.details) || 0) + (hit ? 1 : 0));
    }
    let any = false;
    for (const [details, n] of shown) {
      details.hidden = n === 0;
      if (q && n) details.open = true;
      any = any || n > 0;
    }
    $('empty').hidden = any;
  }

  build();
  paint();
  $('search').addEventListener('input', filter);
  $('master').addEventListener('change', () => {
    state.enabled = $('master').checked;
    save();
  });
  $('reset').addEventListener('click', () => {
    state = { ...B.DEFAULTS };
    save();
  });

  ext.storage.local.get(B.STORAGE_KEY).then((r) => {
    state = { ...B.DEFAULTS, ...(r[B.STORAGE_KEY] || {}) };
    paint();
  });
})();
