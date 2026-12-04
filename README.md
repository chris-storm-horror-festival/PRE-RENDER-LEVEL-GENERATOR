# Secret Tales PSX Pre-Render Level Generator

Alpha 0.7 main editor with a separate Low-Poly Building Generator Alpha 0.2.

## Main editor: per-mark 3D generation
- Selecting a polygon exposes separate 3D generation, photo texture, gray preview and Blender export actions.
- Three.js is loaded from explicit CDN module URLs, avoiding bare-specifier resolution failures in the editor's iframe/blob runtime.
- Photo texture creation falls back to the uploaded File when the editor image URL is unavailable.
- Perspective floor mapping is optional: if the drawn floor polygon cannot produce a stable four-corner homography, object generation falls back to safe image coordinates instead of aborting.
- Floor texture UVs normalize the ground-to-image percentages before sampling the photo crop.

## Low-Poly Building Generator
Open the main editor and click **LOW-POLY GEBÄUDE** in the top toolbar. It opens a separate browser window (Safari may open a tab depending on popup settings).

Standalone page:
`https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/building-lab.html`

### Workflow
1. Upload a front-facing building photo.
2. The tool samples the dominant border color and flood-fills the connected background to isolate the largest foreground silhouette. If detection is imperfect, click a background color in the preview and adjust tolerance.
3. The contour is traced and simplified. A roof-profile heuristic and a dark connected-component pass estimate roof type and possible window/door openings.
4. Click **3D-GEBÄUDE GENERIEREN** to create a volumetric facade body by extrusion, not a flat plane: solid front/back caps and side walls, separate front photo-texture, foundation plinth, optional roof/eave pieces and heuristic opening frames/glass.
5. Increase the building depth (0.15–6 m), adjust its width, rotate/zoom the view, and switch between gray structure and textured façade.
6. Export.

### Exports
- OBJ + MTL for Blender with separate material groups for photo façade, structure, roof, foundation, glass and window frames.
- GLB with embedded photo texture.
- 128 × 128 transparent WebP texture.
- JSON analysis containing dimensions, contour, roof estimate, opening candidates and generated mesh parts.

## Geometry limitations
This is a 2.5D reconstruction from one front image. The visible outer form is extruded into a solid low-poly building volume, and front-visible texture is preserved. Side/back architecture and window/door detections are heuristic; unseen structures and exact depth cannot be recovered from a single photograph. The depth slider is therefore a manual estimate rather than measured geometry.

## Main editor
`https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/`

First use requires internet access for the editor core ZIP, JSZip, Three.js and the SegFormer segmentation model.
