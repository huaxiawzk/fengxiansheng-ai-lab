// Drawing, photographic concept and interactive cut line share one coordinate system.
(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const home=$('#home'), aperture=$('#aperture'), cut=$('#cut'), plan=$('.plan');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const compact=matchMedia('(max-width:800px)');
  const pin=$('#explore'), modes=[...$('#modes').children], picture=$('#mountain');
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  const middle=()=>compact.matches?34:54;
  let value=middle(), width=0, left=0, scale=0, frame=0, drag=null, compared=true;
  let firstX=0, firstY=0;

  // Fan cables for the two pylons, plotted in the SVG's 940 x 470 viewBox.
  let lines='';
  for(let i=0;i<17;i++){
    const s=i/16;
    lines+='M'+(492+155*s)+' '+(224+56*s)+'L655 '+(74+103*s)+
      'M675 '+(74+103*s)+'L'+(944-218*s)+' '+(355-59*s);
    lines+='M'+(401+56*s)+' '+(210+7*s)+'L469 '+(142+34*s)+
      'M474 '+(142+34*s)+'L'+(546-58*s)+' '+(241-15*s);
  }
  $('#guywires').innerHTML='<path d="'+lines+'"/>';

  // Compute the terrain contours once, at source resolution. Dragging only clips layers.
  function trace(){
    const c=$('#contours'),w=c.width=picture.naturalWidth,h=c.height=picture.naturalHeight;
    if(!w||!h||location.protocol==='file:')return;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    if(!ctx)return;
    ctx.drawImage(picture,0,0);
    const data=ctx.getImageData(0,0,w,h), rgba=data.data;
    const light=new Uint8Array(w*h);
    for(let i=0,k=0;i<light.length;i++,k+=4)light[i]=(rgba[k]*2+rgba[k+1]*5+rgba[k+2])>>3;
    rgba.fill(0);
    for(let y=2;y<h-2;y++){
      for(let i=y*w+2;i<(y+1)*w-2;i++){
        const a=light[i-1-w]-light[i+1+w],b=light[i-1+w]-light[i+1-w];
        const xEdge=a+b+2*(light[i-1]-light[i+1]);
        const yEdge=a-b+2*(light[i-w]-light[i+w]);
        const k=i*4, contrast=Math.abs(xEdge)+Math.abs(yEdge);
        rgba[k]=116;rgba[k+1]=219;rgba[k+2]=255;
        rgba[k+3]=Math.max(0,contrast-10)*1.12+light[i]*.17;
      }
    }
    ctx.putImageData(data,0,0);
  }
  function setCut(n){
    value=clamp(n,0,100);
    const x=value*width/100, safe=clamp(x,31,width-31);
    home.style.setProperty('--grip',safe+'px');
    plan.style.setProperty('--boundary',(x-left)*scale+'%');
    home.classList.toggle('edge',x<32||x>width-32);
    home.classList.toggle('overtext',!compact.matches&&value<36);
    cut.setAttribute('aria-valuenow',Math.round(value));
    cut.setAttribute('aria-valuetext','蓝图占 '+Math.round(value)+'%');
    modes.forEach((b,i)=>b.setAttribute('aria-pressed',value===100?i===0:value===0?i===2:i===1));
  }
  function size(){
    width=aperture.clientWidth;
    const r=picture.getBoundingClientRect();
    left=r.left-aperture.getBoundingClientRect().left;
    scale=100/Math.max(1,r.width);
    if(compared&&!frame&&drag===null)value=middle();
    setCut(value);
    const anchor=left+r.width*.733;
    home.style.setProperty('--pinX',Math.min(width-(compact.matches?61:142),anchor)+'px');
    home.style.setProperty('--pinY',(r.top-aperture.getBoundingClientRect().top+r.height*.70)+'px');
  }
  function moveTo(to,duration){
    cancelAnimationFrame(frame);frame=0;
    const start=value,begin=performance.now();
    if(reduced.matches||duration===0){setCut(to);return}
    function move(now){
      const t=clamp((now-begin)/duration,0,1);
      setCut(start+(to-start)*(.5-.5*Math.cos(t*Math.PI)));
      frame=t<1?requestAnimationFrame(move):0;
    }
    frame=requestAnimationFrame(move);
  }
  function touch(){
    cancelAnimationFrame(frame);frame=0;
    home.classList.add('touched');
    compared=false;
  }
  modes.forEach((b,i)=>b.onclick=()=>{
    touch();compared=i===1;moveTo(compared?middle():Number(b.dataset.plane),720);
  });
  aperture.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||pin.contains(e.target))return;
    firstX=e.clientX;firstY=e.clientY;
    drag=e.pointerId;
    aperture.setPointerCapture(drag);
    if(e.pointerType==='touch'&&!cut.contains(e.target))return;
    touch();
    home.classList.add('moving');
    setCut(e.clientX*100/width);
  });
  aperture.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag)return;
    if(!home.classList.contains('moving')){
      const dx=Math.abs(firstX-e.clientX),dy=Math.abs(firstY-e.clientY);
      if(dx<7||dx<=dy)return;
      touch();home.classList.add('moving');
    }
    setCut(e.clientX*100/width);
  });
  function endDrag(e){
    if(drag!==e.pointerId)return;
    drag=null;
    if(!home.classList.contains('moving'))return;
    home.classList.remove('moving');
    if(value<3||value>97)moveTo(Math.round(value/100)*100,150);
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])aperture.addEventListener(name,endDrag);
  cut.onkeydown=e=>{
    const target={ArrowLeft:value-3,ArrowRight:value+3,ArrowUp:value+3,ArrowDown:value-3,Home:0,End:100,Enter:middle()}[e.key];
    if(target===undefined)return;
    e.preventDefault();touch();compared=e.key==='Enter';setCut(target);
  };
  size();
  new ResizeObserver(size).observe(aperture);
  compact.addEventListener('change',()=>{if(compared){cancelAnimationFrame(frame);frame=0}size()});
  function reveal(){
    trace();size();
    if(!reduced.matches&&!home.classList.contains('touched')&&scrollY<100){
      setCut(100);moveTo(middle(),1800);
    }
  }
  if(picture.complete)reveal();else picture.addEventListener('load',reveal,{once:true});

  // Preserve the night tour and a still gallery on devices without WebGL 2.
  const gallery=$('.gallery'),viewer=$('#viewer'),host=$('.stage');
  function available(){
    const live=gallery.classList.contains('live');
    if(!pin.hidden&&pin.dataset.live===String(live))return;
    pin.dataset.live=String(live);
    pin.hidden=false;
    pin.querySelector('span').firstChild.nodeValue=live?'探索 3D':'看夜景';
    pin.setAttribute('aria-label',live?'进入三维模型，可旋转缩放':'浏览三个夜景示意图');
  }
  window.addEventListener('DOMContentLoaded',available);
  new MutationObserver(available).observe(gallery,{attributes:true,attributeFilter:['class']});
  pin.onclick=()=>{
    if(gallery.classList.contains('live'))$('#expand').click();
    else {viewer.append(gallery);viewer.showModal()}
    $('#backHome').focus({preventScroll:true});
  };
  $('#backHome').onclick=()=>viewer.close();
  viewer.addEventListener('close',()=>{
    if(viewer.contains(gallery)&&!gallery.classList.contains('live'))host.append(gallery);
    if(!gallery.classList.contains('touring'))pin.focus({preventScroll:true});
  });
})();
