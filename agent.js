/* ARCHVIZ MASTER STUDIO — Render Agent: (1) director: Turkish brief → validated setting changes, (2) inspector: source vs. AI render QA. */
(function (root) {
  'use strict';
  const A = root.AVS, E = A.engine;
  const ag = (A.agent = { mode: 'dir', text: '', busy: false, abort: null, plan: null, reply: '', out: { url: null, canvas: null, name: '' }, report: null, gem: { key: '', model: 'gemini-nano-banana-2.1', api: 'interactions', loaded: false, busy: false, err: '', path: '', t0: 0 } });
  const lc = s => String(s).toLowerCase();
  const optVals = f => f.o.map(x => (Array.isArray(x) ? x[0] : x));
  const fieldDef = (m, k) => (m === 'project' ? A.PROJECT_FIELDS.find(f => f.k === k) : A.MODULES[m] ? A.fieldOf(m, k) : null);
  const settable = f => f && !f.ref && f.t !== 'out' && f.t !== 'list';
  const ERR = { cancelled: 'Durduruldu.', not_granted: 'Claude kullanımı için izin verilmedi.', rate_limited: 'Kullanım sınırına takıldı; biraz sonra tekrar dene.', image_rejected: 'Görsel gönderilemedi; başka bir dosya dene.', images_unavailable: 'Bu görünümde görsel gönderilemiyor.', invalid_json: 'Yanıt okunamadı; tekrar dene.', refused: 'Claude bu isteği yanıtlamadı; isteği değiştirip dene.', prompt_too_large: 'İstek çok uzun.' };

  // coerce a model-proposed value against the field schema; returns {ok, v}
  function coerce(f, v) {
    if (f.t === 'sel') { const o = optVals(f); if (v === '' || v == null) return { ok: f.d === '', v: '' }; const hit = o.find(x => x === v) || o.find(x => lc(x) === lc(v)); return hit != null ? { ok: true, v: hit } : { ok: false }; }
    if (f.t === 'rng') { const n = Number(v); if (!isFinite(n)) return { ok: false }; const dec = String(f.step).includes('.') ? String(f.step).split('.')[1].length : 0; return { ok: true, v: +Math.max(f.min, Math.min(f.max, n)).toFixed(dec) }; }
    if (f.t === 'num') { if (v === null || v === '') return { ok: true, v: null }; const n = Number(v); if (!isFinite(n)) return { ok: false }; return { ok: true, v: Math.max(f.min == null ? -1e9 : f.min, Math.min(f.max == null ? 1e9 : f.max, n)) }; }
    if (f.t === 'chk') return typeof v === 'boolean' ? { ok: true, v } : { ok: false };
    if (f.t === 'multi') { if (!Array.isArray(v)) return { ok: false }; const want = v.map(lc); return { ok: true, v: f.o.filter(x => want.includes(lc(x))) }; }
    if (f.t === 'txt') return typeof v === 'string' ? { ok: true, v: v.slice(0, 300) } : { ok: false };
    if (f.t === 'col') return v === '' || /^#[0-9a-f]{6}$/i.test(v) ? { ok: true, v } : { ok: false };
    return { ok: false };
  }
  const describe = f => (f.t === 'sel' ? 'one of: ' + optVals(f).join(' | ') + (f.d === '' ? ' | "" (unset)' : '') : f.t === 'multi' ? 'array of: ' + f.o.join(' | ') : f.t === 'rng' ? `number ${f.min}..${f.max}` : f.t === 'num' ? `number${f.unit ? ' (' + f.unit + ')' : ''} or null` : f.t === 'chk' ? 'true | false' : f.t === 'col' ? '"#RRGGBB" or ""' : 'short English text');
  function schemaText(S) {
    const out = ['[project]'];
    A.PROJECT_FIELDS.filter(f => settable(f) && f.k !== 'name').forEach(f => out.push(`project.${f.k} = ${JSON.stringify(S.project[f.k])} :: ${describe(f)}`));
    Object.keys(A.MODULES).forEach(m => { out.push(`[${m}] ${A.MODULES[m].title}${S.locks[m] ? ' — LOCKED, do not change' : ''}`); A.MODULES[m].sections.forEach(s => s.f.filter(settable).forEach(f => out.push(`${m}.${f.k} = ${JSON.stringify(S[m][f.k])} :: ${describe(f)}`))); });
    return out.join('\n');
  }
  const itemSchema = fs => fs.filter(f => !f.ref).map(f => `${f.k}: ${describe(f)}`).join('; ');

  function directorPrompt(S, R, text) {
    const issues = [].concat(...Object.values(R.val.cats).map(c => c.all.map(i => `${i.sev} — ${c.label}: ${i.msg}`)));
    return `You are the render director inside an architectural visualization configuration tool. The user states, in Turkish, what image they want. Translate that into concrete setting changes for the tool. You do not write the final prompt; the tool builds it from the settings.

SETTINGS — "path = current value :: allowed values"
${schemaText(S)}

MATERIAL ZONES now: ${S.zones.length ? S.zones.map(z => `${z.name} = ${z.family} / ${z.type}`).join('; ') : 'none'}${S.locks.mat ? ' — LOCKED, do not change zones' : ''}
MATERIAL LIBRARY (family: types): ${Object.keys(A.MATERIALS).map(f => f + ': ' + A.MATERIALS[f].items.map(i => i[0]).join(', ')).join(' || ')}
STANDARD ZONE NAMES: ${A.ZONE_NAMES.join(', ')}
LIST ITEMS — light.fixtures item {${itemSchema(A.FIXTURE_FIELDS)}} · env.plants item {${itemSchema(A.PLANT_FIELDS)}}
Current lists: ${S.light.fixtures.length} light fixtures, ${S.env.plants.length} plant groups.
Reference image loaded: ${S.image.present ? 'yes' : 'no'}.
OPEN VALIDATION ISSUES:
${issues.length ? issues.join('\n') : 'none'}

USER REQUEST (Turkish): ${text}

Reply with only one JSON object:
{"reply": "2-3 Turkish sentences: what you set up and why, as an archviz artist would explain it",
 "changes": [{"path": "light.time", "value": "Golden Hour", "why": "short Turkish reason"}],
 "zones": [{"op": "set" | "add" | "remove", "name": "Main Facade", "family": "Stone", "type": "Travertine", "color": "", "why": "short Turkish reason"}],
 "lists": [{"path": "light.fixtures" | "env.plants", "op": "add" | "clear", "item": {}, "why": "short Turkish reason"}]}
Rules:
- Use only the paths listed above and values exactly as allowed. Never invent options.
- Keep the scene physically consistent: time of day, sky, weather, ground wetness, interior lights, vegetation season and colour look must agree with each other.
- Change only what the request needs; leave everything else alone. At most 30 changes.
- Do not change fid.locks, fid.neg or fid.level unless the user explicitly asks for it. Never loosen geometry protection on your own.
- If the user asks to resolve conflicts or fill gaps, fix the validation issues listed above.
- Text values must be English. "why" and "reply" must be Turkish.`;
  }

  function buildPlan(S, o) {
    const plan = [];
    (Array.isArray(o.changes) ? o.changes : []).slice(0, 40).forEach(c => {
      if (!c || typeof c.path !== 'string') return;
      const [m, k] = c.path.split('.'), f = fieldDef(m, k), why = String(c.why || '').slice(0, 160);
      if (!settable(f) || (m === 'project' && k === 'name')) return plan.push({ kind: 'bad', label: c.path, why, reason: 'bilinmeyen ayar' });
      const label = (m === 'project' ? 'Proje' : A.MODULE_TR[m]) + ' › ' + f.l, old = S[m][k];
      if (m !== 'project' && S.locks[m]) return plan.push({ kind: 'bad', label, why, reason: 'modül kilitli' });
      const r = coerce(f, c.value);
      if (!r.ok) return plan.push({ kind: 'bad', label, why, reason: 'geçersiz değer: ' + JSON.stringify(c.value) });
      if (JSON.stringify(r.v) === JSON.stringify(old)) return;
      plan.push({ kind: 'field', m, k, v: r.v, old, label, why, on: true });
    });
    (Array.isArray(o.zones) ? o.zones : []).slice(0, 12).forEach(z => {
      if (!z || typeof z.name !== 'string') return;
      const why = String(z.why || '').slice(0, 160), name = z.name.slice(0, 40), ex = S.zones.find(x => lc(x.name) === lc(name));
      if (S.locks.mat) return plan.push({ kind: 'bad', label: 'Malzeme › ' + name, why, reason: 'modül kilitli' });
      if (z.op === 'remove') { if (ex) plan.push({ kind: 'zrem', id: ex.id, label: 'Malzeme › ' + ex.name, old: ex.family + ' / ' + ex.type, v: 'bölgeyi kaldır', why, on: true }); return; }
      const fam = Object.keys(A.MATERIALS).find(f => lc(f) === lc(z.family || ''));
      if (!fam) return plan.push({ kind: 'bad', label: 'Malzeme › ' + name, why, reason: 'bilinmeyen malzeme ailesi' });
      const it = A.MATERIALS[fam].items.find(i => lc(i[0]) === lc(z.type || ''));
      if (!it) return plan.push({ kind: 'bad', label: 'Malzeme › ' + name, why, reason: 'kütüphanede olmayan malzeme: ' + z.type });
      const color = /^#[0-9a-f]{6}$/i.test(z.color || '') ? z.color : '';
      if (ex && ex.family === fam && ex.type === it[0] && (ex.color || '') === color) return;
      plan.push({ kind: ex ? 'zset' : 'zadd', id: ex && ex.id, name: ex ? ex.name : name, family: fam, type: it[0], color, label: 'Malzeme › ' + (ex ? ex.name : name), old: ex ? ex.family + ' / ' + ex.type : '—', v: fam + ' / ' + it[0] + (color ? ' ' + color : ''), why, on: true });
    });
    (Array.isArray(o.lists) ? o.lists : []).slice(0, 10).forEach(l => {
      if (!l) return; const map = { 'light.fixtures': ['light', 'fixtures', A.FIXTURE_FIELDS, 'Işık › Light Fixtures'], 'env.plants': ['env', 'plants', A.PLANT_FIELDS, 'Çevre › Vegetation'] }[l.path]; if (!map) return;
      const why = String(l.why || '').slice(0, 160);
      if (S.locks[map[0]]) return plan.push({ kind: 'bad', label: map[3], why, reason: 'modül kilitli' });
      if (l.op === 'clear') { if (S[map[0]][map[1]].length) plan.push({ kind: 'lclear', m: map[0], k: map[1], label: map[3], old: S[map[0]][map[1]].length + ' öğe', v: 'listeyi boşalt', why, on: true }); return; }
      const item = {}; map[2].forEach(f => { const r = l.item && l.item[f.k] !== undefined ? coerce(f, l.item[f.k]) : { ok: false }; item[f.k] = r.ok ? r.v : (Array.isArray(f.d) ? [] : f.d); });
      plan.push({ kind: 'ladd', m: map[0], k: map[1], item, label: map[3], old: '—', v: '+ ' + [item.type, item.species, item.where || item.place].filter(Boolean).join(' · '), why, on: true });
    });
    return plan;
  }
  function applyPlan(app) {
    const S = app.S(); app.snapshot(); let n = 0;
    ag.plan.filter(p => p.on && p.kind !== 'bad').forEach(p => {
      n++;
      if (p.kind === 'field') S[p.m][p.k] = p.v;
      else if (p.kind === 'zrem') S.zones = S.zones.filter(z => z.id !== p.id);
      else if (p.kind === 'zadd') S.zones.push(A.newZone(p.name, p.family, p.type, { color: p.color }));
      else if (p.kind === 'zset') { const z = S.zones.find(z => z.id === p.id); if (z) Object.assign(z, { family: p.family, type: p.type, color: p.color, rough: null, metal: null, ior: null, trans: null, fam: {} }); }
      else if (p.kind === 'lclear') S[p.m][p.k] = [];
      else if (p.kind === 'ladd') S[p.m][p.k].push(p.item);
    });
    ag.plan = null; app.setS(S); app.markDirty(); app.renderAll();
    app.toast(n + ' değişiklik uygulandı.', 'Geri al', app.undo);
  }
  const show = v => (Array.isArray(v) ? (v.length ? v.join(', ') : '—') : v === '' || v == null ? '—' : typeof v === 'boolean' ? (v ? 'açık' : 'kapalı') : String(v));
  const toBlob = c => new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));

  async function runDirector(app) {
    const text = ag.text.trim(); if (!text) return app.toast('Önce ne istediğini yaz.');
    ag.busy = true; ag.plan = null; ag.reply = ''; ag.abort = new AbortController(); app.renderBottom();
    try {
      const o = await app.caps.sample.json(directorPrompt(app.S(), app.R(), text.slice(0, 1500)), { signal: ag.abort.signal, cache: false });
      ag.reply = typeof o.reply === 'string' ? o.reply.slice(0, 700) : ''; ag.plan = buildPlan(app.S(), o || {});
    } catch (e) { app.toast(ERR[e && e.code] || 'Plan oluşturulamadı; tekrar deneyebilirsin.', null, null, 6000); }
    ag.busy = false; ag.abort = null; app.renderBottom();
  }

  function inspectorPrompt(S, hasSrc) {
    const crit = A.rh && A.rh.activeCriteria ? A.rh.activeCriteria() : [];
    const locks = S.fid.locks.map(l => A.LOCK_TXT[l]);
    const sun = E.sun(S);
    return `You are a strict quality reviewer for architectural visualization. ${hasSrc ? 'Two images are attached. IMAGE 1 is the source architectural model (ground truth for geometry, proportions, openings and camera). IMAGE 2 is an AI-generated render that was supposed to keep that geometry exactly and only change what the brief allows.' : 'One image is attached: an AI-generated architectural render. No source model is available, so judge only its internal quality and its match to the brief.'}

BRIEF
- Building: ${[S.project.floors ? S.project.floors + '-storey' : '', S.project.style, S.project.type].filter(Boolean).join(' ')}
- Must stay identical to image 1: ${locks.length ? locks.join(', ') : 'nothing explicitly locked'}
- Intended materials: ${S.zones.length ? S.zones.map(z => `${z.name} = ${z.type}`).join('; ') : 'not specified'}
- Intended light: ${[S.light.time, S.light.season, S.light.sky, sun && sun.relTxt ? 'sun ' + sun.relTxt : ''].filter(Boolean).join(', ') || 'not specified'}
- Intended weather: ${S.wx.cond || 'not specified'}; people: ${S.ppl.density || 'not specified'}; context: ${S.env.context || 'not specified'}

CHECK, in this order: ${hasSrc ? 'count the floors in both images; count window/opening bays per floor; compare silhouette and roof line; entrances, balconies, cantilevers, stairs and ramps; camera position, angle and framing; ' : ''}material assignment against the brief; whether all shadows agree with one light direction; scale of people, vehicles and trees; AI artefacts (warped or wavy lines, melted details, duplicated parts, stray text).

Reply with only one JSON object:
{"verdict": "pass" | "minor" | "fail",
 "score": integer 0-100 (${hasSrc ? 'geometry fidelity to image 1' : 'overall technical quality'}),
 "summary_tr": "2 Turkish sentences",
 "deviations": [{"element": "short English name", "severity": "critical" | "major" | "minor", "what_tr": "Turkish: exactly what differs or is wrong, and where in the image", "fix_en": "English imperative instruction that corrects it"}],
 "kept_tr": ["Turkish: things that were preserved correctly"],
 ${crit.length ? '"criteria": [{"id": "criterion id from the list", "score": integer 0-10, "note_tr": "Turkish: one short sentence on what you see"}],\n ' : ''}"correction_prompt_en": "A ready-to-paste English prompt for an image-editing model${hasSrc ? ' that will receive image 1 and image 2 again' : ''}: state that everything already correct must stay unchanged, then list each correction as a direct instruction${hasSrc ? ', naming image 1 as the geometric truth' : ''}."}
${crit.length ? `\nTUTOR CRITERIA — the tutor's reference image sets these targets. Score how well the render meets each one, 0-10 (10 = fully met), in the "criteria" array, one entry per id:\n${crit.map(c => `- ${c.id}: ${c.en}`).join('\n')}\nAdd a criterion to deviations (severity "minor" or "major") only when it scores 5 or less, with a fix_en that would raise it without touching the building.\n` : ''}Rules: report only differences you can actually see; when unsure, say so in what_tr and use severity "minor". "fail" means any locked element changed (for example a different floor or opening count). At most 10 deviations, most severe first. If nothing is wrong, return an empty deviations array and a correction_prompt_en that says no correction is needed.`;
  }
  async function runInspector(app) {
    const S = app.S(), src = app.img.canvas, lim = await app.caps.sample.limits().catch(() => null);
    const two = !!src && lim && lim.images && lim.images.maxCount >= 2;
    ag.busy = true; ag.report = null; ag.abort = new AbortController(); app.renderBottom();
    try {
      const imgs = [await toBlob(ag.out.canvas)]; if (two) imgs.unshift(await toBlob(src));
      const o = await app.caps.sample.json(inspectorPrompt(S, two), { images: imgs, signal: ag.abort.signal, cache: false, modelTier: 'complex' });
      const sev = { critical: 0, major: 1, minor: 2 };
      ag.report = { two, verdict: ['pass', 'minor', 'fail'].includes(o.verdict) ? o.verdict : 'minor', score: Math.max(0, Math.min(100, Math.round(Number(o.score)) || 0)), summary: String(o.summary_tr || '').slice(0, 500),
        dev: (Array.isArray(o.deviations) ? o.deviations : []).slice(0, 10).filter(d => d && d.what_tr).map(d => ({ el: String(d.element || '').slice(0, 60), sev: sev[d.severity] != null ? d.severity : 'minor', what: String(d.what_tr).slice(0, 300), fix: String(d.fix_en || '').slice(0, 300) })).sort((a, b) => sev[a.sev] - sev[b.sev]),
        kept: (Array.isArray(o.kept_tr) ? o.kept_tr : []).slice(0, 8).map(s => String(s).slice(0, 160)), fix: String(o.correction_prompt_en || '').slice(0, 4000),
        crit: (Array.isArray(o.criteria) ? o.criteria : []).slice(0, 12).filter(c => c && typeof c.id === 'string').map(c => { const d = A.rh && A.rh.criterion ? A.rh.criterion(c.id) : null; return { id: c.id, label: d ? d.tr : String(c.id).slice(0, 40), score: Math.max(0, Math.min(10, Math.round(Number(c.score)) || 0)), note: String(c.note_tr || '').slice(0, 240) }; }) };
    } catch (e) { app.toast(ERR[e && e.code] || 'Denetim tamamlanamadı; tekrar deneyebilirsin.', null, null, 6000); }
    ag.busy = false; ag.abort = null; app.renderBottom();
  }
  function loadOut(app, file) {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) return app.toast('PNG, JPG ya da WebP bir görsel seç.');
    const fr = new FileReader();
    fr.onload = () => { const im = new Image(); im.onload = () => { const sc = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ag.out = { canvas: c, url: c.toDataURL('image/jpeg', 0.85), name: file.name }; ag.report = null; app.renderBottom(); }; im.onerror = () => app.toast('Görsel açılamadı.'); im.src = fr.result; };
    fr.readAsDataURL(file);
  }

  // ---------- Gemini bridge (installed desktop app only): curl through the person's own API key ----------
  const GEM_MODELS = ['gemini-nano-banana-2.1', 'gemini-3-pro-image', 'gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image', 'gemini-2.5-flash-image'];
  const CFG = '~/.archviz-master-studio.json';
  const b64 = c => c.toDataURL('image/jpeg', 0.92).split(',')[1];
  async function gemLoad(app) {
    const d = app.caps.desktop, G = ag.gem; if (!d || G.loaded) return; G.loaded = true;
    try { if ((await d.permissions.state('full-access')) !== 'granted') { G.loaded = false; return; } const o = JSON.parse(await d.fs.readFile(CFG, 'utf8')); G.key = String(o.key || ''); if (o.model) G.model = String(o.model); if (o.api) G.api = o.api === 'generateContent' ? 'generateContent' : 'interactions'; app.renderBottom(); } catch (e) { }
  }
  async function gemAllow(app) {
    const d = app.caps.desktop;
    try { const p = await d.permissions.request(['full-access']); if (p['full-access'] === 'granted') return true; app.toast(p['full-access'] === 'denied' ? 'İzin reddedilmiş. Uygulama menüsündeki Permissions bölümünden açabilirsin.' : 'Bu pencerede bilgisayar erişimi verilemiyor.', null, null, 7000); } catch (e) { app.toast('İzin istenemedi: ' + (e && e.message || 'hata')); }
    return false;
  }
  // find the first image payload anywhere in an API response (Interactions or generateContent shape)
  function findImage(o) {
    let best = null;
    (function walk(x) {
      if (!x || typeof x !== 'object' || best) return;
      if (Array.isArray(x)) return x.forEach(walk);
      const data = typeof x.data === 'string' && x.data.length > 2000 && /^[A-Za-z0-9+/=\s]+$/.test(x.data.slice(0, 200)) ? x.data : null;
      const mime = x.mime_type || x.mimeType || '';
      if (data && (!mime || /^image\//.test(mime)) && x.thought !== true) { best = { data: data.replace(/\s+/g, ''), mime: mime || 'image/png' }; return; }
      Object.keys(x).forEach(k => walk(x[k]));
    })(o);
    return best;
  }
  async function gemRender(app, prompt, canvases, tag) {
    const d = app.caps.desktop, G = ag.gem, S = app.S();
    if (!G.key.trim()) return app.toast('Önce Gemini API anahtarını gir.');
    if (!(await gemAllow(app))) return;
    G.busy = true; G.err = ''; G.t0 = Date.now(); app.renderBottom();
    let dir = '', sep = '/';
    try {
      const plat = await d.os.platform(); sep = plat === 'win32' ? '\\' : '/';
      dir = (await d.os.tmpdir()) + sep + 'archviz-ms'; await d.fs.mkdir(dir, { recursive: true });
      const req = dir + sep + 'req.json', res = dir + sep + 'res.json', cfg = dir + sep + 'curl.cfg';
      const size = parseInt(S.q.res, 10) > 2560 ? '4K' : parseInt(S.q.res, 10) > 1536 ? '2K' : '1K';
      const model = G.model.trim() || GEM_MODELS[0];
      let url, body;
      if (G.api === 'generateContent') {
        url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
        body = { contents: [{ parts: [{ text: prompt }].concat(canvases.map(c => ({ inline_data: { mime_type: 'image/jpeg', data: b64(c) } }))) }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } };
      } else {
        url = 'https://generativelanguage.googleapis.com/v1beta/interactions';
        body = { model, input: [{ type: 'text', text: prompt }].concat(canvases.map(c => ({ type: 'image', mime_type: 'image/jpeg', data: b64(c) }))), response_format: { type: 'image', image_size: size } };
      }
      await d.fs.writeFile(req, JSON.stringify(body), 'utf8');
      // the key goes into a curl config file, never onto the command line
      await d.fs.writeFile(cfg, `header = "x-goog-api-key: ${G.key.trim().replace(/["\\\r\n]/g, '')}"\nheader = "Content-Type: application/json"\nheader = "Api-Revision: 2026-05-20"\n`, 'utf8');
      const curl = plat === 'win32' ? 'curl' : '/usr/bin/curl';
      const r = await d.childProcess.exec(`${curl} -sS -K "${cfg}" -X POST "${url}" --data-binary "@${req}" -o "${res}" --max-time 280`, { timeout: 290000 });
      await d.fs.rm(cfg, { force: true }).catch(() => { }); await d.fs.rm(req, { force: true }).catch(() => { });
      if (r.code !== 0) throw new Error('Bağlantı kurulamadı (curl ' + r.code + '): ' + String(r.stderr || '').slice(0, 200));
      let o; try { o = JSON.parse(await d.fs.readFile(res, 'utf8')); } catch (e) { throw new Error('Gemini yanıtı okunamadı: ' + (e && e.message || '')); }
      if (o && o.error) throw new Error('Gemini: ' + String(o.error.message || o.error.status || JSON.stringify(o.error)).slice(0, 400));
      const im = findImage(o); if (!im) throw new Error('Gemini görsel döndürmedi. Model adını ya da API türünü kontrol et.');
      const ext = /jpe?g/.test(im.mime) ? '.jpg' : /webp/.test(im.mime) ? '.webp' : '.png';
      const outDir = '~/Pictures/ArchViz Master Studio'; await d.fs.mkdir(outDir, { recursive: true });
      const stamp = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '_');
      G.path = outDir + '/' + app.fname('_' + (tag || 'render') + '_' + stamp + ext);
      await d.fs.writeFile(G.path, im.data, 'base64'); await d.fs.rm(res, { force: true }).catch(() => { });
      await new Promise((ok, no) => { const el = new Image(); el.onload = () => { const sc = Math.min(1, 1600 / Math.max(el.width, el.height)), c = document.createElement('canvas'); c.width = Math.round(el.width * sc); c.height = Math.round(el.height * sc); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); ag.out = { canvas: c, url: c.toDataURL('image/jpeg', 0.88), name: G.path.split('/').pop() }; ag.report = null; ok(); }; el.onerror = () => no(new Error('Dönen görsel açılamadı.')); el.src = 'data:' + im.mime + ';base64,' + im.data; });
    } catch (e) {
      G.err = String(e && e.message || e).slice(0, 500);
      if (dir) { try { await d.fs.rm(dir + sep + 'curl.cfg', { force: true }); } catch (x) { } }
    }
    G.busy = false; app.renderBottom();
  }
  function gemStart(app) {
    const S = app.S(), src = app.img.canvas, marked = src && S.zones.some(z => z.rect);
    const res = E.build(S, { platform: src ? 'gemini_edit' : 'gemini_gen', variant: app.variant() });
    const lead = marked ? 'Two images are attached. Image 1 is the source model. Image 2 is the same view with numbered rectangles marking material zones: use it only to locate the zones and never reproduce its marks.\n\n' : '';
    return gemRender(app, lead + res.text, src ? (marked ? [src, app.annotatedCanvas()] : [src]) : [], 'render');
  }
  function gemTab(app, b) {
    const h = app.h, btn = app.btn, G = ag.gem, d = app.caps.desktop, S = app.S();
    if (A.rhPeople) A.rhPeople(app, b);
    b.append(h('div', { class: 'note' }, h('b', null, 'Üyeliğinle render (API anahtarı gerekmez): '), 'Sohbette Claude’a “render al” yaz. Claude bu projenin modelini ve ayarlarını buradan okur, Chrome’unda Gemini’ye verir ve çıkan render’ı Render Denetimi’ne geri koyar. ', S.image.asset ? 'Model Claude ile paylaşıldı.' : S.image.present ? 'Model henüz paylaşılmadı; görsel yüklüyken birkaç saniye içinde paylaşılır.' : 'Önce Görsel panelinden modeli yükle.'), h('h3', { class: 'gh' }, 'Ya da uygulama içinden, API anahtarıyla'));
    if (!d) { b.append(h('div', { class: 'note warn' }, 'Gemini bağlantısı yalnızca bilgisayara kurulan masaüstü uygulamasında çalışır: tarayıcı ve telefon sayfası güvenlik nedeniyle dış servislere bağlanamaz. Claude masaüstü uygulamasında bu sayfayı açıp “Masaüstü uygulaması olarak kur” düğmesine bas; sonra bu sekme orada etkinleşir.')); return; }
    gemLoad(app);
    b.append(h('details', { class: 'sec', open: !G.key }, h('summary', null, 'Gemini bağlantı ayarları'), h('div', { class: 'secb' },
      h('div', { class: 'f' }, h('label', { class: 'lbl', for: 'gKey' }, 'API anahtarı'), h('div', { class: 'ctl' }, h('input', { type: 'password', id: 'gKey', value: G.key, placeholder: 'Google AI Studio anahtarı', autocomplete: 'off', oninput: e => (G.key = e.target.value) }))),
      h('div', { class: 'f' }, h('label', { class: 'lbl', for: 'gModel' }, 'Model'), h('div', { class: 'ctl' }, h('input', { type: 'text', id: 'gModel', list: 'gModels', value: G.model, oninput: e => (G.model = e.target.value) }), h('datalist', { id: 'gModels' }, GEM_MODELS.map(m => h('option', { value: m }))))),
      h('div', { class: 'f' }, h('label', { class: 'lbl', for: 'gApi' }, 'API türü'), h('div', { class: 'ctl' }, h('select', { id: 'gApi', onchange: e => (G.api = e.target.value) }, h('option', { value: 'interactions', selected: G.api === 'interactions' }, 'Interactions (güncel)'), h('option', { value: 'generateContent', selected: G.api === 'generateContent' }, 'generateContent (eski modeller)')))),
      h('div', { class: 'row' }, btn('Ayarları bu bilgisayara kaydet', async () => { if (!(await gemAllow(app))) return; try { await d.fs.writeFile(CFG, JSON.stringify({ key: G.key.trim(), model: G.model.trim(), api: G.api }), 'utf8'); G.loaded = true; app.toast('Kaydedildi.'); app.renderBottom(); } catch (e) { app.toast('Kaydedilemedi: ' + (e && e.message || 'hata')); } })),
      h('p', { class: 'hint', style: 'margin:0' }, 'Anahtar yalnızca bu bilgisayarda, ev klasöründeki .archviz-master-studio.json dosyasında tutulur; hesabına ya da projeye yazılmaz. Her render Google tarafından bu anahtara faturalanır (Gemini uygulama aboneliğinden ayrıdır). İlk kullanımda uygulama bilgisayarda program çalıştırma izni ister: yalnızca curl ile Gemini’ye bağlanmak ve render’ı Resimler klasörüne kaydetmek için kullanılır.'))));
    const marked = app.img.canvas && S.zones.some(z => z.rect), conf = app.R().val.conflicts;
    b.append(h('div', { class: 'note' }, app.img.canvas ? `Gönderilecek: kaynak model${marked ? ' + bölge işaretli kopya' : ''} ve “${E.VARIANTS[app.variant()]}” (Gemini düzenleme biçiminde).` : 'Kaynak model yüklü değil: prompt referanssız üretim biçiminde gönderilir, geometri kilidi uygulanmaz.'));
    if (conf) b.append(h('div', { class: 'note bad' }, `${conf} çelişki çözülmedi; render almadan önce Doğrulama sekmesinden düzeltmen para ve deneme tasarrufu sağlar.`));
    b.append(h('div', { class: 'row', style: 'margin:8px 0' }, G.busy ? h('span', { class: 'hint', style: 'margin:0' }, 'Gemini render alıyor… genelde 20–90 sn sürer.') : btn(ag.out.url && G.path ? 'Yeniden render al' : 'Gemini’den render al', () => gemStart(app), 'pri')));
    if (G.err) b.append(h('div', { class: 'note bad' }, G.err));
    if (ag.out.url && G.path && !G.busy) b.append(h('figure', { style: 'margin:0' }, h('img', { src: ag.out.url, alt: 'Gemini render çıktısı', style: 'max-width:100%;max-height:60vh;border:1px solid var(--line);border-radius:3px;display:block' }), h('figcaption', { class: 'hint' }, 'Kaydedildi: ' + G.path)),
      h('div', { class: 'row' }, btn('Kaynakla karşılaştır (Denetle)', () => { ag.mode = 'qa'; app.renderBottom(); if (app.caps.sample) runInspector(app); }, 'pri'), btn('Klasörde göster', () => d.shell.showItemInFolder(G.path).catch(() => app.toast('Klasör açılamadı.')))));
  }

  ag.gemRender = (app, prompt, canvases, tag) => gemRender(app, prompt, canvases, tag);
  const QUICK = ['Çelişkileri çöz, eksik ayarları tamamla', 'Jüri için sade, net, abartısız bir gündüz görseli', 'Altın saatte sıcak, uzun gölgeli hero shot', 'Yağmur sonrası alacakaranlık, iç ışıklar açık', 'Kapalı havada yumuşak ışık, İskandinav sakinliği', 'Karlı kış sabahı'];
  A.agentTab = function (b) {
    const app = A.app, h = app.h, btn = app.btn, S = app.S(), can = !!app.caps.sample;
    b.append(h('div', { class: 'row', style: 'margin-bottom:8px' }, h('span', { class: 'seg' },
      h('button', { type: 'button', 'aria-pressed': String(ag.mode === 'dir'), onclick: () => { ag.mode = 'dir'; app.renderBottom(); } }, 'Yönetmen'),
      h('button', { type: 'button', 'aria-pressed': String(ag.mode === 'gem'), onclick: () => { ag.mode = 'gem'; app.renderBottom(); } }, 'Gemini Render'),
      h('button', { type: 'button', 'aria-pressed': String(ag.mode === 'qa'), onclick: () => { ag.mode = 'qa'; app.renderBottom(); } }, 'Render Denetimi')),
      h('span', { class: 'hint', style: 'margin:0' }, ag.mode === 'dir' ? 'İstediğin görseli Türkçe anlat; ajan ayarları önerir, sen onaylarsın.' : ag.mode === 'gem' ? 'Model ve prompt doğrudan Gemini’ye gider, render buraya döner.' : 'AI’dan çıkan render’ı yükle; ajan kaynak modelle karşılaştırır.')));
    if (ag.mode === 'gem') return gemTab(app, b);
    if (!can) { b.append(h('div', { class: 'note warn' }, root.claude ? 'Render Agent bu görünümde şu an kullanılamıyor (Claude erişimi yok ya da izin verilmedi).' : 'Render Agent yalnızca Claude içinde açıldığında çalışır.')); if (ag.mode === 'dir') return; }

    if (ag.mode === 'dir') {
      b.append(h('div', { class: 'f wide' }, h('label', { class: 'lbl', for: 'agText' }, 'Ne istiyorsun?'), h('div', { class: 'ctl' }, h('textarea', { id: 'agText', placeholder: 'örn. Akşamüstü, cepheyi yandan sıyıran sıcak ışık; giriş vurgulu, önde birkaç öğrenci; ana cephe traverten olsun.', oninput: e => (ag.text = e.target.value) }, ag.text))));
      b.append(h('div', { class: 'multi', style: 'margin:6px 0' }, QUICK.map(q => h('button', { type: 'button', onclick: () => { ag.text = q; app.renderBottom(); } }, q))));
      b.append(h('div', { class: 'row', style: 'margin-bottom:8px' }, ag.busy ? [h('span', { class: 'hint', style: 'margin:0' }, 'Ajan sahneyi planlıyor… (10–60 sn)'), btn('Durdur', () => ag.abort && ag.abort.abort(), 'sm')] : btn('Planla', () => runDirector(app), 'pri')));
      if (!ag.plan) return;
      if (ag.reply) b.append(h('div', { class: 'note' }, ag.reply));
      const good = ag.plan.filter(p => p.kind !== 'bad'), bad = ag.plan.filter(p => p.kind === 'bad');
      if (!good.length) b.append(h('p', { class: 'hint' }, 'Ajan uygulanabilir bir değişiklik önermedi; mevcut ayarlar isteği zaten karşılıyor olabilir.'));
      else {
        const tb = h('tbody');
        good.forEach((p, i) => tb.append(h('tr', null, h('td', null, h('input', { type: 'checkbox', class: 'sw', id: 'agp' + i, checked: p.on, 'aria-label': p.label + ' değişikliğini uygula', onchange: e => (p.on = e.target.checked) })), h('td', null, h('label', { for: 'agp' + i }, p.label)), h('td', { style: 'color:var(--dim)' }, show(p.old)), h('td', { style: 'color:var(--acc)' }, show(p.v)), h('td', null, p.why))));
        b.append(h('div', { class: 'tw' }, h('table', { class: 'rep' }, h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'Ayar'), h('th', null, 'Şimdi'), h('th', null, 'Öneri'), h('th', null, 'Neden'))), tb)),
          h('div', { class: 'row', style: 'margin:8px 0' }, btn('Seçilenleri uygula', () => applyPlan(app), 'pri'), btn('Vazgeç', () => { ag.plan = null; app.renderBottom(); })));
      }
      if (bad.length) b.append(h('details', { class: 'sec' }, h('summary', null, `Atlanan ${bad.length} öneri`), h('div', { class: 'secb' }, bad.map(p => h('div', null, `${p.label} — ${p.reason}`)))));
      return;
    }

    const fi = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true, onchange: e => { loadOut(app, e.target.files[0]); e.target.value = ''; } });
    b.append(fi, h('div', { class: 'row', style: 'margin-bottom:8px' }, btn(ag.out.url ? 'Render’ı değiştir' : 'Render çıktısını yükle', () => fi.click(), ag.out.url ? '' : 'pri'),
      ag.out.url && can && (ag.busy ? [h('span', { class: 'hint', style: 'margin:0' }, 'Görseller karşılaştırılıyor… (20–90 sn)'), btn('Durdur', () => ag.abort && ag.abort.abort(), 'sm')] : btn(ag.report ? 'Yeniden denetle' : 'Denetle', () => runInspector(app), 'pri'))));
    { const nc = A.rh && A.rh.activeCriteria ? A.rh.activeCriteria().length : 0; if (nc) b.append(h('p', { class: 'hint', style: 'margin-top:0' }, `Denetimde ${nc} hoca kriteri de puanlanır (Render Hattı sekmesinden değiştir).`)); }
    if (!app.img.canvas) b.append(h('div', { class: 'note warn' }, S.image.present ? 'Kaynak model bu cihazda yüklü değil; geometri karşılaştırması için Görsel panelinden tekrar yükle. Yüklemezsen yalnızca render’ın kendi kalitesi denetlenir.' : 'Kaynak model yüklenmedi; yalnızca render’ın kendi kalitesi denetlenir. Geometri karşılaştırması için Görsel panelinden modeli yükle.'));
    if (ag.out.url) b.append(h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:8px' },
      app.img.url && h('figure', { style: 'margin:0' }, h('img', { src: app.img.url, alt: 'Kaynak model', style: 'width:100%;border:1px solid var(--line);border-radius:3px;display:block' }), h('figcaption', { class: 'hint', style: 'margin:3px 0 0' }, '1 · Kaynak model')),
      h('figure', { style: 'margin:0' }, h('img', { src: ag.out.url, alt: 'AI render çıktısı', style: 'width:100%;border:1px solid var(--line);border-radius:3px;display:block' }), h('figcaption', { class: 'hint', style: 'margin:3px 0 0' }, (app.img.url ? '2 · ' : '') + 'AI render — ' + ag.out.name))));
    else b.append(h('p', { class: 'hint' }, 'Gemini ya da ChatGPT’den aldığın render’ı buraya yükle. Ajan kat sayısını, açıklıkları, çatı çizgisini, kamerayı, malzeme atamasını ve AI kusurlarını kontrol eder; sapma varsa hedef araca yapıştıracağın düzeltme promptunu yazar.'));
    const r = ag.report; if (!r) return;
    const cls = { pass: 'PASS', minor: 'WARNING', fail: 'CONFLICT' }[r.verdict], sevCls = { critical: 'CONFLICT', major: 'WARNING', minor: 'UNDEFINED' };
    b.append(h('div', { class: 'qcc ' + cls, style: 'margin-bottom:8px' }, h('header', null, r.two ? 'Geometri sadakati' : 'Teknik kalite (kaynaksız)', h('span', { class: cls }, `${r.verdict.toUpperCase()} · ${r.score}/100`)), h('p', { style: 'margin:6px 0 0' }, r.summary)));
    if (r.dev.length) { const tb = h('tbody'); r.dev.forEach(d => tb.append(h('tr', null, h('td', null, h('span', { class: 'sv ' + sevCls[d.sev], style: 'font:500 10px var(--mono)' }, d.sev.toUpperCase())), h('td', null, d.el), h('td', null, d.what), h('td', { style: 'font-family:var(--mono);font-size:11px;color:var(--dim)' }, d.fix)))); b.append(h('div', { class: 'tw' }, h('table', { class: 'rep' }, h('thead', null, h('tr', null, h('th', null, 'Önem'), h('th', null, 'Unsur'), h('th', null, 'Sapma'), h('th', null, 'Düzeltme talimatı'))), tb))); }
    if (r.crit && r.crit.length) { const avg = Math.round(r.crit.reduce((a, c) => a + c.score, 0) / r.crit.length * 10) / 10; b.append(h('div', { class: 'blk', style: 'margin-top:8px' }, h('div', { class: 'bh' }, h('span', null, 'Hoca kriterleri'), h('span', { style: 'font-family:var(--mono)' }, 'ort. ' + avg + '/10')), h('div', { class: 'tw' }, h('table', { class: 'rep' }, h('tbody', null, r.crit.map(c => h('tr', null, h('td', null, c.label), h('td', { style: 'white-space:nowrap;font-family:var(--mono)', class: c.score >= 7 ? 'PASS' : c.score >= 5 ? 'WARNING' : 'CONFLICT' }, c.score + '/10'), h('td', { style: 'color:var(--dim)' }, c.note)))))))); }
    if (r.kept.length) b.append(h('details', { class: 'sec', style: 'margin-top:8px' }, h('summary', null, 'Doğru korunanlar'), h('div', { class: 'secb' }, r.kept.map(k => h('div', null, '• ' + k)))));
    if (r.fix) b.append(h('div', { class: 'blk', style: 'margin-top:8px' }, h('div', { class: 'bh' }, h('span', null, 'Correction prompt · düzeltme promptu'), h('span', { class: 'row' }, app.caps.desktop && ag.gem.key && r.dev.length > 0 && btn('Bu düzeltmeyle Gemini’den yeniden al', () => { ag.mode = 'gem'; gemRender(app, r.fix, (app.img.canvas ? [app.img.canvas] : []).concat([ag.out.canvas]), 'fix'); }, 'sm'), btn('Kopyala', () => app.copy(r.fix, 'Düzeltme promptu'), 'sm'))), h('pre', { class: 'code' }, r.fix)));
    b.append(h('p', { class: 'hint' }, 'Bu bir yapay zekâ karşılaştırmasıdır; ince farkları kaçırabilir ya da olmayan bir fark görebilir. Jüriye çıkmadan önce kat ve açıklık sayısını kendin de say.'));
  };
})(window);
