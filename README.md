# Secret Tales PSX Pre-Render Level Generator

Alpha 0.5.1 browser hotfix.

## Recommended workflow
1. Upload the fixed-camera room photo.
2. Run AI segmentation or draw the floor, walls, doors, windows and each visible prop as its own polygon.
3. Select one marking in **02 · MARKIEREN**.
4. Click **3D-OBJEKT GENERIEREN** to create its own editable gray mesh.
5. Click **TEXTUR AUS FOTO GENERIEREN + AUFLEGEN** to crop the selected marking from the room photo, create a transparent mask and apply that image to the model's front surface.
6. Use **KONTUR AUF DEM FOTO NACHMALEN** to add or erase parts of the mask directly over the photograph. Re-generate the texture after editing the mask.
7. Repeat this per marking. Generated objects are used in the combined room build.
8. Build the complete room, inspect it in gray/transparent mode, analyze it and export for Blender.

## Alpha 0.5.1 hotfix
- Individual gray 3D generation no longer requires a texture source; photo texturing is a separate optional step.
- Preview orbit controls are handled internally, so generation no longer fails because the extra OrbitControls module cannot load.
- Failed photo masking keeps the gray 3D proxy and reports the texture error separately.
- Fixed the complete-room export status callback so it does not call an obsolete function.

## Alpha 0.5 additions
- Independent 3D generation for each selected marking.
- Per-mark depth and rotation offset.
- Photo-crop textures with transparent polygon masks.
- Brush/eraser mask refinement directly over the room photo; additive strokes can extend the mask beyond the original polygon.
- Separate model preview with orbit controls.
- Individual Blender ZIP export (OBJ + MTL + PNG + region JSON).
- Combined-room Blender export includes individual image textures and a per-region material reference.
- Kiko's screen position, apparent scale and forward direction use the floor homography when a valid four-corner floor polygon is available. The angle offset control is available for GLB-axis calibration.

## Geometry and camera limitations
A single fixed-camera image does not contain hidden surfaces, exact object depth, or full camera intrinsics. Photo-textured object fronts preserve the marked visible appearance; side faces and depth remain editable 3D proxy geometry based on estimated or user-entered dimensions. The brush refines the image texture mask and can enlarge its visible contour, but it does not infer a physically correct hidden back side.
The automatic Kiko angle/scale is a perspective-aware estimate from the marked floor plane. Calibrate the GLB forward axis with the angle-offset control and inspect the result in the test mode; a single image cannot guarantee an exact camera solve.

## Export and launch
The editor can export one selected object as OBJ/MTL/PNG, or the complete generated room as OBJ/MTL plus textures, analysis JSON, room setup JSON and the original reference image.

https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/

First use requires internet access for the core ZIP, JSZip, Three.js and the SegFormer segmentation model.
