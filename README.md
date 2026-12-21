# PSX 1 Assets Generator (by Kristijan.s)

V2 tool suite for PSX-style buildings, roads, textures and pre-render level assets.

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


## ChatGPT-Gebäudegenerator über OpenAI

Das **ChatGPT PS1 Building Studio** nutzt die OpenAI Responses API mit GPT-6.2 Sol. Der API-Key wird ausschließlich als geschützte Railway-Variable gespeichert; er wird weder in den Browser noch in GitHub Pages eingebaut.

### Railway-Backend
- Projekt: `Secret Tales Meshy AI` (bestehendes Railway-Projekt)
- Service: `secret-tales-ai-backend`
- Öffentliche Proxy-Adresse: `https://secret-tales-ai.up.railway.app`
- Healthcheck: `/health`
- API-Key-Test: `/verify-key`
- Erwarteter Browser-Origin: `https://chris-storm-horror-festival.github.io`

Vor dem ersten GPT-Aufruf muss im Railway-Service die Variable `OPENAI_API_KEY` mit einem API-Key aus dem OpenAI Platform-Projekt gesetzt werden. `STUDIO_ACCESS_CODE` und `ALLOWED_ORIGIN` bleiben als Railway-Variablen hinterlegt. Der Studio-Zugangscode wird im Bereich **OpenAI-Verbindung** eingegeben. Die Railway-URL ist bereits vorausgefüllt.

### API-Routen
- `GET /health` – Proxy-Status und Vorhandensein des API-Keys
- `GET /verify-key` – prüft die OpenAI-Authentifizierung über den Modellkatalog
- `POST /analyze` – sendet das Foto an GPT-6.2 Sol und erhält eine strukturierte Gebäudespezifikation
- `POST /edit` – sendet Nutzeranweisung, Originalfoto und die aktuelle Gebäudespezifikation an GPT und erhält eine aktualisierte Spezifikation

### Ablauf und technische Grenzen
- GPT analysiert das hochgeladene Gebäudefoto und schätzt Gebäudetyp, Frontbreite, Wandhöhe, Tiefe, Dachform, Geschosse, Fenster, Türen, Vordächer, Balkone und weitere sichtbare Bauteile.
- Die Web-App setzt diese Angaben in echte, bearbeitbare Three.js-Geometrie um. Die Frontansicht nutzt das Originalfoto als pixelige Textur; Seiten, Rückseite und Volumen werden aus den erkannten Maßen aufgebaut.
- Änderungen erfolgen per natürlicher Sprache. Die aktuelle Gebäudespezifikation und das Foto werden mit der Anweisung erneut an GPT übergeben; anschließend baut der Viewer das Modell neu auf.
- Das Modell kann als GLB exportiert werden. Die Gebäudespezifikation kann zusätzlich als JSON exportiert werden.
- Ein einzelnes Foto enthält keine echten Informationen über Rückseite und exakte Maße. Die KI erzeugt daher eine plausible Rekonstruktion, keine millimetergenaue Photogrammetrie.
- Die OpenAI API wird separat vom ChatGPT-Abo abgerechnet. Der OpenAI API-Key muss aus einem OpenAI Platform-Projekt stammen.

Standalone Studio:
`https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/chatgpt-building-studio.html`

## PSX 1 Assets Generator V2 Hub

Die zentrale GitHub-Pages-Startseite bündelt die Studios unter einem gemeinsamen PSX-Layout:

Hub: https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/

