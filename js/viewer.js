// Optional WebGL viewer. The scene images remain usable without JavaScript modules or WebGL.
(() => {
  'use strict';
  const T = window.SiteThree;
  if (!T || !window.buildSiteModel) return;
  const root = document.querySelector('.gallery');
  const model = document.getElementById('model');
  const toolbar = document.getElementById('tools');
  const dialog = document.getElementById('viewer');
  const host = root.parentNode;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2',{alpha:true,antialias:true});
  if (!context) return;
  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-8,8,6.4,-6.4,.1,90);
  const sun = new T.DirectionalLight(0xfffafa,1.98);
  sun.position.set(-6,12,7);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:39});
  sun.shadow.mapSize.set(1536,1536);
  sun.shadow.normalBias = .016;
  sun.shadow.bias = -.00024;
  const fill = new T.DirectionalLight(0xc6dcff,.81);
  fill.position.set(7,6,-8);
  scene.add(sun,fill,new T.HemisphereLight(0xe9f3ff,0xb4c9ea,1.39));
  const material = new T.MeshPhongMaterial({vertexColors:true,shininess:28,specular:0x111827});
  const models = [];
  const views = [
    {yaw:.55,pitch:.36,height:3.43},
    {yaw:.81,pitch:.45,height:2.02},
    {yaw:-.46,pitch:.44,height:1.56}
  ];
  const pause = document.getElementById('spin');
  const expand = document.getElementById('expand');
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  let running = !reduce.matches;
  let index = -1, yaw, pitch, zoom, mesh, aspect;
  let visible = true, frame = 0, last = 0, hold = 0, dragging = false, dirty = true;
  let lost = false;
  const clamp = (v,min,max) => Math.min(max,Math.max(min,v));

  function buttonState(button,label,name) {
    button.title = label;
    button.setAttribute('aria-label',label);
    button.querySelector('use').setAttribute('href','#i-'+name);
  }
  function setRunning(state) {
    running = state;
    hold = 0;
    buttonState(pause,state?'暂停旋转':'自动旋转',state?'player-pause':'player-play');
    wake();
  }
  function resize() {
    const {width,height} = canvas.getBoundingClientRect();
    if (!height || !width) return;
    aspect = width/height;
    renderer.setPixelRatio(Math.min(2,Math.max(1.5,window.devicePixelRatio || 1),2048/Math.max(width,height)));
    renderer.setSize(width,height,false);
    wake();
  }
  function reset() {
    yaw = views[index].yaw;
    pitch = views[index].pitch;
    zoom = 1;
    updateZoom();
  }
  function select(i) {
    if (lost || i===index) return;
    index = i;
    if (mesh) scene.remove(mesh);
    if (!views[i]) {
      root.classList.remove('live');
      return;
    }
    if (!models[i]) {
      const mesh = new T.Mesh(window.buildSiteModel(i),material);
      mesh.castShadow = mesh.receiveShadow = true;
      models[i] = mesh;
    }
    mesh = models[i];
    scene.add(mesh);
    renderer.shadowMap.needsUpdate = true;
    root.classList.add('live');
    canvas.setAttribute('aria-label',model.querySelector('img.active').alt+'，方向键旋转，加减键缩放，空格暂停或播放');
    reset();
    hold = 0;
    resize();
    draw();
  }
  // Only the camera moves. Cache the light's depth map until the model changes.
  // Project one real landmark per model. The label stays legible while its leader follows the site.
  const landmarks = [[3.5,4.7,.4],[2.87,4.5,1.1],[1.97,2.84,1.74]].map(p=>new T.Vector3(...p));
  const pin=new T.Vector3(), leader=document.querySelector('.leader');
  function drawPin(){
    if (dialog.open) return;
    pin.copy(landmarks[index]).project(camera);
    const px=(pin.x+1)*canvas.clientWidth/2, py=(1-pin.y)*canvas.clientHeight/2;
    const label=root.querySelector('.callout');
    const x=label.offsetLeft+8, y=label.offsetTop+label.offsetHeight*.64-model.offsetTop;
    const valid=Math.abs(pin.x)<.965 && Math.abs(pin.y)<.965;
    leader.style.visibility=valid?'visible':'hidden';
    leader.firstElementChild.setAttribute('d','M'+px+' '+py+' L'+(x-22)+' '+y+' H'+x);
    leader.lastElementChild.setAttribute('transform','translate('+px+' '+py+')');
  }
  function draw() {
    if (!aspect || lost || !views[index]) return;
    const height = views[index].height * Math.min(1, Math.cos(pitch) * 1.25);
    const half = Math.max(8.38/aspect, index===0 ? 7.13 : 6.2, 7.98*Math.sin(pitch)+(.6+height)*Math.cos(pitch)) / zoom;
    camera.top=half;camera.bottom=-half;
    camera.right=half*aspect;camera.left=-camera.right;
    camera.updateProjectionMatrix();
    camera.position.set(30*Math.sin(yaw)*Math.cos(pitch),height+30*Math.sin(pitch),
                        30*Math.cos(yaw)*Math.cos(pitch));
    camera.lookAt(0,height,0);
    renderer.render(scene,camera);
    drawPin();
    dirty = false;
  }
  function animate(time) {
    frame = 0;
    if (!visible || document.hidden || lost || !views[index]) return;
    const elapsed = Math.min(80,time-last);
    const spin = running && !dragging && time>=hold;
    if (dirty || (spin && elapsed>=31)) {
      if (spin) yaw -= elapsed*Math.PI/36000; // 72 seconds per revolution
      last = time;
      draw();
    }
    if (running && !dragging) frame = requestAnimationFrame(animate);
  }
  function wake() {
    dirty=true;
    if (!frame && visible && !document.hidden && !lost) frame=requestAnimationFrame(animate);
  }
  function interact() {
    hold = performance.now()+4200;
    wake();
  }
  function updateZoom() {
    zoom=clamp(zoom,.7,3.25);
    model.classList.toggle('zoomed',zoom>1.05);
    document.getElementById('closer').disabled=zoom>=3.25;
    document.getElementById('farther').disabled=zoom<=.7;
    interact();
  }
  function scale(factor) {
    zoom*=factor;
    updateZoom();
  }
  function rotate(dx,dy) {
    yaw -= dx*4/canvas.clientWidth;
    pitch=clamp(pitch+dy*2/canvas.clientHeight,.07,1.35);
    interact();
  }
  const pointers = new Map();
  function distance() {
    const [a,b]=pointers.values();
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  }
  canvas.onpointerdown = e => {
    if (e.button!==0) return;
    if (e.pointerType==='mouse') canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
    dragging=true;
    interact();
  };
  canvas.onpointermove = e => {
    const prev=pointers.get(e.pointerId);
    if (!prev) return;
    const before=pointers.size===2 ? distance() : 0;
    pointers.set(e.pointerId,e);
    if (before>2) scale(distance()/before);
    else if (pointers.size===1) rotate(e.clientX-prev.clientX,e.clientY-prev.clientY);
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
    if (!pointers.delete(e.pointerId)) return;
    dragging=pointers.size>0;
    interact();
  };
  canvas.addEventListener('wheel',e => {
    if (e.ctrlKey || !e.deltaY || (!dialog.open && document.activeElement!==canvas)) return;
    if (!dialog.open && ((zoom<=.7 && e.deltaY>0) || (zoom>=3.25 && e.deltaY<0))) return;
    e.preventDefault();
    scale(Math.exp(-clamp(e.deltaY*(e.deltaMode?20:1),-110,110)*.0019));
  },{passive:false});
  canvas.onkeydown = e => {
    const actions = {
      ArrowLeft:()=>rotate(22,0),ArrowRight:()=>rotate(-22,0),
      ArrowUp:()=>rotate(0,18),ArrowDown:()=>rotate(0,-18),
      '=':()=>scale(1.2),'+':()=>scale(1.2),'-':()=>scale(1/1.2),
      Home:reset,' ':()=>setRunning(!running)
    };
    if (e.ctrlKey || e.metaKey || !Object.hasOwn(actions,e.key)) return;
    e.preventDefault();
    actions[e.key]();
  };
  document.getElementById('closer').onclick=()=>scale(1.22);
  document.getElementById('farther').onclick=()=>scale(1/1.22);
  document.getElementById('resetView').onclick=reset;
  pause.onclick=()=>setRunning(!running);
  expand.onclick=()=>{
    if (dialog.open) return dialog.close();
    dialog.append(root);
    buttonState(expand,'退出大图','arrows-minimize');
    dialog.showModal();
    expand.focus({preventScroll:true});
    resize();
  };
  dialog.onclose=()=>{
    host.append(root);
    buttonState(expand,'放大查看','arrows-maximize');
    expand.focus({preventScroll:true});
    resize();
  };
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    lost=true;
    if(dialog.open) dialog.close();
    root.classList.remove('live');
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false;
    index=-1;
    select(Number(root.dataset.scene || 0));
  });
  canvas.tabIndex=0;
  canvas.setAttribute('role','img');
  model.append(canvas);
  setRunning(running);
  select(Number(root.dataset.scene || 0));
  toolbar.hidden=false;
  reduce.onchange=()=>setRunning(!reduce.matches);
  root.addEventListener('scenechange',e=>select(e.detail));
  document.addEventListener('visibilitychange',wake);
  new ResizeObserver(resize).observe(model);
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if (visible) wake();
  }).observe(model);
})();
