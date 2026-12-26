// Draw one skyline strip once per size, then pan it with the camera.
(() => {
  const pano=document.querySelector('#panorama');
  const stars=document.querySelector('#lights');
  const g=pano.getContext('2d');
  const W=2880,H=880,horizon=575;
  pano.width=W;pano.height=H;
  let seed=57317;
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  function glow(x,y,r,rgb,a){
    const grad=g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,'rgba('+rgb+','+a+')');
    grad.addColorStop(1,'rgba('+rgb+',0)');
    rect(x-r,y-r,r*2,2*r,grad);
  }
  let sky=g.createLinearGradient(0,0,0,H);
  ['#010611','#03122b','#072953','#12588b','#071c3a','#030c1d','#020715'].forEach((c,i)=>sky.addColorStop([0,.26,.48,.65,.68,.86,1][i],c));
  rect(0,0,W,H,sky);
  for(let i=0;i<100;i++)glow(random()*W,200+random()*388,80+random()*280,'11,85,203',.12);
  for(let i=0;i<2300;i++){
    const x=random()*W,y=random()*490,r=random();
    rect(x,y,.45+r,.45+r,'rgba(175,221,255,'+(r*.75)+')');
    if(r>.965)glow(x,y,6,'41,174,255',.46);
  }
  // Long exposure haze along the far bank.
  for(let i=0;i<18;i++)glow(random()*W,540,120+random()*200,'38,149,255',.35);
  for(let layer=0;layer<3;layer++){
    for(let x=-4;x<W;){
      const w=Math.round(9+random()*(18+layer*8));
      const h=Math.round(19+random()**2*(layer===1?131:68));
      const y=horizon-h;
      const tone=layer===0?'#0a3d70':layer===1?'#062853':'#031733';
      rect(x,y,w,h,tone);rect(x,y,w*.26,h,'#0d427355');
      if(random()<.42){
        rect(x+2,y-5,w*.8,5,tone);
        rect(x+w*.45,y-11,1,11,tone);
        if(h>90)rect(x+w*.45,y-11,1.6,1.6,'#ff957b');
      }
      for(let dx=3;dx<w-2;dx+=4)for(let dy=4;dy<h;dy+=4){
        if(random()<.63)continue;
        rect(x+dx,y+dy,1+random(),1,random()<.16?'#ffc27f':'#54c5ff');
      }
      if(h>77 && random()<.65){
        rect(x,y,w,.9,'#4fc8ff');rect(x+1,y,1,h,'#47bdff99');
        if(random()<.55)rect(x+w-2,y,1,h,'#3495ff');
      }
      x+=w+Math.floor(random()*7);
    }

    for(let i=0;i<36;i++)glow(random()*W,584,88+random()*142,'20,115,222',.21);
  }
  for(let j=0;j<1100;j++){
    const x=random()*W;
    const c=random()<.55?'255,163,72':'20,180,255';
    glow(x,573,6,c,.52);rect(x,572,2,1.4,'rgb('+c+')');
    for(let k=0;k<24;k++)rect(x+random()*10-5,horizon+random()**2*120,random()*5+1,.7,'rgba('+c+','+random()*.28+')');
  }
  for(let k=0;k<12500;k++)rect(random()*W,horizon+random()*270,1+random()*22,.7,'rgba(52,137,244,'+random()*.16+')');
  for(let i=0;i<42;i++){
    const dot=document.createElement('i');
    dot.style.cssText='left:'+random()*100+'%;top:'+random()*92+'%;animation-delay:-'+random()*18+'s;animation-duration:'+(6+random()*13)+'s';
    stars.append(dot);
  }
})();
