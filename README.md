# Secret Tales PSX Pre-Render Level Generator

Alpha 0.7 main editor with Low-Poly Building Generator Alpha 0.4.

## Main editor: per-mark 3D generation
- Selecting a polygon exposes separate 3D generation, photo texture, gray preview and Blender export actions.
- Three.js loads from explicit CDN module URLs for the iframe/blob runtime.
- Photo texture creation falls back to the uploaded File when the editor image URL is unavailable.
- Perspective floor mapping is optional: if the drawn floor polygon cannot produce a stable four-corner homography, object generation uses a safe image-coordinate fallback.
- Floor texture UVs normalize ground-to-image percentages before sampling the photo crop.
- The model tools panel is reattached after the editor properties panel rerenders.

## Low-Poly Building Generator Alpha 0.4
Open the main editor and click **LOW-POLY GEBÄUDE** in the top toolbar. It opens a separate browser window (Safari may open a tab depending on popup settings).

Standalone page:
`https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/building-lab.html?v=0.4`

### Front image and AI analysis
1. Upload a front-facing building photo.
2. Run the normal silhouette analysis or select a background pixel and adjust tolerance.
3. Optionally click **KI-BAUTEILANALYSE · FRONT + SEITEN**. The first run imports Transformers.js in the browser and downloads the SegFormer ADE20K model (about 28 MB). Subsequent runs use the browser cache.
4. The semantic model includes classes such as building, house, wall, stairs, stairway, step, awning, canopy, windowpane and door. Building/house/wall and visible facade-part masks can refine the front silhouette; stair/awning/window/door classes become geometry candidates. Colored candidate boxes appear over the source photo.
5. The existing pixel heuristics remain as fallback when the semantic model cannot identify a part.

### Multi-view images
- Optional **left**, **right** and **rear** images are accepted separately.
- Each auxiliary image is segmented using border-color sampling, flood fill and largest-component selection, then cropped into an alpha-masked 512×512 texture.
- The semantic AI can also analyze every uploaded auxiliary view.
- The segmented left/right side silhouette suggests physical building depth using the front image's width/height scale. This is only an estimate; use the depth control to correct it.
- Left/right/rear photo textures are applied to corresponding 3D planes with aspect-preserving UV crop coordinates and included in GLB and OBJ/MTL export when supplied.

### Geometry generation
- Volumetric front silhouette extrusion creates front/back caps and side walls.
- Separate front photo texture, foundation plinth and roof/eave pieces.
- Detected stairs create individual tread blocks and side cheeks.
- Detected awnings create a projecting canopy with stripes and support pieces.
- Window/door candidates can create frames and glass geometry.
- Building depth is adjustable from 0.15 to 8 m.

### Export
- OBJ + MTL for Blender with separate material groups for photo façade, left/right/rear image planes, structure, roof, foundation, glass, window frames, stairs and awning.
- GLB with embedded photo textures.
- Front, side and rear textures are 512×512 transparent WebP.
- JSON analysis includes dimensions, contours, roof estimate, opening candidates, stair/awning candidates, semantic AI labels, side-view metadata and generated mesh parts.

## Recognition and geometry limitations
The SegFormer semantic model is trained on the ADE20K label set. It can identify known semantic classes, but it does not infer exact architectural dimensions or hidden surfaces. Stair and awning positions are estimates from semantic masks; heuristics remain as fallback. Side/rear images improve visible surfaces and depth estimates, but this is not full photogrammetry. Inspect the 3D preview and adjust width/depth before export.

## Main editor
`https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/`

First use requires internet access for the editor core ZIP, JSZip, Three.js and the optional Transformers.js model weights.


## Meshy AI Proxy einrichten

Das **PS1 Low-Poly Building Studio** nutzt Meshy Image-to-3D, Model Edit und Retexture. Es benötigt einen sicheren Cloudflare Worker als Proxy, damit der Meshy API-Key niemals im Browser oder in GitHub Pages liegt.

1. Lege bei Meshy einen API-Key an.
2. Erstelle bei Cloudflare einen API-Token mit Berechtigungen zum Verwalten/Deployen von Workers und notiere deine Account-ID.
3. Öffne im GitHub-Repository **Settings → Secrets and variables → Actions** und lege diese vier Repository-Secrets an: `MESHY_API_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` und `STUDIO_ACCESS_CODE` (ein eigenes langes Passwort für den Zugriff auf das Studio).
4. Öffne **Actions → Deploy Meshy API Proxy → Run workflow**.
5. Nach erfolgreichem Deploy lautet die Worker-Adresse normalerweise `https://secret-tales-meshy-proxy.<dein-cloudflare-subdomain>.workers.dev`. Trage diese Adresse im AI Studio unter **API-Verbindung einrichten** ein und teste die Verbindung.

Der Worker akzeptiert nur die GitHub-Pages-Origin dieser Anwendung (plus localhost für lokale Tests). Der Meshy-Key und der Studio-Zugangscode werden als Cloudflare Worker Secrets gespeichert. Sie dürfen nicht in HTML, JavaScript, GitHub-Dateien oder Chat-Nachrichten eingetragen werden. Der Zugangscode wird nur lokal im Browser gespeichert und beim Proxy-Aufruf als Header gesendet.

### Ablauf und Einschränkungen
- Ein einzelnes Gebäudefoto startet Meshy Image-to-3D. Die Geometrie wird untexturiert erzeugt und auf eine niedrige Ziel-Flächenzahl remesht, damit Chat-Formänderungen möglich bleiben.
- Anschließend nutzt Retexture das hochgeladene Originalbild als Front-Referenz. Das fertige GLB wird im Browser mit PS1-ähnlicher, maximal 512 Pixel großer Pixeltextur dargestellt und exportiert.
- Der Chat kann Formänderungen über Meshy Model Edit anfordern. Nach jeder Formänderung wird die Fassade erneut anhand des ursprünglichen Fotos texturiert.
- Textur-/Farbänderungen werden als separate Meshy-Retexture-Aufgabe mit Textanweisung ausgeführt.
- Eine einzelne Aufnahme enthält keine echte Information über die Rückseite. Nicht sichtbare Bauteile werden von der 3D-KI geschätzt. Die Textur ist eine KI-gestützte Rekonstruktion anhand des Fotos, keine garantierte pixelgenaue Projektion.
- Meshy-Aufgaben verbrauchen abhängig von Modell und Operation Credits. Die Meshy-Ausgabe ist ein temporär signierter Download-Link; exportiere dein GLB nach Fertigstellung.

Standalone Studio:
`https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/mesh-ai-studio.html`
