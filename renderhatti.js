/* ARCHVIZ MASTER STUDIO — Render Hattı: Blender (Cycles) iş emirleri, teslim edilen renderlar, hoca kriterleri, insan katmanı promptu.
   Kalıcı veri: kullanıcının özel koleksiyonundaki tek belge "renderhatti" (db), yoksa localStorage "avs:rh".
   Belge alanları: jobs[], gallery[], cams[] (isteğe bağlı), criteria{} (isteğe bağlı), updated. */
(function (root) {
  'use strict';
  const A = root.AVS;
  const DOC = 'renderhatti', LS = 'avs:rh';
  const STATUSES = ['bekliyor', 'render ediliyor', 'teslim'];
  const MOODS = {
    kapali: { ad: 'Yağmur sonrası kapalı gündüz', desc: 'Islak zemin, su birikintisi yansımaları, düz gri bulutlu gök, düşük doygunluk, sıcak iç ışık.', def: { islakZemin: true, isikliDerz: false, icIsik: 45, sis: 30 }, en: 'soft overcast daylight after rain, flat grey sky, wet ground with puddle reflections, desaturated colours, warm interior light visible through the glass' },
    mavi: { ad: 'Yağmur sonrası mavi saat', desc: 'Alacakaranlık, ıslak zemin, camdan taşan sıcak iç ışık, ışıklı 100 mm cephe derzleri, komşu pencereler kısmen yanık.', def: { islakZemin: true, isikliDerz: true, icIsik: 80, sis: 20 }, en: 'blue hour dusk after rain, deep blue sky, wet ground with puddle reflections of warm windows, warm interior light glowing through the glass' },
    altin: { ad: 'Altın saat', desc: 'Alçak, sıcak güneş; uzun yumuşak gölgeler; kuru zemin.', def: { islakZemin: false, isikliDerz: false, icIsik: 25, sis: 15 }, en: 'golden hour, low warm sun from the side, long soft shadows, dry ground' }
  };
  const DEF_CAMS = [
    { ad: 'ANA GİRİŞ', x: 26, y: -46, z: 1.1, tx: 13, ty: -25, lens: 20 },
    { ad: 'KUŞBAKIŞI GD', x: 75, y: -75, z: 48, tx: 8, ty: 0, lens: 35 },
    { ad: 'KUŞBAKIŞI GB', x: -45, y: -60, z: 40, tx: 8, ty: 2, lens: 35 },
    { ad: 'CEPHE KÖŞE', x: 3, y: -33, z: 1.4, tx: -3, ty: -25, lens: 18 },
    { ad: 'AVLU KD', x: 26, y: 26, z: 16, tx: 9, ty: 7, lens: 28 },
    { ad: 'AVLU KB', x: -12, y: 24, z: 18, tx: 8, ty: 8, lens: 28 }
  ];
  const RES = [['2400x1350', '2400 × 1350 (hızlı)'], ['3840x2160', '3840 × 2160 (4K, teslim)'], ['1920x1080', '1920 × 1080 (taslak)']];
  const CRIT = [
    { id: 'wet', tr: 'Yağmur sonrası ıslak zemin ve su birikintisi yansımaları', en: 'wet ground after rain with puddles that clearly reflect the building and lights' },
    { id: 'overcast', tr: 'Kapalı havanın yumuşak, gölgesiz ışığı', en: 'soft, diffuse overcast light without hard sun shadows (for dusk renders: soft even sky light)' },
    { id: 'widecam', tr: 'Çok geniş açılı, alçak (göz hizası altı) kamera', en: 'very wide-angle camera placed low, near or below eye level, with straight verticals' },
    { id: 'people', tr: '30+ gerçekçi insan; hareket bulanıklığı, şemsiyeler', en: 'more than 30 realistic people at correct scale, some walking with slight motion blur, some with umbrellas' },
    { id: 'desat', tr: 'Doygunluğu düşük, sakin renk paleti', en: 'desaturated, restrained colour palette without oversaturated greens or blues' },
    { id: 'warm', tr: 'Camdan görünen sıcak iç mekân ışığı', en: 'warm interior light visible through the glazing, contrasting with the cool exterior' },
    { id: 'mist', tr: 'Sis / derinlik hissi (atmosferik perspektif)', en: 'light mist and atmospheric depth: background elements softer and lighter than the foreground' }
  ];
  const PEOPLE_LIGHT = {
    kapali: 'soft overcast daylight just after rain: no hard shadows, only soft contact shadows under feet; the wet ground and puddles show each person\'s blurred reflection',
    mavi: 'blue hour just after rain: cool ambient sky light with warm light spilling from the building\'s windows onto people near the facade; the wet ground and puddles show each person\'s reflection',
    altin: 'golden hour: low warm sun matching the existing shadow direction in the image; each person casts a long soft shadow in that same direction'
  };
  const PEOPLE_COUNT = { az: '10 to 15', orta: '20 to 30', cok: 'more than 30' };

  const rh = (A.rh = {
    data: { jobs: [], gallery: [], cams: null, criteria: null },
    mode: 'pending', ready: false, exists: false, ref: null, chain: Promise.resolve(), err: '',
    draft: null, people: { light: 'mavi', count: 'cok', umbrellas: true, blur: true }
  });
  const fresh = () => ({ mood: 'mavi', cams: [0], res: '2400x1350', spp: 512, opts: Object.assign({ insanKatmani: true }, MOODS.mavi.def), note: '' });
  rh.draft = fresh();

  // ---------- helpers ----------
  const app = () => A.app;
  const arr = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
  const num = (v, d) => { const n = Number(v); return isFinite(n) ? n : d; };
  const cams = () => (Array.isArray(rh.data.cams) && rh.data.cams.length ? rh.data.cams : DEF_CAMS);
  const critOn = () => Object.assign({}, ...CRIT.map(c => ({ [c.id]: true })), rh.data.criteria && typeof rh.data.criteria === 'object' ? rh.data.criteria : {});
  const pad = n => String(n).padStart(2, '0');
  const stamp = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`; };
  const when = v => { const d = new Date(v); return isNaN(d) ? String(v || '') : d.toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  const okImg = u => typeof u === 'string' && (/^\/_blob\/[A-Za-z0-9_\-.~:]+$/.test(u) || /^data:image\/(png|jpeg|webp);base64,/.test(u));
  const newId = () => 'is_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const rerender = () => { if (app() && app().ui.bottom === 'rh') app().renderBottom(); };

  rh.activeCriteria = () => { const on = critOn(); return CRIT.filter(c => on[c.id]); };
  rh.criterion = id => CRIT.find(c => c.id === id) || null;

  // ---------- storage ----------
  function take(d) {
    d = d || {};
    rh.data = { jobs: arr(d.jobs), gallery: arr(d.gallery), cams: Array.isArray(d.cams) ? arr(d.cams) : null, criteria: d.criteria && typeof d.criteria === 'object' ? d.criteria : null };
  }
  rh.init = function () {
    const St = app().store;
    if (St.mode === 'db' && St.col) {
      rh.mode = 'db'; rh.ref = St.col.doc(DOC);
      const t = setTimeout(() => { if (!rh.ready) { rh.err = 'Render Hattı kaydına ulaşılamadı; değişiklikler bu oturumda kalır.'; rerender(); } }, 10000);
      rh.ref.onSnapshot(snap => {
        const fromCache = !!(snap.metadata && snap.metadata.fromCache);
        if (!snap.exists && fromCache && !rh.ready) return;
        clearTimeout(t); rh.err = '';
        const keep = rh.data, before = JSON.stringify(keep);
        rh.exists = !!snap.exists; take(snap.exists ? snap.data() : {});
        const first = !rh.ready; rh.ready = true;
        if (!first && JSON.stringify(rh.data) === before) { rh.data = keep; return; }
        rerender();
      }, () => { clearTimeout(t); rh.err = 'Render Hattı kaydı okunamadı.'; rerender(); });
    } else {
      rh.mode = 'local';
      try { take(JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { take({}); }
      rh.ready = true; rerender();
    }
  };
  // writes only the named fields, so Claude's own writes to other fields are never overwritten
  function save(fields) {
    Object.assign(rh.data, fields);
    const out = Object.assign({}, fields, { updated: Date.now() });
    rh.chain = rh.chain.catch(() => { }).then(async () => {
      if (rh.mode === 'db' && rh.ref) {
        if (rh.exists) { try { await rh.ref.update(out); return; } catch (e) { if (!e || e.code !== 'not-found') throw e; } }
        const full = { kind: 'renderhatti', jobs: rh.data.jobs, gallery: rh.data.gallery, updated: out.updated };
        if (rh.data.cams) full.cams = rh.data.cams; if (rh.data.criteria) full.criteria = rh.data.criteria;
        await rh.ref.set(full); rh.exists = true;
      } else { try { localStorage.setItem(LS, JSON.stringify(rh.data)); } catch (e) { } }
    }).catch(e => app().toast('Render Hattı kaydedilemedi (' + (e && e.code || 'hata') + ').'));
    return rh.chain;
  }
  let camT;
  const saveCams = () => { clearTimeout(camT); camT = setTimeout(() => save({ cams: rh.data.cams }), 700); };

  // ---------- jobs ----------
  function makeJob(ci) {
    const d = rh.draft, c = cams()[ci], m = MOODS[d.mood], [w, hh] = d.res.split('x').map(Number);
    return { id: newId(), created: new Date().toISOString(), proje: app().S().project.name || '', mood: { id: d.mood, ad: m.ad },
      camera: { ad: String(c.ad), x: num(c.x, 0), y: num(c.y, 0), z: num(c.z, 1.6), tx: num(c.tx, 0), ty: num(c.ty, 0), lens: num(c.lens, 24) },
      res: { w, h: hh }, spp: Math.max(16, Math.min(8192, Math.round(num(d.spp, 512)))),
      opts: { islakZemin: !!d.opts.islakZemin, isikliDerz: !!d.opts.isikliDerz, icIsik: num(d.opts.icIsik, 50), sis: num(d.opts.sis, 20), insanKatmani: !!d.opts.insanKatmani },
      note: String(d.note || '').slice(0, 500), status: 'bekliyor' };
  }
  function addJobs() {
    if (!rh.ready) return app().toast('Kayıt henüz bağlanmadı; birkaç saniye sonra tekrar dene.');
    const sel = rh.draft.cams.filter(i => cams()[i]);
    if (!sel.length) return app().toast('En az bir kamera seç.');
    const jobs = sel.map(makeJob);
    save({ jobs: rh.data.jobs.concat(jobs) }).then(() => app().toast(jobs.length + ' iş emri Claude için kaydedildi.'));
    rerender();
  }
  function cleanJob(j) {
    const c = j.camera || {}, m = j.mood || {}, o = j.opts || {}, r = j.res || {};
    const mid = MOODS[m.id] ? m.id : Object.keys(MOODS).find(k => MOODS[k].ad === m.ad || MOODS[k].ad === m) || 'mavi';
    return { id: typeof j.id === 'string' && j.id ? j.id.slice(0, 40) : newId(), created: typeof j.created === 'string' ? j.created.slice(0, 40) : new Date().toISOString(), proje: String(j.proje || '').slice(0, 120),
      mood: { id: mid, ad: MOODS[mid].ad }, camera: { ad: String(c.ad || 'KAMERA').slice(0, 40), x: num(c.x, 0), y: num(c.y, 0), z: num(c.z, 1.6), tx: num(c.tx, 0), ty: num(c.ty, 0), lens: num(c.lens, 24) },
      res: { w: Math.round(num(r.w, 2400)), h: Math.round(num(r.h, 1350)) }, spp: Math.round(num(j.spp, 512)),
      opts: { islakZemin: !!o.islakZemin, isikliDerz: !!o.isikliDerz, icIsik: num(o.icIsik, 50), sis: num(o.sis, 20), insanKatmani: !!o.insanKatmani },
      note: String(j.note || '').slice(0, 500), status: STATUSES.includes(j.status) ? j.status : STATUSES.includes(j.durum) ? j.durum : 'bekliyor' };
  }
  const ascii = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/İ/g, 'I').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
  const KISI = { az: '10-15', orta: '20-30', cok: '30+' };
  function exportObj(jobs) {
    const p = rh.people, crit = rh.activeCriteria();
    return { format: 'archviz-is', surum: 2, proje: app().S().project.name || 'PROJE', kaynakUygulama: 'claude-archviz-planner', olusturma: new Date().toISOString(),
      isler: jobs.map((j, i) => {
        const pl = rh.people; const keep = pl.light; pl.light = j.mood.id; const ip = peoplePrompt(); pl.light = keep;
        return { id: 'IS_' + String(i + 1).padStart(2, '0'), kaynakId: j.id, oncelik: i + 1, mood: { id: j.mood.id, ad: j.mood.ad }, camera: Object.assign({}, j.camera, { ad: ascii(j.camera.ad) || 'KAMERA' }),
          res: j.res, spp: j.spp, opts: Object.assign({}, j.opts, { kisiSayisi: KISI[p.count] || '20-30', hareketBulanikligi: !!p.blur, semsiye: !!p.umbrellas }),
          maskeOnerisi: { zeminYukseklikOrani: j.camera.z > 10 ? 0.7 : 0.42, korumaNotu: 'Bina cephesine, cam derzlerine ve çatı hattına kesinlikle dokunma.' },
          insanPromptu: j.opts.insanKatmani ? ip : '', note: j.note || '', durum: j.status };
      }),
      kriterler: crit.map(c => c.tr),
      kural: 'Keep every non-person pixel identical to the input: building, glass, facade joints, sky, ground, trees, camera and framing must not change. Do not add text, logos, signs, lamps or new objects.' };
  }
  function exportJobs(jobs) {
    const a = app(), txt = JSON.stringify(exportObj(jobs), null, 2), fn = 'archviz-is_' + (ascii(a.S().project.name) || 'PROJE') + '_' + stamp().replace(/[^0-9A-Za-z_-]/g, '') + '.json';
    if (a.caps.downloads) a.saveFile(fn, txt); else a.copy(txt, 'İş emri JSON’u');
  }
  function importFile(file) {
    if (!file) return;
    const fr = new FileReader();
    fr.onload = () => {
      let o; try { o = JSON.parse(fr.result); } catch (e) { return app().toast('JSON okunamadı.'); }
      const list = Array.isArray(o) ? o : Array.isArray(o.isler) ? o.isler : Array.isArray(o.jobs) ? o.jobs : o && o.camera ? [o] : null;
      if (!list || !list.length) return app().toast('Dosyada iş emri bulunamadı.');
      const have = new Set(rh.data.jobs.map(j => j.id)), add = list.filter(j => j && typeof j === 'object').map(cleanJob).filter(j => !have.has(j.id)).slice(0, 100);
      if (!add.length) return app().toast('Bu iş emirleri zaten kuyrukta.');
      save({ jobs: rh.data.jobs.concat(add) }).then(() => app().toast(add.length + ' iş emri içe aktarıldı.')); rerender();
    };
    fr.readAsText(file);
  }

  // ---------- gallery → inspector ----------
  function openInInspector(g) {
    const a = app(), ag = A.agent;
    if (!okImg(g.url)) return a.toast('Bu render uygulama içinde açılamıyor (yalnız varlık ya da gömülü görsel).');
    const el = new Image();
    el.onload = () => {
      const sc = Math.min(1, 1600 / Math.max(el.width, el.height)), c = document.createElement('canvas');
      c.width = Math.round(el.width * sc); c.height = Math.round(el.height * sc); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
      let url; try { url = c.toDataURL('image/jpeg', 0.9); } catch (e) { return a.toast('Görsel okunamadı.'); }
      ag.out = { canvas: c, url, name: String(g.title || 'Blender render') }; ag.report = null; ag.mode = 'qa'; a.ui.bottom = 'agent'; a.renderBottom();
      const bb = document.getElementById('botBody'); if (bb) bb.scrollTop = 0;
      a.toast('Render, Render Denetimi’ne yüklendi.');
    };
    el.onerror = () => a.toast('Görsel yüklenemedi.');
    el.src = g.url;
  }

  // ---------- people layer prompt ----------
  function peoplePrompt() {
    const p = rh.people;
    return `Add people only. The attached image is a finished architectural render and is final: treat it as a fixed background plate.

TASK: insert ${PEOPLE_COUNT[p.count]} realistic pedestrians into the existing open ground areas (pavements, plaza, entrance forecourt), at correct scale (an adult is about 1.75 m; the entrance door is about 2.1 m) and in correct perspective for this camera.

LIGHT: match the scene exactly — ${PEOPLE_LIGHT[p.light]}. Skin, clothing and hair take the same colour temperature, contrast and grain as the rest of the image. Desaturated, muted clothing colours (greys, navy, black, beige, olive), autumn-winter jackets and coats.
${p.umbrellas ? 'Some people carry open or folded umbrellas.\n' : ''}${p.blur ? 'Walking people show slight, natural motion blur on legs and arms; standing people are sharp.\n' : ''}Mix of students, adults and a few elderly people; small groups and individuals; walking, talking, standing near the entrance. Nobody looks at the camera. No posed models.

DO NOT CHANGE ANYTHING ELSE. Do not alter the building, facade, joints, windows, glass, reflections in the glass, interior lights, roof, sky, clouds, trees, ground, puddles (except the people's own reflections in them), lighting, colour grading, exposure, framing, camera position, focal length or resolution. Every pixel that is not a person, a person's contact shadow or a person's reflection must stay identical to the input. No vehicles, no animals, no signs, no text, no logos, no watermark.`;
  }
  A.rhPeople = function (a, b) {
    const h = a.h, btn = a.btn, p = rh.people, ag = A.agent, d = a.caps.desktop, txt = peoplePrompt();
    const sel = (id, label, cur, opts, fn) => h('div', { class: 'f' }, h('label', { class: 'lbl', for: id }, label), h('div', { class: 'ctl' }, h('select', { id, onchange: e => { fn(e.target.value); a.renderBottom(); } }, opts.map(o => h('option', { value: o[0], selected: o[0] === cur }, o[1])))));
    b.append(h('details', { class: 'sec', open: true }, h('summary', null, 'İnsan katmanı · yalnız insan (hazır prompt)'), h('div', { class: 'secb' },
      h('p', { class: 'hint', style: 'margin:0' }, 'Blender render’ını Gemini’ye bu promptla ver: yalnızca insan eklenir. Bina pikselleri asla AI görüntüsünden alınmaz; Claude sonucu insan maskesiyle Blender render’ının üstüne birleştirir.'),
      sel('rhpL', 'Sahne ışığı', p.light, [['mavi', 'Yağmur sonrası mavi saat'], ['kapali', 'Yağmur sonrası kapalı gündüz'], ['altin', 'Altın saat']], v => (p.light = v)),
      sel('rhpC', 'Kişi sayısı', p.count, [['az', '10–15 kişi'], ['orta', '20–30 kişi'], ['cok', '30+ kişi (hoca referansı)']], v => (p.count = v)),
      h('div', { class: 'row' }, h('label', { class: 'lbl' }, h('input', { type: 'checkbox', class: 'sw', checked: p.umbrellas, onchange: e => { p.umbrellas = e.target.checked; a.renderBottom(); } }), 'Şemsiyeler'),
        h('label', { class: 'lbl' }, h('input', { type: 'checkbox', class: 'sw', checked: p.blur, onchange: e => { p.blur = e.target.checked; a.renderBottom(); } }), 'Hareket bulanıklığı')),
      h('div', { class: 'blk', style: 'margin:0' }, h('div', { class: 'bh' }, h('span', null, 'People-only prompt · İngilizce'), h('span', { class: 'row' },
        d && ag.gem.key && ag.out.canvas && ag.gemRender && btn('Çıktıya Gemini ile uygula', () => ag.gemRender(a, txt, [ag.out.canvas], 'insan'), 'sm'),
        btn('Kopyala', () => a.copy(txt, 'İnsan katmanı promptu'), 'sm pri'))), h('pre', { class: 'code', style: 'padding:8px;max-height:220px;overflow:auto' }, txt)))));
  };

  // ---------- tab ----------
  A.rhTab = function (b) {
    const a = app(), h = a.h, btn = a.btn, d = rh.draft, list = cams();
    if (rh.err) b.append(h('div', { class: 'note warn' }, rh.err));
    else if (!rh.ready) b.append(h('p', { class: 'hint', style: 'margin-top:0' }, 'Render Hattı kaydı yükleniyor…'));
    b.append(h('p', { class: 'hint', style: 'margin-top:0' }, 'ArchiCAD modeli → GLB → Blender Cycles. Burada iş emrini hazırla ve kaydet; Claude kuyruğu hesabından okuyup render alır, teslimleri aşağıya ekler. İnsanları yalnızca Gemini ekler, bina Blender’dan gelir.'));
    const fi = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: e => { importFile(e.target.files[0]); e.target.value = ''; } });
    b.append(fi);

    // --- job editor ---
    const m = MOODS[d.mood];
    const rng = (k, label, unit) => h('div', { class: 'f' }, h('label', { class: 'lbl', for: 'rh-' + k }, label), h('div', { class: 'ctl' },
      h('input', { type: 'range', id: 'rh-' + k, min: 0, max: 100, step: 5, value: d.opts[k], oninput: e => { d.opts[k] = +e.target.value; e.target.nextSibling.textContent = e.target.value + unit; } }), h('span', { class: 'unit', style: 'width:40px;text-align:right' }, d.opts[k] + unit)));
    const sw = (k, label) => h('div', { class: 'f' }, h('label', { class: 'lbl', for: 'rh-' + k }, label), h('div', { class: 'ctl' }, h('input', { type: 'checkbox', class: 'sw', id: 'rh-' + k, checked: !!d.opts[k], onchange: e => (d.opts[k] = e.target.checked) })));
    const camRows = list.map((c, i) => {
      const inp = (k, w) => h('input', { type: 'number', step: 'any', value: c[k], 'aria-label': c.ad + ' ' + k, style: 'width:' + (w || 60) + 'px', onchange: e => { const v = Number(e.target.value); if (!isFinite(v)) { e.target.value = c[k]; return; } if (!rh.data.cams) rh.data.cams = DEF_CAMS.map(x => Object.assign({}, x)); rh.data.cams[i][k] = v; saveCams(); } });
      return h('tr', { class: d.cams.includes(i) ? 'okk' : '' },
        h('td', null, h('input', { type: 'checkbox', class: 'sw', checked: d.cams.includes(i), 'aria-label': c.ad + ' seç', onchange: e => { d.cams = e.target.checked ? d.cams.concat(i) : d.cams.filter(x => x !== i); a.renderBottom(); } })),
        h('td', null, h('input', { type: 'text', value: c.ad, 'aria-label': 'Kamera adı', style: 'width:120px', onchange: e => { if (!rh.data.cams) rh.data.cams = DEF_CAMS.map(x => Object.assign({}, x)); rh.data.cams[i].ad = e.target.value.trim().slice(0, 40) || 'KAMERA'; saveCams(); } })),
        h('td', null, inp('x')), h('td', null, inp('y')), h('td', null, inp('z', 52)), h('td', null, inp('tx')), h('td', null, inp('ty')), h('td', null, inp('lens', 52)),
        h('td', null, btn('sil', () => { const c2 = (rh.data.cams || DEF_CAMS).map(x => Object.assign({}, x)); c2.splice(i, 1); d.cams = d.cams.filter(x => x !== i).map(x => (x > i ? x - 1 : x)); save({ cams: c2 }); a.renderBottom(); }, 'sm danger')));
    });
    b.append(h('details', { class: 'sec', open: true }, h('summary', null, 'İş emri · Blender Cycles'), h('div', { class: 'secb' },
      h('div', { class: 'qopts' }, Object.keys(MOODS).map(k => h('button', { type: 'button', class: 'qopt', 'aria-pressed': String(d.mood === k), onclick: () => { d.mood = k; Object.assign(d.opts, MOODS[k].def); a.renderBottom(); } }, h('b', null, MOODS[k].ad), h('span', null, MOODS[k].desc)))),
      h('h3', { class: 'gh', style: 'margin:4px 0 0' }, 'Kameralar (plan metre · hedef · lens mm) — seçilen her kamera ayrı iş emri olur'),
      h('div', { class: 'tw' }, h('table', { class: 'rep' }, h('thead', null, h('tr', null, ['', 'Ad', 'x', 'y', 'z', 'hedef x', 'hedef y', 'lens', ''].map(t => h('th', null, t)))), h('tbody', null, camRows))),
      h('div', { class: 'row' }, btn('+ Kamera ekle', () => { const c2 = cams().map(x => Object.assign({}, x)); c2.push({ ad: 'YENİ KAMERA ' + (c2.length + 1), x: 0, y: -40, z: 1.6, tx: 0, ty: 0, lens: 24 }); save({ cams: c2 }); a.renderBottom(); }, 'sm'),
        rh.data.cams && btn('Varsayılan 6 kameraya dön', () => { d.cams = [0]; save({ cams: DEF_CAMS.map(x => Object.assign({}, x)) }); a.renderBottom(); }, 'sm')),
      h('div', { class: 'f' }, h('label', { class: 'lbl', for: 'rh-res' }, 'Çözünürlük'), h('div', { class: 'ctl' }, h('select', { id: 'rh-res', onchange: e => (d.res = e.target.value) }, RES.map(r => h('option', { value: r[0], selected: r[0] === d.res }, r[1]))))),
      h('div', { class: 'f' }, h('label', { class: 'lbl', for: 'rh-spp' }, 'Örnekleme (samples)'), h('div', { class: 'ctl' }, h('input', { type: 'number', id: 'rh-spp', class: 'nv', style: 'width:100%;text-align:left', min: 16, max: 8192, step: 16, value: d.spp, onchange: e => (d.spp = +e.target.value || 512) }))),
      sw('islakZemin', 'Islak zemin + su birikintisi'), sw('isikliDerz', 'Işıklı cephe derzleri (100 mm)'),
      rng('icIsik', 'İç mekân ışık gücü', '%'), rng('sis', 'Derinlik sisi', '%'),
      sw('insanKatmani', 'İnsan katmanı (Gemini, yalnız insan)'),
      h('div', { class: 'f wide' }, h('label', { class: 'lbl', for: 'rh-note' }, 'Not (isteğe bağlı)'), h('div', { class: 'ctl' }, h('input', { type: 'text', id: 'rh-note', value: d.note, placeholder: 'örn. avludaki ağaçları azalt, giriş saçağı vurgulu', oninput: e => (d.note = e.target.value) }))),
      h('div', { class: 'row' }, btn('Claude’a iş emri olarak kaydet' + (d.cams.length > 1 ? ' (' + d.cams.length + ')' : ''), addJobs, 'pri', { disabled: !d.cams.length }),
        btn('Bu işi JSON olarak ver', () => { const sel = d.cams.filter(i => list[i]); if (!sel.length) return a.toast('En az bir kamera seç.'); exportJobs(sel.map(makeJob)); }),
        h('span', { class: 'hint', style: 'margin:0' }, m.ad)))));

    // --- queue ---
    const jobs = rh.data.jobs.slice().reverse();
    const stCls = { bekliyor: 'UNDEFINED', 'render ediliyor': 'WARNING', teslim: 'PASS' };
    b.append(h('details', { class: 'sec', open: true }, h('summary', null, `İş kuyruğu (${jobs.length})`), h('div', { class: 'secb' },
      h('div', { class: 'row' }, jobs.length > 0 && btn('Kuyruğu JSON olarak ver', () => exportJobs(rh.data.jobs.map(cleanJob)), 'sm'), btn('JSON içe aktar', () => fi.click(), 'sm'),
        h('span', { class: 'hint', style: 'margin:0' }, 'Ortak JSON Protokolü v2 · dosya adı archviz-is_<PROJE>_<tarih>.json · ArchViz Gemini Atölyesi bu dosyayı okur.')),
      jobs.length ? h('div', { class: 'tw' }, h('table', { class: 'rep' }, h('thead', null, h('tr', null, ['Durum', 'Kamera', 'Atmosfer', 'Çözünürlük', 'Tarih', ''].map(t => h('th', null, t)))),
        h('tbody', null, jobs.map(j => { const st = STATUSES.includes(j.status) ? j.status : String(j.status || 'bekliyor'); const c = j.camera || {}, r = j.res || {};
          return h('tr', null, h('td', { style: 'white-space:nowrap;font-family:var(--mono);font-size:11px', class: stCls[st] || '' }, st),
            h('td', null, String(c.ad || '—'), h('div', { class: 'hint', style: 'margin:0;font-family:var(--mono);font-size:10.5px' }, `${c.x}, ${c.y}, ${c.z} → ${c.tx}, ${c.ty} · ${c.lens} mm`)),
            h('td', null, String((j.mood && (j.mood.ad || j.mood)) || '—'), j.note && h('div', { class: 'hint', style: 'margin:0' }, String(j.note))),
            h('td', { style: 'white-space:nowrap;font-family:var(--mono);font-size:11px' }, `${r.w || '?'}×${r.h || '?'} · ${j.spp || '?'} spp`),
            h('td', { style: 'white-space:nowrap' }, when(j.created)),
            h('td', { style: 'white-space:nowrap' }, btn('JSON', () => exportJobs([cleanJob(j)]), 'sm'), ' ', btn('Sil', () => { save({ jobs: rh.data.jobs.filter(x => x !== j) }); a.renderBottom(); }, 'sm danger')));
        })))) : h('p', { class: 'hint', style: 'margin:0' }, 'Kuyruk boş. Yukarıdan atmosfer ve kamera seçip “Claude’a iş emri olarak kaydet”e bas.'))));

    // --- gallery ---
    const gal = rh.data.gallery.slice().reverse();
    b.append(h('details', { class: 'sec', open: true }, h('summary', null, `Teslim edilen renderlar (${gal.length})`), h('div', { class: 'secb' },
      gal.length ? h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px' }, gal.map(g => {
        const can = okImg(g.url);
        return h('div', { class: 'card', style: 'padding:6px;gap:5px' },
          can ? h('button', { type: 'button', style: 'padding:0;border:0;background:none;line-height:0', title: 'Render Denetimi’nde aç', onclick: () => openInInspector(g) }, h('img', { src: g.url, alt: String(g.title || 'Render'), loading: 'lazy', style: 'width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:3px;border:1px solid var(--line)' }))
            : h('div', { class: 'hint', style: 'margin:0' }, typeof g.url === 'string' && /^https:\/\//.test(g.url) ? h('a', { href: g.url, target: '_blank', rel: 'noopener' }, 'Dış bağlantıda aç') : 'Görsel yok'),
          h('b', { style: 'font-weight:500' }, String(g.title || 'Adsız render')),
          h('span', { class: 'hint', style: 'margin:0' }, [g.mood, g.camera, g.date].filter(Boolean).map(x => String(typeof x === 'object' ? (x.ad || '') : x)).join(' · ')),
          g.note && h('span', { style: 'font-size:12px' }, String(g.note)),
          h('div', { class: 'row' }, can && btn('Denetle', () => openInInspector(g), 'sm pri'), btn('Kaldır', () => { save({ gallery: rh.data.gallery.filter(x => x !== g) }); a.renderBottom(); }, 'sm danger')));
      })) : h('p', { class: 'hint', style: 'margin:0' }, 'Henüz teslim yok. Claude Blender render’larını bitirince buraya ekler; birine tıklayınca Render Denetimi’nde açılır.'))));

    // --- tutor criteria ---
    const on = critOn();
    b.append(h('details', { class: 'sec', open: true }, h('summary', null, `Hoca kriterleri (${CRIT.filter(c => on[c.id]).length}/${CRIT.length})`), h('div', { class: 'secb' },
      h('p', { class: 'hint', style: 'margin:0' }, 'Referans: sn.architects, Aydın Efeler yarışması. Açık kriterler Render Denetimi’nde ayrıca 0–10 puanlanır.'),
      CRIT.map(c => h('label', { class: 'lbl', style: 'gap:8px' }, h('input', { type: 'checkbox', class: 'sw', checked: !!on[c.id], onchange: e => { const n = Object.assign({}, critOn(), { [c.id]: e.target.checked }); save({ criteria: n }); a.renderBottom(); } }), c.tr)),
      h('div', { class: 'row' }, btn('Render Denetimi’ne git', () => { A.agent.mode = 'qa'; a.ui.bottom = 'agent'; a.renderBottom(); }, 'sm')))));
  };
})(window);
