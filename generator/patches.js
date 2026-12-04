// Secret Tales PSX Pre-Render Generator · Alpha 0.3 editor patch
(() => {
  state.pointMode = false;
  state.vertexEditMode = false;
  state.vertexDrag = null;

  const style = document.createElement('style');
  style.textContent = '.editor-extra-tools{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:9px 0}' +
    '.editor-extra-tools .button{min-height:36px;padding:8px 7px;font-size:9px;line-height:1.25}' +
    '.editor-extra-tools .button.active-tool{border-color:var(--green);background:#253321;color:#e3f2cc;box-shadow:inset 0 0 0 1px #809b55}' +
    '.editor-extra-tools .tool-wide{grid-column:1/-1}.editor-extra-tools .button:disabled{opacity:.42;cursor:not-allowed}' +
    '.editor-shortcut-note{grid-column:1/-1;color:#9eaca2;font-size:8px;line-height:1.65;padding:7px 8px;background:#101713;border:1px solid #2e3a32}' +
    '.draft-vertex{fill:#fff;stroke:#9dc65b;stroke-width:2;vector-effect:non-scaling-stroke;pointer-events:none}' +
    '.vertex-handle{fill:#fff;stroke:#1d2b1d;stroke-width:2.5;vector-effect:non-scaling-stroke;cursor:grab;pointer-events:all}' +
    '.vertex-handle:hover{fill:#d7f0ad;stroke:#fff;stroke-width:3.5}.stage.point-mode svg{cursor:crosshair;touch-action:none}' +
    '.stage.vertex-edit-mode .vertex-handle{cursor:grab}@media(max-width:700px){.editor-extra-tools .button{min-height:42px;font-size:9px}}';
  document.head.appendChild(style);

  const tools = document.createElement('div');
  tools.className = 'editor-extra-tools';
  tools.innerHTML = '<button class="button ghost" id="pointDrawToggle" type="button">＋ Punkte setzen</button>' +
    '<button class="button ghost" id="vertexEditToggle" type="button">◇ Eckpunkte bearbeiten</button>' +
    '<button class="button ghost tool-wide" id="finishPointPolygonBtn" type="button" disabled>✓ Polygon abschließen (Enter)</button>' +
    '<button class="button ghost" id="duplicateRegionBtn" type="button">▣ Zone duplizieren</button>' +
    '<button class="button ghost" id="clearPointDraftBtn" type="button" disabled>⌫ Letzten Punkt löschen</button>' +
    '<div class="editor-shortcut-note"><b>EDITOR</b> · P Punkte · F Freihand · V Eckpunkte · Strg/Cmd+Z Rückgängig · Strg/Cmd+D Duplizieren · Enter Polygon schließen · Entf Zone löschen · Esc Auswahl' +
    '<br><b>TEST</b> · W/S vor/zurück · A/D drehen · Shift Rennen · E Untersuchen · F3 Zonen · M Ton</div>';
  $('drawToggle').insertAdjacentElement('afterend', tools);

  const ns = 'http://www.w3.org/2000/svg';
  const handles = document.createElementNS(ns, 'g');
  const draftHandles = document.createElementNS(ns, 'g');
  handles.setAttribute('id', 'vertexHandles');
  draftHandles.setAttribute('id', 'draftVertices');
  svg.insertBefore(handles, draftLine);
  svg.insertBefore(draftHandles, draftLine);

  function syncTools() {
    $('pointDrawToggle').classList.toggle('active-tool', !!state.pointMode);
    $('vertexEditToggle').classList.toggle('active-tool', !!state.vertexEditMode);
    $('pointDrawToggle').textContent = state.pointMode ? '● Punkte setzen aktiv' : '＋ Punkte setzen';
    $('vertexEditToggle').textContent = state.vertexEditMode ? '● Eckpunkte aktiv' : '◇ Eckpunkte bearbeiten';
    $('finishPointPolygonBtn').disabled = !state.pointMode || state.draftPoints.length < 3;
    $('clearPointDraftBtn').disabled = !state.pointMode || !state.draftPoints.length;
    stage.classList.toggle('point-mode', !!state.pointMode);
    stage.classList.toggle('vertex-edit-mode', !!state.vertexEditMode);
    $('modeLabel').textContent = state.pointMode ? 'PUNKTE SETZEN' : state.vertexEditMode ? 'ECKPUNKTE BEARBEITEN' : state.drawMode ? 'FREIHAND ZEICHNEN' : 'AUSWAHL';
  }

  function clearDraft() {
    state.draftPoints = [];
    draftLine.setAttribute('points', '');
    draftHandles.replaceChildren();
    syncTools();
  }

  const baseSetDrawMode = setDrawMode;
  setDrawMode = function(on) {
    state.pointMode = false;
    state.vertexEditMode = false;
    state.vertexDrag = null;
    clearDraft();
    handles.replaceChildren();
    baseSetDrawMode(on);
    syncTools();
  };

  function setTool(mode) {
    state.pointMode = false;
    state.vertexEditMode = false;
    state.vertexDrag = null;
    clearDraft();
    handles.replaceChildren();
    baseSetDrawMode(mode === 'freehand');
    if (mode === 'points') {
      if (!state.imageFile) { setStatus('Bitte zuerst ein Raumfoto laden.'); syncTools(); return; }
      state.pointMode = true;
      setStatus('Klicke nacheinander die Eckpunkte. Enter oder Polygon abschließen speichert die Fläche.');
    } else if (mode === 'vertices') {
      if (!state.selectedId) { setStatus('Bitte zuerst eine Zone auswählen.'); syncTools(); return; }
      state.vertexEditMode = true;
      setStatus('Ziehe die weißen Punkte zum Bearbeiten. Rechtsklick auf einen Punkt entfernt ihn.');
      drawHandles();
    }
    syncTools();
  }

  function updateDraft() {
    draftLine.setAttribute('points', state.draftPoints.map(p => p.x + ',' + p.y).join(' '));
    draftHandles.replaceChildren();
    state.draftPoints.forEach((p, i) => {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', i === 0 ? 6 : 4.5);
      c.setAttribute('class', 'draft-vertex');
      draftHandles.appendChild(c);
    });
    syncTools();
  }

  function finishPolygon() {
    if (!state.pointMode) return;
    if (state.draftPoints.length < 3) { setStatus('Ein Polygon braucht mindestens 3 Punkte.'); return; }
    const type = $('regionType').value;
    const points = state.draftPoints.map(p => ({x:+p.x.toFixed(2), y:+p.y.toFixed(2)}));
    pushUndo();
    const region = {
      id:'zone-' + Date.now() + '-' + Math.floor(Math.random()*999),
      type:type, name:types[type].label + ' ' + (state.regions.length + 1),
      description:defaultDescription[type], points:points,
      walkable:types[type].walkable, collision:types[type].collision,
      collisionHeight:['object','wall','obstacle'].includes(type) ? 1.8 : 0,
      source:'manual-point-polygon', createdAt:new Date().toISOString()
    };
    state.regions.push(region);
    state.selectedId = region.id;
    state.pointMode = false;
    clearDraft();
    renderRegions(); showRegionEditor(); updateExportSummary(); syncTools();
    setStatus(types[type].label + ' markiert · ' + points.length + ' gesetzte Punkte');
  }

  function drawHandles() {
    handles.replaceChildren();
    if (!state.vertexEditMode) return;
    const region = state.regions.find(r => r.id === state.selectedId);
    if (!region) return;
    region.points.forEach((p, i) => {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 7);
      c.setAttribute('class', 'vertex-handle');
      c.dataset.vertexIndex = String(i);
      c.dataset.regionId = region.id;
      handles.appendChild(c);
    });
  }

  const baseRenderRegions = renderRegions;
  renderRegions = function() { baseRenderRegions(); drawHandles(); };

  $('pointDrawToggle').addEventListener('click', () => setTool(state.pointMode ? 'select' : 'points'));
  $('vertexEditToggle').addEventListener('click', () => setTool(state.vertexEditMode ? 'select' : 'vertices'));
  $('finishPointPolygonBtn').addEventListener('click', finishPolygon);
  $('clearPointDraftBtn').addEventListener('click', () => {
    if (!state.pointMode || !state.draftPoints.length) return;
    state.draftPoints.pop(); updateDraft();
    setStatus('Letzter Punkt entfernt · ' + state.draftPoints.length + ' Punkte übrig');
  });
  $('duplicateRegionBtn').addEventListener('click', () => {
    const source = state.regions.find(r => r.id === state.selectedId);
    if (!source) { setStatus('Bitte zuerst eine Zone auswählen.'); return; }
    pushUndo();
    const copy = JSON.parse(JSON.stringify(source));
    copy.id = 'zone-' + Date.now() + '-' + Math.floor(Math.random()*999);
    copy.name = source.name + ' Kopie';
    copy.points = copy.points.map(p => ({x:Math.max(0,Math.min(1000,p.x+18)),y:Math.max(0,Math.min(1000,p.y+18))}));
    copy.createdAt = new Date().toISOString();
    state.regions.push(copy);
    state.selectedId = copy.id;
    renderRegions(); showRegionEditor(); updateExportSummary();
    setStatus('Zone dupliziert · ' + copy.name);
  });

  let lastPointAt = 0;
  svg.addEventListener('pointerdown', event => {
    if (!state.pointMode || !state.imageFile || event.button !== 0) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const now = performance.now();
    const p = pointFromEvent(event);
    const last = state.draftPoints[state.draftPoints.length - 1];
    if (last && Math.hypot(p.x-last.x,p.y-last.y) < 1.2) return;
    if (now-lastPointAt < 280 && last && Math.hypot(p.x-last.x,p.y-last.y) < 4) return;
    lastPointAt = now;
    state.draftPoints.push(p);
    updateDraft();
    setStatus(state.draftPoints.length + ' Punkte gesetzt · Enter zum Abschließen');
  }, true);
  svg.addEventListener('click', event => {
    if (state.pointMode) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
  svg.addEventListener('dblclick', event => {
    if (!state.pointMode) return;
    event.preventDefault(); event.stopImmediatePropagation(); finishPolygon();
  }, true);

  svg.addEventListener('pointerdown', event => {
    const handle = event.target.closest && event.target.closest('.vertex-handle');
    if (!handle || !state.vertexEditMode) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const region = state.regions.find(r => r.id === handle.dataset.regionId);
    const index = Number(handle.dataset.vertexIndex);
    if (!region || !Number.isInteger(index) || !region.points[index]) return;
    pushUndo();
    state.vertexDrag = {regionId:region.id, index:index};
    svg.setPointerCapture(event.pointerId);
  }, true);
  svg.addEventListener('pointermove', event => {
    if (!state.vertexDrag) return;
    const region = state.regions.find(r => r.id === state.vertexDrag.regionId);
    if (!region) return;
    const p = pointFromEvent(event);
    region.points[state.vertexDrag.index] = {x:+p.x.toFixed(2), y:+p.y.toFixed(2)};
    const poly = Array.from(regionsLayer.querySelectorAll('polygon[data-id]')).find(el => el.dataset.id === region.id);
    if (poly) poly.setAttribute('points', region.points.map(v => v.x + ',' + v.y).join(' '));
    if (poly && poly.nextElementSibling) {
      const center = polygonCenter(region.points);
      poly.nextElementSibling.setAttribute('x', center.x);
      poly.nextElementSibling.setAttribute('y', center.y);
    }
    Array.from(handles.children).forEach((el, i) => {
      const q = region.points[i];
      if (q) { el.setAttribute('cx', q.x); el.setAttribute('cy', q.y); }
    });
  }, true);
  function endVertexDrag() {
    if (!state.vertexDrag) return;
    state.vertexDrag = null;
    renderRegions(); showRegionEditor(); updateExportSummary();
    setStatus('Eckpunkt geändert · Zone aktualisiert');
  }
  svg.addEventListener('pointerup', endVertexDrag, true);
  svg.addEventListener('pointercancel', endVertexDrag, true);
  svg.addEventListener('contextmenu', event => {
    const handle = event.target.closest && event.target.closest('.vertex-handle');
    if (!handle || !state.vertexEditMode) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const region = state.regions.find(r => r.id === handle.dataset.regionId);
    const index = Number(handle.dataset.vertexIndex);
    if (!region || region.points.length <= 3) { setStatus('Ein Polygon braucht mindestens 3 Eckpunkte.'); return; }
    pushUndo();
    region.points.splice(index, 1);
    renderRegions(); showRegionEditor(); updateExportSummary();
    setStatus('Eckpunkt entfernt');
  }, true);

  window.addEventListener('keydown', event => {
    if (state.testMode) return;
    if (event.target && event.target.closest && event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    const key = (event.key || '').toLowerCase();
    const mod = event.metaKey || event.ctrlKey;
    if (mod && key === 'z') { event.preventDefault(); $('undoBtn').click(); return; }
    if (mod && key === 'd') { event.preventDefault(); $('duplicateRegionBtn').click(); return; }
    if (key === 'p' && !mod) { event.preventDefault(); setTool(state.pointMode ? 'select' : 'points'); return; }
    if (key === 'f' && !mod) { event.preventDefault(); setTool(state.drawMode ? 'select' : 'freehand'); return; }
    if (key === 'v' && !mod) { event.preventDefault(); setTool(state.vertexEditMode ? 'select' : 'vertices'); return; }
    if (key === 'enter' && state.pointMode) { event.preventDefault(); finishPolygon(); return; }
    if (key === 'backspace' && state.pointMode && state.draftPoints.length) {
      event.preventDefault(); event.stopPropagation();
      state.draftPoints.pop(); updateDraft(); return;
    }
    if (key === 'escape' && (state.pointMode || state.vertexEditMode || state.drawMode)) {
      event.preventDefault(); setDrawMode(false);
    }
  }, true);

  window.addEventListener('keydown', event => {
    if (!state.testMode || (event.target && event.target.closest && event.target.closest('input,textarea,select,[contenteditable="true"]'))) return;
    const key = (event.key || '').toLowerCase();
    if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift','e','f3','m','escape'].includes(key)) event.preventDefault();
  }, true);

  const baseRefreshPlayerSprite = refreshPlayerSprite;
  refreshPlayerSprite = function() {
    baseRefreshPlayerSprite();
    if (state.model) state.model.rotation.y = Math.PI - (Number(state.player.angle) || 0);
  };

  $('drawToggle').addEventListener('click', syncTools);
  syncTools();
})();
// ---------------------------------------------------------------------------
// ALPHA 0.3 WORKFLOW ADDITIONS: X-delete + generated Blender floor plates.
// ---------------------------------------------------------------------------
(() => {
  const panel = document.createElement('section');
  panel.id = 'floorMeshPanel';
  panel.className = 'floor-mesh-panel hidden';
  panel.innerHTML =
    '<div class="section-title">3D-BODENPLATTE · BLENDER</div>' +
    '<p class="hint">Erzeugt aus dem markierten Boden-Polygon eine echte extrudierte 3D-Platte. Das ist ein maßstäblicher Raum-Proxy aus Breite und Tiefe – keine automatische Perspektiv-Rekonstruktion.</p>' +
    '<label class="field-label">Plattenstärke (cm)<input id="floorSlabThickness" type="number" min="1" max="100" step="1" value="12"></label>' +
    '<div class="floor-mesh-preview" id="floorMeshPreview"><div class="floor-mesh-placeholder">Noch keine 3D-Platte generiert</div></div>' +
    '<div class="tool-row"><button class="button primary" id="generateFloorMeshBtn" type="button">⬡ 3D GENERIEREN</button>' +
    '<button class="button ghost" id="toggleFloorMeshModeBtn" type="button" disabled>GRAU SICHTBAR</button></div>' +
    '<button class="button ghost full" id="downloadFloorMeshBtn" type="button" disabled>BLENDER-OBJEKT ZIP EXPORT ↓</button>' +
    '<div class="small-meta" id="floorMeshStatus">Bodenfläche auswählen und 3D generieren.</div>';
  $('regionEditor').insertAdjacentElement('afterend', panel);

  const css = document.createElement('style');
  css.textContent =
    '.floor-mesh-panel{margin:12px 0;padding:12px;border:1px solid #3b4b40;border-radius:10px;background:#151e19}' +
    '.floor-mesh-panel.hidden{display:none!important}.floor-mesh-panel .hint{font-size:10px;line-height:1.55}' +
    '.floor-mesh-preview{height:190px;overflow:hidden;position:relative;border:1px solid #39483e;border-radius:8px;background:#101713;margin:9px 0}' +
    '.floor-mesh-preview canvas{display:block;width:100%;height:100%;touch-action:none}' +
    '.floor-mesh-placeholder{height:100%;display:grid;place-items:center;padding:15px;text-align:center;color:#83948a;font-size:10px;line-height:1.5}' +
    '.floor-mesh-panel .tool-row{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:8px 0}' +
    '.floor-mesh-panel .tool-row .button{font-size:9px;padding:8px 6px;min-height:38px}' +
    '.floor-mesh-panel>.button.full{width:100%;margin-top:4px}.floor-mesh-panel .small-meta{margin-top:8px;font-size:9px;line-height:1.5;color:#9eaca2}' +
    '.floor-mesh-panel input{width:100%;margin-top:5px}' +
    '@media(max-width:700px){.floor-mesh-preview{height:220px}.floor-mesh-panel .tool-row .button{min-height:42px}}';
  document.head.appendChild(css);

  const preview = {
    THREE: null, renderer: null, scene: null, camera: null,
    mesh: null, edges: null, grid: null, solid: false,
    selectedId: null, signature: '', width: 4, depth: 5, raf: 0
  };

  function activeFloor() {
    return state.regions.find(r => r.id === state.selectedId && r.type === 'floor') || null;
  }

  function updateFloorButtons() {
    const generated = !!preview.mesh;
    $('toggleFloorMeshModeBtn').disabled = !generated;
    $('toggleFloorMeshModeBtn').textContent = preview.solid ? 'TRANSPARENT ANZEIGEN' : 'GRAU SICHTBAR';
    $('downloadFloorMeshBtn').disabled = !state.regions.some(r => r.type === 'floor' && r.generatedMesh);
    const count = state.regions.filter(r => r.type === 'floor' && r.generatedMesh).length;
    $('downloadFloorMeshBtn').textContent = count
      ? 'BLENDER-OBJEKT ZIP EXPORT · ' + count + ' PLATTE' + (count === 1 ? '' : 'N') + ' ↓'
      : 'BLENDER-OBJEKT ZIP EXPORT ↓';
  }

  function placeholder(message) {
    const host = $('floorMeshPreview');
    if (!preview.renderer) host.innerHTML = '<div class="floor-mesh-placeholder">' + message + '</div>';
    else if (!preview.mesh) {
      preview.renderer.dispose();
      preview.renderer.domElement.remove();
      preview.renderer = null;
      preview.scene = null; preview.camera = null;
      host.innerHTML = '<div class="floor-mesh-placeholder">' + message + '</div>';
    }
  }

  async function ensureThree() {
    if (preview.THREE) return preview.THREE;
    preview.THREE = await import('three');
    return preview.THREE;
  }

  function fitViewer(width, depth) {
    if (!preview.camera) return;
    const span = Math.max(width, depth, 1);
    preview.camera.position.set(width * 1.05, span * 1.25, depth * 1.45);
    preview.camera.lookAt(0, 0, 0);
    preview.camera.updateProjectionMatrix();
  }

  function initViewer(THREE, width, depth) {
    const host = $('floorMeshPreview');
    if (preview.renderer) return;
    host.innerHTML = '';
    preview.renderer = new THREE.WebGLRenderer({alpha:false, antialias:true});
    preview.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    preview.renderer.setSize(host.clientWidth || 320, host.clientHeight || 190, false);
    preview.renderer.setClearColor(0x101713, 1);
    preview.renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(preview.renderer.domElement);

    preview.scene = new THREE.Scene();
    preview.scene.background = new THREE.Color(0x101713);
    preview.camera = new THREE.PerspectiveCamera(36, (host.clientWidth || 320) / (host.clientHeight || 190), 0.01, 500);
    preview.scene.add(new THREE.HemisphereLight(0xe4f0e5, 0x303a32, 2.0));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(-4, 8, 6);
    preview.scene.add(key);
    const fill = new THREE.DirectionalLight(0xa6c0a1, 0.75);
    fill.position.set(3, 4, -4);
    preview.scene.add(fill);
    preview.grid = new THREE.GridHelper(Math.max(width, depth) * 1.4, 20, 0x58685d, 0x344137);
    preview.grid.position.y = -0.015;
    preview.scene.add(preview.grid);
    fitViewer(width, depth);
    const render = () => {
      if (!preview.renderer || !preview.scene || !preview.camera) { preview.raf = 0; return; }
      preview.renderer.render(preview.scene, preview.camera);
      preview.raf = requestAnimationFrame(render);
    };
    if (!preview.raf) preview.raf = requestAnimationFrame(render);
    window.addEventListener('resize', resizeViewer);
  }

  function resizeViewer() {
    if (!preview.renderer || !preview.camera) return;
    const host = $('floorMeshPreview');
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    preview.renderer.setSize(width, height, false);
    preview.camera.aspect = width / height;
    preview.camera.updateProjectionMatrix();
  }

  function geometryForRegion(THREE, region, roomWidth, roomDepth, thickness) {
    if (!region || !Array.isArray(region.points) || region.points.length < 3) {
      throw new Error('Die Bodenfläche braucht mindestens drei Eckpunkte.');
    }
    const shape = new THREE.Shape();
    region.points.forEach((point, index) => {
      const x = (Number(point.x) / 1000 - 0.5) * roomWidth;
      const z = (Number(point.y) / 1000 - 0.5) * roomDepth;
      const shapeY = -z;
      if (index === 0) shape.moveTo(x, shapeY);
      else shape.lineTo(x, shapeY);
    });
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: thickness, bevelEnabled: false, steps: 1, curveSegments: 1
    });
    geometry.rotateX(-Math.PI / 2);
    geometry.computeVertexNormals();
    return geometry;
  }

  function setPreviewAppearance(solid) {
    preview.solid = !!solid;
    if (preview.mesh && preview.mesh.material) {
      preview.mesh.material.transparent = !preview.solid;
      preview.mesh.material.opacity = preview.solid ? 1 : 0.28;
      preview.mesh.material.needsUpdate = true;
    }
    if (preview.edges && preview.edges.material) {
      preview.edges.material.opacity = preview.solid ? 0.95 : 0.45;
      preview.edges.material.needsUpdate = true;
    }
    const region = activeFloor();
    if (region && region.generatedMesh) region.generatedMesh.displayMode = preview.solid ? 'solid-gray' : 'transparent-gray';
    updateFloorButtons();
  }

  function clearCurrentMesh() {
    if (preview.mesh && preview.scene) {
      preview.scene.remove(preview.mesh);
      preview.mesh.geometry.dispose();
      preview.mesh.material.dispose();
    }
    if (preview.edges && preview.scene) {
      preview.scene.remove(preview.edges);
      preview.edges.geometry.dispose();
      preview.edges.material.dispose();
    }
    preview.mesh = null; preview.edges = null;
    preview.selectedId = null; preview.signature = '';
  }

  async function generateFloorPlate(silent = false) {
    const region = activeFloor();
    if (!region) {
      $('floorMeshStatus').textContent = 'Bitte zuerst eine Bodenfläche auswählen.';
      return;
    }
    try {
      $('generateFloorMeshBtn').disabled = true;
      $('generateFloorMeshBtn').textContent = 'GENERIERE 3D …';
      const THREE = await ensureThree();
      const roomWidth = Math.max(0.1, Number($('roomWidth').value) || 4);
      const roomDepth = Math.max(0.1, Number($('roomDepth').value) || 5);
      const thicknessCm = Math.max(1, Math.min(100, Number($('floorSlabThickness').value) || 12));
      const thickness = thicknessCm / 100;
      const signature = region.id + '|' + JSON.stringify(region.points) + '|' + roomWidth + '|' + roomDepth + '|' + thickness;
      const geometry = geometryForRegion(THREE, region, roomWidth, roomDepth, thickness);

      initViewer(THREE, roomWidth, roomDepth);
      clearCurrentMesh();
      const material = new THREE.MeshStandardMaterial({
        color: 0x858d88, roughness: 0.86, metalness: 0,
        transparent: true, opacity: 0.28, side: THREE.DoubleSide
      });
      preview.mesh = new THREE.Mesh(geometry, material);
      preview.mesh.position.y = 0;
      preview.mesh.name = safeName(region.name) + '_floor_plate';
      preview.scene.add(preview.mesh);
      const edgeGeometry = new THREE.EdgesGeometry(geometry);
      const edgeMaterial = new THREE.LineBasicMaterial({color:0xc2cec5, transparent:true, opacity:0.45});
      preview.edges = new THREE.LineSegments(edgeGeometry, edgeMaterial);
      preview.scene.add(preview.edges);

      if (preview.grid) {
        preview.scene.remove(preview.grid);
        preview.grid.geometry.dispose();
        preview.grid.material.dispose();
      }
      preview.grid = new THREE.GridHelper(Math.max(roomWidth, roomDepth) * 1.4, 20, 0x58685d, 0x344137);
      preview.grid.position.y = -0.015;
      preview.scene.add(preview.grid);
      preview.width = roomWidth; preview.depth = roomDepth;
      preview.selectedId = region.id; preview.signature = signature;
      fitViewer(roomWidth, roomDepth);
      preview.renderer.render(preview.scene, preview.camera);

      region.generatedMesh = {
        type: 'extruded-floor-polygon',
        format: 'Wavefront OBJ',
        thicknessMeters: thickness,
        dimensionsMeters: {width: roomWidth, depth: roomDepth},
        sourcePoints: region.points.map(p => ({x:p.x, y:p.y})),
        displayMode: 'transparent-gray',
        generatedAt: new Date().toISOString(),
        note: 'Maßstäbliche XZ-Bodenplatte aus dem 2D-Polygon; keine inverse Perspektiv-Rekonstruktion.'
      };
      preview.solid = false;
      setPreviewAppearance(false);
      updateFloorButtons();
      $('floorMeshStatus').textContent = '3D-Platte generiert · ' + region.points.length + ' Eckpunkte · ' +
        roomWidth.toFixed(2) + ' × ' + roomDepth.toFixed(2) + ' m · Stärke ' + thicknessCm +
        ' cm · zunächst transparent';
      if (!silent) setStatus('3D-Bodenplatte generiert. Mit „Grau sichtbar“ die feste Vorschau einschalten.');
    } catch (error) {
      console.error(error);
      $('floorMeshStatus').textContent = '3D-Generierung fehlgeschlagen: ' + error.message;
      if (!silent) alert('3D-Platte konnte nicht erstellt werden: ' + error.message);
    } finally {
      $('generateFloorMeshBtn').disabled = false;
      $('generateFloorMeshBtn').textContent = '⬡ 3D GENERIEREN';
    }
  }

  function syncFloorPanel() {
    const region = activeFloor();
    panel.classList.toggle('hidden', !region);
    if (!region) {
      placeholder('Wähle eine Bodenfläche aus, um daraus eine 3D-Platte zu erzeugen.');
      updateFloorButtons();
      return;
    }
    if (!region.generatedMesh) {
      if (preview.selectedId !== region.id) {
        clearCurrentMesh();
        placeholder('Bodenfläche ausgewählt – klicke auf „3D generieren“.');
      }
      $('floorMeshStatus').textContent = 'Bodenfläche ausgewählt. Die 3D-Geometrie wird erst nach Klick auf „3D generieren“ erzeugt.';
      updateFloorButtons();
      return;
    }
    const dims = region.generatedMesh.dimensionsMeters || {};
    const thickness = Number(region.generatedMesh.thicknessMeters) || 0.12;
    $('floorSlabThickness').value = Math.round(thickness * 100);
    const w = Math.max(0.1, Number($('roomWidth').value) || dims.width || 4);
    const d = Math.max(0.1, Number($('roomDepth').value) || dims.depth || 5);
    const sig = region.id + '|' + JSON.stringify(region.points) + '|' + w + '|' + d + '|' + thickness;
    if (preview.signature !== sig) {
      $('floorMeshStatus').textContent = 'Lade gespeicherte 3D-Platte …';
      generateFloorPlate(true);
    }
    updateFloorButtons();
  }

  const baseShowRegionEditorFloor = showRegionEditor;
  showRegionEditor = function() {
    baseShowRegionEditorFloor();
    syncFloorPanel();
  };
  const baseRenderRegionsFloor = renderRegions;
  renderRegions = function() {
    baseRenderRegionsFloor();
    syncFloorPanel();
  };

  $('generateFloorMeshBtn').addEventListener('click', () => generateFloorPlate(false));
  $('toggleFloorMeshModeBtn').addEventListener('click', () => {
    if (!preview.mesh) return;
    setPreviewAppearance(!preview.solid);
    $('floorMeshStatus').textContent = preview.solid
      ? 'Bodenplatte jetzt grau und vollständig sichtbar.'
      : 'Bodenplatte wieder transparent dargestellt.';
  });

  function geometryToObj(THREE, geometry, objectName) {
    const source = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    const pos = source.getAttribute('position');
    const normal = source.getAttribute('normal');
    const lines = ['o ' + objectName, 'usemtl FloorPlate'];
    for (let i = 0; i < pos.count; i++) {
      lines.push('v ' + pos.getX(i).toFixed(6) + ' ' + pos.getY(i).toFixed(6) + ' ' + pos.getZ(i).toFixed(6));
    }
    if (normal) {
      for (let i = 0; i < normal.count; i++) {
        lines.push('vn ' + normal.getX(i).toFixed(6) + ' ' + normal.getY(i).toFixed(6) + ' ' + normal.getZ(i).toFixed(6));
      }
    }
    for (let i = 0; i + 2 < pos.count; i += 3) {
      const a = i + 1, b = i + 2, c = i + 3;
      lines.push(normal ? 'f ' + a + '//' + a + ' ' + b + '//' + b + ' ' + c + '//' + c : 'f ' + a + ' ' + b + ' ' + c);
    }
    source.dispose();
    return lines.join('\n') + '\n';
  }

  async function exportFloorPlatesForBlender() {
    const generated = state.regions.filter(r => r.type === 'floor' && r.generatedMesh);
    if (!generated.length) {
      $('floorMeshStatus').textContent = 'Zuerst mindestens eine Bodenfläche als 3D-Platte generieren.';
      return;
    }
    try {
      const THREE = await ensureThree();
      const zip = new JSZip();
      const folder = zip.folder('Secret-Tales-Floor-Plates');
      const opacity = preview.solid ? 1 : 0.28;
      const material = [
        'newmtl FloorPlate',
        'Ka 0.220000 0.230000 0.220000',
        'Kd 0.550000 0.580000 0.560000',
        'Ks 0.050000 0.050000 0.050000',
        'Ns 16.000000',
        'illum 2',
        'd ' + opacity.toFixed(2),
        ''
      ].join('\n');
      for (const region of generated) {
        const meta = region.generatedMesh;
        const dims = meta.dimensionsMeters || {};
        const roomWidth = Math.max(0.1, Number($('roomWidth').value) || Number(dims.width) || 4);
        const roomDepth = Math.max(0.1, Number($('roomDepth').value) || Number(dims.depth) || 5);
        const thickness = Math.max(0.01, Number(meta.thicknessMeters) || 0.12);
        const geometry = geometryForRegion(THREE, region, roomWidth, roomDepth, thickness);
        const base = safeName(region.name || 'floor-plate');
        folder.file(base + '.obj', 'mtllib ' + base + '.mtl\n' + geometryToObj(THREE, geometry, base) + '\n');
        folder.file(base + '.mtl', material);
        geometry.dispose();
      }
      folder.file('README_BLENDER.txt',
        'SECRET TALES · FLOOR PLATE EXPORT\n\n' +
        'Die OBJ-Dateien enthalten geschlossene, extrudierte Bodenplatten aus den markierten Boden-Polygonen.\n' +
        'Einheit: Meter. X = Raum-Breite, Z = Raum-Tiefe, Y = Plattenstärke.\n' +
        'Material-Deckkraft im Export: ' + Math.round(opacity * 100) + '%.\n' +
        'In Blender: Datei > Importieren > Wavefront (.obj). OBJ und MTL im selben Ordner lassen.\n' +
        'Die Geometrie ist eine maßstäbliche XZ-Projektion aus 2D-Bildkoordinaten, keine automatische inverse Kameraperspektive.\n'
      );
      const blob = await zip.generateAsync({type:'blob', compression:'DEFLATE', compressionOptions:{level:6}});
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url; anchor.download = 'Secret-Tales-Floor-Plates-Blender.zip';
      document.body.appendChild(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      $('floorMeshStatus').textContent = generated.length + ' Bodenplatte(n) als OBJ + MTL exportiert.';
      setStatus('Blender-Floor-Plate-ZIP erstellt.');
    } catch (error) {
      console.error(error);
      $('floorMeshStatus').textContent = 'Blender-Export fehlgeschlagen: ' + error.message;
    }
  }
  $('downloadFloorMeshBtn').addEventListener('click', exportFloorPlatesForBlender);

  window.addEventListener('keydown', event => {
    if (state.testMode || (event.target && event.target.closest && event.target.closest('input,textarea,select,[contenteditable="true"]'))) return;
    if ((event.key || '').toLowerCase() !== 'x') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (state.pointMode && state.draftPoints.length) {
      state.draftPoints.pop();
      draftLine.setAttribute('points', state.draftPoints.map(p => p.x + ',' + p.y).join(' '));
      const drafts = document.getElementById('draftVertices');
      if (drafts) {
        drafts.replaceChildren();
        state.draftPoints.forEach((p, index) => {
          const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', index === 0 ? 6 : 4.5);
          c.setAttribute('class', 'draft-vertex'); drafts.appendChild(c);
        });
      }
      setStatus('Letzter gesetzter Punkt entfernt.');
      return;
    }
    if (!state.selectedId) {
      setStatus('Zum Löschen zuerst eine Markierung auswählen.');
      return;
    }
    $('deleteSelectedBtn').click();
    setStatus('Markierung mit X gelöscht. Mit Rückgängig wiederherstellbar.');
  }, true);

  const shortcutNote = document.querySelector('.editor-shortcut-note');
  if (shortcutNote) shortcutNote.textContent = shortcutNote.textContent.replace('Entf Zone löschen', 'X / Entf Zone löschen');
  $('deleteSelectedBtn').textContent = 'Markierung löschen (X)';
  syncFloorPanel();
})();