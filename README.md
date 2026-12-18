# ArchViz Master Studio

**An open-source control studio for AI architectural visualization.**
Upload a view of your BIM model (ArchiCAD, Revit, SketchUp…), set camera, sun, materials, facade and environment, and the studio writes a geometry-preserving master prompt for AI image models such as Gemini or ChatGPT.

> 🇹🇷 Mimari görselleştirme için açık kaynak kontrol stüdyosu. Model görselini yükle, kamera / güneş / malzeme / cephe / çevre ayarlarını yap; uygulama çelişkileri denetler ve binanın geometrisini koruyan İngilizce master prompt üretir. Arayüz Türkçe, teknik terimler İngilizce.

## The problem it solves

AI image models love to "improve" buildings: they add floors, move windows, straighten curves and invent facades. For an architect that makes the render useless. ArchViz Master Studio treats the **model's geometry as locked** and builds every prompt around that rule.

## Features

- **Geometry lock** – camera, floor count, openings and massing are locked to the reference image; the prompt forbids redesign.
- **Material zones** – mark regions on the image and assign PBR materials (glass, aluminium, composite panel, concrete, wood…).
- **Camera & light** – focal length, eye level, time of day, sun direction, weather and season.
- **Conflict checker** – every setting is audited; contradictions are flagged as PASS / WARNING / CONFLICT before you render.
- **Review agent** – compares a delivered render against the reference and writes a correction prompt (needs an AI runtime, see below).
- **Variations** – generate time-of-day / season / material variants from one setup.
- **Render Hattı (render pipeline)** – queue Blender render jobs (atmosphere, camera, resolution) and review delivered renders in a gallery.
- **Engine reference sheet** – the matching manual values for Blender Cycles / Eevee, V-Ray, Corona, Unreal.
- **Turkish UI** with English technical terms, plus quick presets that set related options automatically.

## Run it

No build step, no dependencies.

```bash
git clone https://github.com/<your-username>/archviz-master-studio.git
cd archviz-master-studio
python3 -m http.server 8000
# open http://localhost:8000
```

Or just open `index.html` in a modern browser.

All prompt building, presets and conflict checks run locally in the browser. The AI image analysis and review-agent features call an AI runtime when one is available (it was built as a Claude artifact); without one, those buttons are disabled and everything else works.

## Files

| File | What it does |
|---|---|
| `index.html` | Layout and styles |
| `app.js` | UI, state, projects and versions |
| `data.js` | Settings schema and presets |
| `engine.js` | Prompt engine, conflict checker, engine reference sheet |
| `agent.js` | Image analysis and render review agent |
| `renderhatti.js` | Render pipeline (job queue + gallery) |
| `tr.js` | Turkish interface strings |

## Roadmap

- Direct Gemini API key option inside the app
- ArchiCAD / Revit view export helper
- English UI toggle
- Shared material and preset library

## Contributing

Architecture students, visualization artists and developers are welcome. Open an issue with a render that went wrong (reference + result) — those cases are what improve the geometry lock. Pull requests for presets, materials and translations are especially welcome.

## Author

Ahmet Eren Ayten — architecture student, Bursa Technical University, with a background in aluminium joinery and glass curtain wall facades.

## License

MIT — see [LICENSE](LICENSE).
