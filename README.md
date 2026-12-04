# Secret Tales PSX Pre-Render Level Generator

Alpha 0.7 main editor with Low-Poly Building Generator Alpha 0.3.

## Main editor: per-mark 3D generation
- Selecting a polygon exposes separate 3D generation, photo texture, gray preview and Blender export actions.
- Three.js loads from explicit CDN module URLs for the iframe/blob runtime.
- Photo texture creation falls back to the uploaded File when the editor image URL is unavailable.
- Perspective floor mapping is optional: if the drawn floor polygon cannot produce a stable four-corner homography, object generation uses a safe image-coordinate fallback.
- Floor texture UVs normalize ground-to-image percentages before sampling the photo crop.
- The model tools panel is reattached after the editor properties panel rerenders.

## Low-Poly Building Generator Alpha 0.3
Open the main editor and click **LOW-POLY GEBÄUDE** in the top toolbar. It opens a separate browser window (Safari may open a tab depending on popup settings).

Standalone page:
`https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/building-lab.html?v=0.3`

### Front image workflow
1. Upload a front-facing building photo.
2. The tool samples the dominant border color and flood-fills the connected background to isolate the largest foreground silhouette. If detection is imperfect, click a background color in the preview and adjust tolerance.
3. The contour is traced and simplified. Roof profile, dark facade components, horizontal lower-facade edges and saturated horizontal bands are inspected for roof, window/door, stair and awning candidates.
4. Click **3D-GEBÄUDE GENERIEREN** to create a volumetric low-poly building body: front/back caps, side walls, separate front photo-texture, foundation plinth, optional roof/eave pieces, heuristic stair blocks, awning canopy/stripes and opening frames/glass.
5. The 3D preview supports orbit and zoom. Width and depth remain editable.

### Extra views / multi-view textures
- Optional **left**, **right** and **rear** images are accepted separately.
- Each auxiliary image is segmented using border-color sampling, flood fill and largest-component selection, then cropped into an alpha-masked 512×512 texture.
- The segmented left/right side silhouette can suggest a physical building depth using the front image's width/height scale. This is an estimate; use the depth control to correct it.
- Left/right/rear photo textures are applied to their corresponding 3D planes and are included in GLB and OBJ/MTL export when supplied.

### Detail recognition limitations
Stair detection currently scores repeated horizontal luminance transitions near the lower part of the front silhouette. Awning detection searches for a wide, saturated horizontal band in the facade. These are image heuristics, not a trained object detector: inspect the detected candidates and switch their generation checkboxes off when a photo produces a false positive. A single front photo cannot reveal exact hidden-side geometry; side/rear photos improve the visible surfaces, but do not guarantee full photogrammetric reconstruction.

### Export
- OBJ + MTL for Blender with separate material groups for photo façade, left/right/rear image planes, structure, roof, foundation, glass, window frames, stairs and awning.
- GLB with embedded photo textures.
- Front, side and rear textures are 512×512 transparent WebP.
- JSON analysis includes dimensions, contour, roof estimate, opening candidates, stair/awning estimates, side-view metadata and generated mesh parts.

## Main editor
`https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/`

First use requires internet access for the editor core ZIP, JSZip, Three.js and the SegFormer segmentation model.
