# Secret Tales PSX Pre-Render Level Generator

Alpha 0.3 browser build — updated December 4, 2026.

The GitHub Pages launcher in `generator/index.html` loads the Alpha 0.2 core package and applies the checked-in Alpha 0.3 editor patch at runtime.

## Alpha 0.3 additions

- Press **X** to delete the selected mark/zone. In point placement mode, X removes the last point. Undo remains available.
- Select a **Bodenfläche** zone to open the 3D floor-plate panel.
- Click **3D GENERIEREN** to build a closed, extruded floor polygon in room-local coordinates.
- The generated plate starts as a transparent gray preview. Click **GRAU SICHTBAR** to switch to solid gray.
- Export generated plates as **Wavefront OBJ + MTL** in a Blender-ready ZIP. The default thickness is 12 cm and can be changed before generation.
- The Blender export includes all floor plates generated in the current project.

## Geometry note

The floor mesh maps the marked 0–1000 image polygon into the room's X/Z dimensions and extrudes it upward along Y. It is a useful scale-based floor proxy for Blender, not an inverse-camera solve or full 3D reconstruction from a single photograph.

## Launch

Open the GitHub Pages site after the Pages deployment finishes:

`https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/`

The first run requires internet access to fetch the core ZIP, JSZip, Three.js and (when used) the SegFormer segmentation model. The checked-in patch is loaded from the Pages site as `patches.js`.
