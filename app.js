/* ARCHVIZ MASTER STUDIO — UI, persistence, image analysis. */
(function () {
  'use strict';
  const A = window.AVS, E = A.engine;
  const $ = s => document.querySelector(s);
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k]; if (v == null || v === false) continue;
      if (k === 'class') el.className = v; else if (k === 'style') el.style.cssText = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected' || k === 'hidden' || k === 'open') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat(3).forEach(c => { if (c == null || c === false) return; el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }
  const clone = o => JSON.parse(JSON.stringify(o));
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const use = n => (window.claude && typeof window.claude.use === 'function' ? window.claude.use(n).catch(() => null) : Promise.resolve(null));
  const btn = (label, fn, cls, x) => h('button', Object.assign({ type: 'button', class: 'btn ' + (cls || ''), onclick: fn }, x), label);
  const fname = ext => (S.project.name || 'archviz').normalize('NFKD').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_').slice(0, 40) + ext;

  // ---------- state ----------
  let S = A.defaultState();
  let meta = { id: newId() };
  let projects = [], allVers = [], lib = { customMaterials: [], userPresets: {} };
  const ui = { mod: 'cam', left: 'quick', bottom: 'prompt', variant: 'full', lang: 'en', zone: null, draw: null, undo: null, dirty: false, varAxis: 'time', varSel: {}, varZone: null, varOut: [], cmpA: null, cmpB: null, verLabel: '', busy: false, abort: null, anaMsg: '', suggested: [], delAsk: false, presetName: '', matName: '' };
  const caps = { sample: null, img: false, downloads: null, desktop: null };
  const img = { url: null, canvas: null };
  let R = {};
  const attach = s => { s.customMaterials = lib.customMaterials; s.userPresets = lib.userPresets; return s; };
  const serial = s => { const o = clone(s); delete o.customMaterials; delete o.userPresets; return o; };
  function migrate(st) {
    const d = A.defaultState(); d.zones = []; d.demo = false;
    Object.keys(A.MODULES).forEach(m => { d[m] = Object.assign(A.moduleDefaults(m), st[m] || {}); });
    d.project = Object.assign({}, d.project, st.project || {}); d.image = Object.assign({ present: false, kind: A.IMAGE_KINDS[0], name: '' }, st.image || {});
    d.analysis = Object.assign({ summary: '', items: [], ran: false }, st.analysis || {});
    d.zones = (st.zones || []).map(z => Object.assign(A.newZone(z.name, z.family, z.type), z, { fam: z.fam || {} }));
    d.locks = st.locks || {}; d.quick = st.quick || {}; d.mode = st.mode || 'master'; d.platform = E.PLATFORMS[st.platform] ? st.platform : 'gemini_edit';
    return d;
  }

  // ---------- storage ----------
  const Store = {
    mode: 'pending', col: null, chain: {}, timedOut: false,
    async init() {
      const go = (async () => { const db = await use('db'), user = await use('user'); const uid = user && user.id ? await user.id() : null; if (db && uid) { this.col = db.collection('data/users/' + uid); return 'db'; } return 'local'; })().catch(() => 'local');
      const r = await Promise.race([go, new Promise(r => setTimeout(() => r('timeout'), 10000))]);
      this.mode = r === 'db' ? 'db' : 'local'; this.timedOut = r === 'timeout';
    },
    ls() { try { return JSON.parse(localStorage.getItem('avs:docs') || '{}'); } catch (e) { return {}; } },
    async all() {
      if (this.mode === 'db') { const s = await Promise.race([this.col.get(), new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), 10000))]); return s.docs.map(d => Object.assign({ _id: d.id }, d.data())); }
      const o = this.ls(); return Object.keys(o).map(k => Object.assign({ _id: k }, o[k]));
    },
    q(id, fn) { const p = (this.chain[id] || Promise.resolve()).catch(() => { }).then(fn); this.chain[id] = p; return p; },
    set(id, data) { return this.q(id, async () => { if (this.mode === 'db') await this.col.doc(id).set(data); else { const o = this.ls(); o[id] = data; localStorage.setItem('avs:docs', JSON.stringify(o)); } }); },
    del(id) { return this.q(id, async () => { if (this.mode === 'db') await this.col.doc(id).delete(); else { const o = this.ls(); delete o[id]; localStorage.setItem('avs:docs', JSON.stringify(o)); } }); }
  };
  let saveT;
  const setSave = t => { $('#saveState').textContent = 'kayıt: ' + t; };
  const where = () => (Store.mode === 'db' ? 'hesap' : 'bu cihaz');
  let savePending = false;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && savePending) { clearTimeout(saveT); saveNow(); } });
  function markDirty() { ui.dirty = true; savePending = true; S.demo = false; clearTimeout(saveT); setSave('bekliyor…'); saveT = setTimeout(saveNow, 1300); }
  async function saveNow() {
    if (Store.mode === 'pending') { saveT = setTimeout(saveNow, 1500); return; }
    savePending = false;
    const id = meta.id, name = S.project.name || 'Adsız proje', updated = Date.now();
    try {
      await Store.set('proj_' + id, { kind: 'project', name, updated, state: JSON.stringify(serial(S)) });
      const p = projects.find(p => p.id === id); if (p) { p.name = name; p.updated = updated; } else projects.push({ id, name, updated });
      setSave('kaydedildi · ' + where()); if (ui.left === 'proj') { renderProjSelect(); const dbn = $('#delBtn'); if (dbn) dbn.disabled = false; }
    } catch (e) { setSave('kaydedilemedi (' + (e && e.code || 'hata') + ')'); }
  }
  function saveLib() { if (Store.mode === 'pending') return; Store.set('library', { kind: 'library', customMaterials: JSON.stringify(lib.customMaterials), userPresets: JSON.stringify(lib.userPresets) }).catch(() => toast('Kütüphane kaydedilemedi.')); }
  function cacheImg() { try { const c = img.canvas, sc = Math.min(1, 1100 / Math.max(c.width, c.height)), d = document.createElement('canvas'); d.width = Math.round(c.width * sc); d.height = Math.round(c.height * sc); d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); localStorage.setItem('avs:img:' + meta.id, d.toDataURL('image/jpeg', 0.8)); } catch (e) { } }
  function restoreImg() {
    img.url = null; img.canvas = null;
    try { const u = localStorage.getItem('avs:img:' + meta.id); if (!u) return; img.url = u; const pid = meta.id; const im = new Image(); im.onload = () => { if (meta.id !== pid || img.url !== u) return; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); img.canvas = c; renderCenter(); syncAsset(); }; im.src = u; } catch (e) { }
  }
  function resetUi() { if (ui.abort) ui.abort.abort(); ui.zone = S.zones[0] ? S.zones[0].id : null; ui.varOut = []; ui.varZone = null; ui.cmpA = ui.cmpB = null; ui.suggested = []; ui.undo = null; ui.draw = null; ui.delAsk = false; $('#toast').hidden = true; if (A.agent) { A.agent.plan = null; A.agent.report = null; A.agent.out = { url: null, canvas: null, name: '' }; } }
  // ---------- Claude bridge: the source image is kept as an artifact asset, and one private doc carries settings and renders both ways ----------
  let assetsApi = null;
  async function syncAsset() {
    if (!assetsApi || !img.canvas || !S.image.present) return;
    const sig = [S.image.name, img.canvas.width, img.canvas.height].join('|'), pid = meta.id;
    if (S.image.asset && S.image.assetSig === sig) return;
    try { const bl = await new Promise(r => img.canvas.toBlob(r, 'image/jpeg', 0.92)); const up = await assetsApi.upload(bl); if (meta.id !== pid || !up || !up.id) return; S.image.asset = up.id; S.image.assetSig = sig; markDirty(); if (ui.bottom === 'agent') renderBottom(); } catch (e) { }
  }
  const seen = (k, v) => { try { if (v == null) return +localStorage.getItem('avs:br:' + k) || 0; localStorage.setItem('avs:br:' + k, String(v)); } catch (e) { } return 0; };
  function bridgeInit() {
    if (Store.mode !== 'db') return;
    Store.col.doc('bridge').onSnapshot(snap => {
      if (!snap.exists) return; const d = snap.data() || {}; if (d.pid !== meta.id) return;
      const saved = (projects.find(p => p.id === meta.id) || {}).updated || 0;
      if (typeof d.state === 'string' && +d.stateTs > Math.max(seen('s'), saved)) {
        seen('s', +d.stateTs);
        try { const st = JSON.parse(d.state); snapshot(); const keep = S.image; S = migrate(st); S.image = keep; ui.zone = S.zones[0] ? S.zones[0].id : null; renderAll(); markDirty(); toast('Claude bu projenin ayarlarını güncelledi.', 'Geri al', undo, 10000); } catch (e) { }
      }
      // compact form: Hızlı Kurulum choices plus per-module overrides, applied on top of the current project
      if (typeof d.patch === 'string' && +d.stateTs > Math.max(seen('s'), saved)) {
        seen('s', +d.stateTs);
        try {
          const p = JSON.parse(d.patch); snapshot(); attach(S);
          (p.quick || []).forEach(x => A.applyQuick(S, x[0], x[1]));
          ['project'].concat(Object.keys(A.MODULES)).forEach(m => { if (p[m] && typeof p[m] === 'object') Object.assign(S[m], p[m]); });
          if (Array.isArray(p.zones)) S.zones = p.zones.map(z => A.newZone(String(z.name || 'Zone'), A.MATERIALS[z.family] ? z.family : 'Concrete', String(z.type || ''), { color: /^#[0-9a-f]{6}$/i.test(z.color || '') ? z.color : '', note: String(z.note || '') }));
          if (Array.isArray(p.analysis)) S.analysis = { ran: true, summary: '', items: p.analysis.map(x => ({ key: String(x[0]), label: (A.ANALYSIS_KEYS.find(k => k[0] === x[0]) || [0, String(x[0])])[1], status: 'detected', note: String(x[1] || ''), decision: 'ok' })) };
          if (p.imageKind && A.IMAGE_KINDS.includes(p.imageKind)) S.image.kind = p.imageKind;
          S = migrate(serial(S)); ui.zone = S.zones[0] ? S.zones[0].id : null; renderAll(); markDirty(); toast('Claude bu projenin ayarlarını kurdu.', 'Geri al', undo, 10000);
        } catch (e) { }
      }
      if (typeof d.renderAsset === 'string' && +d.renderTs > seen('r')) {
        const id = d.renderAsset; if (!/^[A-Za-z0-9_\-.~:]+$/.test(id)) return; seen('r', +d.renderTs);
        const el = new Image();
        el.onload = () => { const sc = Math.min(1, 1600 / Math.max(el.width, el.height)), c = document.createElement('canvas'); c.width = Math.round(el.width * sc); c.height = Math.round(el.height * sc); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); let url; try { url = c.toDataURL('image/jpeg', 0.9); } catch (e) { return; } A.agent.out = { canvas: c, url, name: 'Claude · Gemini render' + (d.renderNote ? ' — ' + String(d.renderNote).slice(0, 80) : '') }; A.agent.report = null; A.agent.mode = 'qa'; ui.bottom = 'agent'; setView('bottom'); renderBottom(); toast('Claude, Gemini render’ını getirdi.', null, null, 8000); };
        el.src = '/_blob/' + id;
      }
    }, () => { });
  }
  function openProject(id) {
    const d = projects.find(p => p.id === id); if (!d || !d.state) return;
    let st; try { st = JSON.parse(d.state); } catch (e) { toast('Proje verisi okunamadı.'); return; }
    clearTimeout(saveT); S = migrate(st); meta = { id }; ui.dirty = false; resetUi();
    restoreImg(); renderAll(); setSave('yüklendi · ' + where());
  }
  function newProject(copy) {
    clearTimeout(saveT); if (ui.dirty) saveNow();
    if (copy) { S = migrate(serial(S)); S.project.name = (S.project.name || 'Proje') + ' (kopya)'; } else { S = A.defaultState(); S.demo = false; S.project.name = 'Yeni Proje'; S.zones = []; S.analysis = { summary: '', items: [], ran: false }; }
    meta = { id: newId() };
    if (copy && img.canvas) cacheImg(); else if (!copy) { img.url = null; img.canvas = null; }
    const keep = img.canvas; resetUi(); void keep; renderAll(); markDirty();
  }
  async function deleteProject() {
    const id = meta.id; clearTimeout(saveT);
    try { await Store.del('proj_' + id); for (const v of allVers.filter(v => v.pid === id)) await Store.del(v._id); } catch (e) { toast('Silinemedi.'); return; }
    try { localStorage.removeItem('avs:img:' + id); } catch (e) { }
    projects = projects.filter(p => p.id !== id); allVers = allVers.filter(v => v.pid !== id); ui.delAsk = false;
    if (projects.length) openProject(projects.sort((a, b) => b.updated - a.updated)[0].id); else { S = A.defaultState(); meta = { id: newId() }; img.url = null; img.canvas = null; ui.dirty = false; resetUi(); renderAll(); setSave('örnek proje · henüz kaydedilmedi'); }
  }

  // ---------- helpers ----------
  let toastT;
  function toast(msg, act, fn, ms) {
    $('#toastMsg').textContent = msg; const b = $('#toastAct');
    b.hidden = !act; b.textContent = act || ''; b.onclick = () => { $('#toast').hidden = true; fn && fn(); };
    $('#toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('#toast').hidden = true; }, ms || (act ? 7000 : 2600));
  }
  async function copy(text, what) {
    try { await navigator.clipboard.writeText(text); toast((what || 'Metin') + ' kopyalandı.'); }
    catch (e) { const ta = h('textarea', { style: 'position:fixed;left:0;top:0;opacity:0' }); ta.value = text; document.body.append(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { } ta.remove(); toast(ok ? (what || 'Metin') + ' kopyalandı.' : 'Kopyalama engellendi; metni elle seçip kopyala.'); }
  }
  async function saveFile(filename, data) {
    if (!caps.downloads) return;
    try { await caps.downloads.save({ filename, data }); toast('Dosya verildi: ' + filename); }
    catch (e) { if (!e || e.code !== 'declined') toast('Dosya kaydedilemedi (' + (e && e.code || 'hata') + ').'); }
  }
  function snapshot() { ui.undo = JSON.stringify(serial(S)); }
  function undo() { if (!ui.undo) return; const keepImg = S.image; S = migrate(JSON.parse(ui.undo)); S.image = keepImg; ui.undo = null; renderAll(); markDirty(); }
  function compute() { attach(S); R.res = E.build(S, { variant: ui.variant }); R.val = E.validate(S); }
  let schedT;
  function changed(rerender) {
    markDirty(); clearTimeout(schedT);
    const after = () => { renderTop(); refreshOuts(); if (!['var', 'ver', 'agent', 'rh'].includes(ui.bottom)) renderBottom(); };
    if (rerender) { compute(); renderRight(); after(); } else schedT = setTimeout(() => { compute(); renderModTabs(); after(); }, 140);
  }
  function renderAll() { compute(); renderTop(); renderLeft(); renderCenter(); renderRight(); renderBottom(); }

  // ---------- generic field renderer ----------
  function fields(list, obj, o) {
    o = o || {};
    return list.map(f => {
      if (f.show && !f.show(S)) return null;
      if (S.mode === 'basic' && !f.b && !o.all) return null;
      const id = 'f-' + (o.idp || '') + '-' + f.k;
      const cur = () => { let v = obj[f.k]; if (v === undefined) v = Array.isArray(f.d) ? [] : f.d; return v; };
      const eff = () => { const v = cur(); return v == null && o.eff ? o.eff(f.k) : v; };
      const set = (v, rer) => { obj[f.k] = v; o.onset && o.onset(f, v); changed(rer); };
      const isMod = () => { const v = cur(); return f.t === 'rng' ? (f.d == null ? v != null : v !== f.d) : false; };
      const lbl = h('label', { for: id, class: 'lbl' }, A.t(f.l), f.ref && h('span', { class: 'chip ref', title: 'AI prompt’una girmez; Engine Sheet ve JSON dışa aktarımına girer.' }, 'REF'), f.tip && h('button', { type: 'button', class: 'tip', title: f.tip, 'aria-label': 'Açıklama', onclick: () => toast(f.tip, null, null, 6000) }, '?'), A.TR[f.l] && S.mode !== 'basic' && h('span', { class: 'en' }, f.l));
      let ctl, wide = false;
      if (f.t === 'sel') {
        const v = cur(); const opts = f.o.map(x => (Array.isArray(x) ? x : [x, x]));
        ctl = h('select', { id, onchange: e => set(e.target.value, true) }, (f.d === '' || !opts.some(x => x[0] === v)) && h('option', { value: '' }, '— belirtilmedi'), opts.map(x => h('option', { value: x[0], selected: x[0] === v }, A.t(x[1]))), o.extraOpts && o.extraOpts(f, v));
      } else if (f.t === 'rng') {
        const v = eff(); const dec = String(f.step).includes('.') ? String(f.step).split('.')[1].length : 0;
        const rowEl = () => ctl.closest('.f');
        const nv = h('input', { type: 'number', class: 'nv', min: f.min, max: f.max, step: f.step, value: v, 'aria-label': f.l + ' değeri', onchange: e => { let x = parseFloat(e.target.value); if (isNaN(x)) x = f.d == null ? eff() : f.d; x = Math.max(f.min, Math.min(f.max, x)); rg.value = x; e.target.value = x; set(x); rowEl().classList.toggle('mod', isMod()); } });
        const rg = h('input', { type: 'range', id, min: f.min, max: f.max, step: f.step, value: v, oninput: e => { const x = +(+e.target.value).toFixed(dec); nv.value = x; set(x); rowEl().classList.toggle('mod', isMod()); } });
        ctl = h('div', { class: 'ctl' }, rg, nv, f.unit && h('span', { class: 'unit' }, f.unit), h('button', { type: 'button', class: 'rst', title: 'Varsayılana dön', 'aria-label': f.l + ' varsayılana dön', onclick: () => { set(f.d, true); } }, '↺'));
      } else if (f.t === 'num') {
        const v = cur();
        ctl = h('div', { class: 'ctl' }, h('input', { type: 'number', id, class: 'nv', style: 'width:100%;text-align:left', min: f.min, max: f.max, step: f.step || 'any', value: v == null ? '' : v, placeholder: 'belirtilmedi', onchange: e => { let x = e.target.value === '' ? null : parseFloat(e.target.value); if (x != null && isNaN(x)) x = null; if (x != null) { if (f.min != null) x = Math.max(f.min, x); if (f.max != null) x = Math.min(f.max, x); e.target.value = x; } set(x); } }), f.unit && h('span', { class: 'unit' }, f.unit));
      } else if (f.t === 'col') {
        const v = cur(); const shown = v || (o.eff && o.eff(f.k)) || '#808080';
        const tx = h('input', { type: 'text', style: 'width:84px;font-family:var(--mono)', value: v, placeholder: o.eff && o.eff(f.k) ? 'kütüphane' : 'yok', 'aria-label': f.l + ' hex', onchange: e => { const x = e.target.value.trim(); if (x === '' || /^#[0-9a-f]{6}$/i.test(x)) { set(x, true); } else e.target.value = cur(); } });
        ctl = h('div', { class: 'ctl' }, h('input', { type: 'color', id, value: shown, oninput: e => { tx.value = e.target.value; set(e.target.value); if (f.k === 'color') { const sw = $('#rightBody .swatch'), ci = $('.zchip[aria-pressed=true] i'); if (sw) sw.style.background = e.target.value; if (ci) ci.style.background = e.target.value; } }, onchange: () => renderRight() }), tx, v && h('button', { type: 'button', class: 'btn sm', onclick: () => set('', true) }, 'temizle'));
      } else if (f.t === 'chk') {
        ctl = h('div', { class: 'ctl' }, h('input', { type: 'checkbox', class: 'sw', id, checked: !!cur(), onchange: e => set(e.target.checked, true) }));
      } else if (f.t === 'multi') {
        wide = true; const v = cur();
        ctl = h('div', { class: 'multi', role: 'group', 'aria-label': f.l }, f.o.map(x => h('button', { type: 'button', 'aria-pressed': v.includes(x) ? 'true' : 'false', onclick: () => { const c = cur().slice(); const i = c.indexOf(x); if (i >= 0) c.splice(i, 1); else c.push(x); set(f.o.filter(y => c.includes(y)), true); } }, A.t(x))),
          f.o.length > 6 && h('button', { type: 'button', style: 'border-style:dashed', onclick: () => set(cur().length === f.o.length ? [] : f.o.slice(), true) }, cur().length === f.o.length ? 'hiçbiri' : 'tümü'));
      } else if (f.t === 'txt') {
        wide = !!f.area;
        ctl = h('div', { class: 'ctl' }, f.area ? h('textarea', { id, placeholder: f.ph || '', oninput: e => set(e.target.value) }, cur()) : h('input', { type: 'text', id, value: cur(), placeholder: f.ph || '', oninput: e => set(e.target.value) }));
      } else if (f.t === 'out') {
        wide = true; ctl = h('div', { class: 'out', id: 'out-' + f.k });
      } else if (f.t === 'list') {
        wide = true; const arr = cur(); if (obj[f.k] === undefined) obj[f.k] = arr;
        const item = A[f.item];
        ctl = h('div', { style: 'display:flex;flex-direction:column;gap:7px' }, arr.map((it, i) => h('div', { class: 'card' }, h('div', { class: 'ch' }, `#${i + 1} ${A.t(it.type || '')}`, btn('sil', () => { arr.splice(i, 1); changed(true); }, 'sm danger')), fields(item, it, { idp: (o.idp || '') + f.k + i }))),
          btn('+ ' + f.add, () => { const n = {}; item.forEach(x => (n[x.k] = Array.isArray(x.d) ? [] : x.d)); arr.push(n); changed(true); }));
      }
      return h('div', { class: 'f' + (wide ? ' wide' : '') + (isMod() ? ' mod' : '') }, lbl, f.t === 'sel' ? h('div', { class: 'ctl' }, ctl) : ctl);
    });
  }
  const section = (title, kids, open) => { kids = kids.flat().filter(Boolean); return kids.length ? h('details', { class: 'sec', open: open !== false }, h('summary', null, title), h('div', { class: 'secb' }, kids)) : null; };

  // ---------- top ----------
  function renderTop() {
    $('#pname').textContent = S.project.name || 'Adsız proje';
    document.querySelectorAll('#modeSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === S.mode ? 'true' : 'false'));
    const ps = $('#platform'); if (!ps.options.length) Object.keys(E.PLATFORMS).forEach(k => ps.append(h('option', { value: k }, E.PLATFORMS[k]))); ps.value = S.platform;
    const pl = $('#pills'); pl.textContent = '';
    ['CONFLICT', 'WARNING', 'UNDEFINED', 'PASS'].forEach(k => pl.append(h('span', { class: 'pill ' + k + (k === 'CONFLICT' && R.val.counts[k] ? ' on' : '') }, R.val.counts[k] + ' ' + k)));
  }
  $('#modeSeg').addEventListener('click', e => { const m = e.target.dataset.m; if (!m) return; S.mode = m; markDirty(); renderAll(); });
  $('#platform').addEventListener('change', e => { S.platform = e.target.value; markDirty(); renderAll(); });
  $('#pills').addEventListener('click', () => { ui.bottom = 'qc'; setView('bottom'); renderBottom(); });
  function setView(v) { if (v === 'right' && !matchMedia('(max-width:759px)').matches) v = document.body.dataset.view === 'right' ? 'center' : document.body.dataset.view; document.body.dataset.view = v; document.querySelectorAll('#mnav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v ? 'true' : 'false')); }
  $('#mnav').addEventListener('click', e => { if (e.target.dataset.v) setView(e.target.dataset.v); });

  // ---------- left ----------
  function tabsInto(el, defs, cur, fn) { el.textContent = ''; defs.forEach(d => el.append(h('button', { type: 'button', 'aria-pressed': d[0] === cur ? 'true' : 'false', onclick: () => fn(d[0]) }, d[1], d[2]))); }
  function renderProjSelect() {
    const s = $('#projSel'); if (!s) return; s.textContent = '';
    const listed = projects.slice().sort((a, b) => b.updated - a.updated);
    if (!listed.some(p => p.id === meta.id)) s.append(h('option', { value: meta.id, selected: true }, (S.project.name || 'Adsız') + (S.demo ? ' (örnek, kaydedilmedi)' : ' (kaydediliyor)')));
    listed.forEach(p => s.append(h('option', { value: p.id, selected: p.id === meta.id }, p.name)));
  }
  function renderLeft() {
    tabsInto($('#leftTabs'), [['quick', 'Hızlı Kurulum'], ['proj', 'Proje'], ['lib', 'Preset & Sahne']], ui.left, v => { ui.left = v; renderLeft(); });
    const b = $('#leftBody'); b.textContent = '';
    if (ui.left === 'quick') {
      b.append(h('p', { class: 'hint', style: 'margin-top:0' }, 'Her soruda bir seçenek seç; ilgili ayarların hepsi otomatik kurulur. İnce ayarı sağdaki panelden sonra yaparsın. Kilitlediğin modüllere dokunulmaz.'));
      const k = S.quick || {};
      A.QUICK.forEach((q, qi) => b.append(h('h3', { class: 'gh' }, (qi + 1) + ' · ' + q.q), h('div', { class: 'qopts' }, q.opts.map(o => h('button', { type: 'button', class: 'qopt', 'aria-pressed': k[q.id] === o.id ? 'true' : 'false', onclick: () => {
        snapshot(); const skipped = A.applyQuick(attach(S), q.id, o.id); ui.zone = S.zones[0] ? S.zones[0].id : null; renderAll(); markDirty();
        toast(`“${o.l}” kuruldu.` + (skipped.length ? ' Kilitli olduğu için atlanan: ' + Array.from(new Set(skipped)).map(m => A.MODULE_TR[m]).join(', ') + '.' : ''), 'Geri al', undo);
      } }, h('b', null, o.l), h('span', null, o.d))))));
      const c = R.val.counts;
      b.append(h('div', { class: 'note', style: 'margin-top:12px' }, c.CONFLICT ? `${c.CONFLICT} kategoride çelişki var. ` : 'Seçimler birbiriyle tutarlı. ', btn(c.CONFLICT ? 'Doğrulamayı aç' : 'Promptu gör', () => { ui.bottom = c.CONFLICT ? 'qc' : 'prompt'; setView('bottom'); renderBottom(); }, 'sm')));
    } else if (ui.left === 'proj') {
      b.append(
        h('div', { class: 'f wide' }, h('label', { class: 'lbl', for: 'projSel' }, 'Projeler'), h('div', { class: 'ctl' }, h('select', { id: 'projSel', onchange: async e => { const id = e.target.value; if (ui.dirty) saveNow(); await (Store.chain['proj_' + id] || Promise.resolve()).catch(() => { }); openProject(id); } }))),
        h('div', { class: 'row', style: 'margin:8px 0' }, btn('Yeni', () => newProject(false)), btn('Kopyala', () => newProject(true)),
          ui.delAsk ? [btn('Evet, sil', deleteProject, 'danger'), btn('Vazgeç', () => { ui.delAsk = false; renderLeft(); })] : btn('Sil', () => { ui.delAsk = true; renderLeft(); }, 'danger', { id: 'delBtn', disabled: !projects.some(p => p.id === meta.id) })),
        S.demo && h('div', { class: 'note' }, 'Bu bir örnek projedir. İlk değişikliğinde kendi projen olarak kaydedilir.'),
        section('Proje Bilgileri', fields(A.PROJECT_FIELDS, S.project, { idp: 'prj', onset: f => { if (f.k === 'name') renderProjSelect(); } })),
        section('Dışa / İçe Aktar', [h('div', { class: 'row' }, caps.downloads && btn('JSON indir', exportJson), btn('JSON kopyala', () => copy(JSON.stringify(exportObj(), null, 2), 'Proje JSON’u')), btn('JSON içe aktar', () => $('#fileJson').click())),
          h('p', { class: 'hint' }, 'JSON; tüm ayarları, hesaplanan güneş değerlerini ve üretilen promptları içerir. İçe aktarılan dosya yeni proje olarak açılır.')])
      );
      renderProjSelect();
    } else {
      b.append(h('h3', { class: 'gh', style: 'margin-top:0' }, 'Sahne presetleri'), h('p', { class: 'hint' }, 'Kamera, ışık, hava, malzeme, çevre ve renk ayarlarını birlikte kurar. Kilitli modüllere dokunmaz.'));
      Object.keys(A.PRESETS).forEach(n => b.append(h('div', { class: 'pcard' }, h('div', { class: 'pt' }, h('b', null, n), h('span', null, A.PRESETS[n].tr)), btn('Uygula', () => applyPreset(n), 'sm'))));
      b.append(h('h3', { class: 'gh' }, 'Kendi presetlerin'));
      const up = Object.keys(lib.userPresets);
      if (!up.length) b.append(h('p', { class: 'hint' }, 'Henüz yok. Geçerli ayarları aşağıdan preset olarak kaydedebilir, sonra değiştirebilirsin.'));
      up.forEach(n => b.append(h('div', { class: 'pcard' }, h('div', { class: 'pt' }, h('b', null, n), h('span', null, 'kullanıcı preseti')), btn('Uygula', () => applyPreset(n), 'sm'), btn('Sil', () => { delete lib.userPresets[n]; saveLib(); renderLeft(); }, 'sm danger'))));
      b.append(h('div', { class: 'row' }, h('input', { type: 'text', id: 'presetName', placeholder: 'preset adı', 'aria-label': 'Preset adı', value: ui.presetName, style: 'flex:1', oninput: e => (ui.presetName = e.target.value) }), btn('Geçerli ayarları kaydet', () => {
        const n = ui.presetName.trim(); if (!n) return toast('Önce bir preset adı yaz.'); if (A.PRESETS[n]) return toast('Bu ad hazır presetlerde var; başka bir ad seç.');
        lib.userPresets[n] = { tr: 'kullanıcı preseti', cam: clone(S.cam), light: clone(S.light), wx: clone(S.wx), fac: clone(S.fac), env: clone(S.env), ppl: clone(S.ppl), col: clone(S.col), q: clone(S.q), zones: S.zones.map(z => { const o = clone(z); delete o.id; delete o.rect; return o; }) };
        ui.presetName = ''; saveLib(); renderLeft(); toast('Preset kaydedildi.');
      })));
      b.append(h('h3', { class: 'gh' }, 'Kamera profilleri'));
      Object.keys(A.CAMERA_PROFILES).forEach(n => b.append(h('div', { class: 'pcard' }, h('div', { class: 'pt' }, h('b', null, n), h('span', null, [A.CAMERA_PROFILES[n].projection, A.CAMERA_PROFILES[n].focal].filter(Boolean).join(' · '))), btn('Uygula', () => applyPatch([{ profile: n }]), 'sm'))));
    }
  }
  function applyPreset(n) {
    snapshot(); const skipped = A.applyPreset(attach(S), n); S.zones = clone(S.zones); S.light.fixtures = clone(S.light.fixtures); S.env.plants = clone(S.env.plants); ui.zone = S.zones[0] ? S.zones[0].id : null; renderAll(); markDirty();
    toast(`“${n}” uygulandı.` + (skipped.length ? ' Kilitli olduğu için atlanan: ' + skipped.map(m => A.MODULE_TR[m]).join(', ') + '.' : ''), 'Geri al', undo);
  }
  function exportObj() { const o = serial(S); const sun = E.sun(S), fov = E.fov(S); return { app: 'ARCHVIZ MASTER STUDIO', schema: 1, exported: new Date().toISOString(), state: o, derived: { sun, fov }, validation: Object.fromEntries(Object.entries(R.val.cats).map(([k, v]) => [k, { status: v.status, issues: v.all.map(i => i.sev + ': ' + i.msg) }])), prompts: Object.fromEntries(Object.keys(E.VARIANTS).map(v => [v, E.build(S, { variant: v }).text])), engineSheet: E.engineSheet(S) }; }
  function exportJson() { saveFile(fname('.json'), JSON.stringify(exportObj(), null, 2)); }
  $('#fileJson').addEventListener('change', e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const fr = new FileReader(); fr.onload = () => { try { const o = JSON.parse(fr.result); const st = o.state || o; if (!st.cam || !st.light) throw 0; if (ui.dirty) saveNow(); S = migrate(st); meta = { id: newId() }; img.url = null; img.canvas = null; resetUi(); renderAll(); markDirty(); toast('Proje içe aktarıldı.'); } catch (x) { toast('Bu dosya bir ArchViz Master Studio JSON’u değil.'); } }; fr.readAsText(f);
  });

  // ---------- patches / fixes ----------
  function applyPatch(arr, silent) {
    if (!silent) snapshot(); const blocked = [];
    arr.forEach(p => {
      if (p.profile) { if (S.locks.cam) return blocked.push('Kamera'); S.cam = Object.assign(A.moduleDefaults('cam'), clone(A.CAMERA_PROFILES[p.profile])); }
      else if (p.root) S[p.root] = p.v;
      else if (p.addZone) { if (S.locks.mat) return blocked.push('Malzeme'); const z = A.newZone.apply(null, p.addZone); S.zones.push(z); ui.zone = z.id; }
      else if (p.zone) { if (S.locks.mat) return blocked.push('Malzeme'); const z = S.zones.find(z => z.id === p.zone); if (z) z[p.k] = p.v; }
      else { if (S.locks[p.m]) return blocked.push(A.MODULE_TR[p.m]); S[p.m][p.k] = p.v; }
    });
    renderAll(); markDirty();
    if (!silent) toast(blocked.length ? 'Kilitli modül değiştirilmedi: ' + Array.from(new Set(blocked)).join(', ') + '.' : 'Uygulandı.', blocked.length ? null : 'Geri al', undo);
  }

  // ---------- center ----------
  function loadImageFile(file) {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) return toast('PNG, JPG ya da WebP bir görsel seç.');
    if (ui.abort) ui.abort.abort();
    const fr = new FileReader();
    fr.onload = () => { const im = new Image(); im.onload = () => { const sc = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); img.canvas = c; img.url = c.toDataURL('image/jpeg', 0.9); Object.assign(S.image, { present: true, name: file.name, w: c.width, h: c.height }); S.analysis = { summary: '', items: [], ran: false }; ui.suggested = []; S.image.asset = ''; cacheImg(); markDirty(); renderAll(); syncAsset(); }; im.onerror = () => toast('Görsel açılamadı.'); im.src = fr.result; };
    fr.readAsDataURL(file);
  }
  $('#fileImg').addEventListener('change', e => { loadImageFile(e.target.files[0]); e.target.value = ''; });
  function renderCenter() {
    const t = $('#centerTools'); t.textContent = '';
    t.append(btn(S.image.present ? 'Görseli değiştir' : 'Görsel yükle', () => $('#fileImg').click(), S.image.present ? '' : 'pri'));
    if (S.image.present) t.append(btn('Kaldır', () => { S.image.present = false; S.image.name = ''; img.url = null; img.canvas = null; S.zones.forEach(z => (z.rect = null)); try { localStorage.removeItem('avs:img:' + meta.id); } catch (e) { } markDirty(); renderAll(); }, 'danger'));
    const b = $('#centerBody'); b.textContent = '';
    const stage = h('div', { class: 'stage', ondragover: e => { e.preventDefault(); }, ondrop: e => { e.preventDefault(); loadImageFile(e.dataTransfer.files[0]); } });
    if (img.url) {
      const ov = h('div', { class: 'ov' + (ui.draw ? ' draw' : '') });
      S.zones.forEach((z, i) => { if (z.rect) ov.append(h('div', { class: 'zr', style: `left:${z.rect.x * 100}%;top:${z.rect.y * 100}%;width:${z.rect.w * 100}%;height:${z.rect.h * 100}%;border-color:${A.ZONE_COLORS[i % 8]}` }, h('b', { style: `background:${A.ZONE_COLORS[i % 8]}` }, i + 1))); });
      let st = null, tmp = null;
      const pt = e => { const r = ov.getBoundingClientRect(); return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) }; };
      ov.addEventListener('pointerdown', e => { if (!ui.draw) return; e.preventDefault(); ov.setPointerCapture(e.pointerId); st = pt(e); tmp = h('div', { class: 'zr', style: 'border-color:#fff;border-style:dashed' }); ov.append(tmp); });
      ov.addEventListener('pointermove', e => { if (!st) return; const p = pt(e); tmp.style.cssText += `;left:${Math.min(st.x, p.x) * 100}%;top:${Math.min(st.y, p.y) * 100}%;width:${Math.abs(p.x - st.x) * 100}%;height:${Math.abs(p.y - st.y) * 100}%`; });
      ov.addEventListener('pointerup', e => { if (!st) return; const p = pt(e), r = { x: +Math.min(st.x, p.x).toFixed(3), y: +Math.min(st.y, p.y).toFixed(3), w: +Math.abs(p.x - st.x).toFixed(3), h: +Math.abs(p.y - st.y).toFixed(3) }; st = null; const z = S.zones.find(z => z.id === ui.draw); ui.draw = null; if (z && r.w > 0.02 && r.h > 0.02) { z.rect = r; changed(true); } else toast('Bölge çok küçük; sürükleyerek bir dikdörtgen çiz.'); renderCenter(); });
      stage.append(h('div', { class: 'imgw' }, h('img', { src: img.url, alt: 'Yüklenen kaynak model görseli' }), ov));
    } else if (S.image.present) stage.append(h('div', { class: 'drop' }, h('strong', null, S.image.name || 'Referans görsel tanımlı'), 'Görselin kendisi yalnızca yüklendiği cihazda tutulur. Bölge işaretlemek ve analiz için tekrar yükle; prompt ayarların korunuyor.'));
    else stage.append(h('div', { class: 'drop' }, h('strong', null, 'Model görselini buraya bırak'), 'ArchiCAD, Revit, Rhino, SketchUp ya da Blender’dan alınmış ekran görüntüsü, perspektif veya taslak render. Görsel olmadan da çalışır: prompt o zaman binayı yalnızca metinle tarif eder.'));
    b.append(stage);
    if (ui.draw) b.append(h('div', { class: 'note warn' }, `“${(S.zones.find(z => z.id === ui.draw) || {}).name}” bölgesi için görsel üzerinde sürükleyerek bir dikdörtgen çiz. `, btn('Vazgeç', () => { ui.draw = null; renderCenter(); }, 'sm')));
    if (S.image.present) {
      b.append(h('div', { class: 'row', style: 'margin:8px 0' },
        h('label', { class: 'lbl', for: 'imgKind' }, 'Görsel türü'), h('select', { id: 'imgKind', onchange: e => { S.image.kind = e.target.value; changed(); } }, A.IMAGE_KINDS.map(k => h('option', { value: k, selected: k === S.image.kind }, A.t(k)))),
        img.canvas && caps.downloads && S.zones.some(z => z.rect) && btn('İşaretli görseli indir', exportAnnotated)));
      b.append(renderAnalysis());
    }
  }
  function annotatedCanvas() {
    const c = document.createElement('canvas'); c.width = img.canvas.width; c.height = img.canvas.height; const g = c.getContext('2d'); g.drawImage(img.canvas, 0, 0);
    const u = Math.max(14, Math.round(c.width / 60));
    S.zones.forEach((z, i) => { if (!z.rect) return; const col = A.ZONE_COLORS[i % 8], x = z.rect.x * c.width, y = z.rect.y * c.height; g.strokeStyle = col; g.lineWidth = Math.max(3, u / 5); g.strokeRect(x, y, z.rect.w * c.width, z.rect.h * c.height); g.fillStyle = col; g.fillRect(x, y, u * 1.7, u * 1.7); g.fillStyle = '#111'; g.font = `bold ${u}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), x + u * 0.85, y + u * 0.9); });
    return c;
  }
  function exportAnnotated() { annotatedCanvas().toBlob(bl => bl && saveFile(fname('_zones.png'), bl), 'image/png'); }
  const ST_TR = { detected: 'Görüldü', uncertain: 'Belirsiz', not_visible: 'Görünmüyor' };
  function blankReport() { S.analysis = { summary: '', ran: false, items: A.ANALYSIS_KEYS.map(k => ({ key: k[0], label: k[1], status: 'uncertain', note: '', decision: 'pending' })) }; changed(); renderCenter(); }
  function renderAnalysis() {
    const an = S.analysis, box = h('div');
    box.append(h('div', { class: 'row', style: 'margin-bottom:6px' },
      caps.sample && caps.img && img.canvas && !ui.busy && btn(an.items.length ? 'Yeniden analiz et' : 'AI ile analiz et', runAnalysis, an.items.length ? '' : 'pri'),
      ui.busy && [h('span', { class: 'hint' }, ui.anaMsg || 'Görsel inceleniyor…'), btn('Durdur', () => ui.abort && ui.abort.abort(), 'sm')],
      !an.items.length && !ui.busy && btn('Raporu elle doldur', blankReport),
      an.items.length > 0 && btn('“Görüldü” olanları onayla', () => { an.items.forEach(i => { if (i.status === 'detected' && i.decision === 'pending') i.decision = 'ok'; }); changed(); renderCenter(); }),
      ui.suggested.length > 0 && btn(`Önerilen ${ui.suggested.length} bölgeyi malzeme listesine ekle`, addSuggested)));
    if (!(caps.sample && caps.img)) box.append(h('p', { class: 'hint' }, window.claude ? 'AI analizi bu görünümde şu an kullanılamıyor; raporu elle doldurabilirsin.' : 'AI analizi yalnızca Claude içinde açıldığında çalışır; raporu elle doldurabilirsin.'));
    else if (!img.canvas) box.append(h('p', { class: 'hint' }, 'Analiz için görseli bu cihaza tekrar yükle.'));
    if (!an.items.length) { if (!ui.busy) box.append(h('p', { class: 'hint' }, 'Analiz, görselde gerçekten görüneni üç durumla raporlar: Görüldü, Belirsiz, Görünmüyor. Onayladıkların prompt’un “Source Image Interpretation” bölümüne girer; görünmeyenler “uydurma” talimatına dönüşür.')); return box; }
    if (an.summary) box.append(h('div', { class: 'note' }, an.summary));
    const tb = h('tbody');
    an.items.forEach(it => tb.append(h('tr', { class: it.decision === 'ok' ? 'okk' : it.decision === 'rejected' ? 'rej' : '' },
      h('td', null, A.t(it.label)),
      h('td', null, h('select', { class: it.status === 'detected' ? 'PASS' : it.status === 'uncertain' ? 'WARNING' : 'UNDEFINED', 'aria-label': it.label + ' durumu', onchange: e => { it.status = e.target.value; changed(); renderCenter(); } }, Object.keys(ST_TR).map(k => h('option', { value: k, selected: k === it.status }, ST_TR[k])))),
      h('td', null, h('input', { type: 'text', value: it.note, placeholder: it.status === 'not_visible' ? '—' : 'İngilizce kısa tanım', 'aria-label': it.label + ' notu', oninput: e => { it.note = e.target.value; changed(); } })),
      h('td', { style: 'white-space:nowrap' }, btn('Onayla', () => { it.decision = it.decision === 'ok' ? 'pending' : 'ok'; changed(); renderCenter(); }, 'sm' + (it.decision === 'ok' ? ' on' : '')), ' ', btn('Reddet', () => { it.decision = it.decision === 'rejected' ? 'pending' : 'rejected'; changed(); renderCenter(); }, 'sm' + (it.decision === 'rejected' ? ' on' : ''))))));
    box.append(h('div', { class: 'tw' }, h('table', { class: 'rep' }, h('thead', null, h('tr', null, h('th', null, 'Unsur'), h('th', null, 'Durum'), h('th', null, 'Görselde görünen'), h('th', null, 'Karar'))), tb)));
    return box;
  }
  async function runAnalysis() {
    ui.busy = true; ui.anaMsg = 'Görsel inceleniyor… (10–60 sn)'; ui.abort = new AbortController(); renderCenter();
    const pid = meta.id, cv = img.canvas;
    const fams = Object.keys(A.MATERIALS);
    const prompt = `You are analysing one image of an architectural model for a visualization tool. The image is described by the user as: ${S.image.kind}. Report only what is actually visible. Reply with only one JSON object of this shape:
{"summary": "two plain sentences describing the building as seen",
 "floor_count": number or null,
 "items": [{"key": string, "status": "detected" | "uncertain" | "not_visible", "note": "short English phrase, max 14 words, describing exactly what is visible; empty string when not_visible"}],
 "material_zones": [{"name": string, "family": string or null, "bbox": [x, y, w, h], "note": "what this surface looks like in the source"}]}
Rules:
- "items" must contain every one of these keys exactly once: ${A.ANALYSIS_KEYS.map(k => k[0] + ' (' + k[1] + ')').join(', ')}.
- Use "uncertain" whenever you are inferring rather than seeing. Use "not_visible" when the element is absent or hidden.
- Never state a real material as fact when the image only shows a flat viewport colour; describe the colour or shading instead.
- "material_zones": at most 6 distinct surface regions. "name" should be one of: ${A.ZONE_NAMES.join(', ')}. "family" is your best guess among: ${fams.join(', ')} — or null if the source gives no material evidence. "bbox" is in fractions of the image width and height (0 to 1), origin at the top-left.`;
    try {
      const bl = await new Promise(r => img.canvas.toBlob(r, 'image/jpeg', 0.9));
      const o = await caps.sample.json(prompt, { images: [bl], signal: ui.abort.signal });
      if (meta.id !== pid || img.canvas !== cv) throw { code: 'cancelled' };
      const got = {}; (Array.isArray(o.items) ? o.items : []).forEach(i => { if (i && typeof i.key === 'string') got[i.key] = i; });
      S.analysis = { ran: true, summary: typeof o.summary === 'string' ? o.summary.slice(0, 400) : '', items: A.ANALYSIS_KEYS.map(k => { const g = got[k[0]] || {}; const status = ST_TR[g.status] ? g.status : 'uncertain'; return { key: k[0], label: k[1], status, note: status === 'not_visible' ? '' : String(g.note || '').slice(0, 160), decision: 'pending' }; }) };
      ui.suggested = (Array.isArray(o.material_zones) ? o.material_zones : []).slice(0, 6).filter(z => z && Array.isArray(z.bbox) && z.bbox.length === 4 && z.bbox.every(n => typeof n === 'number' && n >= 0 && n <= 1)).map(z => ({ name: String(z.name || 'Zone').slice(0, 40), family: A.MATERIALS[z.family] ? z.family : null, rect: { x: z.bbox[0], y: z.bbox[1], w: Math.min(z.bbox[2], 1 - z.bbox[0]), h: Math.min(z.bbox[3], 1 - z.bbox[1]) }, note: String(z.note || '').slice(0, 120) }));
      if (typeof o.floor_count === 'number' && o.floor_count > 0 && S.project.floors !== o.floor_count) toast(`Analiz ${o.floor_count} kat gördü; projede ${S.project.floors == null ? 'kat sayısı yok' : S.project.floors + ' kat yazıyor'}.`, 'Projeye yaz', () => { S.project.floors = Math.round(o.floor_count); changed(); renderAll(); }, 12000);
      markDirty();
    } catch (e) {
      const c = e && e.code;
      toast(c === 'cancelled' ? 'Analiz durduruldu.' : c === 'not_granted' ? 'Claude kullanımı için izin verilmedi; raporu elle doldurabilirsin.' : c === 'rate_limited' ? 'Kullanım sınırına takıldı; biraz sonra tekrar dene.' : c === 'image_rejected' || c === 'images_unavailable' ? 'Bu görsel gönderilemedi; başka bir dosya dene.' : c === 'invalid_json' ? 'Analiz yanıtı okunamadı; tekrar dene.' : c === 'refused' ? 'Claude bu görseli analiz etmeyi reddetti.' : 'Analiz tamamlanamadı; tekrar deneyebilirsin.', null, null, 6000);
      if (c === 'not_granted' || c === 'sampling_disabled' || c === 'not_declared') caps.sample = null;
    }
    ui.busy = false; ui.abort = null; compute(); renderAll();
  }
  function addSuggested() {
    if (S.locks.mat) return toast('Malzeme modülü kilitli.');
    snapshot();
    ui.suggested.forEach(sz => { const ex = S.zones.find(z => z.name === sz.name); if (ex) { if (!ex.rect) ex.rect = sz.rect; return; } const fam = sz.family || 'Concrete'; S.zones.push(A.newZone(sz.name, fam, A.MATERIALS[fam].items[0][0], { rect: sz.rect, note: '' })); });
    ui.suggested = []; ui.zone = S.zones[0] && (ui.zone || S.zones[0].id); ui.mod = 'mat'; renderAll(); markDirty();
    toast('Bölgeler eklendi. Malzeme türleri tahmindir; her bölgeyi kontrol et.', 'Geri al', undo);
  }

  // ---------- right ----------
  const CAT_OF = { cam: ['camera', 'composition'], light: ['lighting'], wx: ['weather'], mat: ['material'], fac: ['facade'], env: ['landscape'], ppl: ['human'], col: ['color'], fid: ['fidelity'], q: [] };
  function renderModTabs() {
    const order = ['CONFLICT', 'WARNING', 'UNDEFINED', 'PASS'];
    tabsInto($('#modTabs'), A.MODULE_ORDER.map(m => { const sts = CAT_OF[m].map(c => R.val.cats[c].status); const st = order.find(o => sts.includes(o)); return [m, A.MODULE_TR[m] + (S.locks[m] ? ' ▪' : ''), st && st !== 'PASS' ? h('span', { class: 'dot ' + st, title: st }) : null]; }), ui.mod, m => { ui.mod = m; renderRight(); });
  }
  function renderRight() {
    renderModTabs();
    const m = ui.mod, b = $('#rightBody'), top = b.scrollTop, FQ = 'button,select,input,textarea,summary', ae = document.activeElement, fIdx = b.contains(ae) ? Array.from(b.querySelectorAll(FQ)).indexOf(ae) : -1, fId = fIdx >= 0 ? ae.id : ''; b.textContent = '';
    $('#modTitle').textContent = A.t(m === 'mat' ? 'PBR Material Zones' : A.MODULES[m].title);
    const lb = $('#lockBtn'); lb.textContent = S.locks[m] ? 'Kilitli — aç' : 'Modülü kilitle'; lb.className = 'btn sm' + (S.locks[m] ? ' on' : ''); lb.onclick = () => { S.locks[m] = !S.locks[m]; markDirty(); renderRight(); };
    if (S.locks[m]) b.append(h('div', { class: 'note warn' }, 'Kilitli: presetler, profiller, varyasyonlar ve otomatik düzeltmeler bu modülü değiştiremez. Elle düzenleme açık.'));
    if (S.mode === 'basic') b.append(h('p', { class: 'hint' }, 'BASIC mod: yalnızca temel seçenekler görünür. Diğer ayarlar değerlerini korur.'));
    if (m === 'mat') renderMat(b);
    else {
      if (m === 'light') b.append(h('div', { id: 'sunBox', style: 'margin-bottom:8px' }));
      if (m === 'cam' && R.res.camLocked) b.append(h('div', { class: 'note' }, 'Camera Lock açık: konum, lens ve projeksiyon ayarları prompt’a girmez, kaynak görselin kamerası korunur. Alan derinliği ayarları geçerlidir. Kilidi Sadakat sekmesinden kaldırabilirsin.'));
      if (m === 'fid' && !R.res.useRef) b.append(h('div', { class: 'note' }, 'Geometri kilitleri yalnızca referans görsel yüklüyken ve düzenleme adaptörü seçiliyken prompt’a girer.'));
      A.MODULES[m].sections.forEach(s => { const el = section(s.t, fields(s.f, S[m], { idp: m })); if (el) b.append(el); });
    }
    b.scrollTop = top; refreshOuts();
    if (fIdx >= 0) { const t = (fId && document.getElementById(fId)) || b.querySelectorAll(FQ)[fIdx]; if (t) t.focus({ preventScroll: true }); }
  }
  function refreshOuts() {
    const fov = E.fov(S), o1 = $('#out-fov');
    if (o1) o1.textContent = fov ? `Yatay FOV ${fov.h.toFixed(1)}° · crop ${fov.crop.toFixed(2)}× · 35 mm eşdeğeri ${Math.round(fov.eq)} mm` : 'Odak uzaklığı seçilince hesaplanır.';
    const sun = E.sun(S), o2 = $('#out-sun');
    if (o2) o2.textContent = !sun ? 'Günün saati seçilince hesaplanır.' : `Azimut ${Math.round(sun.az)}° (${sun.compass}) · Yükseklik ${Math.round(sun.el)}°\n` + (sun.phase === 'day' ? `Gölge boyu ≈ ${sun.ratio > 20 ? '20+' : sun.ratio.toFixed(1)}× nesne yüksekliği · güneş ışığı ≈ ${sun.kelvin} K` : sun.phase === 'twilight' ? 'Güneş ufukta/altında: doğrudan güneş ve gölge yok' : 'Gece: güneş yok') + (sun.hour != null ? `\nGüneş saati ${E.fmtH(sun.hour)} · doğuş ${E.fmtH(sun.sr)} · batış ${E.fmtH(sun.ss)}` : '') + (sun.rel != null && sun.phase === 'day' ? `\nCepheye göre: ${Math.abs(sun.rel) <= 25 ? 'karşıdan' : Math.abs(sun.rel) > 105 ? 'arkadan (cephe gölgede)' : (sun.rel > 0 ? 'soldan' : 'sağdan') + (Math.abs(sun.rel) > 75 ? ', sıyırarak' : ', çapraz')}` : '');
    const sb = $('#sunBox'); if (sb) { sb.textContent = ''; sb.append(sunSVG(sun)); }
  }
  function svg(tag, at, ...kids) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); kids.forEach(c => e.append(c.nodeType ? c : document.createTextNode(c))); return e; }
  function sunSVG(sun) {
    const s = svg('svg', { viewBox: '0 0 360 150', class: 'sun', role: 'img', 'aria-label': 'Güneş konumu diyagramı: solda plan, sağda yükseklik' });
    const cx = 75, cy = 76, Rr = 56, T = (x, y, t, a) => svg('text', Object.assign({ x, y, fill: '#8a929d', 'font-size': 9.5, 'font-family': 'IBM Plex Mono, monospace', 'text-anchor': 'middle' }, a || {}), t);
    s.append(svg('circle', { cx, cy, r: Rr, fill: '#15171a', stroke: '#383d45' }), svg('circle', { cx, cy, r: Rr / 2, fill: 'none', stroke: '#2a2e34', 'stroke-dasharray': '2 3' }), T(cx, 13, 'N'), T(cx + Rr + 9, cy + 3, 'E'), T(cx, cy + Rr + 13, 'S'), T(cx - Rr - 9, cy + 3, 'W'));
    const fi = A.COMPASS.indexOf(S.light.facing), fa = fi < 0 ? null : fi * 45;
    const g = svg('g', { transform: `rotate(${fa == null ? 0 : fa} ${cx} ${cy})` });
    g.append(svg('rect', { x: cx - 17, y: cy - 9, width: 34, height: 18, fill: '#2e3339', stroke: '#8a929d' }));
    if (fa != null) g.append(svg('line', { x1: cx - 17, y1: cy - 9, x2: cx + 17, y2: cy - 9, stroke: '#5ba8d9', 'stroke-width': 3 }), svg('path', { d: `M${cx - 5} ${cy - 40} L${cx + 5} ${cy - 40} L${cx} ${cy - 30} Z`, fill: '#5ba8d9' }));
    s.append(g);
    if (sun) {
      const a = sun.az * Math.PI / 180, rr = Rr * (1 - Math.max(0, Math.min(90, sun.el)) / 90), sx = cx + rr * Math.sin(a), sy = cy - rr * Math.cos(a), day = sun.phase === 'day';
      if (day) s.append(svg('line', { x1: cx, y1: cy, x2: cx - Math.min(Rr, 14 * Math.min(4, sun.ratio)) * Math.sin(a), y2: cy + Math.min(Rr, 14 * Math.min(4, sun.ratio)) * Math.cos(a), stroke: '#0a0b0c', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: .8 }));
      s.append(svg('line', { x1: sx, y1: sy, x2: cx, y2: cy, stroke: '#e8a33d', 'stroke-dasharray': '3 3', opacity: day ? 1 : .35 }), svg('circle', { cx: sx, cy: sy, r: 6, fill: day ? '#e8a33d' : '#4a4030', stroke: '#15171a' }));
      const ox = 215, oy = 118, L = 110, e = Math.max(-18, sun.el) * Math.PI / 180;
      s.append(svg('line', { x1: ox - 14, y1: oy, x2: ox + L + 14, y2: oy, stroke: '#8a929d' }), svg('path', { d: `M${ox + L} ${oy} A${L} ${L} 0 0 0 ${ox} ${oy - L}`, fill: 'none', stroke: '#2a2e34', 'stroke-dasharray': '2 3' }),
        svg('rect', { x: ox - 9, y: oy - 26, width: 18, height: 26, fill: '#2e3339', stroke: '#8a929d' }));
      const ex = ox + L * Math.cos(e), ey = oy - L * Math.sin(e);
      if (day) s.append(svg('line', { x1: ox, y1: oy, x2: ox - Math.min(40, 26 * sun.ratio), y2: oy, stroke: '#0a0b0c', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      s.append(svg('line', { x1: ex, y1: ey, x2: ox, y2: oy - 26, stroke: '#e8a33d', 'stroke-dasharray': '3 3', opacity: day ? 1 : .35 }), svg('circle', { cx: ex, cy: ey, r: 6, fill: day ? '#e8a33d' : '#4a4030', stroke: '#15171a' }), T(Math.min(ex + 2, 338), Math.max(10, ey - 10), Math.round(sun.el) + '°', { fill: '#e8a33d' }), T(ox + L / 2, 146, 'yükseklik kesiti'));
    } else s.append(T(250, 76, 'Saat seçilmedi'));
    s.append(T(cx, 146, fa == null ? 'plan · cephe yönü girilmedi' : 'plan · mavi kenar = ana cephe, ▼ kamera'));
    return s;
  }

  // ---------- material zones ----------
  function renderMat(b) {
    if (!S.zones.some(z => z.id === ui.zone)) ui.zone = S.zones[0] ? S.zones[0].id : null;
    b.append(h('div', { class: 'zchips' }, S.zones.map((z, i) => h('button', { type: 'button', class: 'zchip', 'aria-pressed': z.id === ui.zone ? 'true' : 'false', onclick: () => { ui.zone = z.id; renderRight(); } }, h('em', null, i + 1), h('i', { style: 'background:' + E.zoneEff(z, attach(S)).hex }), A.t(z.name || 'Zone'), z.rect && h('em', { title: 'görselde işaretli' }, '▣'))),
      btn('+ Bölge ekle', () => { const used = S.zones.map(z => z.name), nm = A.ZONE_NAMES.find(n => !used.includes(n)) || 'Custom Zone'; const z = A.newZone(nm, 'Concrete', 'Fair-Faced Concrete'); S.zones.push(z); ui.zone = z.id; changed(true); })));
    const z = S.zones.find(z => z.id === ui.zone);
    if (!z) { b.append(h('p', { class: 'hint' }, 'Binanın farklı yüzeylerine ayrı malzeme atamak için bölge ekle. Her bölge prompt’ta kendi fiziksel tanımıyla yer alır.')); return; }
    const e = E.zoneEff(z, attach(S)), idx = S.zones.indexOf(z);
    const customs = lib.customMaterials.filter(c => c.family === z.family);
    const types = A.MATERIALS[z.family].items.map(i => i[0]).concat(customs.map(c => c.name));
    const resetPbr = () => { ['rough', 'metal', 'ior', 'trans'].forEach(k => (z[k] = null)); z.color = ''; z.fam = {}; };
    b.append(section('Bölge ' + (idx + 1), [
      h('div', { class: 'f' }, h('label', { class: 'lbl', for: 'zname' }, 'Bölge adı', h('span', { class: 'en' }, 'İngilizce kalır: prompt’a aynen girer')), h('div', { class: 'ctl' }, h('input', { type: 'text', id: 'zname', list: 'znames', value: z.name, oninput: ev => { z.name = ev.target.value; changed(); } }), h('datalist', { id: 'znames' }, A.ZONE_NAMES.map(n => h('option', { value: n }))))),
      h('div', { class: 'f' }, h('label', { class: 'lbl', for: 'zfam' }, 'Malzeme ailesi'), h('div', { class: 'ctl' }, h('select', { id: 'zfam', onchange: ev => { z.family = ev.target.value; z.type = A.MATERIALS[z.family].items[0][0]; resetPbr(); changed(true); } }, Object.keys(A.MATERIALS).map(f => h('option', { value: f, selected: f === z.family }, A.t(f)))))),
      h('div', { class: 'f' }, h('label', { class: 'lbl', for: 'ztype' }, 'Malzeme'), h('div', { class: 'ctl' }, h('select', { id: 'ztype', onchange: ev => { z.type = ev.target.value; resetPbr(); const c = customs.find(c => c.name === z.type); if (c && c.zone) Object.assign(z, clone(c.zone)); changed(true); } }, types.map(t => h('option', { value: t, selected: t === z.type }, (A.TR[t] ? A.TR[t] + ' — ' + t : t) + (customs.some(c => c.name === t) ? ' (özel)' : '')))))),
      h('div', { class: 'swatch', style: `background:${e.hex}`, title: 'Etkin temel renk' }),
      fields([{ k: 'color', l: 'Base Color / Albedo', t: 'col', d: '', b: 1 }], z, { idp: 'z', eff: () => e.hex }),
      h('p', { class: 'hint', style: 'margin:0' }, e.lib.desc),
      h('div', { class: 'row' }, img.url ? btn(z.rect ? 'Yeniden işaretle' : 'Görselde işaretle', () => { ui.draw = z.id; setView('center'); renderCenter(); }, z.rect ? '' : 'pri') : h('span', { class: 'hint' }, 'İşaretlemek için önce görsel yükle.'),
        z.rect && btn('İşareti sil', () => { z.rect = null; changed(true); renderCenter(); }, 'sm'), btn('Bölgeyi sil', () => { snapshot(); S.zones.splice(idx, 1); ui.zone = null; changed(true); renderCenter(); toast('Bölge silindi.', 'Geri al', undo); }, 'sm danger'))
    ]));
    b.append(section('Fiziksel Yüzey Ayarları (PBR)', [h('p', { class: 'hint', style: 'margin:0' }, 'Dokunulmamış değerler kütüphane varsayılanıdır. Değiştirdiğin her değer hem prompt’ta nitel tanıma, hem Engine Sheet’te sayıya dönüşür. Albedo = Base Color, Alpha = Opacity, Reflection = Specular, Refraction = IOR + Transmission olarak birleştirildi.'),
      fields(A.PBR_FIELDS, z, { idp: 'zp', eff: k => e[k] })]));
    const ff = A.FAMILY_FIELDS[z.family] || [];
    if (ff.length) b.append(section(A.t(z.family) + ' Kontrolleri', fields(ff, z.fam, { idp: 'zf', all: false })));
    b.append(section('Özel malzeme', [h('p', { class: 'hint', style: 'margin:0' }, 'Bu bölgenin tüm ayarlarını adlandırıp kütüphaneye kaydet; diğer projelerde de bu ailede görünür.'),
      h('div', { class: 'row' }, h('input', { type: 'text', placeholder: 'malzeme adı', 'aria-label': 'Özel malzeme adı', value: ui.matName, style: 'flex:1', oninput: ev => (ui.matName = ev.target.value) }), btn('Kaydet', () => {
        const n = ui.matName.trim(); if (!n) return toast('Önce bir malzeme adı yaz.'); if (A.MATERIALS[z.family].items.some(i => i[0] === n)) return toast('Bu ad kütüphanede var.');
        const zc = clone(z); ['id', 'name', 'family', 'type', 'rect'].forEach(k => delete zc[k]);
        lib.customMaterials = lib.customMaterials.filter(c => !(c.family === z.family && c.name === n)).concat([{ family: z.family, name: n, hex: e.hex, rough: e.rough, metal: e.metal, trans: e.trans, ior: e.ior, desc: e.lib.desc, zone: zc }]);
        z.type = n; ui.matName = ''; saveLib(); changed(true); toast('Özel malzeme kaydedildi.');
      })),
      customs.length > 0 && h('div', { class: 'row' }, customs.map(c => btn('“' + c.name + '” sil', () => { lib.customMaterials = lib.customMaterials.filter(x => x !== c); saveLib(); changed(true); }, 'sm danger')))], false));
  }

  // ---------- bottom ----------
  function renderBottom() {
    const v = R.val;
    tabsInto($('#botTabs'), [['prompt', 'Master Prompt'], ['agent', 'Render Agent'], ['qc', 'Doğrulama', v.conflicts ? h('span', { class: 'dot CONFLICT' }) : null], ['map', 'Ayar → Talimat'], ['var', 'Variation Lab'], ['ver', 'Sürümler'], ['eng', 'Engine Sheet'], ['rh', 'Render Hattı']], ui.bottom, t => { ui.bottom = t; renderBottom(); });
    const b = $('#botBody'); b.textContent = '';
    ({ prompt: bPrompt, agent: A.agentTab, qc: bQc, map: bMap, var: bVar, ver: bVer, eng: bEng, rh: A.rhTab || (x => x.append(h('p', { class: 'hint' }, 'Render Hattı yüklenemedi.'))) })[ui.bottom](b);
  }
  function bPrompt(b) {
    const r = R.res, tr = ui.lang === 'tr';
    b.append(h('div', { class: 'row', style: 'margin-bottom:8px' },
      h('select', { 'aria-label': 'Çıktı türü', onchange: e => { ui.variant = e.target.value; compute(); renderBottom(); } }, Object.keys(E.VARIANTS).map(k => h('option', { value: k, selected: k === ui.variant }, A.t(E.VARIANTS[k])))),
      h('span', { class: 'seg' }, h('button', { type: 'button', 'aria-pressed': String(!tr), onclick: () => { ui.lang = 'en'; renderBottom(); } }, 'İngilizce çıktı'), h('button', { type: 'button', 'aria-pressed': String(tr), onclick: () => { ui.lang = 'tr'; renderBottom(); } }, 'Türkçe özet')),
      btn('Promptu kopyala', () => copy(r.text, 'Prompt'), 'pri'), caps.downloads && btn('TXT indir', () => saveFile(fname('_' + ui.variant + '.txt'), r.text)), caps.downloads && btn('JSON indir', exportJson),
      btn('Sürüm kaydet', () => { ui.bottom = 'ver'; renderBottom(); }), h('span', { class: 'hint', style: 'margin:0' }, `${r.words} kelime · ${E.PLATFORMS[r.platform]}`)));
    if (R.val.conflicts) b.append(h('div', { class: 'note bad' }, `${R.val.conflicts} çelişki çözülmedi. Prompt yine de üretildi, ancak çelişen ayarlar AI’ı kararsız bırakır. `, btn('Doğrulamayı aç', () => { ui.bottom = 'qc'; renderBottom(); }, 'sm')));
    b.append(h('details', { class: 'sec' }, h('summary', null, 'Bu platform hakkında'), h('div', { class: 'secb' }, r.notes.map(n => h('div', null, '• ' + n)))));
    if (tr) { b.append(h('p', { class: 'hint' }, 'Türkçe özet: her bölümün hangi ayarlardan üretildiğini gösterir. Hedef araca gidecek metin İngilizce çıktıdır.'), h('div', { class: 'blk' }, h('pre', { class: 'code' }, E.turkish(r)))); return; }
    r.blocks.forEach(bl => b.append(h('div', { class: 'blk' }, h('div', { class: 'bh' }, h('span', null, bl.tr + ' · ' + bl.title), btn('Bölümü kopyala', () => copy(bl.text, 'Bölüm'), 'sm')), h('pre', { class: 'code' }, bl.text))));
  }
  function bQc(b) {
    const v = R.val;
    b.append(h('p', { class: 'hint', style: 'margin-top:0' }, 'Prompt üretilmeden önce çalışan uyumluluk kontrolü. Her uyarının yanında, varsa tek tıkla çözümü bulunur.'));
    const fixes = [].concat(...Object.values(v.cats).map(c => c.issues.filter(i => i.sev === 'CONFLICT' && i.fix).map(i => i.fix.patch)));
    if (fixes.length) b.append(h('div', { class: 'row', style: 'margin-bottom:8px' }, btn(`${fixes.length} çelişkiyi önerilen çözümle düzelt`, () => applyPatch([].concat(...fixes)), 'pri'), h('span', { class: 'hint', style: 'margin:0' }, 'Yalnızca CONFLICT maddelerine dokunur; tek adımda geri alınabilir.')));
    b.append(h('div', { class: 'qc' }, Object.values(v.cats).map(c => h('div', { class: 'qcc ' + c.status }, h('header', null, A.t(c.label), h('span', { class: c.status }, c.status)),
      h('ul', null, c.all.length ? c.all.map(i => h('li', null, h('span', { class: 'sv ' + i.sev }, i.sev), i.msg, i.fix && [' ', btn(i.fix.label, () => applyPatch(i.fix.patch), 'sm')])) : h('li', { style: 'color:var(--dim)' }, 'Tutarsızlık bulunmadı.')),
      h('div', { style: 'margin-top:6px' }, btn(A.MODULE_TR[c.mod] + ' ayarlarını aç', () => { ui.mod = c.mod; setView('right'); renderRight(); }, 'sm'))))));
  }
  function bMap(b) {
    b.append(h('p', { class: 'hint', style: 'margin-top:0' }, 'Hangi ayarın hangi talimata dönüştüğü. Nötr bırakılan ayarlar prompt’a girmez ve burada görünmez.'));
    const tb = h('tbody');
    R.res.blocks.forEach(bl => { tb.append(h('tr', null, h('th', { colspan: 2 }, bl.title))); bl.lines.forEach(l => tb.append(h('tr', null, h('td', null, l.s.join('\n') || '—'), h('td', null, l.t)))); });
    b.append(h('div', { class: 'tw' }, h('table', { class: 'map', style: 'white-space:pre-wrap' }, tb)));
  }
  const AXES = { time: ['Zaman / Hava', () => Object.keys(A.TIME_VARIATIONS)], lighting: ['Lighting (gökyüzü)', () => A.fieldOf('light', 'sky').o], material: ['Material', () => { const z = S.zones.find(z => z.id === ui.varZone) || S.zones[0]; return z ? A.MATERIALS[z.family].items.map(i => i[0]) : []; }], facade: ['Facade', () => A.fieldOf('fac', 'system').o], landscape: ['Landscape', () => A.fieldOf('env', 'context').o], camera: ['Camera', () => Object.keys(A.CAMERA_PROFILES)] };
  function variantState(axis, opt) {
    const s = attach(migrate(serial(S))), skip = [];
    const put = (m, o) => { if (s.locks[m]) skip.push(A.MODULE_TR[m]); else Object.assign(s[m], clone(o)); };
    if (axis === 'time') { const p = A.TIME_VARIATIONS[opt]; put('light', p.light); put('wx', p.wx); }
    else if (axis === 'lighting') put('light', { sky: opt });
    else if (axis === 'facade') put('fac', { system: opt });
    else if (axis === 'landscape') put('env', { context: opt });
    else if (axis === 'camera') { if (s.locks.cam) skip.push('Kamera'); else { s.cam = Object.assign(A.moduleDefaults('cam'), clone(A.CAMERA_PROFILES[opt])); s.fid.locks = s.fid.locks.filter(l => l !== 'Camera Lock'); } }
    else if (axis === 'material') { const i = Math.max(0, S.zones.findIndex(z => z.id === ui.varZone)); if (s.locks.mat) skip.push('Malzeme'); else if (s.zones[i]) Object.assign(s.zones[i], { type: opt, rough: null, metal: null, ior: null, trans: null, color: '', fam: {} }); }
    return { s, skip };
  }
  function bVar(b) {
    const ax = ui.varAxis, opts = AXES[ax][1](), sel = (ui.varSel[ax] = (ui.varSel[ax] || []).filter(o => opts.includes(o)));
    b.append(h('p', { class: 'hint', style: 'margin-top:0' }, 'Aynı model için tek ekseni değiştirip diğer her şeyi sabit tutan prompt dizisi üretir. Kilitli modüller varyasyonda da değişmez.'));
    b.append(h('div', { class: 'row', style: 'margin-bottom:8px' }, h('label', { class: 'lbl', for: 'vax' }, 'Eksen'), h('select', { id: 'vax', onchange: e => { ui.varAxis = e.target.value; ui.varOut = []; renderBottom(); } }, Object.keys(AXES).map(k => h('option', { value: k, selected: k === ax }, AXES[k][0]))),
      ax === 'material' && S.zones.length > 0 && h('select', { 'aria-label': 'Bölge', onchange: e => { ui.varZone = e.target.value; ui.varSel.material = []; renderBottom(); } }, S.zones.map(z => h('option', { value: z.id, selected: z.id === (ui.varZone || S.zones[0].id) }, A.t(z.name) + ' (' + A.t(z.family) + ')')))));
    if (ax === 'camera') b.append(h('div', { class: 'note warn' }, 'Kamera varyasyonlarında Camera Lock o varyasyon için kapatılır; aksi halde kaynak görselin kamerası korunur. Yeni bakış açısında geometri sadakati düşer: mümkünse her açı için modelden ayrı görüntü al.'));
    if (!opts.length) { b.append(h('p', { class: 'hint' }, 'Bu eksen için önce bir malzeme bölgesi ekle.')); return; }
    b.append(h('div', { class: 'multi', style: 'margin-bottom:8px' }, opts.map(o => h('button', { type: 'button', 'aria-pressed': String(sel.includes(o)), onclick: () => { const i = sel.indexOf(o); if (i >= 0) sel.splice(i, 1); else sel.push(o); renderBottom(); } }, A.t(o))), h('button', { type: 'button', style: 'border-style:dashed', onclick: () => { ui.varSel[ax] = sel.length === opts.length ? [] : opts.slice(); renderBottom(); } }, sel.length === opts.length ? 'hiçbiri' : 'tümü')));
    b.append(h('div', { class: 'row', style: 'margin-bottom:8px' }, btn(`${sel.length} varyasyon üret`, () => {
      ui.varOut = sel.map(o => { const { s, skip } = variantState(ax, o), r = E.build(s, { variant: ui.variant }), v = E.validate(s); return { label: o, text: r.text, words: r.words, counts: v.counts, skip, state: serial(s) }; }); renderBottom();
    }, 'pri', { disabled: !sel.length }),
      ui.varOut.length > 0 && btn('Tümünü kopyala', () => copy(ui.varOut.map(o => `### ${o.label}\n\n${o.text}`).join('\n\n\n'), 'Tüm varyasyonlar')),
      ui.varOut.length > 0 && caps.downloads && btn('Tümünü TXT indir', () => saveFile(fname('_variations.txt'), ui.varOut.map(o => `### ${o.label}\n\n${o.text}`).join('\n\n\n'))),
      h('span', { class: 'hint', style: 'margin:0' }, 'Çıktı türü: ' + A.t(E.VARIANTS[ui.variant]))));
    ui.varOut.forEach(o => b.append(h('div', { class: 'blk' }, h('div', { class: 'bh' }, h('span', null, A.t(o.label) + ' · ' + o.words + ' kelime ', o.counts.CONFLICT ? h('span', { class: 'CONFLICT' }, o.counts.CONFLICT + ' kategori çelişkili') : h('span', { class: 'PASS' }, 'çelişki yok'), o.skip.length ? h('span', { class: 'WARNING' }, ' · kilitli: ' + o.skip.join(', ')) : null),
      h('span', { class: 'row' }, btn('Kopyala', () => copy(o.text, o.label), 'sm'), btn('Projeye uygula', () => { snapshot(); const keepImg = S.image; S = migrate(o.state); S.image = keepImg; renderAll(); markDirty(); toast('Varyasyon ayarları projeye uygulandı.', 'Geri al', undo); }, 'sm'))),
      h('details', null, h('summary', { style: 'padding:6px 8px;cursor:pointer;color:var(--dim)' }, 'Prompt’u göster'), h('pre', { class: 'code', style: 'padding:8px' }, o.text)))));
  }
  function bVer(b) {
    const vs = allVers.filter(v => v.pid === meta.id).sort((a, c) => c.ts - a.ts);
    b.append(h('div', { class: 'row', style: 'margin-bottom:8px' }, h('input', { type: 'text', placeholder: 'sürüm notu (örn. jüri öncesi, altın saat)', 'aria-label': 'Sürüm notu', value: ui.verLabel, style: 'flex:1;min-width:140px', oninput: e => (ui.verLabel = e.target.value) }),
      btn('Sürümü kaydet', async () => {
        if (Store.mode === 'pending') return toast('Kayıt servisi henüz hazır değil; birkaç saniye sonra dene.');
        const ts = Date.now(), d = { kind: 'version', pid: meta.id, ts, label: ui.verLabel.trim() || 'Sürüm ' + (vs.length + 1), platform: S.platform, variant: ui.variant, prompt: R.res.text, state: JSON.stringify(serial(S)) };
        try { await Store.set('ver_' + meta.id + '_' + ts, d); allVers.push(Object.assign({ _id: 'ver_' + meta.id + '_' + ts }, d)); ui.verLabel = ''; if (!projects.some(p => p.id === meta.id)) saveNow(); renderBottom(); toast('Sürüm kaydedildi.'); } catch (e) { toast(e && e.code === 'quota_exceeded' ? 'Kayıt alanı doldu; eski sürümleri sil.' : 'Sürüm kaydedilemedi.'); }
      }, 'pri')));
    if (!vs.length) { b.append(h('p', { class: 'hint' }, 'Kaydedilen her sürüm, o anki promptu ve tüm ayarları saklar. İki sürümü A/B olarak seçip farkını görebilir, eski ayarlara dönebilirsin.')); return; }
    const tb = h('tbody');
    vs.forEach(v => tb.append(h('tr', null, h('td', null, new Date(v.ts).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })), h('td', null, v.label), h('td', null, (E.VARIANTS[v.variant] || v.variant) + ' · ' + (E.PLATFORMS[v.platform] || v.platform)),
      h('td', { style: 'white-space:nowrap' }, btn('A', () => { ui.cmpA = ui.cmpA === v._id ? null : v._id; renderBottom(); }, 'sm' + (ui.cmpA === v._id ? ' on' : '')), ' ', btn('B', () => { ui.cmpB = ui.cmpB === v._id ? null : v._id; renderBottom(); }, 'sm' + (ui.cmpB === v._id ? ' on' : '')), ' ', btn('Kopyala', () => copy(v.prompt, 'Sürüm promptu'), 'sm'), ' ',
        btn('Geri yükle', () => { try { snapshot(); const keepImg = S.image; S = migrate(JSON.parse(v.state)); S.image = keepImg; renderAll(); markDirty(); toast('Sürüm ayarları geri yüklendi.', 'Geri al', undo); } catch (e) { toast('Sürüm verisi okunamadı.'); } }, 'sm'), ' ',
        btn('Sil', async () => { try { await Store.del(v._id); allVers = allVers.filter(x => x !== v); renderBottom(); } catch (e) { toast('Silinemedi.'); } }, 'sm danger')))));
    b.append(h('div', { class: 'tw' }, h('table', { class: 'rep' }, h('thead', null, h('tr', null, h('th', null, 'Zaman'), h('th', null, 'Not'), h('th', null, 'Tür'), h('th', null, 'Compare / işlemler'))), tb)));
    const a = vs.find(v => v._id === ui.cmpA), c = vs.find(v => v._id === ui.cmpB);
    if (a && c) { const d = E.diff(a.prompt, c.prompt), n = d.filter(x => x[0] !== ' ').length; b.append(h('h3', { class: 'gh' }, `Compare Versions — A: ${a.label} → B: ${c.label} (${n} farklı satır)`), h('div', { class: 'blk' }, h('pre', { class: 'code diff', style: 'padding:6px 0' }, d.map(x => h('span', { class: x[0] === '-' ? 'a' : x[0] === '+' ? 'b' : '' }, (x[0] === ' ' ? '  ' : x[0] + ' ') + (x[1] || ' ')))))); }
    else b.append(h('p', { class: 'hint' }, 'Karşılaştırmak için bir sürümde A, diğerinde B’ye bas.'));
  }
  function bEng(b) {
    const t = E.engineSheet(attach(S));
    b.append(h('p', { class: 'hint', style: 'margin-top:0' }, 'REF işaretli parametreler ve hesaplanan değerler. AI aracı bunları uygulayamaz; aynı sahneyi Blender, V-Ray ya da Corona’da kurarken elle girilecek referanstır.'),
      h('div', { class: 'row', style: 'margin-bottom:8px' }, btn('Kopyala', () => copy(t, 'Engine Sheet')), caps.downloads && btn('TXT indir', () => saveFile(fname('_engine.txt'), t))), h('div', { class: 'blk' }, h('pre', { class: 'code', style: 'padding:8px' }, t)));
  }

  A.app = { annotatedCanvas, fname, variant: () => ui.variant, h, btn, S: () => S, setS: s => { S = s; }, R: () => R, ui, caps, img, snapshot, undo, toast, copy, saveFile, markDirty, renderAll, renderBottom: () => renderBottom(), setView, store: Store, use };

  // ---------- boot ----------
  ui.zone = S.zones[0].id; setView('center'); renderAll(); setSave('bağlanıyor…');
  Store.init().then(async () => {
    let docs = null;
    try { docs = await Store.all(); } catch (e) { setSave('kayıtlar okunamadı; yeniden açmayı dene'); }
    if (docs) {
      const l = docs.find(d => d._id === 'library');
      if (l) { try { lib.customMaterials = JSON.parse(l.customMaterials || '[]'); lib.userPresets = JSON.parse(l.userPresets || '{}'); } catch (e) { } }
      projects = docs.filter(d => d.kind === 'project').map(d => ({ id: d._id.replace(/^proj_/, ''), name: String(d.name || 'Adsız'), updated: +d.updated || 0, state: d.state }));
      allVers = docs.filter(d => d.kind === 'version');
      if (projects.length && !ui.dirty) openProject(projects.slice().sort((a, b) => b.updated - a.updated)[0].id);
      else { setSave(ui.dirty ? 'bekliyor…' : 'örnek proje · henüz kaydedilmedi'); renderAll(); }
      bridgeInit();
      if (A.rh) A.rh.init();
      if (Store.timedOut) toast('Hesap kaydına ulaşılamadı; bu oturumda projeler bu cihazda saklanıyor.', null, null, 7000);
    }
  });
  // keep loaded project state for the list (openProject reads p.state); refresh it on save
  const _set = Store.set.bind(Store);
  Store.set = (id, data) => _set(id, data).then(() => { if (data.kind === 'project') { const p = projects.find(p => 'proj_' + p.id === id); if (p) p.state = data.state; else projects.push({ id: id.replace(/^proj_/, ''), name: data.name, updated: data.updated, state: data.state }); } });
  use('sample').then(s => { caps.sample = s; if (s && s.limits) s.limits().then(l => { caps.img = !!(l && l.images); renderCenter(); }).catch(() => renderCenter()); else renderCenter(); });
  // desktop app: own icon and window size inside the installed app; an install/open button elsewhere
  function drawIcon() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#1d2024'; g.beginPath(); g.roundRect(0, 0, 256, 256, 56); g.fill();
    g.fillStyle = '#e8a33d'; g.beginPath(); g.arc(178, 84, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d8dce2'; g.fillRect(52, 118, 96, 90); g.fillStyle = '#8a929d'; g.fillRect(148, 150, 60, 58);
    g.fillStyle = '#1d2024'; for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) g.fillRect(64 + q * 28, 130 + r * 26, 16, 14);
    g.fillStyle = '#5ba8d9'; g.fillRect(40, 208, 180, 8);
    return c.toDataURL('image/png');
  }
  use('desktop').then(async d => {
    if (!d) return;
    try { if (d.app && d.app.dock) d.app.dock.setIcon(drawIcon()).catch(() => { }); } catch (e) { }
    if (d.fs && d.childProcess) { caps.desktop = d; if (ui.bottom === 'agent') renderBottom(); }
    if (d.window) {
      // size the window once only: repeating setOptions with options the window does not hold reloads the page
      let done = true; try { done = localStorage.getItem('avs:winset') === '1'; if (!done) localStorage.setItem('avs:winset', '1'); } catch (e) { }
      if (!done) d.window.setOptions({ width: 1480, height: 940, minWidth: 760, minHeight: 560 }).catch(() => { });
      return;
    }
    const b = $('#installBtn');
    const offer = st => {
      if (st === 'opened' || st === 'cancelled') return;
      const open = st === 'installed' && d.install.open;
      if (!(open || st === 'available')) { b.hidden = true; return; }
      b.hidden = false; b.textContent = open ? 'Masaüstü uygulamasını aç' : 'Masaüstü uygulaması olarak kur';
      b.onclick = () => d.install[open ? 'open' : 'request']().then(offer, () => toast('İşlem tamamlanamadı.'));
    };
    try { offer(await d.install.state()); } catch (e) { }
  });
  use('assets').then(x => { assetsApi = x; syncAsset(); });
  use('downloads').then(d => { caps.downloads = d; if (d) { renderCenter(); renderBottom(); if (ui.left === 'proj') renderLeft(); } });
})();
