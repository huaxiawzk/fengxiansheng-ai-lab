// Camera controls and timeline for the interactive night scene.
(()=>{
  const T=window.SiteThree;
  if(!T||!window.buildSiteModel)return;
  const root=document.querySelector('.gallery'),host=root.parentNode;
  const model=document.getElementById('model'),toolbar=document.getElementById('tools');
  const dialog=document.getElementById('viewer'),expand=document.getElementById('expand');
  const pause=document.getElementById('spin'),blueprint=document.getElementById('blueprint');
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'high-performance'});
  if(!gl)return;
  let render=createNightRenderer(gl,T);
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  let visible=true,frame=0,hold=0,dirty=true,dragging=false,lost=false;
  let zoom=1,index=-1,running=!reduce.matches,yaw=0,pitch=0,aspect,time=0,last=0;
  let motion=0,intro=0,scan=0,goal=0,dx=0,dy=0,mx=0,my=0;
  const views=[
    {yaw:.54,pitch:.29,height:3.65,span:17.4},
    {yaw:.66,pitch:.217,height:3.72,span:14.42},
    {yaw:-.45,pitch:.37,height:1.5,span:13.1}
  ];
  const eye=new T.Vector3(),center=new T.Vector3(),up=new T.Vector3(0,1,0);
  const projection=new T.Matrix4(),view=new T.Matrix4(),vp=new T.Matrix4();
  const pano=document.getElementById('panorama');
  function setButton(b,title,name){
    b.title=title;
    b.setAttribute('aria-label',title);
    b.querySelector('use').setAttribute('href','#i-'+name);
  }
  const buttonState=setButton;
  function setRunning(on){
    running=on;hold=0;
    root.classList.toggle('paused',!on);
    setButton(pause,on?'暂停动画':'播放动画',on?'player-pause':'player-play');
    wake();
  }
  blueprint.onclick=()=>{
    goal=1-goal;
    blueprint.setAttribute('aria-pressed',String(!!goal));
    root.classList.toggle('xray',!!goal);
    wake();
  };
  function resize(){
    const {width,height}=canvas.getBoundingClientRect();
    if(!width||!height)return;
    const ratio=Math.min(2,2560/width,2150/height,Math.sqrt(3500000/(width*height)));
    const w=Math.round(width*ratio),h=Math.round(height*ratio);
    if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}
    aspect=width/height;
    wake();
  }
  function reset(){
    yaw=views[index].yaw;
    pitch=views[index].pitch;
    zoom=1;motion=0;
    intro=0;
    updateZoom();
  }
  function select(i){
    if(index===i||lost||!views[i])return;
    index=i;
    reset();hold=0;
    intro=reduce.matches?0:1;
    canvas.setAttribute('aria-label',model.querySelector('img.active').alt+'，按方向键旋转，加减键缩放');
    resize();draw();root.classList.add('live');
  }
  const tour=document.getElementById('tour'),bar=document.getElementById('tourBar');
  const playTour=document.getElementById('tourPause'),tourEnd=document.getElementById('tourEnd');
  let touring=false,tourPlaying=false,tourClock=0,tourLast=0;
  const sequence=[1,0,3], names=['跨江大桥','城市建造','山岭隧道'];
  function fly(){
    const shot=Math.min(2,Math.floor(tourClock/7));
    const t=tourClock/7-shot;
    const kind=sequence[shot];
    let fov=1.02;
    if(shot===0){
      const x=15-20*t;
      eye.set(x,3.32+1.5*Math.pow(1-t,3),.28*Math.sin(t*4));
      center.set(x-8,4.52-.7*t,0);
    }else if(shot===1){
      const a=1.59-1.74*t, radius=Math.max(13,9/aspect);
      eye.set(radius*Math.sin(a),5.23+6*t,radius*Math.cos(a));
      center.set(0,3.68,0);
      fov=.98;
    }else{
      const z=12-14*t;
      eye.set(-1.97-.68*(1-t)**3,1.19+1.7*(1-t)**4,z);
      center.set(-1.97,1.29,z-6.2);
      fov=1.21;
    }
    if(aspect<.85)fov+=.36;
    const v=.14*Math.tan(fov*.5),w=v*aspect;
    view.lookAt(eye,center,up).setPosition(eye).invert();
    projection.makePerspective(-w,w,v,-v,.14,110);
    vp.multiplyMatrices(projection,view);
    const alpha=Math.min(1,t*14,(1-t)*14);
    model.style.opacity=alpha;
    pano.style.transform='translate3d('+(-4*t)+'%,0,0)';
    pano.style.opacity=.16+.84*alpha;
    document.getElementById('tourName').textContent='0'+(shot+1)+'　'+names[shot];
    bar.querySelector('i').style.transform='scaleX('+tourClock/21+')';
    render(kind,vp,time+tourClock,0);
  }
  function tourState(on){
    tourPlaying=on;
    setButton(playTour,on?'暂停漫游':'继续漫游',on?'player-pause':'player-play');
    tourLast=performance.now();
    wake();
  }
  function startTour(){
    touring=true;tourClock=0;
    root.classList.add('touring');
    bar.hidden=false;
    expand.click();
    tourEnd.focus({preventScroll:true});
    if(reduce.matches)tourClock=.55;
    tourState(!reduce.matches);
  };
  playTour.onclick=()=>tourState(!tourPlaying);
  tourEnd.onclick=()=>dialog.close();
  function exitTour(){
    touring=false;tourPlaying=false;
    root.classList.remove('touring');
    bar.hidden=true;
    model.style.opacity='';pano.style.opacity='';
    tour.focus({preventScroll:true});
    wake();
  }
  function draw(){
    if(!aspect||lost||index<0)return;
    if(touring){fly();return}
    const mobile=canvas.clientWidth<=800 && !dialog.open;
    const scene=views[index];
    const hero=!dialog.open;
    const tower=index===1;
    const distance=(tower?23:26);
    const widthLimit=mobile?(tower?14.3:18.3):hero?(tower?17.8:29.4):17.8;
    const span=Math.max(mobile&&tower?11.7:scene.span,widthLimit/aspect)*(1+.125*intro)/zoom;
    const a=yaw+mx*.045+intro*.28;
    const tilt=pitch+my*.018+.045*intro;
    const h=scene.height;
    eye.set(distance*Math.sin(a)*Math.cos(tilt),h+distance*Math.sin(tilt),distance*Math.cos(a)*Math.cos(tilt));
    center.set(0,h,0);
    view.lookAt(eye,center,up).setPosition(eye).invert();
    const v=span/(2*distance)*.5,w=v*aspect;
    const sx=mobile||!hero?0:(tower?.377:.37),sy=mobile?.042:-.012;
    projection.makePerspective(-w*(1+sx),w*(1-sx),v*(1-sy),-v*(1+sy),.5,110);
    vp.multiplyMatrices(projection,view);
    render(index,vp,time,scan);
    pano.style.transform='translate3d('+(-Math.sin(a)*3.5)+'%,'+(my*-.6)+'%,0)';
    dirty=false;
  }
  function animate(now){
    frame=0;
    if(!visible||document.hidden||lost||index<0)return;
    if(touring){
      if(tourPlaying)tourClock+=Math.max(0,Math.min(350,now-tourLast))*.001;
      tourLast=now;
      if(tourClock>=21){dialog.close();return}
      if(dirty||now-last>=30){draw();last=now}
      if(tourPlaying)frame=requestAnimationFrame(animate);
      return;
    }
    const elapsed=now-last;
    const moving=running&&!dragging;
    const drift=Math.abs(dx-mx)+Math.abs(dy-my);
    if(dirty||elapsed>=30){
      const dt=Math.min(125,elapsed)/1000;
      last=now;
      if(moving){
        time+=dt;
        if(now>hold){
          const rate=index===1?.34:.25, amplitude=index===1?.21:-.51;
          yaw+=amplitude*(Math.sin((motion+dt)*rate)-Math.sin(motion*rate));
          motion+=dt;
        }
      }
      intro=reduce.matches||dragging?0:Math.max(0,intro-dt*.84);
      scan=reduce.matches?goal:scan+Math.sign(goal-scan)*Math.min(Math.abs(goal-scan),dt*2.35);
      mx+=(dx-mx)*.105;my+=(dy-my)*.105;
      draw();
    }
    if(moving||intro||goal!==scan||drift>.002)frame=requestAnimationFrame(animate);
  }
  function wake(){
    dirty=true;
    if(!frame&&visible&&!document.hidden&&!lost)frame=requestAnimationFrame(animate);
  }
  root.addEventListener('pointermove',e=>{
    if(!running||reduce.matches||dragging||e.pointerType!=='mouse')return;
    dx=e.clientX/innerWidth-.5;dy=e.clientY/innerHeight-.5;
  });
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
    pitch=clamp(pitch+dy*2/canvas.clientHeight,.03,1.29);
    interact();
  }
  const pointers = new Map();
  function distance() {
    const [a,b]=pointers.values();
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  }
  canvas.onpointerdown = e => {
    if (touring||e.button!==0) return;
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
    if (touring||e.ctrlKey || !e.deltaY || (!dialog.open && document.activeElement!==canvas)) return;
    if (!dialog.open && ((zoom<=.7 && e.deltaY>0) || (zoom>=3.25 && e.deltaY<0))) return;
    e.preventDefault();
    scale(Math.exp(-clamp(e.deltaY*(e.deltaMode?20:1),-110,110)*.0019));
  },{passive:false});
  canvas.onkeydown = e => {
    if(touring)return;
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
    const wasTour=touring;
    host.append(root);
    if(wasTour)exitTour();
    buttonState(expand,'放大查看','arrows-maximize');

    resize();
  };
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    lost=true;toolbar.hidden=true;
    if(dialog.open) dialog.close();
    root.classList.remove('live');
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false;toolbar.hidden=false;
    render=createNightRenderer(gl,T);
    index=-1;
    select(Number(root.dataset.scene || 0));
  });
  canvas.tabIndex=0;
  canvas.setAttribute('role','img');
  model.append(canvas);
  setRunning(running);
  select(Number(root.dataset.scene || 0));
  window.siteViewer={open:()=>expand.click(),tour:startTour};
  toolbar.hidden=false;
  reduce.onchange=()=>{
    if(!reduce.matches)return;
    intro=dx=dy=mx=my=0;
    setRunning(false);
    if(touring)tourState(false);
  };
  root.addEventListener('scenechange',e=>select(e.detail));
  document.addEventListener('visibilitychange',wake);
  new ResizeObserver(resize).observe(model);
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if (visible) wake();
  }).observe(model);
})();
