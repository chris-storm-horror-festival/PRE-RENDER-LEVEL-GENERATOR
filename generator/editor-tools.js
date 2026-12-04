// Alpha 0.5 — individual textured objects, editable photo masks, and perspective Kiko alignment.
(() => {
  const engine=window.secretTalesRoomAPI;
  if(!engine)throw new Error('Secret Tales room-builder API is not available.');
  const room3D=engine.room3D,W=engine.W,D=engine.D,H=engine.H;
  const makeFloorMap=engine.makeFloorMap,imageToWorld=engine.imageToWorld,groundToImage=engine.groundToImage,polygonShape=engine.polygonShape;
  const setRoomMessage=message=>{const el=$('completeRoomStatus');if(el)el.textContent=message;setStatus(message);};
  const css=document.createElement('style');
  css.textContent=
    '#regionModelTools{margin-top:12px;padding:12px;background:#111813;border:1px solid #405044}' +
    '#regionModelTools .model-buttons{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:9px 0}' +
    '#regionModelTools .model-buttons .button{min-height:38px;padding:8px 6px;font-size:9px}' +
    '#regionModelTools .wide{grid-column:1/-1}' +
    '#regionObjectViewport{height:195px;background:#0b100d;border:1px solid #354239;margin:9px 0;position:relative}' +
    '#regionObjectViewport canvas{width:100%!important;height:100%!important;display:block;touch-action:none}' +
    '#regionObjectViewport .preview-empty{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:12px;color:#85948a;font-size:9px;line-height:1.6}' +
    '#regionModelTools .model-status{font-size:9px;color:#aab8ad;line-height:1.6;padding:7px;background:#0c120e;margin-top:8px}' +
    '#regionModelTools .mask-controls{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}' +
    '#regionModelTools .mask-controls label{font-size:9px;color:#b9c7bd}' +
    '#regionModelTools input[type=range],#regionModelTools select{width:100%;margin-top:5px}' +
    '#regionModelTools .mask-hint{font-size:8px;line-height:1.55;color:#8f9e93;margin:6px 0}' +
    '#regionMaskPaintCanvas{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;touch-action:none}' +
    '#regionMaskPaintCanvas.active{pointer-events:auto;cursor:crosshair}' +
    '#tab-scene .kiko-angle-control{margin:8px 0;padding:8px;background:#111813;border:1px solid #334238}' +
    '#tab-scene .kiko-angle-control label{font-size:9px;color:#b9c7bd;display:block}' +
    '#tab-scene .kiko-angle-control input{width:100%;margin-top:5px}' +
    '@media(max-width:700px){#regionObjectViewport{height:220px}#regionModelTools .model-buttons .button{min-height:42px}}';
  document.head.appendChild(css);

  const modelPanel=document.createElement('div');
  modelPanel.id='regionModelTools';
  modelPanel.innerHTML=
    '<div class="section-title">3D-EINZELOBJEKT · FOTO-TEXTUR</div>' +
    '<p class="hint">Jede Markierung wird separat als eigenes Mesh erzeugt. Die Textur stammt aus genau diesem Ausschnitt des Raumfotos. Vorderseite = Originalfoto, Seiten und Tiefe = 3D-Proxy-Geometrie.</p>' +
    '<div class="model-buttons">' +
      '<button class="button primary wide" id="generateSelectedRegion3D" type="button">⬡ 3D-OBJEKT GENERIEREN</button>' +
      '<button class="button ghost wide" id="generateSelectedRegionTexture" type="button">▧ TEXTUR AUS FOTO GENERIEREN + AUFLEGEN</button>' +
      '<button class="button ghost" id="toggleSelectedRegionSolid" type="button" disabled>GRAU SICHTBAR</button>' +
      '<button class="button ghost" id="exportSelectedRegion3D" type="button" disabled>OBJEKT EXPORT ↓</button>' +
    '</div>' +
    '<div class="field-grid">' +
      '<label class="field-label">Objekttiefe (m)<input id="regionModelDepth" type="number" min="0.02" max="10" step="0.05" value="0.35"></label>' +
      '<label class="field-label">Winkel-Offset (°)<input id="regionModelAngle" type="number" min="-180" max="180" step="1" value="0"></label>' +
    '</div>' +
    '<div id="regionObjectViewport"><div class="preview-empty">Noch kein Einzelobjekt generiert.<br>Wähle „3D-Objekt generieren“.</div></div>' +
    '<div class="section-title">MASKE DIREKT AUF DEM FOTO VERFEINERN</div>' +
    '<div class="model-buttons"><button class="button ghost wide" id="toggleRegionMaskPaint" type="button">✎ KONTUR AUF DEM FOTO NACHMALEN</button></div>' +
    '<div class="mask-controls">' +
      '<label>PINSELGRÖSSE<input id="regionMaskBrushSize" type="range" min="4" max="80" step="2" value="24"></label>' +
      '<label>WERKZEUG<select id="regionMaskBrushMode"><option value="add">Kontur hinzufügen</option><option value="erase">Kontur entfernen</option></select></label>' +
    '</div>' +
    '<p class="mask-hint">Direkt über das Bild malen. Grün = hinzufügen, Rot = entfernen. Danach „Textur aus Foto generieren“ erneut ausführen.</p>' +
    '<div class="model-status" id="regionModelStatus">Wähle eine Markierung aus. Objekt und Textur werden separat gespeichert.</div>';
  $('regionEditor').appendChild(modelPanel);

  const maskCanvas=document.createElement('canvas');
  maskCanvas.id='regionMaskPaintCanvas';maskCanvas.width=1000;maskCanvas.height=1000;
  stage.insertBefore(maskCanvas,kikoMarker);
  const maskCtx=maskCanvas.getContext('2d');
  const modelPreview={renderer:null,scene:null,camera:null,controls:null,mesh:null,THREE:null,solid:false,yaw:.65,pitch:.42,distance:4,target:null,drag:null};
  let maskPaintEnabled=false,activeMaskStroke=null,maskPaintRegionId=null;

  function selectedModelRegion(){return state.regions.find(r=>r.id===state.selectedId)||null;}
  function modelStatus(s){$('regionModelStatus').textContent=s;}
  function regionBounds(points){return{minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y))};}
  function modelBaseSegment(points){
    const sorted=points.slice().sort((a,b)=>b.y-a.y),a=sorted[0];let b=sorted[1]||a;
    for(const p of sorted.slice(1))if(Math.hypot(p.x-a.x,p.y-a.y)>Math.hypot(b.x-a.x,b.y-a.y))b=p;
    return[a,b];
  }
  function modelHeight(region){
    if(Number(region.collisionHeight)>0)return Number(region.collisionHeight);
    if(region.type==='door')return 2.05;
    if(region.type==='window')return 1.05;
    if(region.type==='wall'||region.type==='ceiling')return H();
    const name=(region.name+' '+(region.aiLabel||'')).toLowerCase();
    if(/regal|shelf|bookcase|schrank|wardrobe/.test(name))return 1.9;
    if(/heizung|radiator/.test(name))return 1.1;
    if(/tisch|desk|table|kommode/.test(name))return .78;
    if(/stuhl|chair/.test(name))return .9;
    return 1.0;
  }
  function getMaskStrokes(region){if(!Array.isArray(region.maskStrokes))region.maskStrokes=[];return region.maskStrokes;}
  function drawMaskOverlay(){
    maskCtx.clearRect(0,0,1000,1000);
    const region=selectedModelRegion();if(!region)return;
    for(const stroke of getMaskStrokes(region)){
      if(!stroke.points?.length)continue;
      maskCtx.save();maskCtx.beginPath();maskCtx.moveTo(stroke.points[0].x,stroke.points[0].y);
      stroke.points.slice(1).forEach(p=>maskCtx.lineTo(p.x,p.y));
      maskCtx.lineCap='round';maskCtx.lineJoin='round';maskCtx.lineWidth=Math.max(2,Number(stroke.radius||18)*2);
      maskCtx.strokeStyle=stroke.mode==='erase'?'rgba(255,86,74,.72)':'rgba(115,230,123,.72)';
      maskCtx.setLineDash(stroke.mode==='erase'?[5,4]:[]);maskCtx.stroke();maskCtx.restore();
    }
  }
  function stopMaskPaint(){
    maskPaintEnabled=false;activeMaskStroke=null;maskPaintRegionId=null;
    maskCanvas.classList.remove('active');$('toggleRegionMaskPaint').textContent='✎ KONTUR AUF DEM FOTO NACHMALEN';
    stage.classList.remove('mask-paint-mode');kikoMarker.style.pointerEvents=state.testMode?'none':'auto';drawMaskOverlay();
  }
  function setMaskPaint(on){
    const region=selectedModelRegion();
    if(on&&(!region||!state.imageFile)){modelStatus('Bitte zuerst ein Bild laden und eine Markierung auswählen.');return;}
    maskPaintEnabled=!!on;maskPaintRegionId=on?region.id:null;
    maskCanvas.classList.toggle('active',maskPaintEnabled);
    $('toggleRegionMaskPaint').textContent=maskPaintEnabled?'✓ PINSEL-MODUS BEENDEN':'✎ KONTUR AUF DEM FOTO NACHMALEN';
    stage.classList.toggle('mask-paint-mode',maskPaintEnabled);
    kikoMarker.style.pointerEvents=maskPaintEnabled?'none':(state.testMode?'none':'auto');
    modelStatus(maskPaintEnabled?'Direkt über dem Bild malen. Grün = hinzufügen, Rot = entfernen.':'Pinselmodus beendet.');
  }
  function paintPoint(event){
    const rect=stage.getBoundingClientRect();
    return{x:Math.max(0,Math.min(1000,(event.clientX-rect.left)/rect.width*1000)),y:Math.max(0,Math.min(1000,(event.clientY-rect.top)/rect.height*1000))};
  }
  maskCanvas.addEventListener('pointerdown',event=>{
    if(!maskPaintEnabled||event.button!==0)return;
    event.preventDefault();event.stopPropagation();
    const region=selectedModelRegion();if(!region||region.id!==maskPaintRegionId)return;
    pushUndo();
    activeMaskStroke={mode:$('regionMaskBrushMode').value,radius:Number($('regionMaskBrushSize').value)||24,points:[paintPoint(event)]};
    getMaskStrokes(region).push(activeMaskStroke);maskCanvas.setPointerCapture(event.pointerId);drawMaskOverlay();
  });
  maskCanvas.addEventListener('pointermove',event=>{
    if(!activeMaskStroke)return;event.preventDefault();event.stopPropagation();
    activeMaskStroke.points.push(paintPoint(event));drawMaskOverlay();
  });
  function finishMaskStroke(){
    if(!activeMaskStroke)return;
    const region=selectedModelRegion();
    if(region){const index=region.maskStrokes.indexOf(activeMaskStroke);if(index>=0&&activeMaskStroke.points.length<2)region.maskStrokes.splice(index,1);}
    activeMaskStroke=null;drawMaskOverlay();
    modelStatus('Maskenänderung gespeichert. Textur erneut generieren, damit die Änderungen auf das Objekt kommen.');
  }
  maskCanvas.addEventListener('pointerup',finishMaskStroke);
  maskCanvas.addEventListener('pointercancel',finishMaskStroke);

  function imageFromFile(){
    return new Promise((resolve,reject)=>{
      const img=new Image();
      const direct=state.imageUrl||state.imageDataUrl||state.referenceImageUrl||null;
      let objectUrl=null;
      img.onload=()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);resolve(img);};
      img.onerror=()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);reject(new Error('Raumfoto konnte für die Textur nicht gelesen werden.'));};
      if(direct)img.src=direct;
      else if(state.imageFile){objectUrl=URL.createObjectURL(state.imageFile);img.src=objectUrl;}
      else reject(new Error('Kein Originalfoto im Editor-Status gefunden. Bitte Raumfoto erneut laden.'));
    });
  }
  async function createRegionTexture(region){
    if(!state.imageFile)throw new Error('Zuerst ein Raumfoto laden.');
    if(!region.points||region.points.length<3)throw new Error('Die Markierung braucht mindestens drei Eckpunkte.');
    const img=await imageFromFile(),b=regionBounds(region.points);
    const brushPad=Math.max(24,...getMaskStrokes(region).map(s=>Number(s.radius)||0))*1.25;
    const padX=Math.max(12,(b.maxX-b.minX)*.12,brushPad),padY=Math.max(12,(b.maxY-b.minY)*.12,brushPad);
    const x0=Math.max(0,(b.minX-padX)/1000*img.naturalWidth),y0=Math.max(0,(b.minY-padY)/1000*img.naturalHeight);
    const x1=Math.min(img.naturalWidth,(b.maxX+padX)/1000*img.naturalWidth),y1=Math.min(img.naturalHeight,(b.maxY+padY)/1000*img.naturalHeight);
    const cropW=Math.max(1,x1-x0),cropH=Math.max(1,y1-y0),scale=Math.min(1,1024/Math.max(cropW,cropH));
    const outW=Math.max(64,Math.round(cropW*scale)),outH=Math.max(64,Math.round(cropH*scale));
    const mask=document.createElement('canvas');mask.width=outW;mask.height=outH;
    const mctx=mask.getContext('2d');
    const toCrop=p=>({x:(p.x/1000*img.naturalWidth-x0)/cropW*outW,y:(p.y/1000*img.naturalHeight-y0)/cropH*outH});
    const poly=region.points.map(toCrop);
    mctx.beginPath();mctx.moveTo(poly[0].x,poly[0].y);poly.slice(1).forEach(p=>mctx.lineTo(p.x,p.y));mctx.closePath();mctx.fillStyle='#fff';mctx.fill();
    for(const stroke of getMaskStrokes(region)){
      if(!stroke.points?.length)continue;
      mctx.save();mctx.beginPath();const first=toCrop(stroke.points[0]);mctx.moveTo(first.x,first.y);
      stroke.points.slice(1).forEach(p=>{const q=toCrop(p);mctx.lineTo(q.x,q.y);});
      const radiusPx=(Number(stroke.radius)||18)/1000*img.naturalWidth/cropW*outW;
      mctx.lineWidth=Math.max(1,radiusPx*2);mctx.lineCap='round';mctx.lineJoin='round';
      mctx.globalCompositeOperation=stroke.mode==='erase'?'destination-out':'source-over';
      mctx.strokeStyle='#fff';mctx.stroke();mctx.restore();
    }
    const canvas=document.createElement('canvas');canvas.width=outW;canvas.height=outH;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,x0,y0,cropW,cropH,0,0,outW,outH);
    ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);ctx.globalCompositeOperation='source-over';
    return{dataUrl:canvas.toDataURL('image/png'),crop:{x:x0,y:y0,width:cropW,height:cropH},
      pixelSize:{width:outW,height:outH},generatedAt:new Date().toISOString(),
      imageSize:{width:img.naturalWidth,height:img.naturalHeight},sourceImage:state.imageFile.name,imageSize:{width:img.naturalWidth,height:img.naturalHeight},
      maskStrokeCount:getMaskStrokes(region).length};
  }

  async function getModelThree(){
    if(modelPreview.THREE)return modelPreview.THREE;
    try{modelPreview.THREE=await import('https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js');}
    catch(firstError){try{modelPreview.THREE=await import('https://unpkg.com/three@0.164.1/build/three.module.js');}
      catch(secondError){throw new Error('Three.js konnte nicht geladen werden: '+secondError.message);}}
    return modelPreview.THREE;
  }
  function hullPoints(points){
    const sorted=points.map(p=>({x:p.x,y:p.y})).sort((a,b)=>a.x===b.x?a.y-b.y:a.x-b.x);
    if(sorted.length<4)return sorted;
    const cross=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);
    const lower=[];for(const p of sorted){while(lower.length>=2&&cross(lower[lower.length-2],lower[lower.length-1],p)<=0)lower.pop();lower.push(p);}
    const upper=[];for(let i=sorted.length-1;i>=0;i--){const p=sorted[i];while(upper.length>=2&&cross(upper[upper.length-2],upper[upper.length-1],p)<=0)upper.pop();upper.push(p);}
    lower.pop();upper.pop();return lower.concat(upper);
  }
  function modelContour(region){
    const points=region.points.slice();
    for(const stroke of getMaskStrokes(region))if(stroke.mode==='add')points.push(...stroke.points);
    return hullPoints(points);
  }
  function modelPlacement(region,meta){
    const seg=modelBaseSegment(region.points),a=imageToWorld(seg[0]),b=imageToWorld(seg[1]);
    const inferred=Math.max(.08,Math.hypot(b.x-a.x,b.z-a.z));
    return{width:Math.max(.08,Number(meta.widthMeters)||inferred),
      angle:-Math.atan2(b.z-a.z,b.x-a.x)+(Number(meta.angleOffsetDeg)||0)*Math.PI/180,
      base:{x:(a.x+b.x)/2,z:(a.z+b.z)/2}};
  }
  function uvFromImagePoint(point,crop,imageSize){
    if(!crop)return[Math.max(0,Math.min(1,point.x/1000)),Math.max(0,Math.min(1,1-point.y/1000))];
    const iw=Number(imageSize?.width)||Number(state.imageWidth)||1000;
    const ih=Number(imageSize?.height)||Number(state.imageHeight)||1000;
    const px=point.x/1000*iw,py=point.y/1000*ih;
    return[Math.max(0,Math.min(1,(px-crop.x)/crop.width)),Math.max(0,Math.min(1,1-(py-crop.y)/crop.height))];
  }
  function buildIndividualMesh(THREE,region,settings={}){
    const meta=region.generated3D||{},crop=meta.textureCrop||null;
    const textureUrl=settings.textureUrl??meta.textureDataUrl??null;
    const depth=Math.max(.02,Number(meta.depthMeters)||.35),height=Math.max(.05,Number(meta.heightMeters)||modelHeight(region));
    let geometry,position=new THREE.Vector3(0,0,0),angle=0;
    if(region.type==='floor'||region.type==='ceiling'){
      const shape=polygonShape(THREE,region.points);
      geometry=region.type==='floor'
        ?new THREE.ExtrudeGeometry(shape,{depth:depth,bevelEnabled:false,steps:1,curveSegments:1})
        :new THREE.ShapeGeometry(shape,1);
      const pos=geometry.getAttribute('position'),uvs=new Float32Array(pos.count*2);
      for(let i=0;i<pos.count;i++){
        const wx=pos.getX(i),wz=-pos.getY(i),gx=(wx/W()+.5)*100,gy=(wz/D()+.5)*100;
        const image=groundToImage(gx,gy),uv=uvFromImagePoint({x:image.x*10,y:image.y*10},crop,meta.sourceImageSize);
        uvs[i*2]=uv[0];uvs[i*2+1]=uv[1];
      }
      geometry.setAttribute('uv',new THREE.BufferAttribute(uvs,2));geometry.rotateX(-Math.PI/2);
      if(region.type==='ceiling')geometry.translate(0,H(),0);
    }else{
      const contour=modelContour(region),b=regionBounds(contour),placement=modelPlacement(region,meta),width=placement.width;
      const shape=new THREE.Shape();
      contour.forEach((p,i)=>{
        const x=((p.x-(b.minX+b.maxX)/2)/(b.maxX-b.minX||1))*width;
        const y=((b.maxY-p.y)/(b.maxY-b.minY||1))*height;
        if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);
      });
      shape.closePath();geometry=new THREE.ExtrudeGeometry(shape,{depth:depth,bevelEnabled:false,steps:1,curveSegments:1});
      const pos=geometry.getAttribute('position'),uvs=new Float32Array(pos.count*2);
      for(let i=0;i<pos.count;i++){
        const imagePoint={x:(b.minX+b.maxX)/2+(pos.getX(i)/width)*(b.maxX-b.minX),
          y:b.maxY-(pos.getY(i)/height)*(b.maxY-b.minY)};
        const uv=uvFromImagePoint(imagePoint,crop,meta.sourceImageSize);uvs[i*2]=uv[0];uvs[i*2+1]=uv[1];
      }
      geometry.setAttribute('uv',new THREE.BufferAttribute(uvs,2));
      position.set(placement.base.x,0,placement.base.z);angle=placement.angle;
    }
    const solid=!!settings.solid;
    const texture=textureUrl?new THREE.TextureLoader().load(textureUrl):null;
    if(texture)texture.colorSpace=THREE.SRGBColorSpace;
    const front=new THREE.MeshStandardMaterial(texture
      ?{map:texture,color:0xffffff,transparent:true,alphaTest:.02,roughness:.92,side:THREE.DoubleSide}
      :{color:0x858d87,transparent:!solid,opacity:solid?1:.42,roughness:.9,side:THREE.DoubleSide});
    const side=new THREE.MeshStandardMaterial({color:0x858d87,transparent:!solid,opacity:solid?1:.72,roughness:.92,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(geometry,[front,side]);mesh.position.copy(position);mesh.rotation.y=angle;
    mesh.name=safeName(region.name||region.id);mesh.userData.sourceId=region.id;mesh.userData.regionType=region.type;
    mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
  }

  function disposePreview(){
    if(modelPreview.mesh&&modelPreview.scene){
      modelPreview.scene.remove(modelPreview.mesh);
      modelPreview.mesh.geometry?.dispose();
      if(Array.isArray(modelPreview.mesh.material))modelPreview.mesh.material.forEach(m=>{m.map?.dispose();m.dispose();});
    }
    modelPreview.mesh=null;
  }
  async function refreshObjectPreview(){
    const region=selectedModelRegion();
    $('toggleSelectedRegionSolid').disabled=!region?.generated3D;
    $('exportSelectedRegion3D').disabled=!region?.generated3D;
    $('toggleSelectedRegionSolid').textContent=modelPreview.solid?'TRANSPARENT':'GRAU SICHTBAR';
    if(!region){modelStatus('Wähle eine Markierung aus.');return;}
    $('regionModelDepth').value=region.generated3D?.depthMeters??.35;
    $('regionModelAngle').value=region.generated3D?.angleOffsetDeg??0;
    drawMaskOverlay();
    if(!region.generated3D){
      disposePreview();
      if(modelPreview.controls?.dispose)modelPreview.controls.dispose();
      if(modelPreview.renderer){modelPreview.renderer.dispose();modelPreview.renderer=null;}
      modelPreview.scene=null;modelPreview.camera=null;modelPreview.controls=null;
      $('regionObjectViewport').innerHTML='<div class="preview-empty">Markierung ausgewählt.<br>Erzeuge daraus ein separates 3D-Objekt.</div>';
      modelStatus(region.name+' · '+region.points.length+' Konturpunkte · noch nicht generiert.');return;
    }
    const THREE=await getModelThree();
    if(!modelPreview.renderer){
      const host=$('regionObjectViewport');host.innerHTML='';
      modelPreview.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
      modelPreview.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
      modelPreview.renderer.setSize(host.clientWidth||300,host.clientHeight||195,false);
      modelPreview.renderer.setClearColor(0x101713,1);host.appendChild(modelPreview.renderer.domElement);
      modelPreview.scene=new THREE.Scene();modelPreview.scene.background=new THREE.Color(0x101713);
      modelPreview.camera=new THREE.PerspectiveCamera(42,(host.clientWidth||300)/(host.clientHeight||195),.01,100);
      modelPreview.scene.add(new THREE.HemisphereLight(0xe4eee7,0x353c35,2.1));
      const key=new THREE.DirectionalLight(0xffffff,2);key.position.set(-4,7,5);modelPreview.scene.add(key);
      const grid=new THREE.GridHelper(6,20,0x58685d,0x344137);grid.position.y=-.02;modelPreview.scene.add(grid);
      modelPreview.target=new THREE.Vector3(0,0,0);
      modelPreview.distance=4;modelPreview.yaw=.65;modelPreview.pitch=.42;
      const canvas=modelPreview.renderer.domElement;
      canvas.addEventListener('pointerdown',event=>{
        if(event.button!==0)return;
        modelPreview.drag={x:event.clientX,y:event.clientY};
        canvas.setPointerCapture(event.pointerId);
      });
      canvas.addEventListener('pointermove',event=>{
        if(!modelPreview.drag)return;
        const dx=event.clientX-modelPreview.drag.x,dy=event.clientY-modelPreview.drag.y;
        modelPreview.drag={x:event.clientX,y:event.clientY};
        modelPreview.yaw-=dx*.008;
        modelPreview.pitch=Math.max(-1.25,Math.min(1.25,modelPreview.pitch+dy*.008));
        updateObjectPreviewCamera();
      });
      const stopDrag=()=>{modelPreview.drag=null;};
      canvas.addEventListener('pointerup',stopDrag);canvas.addEventListener('pointercancel',stopDrag);
      canvas.addEventListener('wheel',event=>{
        event.preventDefault();
        modelPreview.distance=Math.max(.35,Math.min(40,modelPreview.distance*Math.exp(event.deltaY*.001)));
        updateObjectPreviewCamera();
      },{passive:false});
      const animate=()=>{if(!modelPreview.renderer)return;requestAnimationFrame(animate);modelPreview.renderer.render(modelPreview.scene,modelPreview.camera);};
      animate();
      window.addEventListener('resize',resizeObjectPreview);
    }
    disposePreview();
    modelPreview.mesh=buildIndividualMesh(THREE,region,{solid:modelPreview.solid});
    modelPreview.scene.add(modelPreview.mesh);
    const box=new THREE.Box3().setFromObject(modelPreview.mesh),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    modelPreview.mesh.position.sub(center);
    const max=Math.max(size.x,size.y,size.z,1);
    modelPreview.distance=max*2.7;modelPreview.target=center.clone();modelPreview.camera.near=.01;modelPreview.camera.far=max*30;
    modelPreview.camera.updateProjectionMatrix();updateObjectPreviewCamera();
    modelStatus(region.name+' · 3D-Mesh erstellt'+(region.generated3D.textureDataUrl?' · Foto-Textur liegt auf':' · graues Proxy-Modell')+' · '+Number(region.generated3D.widthMeters||size.x).toFixed(2)+' m Breite');
  }
  function updateObjectPreviewCamera(){
    if(!modelPreview.camera||!modelPreview.target)return;
    const cp=Math.cos(modelPreview.pitch);
    modelPreview.camera.position.set(
      modelPreview.target.x+modelPreview.distance*Math.sin(modelPreview.yaw)*cp,
      modelPreview.target.y+modelPreview.distance*Math.sin(modelPreview.pitch),
      modelPreview.target.z+modelPreview.distance*Math.cos(modelPreview.yaw)*cp
    );
    modelPreview.camera.lookAt(modelPreview.target);
  }
  function resizeObjectPreview(){
    if(!modelPreview.renderer||!modelPreview.camera)return;
    const host=$('regionObjectViewport'),w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
    modelPreview.renderer.setSize(w,h,false);modelPreview.camera.aspect=w/h;modelPreview.camera.updateProjectionMatrix();
  }
  function syncModelTools(){
    if(!modelPanel.isConnected)$('regionEditor').appendChild(modelPanel);
    const region=selectedModelRegion();modelPanel.style.display=region?'block':'none';
    if(!region){stopMaskPaint();maskCtx.clearRect(0,0,1000,1000);return;}
    if(maskPaintEnabled&&maskPaintRegionId!==region.id)stopMaskPaint();
    drawMaskOverlay();
    refreshObjectPreview().catch(error=>{
      console.error('Model preview sync failed',error);
      modelStatus('3D-Vorschau konnte nicht initialisiert werden: '+error.message);
    });
  }
  async function generateSelectedModel(withTexture){
    const region=selectedModelRegion();
    if(!region){modelStatus('Bitte zuerst eine Markierung auswählen.');return;}
    if(withTexture&&!state.imageFile){modelStatus('Für eine Foto-Textur bitte zuerst das Raumfoto laden. Ein graues 3D-Objekt kann auch ohne Bild generiert werden.');return;}
    if(!Array.isArray(region.points)||region.points.length<3){modelStatus('Diese Markierung braucht mindestens drei Eckpunkte.');return;}
    try{
      $('generateSelectedRegion3D').disabled=true;$('generateSelectedRegionTexture').disabled=true;
      modelStatus('3D-Geometrie wird berechnet …');
      try{room3D.map=makeFloorMap();}catch(mapError){console.warn('Perspective floor mapping unavailable; use image-coordinate fallback',mapError);room3D.map=null;}
      const depthFallback=region.type==='floor'?.12:.35;
      const depth=Math.max(.02,Number($('regionModelDepth').value)||depthFallback);
      const angle=Math.max(-180,Math.min(180,Number($('regionModelAngle').value)||0));
      const placement=modelPlacement(region,{});
      pushUndo();
      region.generated3D={...(region.generated3D||{}),version:'0.5',generated:true,
        widthMeters:placement.width,heightMeters:modelHeight(region),depthMeters:depth,angleOffsetDeg:angle,
        sourcePoints:region.points.map(p=>({x:p.x,y:p.y})),generatedAt:new Date().toISOString()};
      let textureError=null;
      if(withTexture){
        try{
          modelStatus('Erstelle maskierten Bildausschnitt und wende ihn als Textur an …');
          const texture=await createRegionTexture(region);
          region.generated3D.textureDataUrl=texture.dataUrl;
          region.generated3D.textureCrop=texture.crop;region.generated3D.texturePixelSize=texture.pixelSize;
          region.generated3D.textureGeneratedAt=texture.generatedAt;region.generated3D.textureSource=texture.sourceImage;
          region.generated3D.sourceImageSize=texture.imageSize;
        }catch(error){textureError=error;console.error('Photo texture generation failed; keeping gray 3D proxy',error);}
      }
      let previewError=null;
      renderRegions();showRegionEditor();
      try{await refreshObjectPreview();}
      catch(error){previewError=error;console.error('Object preview failed after geometry metadata was saved',error);}
      if(previewError)modelStatus('3D-Daten wurden gespeichert, aber die Vorschau konnte nicht starten: '+previewError.message);
      else if(textureError)modelStatus('3D-Objekt erstellt. Die Foto-Textur ist fehlgeschlagen: '+textureError.message+' · Das graue Objekt bleibt nutzbar.');
      else modelStatus(withTexture?'3D-Objekt erstellt · Originalfoto ist maskiert und auf die Vorderseite gelegt.':'3D-Objekt erstellt · graues Proxy-Modell. Textur kannst du separat auflegen.');
      setStatus('Einzelobjekt generiert · '+region.name);
    }catch(error){console.error(error);modelStatus('Generierung fehlgeschlagen: '+error.message);}
    finally{$('generateSelectedRegion3D').disabled=false;$('generateSelectedRegionTexture').disabled=false;}
  }
  async function exportSelectedRegionModel(){
    const region=selectedModelRegion();if(!region?.generated3D){modelStatus('Generiere zuerst das ausgewählte 3D-Objekt.');return;}
    try{
      const THREE=await getModelThree(),mesh=buildIndividualMesh(THREE,region);
      const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      const pos=geometry.getAttribute('position'),uv=geometry.getAttribute('uv'),name=safeName(region.name||region.id);
      const lines=['mtllib '+name+'.mtl','o '+name];
      mesh.updateMatrixWorld(true);
      for(let i=0;i<pos.count;i++){
        const v=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
        lines.push('v '+v.x.toFixed(6)+' '+v.y.toFixed(6)+' '+v.z.toFixed(6));
      }
      if(uv)for(let i=0;i<uv.count;i++)lines.push('vt '+uv.getX(i).toFixed(6)+' '+uv.getY(i).toFixed(6));
      const groups=geometry.groups.length?geometry.groups:[{start:0,count:pos.count,materialIndex:0}];
      for(const group of groups){
        lines.push('usemtl '+(group.materialIndex===1?'Sides':'Surface'));
        for(let i=group.start;i<group.start+group.count;i+=3){
          const a=i+1,b=i+2,c=i+3;
          lines.push(uv?'f '+a+'/'+a+' '+b+'/'+b+' '+c+'/'+c:'f '+a+' '+b+' '+c);
        }
      }
      const zip=new JSZip(),folder=zip.folder('Blender');
      folder.file(name+'.obj',lines.join('\n')+'\n');
      folder.file(name+'.mtl','newmtl Surface\nKa 0.2 0.2 0.2\nKd 1 1 1\nillum 2\n'+(region.generated3D.textureDataUrl?'map_Kd '+name+'.png\nmap_d '+name+'.png\n':'Kd 0.52 0.55 0.52\n')+
        '\nnewmtl Sides\nKa 0.18 0.18 0.18\nKd 0.52 0.55 0.52\nillum 2\n');
      if(region.generated3D.textureDataUrl)folder.file(name+'.png',await(await fetch(region.generated3D.textureDataUrl)).blob());
      folder.file(name+'.json',JSON.stringify({...region,generated3D:{...region.generated3D,textureDataUrl:undefined}},null,2));
      const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:6}});
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name+'-blender-object.zip';
      document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
      geometry.dispose();mesh.material.forEach(m=>{m.map?.dispose();m.dispose();});
      modelStatus('Einzelobjekt als OBJ + MTL'+(region.generated3D.textureDataUrl?' + Foto-Textur':'')+' exportiert.');
    }catch(error){console.error(error);modelStatus('Objekt-Export fehlgeschlagen: '+error.message);}
  }

  // Insert the individually generated photo-textured meshes into the room build.
  const originalAddFloor=engine.addFloor,originalAddWall=engine.addWall,originalAddObject=engine.addObject,originalAddCeiling=engine.addCeiling;
  const originalAddStairs=engine.addStairs,originalAddPoint=engine.addPoint;
  function addGeneratedMeshToRoom(THREE,group,region){
    const mesh=buildIndividualMesh(THREE,region,{solid:room3D.solid});
    mesh.userData.sourceId=region.id;mesh.userData.generatedIndividually=true;group.add(mesh);return mesh;
  }
  engine.addFloor=function(THREE,group,r){return r.generated3D?.generated?addGeneratedMeshToRoom(THREE,group,r):originalAddFloor(THREE,group,r);};
  engine.addCeiling=function(THREE,group,r){return r.generated3D?.generated?addGeneratedMeshToRoom(THREE,group,r):originalAddCeiling(THREE,group,r);};
  engine.addWall=function(THREE,group,r,type){return r.generated3D?.generated?addGeneratedMeshToRoom(THREE,group,r):originalAddWall(THREE,group,r,type);};
  engine.addObject=function(THREE,group,r,type){return r.generated3D?.generated?addGeneratedMeshToRoom(THREE,group,r):originalAddObject(THREE,group,r,type);};
  engine.addStairs=function(THREE,group,r){return r.generated3D?.generated?addGeneratedMeshToRoom(THREE,group,r):originalAddStairs(THREE,group,r);};
  engine.addPoint=function(THREE,group,r,type){return r.generated3D?.generated?addGeneratedMeshToRoom(THREE,group,r):originalAddPoint(THREE,group,r,type);};

  // Blender room export: one material and one PNG texture per generated region.
  exportCompleteRoom=async function(){
    if(!room3D.group){setRoomMessage('Bitte zuerst den kompletten 3D-Raum erstellen.');return;}
    try{
      const zip=new JSZip(),obj=['mtllib room.mtl'],materials=new Map(),textureFiles=new Map();
      let vertexOffset=1,uvOffset=1;room3D.group.updateMatrixWorld(true);
      room3D.group.traverse(mesh=>{
        if(!mesh.isMesh||!mesh.geometry)return;
        const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
        const pos=geo.getAttribute('position'),uv=geo.getAttribute('uv'),region=state.regions.find(r=>r.id===(mesh.userData.sourceId||''));
        const base='mat_'+safeName(region?.id||mesh.userData.regionType||'room');
        const side=base+'_sides';
        const texturePath=region?.generated3D?.textureDataUrl?'textures/'+safeName(region.name)+'-'+safeName(region.id)+'.png':null;
        if(texturePath&&!textureFiles.has(texturePath))textureFiles.set(texturePath,region.generated3D.textureDataUrl);
        if(!materials.has(base))materials.set(base,'newmtl '+base+'\nKa 0.18 0.18 0.18\nKd 1 1 1\nillum 2\n'+(texturePath?'map_Kd '+texturePath+'\nmap_d '+texturePath+'\n':'Kd 0.54 0.57 0.54\n')+'\n');
        if(!materials.has(side))materials.set(side,'newmtl '+side+'\nKa 0.16 0.16 0.16\nKd 0.48 0.51 0.48\nillum 2\n\n');
        obj.push('o '+safeName(mesh.name||'room-part'));
        for(let i=0;i<pos.count;i++){
          const v=new room3D.THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
          obj.push('v '+v.x.toFixed(6)+' '+v.y.toFixed(6)+' '+v.z.toFixed(6));
        }
        if(uv)for(let i=0;i<uv.count;i++)obj.push('vt '+uv.getX(i).toFixed(6)+' '+uv.getY(i).toFixed(6));
        const groups=geo.groups.length?geo.groups:[{start:0,count:pos.count,materialIndex:0}];
        for(const g of groups){
          obj.push('usemtl '+(g.materialIndex===1?side:base));
          for(let i=g.start;i<g.start+g.count;i+=3){
            const ids=[i,i+1,i+2].map(n=>({v:vertexOffset+n,vt:uv?uvOffset+n:null}));
            obj.push(uv?'f '+ids.map(q=>q.v+'/'+q.vt).join(' '):'f '+ids.map(q=>q.v).join(' '));
          }
        }
        vertexOffset+=pos.count;if(uv)uvOffset+=uv.count;geo.dispose();
      });
      const folder=zip.folder('Blender');
      folder.file('Secret-Tales-Complete-Room.obj',obj.join('\n')+'\n');
      folder.file('room.mtl',Array.from(materials.values()).join('\n'));
      for(const [path,dataUrl] of textureFiles)folder.file(path,await(await fetch(dataUrl)).blob());
      zip.file('Analysis/room-analysis.json',JSON.stringify(room3D.analysis||engine.runAnalysis(true),null,2));
      zip.file('Scene/room-setup.json',JSON.stringify({
        format:'secret-tales-room-blockout',version:'0.5',
        dimensionsMeters:{width:W(),depth:D(),height:H()},
        regions:state.regions.map(r=>({...r,generated3D:r.generated3D?{...r.generated3D,textureDataUrl:undefined,textureFile:r.generated3D.textureDataUrl?'Blender/textures/'+safeName(r.name)+'-'+safeName(r.id)+'.png':null}:undefined}))
      },null,2));
      if(state.imageFile)zip.file('Reference/'+safeName(state.imageFile.name),state.imageFile);
      folder.file('IMPORT_README.txt','Secret Tales · Blender export\n\nImportiere Secret-Tales-Complete-Room.obj. room.mtl und textures/ im Blender-Ordner belassen.\nIndividuell generierte Markierungen enthalten je eine eigene Foto-Textur; nicht generierte Markierungen bleiben graue Proxys.\nTiefen und verdeckte Rückseiten sind geschätzt und in Blender zu prüfen.\n');
      const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:6}});
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Secret-Tales-Complete-Room-Blender.zip';
      document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2500);
      setRoomMessage('Komplette 3D-Szene exportiert · OBJ + MTL + Einzeltexturen + Analyse.');
    }catch(error){console.error(error);setRoomMessage('Blender-Export fehlgeschlagen: '+error.message);}
  };

  // Kiko: map his feet through the floor homography, scale by local screen
  // density and align his GLB forward axis to the projected travel direction.
  const angleControl=document.createElement('div');
  angleControl.className='kiko-angle-control';
  angleControl.innerHTML='<label>Auto-Winkel-Korrektur für Kiko · <strong id="kikoAngleOffsetLabel">0°</strong><input id="kikoAngleOffset" type="range" min="-180" max="180" step="1" value="0"></label><p class="hint">Automatische Ausrichtung aus der Bodenperspektive. Der Offset korrigiert nur die Vorwärtsachse des GLB-Modells.</p>';
  $('showKiko').parentElement.insertAdjacentElement('afterend',angleControl);
  $('kikoAngleOffset').addEventListener('input',()=>{$('kikoAngleOffsetLabel').textContent=$('kikoAngleOffset').value+'°';if(state.testMode)refreshPlayerSprite();});
  function localScreenDensity(x,y){
    if(!room3D.map)return 1;
    const rect=stage.getBoundingClientRect(),toPx=p=>({x:p.x/100*rect.width,y:p.y/100*rect.height});
    const dx=50/W(),dy=50/D(),l=toPx(groundToImage(x-dx,y)),r=toPx(groundToImage(x+dx,y));
    const n=toPx(groundToImage(x,y+dy)),f=toPx(groundToImage(x,y-dy));
    return Math.sqrt(Math.max(.001,Math.hypot(r.x-l.x,r.y-l.y)*Math.hypot(n.x-f.x,n.y-f.y)));
  }
  function projectedCharacterHeading(x,y,angle){
    if(!room3D.map)return angle;
    const ahead=groundToImage(x+Math.sin(angle)*35/W(),y-Math.cos(angle)*35/D());
    const here=groundToImage(x,y),rect=stage.getBoundingClientRect();
    return Math.atan2((ahead.x-here.x)*rect.width/100,-(ahead.y-here.y)*rect.height/100);
  }
  refreshPlayerSprite=function(){
    if(!room3D.map)room3D.map=makeFloorMap();
    const img=groundToImage(state.player.x,state.player.y);
    state.kiko.x=Math.max(0,Math.min(100,img.x));state.kiko.y=Math.max(0,Math.min(100,img.y));
    kikoMarker.style.left=state.kiko.x+'%';kikoMarker.style.top=state.kiko.y+'%';
    $('kikoX').value=Math.round(state.kiko.x);$('kikoY').value=Math.round(state.kiko.y);
    const base=localScreenDensity(50,50),now=localScreenDensity(state.player.x,state.player.y);
    const scale=Math.max(.5,Math.min(1.85,now/(base||now)));
    kikoMarker.style.transform='translate(-50%,-100%) scale('+scale.toFixed(3)+')';
    kikoMarker.style.zIndex=String(20+Math.round(state.kiko.y));
    if(state.model){
      const offset=(Number($('kikoAngleOffset').value)||0)*Math.PI/180;
      state.model.rotation.y=Math.PI-projectedCharacterHeading(state.player.x,state.player.y,Number(state.player.angle)||0)+offset;
    }
  };

  function resizeObjectPreview(){
    if(!modelPreview.renderer||!modelPreview.camera)return;
    const host=$('regionObjectViewport'),w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
    modelPreview.renderer.setSize(w,h,false);modelPreview.camera.aspect=w/h;modelPreview.camera.updateProjectionMatrix();
  }
  const oldShowRegionEditor05=showRegionEditor;
  showRegionEditor=function(){oldShowRegionEditor05();syncModelTools();};
  const oldRenderRegions05=renderRegions;
  renderRegions=function(){oldRenderRegions05();drawMaskOverlay();};
  $('generateSelectedRegion3D').addEventListener('click',()=>generateSelectedModel(false));
  $('generateSelectedRegionTexture').addEventListener('click',()=>generateSelectedModel(true));
  $('regionModelDepth').addEventListener('change',()=>{
    const r=selectedModelRegion();if(!r?.generated3D)return;
    r.generated3D.depthMeters=Math.max(.02,Number($('regionModelDepth').value)||.35);refreshObjectPreview();
  });
  $('regionModelAngle').addEventListener('change',()=>{
    const r=selectedModelRegion();if(!r?.generated3D)return;
    r.generated3D.angleOffsetDeg=Number($('regionModelAngle').value)||0;refreshObjectPreview();
  });
  $('toggleSelectedRegionSolid').addEventListener('click',()=>{modelPreview.solid=!modelPreview.solid;refreshObjectPreview();});
  $('toggleRegionMaskPaint').addEventListener('click',()=>setMaskPaint(!maskPaintEnabled));
  $('exportSelectedRegion3D').addEventListener('click',exportSelectedRegionModel);
  $('imageInput').addEventListener('change',()=>{stopMaskPaint();drawMaskOverlay();});
  syncModelTools();
})();