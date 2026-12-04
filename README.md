# Secret Tales PSX Pre-Render Level Generator

Alpha 0.4 browser build.

## Workflow
1. Upload a fixed-camera room image.
2. Run AI room segmentation or mark the floor, walls, doors, windows, furniture, stairs, lights and interactable objects manually.
3. Correct every detected polygon and set important object heights in the selected-region editor.
4. Open **KI-Raumerkennung** and choose **Kompletten 3D-Raum erstellen**.
5. Rotate and inspect the combined room blockout, run the room-layout analysis, switch between transparent and solid gray, then export for Blender.

## Alpha 0.4 improvements
- Combined 3D room blockout from all marked areas: floor, walls, doors, windows, furniture/object proxies, stairs, ceiling, lights and interactable points.
- Perspective floor mapping from a four-corner floor polygon.
- Room analysis checks missing zones, the floor mapping, marked object counts and object-height metadata, then gives concrete manual follow-up suggestions.
- Blender export includes Wavefront OBJ + MTL, room-analysis JSON, room setup JSON and the original reference image.
- Test movement is mapped onto the perspective floor plane, so W/S moves in room depth rather than straight image pixels; A/D steering no longer reverses when walking backwards.
- Kiko's viewport is anchored to the feet and depth-scales the complete character panel instead of scaling a model inside a fixed canvas.

## Geometry limitations
This is an editable 3D blockout, not a fully reconstructed photogrammetry model. A single fixed-camera image does not reveal hidden surfaces, exact object depth, or all camera parameters. Furniture depth and unseen sides are approximated from the marked polygon and room dimensions and should be checked in Blender.

## Launch
https://chris-storm-horror-festival.github.io/PRE-RENDER-LEVEL-GENERATOR/

First use requires internet access for the core ZIP, JSZip, Three.js and the SegFormer segmentation model.
