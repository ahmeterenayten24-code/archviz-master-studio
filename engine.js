/* ARCHVIZ MASTER STUDIO — engine: sun solver, optics, prompt intelligence, platform adapters, validation. No DOM. */
(function (root) {
  const A = root.AVS, E = (A.engine = {});
  const rad = Math.PI / 180, deg = 180 / Math.PI;
  const has = v => v !== '' && v != null && !(Array.isArray(v) && !v.length);
  const low = s => String(s).toLowerCase();
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const an = s => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
  const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  const lvl3 = (v, w) => (v < 0.34 ? w[0] : v < 0.67 ? w[1] : w[2]);
  const r1 = v => Math.round(v * 10) / 10;

  // ---------- sun ----------
  E.sun = function (st) {
    const L = st.light, lat = +(st.project.lat == null ? 40 : st.project.lat);
    let az, el, hour = null, sr = null, ss = null, never = false, always = false;
    if (L.sunMode === 'manual') { az = +L.sunAz; el = +L.sunEl; }
    else {
      if (!L.time) return null;
      let n = { Spring: 80, Summer: 172, Autumn: 266, Winter: 355 }[L.season || 'Spring'];
      if (lat < 0) n = (n + 182) % 365;
      const dec = 23.44 * Math.sin((2 * Math.PI * (284 + n)) / 365) * rad, phi = lat * rad;
      const x = -Math.tan(phi) * Math.tan(dec);
      let H0; if (x >= 1) { never = true; H0 = 0; } else if (x <= -1) { always = true; H0 = Math.PI; } else H0 = Math.acos(x);
      const half = (H0 * deg) / 15; sr = 12 - half; ss = 12 + half;
      const elAt = t => Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos((t - 12) * 15 * rad)) * deg;
      let gold = ss; while (gold > 12 && elAt(gold) < 6) gold -= 0.02;   // sun 6° above the horizon
      let blue = ss; while (blue < ss + 2.5 && elAt(blue) > -4) blue += 0.02; // sun 4° below the horizon
      hour = { Sunrise: sr + 0.2, Morning: sr + (12 - sr) * 0.4, 'Late Morning': sr + (12 - sr) * 0.78, 'Solar Noon': 12, Afternoon: 12 + (ss - 12) * 0.5, 'Golden Hour': gold, Sunset: ss - 0.12, 'Blue Hour': blue, Night: Math.min(ss + 3.5, 24) }[L.time];
      const H = (hour - 12) * 15 * rad;
      el = elAt(hour);
      az = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) * deg + 180 + 360) % 360;
    }
    const phase = el < -6 ? 'night' : el <= 0.3 ? 'twilight' : 'day';
    const compass = A.COMPASS[Math.round(az / 45) % 8];
    let rel = null, relTxt = '', shadowTxt = '', side = '';
    if (L.facing) {
      rel = ((az - A.COMPASS.indexOf(L.facing) * 45 + 540) % 360) - 180;
      const a = Math.abs(rel); side = rel > 0 ? 'left' : 'right'; const opp = rel > 0 ? 'right' : 'left';
      if (a <= 25) { relTxt = 'almost frontally, from behind the camera, lighting the main facade evenly'; shadowTxt = 'shadows fall away from the camera, behind the building and its projecting elements'; }
      else if (a <= 75) { relTxt = `obliquely from the ${side}, modelling the main facade with clear light and shade`; shadowTxt = `shadows fall toward the ${opp}`; }
      else if (a <= 105) { relTxt = `at a grazing angle from the ${side}, almost parallel to the main facade, exaggerating every joint, reveal and surface relief`; shadowTxt = `raking shadows run toward the ${opp} across the facade`; }
      else { relTxt = `from behind the building on the ${side}, leaving the main facade in open shade with a bright rim along its ${side} edge`; shadowTxt = 'shadows fall toward the camera'; }
    }
    const ratio = el > 1 ? 1 / Math.tan(el * rad) : null;
    const kelvin = el <= 0 ? null : el < 4 ? 2400 : el < 8 ? 2900 : el < 15 ? 3300 : el < 25 ? 4300 : el < 40 ? 5000 : 5500;
    // facade-relative wording for a locked (unknown) camera: no screen left/right claims
    let facTxt = '', facShadow = '';
    if (rel != null) { const a = Math.abs(rel), opp = rel > 0 ? 'right' : 'left', ref = ' as one faces the main facade';
      facTxt = a <= 25 ? 'lighting the main facade almost frontally and evenly' : a <= 75 ? `lighting the main facade obliquely from its ${side}-hand side${ref}` : a <= 105 ? `grazing the main facade from its ${side}-hand side${ref}, exaggerating every joint, reveal and surface relief` : 'from behind the building, leaving the main facade in open shade';
      facShadow = a <= 25 ? 'shadows fall behind the building and its projecting elements' : a <= 105 ? `shadows fall toward the ${opp}-hand side${ref}` : 'shadows fall forward, in front of the main facade'; }
    return { az, el, hour, sr, ss, never, always, phase, compass, rel, relTxt, shadowTxt, facTxt, facShadow, side, ratio, kelvin };
  };
  const kWord = k => (k < 2600 ? 'very warm amber' : k < 3200 ? 'warm white' : k < 3800 ? 'soft warm-neutral' : k < 4600 ? 'neutral white' : k < 5600 ? 'cool daylight-white' : 'cold bluish-white');
  E.kWord = kWord;
  const sunWord = k => (k < 2600 ? 'deep orange-amber' : k < 3200 ? 'warm golden' : k < 3800 ? 'golden-warm' : k < 4600 ? 'slightly warm white' : 'neutral white');

  // ---------- optics ----------
  E.fov = function (st) {
    const f = parseInt(st.cam.focal, 10); if (!f) return null;
    const W = { 'Full Frame 36×24': 36, 'APS-C 23.6×15.7': 23.6, 'Medium Format 44×33': 44, 'Micro Four Thirds 17.3×13': 17.3 }[st.cam.sensor] || 36;
    const crop = 36 / W, eq = f * crop;
    return { f, W, crop, eq, h: 2 * Math.atan(W / (2 * f)) * deg, cls: eq < 20 ? 'an ultra-wide architectural view with strong spatial depth' : eq < 30 ? 'a wide-angle architectural view' : eq < 45 ? 'a moderate wide view close to natural vision' : eq <= 60 ? 'a natural, undistorted normal view' : 'a compressed telephoto view that flattens depth' };
  };

  // ---------- colour naming ----------
  E.colorName = function (hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '';
    const n = parseInt(m[1], 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
    const tone = l < 0.14 ? 'near-black' : l < 0.3 ? 'dark' : l < 0.55 ? 'mid-tone' : l < 0.78 ? 'light' : 'very light';
    if (l > 0.93 && s < 0.25) return 'white';
    if (l < 0.07) return 'black';
    if (s < 0.1) return (l > 0.86 ? 'off-white' : tone + ' neutral grey');
    if (s < 0.22) { const t = h < 70 || h > 330 ? 'warm' : h < 170 ? 'greenish' : 'cool'; return l > 0.82 ? `${t} off-white` : `${tone} ${t} grey`; }
    let hue;
    if (h < 15 || h >= 345) hue = 'red';
    else if (h < 45) hue = l < 0.42 ? 'brown' : s < 0.5 && l > 0.6 ? 'beige' : h < 28 ? 'terracotta-orange' : 'orange';
    else if (h < 65) hue = l < 0.4 ? 'olive-brown' : s < 0.5 ? 'sand' : 'yellow';
    else if (h < 160) hue = 'green'; else if (h < 200) hue = 'teal'; else if (h < 255) hue = 'blue'; else if (h < 290) hue = 'violet'; else hue = 'magenta-pink';
    return `${tone} ${s < 0.4 ? 'muted ' : ''}${hue}`;
  };
  const colTxt = hex => { const n = E.colorName(hex); return n ? `${n} (${hex.toUpperCase()})` : ''; };
  const roughTxt = v => (v <= 0.08 ? 'mirror-polished with sharp reflections' : v < 0.2 ? 'glossy with clear reflections' : v <= 0.45 ? 'satin with soft, blurred reflections' : v < 0.65 ? 'matte with only a faint sheen' : 'rough and fully diffuse, no visible reflections');
  const signed = (v, name, pos, neg) => { const a = Math.abs(v); if (a < 0.12) return ''; return `${a < 0.4 ? 'slightly' : a < 0.75 ? 'clearly' : 'strongly'} ${v > 0 ? pos : neg} ${name}`; };

  // ---------- zones ----------
  E.zoneWhere = function (r) {
    if (!r) return '';
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const v = cy < 0.36 ? 'upper' : cy < 0.64 ? 'middle' : 'lower', h = r.w > 0.8 ? 'full-width' : cx < 0.36 ? 'left' : cx < 0.64 ? 'central' : 'right';
    return `the ${v} ${h} part of the image`;
  };
  E.zoneEff = function (z, st) {
    const lib = A.libMat(z.family, z.type, st.customMaterials);
    const fm = z.fam || {}, fr = { polished: 0.1, honed: 0.4, flamed: 0.85, 'bush-hammered': 0.95, 'split-face': 0.95, 'gloss lacquered': 0.12, 'matte lacquered': 0.5, oiled: 0.45, waxed: 0.4, 'raw unfinished': 0.75, 'matte powder coat': 0.55 }[fm.stoneFinish || fm.woodFinish || fm.coating];
    return { lib, finRough: fr, rough: z.rough == null ? (fr != null ? fr : lib.rough) : z.rough, metal: z.metal == null ? lib.metal : z.metal, trans: z.trans == null ? lib.trans || 0 : z.trans, ior: z.ior == null ? lib.ior : z.ior, hex: z.color || lib.hex };
  };
  E.zoneLine = function (z, st, idx, useRef) {
    const e = E.zoneEff(z, st), f = z.fam || {}, bits = [];
    const col = colTxt(e.hex);
    if (z.family === 'Glass' || e.trans > 0.5) {
      bits.push(e.rough > 0.25 ? 'translucent, diffusing the view through it' : e.trans < 0.5 ? 'mostly mirror-like from outside, interior barely visible' : 'transparent');
      if (e.rough <= 0.25 && (!has(f.extRefl) || f.extRefl === 0.5)) bits.push('reflecting the real sky and surroundings, more strongly at glancing angles');
      if (e.rough <= 0.25 && e.trans >= 0.5 && (!has(f.interiorVis) || f.interiorVis === 0.5)) bits.push('interior dimly visible behind the reflections');
      bits.push('pane divisions and frame lines exactly as in the source');
      if (has(f.interiorVis)) bits.push(f.interiorVis < 0.3 ? 'interior barely visible behind reflections' : f.interiorVis > 0.7 ? 'interior clearly visible through the glass' : 'interior partly visible behind soft reflections');
      if (has(f.extRefl) && f.extRefl !== 0.5) bits.push(f.extRefl > 0.65 ? 'strong exterior reflections of sky and surroundings' : f.extRefl < 0.35 ? 'low exterior reflectivity' : '');
      if (f.tint > 0.1 || z.color) bits.push(`${lvl3(f.tint || 0.3, ['faint', 'noticeable', 'strong'])} ${E.colorName(e.hex)} tint`);
      if (f.fresnel) bits.push('reflections strengthen at glancing angles (Fresnel)');
      if (f.double) bits.push('double-glazing visible as a faint second reflection');
      if (f.edge) bits.push('green tint on exposed glass edges');
      if (f.thickness) bits.push(`${f.thickness} mm thick`);
    } else {
      if (col && (e.metal <= 0.6 || z.color)) bits.push(col);
      bits.push(roughTxt(e.rough));
      if (z.metal != null && z.metal !== e.lib.metal) bits.push(e.metal > 0.6 ? 'metallic reflections tinted by the surface colour' : e.metal > 0.2 ? 'semi-metallic sheen' : 'non-metallic');
    }
    if (z.spec !== 0.5 && z.family !== 'Glass') bits.push(z.spec > 0.65 ? 'pronounced specular highlights' : z.spec < 0.35 ? 'subdued highlights' : '');
    if (z.opacity < 0.95) bits.push(z.opacity < 0.4 ? 'largely see-through' : 'semi-opaque');
    if (z.normal !== 1) bits.push(z.normal > 1.2 ? 'emphasised fine surface relief' : z.normal < 0.8 ? 'very flat, smooth surface relief' : '');
    if (z.bump > 0.1) bits.push(`${lvl3(z.bump, ['fine', 'visible', 'deep'])} tactile surface texture`);
    if (z.disp > 0) bits.push(`real physical relief about ${z.disp} mm deep that catches light and casts micro-shadows`);
    if (z.sss > 0.1) bits.push(`${lvl3(z.sss, ['slight', 'soft', 'marked'])} translucency where light passes through thin edges`);
    if (z.coat > 0.1) bits.push(`${lvl3(z.coat, ['thin', 'clear', 'thick glossy'])} clear-coat layer over the surface`);
    if (z.aniso > 0.1) bits.push('stretched, directional highlights (anisotropic)');
    if (z.emis > 0) bits.push(`self-illuminated, emitting a ${lvl3(z.emis / 10, ['faint', 'clear', 'bright'])} ${E.colorName(z.emisCol) || 'white'} glow`);
    if (z.texScale !== 1) bits.push(z.texScale > 1.3 ? 'pattern at a larger-than-usual scale' : z.texScale < 0.75 ? 'pattern at a fine, small scale' : '');
    if (z.texRot) bits.push(`pattern direction rotated ${z.texRot}°`);
    // family controls
    if (f.formwork) bits.push(f.formwork); if (f.pores > 0.1) bits.push(`${lvl3(f.pores, ['a few', 'scattered', 'many'])} small air pores`);
    if (f.grainDir) bits.push(`${f.grainDir} grain`); if (f.grainScale) bits.push(`${f.grainScale} grain pattern`);
    if (has(f.grainContrast) && f.grainContrast !== 0.5 && z.family === 'Wood') bits.push(f.grainContrast > 0.65 ? 'high-contrast grain' : f.grainContrast < 0.35 ? 'low-contrast, even grain' : '');
    if (f.knots) bits.push(f.knots); if (f.woodFinish) bits.push(`${f.woodFinish} finish`); if (f.weather) bits.push(f.weather); if (f.imperf) bits.push('natural imperfections and tone variation between boards');
    if (f.brushDir) bits.push(`${f.brushDir} brushing lines`); if (f.oxid > 0.1) bits.push(`${lvl3(f.oxid, ['light', 'moderate', 'heavy'])} oxidation`); if (f.coating) bits.push(f.coating); if (f.edgeWear > 0.1) bits.push(`${lvl3(f.edgeWear, ['slight', 'visible', 'heavy'])} wear on edges`);
    if (f.stoneFinish) bits.push(`${f.stoneFinish} finish`); if (has(f.veining) && f.veining !== 0.5 && z.family === 'Stone') bits.push(f.veining > 0.65 ? 'strong veining' : f.veining < 0.35 ? 'very little veining' : ''); if (f.coursing) bits.push(f.coursing);
    if (f.jointPat) bits.push(`${f.jointPat} joints`); if (f.panelSize) bits.push(`panels about ${f.panelSize}`); if (f.perf > 0.05) bits.push(`about ${Math.round(f.perf * 100)}% open area`);
    if (f.bond) bits.push(f.bond); if (f.mortar) bits.push(f.mortar);
    if (z.cond) bits.push(z.cond); if (z.note) bits.push(z.note);
    const where = z.rect && useRef !== false ? ` (${E.zoneWhere(z.rect)}, marked ${idx + 1} on the annotated reference)` : '';
    return `${z.name || 'Zone'}${where}: ${e.lib.desc} — ${bits.filter(Boolean).join('; ')}.`;
  };

  // ---------- phrase tables ----------
  const PROJ = { Perspective: 'natural perspective projection', 'Two-Point Perspective': 'two-point perspective with every vertical line parallel', 'Three-Point Perspective': 'three-point perspective with converging verticals', Orthographic: 'orthographic projection with no perspective foreshortening', 'Parallel Projection': 'parallel projection', Isometric: 'isometric projection with equal foreshortening on all three axes', Axonometric: 'axonometric projection seen from above', Panoramic: 'wide panoramic view', 'Cylindrical Panorama': 'cylindrical panoramic projection', '360° View': 'full 360° equirectangular panorama' };
  const NOPERSP = ['Orthographic', 'Parallel Projection', 'Isometric', 'Axonometric'];
  const MOOD = { Sunrise: 'first light just after sunrise', Morning: 'fresh morning light', 'Late Morning': 'bright late-morning light', 'Solar Noon': 'high midday sun', Afternoon: 'clear afternoon light', 'Golden Hour': 'golden-hour light shortly before sunset', Sunset: 'sunset light with the sun on the horizon', 'Blue Hour': 'blue hour just after sunset', Night: 'night' };
  const SKY = { 'Physical Sky': 'physically accurate sky gradient, deeper at the zenith and paler toward the horizon', 'Hosek-Wilkie Sky': 'physically accurate sky with realistic haze brightening toward the horizon', 'Nishita Sky': 'physically accurate atmospheric sky with natural horizon glow', 'HDRI Sky': 'natural photographic sky, as captured in a real HDRI panorama', 'Clear Sky': 'clear, cloudless sky', 'Overcast Sky': 'uniform overcast sky giving soft, almost shadowless light', 'Partly Cloudy': 'blue sky with scattered cumulus clouds', 'Dramatic Sky': 'dramatic sky with heavy, textured clouds and breaks of light', 'Sunset Sky': 'sunset sky grading from warm orange at the horizon to deep blue above', 'Twilight Sky': 'deep-blue twilight sky with a faint warm band at the horizon' };
  const WX = { Clear: 'Clear, dry weather.', 'Partly Cloudy': 'Fair weather with passing clouds.', Overcast: 'Overcast weather with flat, even daylight.', Rain: 'It is raining: fine visible rain, darkened wet surfaces.', 'After Rain': 'Just after rain: the air is clear, every horizontal surface is still wet.', Fog: 'Fog reduces contrast and hides the distance.', Mist: 'Light mist softens the background.', Snow: 'Snowy winter conditions.', Haze: 'Warm atmospheric haze softens distant objects.', 'Dusty Atmosphere': 'Dry, dusty air gives the light a pale, diffuse quality.' };
  const CTX = { 'Urban Street': 'on an urban street with pavements and neighbouring city buildings', 'Residential Context': 'in a quiet residential neighbourhood', 'Historic Context': 'within a historic urban fabric of older masonry buildings', 'Industrial Context': 'in an industrial district with utilitarian sheds and yards', 'Natural Landscape': 'in an open natural landscape', 'School Campus': 'on a school campus with open courtyards and paths', 'Public Square': 'facing a paved public square', 'Dense Urban Fabric': 'in a dense city block, tightly framed by neighbouring buildings', 'Suburban Environment': 'in a low-density suburban setting' };
  const LOOK = { AgX: 'natural tonal response with gentle highlight roll-off and no clipped or neon colours', Filmic: 'filmic tonal response with soft shoulder in the highlights and open shadows', Standard: 'direct, crisp sRGB contrast', Neutral: 'neutral, colour-accurate rendition with no stylisation', 'High Contrast': 'punchy high-contrast rendition with deep blacks', 'ACES-inspired Look': 'cinematic wide-gamut look with rich contrast and slightly saturated highlights' };
  const PHOTO = { 'Neutral Architectural Photography': 'neutral, documentary architectural photography: true colours, straight lines, no effects', 'Editorial Architecture': 'editorial architecture photography with confident contrast and strong graphic shapes', 'Cinematic Architecture': 'cinematic mood with controlled contrast and atmospheric depth', 'Warm Natural Photography': 'warm, natural photography with inviting tones', 'Cool Minimal Photography': 'cool, minimal photography with restrained colour and clean whites', 'High Dynamic Range': 'wide dynamic range with detail held in both sky and shadows, without a halo-heavy HDR look', 'Soft Filmic Look': 'soft filmic look with low contrast and gentle colours', 'Contemporary Magazine Look': 'contemporary architecture-magazine look: clean, bright, precise' };
  const TARGET = { Photorealism: 'indistinguishable from a real photograph', 'Micro Detail': 'fine micro detail visible at full zoom', 'Material Accuracy': 'materials that behave physically correctly under this light', 'Natural Lighting': 'natural, believable light', 'Realistic Reflections': 'reflections that show the actual surroundings', 'Accurate Shadows': 'shadows consistent with one light direction', 'Fine Surface Imperfections': 'subtle real-world imperfections instead of sterile CGI surfaces', 'Texture Fidelity': 'textures at true real-world scale', 'High Dynamic Range Appearance': 'full tonal range without blown highlights or crushed blacks', 'Architectural Photography Quality': 'the finish of professional architectural photography' };
  const PURPOSE = { 'Architectural Competition': 'for an architectural competition entry', 'Academic Jury': 'for an academic design-jury presentation', 'Client Presentation': 'for a client presentation', Portfolio: 'for a professional portfolio', Marketing: 'for marketing material', 'Construction Visualization': 'for construction-stage visualization', 'Concept Development': 'for concept development', 'Professional Architectural Photography': 'in the manner of commissioned architectural photography' };
  const AUD = { 'Jury of architects': 'The architecture must read clearly and honestly; avoid theatrical effects.', 'Academic instructors': 'The architectural idea must read clearly and honestly; avoid theatrical effects.', 'Private client': 'The image should feel inviting and aspirational while staying truthful to the design.', 'Investors / developers': 'The image should feel polished and confident.', 'General public': 'The image should feel accessible and lively.', 'Construction team': 'Materials and junctions must be technically legible.' };
  const FIX = { 'IES Photometric Light': 'photometric downlights with realistic IES beam patterns', 'Emissive Material': 'self-illuminated emissive surfaces', 'LED Strip': 'concealed LED strips', 'Wall Washer': 'wall-washer lights giving an even vertical wash', 'Grazing Light': 'grazing lights set close to the surface to reveal texture', Uplighting: 'uplights', Downlighting: 'recessed downlights', 'Cove Lighting': 'concealed cove lighting', 'Indirect Lighting': 'indirect, hidden-source lighting' };
  const SEASON = { Spring: 'spring condition: fresh light-green foliage, some blossom', Summer: 'summer condition: full, deep-green foliage', Autumn: 'autumn condition: yellow, orange and brown foliage with some fallen leaves', Winter: 'winter condition: deciduous trees bare, evergreens unchanged' };
  E.TITLES = [null, ['Role & Objective', 'Rol ve Amaç'], ['Source Image Interpretation', 'Kaynak Görsel Yorumu'], ['Primary Architectural Intent', 'Mimari Niyet'], ['Absolute Geometry Preservation', 'Mutlak Geometri Koruması'], ['Camera & Composition', 'Kamera ve Kompozisyon'], ['Lighting & Solar Conditions', 'Işık ve Güneş'], ['Physical Material Description', 'Fiziksel Malzeme Tanımı'], ['Facade Engineering', 'Cephe Mühendisliği'], ['Landscape & Context', 'Peyzaj ve Bağlam'], ['Human Activity', 'İnsan Etkinliği'], ['Atmospheric Conditions', 'Atmosfer'], ['Photographic Characteristics', 'Fotoğrafik Karakter'], ['Rendering Quality Targets', 'Render Kalite Hedefleri'], ['Color Management', 'Renk Yönetimi'], ['Post Production', 'Post Prodüksiyon'], ['Negative Instructions', 'Negatif Talimatlar'], ['Final Output Requirements', 'Çıktı Gereksinimleri']];
  E.VARIANTS = { full: 'Full Master Prompt', short: 'Short Optimized Prompt', geometry: 'Strict Geometry Prompt', material: 'Material-Only Prompt', lighting: 'Lighting-Only Prompt', facade: 'Facade-Only Prompt', context: 'Context-Only Prompt' };
  E.PLATFORMS = { gemini_edit: 'Gemini — Image Editing', gemini_gen: 'Gemini — Image Generation', chatgpt: 'ChatGPT — Image Generation', generic: 'Other (diffusion / tag tabanlı)' };
  const VSECS = { geometry: [1, 2, 4, 16, 17], material: [1, 2, 4, 7, 16, 17], lighting: [1, 2, 4, 6, 11, 16, 17], facade: [1, 2, 4, 8, 16, 17], context: [1, 2, 4, 9, 10, 11, 16, 17] };
  const VSCOPE = { geometry: 'Only raise the rendering realism of the image. Change nothing else.', material: 'Change the materials only. Keep the existing lighting, camera, surroundings and people exactly as they are.', lighting: 'Change the lighting and atmosphere only. Keep the existing materials, camera, surroundings and people exactly as they are.', facade: 'Refine the facade detailing only. Keep the existing lighting, camera, surroundings and people exactly as they are.', context: 'Develop the surroundings only. Keep the building, its materials, the lighting direction and the camera exactly as they are.' };

  // ---------- section builders ----------
  E.sections = function (st, platform) {
    const P = st.project, lvl = +st.fid.level || 3, useRef = !!st.image.present && platform !== 'gemini_gen';
    const sun = E.sun(st), fov = E.fov(st);
    const camLocked = useRef && st.fid.locks.includes('Camera Lock');
    const lab = (m, k) => { if (m === 'project') return 'Proje › ' + A.PROJECT_FIELDS.find(f => f.k === k).l; const f = A.fieldOf(m, k); return A.MODULE_TR[m] + ' › ' + (f ? f.l : k); };
    const show = v => (Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? (v ? 'açık' : 'kapalı') : v);
    const S = (m, ...ks) => ks.filter(k => has((m === 'project' ? P : st[m])[k])).map(k => lab(m, k) + ': ' + show((m === 'project' ? P : st[m])[k]));
    const L = (t, s, p, g) => ({ t, s: s || [], p: p || 2, g });
    const out = [];
    const add = (id, lines) => { lines = lines.filter(Boolean); if (lines.length) out.push({ id, title: E.TITLES[id][0], tr: E.TITLES[id][1], lines }); };
    const typeN = P.type ? low(P.type) : 'building';
    const subject = [P.floors ? `${P.floors}-storey` : '', P.style ? low(P.style) : '', typeN].filter(Boolean).join(' ');
    const realism = st.q.realism || 'photorealistic architectural visualization';
    const purpose = PURPOSE[P.purpose] || '';

    // 1
    add(1, [
      L(`Act as a senior architectural visualization artist and architectural photographer. ${useRef ? `Turn the attached ${st.image.kind} of ${an(subject)} into ${an(realism)}` : `Create ${an(realism)} of ${an(subject)}`}${purpose ? ' ' + purpose : ''}.`, S('project', 'type', 'floors', 'style', 'purpose').concat(S('q', 'realism')), 1, `${realism}, ${subject}`),
      P.scope ? L(`It is ${an(low(P.scope))} view.`, S('project', 'scope'), 3, low(P.scope) + ' view') : null,
      useRef ? L('Change only the appearance (materials, light, surroundings) as described below, never the shape. Surfaces this brief does not mention get a plausible real material close to their source colour.', ['Motor › referans görsel yüklü'], 1) : null
    ]);

    // 2
    const items = st.analysis.items || [];
    const ok = items.filter(i => i.decision === 'ok' && i.status !== 'not_visible' && i.note);
    const nv = items.filter(i => i.status === 'not_visible' && i.decision !== 'rejected');
    const okTxt = ok.map(i => `${low(i.label)}: ${i.note.replace(/\.$/, '')}`).join('; ');
    if (useRef) add(2, [
      L(`The attached image is ${an(st.image.kind)} and is the single source of truth for geometry, proportions, openings and viewpoint.`, ['Görsel › Source kind: ' + st.image.kind], 1),
      /screenshot|clay|sketch|draft/.test(st.image.kind) ? L('Treat its flat viewport colours, edge lines, default shading and empty background as placeholders to be replaced, not as design intent.', ['Görsel › Source kind: ' + st.image.kind], 2) : null,
      okTxt ? L(`Confirmed reading of the source — ${okTxt}.`, ok.map(i => 'Analiz › ' + i.label + ' (onaylı)'), 2) : null,
      nv.length ? L(`Not visible in the source, so do not invent: ${list(nv.map(i => low(i.label)))}.`, nv.map(i => 'Analiz › ' + i.label + ' (Not Visible)'), 2) : null
    ]);
    else if (okTxt) { out.push({ id: 2, title: 'Building Description', tr: 'Yapı Tanımı', lines: [L(`The building — ${okTxt}.`, ok.map(i => 'Analiz › ' + i.label + ' (onaylı)'), 1)] }); }

    // 3
    const loc = [P.location ? 'in ' + P.location : '', P.climate ? `(${low(P.climate)} climate)` : ''].filter(Boolean).join(' ');
    const sc = [P.scale ? low(P.scale.replace(/\s*\(.*\)/, '')) + '-scale building' : '', P.dims ? 'approximately ' + P.dims : '', P.construction ? low(P.construction) : ''].filter(Boolean).join(', ');
    add(3, [
      (P.func || loc) ? L(`${cap(subject)}${P.func ? ' — ' + P.func : ''}${loc ? ', ' + loc : ''}.`, S('project', 'func', 'location', 'climate').filter(x => !/: $/.test(x)), 2, [P.func, P.location].filter(Boolean).join(', ')) : null,
      sc ? L(cap(sc) + '.', S('project', 'scale', 'dims', 'construction').filter(x => !/: (null)?$/.test(x)), 3) : null,
      P.presentation || P.audience ? L(`${P.presentation ? `This is ${an(low(P.presentation))}` : 'This image is'}${P.audience ? ` addressed to ${low(P.audience)}` : ''}. ${AUD[P.audience] || ''}`.trim(), S('project', 'presentation', 'audience').filter(x => !/: $/.test(x)), 2) : null,
      P.intent ? L(P.intent.trim().replace(/([^.!?])$/, '$1.'), S('project', 'intent'), 1) : null
    ]);

    // 4
    const locks = st.fid.locks.filter(l => l !== 'Camera Lock');
    if (useRef) {
      const perm = { 1: 'Permitted change: none beyond raising realism. Keep the material layout, the surroundings and the framing as they appear in the source.', 2: 'Permitted change: surface materials, colours, finishes and lighting only. The surroundings stay as shown in the source.', 3: 'Permitted change: the surface appearance of the building (materials, colours, finishes), the lighting, and the surroundings (ground, landscape, sky, people, vehicles). The form, outline and every opening of the building stay aligned with the source.', 4: 'Permitted change: the surface appearance of the building (materials, colours, finishes), the lighting, and the surroundings. The form, outline and every opening of the building stay aligned with the source.' }[lvl];
      add(4, [
        L('The attached image defines the geometry. Reproduce the building exactly as modelled: do not redesign, simplify, straighten, complete or "improve" any part of it.', S('fid', 'level'), 1, 'exact same building geometry as the reference image'),
        locks.length ? L(`Locked and unchangeable: ${list(locks.map(l => A.LOCK_TXT[l]))}.`, S('fid', 'locks'), 1, 'identical massing, floor count, openings and roof') : null,
        L('Every edge, corner and opening in the result must line up with the same edge in the source when the two images are overlaid.', S('fid', 'level'), 2),
        L(perm, S('fid', 'level'), 1),
        lvl === 4 && st.fid.allowed.length ? L(`In addition, these elements may be refined in detail without changing their position or overall size: ${list(st.fid.allowed)}.`, S('fid', 'allowed'), 1) : null
      ]);
    } else add(4, [P.floors ? L(`The building has exactly ${P.floors} floors; keep the massing and proportions as described and add no extra volumes.`, S('project', 'floors'), 1, `${P.floors} floors exactly`) : null]);

    // 5
    const c = st.cam, cl = [];
    const dof = () => {
      if (c.aperture) { const f = parseFloat(c.aperture.slice(2)); cl.push(L(`${c.aperture}: ${f <= 2.8 ? 'shallow depth of field' : f <= 5.6 ? 'moderate depth of field' : 'deep depth of field, sharp from foreground to background'}.`, S('cam', 'aperture'), 3, f <= 2.8 ? 'shallow depth of field' : 'deep focus')); }
      if (c.focus) cl.push(L(`Focus on ${c.focus}.`, S('cam', 'focus'), 3));
      if (c.blur > 0.1) cl.push(L(`${cap(lvl3(c.blur, ['subtle', 'moderate', 'strong']))} background blur.`, S('cam', 'blur'), 3));
      if (c.bokeh) cl.push(L('Soft round bokeh in out-of-focus highlights.', S('cam', 'bokeh'), 3));
      if (c.tiltshift) cl.push(L('Tilt-shift selective focus: a narrow horizontal band of sharpness with blur above and below.', S('cam', 'tiltshift'), 2));
    };
    if (camLocked) {
      cl.push(L('Keep the exact camera of the attached image: same position, viewing direction, focal length, horizon height and framing. Do not re-frame, zoom, rotate or crop.', ['Sadakat › Locks: Camera Lock'], 1, 'same camera angle and framing as the reference'));
      dof();
    } else {
      const nop = NOPERSP.includes(c.projection);
      if (c.projection) cl.push(L(`${cap(PROJ[c.projection])}.`, S('cam', 'projection'), 1, PROJ[c.projection]));
      if (fov && !nop) cl.push(L(`Shot on a ${fov.f} mm lens on a ${c.sensor.replace(/ [\d.×]+$/, '').toLowerCase()} sensor (about ${Math.round(fov.h)}° horizontal field of view): ${fov.cls}.`, S('cam', 'focal', 'sensor'), 1, `${fov.f}mm lens`));
      if (c.verticals) cl.push(L(`${cap(c.verticals)}.`, S('cam', 'verticals'), 1, c.verticals.replace(/ \(.*/, '')));
      if (c.distortion) cl.push(L(`Lens rendering: ${c.distortion}.`, S('cam', 'distortion'), 3));
      if (Math.abs(c.shift) > 0.1) cl.push(L(c.shift > 0 ? 'The lens is shifted upward so the full height of the building is included while the camera stays level.' : 'The lens is shifted downward to include more foreground while the camera stays level.', S('cam', 'shift'), 2));
      if (c.height != null) cl.push(L(`Camera height ${c.height} m above ground (${c.height < 0.9 ? 'low viewpoint' : c.height <= 1.9 ? 'human eye level' : c.height <= 12 ? 'elevated viewpoint' : 'aerial viewpoint'}).`, S('cam', 'height'), 2, c.height <= 1.9 ? 'eye-level view' : 'elevated view'));
      if (c.distance != null) cl.push(L(`Camera about ${c.distance} m from the building.`, S('cam', 'distance'), 3));
      if (c.view) cl.push(L(`${cap(c.view)}.`, S('cam', 'view'), 1, c.view));
      if (c.elev) cl.push(L(`Camera ${c.elev}.`, S('cam', 'elev'), 2));
      if (c.target) cl.push(L(`Aimed at ${c.target}.`, S('cam', 'target'), 3));
      if (Math.abs(c.hoff) > 0.1) cl.push(L(`The building sits ${Math.abs(c.hoff) > 0.5 ? 'clearly' : 'slightly'} ${c.hoff < 0 ? 'left' : 'right'} of centre in the frame.`, S('cam', 'hoff'), 3));
      if (Math.abs(c.voff) > 0.1) cl.push(L(`Horizon placed ${c.voff < 0 ? 'low' : 'high'} in the frame, giving more room to the ${c.voff < 0 ? 'sky' : 'foreground'}.`, S('cam', 'voff'), 3));
      if (Math.abs(c.roll) >= 0.5) cl.push(L(`Camera rolled ${c.roll}° off level.`, S('cam', 'roll'), 2));
      if (c.comp.length) cl.push(L(`Composition: ${list(c.comp.map(low))}.`, S('cam', 'comp'), 2, c.comp.map(low).join(', ')));
      dof();
    }
    add(5, cl);

    // 6
    const li = st.light, ll = [], w = st.wx;
    const diffuse = /Overcast/.test(li.sky) || /^(Overcast|Rain|Fog|Snow)$/.test(w.cond) || w.fog > 0.5;
    const veiled = !diffuse && (/^(Mist|Haze|Dusty Atmosphere)$/.test(w.cond) || w.cloud > 0.66);
    if (sun || li.time) {
      const mood = li.time ? MOOD[li.time] : '';
      const seas = li.season ? `, ${low(li.season)}` : '';
      if (sun && sun.phase === 'day' && diffuse) {
        ll.push(L(`${cap(mood || 'daylight')}${seas}, under full cloud cover: no direct sunlight and no hard cast shadows. Soft, even light comes from the whole sky, slightly brighter toward the sun's side; only soft contact shadows appear under overhangs and where objects meet the ground.`, S('light', 'time', 'season', 'sky').concat(S('wx', 'cond')), 1, 'soft overcast daylight, no hard shadows'));
      } else if (sun && sun.phase === 'day') {
        const edge = veiled ? 'soft, feathered edges' : li.sunDia < 1 ? 'crisp, well-defined edges' : li.sunDia < 4 ? 'slightly softened edges' : 'soft, feathered edges';
        const relTxt = camLocked ? sun.facTxt : sun.relTxt, shadowTxt = camLocked ? sun.facShadow : sun.shadowTxt;
        const h = sun.el < 12 ? 'very low' : sun.el < 28 ? 'low' : sun.el < 50 ? 'medium-height' : 'high';
        ll.push(L(cap(`${mood ? mood + seas + ': ' : ''}${an(h)} sun about ${Math.round(sun.el)}° above the horizon in the ${low(sun.compass)}${relTxt ? ', ' + (/^(lighting|grazing)/.test(relTxt) ? relTxt : 'striking the building ' + relTxt) : ''}.`), li.sunMode === 'manual' ? S('light', 'sunAz', 'sunEl', 'facing') : S('light', 'time', 'season', 'facing').concat(S('project', 'lat')), 1, `${mood || 'sunlight'}, ${h} sun`));
        ll.push(L(`${cap(shadowTxt || 'shadows are cast consistently')}${sun.ratio ? (sun.ratio > 0.85 && sun.ratio < 1.15 ? ', about as long as the objects casting them are tall' : `, about ${sun.ratio > 8 ? 'eight or more' : r1(sun.ratio)} times as long as the objects casting them are tall`) : ''}, with ${edge}.${veiled ? ' The sun is veiled, so contrast between lit and shaded faces stays low.' : ''} Every shadow and highlight in the image agrees with this one sun direction.`, ['Motor › güneş çözücü (elevation ' + Math.round(sun.el) + '°)'].concat(S('light', 'sunDia')), 1, sun.ratio > 2.5 ? 'long shadows' : 'short crisp shadows'));
        ll.push(L(`Sunlight is ${sunWord(sun.kelvin)} (about ${sun.kelvin} K); shadows are filled with cooler, bluish skylight.`, ['Motor › güneş yüksekliğinden renk sıcaklığı'], 2, sun.kelvin < 3800 ? 'warm sunlight' : 'neutral daylight'));
        if (li.sunInt && !veiled) ll.push(L(`${cap(li.sunInt)}.`, S('light', 'sunInt'), 2));
      } else if (sun && sun.phase === 'twilight') {
        ll.push(L(`${cap(mood || 'twilight')}${seas}: the sun is at or just below the horizon in the ${low(sun.compass)}. No direct sunlight and no cast sun shadows; a soft directional glow comes from that part of the sky and everything else is lit by cool, even skylight.`, S('light', 'time', 'season'), 1, 'blue hour, soft ambient skylight'));
      } else if (sun) {
        ll.push(L(`Night${seas}: no sunlight. The scene is lit only by artificial light and faint ambient sky glow; unlit surfaces stay dark but legible.`, S('light', 'time'), 1, 'night scene'));
      } else ll.push(L(`${cap(mood)}${seas}.`, S('light', 'time'), 1, mood));
    }
    if (li.sky) ll.push(L(`Sky: ${sun && sun.phase !== 'day' && /Clear|Physical|Hosek|Nishita|HDRI|Partly/.test(li.sky) ? (sun.phase === 'night' ? 'clear night sky, deep blue-black with a faint glow at the horizon' : SKY['Twilight Sky']) : SKY[li.sky]}.`, S('light', 'sky'), 1, low(li.sky)));
    if (li.interior && li.interior !== 'off') ll.push(L(`Interior lights ${li.interior}: ${kWord(li.interiorK)} light (${li.interiorK} K).`, S('light', 'interior', 'interiorK'), 1, 'interior lights glowing through the glazing'));
    else if (li.interior === 'off' && sun && sun.phase !== 'day') ll.push(L('Interior lights are off; windows read dark.', S('light', 'interior'), 2));
    (li.fixtures || []).forEach((f, i) => ll.push(L(`${cap(FIX[f.type] || low(f.type) + 's')} ${f.where}: ${f.intensity} ${kWord(f.kelvin)} light (${f.kelvin} K)${f.beam ? ', ' + f.beam.replace(/ \(.*/, '') + ' beam' : ''}${f.falloff ? ', ' + f.falloff : ''}${f.shadow ? ', ' + f.shadow + ' shadows' : ''}.`, [`Işık › Fixture ${i + 1}: ${f.type}`], 2)));
    if (li.bounce !== 0.5) ll.push(L(li.bounce > 0.5 ? 'Generous bounced light fills the shadows; no area falls to pure black.' : 'Restrained bounce light: shadows stay deep and defined.', S('light', 'bounce'), 3));
    if (li.ao !== 0.5) ll.push(L(li.ao > 0.5 ? 'Pronounced contact shadows and ambient occlusion where surfaces meet.' : 'Only light, subtle contact shadows.', S('light', 'ao'), 3));
    if (li.bleed) ll.push(L('Subtle colour bleeding from sunlit coloured surfaces onto their neighbours.', S('light', 'bleed'), 3));
    if (li.specular) ll.push(L('Crisp specular highlights on glossy and metallic surfaces.', S('light', 'specular'), 3));
    if (li.volumetric) ll.push(L(`${cap(li.volumetric)} volumetric light: the air itself catches the light.`, S('light', 'volumetric'), 2, 'volumetric light'));
    if (li.godrays) ll.push(L('Visible light shafts where sun passes between solid elements.', S('light', 'godrays'), 2, 'light shafts'));
    if (li.scatter > 0.1) ll.push(L(`${cap(lvl3(li.scatter, ['slight', 'noticeable', 'strong']))} light scattering around bright sources.`, S('light', 'scatter'), 3));
    add(6, ll);

    // 7
    const ml = [];
    if (lvl < 2 && useRef) { if (st.zones.length) ml.push(L('Keep the material layout implied by the source and render those surfaces with realistic physical detail.', S('fid', 'level'), 1)); }
    else {
      st.zones.forEach((z, i) => ml.push(L(E.zoneLine(z, st, i, useRef), [`Malzeme › ${z.name}: ${z.family} / ${z.type}`], i < 4 ? 1 : 2, `${low(z.name)} in ${low(z.type)}`)));
      if (st.zones.length) ml.push(L(`Apply each material only within its own zone${useRef ? ', following the surface boundaries of the source' : ''}; texture, joint and panel sizes must be at true scale for a ${P.floors ? P.floors + '-storey ' : ''}building.`, ['Motor › bölge kuralı'], 2));
    }
    add(7, ml);

    // 8
    const f = st.fac, fl = [];
    const mm = (v, a) => (v < a[0] ? a[1] : v < a[2] ? a[3] : a[4]);
    if (f.system) fl.push(L(f.mode === 'refine' && lvl >= 2 ? `Detail the facade as ${an(low(f.system))}: within the existing module lines add the sub-details this system really has — joints, reveals, fixings and profiles.` : `Read the existing facade as ${an(low(f.system))} and render it with that system's real construction logic, keeping every module line exactly where it is.`, S('fac', 'system', 'mode'), 1, low(f.system)));
    if (f.mullW != null) fl.push(L(`${cap(mm(f.mullW, [45, 'ultra-slim', 65, 'slender', 'bold']))} mullions about ${f.mullW} mm wide${f.mullD != null ? ` and ${f.mullD} mm deep, ${f.mullD > 120 ? 'reading as fins that cast vertical shadow lines' : 'sitting nearly flush with the glass'}` : ''}.`, S('fac', 'mullW').concat(f.mullD != null ? S('fac', 'mullD') : []), 2));
    else if (f.mullD != null) fl.push(L(`Mullions about ${f.mullD} mm deep.`, S('fac', 'mullD'), 3));
    if (f.tranW != null || f.tranD != null) fl.push(L(`Transoms ${[f.tranW != null ? f.tranW + ' mm wide' : '', f.tranD != null ? f.tranD + ' mm deep' : ''].filter(Boolean).join(' and ')}.`, S('fac', 'tranW', 'tranD').filter(x => !/null$/.test(x)), 3));
    if (f.modW != null || f.modH != null) fl.push(L(`Facade module about ${[f.modW, f.modH].filter(v => v != null).join(' × ')} mm${useRef ? ', as far as this agrees with the divisions visible in the source' : ''}.`, S('fac', 'modW', 'modH').filter(x => !/null$/.test(x)), 2));
    if (f.joint != null) fl.push(L(`${f.joint <= 6 ? 'Hairline' : f.joint <= 15 ? 'Narrow' : 'Wide open'} joints of about ${f.joint} mm between panels.`, S('fac', 'joint'), 2));
    if (f.gap != null) fl.push(L(`Shadow gaps of about ${f.gap} mm reading as fine dark lines.`, S('fac', 'gap'), 3));
    if (f.recess != null) fl.push(L(`Openings recessed about ${f.recess} mm, ${f.recess >= 200 ? 'deep enough to cast strong shadows' : 'giving a shallow shadow line'}.`, S('fac', 'recess'), 2));
    if (f.reveal != null) fl.push(L(`Reveals about ${f.reveal} mm deep around openings.`, S('fac', 'reveal'), 3));
    if (f.offset != null) fl.push(L(`Alternate panels stand about ${f.offset} mm proud of their neighbours.`, S('fac', 'offset'), 3));
    if (f.rhythm) fl.push(L(`Facade rhythm: ${f.rhythm}${useRef ? ' — as already set by the source' : ''}.`, S('fac', 'rhythm'), 3));
    if (f.align) fl.push(L(`${cap(f.align)}.`, S('fac', 'align'), 3));
    if (f.finish || f.mullCol) fl.push(L(`Profiles: ${[f.finish, f.mullCol ? colTxt(f.mullCol) : ''].filter(Boolean).join(', ')}.`, S('fac', 'finish', 'mullCol').filter(x => !/: $/.test(x)), 2));
    if (f.fasten) fl.push(L(`${cap(f.fasten)}.`, S('fac', 'fasten'), 3));
    if (f.bracket) fl.push(L('Support brackets are visible where panels meet the structure.', S('fac', 'bracket'), 3));
    if (f.silicone) fl.push(L(`${cap(f.silicone)}.`, S('fac', 'silicone'), 3));
    if (f.spandrel) fl.push(L(`${cap(f.spandrel)}.`, S('fac', 'spandrel'), 2));
    if (f.reflEnv) fl.push(L(`The glazing reflects ${f.reflEnv}.`, S('fac', 'reflEnv'), 2));
    if (f.glassRefl !== 0.5) fl.push(L(f.glassRefl > 0.5 ? 'Glazing is strongly reflective, mirroring its surroundings.' : 'Glazing has low reflectivity.', S('fac', 'glassRefl'), 3));
    if (f.glassTrans !== 0.5) fl.push(L(f.glassTrans > 0.5 ? 'Interiors are clearly visible through the glazing.' : 'Interiors are barely visible behind the glazing.', S('fac', 'glassTrans'), 3));
    add(8, fl);

    // 9
    const e = st.env, el = [];
    const ctxFree = !(useRef && lvl < 3);
    const envSet = e.context || e.plants.length || e.hard.length || e.water.length;
    if (!ctxFree) { if (envSet) el.push(L('Keep the surroundings as they appear in the source; add no new context.', S('fid', 'level'), 1)); }
    else {
      if (e.context) el.push(L(`The building stands ${CTX[e.context]}.`, S('env', 'context'), 1, low(e.context)));
      if (e.neighbors) el.push(L(`Neighbouring buildings: ${e.neighbors}.`, S('env', 'neighbors'), 3));
      e.plants.forEach((p, i) => el.push(L(`${cap(p.density || '')} ${p.species ? `${p.species} (${low(p.type)})` : low(p.type)} ${p.place}${p.height != null ? `, about ${p.height} m tall` : ''}${p.canopy != null ? `, canopy about ${p.canopy} m wide` : ''}${p.leaf && p.leaf !== 'season-appropriate' ? `, ${p.leaf}` : ''}${p.dist ? `, ${p.dist}` : ''}.`.replace(/^\s+/, '').replace(/^./, m => m.toUpperCase()), [`Çevre › Vegetation ${i + 1}: ${p.type}`], 2, low(p.type))));
      if (e.plants.length && li.season) el.push(L(`All vegetation in ${SEASON[li.season]}.`, S('light', 'season'), 2));
      if (e.hard.length) el.push(L(`Ground surfaces: ${list(e.hard.map(low))}.`, S('env', 'hard'), 2, e.hard.map(low).join(', ')));
      if (e.water.length) el.push(L(`Water: ${list(e.water.map(low))}, reflecting the building and sky realistically.`, S('env', 'water'), 2, e.water.map(low).join(', ')));
      if (e.caustics && e.water.length) el.push(L('Light caustics from the water play on nearby surfaces.', S('env', 'caustics'), 3));
      if (el.length) el.push(L((useRef ? 'The surroundings fill only the empty background and ground areas inside the existing frame; nothing is placed in front of the building and the frame is not widened.' : 'The surroundings complete the scene without covering, altering or competing with the building.'), ['Motor › çevre kuralı'], 2));
    }
    add(9, el);

    // 10
    const h = st.ppl, hl = [];
    if (h.density === 'none') hl.push(L('No people and no vehicles in the image.', S('ppl', 'density'), 1, 'no people'));
    else if (h.density) {
      if (!ctxFree) hl.push(L('Add no people or vehicles that are not in the source.', S('fid', 'level'), 1));
      else {
        const cnt = h.count != null ? `about ${h.count} people` : { sparse: 'one to three people', moderate: 'four to eight people', busy: 'a lively group of more than nine people' }[h.density];
        hl.push(L(`${cap(cnt)}${h.ages.length ? ` — ${list(h.ages)}` : ''}${h.cloth ? `, in ${h.cloth}` : ''}${h.acts.length ? `, ${list(h.acts.map(low))}` : ''}${h.dist ? `, ${h.dist}` : ''}.`, S('ppl', 'density', 'acts').concat(h.count != null ? S('ppl', 'count') : [], h.ages.length ? S('ppl', 'ages') : [], h.cloth ? S('ppl', 'cloth') : [], h.dist ? S('ppl', 'dist') : []), 1, `${cnt} ${h.acts.map(low).join(', ')}`));
        hl.push(L('People are at correct human scale relative to door heights, in natural candid poses, lit by the same light as the building, standing on the ground plane beside or in front of the building without covering the entrance or key facade elements.', ['Motor › insan ölçeği kuralı'], 2));
        if (h.blur) hl.push(L('Walking figures show slight motion blur.', S('ppl', 'blur'), 3));
        if (h.veh.length) hl.push(L(`Vehicles: ${h.vehDens ? h.vehDens + ' — ' : ''}${list(h.veh.map(low))}, at correct scale and perspective, kept clear of the main view of the building.`, S('ppl', 'veh').concat(h.vehDens ? S('ppl', 'vehDens') : []), 2));
      }
    }
    add(10, hl);

    // 11
    const wl = [];
    if (w.cond) wl.push(L(WX[w.cond], S('wx', 'cond'), 1, low(w.cond)));
    if (w.cloud > 0.1) wl.push(L(`Cloud cover: ${lvl3(w.cloud, ['a few light clouds', 'about half the sky covered', 'nearly full cloud cover'])}.`, S('wx', 'cloud'), 3));
    if (w.fog > 0.1) wl.push(L(`${cap(lvl3(w.fog, ['thin', 'moderate', 'dense']))} fog; the building itself stays clearly readable.`, S('wx', 'fog'), 2));
    if (w.vis) wl.push(L(`Visibility: ${w.vis}.`, S('wx', 'vis'), 3));
    if (w.persp > 0.1) wl.push(L(`${cap(lvl3(w.persp, ['slight', 'clear', 'strong']))} atmospheric perspective: distant elements grow paler and bluer.`, S('wx', 'persp'), 3));
    if (w.humid) wl.push(L(`${cap(w.humid)}.`, S('wx', 'humid'), 3));
    if (w.wet > 0.1) wl.push(L(`${cap(lvl3(w.wet, ['slightly damp ground with darkened patches', 'wet ground with soft reflections', 'soaked, mirror-like ground reflecting the building and sky']))}.`, S('wx', 'wet'), 2, w.wet > 0.6 ? 'wet reflective ground' : ''));
    if (w.puddle) wl.push(L('Shallow puddles collect in low spots of the paving.', S('wx', 'puddle'), 3));
    if (w.snow > 0.05) wl.push(L(`${cap(lvl3(w.snow, ['a light dusting of snow', 'a few centimetres of settled snow', 'deep snow cover']))} on the ground, roof edges and horizontal ledges.`, S('wx', 'snow'), 2, 'snow'));
    if (w.wind) wl.push(L(`${cap(w.wind)}${w.windDir && w.wind !== 'calm, no wind' ? ' ' + w.windDir : ''}.`, S('wx', 'wind'), 3));
    if (w.vegMove) wl.push(L('Leaves and grasses show slight movement.', S('wx', 'vegMove'), 3));
    add(11, wl);

    // 12–15
    const co = st.col;
    add(12, [co.photo ? L(`Photographic character: ${PHOTO[co.photo]}.`, S('col', 'photo'), 1, low(co.photo)) : null,
      /photograph/.test(realism) ? L('The result should read as a real photograph taken on a tripod with a professional full-frame camera, not as a computer rendering.', S('q', 'realism'), 2) : null]);
    const q = st.q;
    add(13, [q.targets.length ? L(`Quality targets: ${list(q.targets.map(t => TARGET[t]))}.`, S('q', 'targets'), 2, q.targets.map(low).join(', ')) : null,
      q.detail !== 0.5 ? L(q.detail > 0.5 ? 'Very high level of fine detail in materials, joints and vegetation.' : 'Calm level of detail: clean surfaces, no busy texture.', S('q', 'detail'), 3) : null]);
    const tone = [co.exposure ? signed(co.exposure / 2, 'exposure', 'brighter', 'darker') : '', signed(co.contrast, 'contrast', 'higher', 'lower'), signed(co.highlights, 'highlights', 'brighter', 'recovered'), signed(co.shadows, 'shadows', 'lifted', 'deepened'), signed(co.whites, 'whites', 'brighter', 'softer'), signed(co.blacks, 'blacks', 'lifted', 'deeper'), signed(co.midtones, 'midtones', 'brighter', 'darker')].filter(Boolean);
    add(14, [co.look ? L(`Tonal rendition: ${LOOK[co.look]}.`, S('col', 'look'), 2) : null,
      tone.length ? L(`Tone: ${tone.join(', ')}.`, ['Renk › Exposure & Tone'], 3) : null,
      co.wb != null ? L(`White balance set to about ${co.wb} K, so the image reads ${co.wb < 4500 ? 'cooler and bluer overall' : co.wb > 6200 ? 'warmer than neutral' : 'neutral'}.`, S('col', 'wb'), 2) : null,
      Math.abs(co.tint) > 0.12 ? L(`A ${Math.abs(co.tint) > 0.5 ? 'clear' : 'slight'} ${co.tint > 0 ? 'magenta' : 'green'} tint.`, S('col', 'tint'), 3) : null]);
    const fx = [['bloom', 'bloom around bright areas'], ['glare', 'glare on light sources'], ['flare', 'lens flare'], ['vignette', 'vignette darkening the corners'], ['ca', 'chromatic aberration at high-contrast edges'], ['sharp', 'sharpening'], ['grain', 'film grain'], ['local', 'local contrast'], ['clarity', 'clarity in the midtones'], ['rolloff', 'highlight roll-off']].filter(x => co[x[0]] > 0.1).map(x => `${lvl3(co[x[0]], ['subtle', 'moderate', 'strong'])} ${x[1]}`);
    add(15, [fx.length ? L(`Finishing: ${fx.join(', ')}.`, ['Renk › Image Processing'], 3, fx.join(', ')) : null,
      Math.abs(co.sat) > 0.12 ? L(`Colour saturation ${signed(co.sat, '', 'increased', 'reduced').replace(/ $/, '')}.`, S('col', 'sat'), 2) : null,
      co.grade ? L(`Colour grade: ${co.grade}.`, S('col', 'grade'), 2, co.grade) : null,
      co.shadowTint ? L(`Shadows carry a faint ${E.colorName(co.shadowTint)} tint.`, S('col', 'shadowTint'), 3) : null,
      co.split ? L(`Split toning: ${co.split}.`, S('col', 'split'), 3) : null]);

    // 16
    const neg = [];
    if (useRef || platform === 'generic') st.fid.neg.forEach(n => neg.push({ neg: n, pos: A.NEG[n][0], tag: A.NEG[n][1], src: 'Sadakat › Negative: ' + n }));
    if (st.fid.negQuality) [['No warped, wavy or melted lines', 'Keep all straight lines straight and all right angles true', 'warped lines'], ['No duplicated or merged building parts', 'Show each element once, cleanly separated', 'duplicated elements'], ['No text, labels, logos, watermarks or borders', 'Leave the image free of text, logos and borders', 'text, watermark, logo'], ['No plastic, toy-like or over-smoothed CGI look', 'Keep surfaces physically convincing', 'plastic CGI look']].forEach(x => neg.push({ neg: x[0], pos: x[1], tag: x[2], src: 'Sadakat › Görüntü hatası negatifleri' }));
    if (st.zones.some(z => z.rect) && useRef) neg.push({ neg: 'No zone numbers or marker outlines from the annotated reference', pos: 'Do not reproduce the zone numbers or outlines of the annotated reference', tag: 'annotation marks', src: 'Malzeme › işaretli bölgeler' });
    (st.fid.negCustom || '').split(',').map(s => s.trim()).filter(Boolean).forEach(n => neg.push({ neg: cap(n), pos: cap(n), tag: n.replace(/^no /i, ''), src: 'Sadakat › Ek negatif' }));
    if (neg.length) out.push({ id: 16, title: E.TITLES[16][0], tr: E.TITLES[16][1], lines: neg.map(n => Object.assign(L(n.neg + '.', [n.src], 2, n.tag), { pos: n.pos + '.' })) });

    // 17
    const asp = q.aspect === 'Custom' ? q.aspectCustom : q.aspect;
    add(17, [camLocked ? L('Keep the aspect ratio and framing of the source image.', ['Sadakat › Locks: Camera Lock'], 1) : asp ? L(`Aspect ratio ${asp}.`, S('q', 'aspect'), 1, `aspect ratio ${asp}`) : null,
      q.res ? L(`Deliver at the highest available resolution (target long edge ${q.res}), sharp when viewed at 100%.`, S('q', 'res'), 3, 'high resolution') : null,
      L('Output one finished image only.', ['Motor › çıktı kuralı'], 3)]);
    if (useRef && st.fid.strict === 'max') out.push({ id: 18, title: 'Final Check', tr: 'Son Kontrol', lines: [L('Before finishing, compare with the attached image: the silhouette, the floor count, every opening and the viewpoint must match it exactly. If anything differs, correct it to match the source.', S('fid', 'strict'), 1)] });
    return { secs: out, useRef, camLocked, sun, fov };
  };

  // ---------- assembly ----------
  E.build = function (st, opt) {
    opt = opt || {};
    const variant = opt.variant || 'full', platform = opt.platform || st.platform;
    const r = E.sections(st, platform);
    let secs = r.secs;
    if (VSECS[variant]) { secs = secs.filter(s => VSECS[variant].includes(s.id) || s.id === 18); }
    if (variant === 'short') secs = secs.map(s => Object.assign({}, s, { lines: s.id === 16 ? s.lines.slice(0, 5) : s.lines.filter(l => l.p === 1) })).filter(s => s.lines.length);
    if (VSCOPE[variant]) { const i = secs.findIndex(s => s.id === 1); if (i >= 0) secs[i] = Object.assign({}, secs[i], { lines: secs[i].lines.concat([{ t: VSCOPE[variant], s: ['Çıktı türü › ' + E.VARIANTS[variant]], p: 1 }]) }); }
    // de-duplicate identical sentences across sections
    const seen = new Set();
    secs = secs.map(s => Object.assign({}, s, { lines: s.lines.filter(l => (seen.has(l.t) ? false : seen.add(l.t))) })).filter(s => s.lines.length);
    const by = id => secs.find(s => s.id === id);
    const notes = [];
    let blocks = [], text = '';
    const negS = by(16);
    if (platform === 'generic') {
      const tags = [];
      secs.filter(s => s.id !== 16 && s.id !== 18).forEach(s => s.lines.forEach(l => { if (l.g) tags.push(l.g); }));
      const pos = Array.from(new Set(tags)).join(', ');
      const ng = negS ? Array.from(new Set(negS.lines.map(l => l.g))).join(', ') : '';
      blocks = [{ id: 0, title: 'Positive prompt', tr: 'Pozitif prompt', text: pos, lines: [].concat(...secs.filter(s => s.id !== 16).map(s => s.lines)) }];
      if (ng) blocks.push({ id: 16, title: 'Negative prompt', tr: 'Negatif prompt', text: ng, lines: negS.lines });
      text = pos + (ng ? '\n\nNegative prompt: ' + ng : '');
      const lv = +st.fid.level;
      notes.push('Etiket tabanlı modeller uzun cümleleri izlemez; prompt kısa etiketlere indirildi, sayısal değerler nitel ifadeye çevrildi.');
      if (r.useRef) notes.push(`Geometri kilidi bu tür modellerde prompt ile değil kontrol ağı ile sağlanır: görseli ControlNet (lineart/depth) + img2img olarak ver; önerilen denoise ≈ ${lv === 1 ? '0.25–0.35' : lv === 2 ? '0.4–0.5' : '0.5–0.6'}.`);
    } else {
      const gem = platform.startsWith('gemini');
      const order = gem && r.useRef ? [1, 2, 4, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
      order.forEach(id => {
        const s = by(id); if (!s) return;
        let t;
        if (id === 16) {
          t = gem ? s.lines.map(l => l.pos.replace(/\.$/, '')).join('; ') + '.'
            : s.lines.map(l => '- ' + l.t).join('\n');
        } else if (variant === 'short') t = s.lines.map(l => l.t).join(' ');
        else if (gem) t = s.lines.map(l => l.t).join(id === 7 ? '\n' : ' ');
        else t = s.lines.map(l => '- ' + l.t).join('\n');
        blocks.push({ id, title: s.title, tr: s.tr, text: t, lines: s.lines });
      });
      if (variant === 'short') text = blocks.map(b => b.text).join('\n\n');
      else if (gem) text = blocks.map(b => (b.id === 1 ? b.text : (b.id === 4 && r.useRef ? 'GEOMETRY — HIGHEST PRIORITY: ' : b.id === 16 ? 'Hard constraints: ' : b.title + ': ') + (b.id === 7 ? '\n' : '') + b.text)).join('\n\n');
      else text = blocks.map((b, i) => `## ${i + 1}. ${b.title.toUpperCase()}${b.id === 4 && r.useRef ? ' (HARD CONSTRAINTS — MUST FOLLOW)' : b.id === 16 ? ' (AVOID)' : ''}\n${b.text}`).join('\n\n');
      if (gem) {
        notes.push('Gemini ayrı bir negatif prompt alanı desteklemez; negatifler, istenmeyen şeyi adlandırmadan, olumlu “Hard constraints” cümlelerine çevrildi.');
        notes.push('Çözünürlük ve en-boy oranı prompt ile garanti edilmez; düzenleme modunda çıktı kaynağın oranını izler, çözünürlüğü Gemini belirler.');
        if (platform === 'gemini_edit' && !st.image.present) notes.push('Bu adaptör referans görsel ister; görsel yüklenmediği için prompt sıfırdan üretim gibi yazıldı.');
        if (r.useRef) notes.push('Kullanım: önce modeli (varsa işaretli görseli ikinci görsel olarak) Gemini’ye yükle, sonra bu metni yapıştır.');
      } else {
        notes.push(r.useRef ? 'Kullanım: görseli ChatGPT’ye yükle ve bu metni aynı mesajda gönder. ChatGPT sınırlı sayıda en-boy oranı üretir; desteklemediği oran en yakınına yuvarlanabilir.' : 'ChatGPT sınırlı sayıda en-boy oranı üretir; desteklemediği oran en yakınına yuvarlanabilir.');
      }
      notes.push('Kamera, PBR ve mm değerleri AI tarafından birebir ölçü olarak değil, görsel karakter olarak yorumlanır; kesin ölçü gerekiyorsa modelde çöz.');
      if (platform === 'gemini_gen') notes.push('Referanssız üretimde geometri kilidi uygulanamaz; bina yalnızca metinle tarif edilir.');
    }
    return { text, blocks, notes, words: text.split(/\s+/).filter(Boolean).length, variant, platform, useRef: r.useRef, camLocked: r.camLocked, sun: r.sun, fov: r.fov };
  };
  E.turkish = function (res) {
    return res.blocks.map(b => `■ ${b.tr}\n` + Array.from(new Set([].concat(...b.lines.map(l => l.s)))).map(s => '   • ' + s).join('\n')).join('\n\n');
  };

  // ---------- validation ----------
  E.validate = function (st) {
    const C = { camera: ['Camera Consistency', 'cam'], lighting: ['Lighting Consistency', 'light'], material: ['Material Consistency', 'mat'], weather: ['Weather Consistency', 'wx'], fidelity: ['Architectural Fidelity', 'fid'], facade: ['Facade Logic', 'fac'], human: ['Human Scale', 'ppl'], landscape: ['Landscape Logic', 'env'], color: ['Color Harmony', 'col'], composition: ['Image Composition', 'cam'] };
    const R = {}; Object.keys(C).forEach(k => (R[k] = { label: C[k][0], mod: C[k][1], issues: [], undef: [] }));
    const add = (cat, sev, msg, fixLabel, patch) => R[cat].issues.push({ sev, msg, fix: fixLabel ? { label: fixLabel, patch } : null });
    const und = (cat, msg, fixLabel, patch) => R[cat].undef.push({ sev: 'UNDEFINED', msg, fix: fixLabel ? { label: fixLabel, patch } : null });
    const c = st.cam, li = st.light, w = st.wx, f = st.fac, e = st.env, h = st.ppl, co = st.col, q = st.q, fid = st.fid;
    const lvl = +fid.level, img = st.image.present, edit = st.platform !== 'gemini_gen';
    const useRef = img && edit, camLocked = useRef && fid.locks.includes('Camera Lock');
    const sun = E.sun(st), fov = E.fov(st), nop = NOPERSP.includes(c.projection);
    const P = (m, k, v) => [{ m, k, v }];

    // camera
    const camPos = c.height != null || c.distance != null || c.view || c.elev || c.projection || c.focal;
    void camPos;
    if (!camLocked) {
      if (!c.projection && !c.focal) und('camera', 'Projeksiyon ve odak uzaklığı seçilmedi.', 'Professional Architectural Photography profilini uygula', [{ profile: 'Professional Architectural Photography' }]);
      if (nop && (c.blur > 0.1 || /f\/(1\.4|2|2\.8)$/.test(c.aperture))) add('camera', 'CONFLICT', `${c.projection} projeksiyonda alan derinliği bulanıklığı olmaz.`, 'Bulanıklığı kapat', [{ m: 'cam', k: 'blur', v: 0 }, { m: 'cam', k: 'aperture', v: '' }]);
      if (nop && c.focal) add('camera', 'WARNING', `${c.projection} projeksiyonda odak uzaklığı anlamsızdır; prompt’a girmez.`, 'Odak uzaklığını temizle', P('cam', 'focal', ''));
      if (fov && fov.eq < 20 && c.verticals && /convergence/.test(c.verticals)) add('camera', 'WARNING', `${fov.f} mm ultra geniş açıda düşeyler düzeltilmezse bina geriye yatmış görünür.`, 'Düşeyleri paralel yap', P('cam', 'verticals', 'verticals perfectly parallel (shift-lens correction)'));
      if (c.projection === 'Two-Point Perspective' && c.verticals && /convergence/.test(c.verticals)) add('camera', 'CONFLICT', 'Two-Point Perspective düşeylerin paralel olmasını gerektirir; seçilen düzeltme düşeyleri yakınsatıyor.', 'Düşeyleri paralel yap', P('cam', 'verticals', 'verticals perfectly parallel (shift-lens correction)'));
      if (c.projection === 'Two-Point Perspective' && Math.abs(c.roll) >= 0.5) add('camera', 'CONFLICT', 'Two-Point Perspective ile kamera roll’u birlikte olmaz.', 'Roll’u sıfırla', P('cam', 'roll', 0));
      if (c.projection === 'Two-Point Perspective' && /low angle|looking gently down|aerial|top-down/.test(c.elev) && Math.abs(c.shift) < 0.1) add('camera', 'CONFLICT', 'Two-Point Perspective kameranın yatay kalmasını ister; yukarı/aşağı bakan kamera düşeyleri yakınsatır.', 'Kamerayı yatay yap', P('cam', 'elev', 'level, horizon at eye height'));
      if (!nop && fov && fov.eq <= 35 && (c.blur > 0.3 || c.bokeh || /f\/(1\.4|2|2\.8)$/.test(c.aperture))) add('camera', 'WARNING', `${fov.f} mm ile bina mesafesinde arka plan bulanıklığı optik olarak oluşmaz; AI cepheyi bulandırabilir.`, 'Bulanıklığı kapat, f/8 yap', [{ m: 'cam', k: 'blur', v: 0 }, { m: 'cam', k: 'bokeh', v: false }, { m: 'cam', k: 'aperture', v: 'f/8' }]);
      if (/aerial|top-down/.test(c.elev) && c.height != null && c.height < 6) add('camera', 'CONFLICT', `Havadan bakış seçili ama kamera yüksekliği ${c.height} m.`, 'Yüksekliği 40 m yap', P('cam', 'height', 40));
      if (/level|low angle/.test(c.elev) && c.height > 15) add('camera', 'CONFLICT', `Göz hizası/alt açı seçili ama kamera yüksekliği ${c.height} m.`, 'Yüksekliği 1.6 m yap', P('cam', 'height', 1.6));
      if (fov && fov.eq > 60 && c.distance != null && c.distance < 15) add('camera', 'WARNING', `${fov.f} mm tele lens ile ${c.distance} m mesafeden bina kadraja sığmaz.`, null);
    }
    // lighting
    if (!li.time && li.sunMode !== 'manual') und('lighting', 'Günün saati seçilmedi.', 'Late Morning öner', P('light', 'time', 'Late Morning'));
    if (!li.facing) und('lighting', 'Ana cephenin baktığı yön girilmedi; güneşin cepheye göre yönü hesaplanamıyor.', null);
    if (!li.sky) und('lighting', 'Gökyüzü seçilmedi.', 'Physical Sky öner', P('light', 'sky', 'Physical Sky'));
    if (sun) {
      if (li.sunMode === 'manual' && li.time) {
        if (/Night|Blue Hour/.test(li.time) && sun.el > 0.5) add('lighting', 'CONFLICT', `${li.time} seçili ama manuel güneş ufkun ${Math.round(sun.el)}° üstünde.`, 'Güneşi otomatik hesapla', P('light', 'sunMode', 'auto'));
        if (/Noon|Late Morning|Afternoon/.test(li.time) && sun.el < 8) add('lighting', 'CONFLICT', `${li.time} seçili ama manuel güneş yüksekliği yalnızca ${Math.round(sun.el)}°.`, 'Güneşi otomatik hesapla', P('light', 'sunMode', 'auto'));
        if (/Golden|Sunset|Sunrise/.test(li.time) && sun.el > 20) add('lighting', 'CONFLICT', `${li.time} alçak güneş ister; manuel yükseklik ${Math.round(sun.el)}°.`, 'Güneşi otomatik hesapla', P('light', 'sunMode', 'auto'));
      }
      if (sun.never) add('lighting', 'WARNING', 'Bu enlem ve mevsimde güneş hiç doğmuyor (kutup gecesi).', null);
      if (sun.phase === 'day' && sun.rel != null && Math.abs(sun.rel) > 105) add('lighting', 'WARNING', 'Güneş binanın arkasında: ana cephe gölgede kalır. Bilinçli bir tercih değilse saati değiştir.', null);
      if (sun.phase !== 'day' && (!li.interior || li.interior === 'off') && !(li.fixtures || []).length) add('lighting', 'WARNING', 'Güneş yok ve hiç yapay ışık tanımlı değil: görüntü karanlık ve okunaksız çıkar.', 'İç ışıkları aç', P('light', 'interior', 'on throughout, glowing through the glazing'));
      if (sun.phase === 'day' && sun.el > 25 && /Sunset Sky|Twilight Sky/.test(li.sky)) add('lighting', 'CONFLICT', `Güneş ${Math.round(sun.el)}° yüksekte ama gökyüzü ${li.sky}.`, 'Gökyüzünü Clear Sky yap', P('light', 'sky', 'Clear Sky'));
      if (sun.phase === 'night' && li.sky === 'Sunset Sky') add('lighting', 'CONFLICT', 'Gece sahnesinde Sunset Sky olmaz.', 'Gökyüzünü Twilight Sky yap', P('light', 'sky', 'Twilight Sky'));
      if (sun.phase === 'day' && sun.el > 8 && li.sky === 'Twilight Sky') add('lighting', 'CONFLICT', `Güneş ufkun ${Math.round(sun.el)}° üstünde ama gökyüzü Twilight Sky.`, 'Gökyüzünü Clear Sky yap', P('light', 'sky', 'Clear Sky'));
      if (sun.phase === 'day' && li.sunDia < 1 && li.sunInt === 'soft, slightly diffused sun') add('lighting', 'WARNING', 'Yumuşak güneş seçili ama açısal çap 0.5°: gölgeler yine keskin yazılır.', 'Açısal çapı 3° yap', P('light', 'sunDia', 3));
      if (sun.phase === 'day' && /Overcast/.test(li.sky) && (li.sunInt === 'strong, hard sun' || li.godrays)) add('lighting', 'CONFLICT', 'Kapalı gökyüzünde sert güneş ve ışık hüzmeleri oluşmaz.', 'Güneş şiddetini temizle', [{ m: 'light', k: 'sunInt', v: '' }, { m: 'light', k: 'godrays', v: false }]);
      if (li.godrays && !li.volumetric && w.fog < 0.1 && !/Haze|Mist|Fog|Dusty/.test(w.cond)) add('lighting', 'WARNING', 'God Rays için havada parçacık gerekir (volumetric, pus ya da sis).', 'Volumetric: subtle ekle', P('light', 'volumetric', 'subtle'));
    }
    // weather
    if (!w.cond) und('weather', 'Hava durumu seçilmedi.', 'Clear öner', P('wx', 'cond', 'Clear'));
    if (/^(Rain|After Rain)$/.test(w.cond) && w.wet < 0.4) add('weather', 'CONFLICT', `${w.cond} seçili ama zemin kuru (${w.wet}).`, 'Ground Wetness 0.8 yap', P('wx', 'wet', 0.8));
    if (w.cond === 'Clear' && w.wet > 0.5) add('weather', 'WARNING', 'Açık havada ıslak zemin: bilinçli değilse After Rain seç.', 'After Rain yap', P('wx', 'cond', 'After Rain'));
    if (w.puddle && w.wet < 0.3) add('weather', 'CONFLICT', 'Su birikintisi var ama zemin kuru tanımlı.', 'Ground Wetness 0.6 yap', P('wx', 'wet', 0.6));
    if (w.snow > 0.2 && /Spring|Autumn/.test(li.season)) add('weather', 'WARNING', `${li.season} mevsiminde kar örtüsü: bitki tanımı mevsimle çelişebilir.`, 'Mevsimi Winter yap', P('light', 'season', 'Winter'));
    if ((w.cond === 'Snow' || w.snow > 0.2) && li.season === 'Summer') add('weather', 'CONFLICT', 'Yaz mevsiminde kar.', 'Mevsimi Winter yap', P('light', 'season', 'Winter'));
    if (w.cond === 'Snow' && w.snow < 0.1) add('weather', 'WARNING', 'Kar havası seçili ama birikme 0.', 'Snow Accumulation 0.4 yap', P('wx', 'snow', 0.4));
    if (/^(Fog|Mist)$/.test(w.cond) && /crystal-clear/.test(w.vis)) add('weather', 'CONFLICT', `${w.cond} ile berrak görüş mesafesi çelişiyor.`, 'Görüşü düzelt', P('wx', 'vis', 'distant objects fade out'));
    if (w.cond === 'Fog' && w.fog < 0.2) add('weather', 'WARNING', 'Fog seçili ama Fog Density çok düşük.', 'Fog Density 0.5 yap', P('wx', 'fog', 0.5));
    if (/^(Clear)$/.test(w.cond) && /Overcast|Dramatic/.test(li.sky)) add('weather', 'CONFLICT', `Hava Clear ama gökyüzü ${li.sky}.`, 'Gökyüzünü Clear Sky yap', P('light', 'sky', 'Clear Sky'));
    if (/^(Overcast|Rain|Fog|Snow)$/.test(w.cond) && /Clear Sky|Partly Cloudy|Sunset Sky|Physical Sky/.test(li.sky)) add('weather', 'CONFLICT', `Hava ${w.cond} ama gökyüzü ${li.sky}.`, 'Gökyüzünü Overcast Sky yap', P('light', 'sky', 'Overcast Sky'));
    if (/^(Overcast|Rain|Fog|Snow)$/.test(w.cond) && li.sunInt === 'strong, hard sun') add('weather', 'CONFLICT', `${w.cond} havada sert güneş olmaz.`, 'Güneş şiddetini temizle', P('light', 'sunInt', ''));
    if (w.cond === 'Clear' && w.cloud > 0.5) add('weather', 'WARNING', 'Clear havada bulut yoğunluğu yüksek.', 'Partly Cloudy yap', P('wx', 'cond', 'Partly Cloudy'));
    if (w.wind === 'calm, no wind' && w.vegMove) add('weather', 'CONFLICT', 'Rüzgâr yok ama bitki hareketi açık.', 'Bitki hareketini kapat', P('wx', 'vegMove', false));
    // material
    if (!st.zones.length) und('material', 'Hiç malzeme bölgesi tanımlı değil.', null);
    const names = {};
    st.zones.forEach(z => {
      const ef = E.zoneEff(z, st); names[z.name] = (names[z.name] || 0) + 1;
      if (z.family === 'Glass' && (ef.trans < 0.15 || z.opacity > 0.95 && ef.trans < 0.3 && ef.rough > 0.7)) add('material', 'CONFLICT', `${z.name}: cam seçili ama yüzey tamamen opak (transmission ${ef.trans}).`, 'Transmission’ı kütüphane değerine döndür', [{ zone: z.id, k: 'trans', v: null }]);
      if (z.family === 'Glass' && /Clear|Low-E|Structural/.test(z.type) && ef.rough > 0.3) add('material', 'CONFLICT', `${z.name}: ${z.type} şeffaf camdır ama roughness ${ef.rough} buzlu görüntü verir.`, 'Roughness’ı sıfırla', [{ zone: z.id, k: 'rough', v: null }]);
      if (!['Metal', 'Facade Panel'].includes(z.family) && ef.metal > 0.5) add('material', 'CONFLICT', `${z.name}: ${z.family} metal değildir ama Metallic ${ef.metal}.`, 'Metallic’i sıfırla', [{ zone: z.id, k: 'metal', v: null }]);
      if (ef.finRough != null && z.rough != null && Math.abs(z.rough - ef.finRough) > 0.3) add('material', 'CONFLICT', `${z.name}: seçili yüzey bitişi roughness ≈ ${ef.finRough} verir, elle girilen değer ${z.rough}.`, 'Roughness’ı bitişe bırak', [{ zone: z.id, k: 'rough', v: null }]);
      if (z.family === 'Metal' && ef.metal < 0.2 && !/Powder|Corten|Weathering|Blackened/.test(z.type)) add('material', 'WARNING', `${z.name}: çıplak metal için Metallic çok düşük.`, 'Kütüphane değerine döndür', [{ zone: z.id, k: 'metal', v: null }]);
      if (/Polished/.test(z.type) && ef.rough > 0.5) add('material', 'CONFLICT', `${z.name}: “Polished” malzeme ama roughness ${ef.rough}.`, 'Roughness’ı sıfırla', [{ zone: z.id, k: 'rough', v: null }]);
      if (z.emis > 0 && sun && sun.phase === 'day' && sun.el > 20 && z.emis < 3) add('material', 'WARNING', `${z.name}: gün ışığında zayıf emisyon görünmez.`, null);
      if (ef.trans > 0.5 && z.sss > 0.3) add('material', 'WARNING', `${z.name}: yüksek transmission ile SSS birlikte anlamsız.`, 'SSS’i sıfırla', [{ zone: z.id, k: 'sss', v: 0 }]);
    });
    Object.keys(names).filter(n => names[n] > 1).forEach(n => add('material', 'WARNING', `“${n}” adında ${names[n]} bölge var; AI hangisinin nereye ait olduğunu karıştırır.`, null));
    if (useRef && lvl < 2 && st.zones.length) add('material', 'WARNING', 'Level 1’de malzeme değişimi uygulanmaz; tanımlı bölgeler prompt’a girmez.', 'Level 2’ye yükselt', P('fid', 'level', '2'));
    if (useRef && st.zones.length > 1 && !st.zones.some(z => z.rect)) add('material', 'WARNING', 'Bölgeler görsel üzerinde işaretlenmedi; AI bölgeleri yalnızca adlarından tahmin eder.', null);
    // fidelity
    if (st.platform === 'gemini_edit' && !img) add('fidelity', 'CONFLICT', 'Gemini Image Editing referans görsel ister ama görsel yüklenmedi. Görseli yükle ya da adaptörü değiştir.', 'Gemini Image Generation’a geç', [{ root: 'platform', v: 'gemini_gen' }]);
    if (!img && st.platform !== 'gemini_edit') und('fidelity', 'Referans görsel yok; geometri yalnızca metinle tarif edilir.', null);
    if (img && st.platform === 'gemini_gen') add('fidelity', 'WARNING', 'Görsel yüklü ama seçili adaptör referanssız üretim: geometri kilidi uygulanmaz.', 'Gemini Image Editing’e geç', [{ root: 'platform', v: 'gemini_edit' }]);
    if (useRef && fid.locks.length < 6) add('fidelity', 'WARNING', `Yalnızca ${fid.locks.length} geometri kilidi açık; AI kilitsiz unsurları değiştirebilir.`, 'Tüm kilitleri aç', P('fid', 'locks', A.fieldOf('fid', 'locks').o.slice()));
    if (lvl === 4 && !fid.allowed.length) und('fidelity', 'Level 4 seçili ama izin verilen geliştirme seçilmedi.', 'Level 3’e dön', P('fid', 'level', '3'));
    const pend = (st.analysis.items || []).filter(i => i.status === 'uncertain' && i.decision === 'pending').length;
    if (pend) add('fidelity', 'WARNING', `Analiz raporunda ${pend} belirsiz tespit onay bekliyor.`, null);
    if (img && !st.analysis.ran && !(st.analysis.items || []).some(i => i.decision !== 'pending')) und('fidelity', 'Kaynak görsel henüz analiz edilmedi.', null);
    if (useRef && !fid.neg.length) add('fidelity', 'WARNING', 'Hiç negatif talimat seçili değil.', 'Tümünü seç', P('fid', 'neg', A.fieldOf('fid', 'neg').o.slice()));
    // facade
    if (!f.system) und('facade', 'Cephe sistemi seçilmedi.', null);
    const hasGlass = st.zones.some(z => z.family === 'Glass');
    if (/Curtain Wall|Glazing|Double-Skin/.test(f.system) && !hasGlass) add('facade', 'CONFLICT', `${f.system} seçili ama cam malzemeli bir bölge yok.`, 'Curtain Wall bölgesi ekle', [{ addZone: ['Curtain Wall', 'Glass', 'Low-E Glass'] }]);
    if (f.system === 'Timber Cladding' && !st.zones.some(z => z.family === 'Wood')) add('facade', 'WARNING', 'Timber Cladding seçili ama ahşap bölge yok.', 'Ahşap cephe bölgesi ekle', [{ addZone: ['Main Facade', 'Wood', 'Thermowood'] }]);
    if (f.system === 'Natural Stone Cladding' && !st.zones.some(z => z.family === 'Stone')) add('facade', 'WARNING', 'Natural Stone Cladding seçili ama taş bölge yok.', 'Taş cephe bölgesi ekle', [{ addZone: ['Main Facade', 'Stone', 'Travertine'] }]);
    if (f.system === 'Terracotta Facade' && !st.zones.some(z => z.type === 'Terracotta')) add('facade', 'WARNING', 'Terracotta Facade seçili ama terracotta bölge yok.', 'Terracotta bölgesi ekle', [{ addZone: ['Main Facade', 'Facade Panel', 'Terracotta'] }]);
    if (f.mode === 'refine' && useRef && lvl < 2) add('facade', 'CONFLICT', 'Cephe detayı ekleme (refine) Level 1 ile çelişir.', 'Level 2’ye yükselt', P('fid', 'level', '2'));
    if (f.mullW != null && f.modW != null && f.mullW > f.modW / 6) add('facade', 'CONFLICT', `Mullion ${f.mullW} mm, modül ${f.modW} mm: profil modülün altıda birinden kalın.`, null);
    if (f.mullW != null && (f.mullW < 30 || f.mullW > 200)) add('facade', 'WARNING', `Mullion genişliği ${f.mullW} mm gerçekçi aralığın (35–150 mm) dışında.`, 'Mullion 50 mm yap', P('fac', 'mullW', 50));
    if (f.joint != null && f.joint > 40) add('facade', 'WARNING', `Derz ${f.joint} mm çok geniş (tipik 6–20 mm).`, 'Derz 10 mm yap', P('fac', 'joint', 10));
    if (f.modH != null && (f.modH < 500 || f.modH > 6000)) add('facade', 'WARNING', `Modül yüksekliği ${f.modH} mm olağan dışı (kat yüksekliği genelde 3000–4500 mm).`, null);
    if (/Structural Silicone|Point-Fixed/.test(f.system) && f.mullW > 60) add('facade', 'CONFLICT', `${f.system} çerçevesiz görünür; ${f.mullW} mm görünür mullion bununla çelişir.`, 'Mullion genişliğini temizle', P('fac', 'mullW', null));
    if (f.fasten && /concealed/.test(f.fasten) && f.bracket) add('facade', 'CONFLICT', 'Gizli bağlantı seçili ama braketler görünür.', 'Braketleri gizle', P('fac', 'bracket', false));
    // human
    const ctxFree = !(useRef && lvl < 3);
    if (!h.density) und('human', 'İnsan yoğunluğu seçilmedi.', 'Sparse öner', P('ppl', 'density', 'sparse'));
    if (h.density === 'none' && (h.acts.length || h.veh.length)) add('human', 'CONFLICT', 'İnsan yoğunluğu “none” ama etkinlik/araç seçili.', 'Yoğunluğu sparse yap', P('ppl', 'density', 'sparse'));
    if (h.density && h.density !== 'none' && !ctxFree) add('human', 'WARNING', `Level ${lvl}’de çevre serbest değil; insan figürleri eklenmez.`, 'Level 3’e yükselt', P('fid', 'level', '3'));
    if (h.density === 'busy' && /spread across foreground/.test(h.dist)) add('human', 'WARNING', 'Kalabalık ön planda: figürler mimariyi kapatır.', 'Orta plana al', P('ppl', 'dist', 'mostly in the midground near the building'));
    if (h.count != null && h.density && h.density !== 'none') { const rg = { sparse: [1, 3], moderate: [4, 8], busy: [9, 80] }[h.density]; if (h.count < rg[0] || h.count > rg[1]) add('human', 'CONFLICT', `Kişi sayısı ${h.count}, yoğunluk “${h.density}” (${rg[0]}–${rg[1]}).`, 'Sayıyı temizle', P('ppl', 'count', null)); }
    if (/Rain|Snow/.test(w.cond) && h.acts.some(a => /Sitting|Studying/.test(a))) add('human', 'WARNING', `${w.cond} havada dışarıda oturan/çalışan figürler inandırıcı değil.`, 'Bu etkinlikleri çıkar', P('ppl', 'acts', h.acts.filter(a => !/Sitting|Studying/.test(a))));
    if (sun && sun.phase === 'night' && h.density === 'busy') add('human', 'WARNING', 'Gece sahnesinde kalabalık: okunaklı kalması için yoğunluğu azalt.', 'Moderate yap', P('ppl', 'density', 'moderate'));
    if (w.cond === 'Snow' && /sportswear|casual/.test(h.cloth)) add('human', 'WARNING', 'Karda mevsime uygun olmayan kıyafet.', 'Mevsime uygun kıyafet', P('ppl', 'cloth', 'season-appropriate outdoor clothing'));
    // landscape
    if (!e.context) und('landscape', 'Bağlam seçilmedi.', null);
    if (!ctxFree && (e.context || e.plants.length || e.hard.length)) add('landscape', 'WARNING', `Level ${lvl}’de çevre serbest değil; peyzaj ayarları prompt’a girmez.`, 'Level 3’e yükselt', P('fid', 'level', '3'));
    const bh = (st.project.floors || 0) * 3.5;
    e.plants.forEach((p, i) => {
      if (p.height != null && bh && /foreground|flanking/.test(p.place) && p.height > bh * 1.2) add('landscape', 'WARNING', `Bitki grubu ${i + 1}: ${p.height} m ağaç ön planda ~${Math.round(bh)} m’lik binayı kapatır.`, null);
      if (/Ground Cover|Grasses|Shrubs/.test(p.type) && p.height > 4) add('landscape', 'CONFLICT', `Bitki grubu ${i + 1}: ${p.type} için ${p.height} m yükseklik gerçekçi değil.`, null);
      if (li.season === 'Winter' && /fresh green|blossoming/.test(p.leaf) && p.type === 'Deciduous Trees') add('landscape', 'CONFLICT', `Bitki grubu ${i + 1}: kışın yapraklı/çiçekli yaprak döken ağaç.`, null);
      if (li.season !== 'Autumn' && li.season && /autumn/.test(p.leaf)) add('landscape', 'CONFLICT', `Bitki grubu ${i + 1}: yaprak rengi sonbahar ama mevsim ${li.season}.`, null);
    });
    if (e.caustics && !e.water.length) add('landscape', 'CONFLICT', 'Caustics açık ama su öğesi yok.', 'Caustics’i kapat', P('env', 'caustics', false));
    if (e.context === 'Natural Landscape' && h.veh.includes('Public Transport')) add('landscape', 'WARNING', 'Doğal peyzajda toplu taşıma aracı bağlamla uyumsuz.', null);
    if (e.context === 'Dense Urban Fabric' && e.neighbors === 'none visible') add('landscape', 'CONFLICT', 'Yoğun kent dokusu seçili ama komşu bina görünmüyor.', null);
    if (w.snow > 0.3 && e.water.some(x => /Moving|Fountain/.test(x))) add('landscape', 'WARNING', 'Yoğun karda çalışan fıskiye/akan su alışılmadık.', null);
    // color
    if (!co.look && !co.photo) und('color', 'Renk yönetimi ve fotoğraf görünümü seçilmedi.', 'Neutral Architectural Photography öner', P('col', 'photo', 'Neutral Architectural Photography'));
    if (co.photo === 'Cool Minimal Photography' && /warm/.test(co.grade)) add('color', 'CONFLICT', 'Cool Minimal görünüm ile sıcak renk gradı çelişiyor.', 'Gradı temizle', P('col', 'grade', ''));
    if (co.photo === 'Warm Natural Photography' && /cool/.test(co.grade)) add('color', 'CONFLICT', 'Warm Natural görünüm ile soğuk renk gradı çelişiyor.', 'Gradı temizle', P('col', 'grade', ''));
    if (co.look === 'High Contrast' && co.contrast < -0.3) add('color', 'CONFLICT', 'High Contrast görünüm ile düşük kontrast çelişiyor.', 'Kontrastı sıfırla', P('col', 'contrast', 0));
    if (co.photo === 'Soft Filmic Look' && co.contrast > 0.4) add('color', 'CONFLICT', 'Soft Filmic görünüm ile yüksek kontrast çelişiyor.', 'Kontrastı sıfırla', P('col', 'contrast', 0));
    if (co.photo === 'Neutral Architectural Photography' && (co.sat > 0.4 || co.bloom > 0.4 || co.flare > 0.3 || co.vignette > 0.5)) add('color', 'WARNING', 'Nötr mimari fotoğraf için efektler (doygunluk/bloom/flare/vignette) fazla.', null);
    if (co.grade === 'black and white' && co.sat > 0.1) add('color', 'CONFLICT', 'Siyah-beyaz grad ile artırılmış doygunluk çelişiyor.', 'Doygunluğu sıfırla', P('col', 'sat', 0));
    if (co.wb != null && sun && sun.phase === 'day' && sun.kelvin < 3600 && co.wb < 3800) add('color', 'WARNING', `Beyaz dengesi ${co.wb} K, ${sun.kelvin} K’lik alçak güneşin sıcaklığını nötrler; altın saat etkisi kaybolur.`, 'WB 5500 K yap', P('col', 'wb', 5500));
    if (co.sharp > 0.6 && co.grain > 0.5) add('color', 'WARNING', 'Yüksek keskinleştirme + yoğun gren kirli bir görüntü verir.', null);
    if (co.highlights > 0.5 && co.rolloff > 0.5) add('color', 'CONFLICT', 'Parlatılmış highlights ile güçlü highlight roll-off birbirini götürür.', 'Highlights’ı sıfırla', P('col', 'highlights', 0));
    if (co.flare > 0.2 && sun && sun.phase === 'day' && sun.rel != null && Math.abs(sun.rel) < 100) add('color', 'WARNING', 'Lens flare için güneşin kadraja yakın (binanın arkasında) olması gerekir.', null);
    // composition
    const asp = q.aspect === 'Custom' ? q.aspectCustom : q.aspect;
    if (!camLocked && !c.comp.length) und('composition', 'Kompozisyon kuralı seçilmedi.', 'Rule of Thirds öner', P('cam', 'comp', ['Rule of Thirds']));
    if (!asp && !camLocked) und('composition', 'En-boy oranı seçilmedi.', '3:2 öner', P('q', 'aspect', '3:2'));
    if (c.comp.includes('Symmetrical Composition') && c.comp.includes('Asymmetrical Composition')) add('composition', 'CONFLICT', 'Simetrik ve asimetrik kompozisyon aynı anda seçili.', 'Asimetriği çıkar', P('cam', 'comp', c.comp.filter(x => x !== 'Asymmetrical Composition')));
    if (c.comp.includes('Central Composition') && c.comp.includes('Rule of Thirds')) add('composition', 'CONFLICT', 'Merkezî kompozisyon ile üçler kuralı çelişir.', 'Üçler kuralını çıkar', P('cam', 'comp', c.comp.filter(x => x !== 'Rule of Thirds')));
    if (c.comp.includes('Symmetrical Composition') && c.view && !/frontal/.test(c.view) && !camLocked) add('composition', 'CONFLICT', 'Simetrik kompozisyon cepheden bakış ister.', 'Frontal bakışa geç', P('cam', 'view', 'frontal elevation view'));
    if (c.comp.includes('Central Composition') && Math.abs(c.hoff) > 0.3) add('composition', 'CONFLICT', 'Merkezî kompozisyon seçili ama bina yatayda kaydırılmış.', 'Kaydırmayı sıfırla', P('cam', 'hoff', 0));
    if (/Panoram|360/.test(c.projection) && asp && !/21:9|Custom/.test(asp)) add('composition', 'WARNING', `Panoramik projeksiyon için ${asp} dar kalır.`, '21:9 yap', P('q', 'aspect', '21:9'));
    if (asp === '9:16' && fov && fov.eq < 20 && (st.project.floors || 9) < 6) add('composition', 'WARNING', 'Az katlı yapıda dikey 9:16 kadraj + ultra geniş açı binayı küçük bırakır.', null);
    if (camLocked && asp && st.image.w && st.image.h) { const [a, b] = asp.split(':').map(Number); if (a && b && Math.abs(a / b - st.image.w / st.image.h) > 0.12) add('composition', 'WARNING', `Kaynak görselin oranı ${r1(st.image.w / st.image.h)}:1, seçili oran ${asp}. Camera Lock açıkken kaynak oran korunur.`, null); }

    const order = ['CONFLICT', 'WARNING', 'UNDEFINED', 'PASS'];
    let counts = { PASS: 0, WARNING: 0, CONFLICT: 0, UNDEFINED: 0 };
    Object.values(R).forEach(r => {
      r.status = r.issues.some(i => i.sev === 'CONFLICT') ? 'CONFLICT' : r.issues.length ? 'WARNING' : r.undef.length ? 'UNDEFINED' : 'PASS';
      r.all = r.issues.sort((a, b) => order.indexOf(a.sev) - order.indexOf(b.sev)).concat(r.undef);
      counts[r.status]++;
    });
    return { cats: R, counts, conflicts: [].concat(...Object.values(R).map(r => r.issues.filter(i => i.sev === 'CONFLICT'))).length };
  };

  // ---------- engine reference sheet ----------
  E.engineSheet = function (st) {
    const out = [], sun = E.sun(st), fov = E.fov(st), q = st.q;
    out.push(`# ENGINE REFERENCE SHEET — ${q.engine || 'render engine not selected'}`, 'Gerçek render motorunda elle girilecek değerler. AI prompt’una dahil değildir.', '');
    out.push('## Camera');
    if (fov) out.push(`Focal length: ${fov.f} mm | Sensor width: ${fov.W} mm | Crop factor: ${r1(fov.crop)} | Horizontal FOV: ${r1(fov.h)}°`);
    if (st.cam.shift) out.push(`Lens shift Y: ${st.cam.shift}`);
    if (st.cam.height != null) out.push(`Camera Z: ${st.cam.height} m`);
    if (st.cam.aperture) out.push(`Aperture: ${st.cam.aperture}`);
    out.push('', '## Sun & Sky');
    if (sun) out.push(`Solar azimuth: ${r1(sun.az)}° (from north, clockwise) | Solar elevation: ${r1(sun.el)}°`, `Sun angular diameter: ${st.light.sunDia}°` + (sun.kelvin ? ` | Blackbody: ${sun.kelvin} K` : ''), sun.hour != null ? `Solar time: ${fmtH(sun.hour)} | Sunrise ${fmtH(sun.sr)} | Sunset ${fmtH(sun.ss)}` : 'Manual sun');
    if (st.light.sky) out.push(`Sky model: ${st.light.sky}`);
    if (st.light.bounces != null) out.push(`Light bounces: ${st.light.bounces}`);
    if (st.light.aniso) out.push(`Volume anisotropy: ${st.light.aniso}`);
    (st.light.fixtures || []).forEach((f, i) => out.push(`Light ${i + 1}: ${f.type} | ${f.kelvin} K${f.lumens != null ? ' | ' + f.lumens + ' lm' : ''}${f.watts != null ? ' | ' + f.watts + ' W' : ''}${f.beam ? ' | beam ' + f.beam : ''}`));
    out.push('', '## Sampling & Light Paths');
    [['samples', 'Samples'], ['rayDepth', 'Max bounces (total)'], ['diffB', 'Diffuse'], ['glossB', 'Glossy'], ['transB', 'Transmission'], ['alphaB', 'Transparent']].forEach(x => { if (q[x[0]] != null) out.push(`${x[1]}: ${q[x[0]]}`); });
    out.push(`Adaptive sampling: ${q.adaptive ? 'on' : 'off'} | Caustics: ${q.caustics ? 'on' : 'off'}`);
    [['denoise', 'Denoiser'], ['aa', 'Pixel filter'], ['texRes', 'Texture resolution'], ['dispQ', 'Displacement']].forEach(x => { if (q[x[0]]) out.push(`${x[1]}: ${q[x[0]]}`); });
    out.push('', '## Color Management');
    out.push(`View transform: ${st.col.look || '—'} | Exposure: ${st.col.exposure} EV | Gamma: ${st.col.gamma}`);
    if (st.fac.thick != null) out.push('', '## Facade', `Panel thickness: ${st.fac.thick} mm`);
    out.push('', '## Materials (Principled BSDF)');
    st.zones.forEach(z => { const e = E.zoneEff(z, st); out.push(`${z.name} — ${z.type}: Base ${e.hex.toUpperCase()} | Roughness ${e.rough} | Metallic ${e.metal} | IOR ${e.ior} | Transmission ${e.trans} | Specular ${z.spec} | Alpha ${z.opacity} | Normal ${z.normal} | Bump ${z.bump} | Displacement ${z.disp} mm | SSS ${z.sss} | Coat ${z.coat} | Anisotropy ${z.aniso} | Emission ${z.emis}${z.emisCol ? ' ' + z.emisCol : ''} | Scale ${z.texScale} | Rotation ${z.texRot}°${z.mapping ? ' | Mapping ' + z.mapping : ''}`); });
    return out.join('\n');
  };
  const fmtH = h => { if (h == null) return '—'; h = ((h % 24) + 24) % 24; const m = Math.round((h % 1) * 60); return String(Math.floor(h) + (m === 60 ? 1 : 0)).padStart(2, '0') + ':' + String(m === 60 ? 0 : m).padStart(2, '0'); };
  E.fmtH = fmtH;

  // line diff (LCS) for version compare
  E.diff = function (a, b) {
    const A1 = a.split('\n'), B1 = b.split('\n'), n = A1.length, m = B1.length, d = [];
    for (let i = 0; i <= n; i++) d.push(new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) d[i][j] = A1[i] === B1[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
    const o = []; let i = 0, j = 0;
    while (i < n && j < m) { if (A1[i] === B1[j]) { o.push([' ', A1[i]]); i++; j++; } else if (d[i + 1][j] >= d[i][j + 1]) o.push(['-', A1[i++]]); else o.push(['+', B1[j++]]); }
    while (i < n) o.push(['-', A1[i++]]); while (j < m) o.push(['+', B1[j++]]);
    return o;
  };
})(typeof window !== 'undefined' ? window : globalThis);
