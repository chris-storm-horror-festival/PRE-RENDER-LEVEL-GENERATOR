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
// ===========================================================================
// ALPHA 0.4 · WHOLE-ROOM BLOCKOUT, PERSPECTIVE WALKING AND SCENE ANALYSIS
// ===========================================================================
(() => {
  const legacyFloorPanel=document.getElementById('floorMeshPanel');
  if(legacyFloorPanel)legacyFloorPanel.style.display='none';

  const css=document.createElement('style');
  css.textContent=
    '#completeRoomBuilder{margin-top:22px;padding-top:18px;border-top:1px solid #344238}' +
    '#completeRoomBuilder .hint{font-size:10px;line-height:1.65}' +
    '#completeRoomBuilder .room-builder-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:10px 0}' +
    '#completeRoomBuilder .room-builder-grid .button{min-height:38px;padding:8px 6px;font-size:9px}' +
    '#completeRoomBuilder .room-builder-grid .wide{grid-column:1/-1}' +
    '#room3DViewport{width:100%;height:280px;background:#101713;border:1px solid #455347;position:relative;overflow:hidden;margin:10px 0}' +
    '#room3DViewport canvas{width:100%!important;height:100%!important;display:block;touch-action:none}' +
    '#room3DViewport .room-view-empty{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:18px;color:#90a196;font-size:10px;line-height:1.7}' +
    '#roomAnalysisResults{padding:10px;background:#111813;border:1px solid #344238;font-size:9px;line-height:1.7;color:#bdc9c0;white-space:normal;overflow-wrap:anywhere;min-height:38px}' +
    '#roomAnalysisResults .analysis-good{color:#abd77a}#roomAnalysisResults .analysis-warn{color:#e2c47c}#roomAnalysisResults .analysis-bad{color:#df9185}' +
    '#completeRoomBuilder .room-builder-status{font-size:9px;line-height:1.6;color:#9eaca2;padding:8px;background:#111813;margin:8px 0}' +
    '#completeRoomBuilder .room-toggle-row{display:flex;align-items:center;gap:8px;font-size:9px;color:#c5d0c8;margin:8px 0}' +
    '#completeRoomBuilder .room-toggle-row input{accent-color:var(--green)}' +
    '.floor-mesh-panel{display:none!important}' +
    '.kiko-marker{transform:translate(-50%,-100%);transform-origin:50% 100%;filter:drop-shadow(0 3px 4px #0005)}' +
    '.kiko-marker:before{content:"";position:absolute;z-index:0;left:25%;right:25%;bottom:0;height:9px;border-radius:50%;background:radial-gradient(ellipse at center,#050605b8 0%,#05060550 55%,transparent 78%);pointer-events:none}' +
    '.kiko-3d{position:relative;z-index:1;height:100%!important}' +
    '.kiko-marker .kiko-tag{position:absolute;left:50%;bottom:-17px;transform:translateX(-50%);z-index:2}' +
    '@media(max-width:700px){#room3DViewport{height:245px}#completeRoomBuilder .room-builder-grid .button{min-height:42px}}';
  document.head.appendChild(css);

  const builder=document.createElement('section');
  builder.id='completeRoomBuilder';
  builder.innerHTML=
    '<div class="section-title">04 · KOMPLETTEN RAUM ALS 3D-SZENE AUFBAUEN</div>' +
    '<p class="hint">Markiere zuerst Boden, Wände, Türen/Fenster und alle Möbel. Danach baut der Generator aus sämtlichen Markierungen einen gemeinsamen 3D-Blockout. Du kannst ihn drehen, prüfen und für Blender exportieren.</p>' +
    '<div class="room-builder-grid">' +
      '<button class="button primary wide" id="buildCompleteRoomBtn" type="button">⬡ KOMPLETTEN 3D-RAUM ERSTELLEN</button>' +
      '<button class="button ghost" id="analyzeCompleteRoomBtn" type="button">✦ RAUMAUFBAU ANALYSIEREN</button>' +
      '<button class="button ghost" id="toggleCompleteRoomSolidBtn" type="button" disabled>GRAU SICHTBAR</button>' +
      '<button class="button ghost wide" id="exportCompleteRoomBtn" type="button" disabled>BLENDER-EXPORT · OBJ + MTL + JSON ↓</button>' +
    '</div>' +
    '<label class="room-toggle-row"><input type="checkbox" id="includeRoomCeiling" checked> Decke erzeugen, wenn sie markiert ist</label>' +
    '<div id="room3DViewport"><div class="room-view-empty">Noch keine 3D-Szene erstellt.<br>Erst alle Raumteile markieren, dann „Kompletten 3D-Raum erstellen“ klicken.</div></div>' +
    '<div class="section-title">RAUMANALYSE</div>' +
    '<div id="roomAnalysisResults">Noch keine Analyse. Die Analyse prüft deine markierten Bereiche, Raummaße, fehlende Bauteile und die Qualität des 3D-Blockouts.</div>' +
    '<div class="room-builder-status" id="completeRoomStatus">Workflow: Foto laden → KI-Erkennung / manuelle Markierungen → Markierungen korrigieren → 3D-Raum erstellen → Analyse → Blender-Export.</div>' +
    '<p class="hint">Ein einzelnes Pre-Render-Foto enthält keine vollständigen Tiefeninformationen. Möbel-Tiefe und verdeckte Rückseiten werden deshalb geschätzt und müssen in Blender kontrolliert werden.</p>';
  $('tab-ai').appendChild(builder);

  const room3D={THREE:null,OrbitControls:null,renderer:null,scene:null,camera:null,controls:null,group:null,generated:false,solid:false,map:null,analysis:null,geometrySignature:''};
  const W=()=>Math.max(.1,Number($('roomWidth').value)||4);
  const D=()=>Math.max(.1,Number($('roomDepth').value)||5);
  const H=()=>Math.max(.1,Number($('roomHeight').value)||2.4);
  const reportStatus=s=>$('completeRoomStatus').textContent=s;
  function getCounts(){
    const c={floor:0,wall:0,object:0,door:0,window:0,ceiling:0,stairs:0,light:0,interactable:0,obstacle:0};
    for(const r of state.regions)if(c[r.type]!==undefined)c[r.type]++;
    return c;
  }
  function solveLinear8(rows){
    const a=rows.map(r=>r.slice());
    for(let col=0;col<8;col++){
      let p=col;for(let r=col+1;r<8;r++)if(Math.abs(a[r][col])>Math.abs(a[p][col]))p=r;
      if(Math.abs(a[p][col])<1e-10)throw new Error('Bodenfläche ist für die Perspektivberechnung zu schmal.');
      [a[col],a[p]]=[a[p],a[col]];
      const d=a[col][col];for(let j=col;j<9;j++)a[col][j]/=d;
      for(let r=0;r<8;r++){if(r===col)continue;const f=a[r][col];for(let j=col;j<9;j++)a[r][j]-=f*a[col][j];}
    }
    return a.map(r=>r[8]);
  }
  function makeHomography(src,dst){
    const rows=[];
    for(let i=0;i<4;i++){
      const x=src[i].x,y=src[i].y,u=dst[i].x,v=dst[i].y;
      rows.push([x,y,1,0,0,0,-u*x,-u*y,u]);
      rows.push([0,0,0,x,y,1,-v*x,-v*y,v]);
    }
    return {h:solveLinear8(rows)};
  }
  function applyH(map,p){
    if(!map)return{x:p.x/10,y:p.y/10};
    const h=map.h,den=h[6]*p.x+h[7]*p.y+1;
    if(Math.abs(den)<1e-9)return{x:p.x/10,y:p.y/10};
    return{x:(h[0]*p.x+h[1]*p.y+h[2])/den,y:(h[3]*p.x+h[4]*p.y+h[5])/den};
  }
  function floorQuad(region){
    const pts=(region?.points||[]).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));
    if(pts.length<4)return null;
    const q=[
      pts.reduce((a,b)=>a.x+a.y<=b.x+b.y?a:b),
      pts.reduce((a,b)=>a.y-a.x<=b.y-b.x?a:b),
      pts.reduce((a,b)=>a.x+a.y>=b.x+b.y?a:b),
      pts.reduce((a,b)=>a.y-a.x>=b.y-b.x?a:b)
    ];
    return new Set(q.map(p=>p.x.toFixed(2)+':'+p.y.toFixed(2))).size===4?q:null;
  }
  function makeFloorMap(){
    const f=state.regions.find(r=>r.type==='floor'&&r.points?.length>=3);
    if(!f)return null;
    const q=floorQuad(f);if(!q)return null;
    const plane=[{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}];
    return {floorId:f.id,toGround:makeHomography(q,plane),toImage:makeHomography(plane,q),quad:q};
  }
  function imageToGround(xPct,yPct,map=room3D.map){return map?applyH(map.toGround,{x:xPct*10,y:yPct*10}):{x:xPct,y:yPct};}
  function groundToImage(x,y,map=room3D.map){if(map){const p=applyH(map.toImage,{x:x,y:y});return{x:p.x/10,y:p.y/10};}return{x:x*10,y:y*10};}
  function imageToWorld(p){
    const g=imageToGround(p.x/10,p.y/10);
    return{x:(g.x/100-.5)*W(),z:(g.y/100-.5)*D()};
  }
  function bottomSegment(points){
    if(!Array.isArray(points)||points.length<2)return null;
    const s=points.slice().sort((a,b)=>b.y-a.y),a=s[0];
    let b=s[1];
    for(const p of s.slice(1))if(Math.hypot(p.x-a.x,p.y-a.y)>Math.hypot(b.x-a.x,b.y-a.y))b=p;
    return[a,b];
  }
  function estimateHeight(r){
    if(Number(r.collisionHeight)>0)return Number(r.collisionHeight);
    if(r.type==='door')return 2.05;
    if(r.type==='window')return 1.0;
    if(r.type==='wall'||r.type==='ceiling')return H();
    if(r.type==='object'){
      const label=(r.name+' '+(r.aiLabel||'')).toLowerCase();
      if(/bookcase|shelf|wardrobe|regal|schrank|refrigerator|kühlschrank/.test(label))return 1.9;
      if(/radiator|heizung/.test(label))return 1.15;
      if(/desk|table|tisch|kommode/.test(label))return .78;
      if(/chair|stuhl/.test(label))return .9;
      return 1.0;
    }
    return .8;
  }
  async function getThree(){
    if(room3D.THREE&&room3D.OrbitControls)return;
    const [THREE,controls]=await Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js'),
      import('https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/controls/OrbitControls.js')
    ]);
    room3D.THREE=THREE;
    room3D.OrbitControls=controls.OrbitControls;
  }
  function materialFor(THREE,type){
    const colors={floor:0x858d87,wall:0x9aa19b,object:0x777f79,door:0x9b9f99,window:0x9ea9a3,ceiling:0x6f7772,stairs:0x888f89,light:0xb8b8a0,interactable:0xb6b6a8,obstacle:0x818982};
    return new THREE.MeshStandardMaterial({color:colors[type]||0x858d87,roughness:.88,metalness:0,transparent:!room3D.solid,opacity:room3D.solid?1:.42,depthWrite:!!room3D.solid,side:THREE.DoubleSide});
  }
  function initViewer(THREE,OrbitControls){
    if(room3D.renderer)return;
    const host=$('room3DViewport');host.innerHTML='';
    room3D.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
    room3D.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    room3D.renderer.setSize(host.clientWidth||360,host.clientHeight||280,false);
    room3D.renderer.setClearColor(0x101713,1);room3D.renderer.outputColorSpace=THREE.SRGBColorSpace;
    host.appendChild(room3D.renderer.domElement);
    room3D.scene=new THREE.Scene();room3D.scene.background=new THREE.Color(0x101713);
    room3D.camera=new THREE.PerspectiveCamera(42,(host.clientWidth||360)/(host.clientHeight||280),.01,300);
    room3D.scene.add(new THREE.HemisphereLight(0xe4eee7,0x353c35,2.1));
    const key=new THREE.DirectionalLight(0xffffff,2.1);key.position.set(-5,9,7);room3D.scene.add(key);
    const fill=new THREE.DirectionalLight(0xb9cbb9,.75);fill.position.set(5,5,-5);room3D.scene.add(fill);
    room3D.controls=new OrbitControls(room3D.camera,room3D.renderer.domElement);
    room3D.controls.enableDamping=true;
    const grid=new THREE.GridHelper(Math.max(W(),D())*1.6,24,0x58685d,0x344137);grid.position.y=-.012;room3D.scene.add(grid);
    const animate=()=>{if(!room3D.renderer)return;requestAnimationFrame(animate);room3D.controls?.update();room3D.renderer.render(room3D.scene,room3D.camera);};
    animate();window.addEventListener('resize',resizeViewer);
  }
  function resizeViewer(){
    if(!room3D.renderer||!room3D.camera)return;
    const host=$('room3DViewport'),w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
    room3D.renderer.setSize(w,h,false);room3D.camera.aspect=w/h;room3D.camera.updateProjectionMatrix();
  }
  function fitViewer(){
    const max=Math.max(W(),D(),H(),2);
    room3D.controls.target.set(0,H()*.42,0);
    room3D.camera.position.set(max*1.25,max,max*1.45);
    room3D.camera.far=max*30;room3D.camera.updateProjectionMatrix();room3D.controls.update();
  }
  function addMesh(THREE,group,region,type,geometry,pos,angle=0){
    const m=new THREE.Mesh(geometry,materialFor(THREE,type));
    m.name=safeName(region?.name||type);m.userData.sourceId=region?.id||'room-shell';m.userData.regionType=type;
    m.position.copy(pos);m.rotation.y=angle;m.castShadow=true;m.receiveShadow=true;group.add(m);return m;
  }
  function polygonShape(THREE,points){
    const shape=new THREE.Shape();
    const world=points.map(imageToWorld);
    if(world.length<3)return null;
    world.forEach((p,i)=>{if(i===0)shape.moveTo(p.x,-p.z);else shape.lineTo(p.x,-p.z);});
    shape.closePath();return shape;
  }
  function addFloor(THREE,group,r){
    const shape=polygonShape(THREE,r.points);if(!shape)return;
    const geo=new THREE.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:false,steps:1,curveSegments:1});geo.rotateX(-Math.PI/2);geo.computeVertexNormals();
    addMesh(THREE,group,r,'floor',geo,new THREE.Vector3(0,0,0));
  }
  function addCeiling(THREE,group,r){
    const shape=polygonShape(THREE,r.points);if(!shape)return;
    const geo=new THREE.ShapeGeometry(shape,1);geo.rotateX(-Math.PI/2);geo.translate(0,H(),0);geo.computeVertexNormals();
    addMesh(THREE,group,r,'ceiling',geo,new THREE.Vector3(0,0,0));
  }
  function addWall(THREE,group,r,type){
    const seg=bottomSegment(r.points);if(!seg)return;
    const a=imageToWorld(seg[0]),b=imageToWorld(seg[1]),dx=b.x-a.x,dz=b.z-a.z;
    const width=Math.max(.12,Math.hypot(dx,dz)),angle=-Math.atan2(dz,dx);
    let height=type==='wall'?Math.min(H(),Math.max(1.5,estimateHeight(r))):estimateHeight(r);
    let bottom=type==='window'?.75:0,thick=type==='wall'?.14:.08;
    if(type==='door')height=Math.min(2.2,Math.max(1.7,height));
    const geo=new THREE.BoxGeometry(width,height,thick);
    addMesh(THREE,group,r,type,geo,new THREE.Vector3((a.x+b.x)/2,bottom+height/2,(a.z+b.z)/2),angle);
  }
  function addObject(THREE,group,r,type){
    const seg=bottomSegment(r.points);if(!seg)return;
    const a=imageToWorld(seg[0]),b=imageToWorld(seg[1]),dx=b.x-a.x,dz=b.z-a.z;
    const width=Math.max(.18,Math.hypot(dx,dz)),height=estimateHeight(r),depth=Math.max(.2,Math.min(1.6,width*.36));
    const angle=-Math.atan2(dz,dx);
    const x=(a.x+b.x)/2-Math.sin(angle)*depth/2,z=(a.z+b.z)/2-Math.cos(angle)*depth/2;
    const geo=new THREE.BoxGeometry(width,height,depth);
    addMesh(THREE,group,r,type,geo,new THREE.Vector3(x,height/2,z),angle);
  }
  function addStairs(THREE,group,r){
    const seg=bottomSegment(r.points);if(!seg)return;
    const a=imageToWorld(seg[0]),b=imageToWorld(seg[1]),dx=b.x-a.x,dz=b.z-a.z;
    const width=Math.max(.4,Math.hypot(dx,dz)),angle=-Math.atan2(dz,dx),steps=6,run=Math.max(.9,Math.min(2.4,D()*.38)),rise=Math.min(.18,H()*.09);
    for(let i=0;i<steps;i++){
      const dep=run/steps,h=rise*(i+1),geo=new THREE.BoxGeometry(width,h,dep);
      const x=(a.x+b.x)/2-Math.sin(angle)*(i+.5)*dep,z=(a.z+b.z)/2-Math.cos(angle)*(i+.5)*dep;
      addMesh(THREE,group,r,'stairs',geo,new THREE.Vector3(x,h/2,z),angle);
    }
  }
  function addPoint(THREE,group,r,type){
    const p={x:r.points.reduce((s,v)=>s+v.x,0)/r.points.length,y:r.points.reduce((s,v)=>s+v.y,0)/r.points.length};
    const world=imageToWorld(p),geo=new THREE.SphereGeometry(type==='light'?.10:.13,10,8);
    addMesh(THREE,group,r,type,geo,new THREE.Vector3(world.x,type==='light'?H()*.86:.18,world.z));
  }
  function clearGroup(){
    if(!room3D.group||!room3D.scene)return;
    room3D.scene.remove(room3D.group);
    room3D.group.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}});
    room3D.group=null;
  }
  function signature(){
    return JSON.stringify({w:W(),d:D(),h:H(),regions:state.regions.map(r=>({id:r.id,type:r.type,points:r.points,height:r.collisionHeight,name:r.name}))});
  }
  async function buildRoom(){
    if(!state.imageFile){reportStatus('Bitte zuerst ein Raumfoto laden.');return;}
    if(!state.regions.length){reportStatus('Noch keine Flächen markiert. Erstelle zuerst Markierungen oder starte die KI-Raumerkennung.');return;}
    const button=$('buildCompleteRoomBtn');button.disabled=true;button.textContent='BAUE 3D-SZENE …';
    try{
      await getThree();const THREE=room3D.THREE,OrbitControls=room3D.OrbitControls;
      room3D.map=makeFloorMap();initViewer(THREE,OrbitControls);clearGroup();
      const group=new THREE.Group();group.name='Secret_Tales_Complete_Room';
      const floors=state.regions.filter(r=>r.type==='floor'&&r.points?.length>=3);
      if(floors.length)floors.forEach(r=>addFloor(THREE,group,r));
      else{
        const s=new THREE.Shape();s.moveTo(-W()/2,-D()/2);s.lineTo(W()/2,-D()/2);s.lineTo(W()/2,D()/2);s.lineTo(-W()/2,D()/2);s.closePath();
        const g=new THREE.ExtrudeGeometry(s,{depth:.07,bevelEnabled:false});g.rotateX(-Math.PI/2);
        addMesh(THREE,group,null,'floor',g,new THREE.Vector3(0,0,0));
      }
      for(const r of state.regions){
        if(!Array.isArray(r.points)||r.points.length<3||r.type==='floor')continue;
        if(r.type==='ceiling'){if($('includeRoomCeiling').checked)addCeiling(THREE,group,r);}
        else if(['wall','door','window'].includes(r.type))addWall(THREE,group,r,r.type);
        else if(['object','obstacle'].includes(r.type))addObject(THREE,group,r,r.type);
        else if(r.type==='stairs')addStairs(THREE,group,r);
        else if(['light','interactable'].includes(r.type))addPoint(THREE,group,r,r.type);
      }
      room3D.group=group;room3D.scene.add(group);room3D.generated=true;room3D.solid=false;room3D.geometrySignature=signature();
      fitViewer();
      $('toggleCompleteRoomSolidBtn').disabled=false;$('toggleCompleteRoomSolidBtn').textContent='GRAU SICHTBAR';
      $('exportCompleteRoomBtn').disabled=false;
      let meshCount=0;group.traverse(o=>{if(o.isMesh)meshCount++;});
      reportStatus('3D-Blockout erstellt · '+state.regions.length+' Markierungen · '+meshCount+' Meshes. Mit Maus/Trackpad drehen und zoomen.');
      runAnalysis(true);
    }catch(error){
      console.error(error);reportStatus('3D-Aufbau fehlgeschlagen: '+error.message);
      $('roomAnalysisResults').innerHTML='<span class="analysis-bad">Fehler:</span> '+escapeHtml(error.message);
    }finally{button.disabled=false;button.textContent='⬡ KOMPLETTEN 3D-RAUM ERSTELLEN';}
  }
  function runAnalysis(fromBuild=false){
    const c=getCounts(),issues=[],suggestions=[],floor=state.regions.find(r=>r.type==='floor'&&r.points?.length>=3),map=makeFloorMap();
    if(!floor){issues.push('Keine Bodenfläche markiert.');suggestions.push('Markiere den gesamten sichtbaren Boden als geschlossenes Polygon.');}
    else if(!map){issues.push('Die Bodenfläche liefert kein eindeutiges perspektivisches Viereck.');suggestions.push('Bearbeite die Bodenfläche möglichst mit vier klaren Perspektivecken.');}
    if(c.wall<2){issues.push('Weniger als zwei Wandflächen markiert.');suggestions.push('Markiere jede sichtbare Wandfläche getrennt, besonders Wandabschnitte mit verschiedenen Winkeln.');}
    if(!c.ceiling)suggestions.push('Optional eine Decke markieren, damit der Raum-Blockout oben geschlossen werden kann.');
    if(!c.object)suggestions.push('Möbel einzeln markieren: Regal, Heizung, Schreibtisch, Stuhl und weitere sichtbare Objekte.');
    const noHeights=state.regions.filter(r=>['object','wall','door','window','obstacle'].includes(r.type)&&!(Number(r.collisionHeight)>0));
    if(noHeights.length)suggestions.push(noHeights.length+' Markierung(en) haben keine explizite Höhe. Ergänze die Höhe im Feld „Kollisionshöhe“.');
    const ai=state.regions.filter(r=>String(r.source||'').includes('ai')).length,manual=state.regions.length-ai;
    const ready=!!floor&&!!map&&c.wall>=2&&c.object>=1;
    const analysis={
      status:ready?'3D-BLOCKOUT BEREIT – MANUELLE PRÜFUNG EMPFOHLEN':'MARKIERUNGEN UNVOLLSTÄNDIG',
      method:'Geometrie- und Markierungsanalyse. KI-Segmentierung stammt aus SegFormer; die Tiefen-/Objektschätzung ist regelbasiert.',
      counts:c,aiDetectedZones:ai,manualZones:manual,
      roomDimensionsMeters:{width:W(),depth:D(),height:H()},
      perspectiveFloorMapping:!!map,floorPerspectiveCorners:map?map.quad:null,
      suggestedObjectHeights:state.regions.filter(r=>r.type==='object').map(r=>({name:r.name,heightMeters:estimateHeight(r),sourceHeight:Number(r.collisionHeight)>0?'user-set':'estimated'})),
      issues,suggestions,
      limitations:'Aus einem einzelnen Pre-Render-Foto lassen sich verdeckte Rückseiten, exakte Tiefe und Kameraintrinsics nicht sicher rekonstruieren. Möbel werden als Proxy-Körper angelegt. Werte bitte in Blender kontrollieren.',
      generatedAt:new Date().toISOString()
    };
    room3D.analysis=analysis;
    const countText=Object.entries(c).filter(([,n])=>n).map(([k,n])=>k+': '+n).join(' · ')||'Noch keine Zonen';
    let html='<b class="'+(ready?'analysis-good':'analysis-warn')+'">'+escapeHtml(analysis.status)+'</b><br>';
    html+='<b>Zonen:</b> '+escapeHtml(countText)+'<br><b>Quelle:</b> '+ai+' KI · '+manual+' manuell<br>';
    html+='<b>Raummaße:</b> '+W().toFixed(2)+' × '+D().toFixed(2)+' × '+H().toFixed(2)+' m<br>';
    html+='<b>Perspektiv-Bodenmapping:</b> '+(map?'<span class="analysis-good">Viereck erkannt</span>':'<span class="analysis-warn">Fallback aktiv</span>');
    if(issues.length)html+='<br><br><span class="analysis-bad"><b>Prüfen:</b></span><br>• '+issues.map(escapeHtml).join('<br>• ');
    if(suggestions.length)html+='<br><br><b>Verbesserungsvorschläge:</b><br>• '+suggestions.map(escapeHtml).join('<br>• ');
    html+='<br><br><span class="analysis-warn">Hinweis:</span> '+escapeHtml(analysis.limitations);
    $('roomAnalysisResults').innerHTML=html;
    if(!fromBuild)reportStatus('Analyse abgeschlossen · '+issues.length+' Prüfpunkte · '+suggestions.length+' Verbesserungsvorschläge.');
    return analysis;
  }
  function setRoomSolid(solid){
    room3D.solid=!!solid;
    if(room3D.group)room3D.group.traverse(o=>{
      if(!o.isMesh)return;
      o.material.transparent=!room3D.solid;o.material.opacity=room3D.solid?1:.42;
      o.material.depthWrite=room3D.solid;o.material.needsUpdate=true;
    });
    $('toggleCompleteRoomSolidBtn').textContent=room3D.solid?'TRANSPARENT':'GRAU SICHTBAR';
  }
  function exportObj(){
    if(!room3D.group)throw new Error('Bitte zuerst den kompletten 3D-Raum erstellen.');
    room3D.group.updateMatrixWorld(true);
    const obj=['mtllib room.mtl'],mtl=new Map();let offset=1;
    room3D.group.traverse(mesh=>{
      if(!mesh.isMesh||!mesh.geometry)return;
      const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      const pos=geo.getAttribute('position'),matName='mat_'+safeName(mesh.userData.regionType||'room');
      const color=mesh.material?.color?mesh.material.color.clone():new room3D.THREE.Color(0x858d87);
      if(!mtl.has(matName))mtl.set(matName,['newmtl '+matName,'Ka 0.18 0.18 0.18','Kd '+color.r.toFixed(4)+' '+color.g.toFixed(4)+' '+color.b.toFixed(4),'Ks 0.04 0.04 0.04','Ns 12.0000','illum 2','d '+(room3D.solid?1:.55).toFixed(3),''].join('\n'));
      obj.push('o '+safeName(mesh.name||'room-part'),'usemtl '+matName);
      for(let i=0;i<pos.count;i++){
        const v=new room3D.THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
        obj.push('v '+v.x.toFixed(6)+' '+v.y.toFixed(6)+' '+v.z.toFixed(6));
      }
      const indices=geo.index?geo.index.array:Array.from({length:pos.count},(_,i)=>i);
      for(let i=0;i+2<indices.length;i+=3)obj.push('f '+(offset+indices[i])+' '+(offset+indices[i+1])+' '+(offset+indices[i+2]));
      offset+=pos.count;geo.dispose();
    });
    return{obj:obj.join('\n')+'\n',mtl:Array.from(mtl.values()).join('\n')+'\n'};
  }
  async function exportCompleteRoom(){
    try{
      const data=exportObj(),zip=new JSZip();
      zip.file('Blender/Secret-Tales-Room.obj',data.obj);
      zip.file('Blender/room.mtl',data.mtl);
      zip.file('Analysis/room-analysis.json',JSON.stringify(room3D.analysis||runAnalysis(true),null,2));
      zip.file('Scene/room-setup.json',JSON.stringify({
        format:'secret-tales-room-blockout',version:'0.4',
        dimensionsMeters:{width:W(),depth:D(),height:H()},perspectiveFloorMapping:!!room3D.map,
        regions:state.regions.map(r=>({...r,generatedMesh:undefined})),
        geometryNote:'OBJ enthält maßstäbliche Blockout-Geometrie. Objekt-Tiefen sind geschätzt und zu prüfen.'
      },null,2));
      if(state.imageFile)zip.file('Reference/'+safeName(state.imageFile.name),await state.imageFile.arrayBuffer());
      zip.file('Blender/IMPORT_README.txt','SECRET TALES · COMPLETE ROOM BLOCKOUT\n\nImportiere Blender/Secret-Tales-Room.obj über Datei > Importieren > Wavefront (.obj). room.mtl muss im selben Ordner liegen.\nEinheit: Meter. Boden, Wände, Türen/Fenster und Möbel-Proxys sind enthalten.\nAnalyse: Analysis/room-analysis.json. Polygone: Scene/room-setup.json.\nEinzelbilder liefern keine vollständige Tiefeninformation; Objekt-Rückseiten und Möbeltiefen sind geschätzt.\n');
      const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:6}});
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Secret-Tales-Complete-Room-Blender.zip';
      document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2500);
      reportStatus('Komplette Szene exportiert · OBJ + MTL + Analyse + Referenzfoto.');
    }catch(error){console.error(error);reportStatus('Export fehlgeschlagen: '+error.message);}
  }

  isPlayerPositionValid=function(x,y){
    if(!room3D.map)room3D.map=makeFloorMap();
    const img=groundToImage(x,y);
    if(!Number.isFinite(img.x)||!Number.isFinite(img.y)||x<1||x>99||y<1||y>99||img.x<0||img.x>100||img.y<0||img.y>100)return false;
    const p={x:img.x*10,y:img.y*10};
    const floors=state.regions.filter(r=>r.walkable===true||r.type==='floor'||r.type==='stairs');
    const blockers=state.regions.filter(r=>r.collision===true||['wall','object','obstacle','door','window'].includes(r.type));
    if(floors.length&&!floors.some(r=>pointInsidePolygon(p,r.points)))return false;
    if(blockers.some(r=>pointInsidePolygon(p,r.points)))return false;
    return true;
  };
  findPlayableSpawn=function(){
    room3D.map=makeFloorMap();
    const start=imageToGround(Number(state.kiko.x)||50,Number(state.kiko.y)||72);
    if(isPlayerPositionValid(start.x,start.y))return{x:start.x,y:start.y};
    for(let radius=0;radius<=60;radius+=2.5){
      for(let y=Math.max(2,start.y-radius);y<=Math.min(98,start.y+radius);y+=2.5){
        for(let x=Math.max(2,start.x-radius);x<=Math.min(98,start.x+radius);x+=2.5){
          if(isPlayerPositionValid(x,y))return{x,y};
        }
      }
    }
    return{x:50,y:80};
  };
  function fitCharacterCamera(){
    if(!state.model||!threeCamera)return;
    const height=Math.max(.5,(state.model.userData.baseHeight||1.8)*(state.model.scale?.y||1));
    const fov=(threeCamera.fov||32)*Math.PI/180;
    const distance=height/(2*Math.tan(fov/2))*1.34;
    threeCamera.position.set(0,height*.70,distance);
    threeCamera.lookAt(0,height*.49,0);
    threeCamera.near=.01;threeCamera.far=Math.max(50,distance*12);threeCamera.updateProjectionMatrix();
  }
  const oldResizeKiko=resizeKiko;
  resizeKiko=function(){oldResizeKiko();fitCharacterCamera();};
  const oldSetKikoScale=setKikoScale;
  setKikoScale=function(){oldSetKikoScale();fitCharacterCamera();};
  refreshPlayerSprite=function(){
    const img=groundToImage(state.player.x,state.player.y);
    state.kiko.x=Math.max(0,Math.min(100,img.x));state.kiko.y=Math.max(0,Math.min(100,img.y));
    kikoMarker.style.left=state.kiko.x+'%';kikoMarker.style.top=state.kiko.y+'%';
    $('kikoX').value=Math.round(state.kiko.x);$('kikoY').value=Math.round(state.kiko.y);
    const depth=Math.max(0,Math.min(1,(state.player.y-5)/90)),scale=.64+depth*.58;
    kikoMarker.style.transform='translate(-50%,-100%) scale('+scale.toFixed(3)+')';
    kikoMarker.style.zIndex=String(20+Math.round(state.player.y));
    if(state.model)state.model.rotation.y=Math.PI-(Number(state.player.angle)||0);
  };
  testLoop=function(now){
    if(!state.testMode){testRaf=0;return;}
    const dt=Math.min(.05,Math.max(0,(now-testLastTime)/1000));testLastTime=now;
    const k=state.testKeys,turn=(k.right?1:0)-(k.left?1:0),throttle=(k.up?1:0)-(k.down?1:0),running=!!k.run&&throttle>0;
    if(turn!==0){
      const turnRate=throttle===0?2.0:(running?1.05:1.25);
      state.player.angle=(Number(state.player.angle)||0)+turn*turnRate*dt;
      state.player.angle=((state.player.angle%(Math.PI*2))+(Math.PI*2))%(Math.PI*2);
    }
    let moved=false;
    if(throttle!==0){
      const speed=throttle>0?(running?2.25:1.35):.92,yaw=Number(state.player.angle)||0;
      const dx=Math.sin(yaw)*speed*dt/W()*100,dy=-Math.cos(yaw)*speed*dt/D()*100;
      const ox=state.player.x,oy=state.player.y,nx=ox+dx*throttle,ny=oy+dy*throttle;
      if(isPlayerPositionValid(nx,ny)){state.player.x=nx;state.player.y=ny;}
      else if(isPlayerPositionValid(nx,oy))state.player.x=nx;
      else if(isPlayerPositionValid(ox,ny))state.player.y=ny;
      moved=Math.hypot(state.player.x-ox,state.player.y-oy)>.001;
    }
    refreshPlayerSprite();
    if(moved){
      setPlayerAnimation(running?'run':'walk');stepAccumulator+=dt;
      if(stepAccumulator>(running?.30:.50)){
        playDemoSound(Math.random()>.5?'woodHard':'woodSoft',running?.32:.22);stepAccumulator=0;
      }
    }else{setPlayerAnimation('idle');stepAccumulator=0;}
    testRaf=requestAnimationFrame(testLoop);
  };

  $('buildCompleteRoomBtn').addEventListener('click',buildRoom);
  $('analyzeCompleteRoomBtn').addEventListener('click',()=>runAnalysis(false));
  $('toggleCompleteRoomSolidBtn').addEventListener('click',()=>setRoomSolid(!room3D.solid));
  $('exportCompleteRoomBtn').addEventListener('click',exportCompleteRoom);
  const previousRenderRegions=renderRegions;
  renderRegions=function(){
    previousRenderRegions();
    if(room3D.generated&&signature()!==room3D.geometrySignature)reportStatus('Markierungen geändert · bitte 3D-Szene neu erstellen.');
  };
  ['roomWidth','roomDepth','roomHeight'].forEach(id=>$(id).addEventListener('change',()=>{if(room3D.generated)reportStatus('Raummaße geändert · 3D-Szene neu erstellen.');}));
  $('imageInput').addEventListener('change',()=>{room3D.map=null;reportStatus('Neues Bild geladen · Markierungen prüfen und 3D-Szene neu erstellen.');});
  // Public bridge for the separately versioned Alpha 0.5 editor tools.
  window.secretTalesRoomAPI={
    get room3D(){return room3D;},
    W,D,H,makeFloorMap,imageToWorld,groundToImage,polygonShape,runAnalysis,
    get addFloor(){return addFloor;},set addFloor(fn){addFloor=fn;},
    get addWall(){return addWall;},set addWall(fn){addWall=fn;},
    get addObject(){return addObject;},set addObject(fn){addObject=fn;},
    get addCeiling(){return addCeiling;},set addCeiling(fn){addCeiling=fn;},
    get addStairs(){return addStairs;},set addStairs(fn){addStairs=fn;},
    get addPoint(){return addPoint;},set addPoint(fn){addPoint=fn;}
  };
  runAnalysis(false);
})();
// Alpha 0.4: return the reference marker to neutral size when leaving play mode.
const previousSetTestModeAlpha04=setTestMode;
setTestMode=function(on){
  previousSetTestModeAlpha04(on);
  if(!on)kikoMarker.style.transform='translate(-50%,-100%)';
};
