# Secret Tales PSX Pre-Render Level Generator

Alpha 0.6 editor with a separate Low-Poly Building Generator.

## Low-Poly Building Generator
Open the main editor and click **LOW-POLY GEBÄUDE** in the top toolbar. It opens a separate page at `building-lab.html`.

1. Upload a front-facing building photo.
2. The tool samples the dominant border color and flood-fills the connected background to isolate the largest foreground silhouette. If automatic detection is imperfect, click a background color in the preview and adjust tolerance.
3. Click **3D-GEBÄUDE GENERIEREN**. The contour is traced and simplified, then extruded as a shallow facade mesh with the cropped photo applied to the front surface.
4. Adjust building width and shallow depth, rotate/zoom the 3D preview, and export.

Exports include:
- OBJ + MTL for Blender
- GLB with the texture embedded
- 128 × 128 transparent WebP building texture
- JSON analysis with contour and dimensions

The model is deliberately 2.5D: the visible front silhouette is reconstructed, with a small extrusion for thickness. It does not infer a full building plan, hidden sides, roof depth or true 3D structure from one photo. For best results, use a nearly straight front image against a relatively uniform sky/background.

## Main editor
https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/

First use requires internet access for the editor core ZIP, JSZip, Three.js and the SegFormer segmentation model.
