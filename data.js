/* ARCHVIZ MASTER STUDIO — data: schemas, libraries, presets. Pure data, no DOM. */
(function (root) {
  const A = (root.AVS = root.AVS || {});
  // field builders
  const S = (k, l, o, x) => Object.assign({ k, l, t: 'sel', o, d: '' }, x);
  const R = (k, l, min, max, step, d, x) => Object.assign({ k, l, t: 'rng', min, max, step, d }, x);
  const N = (k, l, unit, x) => Object.assign({ k, l, t: 'num', unit, d: null }, x);
  const C = (k, l, x) => Object.assign({ k, l, t: 'col', d: '' }, x);
  const K = (k, l, d, x) => Object.assign({ k, l, t: 'chk', d: !!d }, x);
  const M = (k, l, o, x) => Object.assign({ k, l, t: 'multi', o, d: [] }, x);
  const T = (k, l, x) => Object.assign({ k, l, t: 'txt', d: '' }, x);
  const O = (k, l, x) => Object.assign({ k, l, t: 'out' }, x);

  A.PROJECT_FIELDS = [
    T('name', 'Project Name', { b: 1 }),
    S('type', 'Project Type', ['Educational Building', 'Museum', 'Cultural Center', 'Residential', 'Commercial', 'Office', 'Industrial', 'Healthcare', 'Sports Facility', 'Transportation', 'Mixed Use', 'Public Building', 'Landscape Architecture'], { b: 1 }),
    T('func', 'Building Function', { ph: 'örn. vocational high school' }),
    T('style', 'Architectural Style', { b: 1, ph: 'örn. contemporary minimalist' }),
    T('location', 'Project Location', { b: 1, ph: 'örn. Bursa, Türkiye' }),
    N('lat', 'Latitude', '°', { d: 40.2, min: -66, max: 66, step: 0.1, tip: 'Güneş hesabı bu enlemi kullanır. Kuzey +, güney −.' }),
    S('climate', 'Climate Zone', ['Mediterranean', 'Temperate oceanic', 'Continental', 'Humid subtropical', 'Arid / desert', 'Tropical', 'Subarctic / cold', 'Alpine']),
    S('scale', 'Building Scale', ['Small (pavilion / house)', 'Medium (school / mid-rise)', 'Large (campus / complex)', 'High-rise', 'Urban-scale masterplan']),
    N('floors', 'Number of Floors', 'kat', { b: 1, min: 1, max: 120, step: 1 }),
    T('dims', 'Approx. Dimensions', { ph: 'örn. 60 × 24 × 13 m' }),
    S('scope', 'Exterior / Interior', ['Exterior', 'Interior', 'Semi-open (courtyard / atrium)'], { b: 1, d: 'Exterior' }),
    S('construction', 'New / Renovation', ['New construction', 'Renovation', 'Extension to existing building', 'Adaptive reuse']),
    S('purpose', 'Visualization Purpose', ['Architectural Competition', 'Academic Jury', 'Client Presentation', 'Portfolio', 'Marketing', 'Construction Visualization', 'Concept Development', 'Professional Architectural Photography'], { b: 1 }),
    S('presentation', 'Presentation Type', ['Hero exterior image', 'Supporting view', 'Detail close-up', 'Aerial overview', 'Interior view', 'Axonometric diagram', 'Night image']),
    S('audience', 'Target Audience', ['Jury of architects', 'Academic instructors', 'Private client', 'Investors / developers', 'General public', 'Construction team']),
    T('intent', 'Design Intent (serbest not)', { area: 1, ph: 'Görselin anlatması gereken fikir, İngilizce yazarsan prompt’a aynen girer.' })
  ];

  A.IMAGE_KINDS = ['BIM/CAD viewport screenshot', 'untextured clay model render', 'sketch-style model view', 'draft render with basic materials', 'photograph of a physical model', 'hand sketch or line drawing'];

  A.ANALYSIS_KEYS = [
    ['geometry', 'Building Geometry'], ['massing', 'Building Massing'], ['floors', 'Floor Count'], ['grid', 'Structural Grid'],
    ['facade', 'Facade Composition'], ['windows', 'Window Openings'], ['curtain', 'Curtain Wall Systems'], ['roof', 'Roof Geometry'],
    ['cantilever', 'Cantilevers'], ['balcony', 'Balconies'], ['recess', 'Recesses'], ['projection', 'Projections'],
    ['structure', 'Structural Elements'], ['ground', 'Ground Levels'], ['entrance', 'Entrances'], ['stairs', 'Stairs'],
    ['ramps', 'Ramps'], ['landscape', 'Landscape Boundaries'], ['depth', 'Foreground / Background'], ['camera', 'Camera Perspective'],
    ['matzones', 'Visible Material Zones']
  ];

  const COMPASS = ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'];
  A.COMPASS = COMPASS;
  const TIMES = ['Sunrise', 'Morning', 'Late Morning', 'Solar Noon', 'Afternoon', 'Golden Hour', 'Sunset', 'Blue Hour', 'Night'];
  A.TIMES = TIMES;

  A.FIXTURE_FIELDS = [
    S('type', 'Type', ['Point Light', 'Spot Light', 'Area Light', 'Linear Light', 'Rectangular Light', 'IES Photometric Light', 'Emissive Material', 'LED Strip', 'Wall Washer', 'Grazing Light', 'Uplighting', 'Downlighting', 'Cove Lighting', 'Indirect Lighting'], { d: 'Downlighting', b: 1 }),
    S('where', 'Location', ['interior spaces behind the glazing', 'entrance canopy and soffit', 'along the facade base', 'on facade fins and reveals', 'along pedestrian paths', 'in the landscape under trees', 'at the roof edge', 'inside the stair core', 'under benches and handrails'], { d: 'entrance canopy and soffit', b: 1 }),
    R('kelvin', 'Color Temperature', 1800, 6500, 100, 3000, { unit: 'K', always: 1, b: 1 }),
    S('intensity', 'Intensity', ['subtle', 'balanced', 'strong'], { d: 'balanced', b: 1 }),
    S('beam', 'Beam Angle', ['narrow (15°)', 'medium (36°)', 'wide (60°)', 'very wide flood (100°)']),
    S('falloff', 'Falloff', ['fast natural inverse-square falloff', 'soft extended falloff']),
    S('shadow', 'Shadow Quality', ['sharp', 'soft']),
    N('lumens', 'Lumens', 'lm', { ref: 1, min: 0, step: 50 }),
    N('watts', 'Watts', 'W', { ref: 1, min: 0, step: 1 })
  ];

  A.PLANT_FIELDS = [
    S('type', 'Type', ['Deciduous Trees', 'Evergreen Trees', 'Conifers', 'Ornamental Trees', 'Shrubs', 'Ground Cover', 'Ornamental Grasses', 'Climbers', 'Native Plants', 'Seasonal Plants'], { d: 'Deciduous Trees', b: 1 }),
    T('species', 'Species', { ph: 'örn. Platanus orientalis', b: 1 }),
    N('height', 'Height', 'm', { min: 0, step: 0.5 }),
    N('canopy', 'Canopy Width', 'm', { min: 0, step: 0.5 }),
    S('density', 'Density', ['single specimen', 'sparse', 'moderate', 'dense'], { d: 'sparse', b: 1 }),
    S('leaf', 'Leaf Color', ['season-appropriate', 'fresh green', 'deep green', 'silver-green', 'yellow-orange autumn', 'red autumn', 'bare branches', 'blossoming']),
    S('place', 'Placement', ['in the foreground at the left edge', 'in the foreground at the right edge', 'flanking the entrance', 'along the street edge', 'in the background behind the building', 'scattered across the site', 'inside the courtyard', 'along the facade base'], { d: 'in the background behind the building', b: 1 }),
    S('dist', 'Distribution', ['formal row at regular spacing', 'natural irregular clusters', 'isolated accent'])
  ];

  A.MODULES = {
    cam: { title: 'Camera & Optical Lab', tr: 'Kamera', sections: [
      { t: 'Projeksiyon ve Lens', f: [
        S('projection', 'Camera Projection', ['Perspective', 'Two-Point Perspective', 'Three-Point Perspective', 'Orthographic', 'Parallel Projection', 'Isometric', 'Axonometric', 'Panoramic', 'Cylindrical Panorama', '360° View'], { b: 1 }),
        S('focal', 'Focal Length', ['14 mm', '16 mm', '18 mm', '20 mm', '24 mm', '28 mm', '35 mm', '40 mm', '50 mm', '70 mm', '85 mm', '105 mm'], { b: 1 }),
        S('sensor', 'Sensor Size', ['Full Frame 36×24', 'APS-C 23.6×15.7', 'Medium Format 44×33', 'Micro Four Thirds 17.3×13'], { d: 'Full Frame 36×24' }),
        O('fov', 'Field of View / Crop Factor'),
        S('distortion', 'Lens Distortion', ['fully corrected rectilinear', 'slight barrel distortion', 'visible barrel distortion', 'slight pincushion distortion']),
        S('verticals', 'Perspective Correction', ['verticals perfectly parallel (shift-lens correction)', 'natural mild vertical convergence', 'strong dramatic vertical convergence'], { b: 1 }),
        R('shift', 'Lens Shift (vertical)', -1, 1, 0.05, 0, { tip: '+ : bina üst kısmını kadraja alır, düşeyler paralel kalır.' }),
        K('tiltshift', 'Tilt-Shift Selective Focus', 0)
      ] },
      { t: 'Kamera Konumu', f: [
        N('height', 'Camera Height', 'm', { b: 1, min: 0, step: 0.1 }),
        N('distance', 'Camera Distance', 'm', { min: 0, step: 1 }),
        S('view', 'Camera Azimuth (View Direction)', ['frontal elevation view', 'three-quarter view from the left', 'three-quarter view from the right', 'corner view', 'oblique side view'], { b: 1 }),
        S('elev', 'Camera Elevation', ['level, horizon at eye height', 'low angle looking slightly up', 'slightly elevated, looking gently down', 'aerial oblique at 30–45°', 'top-down plan view']),
        T('target', 'Target Point', { ph: 'örn. the main entrance' }),
        R('hoff', 'Horizontal Offset', -1, 1, 0.05, 0, { tip: 'Binayı kadrajda sola (−) / sağa (+) kaydırır.' }),
        R('voff', 'Vertical Offset', -1, 1, 0.05, 0, { tip: 'Ufuk çizgisini aşağı (−) / yukarı (+) taşır.' }),
        R('roll', 'Camera Roll', -15, 15, 0.5, 0, { unit: '°' })
      ] },
      { t: 'Kompozisyon', f: [
        M('comp', 'Composition', ['Rule of Thirds', 'Golden Ratio', 'Central Composition', 'Symmetrical Composition', 'Asymmetrical Composition', 'Leading Lines', 'Framing', 'Negative Space', 'Foreground Framing', 'Layered Composition', 'Depth Composition'], { b: 1 })
      ] },
      { t: 'Alan Derinliği', f: [
        S('aperture', 'Aperture (F-Stop)', ['f/1.4', 'f/2', 'f/2.8', 'f/4', 'f/5.6', 'f/8', 'f/11', 'f/16']),
        T('focus', 'Focus Plane / Distance', { ph: 'örn. the main facade' }),
        R('blur', 'Background Blur', 0, 1, 0.05, 0),
        K('bokeh', 'Bokeh Highlights', 0)
      ] }
    ] },

    light: { title: 'Advanced Lighting Lab', tr: 'Işık', sections: [
      { t: 'Zaman, Mevsim ve Güneş', f: [
        S('time', 'Time of Day', TIMES, { b: 1 }),
        S('season', 'Season', ['Spring', 'Summer', 'Autumn', 'Winter'], { b: 1 }),
        S('facing', 'Main Facade Faces', COMPASS, { b: 1, tip: 'Görselde görünen ana cephenin baktığı yön. Güneşin cepheye göre konumu bundan hesaplanır.' }),
        S('sunMode', 'Sun Position', [['auto', 'Auto (enlem + mevsim + saat)'], ['manual', 'Manual (azimuth / elevation)']], { d: 'auto' }),
        R('sunAz', 'Solar Azimuth', 0, 359, 1, 180, { unit: '°', always: 1, show: s => s.light.sunMode === 'manual' }),
        R('sunEl', 'Solar Elevation', -18, 90, 1, 35, { unit: '°', always: 1, show: s => s.light.sunMode === 'manual' }),
        O('sun', 'Sun Direction / Height / Shadow Length'),
        S('sunInt', 'Sun Intensity', ['soft, slightly diffused sun', 'clear natural sun', 'strong, hard sun']),
        R('sunDia', 'Sun Angular Diameter (Shadow Softness)', 0.5, 12, 0.1, 0.5, { unit: '°', tip: '0.5° gerçek güneş: keskin gölge. Büyüdükçe gölge yumuşar.' })
      ] },
      { t: 'Gökyüzü', f: [
        S('sky', 'Sky', ['Physical Sky', 'Hosek-Wilkie Sky', 'Nishita Sky', 'HDRI Sky', 'Clear Sky', 'Overcast Sky', 'Partly Cloudy', 'Dramatic Sky', 'Sunset Sky', 'Twilight Sky'], { b: 1 })
      ] },
      { t: 'Yapay Aydınlatma', f: [
        S('interior', 'Interior Lights', ['off', 'on in a few rooms', 'on throughout, glowing through the glazing'], { b: 1 }),
        R('interiorK', 'Interior Color Temperature', 2200, 6500, 100, 3000, { unit: 'K', always: 1, show: s => s.light.interior && s.light.interior !== 'off' }),
        { k: 'fixtures', l: 'Light Fixtures', t: 'list', item: 'FIXTURE_FIELDS', d: [], add: 'Işık ekle' }
      ] },
      { t: 'Dolaylı Aydınlatma', f: [
        R('bounce', 'Bounce Lighting / Indirect', 0, 1, 0.05, 0.5),
        R('ao', 'Ambient Occlusion / Contact Shadows', 0, 1, 0.05, 0.5),
        K('bleed', 'Color Bleeding', 0),
        K('specular', 'Emphasise Specular Reflections', 0),
        N('bounces', 'Light Bounces', '', { ref: 1, min: 0, max: 64, step: 1 })
      ] },
      { t: 'Atmosferik Işık', f: [
        S('volumetric', 'Volumetric Lighting', ['subtle', 'pronounced']),
        K('godrays', 'God Rays', 0),
        R('scatter', 'Light Scattering', 0, 1, 0.05, 0),
        R('aniso', 'Anisotropy', -1, 1, 0.05, 0, { ref: 1 })
      ] }
    ] },

    wx: { title: 'Weather & Atmosphere Engine', tr: 'Hava', sections: [
      { t: 'Hava Durumu', f: [
        S('cond', 'Weather', ['Clear', 'Partly Cloudy', 'Overcast', 'Rain', 'After Rain', 'Fog', 'Mist', 'Snow', 'Haze', 'Dusty Atmosphere'], { b: 1 }),
        R('cloud', 'Cloud Density', 0, 1, 0.05, 0),
        R('fog', 'Fog Density', 0, 1, 0.05, 0),
        S('vis', 'Visibility Distance', ['crystal-clear to the horizon', 'slightly hazy distance', 'distant objects fade out', 'only nearby objects visible']),
        R('persp', 'Atmospheric Perspective', 0, 1, 0.05, 0),
        S('humid', 'Humidity Appearance', ['dry crisp air', 'humid soft air'])
      ] },
      { t: 'Zemin ve Yüzeyler', f: [
        R('wet', 'Ground Wetness', 0, 1, 0.05, 0, { b: 1 }),
        K('puddle', 'Puddle Formation', 0),
        R('snow', 'Snow Accumulation', 0, 1, 0.05, 0)
      ] },
      { t: 'Rüzgâr', f: [
        S('wind', 'Wind', ['calm, no wind', 'light breeze', 'windy']),
        S('windDir', 'Wind Direction', ['from the left of the frame', 'from the right of the frame', 'toward the camera', 'away from the camera']),
        K('vegMove', 'Vegetation Movement', 0)
      ] }
    ] },

    fac: { title: 'Facade Engineering & Detail Control', tr: 'Cephe', sections: [
      { t: 'Cephe Sistemi', f: [
        S('system', 'Facade System', ['Stick Curtain Wall', 'Unitized Curtain Wall', 'Structural Silicone Glazing', 'Point-Fixed Glazing', 'Double-Skin Facade', 'Ventilated Facade', 'Rainscreen', 'Aluminum Composite Panel', 'Natural Stone Cladding', 'Timber Cladding', 'Perforated Metal Facade', 'Parametric Facade', 'Kinetic Facade', 'Photovoltaic Facade', 'Green Facade', 'Terracotta Facade'], { b: 1 }),
        S('mode', 'Geometry vs. Detail', [['describe', 'Mevcut cepheyi aynen koru, yalnızca gerçekçi detaylandır'], ['refine', 'Mevcut modül çizgileri içinde sistem detayı ekle']], { d: 'describe', b: 1, tip: 'İkisinde de açıklık ve modül konumları değişmez. “refine” derz, kayıt, braket gibi alt detayların eklenmesine izin verir.' }),
        S('rhythm', 'Facade Rhythm', ['regular repeating rhythm', 'alternating A-B rhythm', 'progressive rhythm', 'irregular, randomised rhythm']),
        S('align', 'Panel Alignment', ['joints aligned in a strict grid', 'staggered half-bond joints', 'vertical joints continuous, horizontals staggered'])
      ] },
      { t: 'Profil ve Modül Ölçüleri', f: [
        N('mullW', 'Mullion Width', 'mm', { min: 0, step: 5 }), N('mullD', 'Mullion Depth', 'mm', { min: 0, step: 5 }),
        N('tranW', 'Transom Width', 'mm', { min: 0, step: 5 }), N('tranD', 'Transom Depth', 'mm', { min: 0, step: 5 }),
        N('modW', 'Module Width', 'mm', { min: 0, step: 50 }), N('modH', 'Module Height', 'mm', { min: 0, step: 50 }),
        N('joint', 'Joint Width', 'mm', { min: 0, step: 1 }), N('gap', 'Shadow Gap', 'mm', { min: 0, step: 1 }),
        N('recess', 'Recess Depth', 'mm', { min: 0, step: 10 }), N('reveal', 'Reveal Depth', 'mm', { min: 0, step: 10 }),
        N('offset', 'Panel Offset', 'mm', { min: 0, step: 5 }),
        N('thick', 'Panel Thickness', 'mm', { ref: 1, min: 0, step: 1 })
      ] },
      { t: 'Bağlantı ve Yüzey', f: [
        S('finish', 'Profile Finish', ['natural anodized', 'matte black powder-coated', 'dark bronze anodized', 'white powder-coated', 'RAL 7016 anthracite powder-coated', 'brushed stainless']),
        C('mullCol', 'Mullion Color'),
        S('fasten', 'Fastener Visibility', ['concealed fixings, no visible fasteners', 'visible countersunk fixings in a regular pattern', 'expressed bolts and brackets']),
        K('bracket', 'Bracket Visibility', 0)
      ] },
      { t: 'Cam Cephe', f: [
        S('silicone', 'Structural Silicone Appearance', ['flush black silicone joints, frameless look', 'thin grey silicone joints']),
        S('spandrel', 'Spandrel Zones', ['opaque back-painted glass spandrels at slab edges', 'metal spandrel panels at slab edges', 'shadow-box spandrels']),
        S('reflEnv', 'Reflection Environment', ['sky and clouds', 'surrounding trees', 'neighbouring buildings', 'a mix of sky and urban context']),
        R('glassRefl', 'Glass Reflection', 0, 1, 0.05, 0.5),
        R('glassTrans', 'Glass Transparency / Interior Visibility', 0, 1, 0.05, 0.5)
      ] }
    ] },

    env: { title: 'Landscape & External Environment', tr: 'Çevre', sections: [
      { t: 'Bağlam', f: [
        S('context', 'Context', ['Urban Street', 'Residential Context', 'Historic Context', 'Industrial Context', 'Natural Landscape', 'School Campus', 'Public Square', 'Dense Urban Fabric', 'Suburban Environment'], { b: 1 }),
        S('neighbors', 'Neighbouring Buildings', ['none visible', 'low and neutral, out of focus', 'clearly visible, matching the local context'])
      ] },
      { t: 'Bitki Örtüsü', f: [
        { k: 'plants', l: 'Vegetation', t: 'list', item: 'PLANT_FIELDS', d: [], add: 'Bitki grubu ekle', b: 1 }
      ] },
      { t: 'Sert Zemin', f: [
        M('hard', 'Hardscape', ['Natural Stone Paving', 'Granite Paving', 'Concrete Paving', 'Exposed Aggregate', 'Permeable Paving', 'Brick Paving', 'Wooden Decking', 'Gravel', 'Asphalt', 'Boardwalk'], { b: 1 })
      ] },
      { t: 'Su', f: [
        M('water', 'Water', ['Reflective Pool', 'Still Water', 'Moving Water', 'Fountain', 'Water Wall', 'Shallow Water']),
        K('caustics', 'Caustics', 0)
      ] }
    ] },

    ppl: { title: 'Human Scale & Activity Engine', tr: 'İnsan', sections: [
      { t: 'İnsan Figürleri', f: [
        S('density', 'Human Density', [['none', 'none'], ['sparse', 'sparse (1–3)'], ['moderate', 'moderate (4–8)'], ['busy', 'busy (9+)']], { b: 1 }),
        N('count', 'Number of People', 'kişi', { min: 0, max: 80, step: 1 }),
        M('ages', 'Age Appearance', ['children', 'teenagers', 'young adults', 'adults', 'elderly people']),
        S('cloth', 'Clothing Style', ['casual everyday clothing', 'smart business clothing', 'school or student clothing', 'season-appropriate outdoor clothing', 'sportswear']),
        M('acts', 'Activity', ['Walking', 'Sitting', 'Talking', 'Studying', 'Working', 'Gathering', 'Waiting', 'Cycling'], { b: 1 }),
        S('dist', 'Foreground / Background Distribution', ['mostly in the midground near the building', 'spread across foreground, midground and background', 'only small figures in the background']),
        K('blur', 'Motion Blur', 0)
      ] },
      { t: 'Araçlar', f: [
        M('veh', 'Vehicles', ['Cars', 'Bicycles', 'Public Transport', 'Delivery Vehicles']),
        S('vehDens', 'Vehicle Density', ['one or two', 'light traffic', 'busy traffic'])
      ] }
    ] },

    q: { title: 'Render Engine & Image Quality', tr: 'Kalite', sections: [
      { t: 'AI Görsel Hedefleri', f: [
        S('realism', 'Realism Target', ['photorealistic architectural photograph', 'high-end CGI architectural rendering', 'photoreal image with subtle rendered clarity'], { b: 1 }),
        M('targets', 'Quality Targets', ['Photorealism', 'Micro Detail', 'Material Accuracy', 'Natural Lighting', 'Realistic Reflections', 'Accurate Shadows', 'Fine Surface Imperfections', 'Texture Fidelity', 'High Dynamic Range Appearance', 'Architectural Photography Quality'], { b: 1 }),
        R('detail', 'Micro Detail Level', 0, 1, 0.05, 0.5)
      ] },
      { t: 'Çıktı', f: [
        S('aspect', 'Aspect Ratio', ['1:1', '4:3', '3:2', '16:9', '16:10', '21:9', '9:16', 'Custom'], { b: 1 }),
        T('aspectCustom', 'Custom Ratio', { ph: 'örn. 5:4', show: s => s.q.aspect === 'Custom' }),
        S('res', 'Resolution (long edge)', ['1024 px', '1536 px', '2048 px', '2560 px', '3840 px', '4096 px'], { b: 1 })
      ] },
      { t: 'Render Motoru Referansı (prompt’a girmez)', f: [
        S('engine', 'Reference Engine', ['Blender Cycles', 'Blender Eevee', 'V-Ray', 'Corona', 'Unreal Engine'], { ref: 1 }),
        N('samples', 'Samples', '', { ref: 1, min: 1, step: 64 }),
        K('adaptive', 'Adaptive Sampling', 0, { ref: 1 }),
        S('denoise', 'Denoising', ['Off', 'OpenImageDenoise', 'OptiX'], { ref: 1 }),
        N('rayDepth', 'Ray Depth (Total)', '', { ref: 1, min: 0, max: 64, step: 1 }),
        N('diffB', 'Diffuse Bounces', '', { ref: 1, min: 0, max: 64, step: 1 }),
        N('glossB', 'Glossy Bounces', '', { ref: 1, min: 0, max: 64, step: 1 }),
        N('transB', 'Transmission Bounces', '', { ref: 1, min: 0, max: 64, step: 1 }),
        N('alphaB', 'Transparent Bounces', '', { ref: 1, min: 0, max: 64, step: 1 }),
        K('caustics', 'Caustics', 0, { ref: 1 }),
        S('aa', 'Anti-Aliasing / Pixel Filter', ['Blackman-Harris 1.5 px', 'Gaussian 1.5 px', 'Box'], { ref: 1 }),
        S('texRes', 'Texture Resolution', ['2K', '4K', '8K'], { ref: 1 }),
        S('dispQ', 'Displacement Quality', ['Bump only', 'Displacement', 'Adaptive subdivision'], { ref: 1 })
      ] }
    ] },

    col: { title: 'Color Science & Post Production', tr: 'Renk', sections: [
      { t: 'Renk Yönetimi', f: [
        S('look', 'View Transform Look', ['AgX', 'Filmic', 'Standard', 'Neutral', 'High Contrast', 'ACES-inspired Look'], { b: 1, tip: 'AI aracında gerçek renk dönüşümü yoktur; prompt’a görsel karakter olarak, Engine Sheet’e gerçek ayar olarak girer.' }),
        S('photo', 'Photography Look', ['Neutral Architectural Photography', 'Editorial Architecture', 'Cinematic Architecture', 'Warm Natural Photography', 'Cool Minimal Photography', 'High Dynamic Range', 'Soft Filmic Look', 'Contemporary Magazine Look'], { b: 1 })
      ] },
      { t: 'Pozlama ve Ton', f: [
        R('exposure', 'Exposure', -2, 2, 0.1, 0, { unit: 'EV' }), R('gamma', 'Gamma', 0.6, 1.6, 0.02, 1, { ref: 1 }),
        R('contrast', 'Contrast', -1, 1, 0.05, 0), R('highlights', 'Highlights', -1, 1, 0.05, 0), R('shadows', 'Shadows', -1, 1, 0.05, 0),
        R('whites', 'Whites', -1, 1, 0.05, 0), R('blacks', 'Blacks', -1, 1, 0.05, 0), R('midtones', 'Midtones', -1, 1, 0.05, 0),
        N('wb', 'White Balance / Color Temperature', 'K', { min: 2000, max: 12000, step: 100 }),
        R('tint', 'Tint', -1, 1, 0.05, 0, { tip: '− yeşil, + magenta' })
      ] },
      { t: 'Görüntü İşleme', f: [
        R('bloom', 'Bloom', 0, 1, 0.05, 0), R('glare', 'Glare', 0, 1, 0.05, 0), R('flare', 'Lens Flare', 0, 1, 0.05, 0),
        R('vignette', 'Vignette', 0, 1, 0.05, 0), R('ca', 'Chromatic Aberration', 0, 1, 0.05, 0), R('sharp', 'Sharpening', 0, 1, 0.05, 0),
        R('grain', 'Film Grain', 0, 1, 0.05, 0), R('local', 'Local Contrast', 0, 1, 0.05, 0), R('clarity', 'Clarity', 0, 1, 0.05, 0),
        R('sat', 'Saturation', -1, 1, 0.05, 0), R('rolloff', 'Highlight Roll-Off', 0, 1, 0.05, 0),
        S('grade', 'Color Grading', ['subtle teal-and-orange grade', 'warm grade', 'cool grade', 'muted desaturated grade', 'black and white']),
        C('shadowTint', 'Shadow Tint'),
        S('split', 'Split Toning', ['warm highlights, cool shadows', 'cool highlights, warm shadows'])
      ] }
    ] },

    fid: { title: 'Architectural Fidelity & Geometry Lock', tr: 'Sadakat', sections: [
      { t: 'Koruma Seviyesi', f: [
        S('level', 'Fidelity Level', [['1', 'LEVEL 1 — Absolute Geometry Preservation'], ['2', 'LEVEL 2 — Material Freedom'], ['3', 'LEVEL 3 — Context Freedom'], ['4', 'LEVEL 4 — Controlled Design Enhancement']], { d: '3', b: 1, tip: '1: yalnızca gerçekçilik artar. 2: + malzeme/renk/ışık. 3: + çevre, peyzaj, gökyüzü, insan. 4: + açıkça izin verdiğin mimari unsurlar.' }),
        M('allowed', 'İzin Verilen Geliştirmeler (Level 4)', ['entrance canopy detailing', 'window frame profiles', 'roof edge and parapet detailing', 'facade joint and panel detailing', 'balustrades and handrails', 'exterior lighting fixtures', 'signage zone'], { show: s => s.fid.level === '4', b: 1 }),
        S('strict', 'Emphasis', [['standard', 'Standard'], ['max', 'Maximum (kilit talimatını sonda tekrar et)']], { d: 'standard' })
      ] },
      { t: 'Geometri Kilitleri', f: [
        M('locks', 'Locks', ['Building Shape Lock', 'Massing Lock', 'Floor Count Lock', 'Building Height Lock', 'Structural Grid Lock', 'Roof Geometry Lock', 'Window Position Lock', 'Door Position Lock', 'Opening Lock', 'Facade Pattern Lock', 'Balcony Lock', 'Stair Lock', 'Ramp Lock', 'Void Lock', 'Ground Level Lock', 'Camera Lock'], { b: 1 })
      ] },
      { t: 'Negatif Talimat Motoru', f: [
        M('neg', 'Negative Instructions', ['No additional floors', 'No missing floors', 'No altered openings', 'No invented windows', 'No redesigned facade', 'No modified structural system', 'No altered proportions', 'No changed camera position', 'No fictional architectural elements', 'No arbitrary roof modifications', 'No unsupported structural additions']),
        K('negQuality', 'Görüntü hatası negatifleri (çarpık çizgi, yazı, filigran…)', 1),
        T('negCustom', 'Ek negatif (virgülle)', { ph: 'örn. no fences, no billboards' })
      ] }
    ] }
  };
  A.MODULE_ORDER = ['cam', 'light', 'wx', 'mat', 'fac', 'env', 'ppl', 'q', 'col', 'fid'];
  A.MODULE_TR = { cam: 'Kamera', light: 'Işık', wx: 'Hava', mat: 'Malzeme', fac: 'Cephe', env: 'Çevre', ppl: 'İnsan', q: 'Kalite', col: 'Renk', fid: 'Sadakat' };

  // negative → [positive phrasing, tag]
  A.NEG = {
    'No additional floors': ['Keep exactly the same number of floors', 'extra floors'],
    'No missing floors': ['Show every floor that exists in the source', 'missing floors'],
    'No altered openings': ['Keep every opening at its exact position, size and proportion', 'altered openings'],
    'No invented windows': ['Add no windows or doors that are not in the source', 'invented windows'],
    'No redesigned facade': ['Keep the facade composition and its divisions as designed', 'redesigned facade'],
    'No modified structural system': ['Keep columns, beams, slabs and the structural grid unchanged', 'changed structure'],
    'No altered proportions': ['Keep all proportions, heights and widths identical', 'distorted proportions'],
    'No changed camera position': ['Keep the camera position, angle and framing identical', 'changed camera angle'],
    'No fictional architectural elements': ['Add no architectural elements that the design does not contain', 'invented architectural elements'],
    'No arbitrary roof modifications': ['Keep the roof form, edges and parapets exactly as modelled', 'modified roof'],
    'No unsupported structural additions': ['Add no new canopies, columns, cantilevers or extensions', 'added canopies or columns']
  };
  A.LOCK_TXT = {
    'Building Shape Lock': 'overall building shape and silhouette', 'Massing Lock': 'massing and volume composition', 'Floor Count Lock': 'number of floors',
    'Building Height Lock': 'building height', 'Structural Grid Lock': 'structural grid and column positions', 'Roof Geometry Lock': 'roof geometry and parapet lines',
    'Window Position Lock': 'window positions and sizes', 'Door Position Lock': 'door positions and sizes', 'Opening Lock': 'all other openings',
    'Facade Pattern Lock': 'facade pattern and its divisions', 'Balcony Lock': 'balconies', 'Stair Lock': 'stairs', 'Ramp Lock': 'ramps',
    'Void Lock': 'voids, recesses and cut-outs', 'Ground Level Lock': 'ground levels and terrain line', 'Camera Lock': 'camera position, angle, lens and framing'
  };

  // ---------- PBR material library: [name, hex, roughness, metallic, descriptor, extra] ----------
  const G = { t: 0.9, ior: 1.52 };
  A.MATERIALS = {
    Concrete: { ior: 1.5, items: [
      ['Fair-Faced Concrete', '#B4B2AC', 0.6, 0, 'smooth exposed concrete with faint formwork panel joints and regular tie holes'],
      ['Board-Formed Concrete', '#A9A69E', 0.75, 0, 'concrete imprinted with the grain and seams of timber formwork boards'],
      ['Exposed Aggregate Concrete', '#9C978C', 0.9, 0, 'concrete with visible washed stone aggregate'],
      ['Precast Concrete', '#BDBAB2', 0.55, 0, 'crisp precast concrete panels with precise joints'],
      ['Polished Concrete', '#A7A5A0', 0.15, 0, 'ground and polished concrete with a soft sheen and visible fine aggregate'],
      ['Architectural Concrete', '#C2BFB8', 0.5, 0, 'high-quality uniform architectural concrete'],
      ['Pigmented Concrete', '#8E6F5E', 0.6, 0, 'through-coloured pigmented concrete'],
      ['Microcement', '#C9C6C0', 0.4, 0, 'seamless trowelled microcement with subtle cloudy variation'],
      ['Bush-Hammered Concrete', '#ADA89F', 0.95, 0, 'bush-hammered concrete with a rough pitted texture'],
      ['Sandblasted Concrete', '#B7B2A8', 0.85, 0, 'sandblasted concrete with a fine even grain']
    ] },
    Wood: { ior: 1.5, items: [
      ['Oak', '#B08D5E', 0.5, 0, 'European oak with straight open grain'], ['Walnut', '#5E4230', 0.45, 0, 'dark walnut with flowing grain'],
      ['Teak', '#9A6B3F', 0.5, 0, 'golden-brown teak'], ['Ash', '#D2BC95', 0.5, 0, 'pale ash with pronounced grain'],
      ['Cedar', '#B5744A', 0.6, 0, 'western red cedar with warm reddish tone variation'], ['Pine', '#D9B77E', 0.55, 0, 'light pine with occasional knots'],
      ['Thermowood', '#7A5536', 0.6, 0, 'thermally modified timber in an even dark brown'], ['Laminated Timber', '#CDA873', 0.45, 0, 'glulam timber with visible lamination lines'],
      ['Cross Laminated Timber', '#D8BC8A', 0.5, 0, 'CLT panels with visible layered edges'], ['Veneer', '#B98F5F', 0.35, 0, 'book-matched timber veneer'],
      ['Natural Wood Slats', '#B98A58', 0.55, 0, 'evenly spaced vertical timber slats with shadow gaps between them'], ['Engineered Wood', '#C3A06E', 0.45, 0, 'engineered timber boards']
    ] },
    Metal: { ior: 2.5, items: [
      ['Brushed Aluminum', '#C3C5C7', 0.35, 1, 'brushed aluminium with fine linear grain'], ['Anodized Aluminum', '#B5B7B8', 0.4, 1, 'anodized aluminium with a soft satin sheen'],
      ['Powder-Coated Aluminum', '#3A3D40', 0.55, 0, 'powder-coated aluminium with a uniform matte finish'], ['Polished Aluminum', '#D6D8DA', 0.04, 1, 'mirror-polished aluminium'],
      ['Stainless Steel', '#C9CBCC', 0.2, 1, 'stainless steel'], ['Brushed Stainless Steel', '#BFC1C2', 0.35, 1, 'brushed stainless steel'],
      ['Galvanized Steel', '#A9ADB0', 0.5, 1, 'galvanized steel with a subtle spangle pattern'], ['Weathering Steel', '#7A4A30', 0.85, 0, 'weathering steel with an even rust patina'],
      ['Corten Steel', '#8A4B2A', 0.85, 0, 'Corten steel with a rich orange-brown oxidised surface and slight streaking'], ['Blackened Steel', '#2B2C2E', 0.4, 0, 'blackened steel with a mottled dark patina'],
      ['Copper', '#B87333', 0.3, 1, 'copper'], ['Brass', '#C9A24A', 0.3, 1, 'brass'], ['Titanium', '#8E8D8A', 0.35, 1, 'titanium with a muted grey lustre'],
      ['Standing Seam Metal', '#6E7275', 0.45, 1, 'standing-seam metal sheets with regular raised vertical seams'],
      ['Zinc Panel', '#7F868B', 0.5, 1, 'pre-weathered zinc panels'], ['Titanium Zinc', '#8B9196', 0.45, 1, 'titanium-zinc sheet with a blue-grey patina']
    ] },
    Glass: Object.assign({ items: [
      ['Clear Float Glass', '#DDEBE7', 0.02, 0, 'clear float glass', { t: 0.95 }], ['Low-E Glass', '#CFE0DC', 0.02, 0, 'low-E coated glass with a faint neutral reflection', { t: 0.85 }],
      ['Solar Control Glass', '#A9C1C4', 0.02, 0, 'solar-control glass with a cool, slightly mirrored tint', { t: 0.6 }], ['Reflective Glass', '#93A9B3', 0.01, 0, 'highly reflective mirrored glass', { t: 0.35 }],
      ['Tinted Glass', '#7C8F8D', 0.02, 0, 'body-tinted glass', { t: 0.55 }], ['Laminated Glass', '#D5E6E0', 0.02, 0, 'laminated safety glass', { t: 0.9 }],
      ['Tempered Glass', '#D9E8E3', 0.02, 0, 'tempered glass', { t: 0.92 }], ['Frosted Glass', '#E3ECEA', 0.6, 0, 'frosted translucent glass that diffuses what lies behind it', { t: 0.7 }],
      ['Acid-Etched Glass', '#E1EAE8', 0.45, 0, 'acid-etched satin glass', { t: 0.75 }], ['Patterned Glass', '#DAE6E3', 0.3, 0, 'patterned textured glass', { t: 0.8 }],
      ['Insulated Glass Unit', '#D2E3DE', 0.02, 0, 'double-glazed insulated units with visible spacer bars', { t: 0.85 }], ['Structural Glazing', '#D0E1DD', 0.02, 0, 'frameless structural glazing', { t: 0.88 }],
      ['Smart Glass', '#DCE7E6', 0.25, 0, 'switchable smart glass in a lightly translucent state', { t: 0.7 }], ['Electrochromic Glass', '#6F8A9A', 0.02, 0, 'electrochromic glass in a blue-grey tinted state', { t: 0.4 }],
      ['Glass Brick', '#D7E5E1', 0.2, 0, 'glass blocks with visible mortar grid and soft distortion', { t: 0.75 }], ['Channel Glass', '#DDE9E5', 0.3, 0, 'vertical U-profile channel glass with a translucent ribbed look', { t: 0.7 }]
    ] }, G),
    Stone: { ior: 1.55, items: [
      ['Travertine', '#D9CBB2', 0.5, 0, 'travertine with characteristic linear pores and bands'], ['Limestone', '#D8D2C0', 0.6, 0, 'fine-grained pale limestone'],
      ['Marble', '#E6E3DE', 0.2, 0, 'marble with soft natural veining'], ['Granite', '#8D8C8A', 0.35, 0, 'speckled granite'],
      ['Basalt', '#3F4042', 0.55, 0, 'dark basalt'], ['Slate', '#4A4F54', 0.6, 0, 'cleft slate with layered texture'],
      ['Sandstone', '#C9AE88', 0.8, 0, 'sandstone with subtle sedimentary banding'], ['Quartzite', '#C8C6C1', 0.4, 0, 'quartzite'],
      ['Terrazzo', '#CFCBC3', 0.25, 0, 'terrazzo with multicoloured stone chips'], ['Artificial Stone', '#C4C0B8', 0.45, 0, 'engineered stone with uniform appearance']
    ] },
    'Facade Panel': { ior: 1.5, items: [
      ['Aluminum Composite Panel', '#BFC2C4', 0.3, 0, 'flat PVDF-coated aluminium composite panels with crisp folded edges and narrow shadow joints'], ['Fiber Cement', '#A8A7A2', 0.75, 0, 'fibre-cement panels with a matte mineral surface'],
      ['GRC', '#CFCBC2', 0.7, 0, 'glass-fibre reinforced concrete panels'], ['UHPC', '#C5C3BE', 0.5, 0, 'thin ultra-high-performance concrete panels with sharp edges'],
      ['HPL', '#7B6A5A', 0.5, 0, 'high-pressure laminate panels'], ['Ceramic Panel', '#D4D0C8', 0.3, 0, 'large-format ceramic panels'],
      ['Terracotta', '#B6643F', 0.7, 0, 'extruded terracotta baguettes and tiles with natural clay colour variation'], ['Porcelain Slab', '#DAD7D1', 0.25, 0, 'large porcelain slabs'],
      ['Polycarbonate', '#E4ECEC', 0.35, 0, 'translucent multiwall polycarbonate with visible internal ribs', { t: 0.6, ior: 1.58 }], ['ETFE', '#EDF2F2', 0.15, 0, 'inflated translucent ETFE cushions', { t: 0.8, ior: 1.4 }],
      ['Expanded Metal', '#8D9093', 0.45, 1, 'expanded metal mesh that is semi-transparent from a distance'], ['Perforated Metal', '#9A9DA0', 0.4, 1, 'perforated metal sheets with a regular hole pattern, semi-transparent against the light']
    ] },
    Masonry: { ior: 1.5, items: [
      ['Brick', '#9B5B45', 0.85, 0, 'brickwork with natural tone variation between bricks'], ['Clay Brick', '#A9634A', 0.85, 0, 'hand-moulded clay brick with irregular faces'],
      ['Engineering Brick', '#4B4E57', 0.6, 0, 'dense smooth engineering brick'], ['Ceramic', '#DDD9D0', 0.2, 0, 'glazed ceramic tiles'],
      ['Porcelain', '#E4E1DB', 0.2, 0, 'porcelain tiles'], ['Plaster', '#E3DFD6', 0.8, 0, 'smooth mineral plaster with very fine trowel texture'], ['Clay Roof Tile', '#B5623E', 0.8, 0, 'overlapping clay barrel roof tiles with natural colour variation'], ['Gypsum', '#EDEBE6', 0.8, 0, 'smooth painted gypsum board']
    ] },
    Other: { ior: 1.5, items: [
      ['Rubber', '#3A3A3A', 0.8, 0, 'matte rubber'], ['Asphalt', '#3D3E40', 0.9, 0, 'asphalt with fine aggregate texture'], ['EPDM', '#2E2F31', 0.75, 0, 'EPDM roofing membrane'],
      ['Resin', '#C9B58E', 0.15, 0, 'glossy cast resin'], ['Acrylic', '#E8EEEE', 0.05, 0, 'clear acrylic', { t: 0.92, ior: 1.49 }], ['Fabric', '#D8D4CA', 0.9, 0, 'woven fabric'],
      ['Membrane', '#ECECE8', 0.5, 0, 'tensioned PTFE membrane, softly translucent', { t: 0.3 }], ['Water', '#5D7C86', 0.03, 0, 'water', { t: 0.95, ior: 1.33 }],
      ['Snow', '#F4F6F8', 0.85, 0, 'fresh snow'], ['Ice', '#DCEAF0', 0.1, 0, 'ice', { t: 0.8, ior: 1.31 }],
      ['Warm Interior Materials', '#C9A77A', 0.5, 0, 'warm interior finishes — timber, soft furnishings and warm lighting — glimpsed through the glass']
    ] }
  };
  A.FAMILY_FIELDS = {
    Concrete: [S('formwork', 'Formwork Pattern', ['regular grid of tie holes', 'horizontal board marks', 'vertical board marks', 'large panel joints only']), R('pores', 'Pores / Bug Holes', 0, 1, 0.05, 0)],
    Wood: [S('grainDir', 'Grain Direction', ['vertical', 'horizontal', 'diagonal']), S('grainScale', 'Grain Scale', ['fine', 'medium', 'bold']), R('grainContrast', 'Grain Contrast', 0, 1, 0.05, 0.5), S('knots', 'Knots', ['no knots', 'a few small knots', 'many visible knots']), S('woodFinish', 'Surface Finish', ['raw unfinished', 'oiled', 'waxed', 'matte lacquered', 'gloss lacquered']), S('weather', 'Weathering', ['slightly sun-bleached', 'weathered to silver-grey']), K('imperf', 'Natural Imperfections', 0)],
    Metal: [S('brushDir', 'Brushing Direction', ['vertical', 'horizontal']), R('oxid', 'Oxidation', 0, 1, 0.05, 0), S('coating', 'Coating', ['clear anodized', 'matte powder coat', 'PVDF coating', 'clear lacquer']), R('edgeWear', 'Edge Wear', 0, 1, 0.05, 0)],
    Glass: [R('tint', 'Tint Strength', 0, 1, 0.05, 0), N('thickness', 'Thickness', 'mm', { min: 0, step: 1 }), R('interiorVis', 'Interior Visibility', 0, 1, 0.05, 0.5), R('extRefl', 'Exterior Reflectivity', 0, 1, 0.05, 0.5), K('fresnel', 'Fresnel Effect (açıya bağlı yansıma)', 0), K('double', 'Double Glazing Appearance', 0), K('edge', 'Glass Edge Appearance (yeşil kenar)', 0)],
    Stone: [S('stoneFinish', 'Surface Finish', ['honed', 'polished', 'flamed', 'bush-hammered', 'split-face']), R('veining', 'Veining', 0, 1, 0.05, 0.5), S('coursing', 'Coursing', ['large-format slabs', 'running bond courses', 'random ashlar', 'narrow horizontal strips'])],
    'Facade Panel': [S('jointPat', 'Joint Pattern', ['aligned grid', 'staggered bond', 'vertical bands', 'horizontal bands']), T('panelSize', 'Panel Size', { ph: 'örn. 1200 × 3000 mm' }), R('perf', 'Perforation / Openness', 0, 1, 0.05, 0)],
    Masonry: [S('bond', 'Bond', ['stretcher bond', 'Flemish bond', 'stack bond', 'English bond']), S('mortar', 'Mortar', ['light grey flush mortar', 'dark recessed mortar', 'white raked mortar', 'mortar matching the brick colour'])],
    Other: []
  };
  // universal PBR: [key, label, min, max, step, neutral, ref]
  A.PBR_FIELDS = [
    R('rough', 'Roughness', 0, 1, 0.01, null, { b: 1 }), R('metal', 'Metallic', 0, 1, 0.01, null), R('spec', 'Specular / Reflection', 0, 1, 0.01, 0.5),
    R('ior', 'IOR / Refraction', 1, 2.5, 0.01, null), R('trans', 'Transmission', 0, 1, 0.01, null), R('opacity', 'Opacity / Alpha', 0, 1, 0.01, 1),
    R('normal', 'Normal Strength', 0, 2, 0.05, 1), R('bump', 'Bump Strength', 0, 1, 0.05, 0), R('disp', 'Displacement Height', 0, 50, 1, 0, { unit: 'mm' }),
    R('sss', 'Subsurface Scattering', 0, 1, 0.05, 0), R('coat', 'Coat', 0, 1, 0.05, 0), R('aniso', 'Anisotropy', 0, 1, 0.05, 0),
    C('emisCol', 'Emission'), R('emis', 'Emission Strength', 0, 10, 0.1, 0),
    R('texScale', 'Texture / UV Scale', 0.25, 4, 0.05, 1), R('texRot', 'Texture Rotation', 0, 180, 5, 0, { unit: '°' }),
    S('mapping', 'Texture Mapping', ['Box / Triplanar', 'Planar', 'UV'], { ref: 1 }),
    S('cond', 'Condition', ['pristine, newly built', 'lightly weathered', 'visibly weathered with water streaks', 'aged with patina']),
    T('note', 'Surface Note', { ph: 'ek İngilizce tanım (isteğe bağlı)' })
  ];
  A.ZONE_NAMES = ['Main Facade', 'Secondary Facade', 'Curtain Wall', 'Window Frames', 'Roof', 'Ground Floor', 'Entrance', 'Interior Visible Through Glass', 'Columns / Structure', 'Balustrades', 'Soffit', 'Plinth', 'Site Paving'];
  A.ZONE_COLORS = ['#E8A33D', '#5BA8D9', '#7CC47F', '#D96B6B', '#B58BD9', '#D9C45B', '#5BD9C4', '#D98BB5'];

  // ---------- camera profiles ----------
  const cam0 = { projection: '', focal: '', sensor: 'Full Frame 36×24', distortion: '', verticals: '', shift: 0, tiltshift: false, height: null, distance: null, view: '', elev: '', target: '', hoff: 0, voff: 0, roll: 0, comp: [], aperture: '', focus: '', blur: 0, bokeh: false };
  const cp = o => Object.assign({}, cam0, o);
  A.CAMERA_PROFILES = {
    'Professional Architectural Photography': cp({ projection: 'Two-Point Perspective', focal: '24 mm', distortion: 'fully corrected rectilinear', verticals: 'verticals perfectly parallel (shift-lens correction)', shift: 0.3, height: 1.6, view: 'three-quarter view from the left', elev: 'level, horizon at eye height', comp: ['Rule of Thirds', 'Leading Lines'], aperture: 'f/8' }),
    'Wide-Angle Exterior': cp({ projection: 'Two-Point Perspective', focal: '16 mm', distortion: 'fully corrected rectilinear', verticals: 'verticals perfectly parallel (shift-lens correction)', height: 1.6, view: 'corner view', comp: ['Leading Lines', 'Depth Composition'], aperture: 'f/11' }),
    'Human Eye-Level': cp({ projection: 'Perspective', focal: '35 mm', verticals: 'natural mild vertical convergence', height: 1.65, elev: 'level, horizon at eye height', comp: ['Rule of Thirds'], aperture: 'f/5.6' }),
    'Drone Perspective': cp({ projection: 'Three-Point Perspective', focal: '24 mm', verticals: 'natural mild vertical convergence', height: 45, elev: 'aerial oblique at 30–45°', view: 'corner view', comp: ['Layered Composition', 'Negative Space'], aperture: 'f/5.6' }),
    'Street-Level Photography': cp({ projection: 'Perspective', focal: '28 mm', verticals: 'natural mild vertical convergence', height: 1.5, view: 'oblique side view', comp: ['Foreground Framing', 'Layered Composition'], aperture: 'f/8' }),
    'Interior Architectural Photography': cp({ projection: 'Two-Point Perspective', focal: '18 mm', distortion: 'fully corrected rectilinear', verticals: 'verticals perfectly parallel (shift-lens correction)', height: 1.3, comp: ['Symmetrical Composition', 'Leading Lines'], aperture: 'f/8' }),
    'Detail Photography': cp({ projection: 'Perspective', focal: '85 mm', height: 1.6, comp: ['Framing', 'Negative Space'], aperture: 'f/2.8', blur: 0.5, bokeh: true, focus: 'the facade detail' }),
    'Axonometric Presentation': cp({ projection: 'Axonometric', elev: 'aerial oblique at 30–45°', view: 'corner view', comp: ['Central Composition', 'Negative Space'] }),
    'Competition Hero Shot': cp({ projection: 'Two-Point Perspective', focal: '20 mm', distortion: 'fully corrected rectilinear', verticals: 'verticals perfectly parallel (shift-lens correction)', shift: 0.35, height: 1.4, view: 'three-quarter view from the right', elev: 'level, horizon at eye height', comp: ['Golden Ratio', 'Leading Lines', 'Foreground Framing'], aperture: 'f/8' })
  };

  // ---------- scene presets ----------
  const Z = (name, family, type, x) => Object.assign({ name, family, type }, x);
  const pl = (type, place, x) => Object.assign({ type, species: '', height: null, canopy: null, density: 'sparse', leaf: 'season-appropriate', place, dist: 'natural irregular clusters' }, x);
  A.PRESETS = {
    'Scandinavian Minimalism': { tr: 'Açık ahşap, yumuşak kuzey ışığı', cam: 'Professional Architectural Photography', light: { time: 'Late Morning', season: 'Autumn', sky: 'Overcast Sky', interior: 'on in a few rooms', interiorK: 3000 }, wx: { cond: 'Overcast', cloud: 0.8 }, zones: [Z('Main Facade', 'Wood', 'Natural Wood Slats'), Z('Window Frames', 'Metal', 'Powder-Coated Aluminum'), Z('Curtain Wall', 'Glass', 'Low-E Glass'), Z('Plinth', 'Concrete', 'Fair-Faced Concrete')], env: { context: 'Natural Landscape', plants: [pl('Conifers', 'in the background behind the building'), pl('Ornamental Grasses', 'along the facade base')], hard: ['Gravel', 'Wooden Decking'] }, ppl: { density: 'sparse', acts: ['Walking'] }, col: { look: 'AgX', photo: 'Cool Minimal Photography', sat: -0.15 } },
    'Contemporary Minimalism': { tr: 'Beyaz yüzeyler, net gölgeler', cam: 'Professional Architectural Photography', light: { time: 'Late Morning', season: 'Summer', sky: 'Clear Sky', sunInt: 'clear natural sun' }, wx: { cond: 'Clear' }, zones: [Z('Main Facade', 'Masonry', 'Plaster', { color: '#F1EFEA' }), Z('Curtain Wall', 'Glass', 'Clear Float Glass'), Z('Window Frames', 'Metal', 'Powder-Coated Aluminum')], env: { context: 'Suburban Environment', plants: [pl('Ornamental Trees', 'flanking the entrance', { density: 'single specimen' })], hard: ['Concrete Paving'] }, ppl: { density: 'sparse', acts: ['Walking'] }, col: { look: 'Neutral', photo: 'Neutral Architectural Photography' } },
    'Brutalist Architecture': { tr: 'Brüt beton, sert yan ışık', cam: 'Competition Hero Shot', light: { time: 'Afternoon', season: 'Autumn', sky: 'Partly Cloudy', sunInt: 'strong, hard sun' }, wx: { cond: 'Partly Cloudy', cloud: 0.4 }, zones: [Z('Main Facade', 'Concrete', 'Board-Formed Concrete', { cond: 'lightly weathered' }), Z('Curtain Wall', 'Glass', 'Tinted Glass'), Z('Window Frames', 'Metal', 'Blackened Steel')], env: { context: 'Urban Street', hard: ['Concrete Paving'] }, ppl: { density: 'sparse', acts: ['Walking'] }, col: { look: 'High Contrast', photo: 'Editorial Architecture', contrast: 0.3, sat: -0.3 } },
    'High-Tech Architecture': { tr: 'Çelik, cam, açık strüktür', cam: 'Wide-Angle Exterior', light: { time: 'Blue Hour', season: 'Summer', sky: 'Twilight Sky', interior: 'on throughout, glowing through the glazing', interiorK: 4000 }, wx: { cond: 'Clear' }, fac: { system: 'Point-Fixed Glazing', fasten: 'expressed bolts and brackets', bracket: true }, zones: [Z('Curtain Wall', 'Glass', 'Structural Glazing'), Z('Columns / Structure', 'Metal', 'Stainless Steel'), Z('Main Facade', 'Facade Panel', 'Aluminum Composite Panel')], env: { context: 'Dense Urban Fabric', hard: ['Granite Paving'] }, ppl: { density: 'moderate', acts: ['Walking', 'Talking'] }, col: { look: 'Filmic', photo: 'Contemporary Magazine Look' } },
    'Sustainable Architecture': { tr: 'Ahşap, yeşil cephe, gün ışığı', cam: 'Professional Architectural Photography', light: { time: 'Morning', season: 'Spring', sky: 'Partly Cloudy' }, wx: { cond: 'Partly Cloudy', cloud: 0.3 }, fac: { system: 'Green Facade' }, zones: [Z('Main Facade', 'Wood', 'Cross Laminated Timber'), Z('Curtain Wall', 'Glass', 'Low-E Glass'), Z('Roof', 'Metal', 'Standing Seam Metal')], env: { context: 'Natural Landscape', plants: [pl('Native Plants', 'scattered across the site', { density: 'moderate' }), pl('Climbers', 'along the facade base'), pl('Deciduous Trees', 'in the background behind the building')], hard: ['Permeable Paving'] }, ppl: { density: 'sparse', acts: ['Walking', 'Cycling'] }, col: { look: 'AgX', photo: 'Warm Natural Photography' } },
    'Industrial Architecture': { tr: 'Tuğla, çelik, kapalı gökyüzü', cam: 'Street-Level Photography', light: { time: 'Afternoon', season: 'Autumn', sky: 'Overcast Sky' }, wx: { cond: 'Overcast', cloud: 0.7 }, zones: [Z('Main Facade', 'Masonry', 'Engineering Brick'), Z('Window Frames', 'Metal', 'Blackened Steel'), Z('Roof', 'Metal', 'Galvanized Steel'), Z('Curtain Wall', 'Glass', 'Clear Float Glass')], env: { context: 'Industrial Context', hard: ['Asphalt', 'Concrete Paving'] }, ppl: { density: 'sparse', acts: ['Working'] }, col: { look: 'Filmic', photo: 'Editorial Architecture', sat: -0.2 } },
    'Neo-Classical Architecture': { tr: 'Kireçtaşı, simetri, yumuşak güneş', cam: 'Professional Architectural Photography', camPatch: { view: 'frontal elevation view', comp: ['Symmetrical Composition', 'Central Composition'] }, light: { time: 'Late Morning', season: 'Spring', sky: 'Partly Cloudy' }, wx: { cond: 'Partly Cloudy', cloud: 0.3 }, zones: [Z('Main Facade', 'Stone', 'Limestone'), Z('Plinth', 'Stone', 'Granite'), Z('Window Frames', 'Wood', 'Oak'), Z('Roof', 'Metal', 'Zinc Panel')], env: { context: 'Historic Context', plants: [pl('Ornamental Trees', 'flanking the entrance', { dist: 'formal row at regular spacing' })], hard: ['Natural Stone Paving'] }, ppl: { density: 'sparse', acts: ['Walking'] }, col: { look: 'Neutral', photo: 'Neutral Architectural Photography' } },
    'Japanese Minimalism': { tr: 'Beton, sedir, sisli sabah', cam: 'Human Eye-Level', light: { time: 'Morning', season: 'Autumn', sky: 'Overcast Sky' }, wx: { cond: 'Mist', fog: 0.25 }, zones: [Z('Main Facade', 'Concrete', 'Fair-Faced Concrete'), Z('Entrance', 'Wood', 'Cedar'), Z('Curtain Wall', 'Glass', 'Clear Float Glass')], env: { context: 'Residential Context', plants: [pl('Ornamental Trees', 'in the foreground at the left edge', { species: 'Acer palmatum', density: 'single specimen' }), pl('Ground Cover', 'inside the courtyard', { species: 'moss' })], hard: ['Gravel', 'Natural Stone Paving'], water: ['Still Water'] }, ppl: { density: 'none' }, col: { look: 'AgX', photo: 'Soft Filmic Look', sat: -0.2 } },
    'Mediterranean Architecture': { tr: 'Beyaz sıva, traverten, güçlü güneş', cam: 'Professional Architectural Photography', light: { time: 'Late Morning', season: 'Summer', sky: 'Clear Sky', sunInt: 'strong, hard sun' }, wx: { cond: 'Clear' }, zones: [Z('Main Facade', 'Masonry', 'Plaster', { color: '#F4EFE4' }), Z('Ground Floor', 'Stone', 'Travertine'), Z('Entrance', 'Wood', 'Teak'), Z('Roof', 'Masonry', 'Clay Roof Tile')], env: { context: 'Natural Landscape', plants: [pl('Evergreen Trees', 'in the foreground at the right edge', { species: 'Olea europaea' }), pl('Shrubs', 'along the facade base', { species: 'lavender' })], hard: ['Natural Stone Paving'] }, ppl: { density: 'sparse', acts: ['Sitting'] }, col: { look: 'Filmic', photo: 'Warm Natural Photography' } },
    'Luxury Residential': { tr: 'Alacakaranlık, sıcak iç ışık, havuz', cam: 'Competition Hero Shot', light: { time: 'Blue Hour', season: 'Summer', sky: 'Twilight Sky', interior: 'on throughout, glowing through the glazing', interiorK: 2700 }, wx: { cond: 'Clear' }, zones: [Z('Main Facade', 'Stone', 'Travertine'), Z('Curtain Wall', 'Glass', 'Low-E Glass'), Z('Soffit', 'Wood', 'Walnut'), Z('Window Frames', 'Metal', 'Anodized Aluminum'), Z('Interior Visible Through Glass', 'Other', 'Warm Interior Materials')], env: { context: 'Residential Context', plants: [pl('Evergreen Trees', 'in the background behind the building'), pl('Ornamental Grasses', 'along the facade base')], hard: ['Natural Stone Paving', 'Wooden Decking'], water: ['Reflective Pool'] }, ppl: { density: 'none' }, col: { look: 'Filmic', photo: 'Cinematic Architecture', bloom: 0.15 } },
    'Museum Architecture': { tr: 'Heykelsi kütle, sakin meydan', cam: 'Competition Hero Shot', light: { time: 'Golden Hour', season: 'Autumn', sky: 'Partly Cloudy' }, wx: { cond: 'Partly Cloudy', cloud: 0.3 }, zones: [Z('Main Facade', 'Facade Panel', 'UHPC'), Z('Curtain Wall', 'Glass', 'Structural Glazing'), Z('Plinth', 'Stone', 'Basalt')], env: { context: 'Public Square', hard: ['Granite Paving'], water: ['Reflective Pool'] }, ppl: { density: 'moderate', acts: ['Walking', 'Gathering'], dist: 'spread across foreground, midground and background' }, col: { look: 'AgX', photo: 'Editorial Architecture' } },
    'Educational Architecture': { tr: 'Kampüs, öğrenciler, gün ışığı', cam: 'Professional Architectural Photography', light: { time: 'Late Morning', season: 'Spring', sky: 'Partly Cloudy', interior: 'on in a few rooms', interiorK: 4000 }, wx: { cond: 'Partly Cloudy', cloud: 0.25 }, zones: [Z('Main Facade', 'Concrete', 'Fair-Faced Concrete'), Z('Secondary Facade', 'Facade Panel', 'Fiber Cement'), Z('Curtain Wall', 'Glass', 'Low-E Glass'), Z('Window Frames', 'Metal', 'Anodized Aluminum'), Z('Entrance', 'Wood', 'Thermowood')], env: { context: 'School Campus', plants: [pl('Deciduous Trees', 'in the foreground at the left edge'), pl('Shrubs', 'along the facade base')], hard: ['Concrete Paving'] }, ppl: { density: 'moderate', ages: ['teenagers', 'young adults'], cloth: 'school or student clothing', acts: ['Walking', 'Talking', 'Sitting', 'Studying'] }, col: { look: 'AgX', photo: 'Neutral Architectural Photography' } },
    'Cultural Center': { tr: 'Akşamüstü, davetkâr giriş', cam: 'Wide-Angle Exterior', light: { time: 'Golden Hour', season: 'Autumn', sky: 'Sunset Sky', interior: 'on throughout, glowing through the glazing', interiorK: 3000 }, wx: { cond: 'Clear' }, zones: [Z('Main Facade', 'Facade Panel', 'Terracotta'), Z('Curtain Wall', 'Glass', 'Low-E Glass'), Z('Entrance', 'Metal', 'Brass')], env: { context: 'Public Square', plants: [pl('Deciduous Trees', 'along the street edge', { dist: 'formal row at regular spacing' })], hard: ['Natural Stone Paving'] }, ppl: { density: 'busy', acts: ['Gathering', 'Talking', 'Walking'] }, col: { look: 'Filmic', photo: 'Warm Natural Photography' } },
    'Commercial Architecture': { tr: 'Cam cephe, canlı sokak', cam: 'Street-Level Photography', light: { time: 'Afternoon', season: 'Summer', sky: 'Clear Sky' }, wx: { cond: 'Clear' }, fac: { system: 'Unitized Curtain Wall' }, zones: [Z('Curtain Wall', 'Glass', 'Solar Control Glass'), Z('Main Facade', 'Facade Panel', 'Aluminum Composite Panel'), Z('Ground Floor', 'Stone', 'Granite')], env: { context: 'Urban Street', plants: [pl('Deciduous Trees', 'along the street edge', { dist: 'formal row at regular spacing' })], hard: ['Granite Paving', 'Asphalt'] }, ppl: { density: 'busy', cloth: 'smart business clothing', acts: ['Walking', 'Waiting'], veh: ['Cars', 'Bicycles'], vehDens: 'light traffic' }, col: { look: 'Standard', photo: 'Contemporary Magazine Look' } },
    'Landscape Architecture': { tr: 'Peyzaj ön planda, yumuşak ışık', cam: 'Drone Perspective', camPatch: { projection: 'Perspective', height: 18, elev: 'slightly elevated, looking gently down' }, light: { time: 'Morning', season: 'Spring', sky: 'Partly Cloudy' }, wx: { cond: 'Partly Cloudy', cloud: 0.3 }, zones: [Z('Site Paving', 'Stone', 'Granite'), Z('Main Facade', 'Concrete', 'Architectural Concrete')], env: { context: 'Natural Landscape', plants: [pl('Deciduous Trees', 'scattered across the site', { density: 'moderate' }), pl('Ornamental Grasses', 'scattered across the site', { density: 'dense' }), pl('Seasonal Plants', 'flanking the entrance', { leaf: 'blossoming' })], hard: ['Permeable Paving', 'Boardwalk'], water: ['Shallow Water'] }, ppl: { density: 'moderate', acts: ['Walking', 'Sitting', 'Cycling'] }, col: { look: 'AgX', photo: 'Warm Natural Photography' } },
    'Competition Presentation': { tr: 'Temiz, okunaklı, jüriye yönelik', cam: 'Competition Hero Shot', light: { time: 'Late Morning', season: 'Spring', sky: 'Clear Sky', sunInt: 'soft, slightly diffused sun' }, wx: { cond: 'Clear', persp: 0.2 }, env: { context: 'Urban Street' }, ppl: { density: 'moderate', acts: ['Walking', 'Gathering'], dist: 'mostly in the midground near the building' }, col: { look: 'Neutral', photo: 'Neutral Architectural Photography', sat: -0.1 }, q: { realism: 'photoreal image with subtle rendered clarity' } },
    'Architectural Magazine Photography': { tr: 'Dergi çekimi, kusursuz düşeyler', cam: 'Professional Architectural Photography', light: { time: 'Golden Hour', season: 'Autumn', sky: 'Partly Cloudy' }, wx: { cond: 'Partly Cloudy', cloud: 0.2 }, ppl: { density: 'sparse', acts: ['Walking'], blur: true }, col: { look: 'Filmic', photo: 'Contemporary Magazine Look', grain: 0.1, vignette: 0.1 }, q: { realism: 'photorealistic architectural photograph' } }
  };

  // ---------- variation patches ----------
  A.TIME_VARIATIONS = {
    'Morning Render': { light: { time: 'Morning', sky: 'Clear Sky', interior: 'off' }, wx: { cond: 'Clear', cloud: 0, wet: 0, puddle: false, snow: 0, fog: 0 } },
    'Noon Render': { light: { time: 'Solar Noon', sky: 'Clear Sky', interior: 'off' }, wx: { cond: 'Clear', cloud: 0, wet: 0, puddle: false, snow: 0, fog: 0 } },
    'Golden Hour Render': { light: { time: 'Golden Hour', sky: 'Partly Cloudy', interior: 'on in a few rooms' }, wx: { cond: 'Partly Cloudy', cloud: 0.25, wet: 0, puddle: false, snow: 0, fog: 0 } },
    'Blue Hour Render': { light: { time: 'Blue Hour', sky: 'Twilight Sky', interior: 'on throughout, glowing through the glazing' }, wx: { cond: 'Clear', cloud: 0, wet: 0, puddle: false, snow: 0, fog: 0 } },
    'Night Render': { light: { time: 'Night', sky: 'Clear Sky', interior: 'on throughout, glowing through the glazing' }, wx: { cond: 'Clear', cloud: 0, wet: 0, puddle: false, snow: 0, fog: 0 } },
    'Overcast Render': { light: { time: 'Late Morning', sky: 'Overcast Sky', interior: 'on in a few rooms', sunInt: '' }, wx: { cond: 'Overcast', cloud: 0.9, wet: 0, puddle: false, snow: 0, fog: 0 } },
    'Rainy Render': { light: { time: 'Afternoon', sky: 'Overcast Sky', interior: 'on in a few rooms', sunInt: '' }, wx: { cond: 'Rain', cloud: 0.9, wet: 0.9, puddle: true, snow: 0, fog: 0 } },
    'Winter Render': { light: { time: 'Late Morning', season: 'Winter', sky: 'Overcast Sky', interior: 'on in a few rooms', sunInt: '' }, wx: { cond: 'Snow', cloud: 0.8, snow: 0.6, wet: 0.2, puddle: false, fog: 0 } }
  };

  // ---------- default state ----------
  A.moduleDefaults = function (id) {
    const o = {};
    A.MODULES[id].sections.forEach(s => s.f.forEach(f => { if (f.t !== 'out') o[f.k] = Array.isArray(f.d) ? f.d.slice() : f.d; }));
    return o;
  };
  A.fieldOf = function (mod, key) {
    for (const s of A.MODULES[mod].sections) for (const f of s.f) if (f.k === key) return f;
    return null;
  };
  A.newZone = function (name, family, type, x) {
    return Object.assign({ id: 'z' + Math.random().toString(36).slice(2, 8), name, family, type, color: '', rough: null, metal: null, spec: 0.5, ior: null, trans: null, opacity: 1, normal: 1, bump: 0, disp: 0, sss: 0, coat: 0, aniso: 0, emisCol: '', emis: 0, texScale: 1, texRot: 0, mapping: '', cond: '', note: '', rect: null, fam: {} }, x || {});
  };
  A.libMat = function (family, type, custom) {
    const fam = A.MATERIALS[family];
    let it = fam && fam.items.find(i => i[0] === type);
    if (!it && custom) { const c = custom.find(c => c.family === family && c.name === type); if (c) return c; }
    if (!it) return { name: type || 'unspecified material', hex: '#AAAAAA', rough: 0.5, metal: 0, desc: (type || 'material').toLowerCase(), trans: 0, ior: fam ? fam.ior || 1.5 : 1.5 };
    const x = it[5] || {};
    return { name: it[0], hex: it[1], rough: it[2], metal: it[3], desc: it[4], trans: x.t != null ? x.t : (fam.t && family === 'Glass' ? fam.t : 0), ior: x.ior || fam.ior || 1.5 };
  };
  A.defaultState = function () {
    const st = { v: 1, mode: 'master', platform: 'gemini_edit', project: {}, image: { present: false, kind: A.IMAGE_KINDS[0], name: '' }, analysis: { summary: '', items: [], ran: false }, zones: [], locks: {}, demo: true };
    A.PROJECT_FIELDS.forEach(f => (st.project[f.k] = f.d));
    Object.keys(A.MODULES).forEach(id => (st[id] = A.moduleDefaults(id)));
    Object.assign(st.project, { name: 'Örnek Proje — Öğrenme Merkezi', type: 'Educational Building', func: 'learning center with library and workshops', style: 'contemporary', location: 'Bursa, Türkiye', lat: 40.2, climate: 'Mediterranean', scale: 'Medium (school / mid-rise)', floors: 3, scope: 'Exterior', construction: 'New construction', purpose: 'Academic Jury', presentation: 'Hero exterior image', audience: 'Academic instructors' });
    st.light.facing = 'South';
    st.fid.locks = A.fieldOf('fid', 'locks').o.slice();
    st.fid.neg = A.fieldOf('fid', 'neg').o.slice();
    st.q.targets = ['Photorealism', 'Material Accuracy', 'Natural Lighting', 'Realistic Reflections', 'Accurate Shadows', 'Architectural Photography Quality'];
    st.q.aspect = '3:2'; st.q.res = '2048 px';
    A.applyPreset(st, 'Educational Architecture');
    return st;
  };
  A.applyPreset = function (st, name) {
    const p = A.PRESETS[name] || (st.userPresets || {})[name];
    if (!p) return [];
    const skipped = [];
    const L = st.locks || {};
    if (p.cam) { if (L.cam) skipped.push('cam'); else { st.cam = Object.assign(A.moduleDefaults('cam'), typeof p.cam === 'string' ? A.CAMERA_PROFILES[p.cam] : p.cam, p.camPatch || {}); st.cam.comp = (st.cam.comp || []).slice(); } }
    ['light', 'wx', 'fac', 'env', 'ppl', 'col', 'q'].forEach(m => {
      if (!p[m]) return;
      if (L[m]) return skipped.push(m);
      const keep = m === 'q' ? st.q : (m === 'light' ? { facing: st.light.facing, fixtures: st.light.fixtures } : {});
      st[m] = Object.assign(A.moduleDefaults(m), keep, JSON.parse(JSON.stringify(p[m])));
    });
    if (p.zones) { if (L.mat) skipped.push('mat'); else st.zones = p.zones.map(z => { const o = JSON.parse(JSON.stringify(z)); const n = A.newZone(o.name, o.family, o.type); delete o.name; delete o.family; delete o.type; return Object.assign(n, o); }); }
    return skipped;
  };
})(typeof window !== 'undefined' ? window : globalThis);