- **Low Building Studio** – Frontkontur als Master-Geometrie mit triangulierter Außenhülle. Rückseite und Seitenfotos werden als Texturmaterialien zugeordnet; Texturauflösung und Rekonstruktionsqualität sind separat wählbar. Enthält GLB-/JSON- und Textur-ZIP-Export. Keine KI-Verbindung erforderlich.
- **Road Generator V2** – separates, integriertes Tool für OSM-Straßenimport, 3D-Fahrbahnen, Terrain-, Wald- und Gebäude-Beta-Werkzeuge sowie OBJ-/JSON-/PNG-Export. Die optionale KI-Straßenerkennung benötigt einen eigenen HTTPS-Endpunkt. App: https://chris-storm-horror-festival.github.io/Psx-Generation-/
- **Low-Poly Building Lab** – der umfangreichere Multi-View-Gebäudegenerator mit Silhouetten- und optionaler Bauteilanalyse.
- **ChatGPT Building Studio** – KI-gestützte Fotoanalyse und Bearbeitung per Chat. Der gehostete Cloud-Modus benötigt weiterhin einen gültigen OpenAI-Platform-API-Key.
- **PSX Pre-Render Level Editor** – der Haupteditor für Szenen, 3D-Einzelobjekte, Texturen und Pre-Render-Arbeiten. Er ist über das Hub-Menü erreichbar.

### Lokaler ChatGPT-Kontomodus auf dem Mac

Zusätzlich gibt es `START-SECRET-TALES-MAC.command` und `local-chatgpt-bridge/server.mjs`. Dieser lokale Ablauf verwendet die Codex-CLI-Anmeldung mit einem ChatGPT-Konto, statt einen Platform-API-Key in Railway abzulegen. Er startet das Studio lokal auf `127.0.0.1:43171`. Das lokale Terminalfenster muss während der Nutzung geöffnet bleiben. Diese Anmeldung wird nicht an eine öffentliche GitHub-Pages-Seite weitergereicht.

## Fahrzeug-Generator · Universal Asset Studio V39

Die Kachel **Auto erstellen** öffnet den Fahrzeugmodus im [Universal Asset Studio](https://chris-storm-horror-festival.github.io/Dead-Samurei/public/low-building-studio.html?v=39&mode=car). Der Quellcode des verlinkten Studios liegt in `Dead-Samurei/public/low-building-studio.html`.

1. Tippe unter **Beispiel starten** auf Limousine, Coupé, Kompakt oder Lieferwagen. Die Beispiele verwenden dieselbe Bildverarbeitung wie eigene Fotos. **Zurücksetzen** entfernt Bilder und Modell.
2. Für ein eigenes Auto die Richtung der Front wählen und über **Seitenfoto wählen & bauen** ein möglichst gerades Foto mit transparentem oder einfarbigem Hintergrund laden. Das Studio erstellt das Modell sofort. Bei **Links** zeigt die Front nach rechts, bei **Rechts** nach links. Über **Spiegeln** lässt sich die Richtung wechseln.
3. Bei Bedarf Front, Heck, Dach und Boden ergänzen. Eigene Fotos haben Vorrang vor den optionalen PSX-Texturen für fehlende Front und Heck. **Form erkennen & 3D generieren** startet die Berechnung.
4. Die Raderkennung schätzt Achsen und Radius aus den sichtbaren Reifenkontakten. **Felgen aus Seitenfoto** übernimmt die Felgen aus dem Bild. Bei unklaren Radpositionen verwendet das Studio zunächst Standardfelgen.
5. Über **Räder im Foto ausrichten** unter dem Modell die Kreise auf die Radmitten ziehen oder die Achsen einzeln einstellen. Der Radius gilt für alle vier Räder. **Übernehmen** aktualisiert das Modell, **Automatik** startet die Erkennung erneut. Mit **Abbrechen** bleiben die bisherigen Werte erhalten.
6. **GLB exportieren** speichert das Modell mit eingebetteten Texturen und optional vier getrennten Radgruppen. Gleiche Eckpunkte der Karosserie werden beim Export gemeinsam genutzt. JSON enthält das bearbeitbare Projekt samt Radkorrekturen.

Die Fahrzeuglänge bestimmt den Maßstab. Die Höhe wird aus der Seite und die Breite aus Front oder Heck abgeleitet. Ohne Front oder Heck bleibt die eingestellte Breite erhalten. Fehlende Ansichten und exakte Abmessungen lassen sich aus einem einzelnen Bild nur annähern.
