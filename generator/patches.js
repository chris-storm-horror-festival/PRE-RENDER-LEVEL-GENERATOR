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