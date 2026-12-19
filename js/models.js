// Architectural miniatures. Y is up. Batch static parts into one indexed mesh per scene.
(() => {
  'use strict';
  const T = window.SiteThree;
  if (!T) return;
  const white = 0xf6faff, pearl = 0xd5dfed, stone = 0xa3b5cd, steel = 0x647d9c;
  const ink = 0x183155, blue = 0x125bec, cobalt = 0x063cac, sky = 0x51b6ff;
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const cube = new T.BoxGeometry();
  const tube = new T.CylinderGeometry(1,1,1,10);
  const rock = new T.IcosahedronGeometry(1,0);
  const direction = V(0,1,0);
  const vec = V(), transform = new T.Matrix4(), normal = new T.Matrix3();
  const tint = new T.Color();
  let positions, normals, colors, indices;
  function place(shape, color, point, size, rotation = new T.Quaternion()) {
    transform.compose(point,rotation,size);
    normal.getNormalMatrix(transform);
    const {position,normal:n} = shape.attributes;
    const start = positions.length / 3;
    tint.set(color);
    for (let i=0; i<position.count; i++) {
      vec.fromBufferAttribute(position,i).applyMatrix4(transform);
      positions.push(vec.x,vec.y,vec.z);
      vec.fromBufferAttribute(n,i).applyNormalMatrix(normal);
      normals.push(vec.x,vec.y,vec.z);
      colors.push(tint.r,tint.g,tint.b);
    }
    const count = shape.index ? shape.index.count : position.count;
    for (let i=0; i<count; i++) indices.push(start + (shape.index ? shape.index.getX(i) : i));
  }
  function box(c,x,y,z,w,h,d,ry=0,rz=0,rx=0) {
    place(cube,c,V(x,y,z),V(w,h,d),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)));
  }
  function beam(c,a,b,r,round=false) {
    const delta = V(...b).sub(V(...a));
    const height = delta.length();
    const width = round ? r/2 : r;
    place(round ? tube : cube,c,V(...a).lerp(V(...b),.5),V(width,height,width),
      new T.Quaternion().setFromUnitVectors(direction,delta.normalize()));
  }
  function tree(x,y,z,h) {
    beam(steel,[x,y,z],[x,y+h*.8,z],h*.052,true);
    for (let i=0;i<7;i++) {
      const a=i*2.4, d=h*.14*(1-i/7);
      place(rock,i%3===0 ? pearl : white,V(x+Math.cos(a)*d,y+h*(.55+.05*i),z+Math.sin(a)*d),
        V(h*.18,h*.22,h*.18));
    }
  }
  function base() {
    box(stone,0,-.51,0,11.8,.16,9.8);
    box(white,0,-.33,0,12,.28,10);
    box(blue,0,-.17,0,11.98,.055,9.98);
    box(white,0,-.07,0,12,.14,10);
    for (const s of [-1,1]) {
      box(sky,0,-.17,5*s,11.95,.025,.012);
      box(sky,6*s,-.17,0,.012,.025,9.95);
    }
  }
  // Vehicles face +Z.
  function truck(x,y,z,s=1) {
    const part = (c,dx,dy,dz,w,h,d) => box(c,x+dx*s,y+dy*s,z+dz*s,w*s,h*s,d*s);
    part(ink,0,.25,0,.69,.14,1.86);
    part(white,0,.54,.65,.77,.57,.64);
    part(blue,0,.86,.65,.8,.09,.67);
    part(ink,0,.66,.67,.78,.23,.62);
    part(steel,0,.32,1,.7,.1,.04);
    part(blue,0,.56,-.37,.8,.48,1.28);
    part(cobalt,0,.8,-.37,.68,.03,1.14);
    for (const sign of [-1,1]) {
      for (const dz of [-.75,-.33,.64]) {
        const wheel = (c,d,w) => beam(c,[x+sign*.29*s,y+.2*s,z+dz*s],[x+sign*w*s,y+.2*s,z+dz*s],d*s,true);
        wheel(ink,.4,.43); wheel(pearl,.2,.44);
      }
      for(let j=0;j<5;j++) part(sky,sign*.405,.56,-.9+j*.26,.02,.43,.025);
      part(white,sign*.29,.42,1,.13,.08,.03);
    }
  }
  function excavator(x,z,s) {
    const at=(a,b,c)=>[x+a*s,b*s,z+c*s];
    const part=(c,a,b,d,w,h,l,r=0)=>box(c,...at(a,b,d),w*s,h*s,l*s,0,r);
    for (const sign of [-1,1]) {
      part(ink,0,.18,.35*sign,1.52,.34,.23);
      for(let i=0;i<6;i++) beam(steel,at(-.63+i*.25,.18,sign*.35),at(-.63+i*.25,.18,sign*.475),.19*s,true);
    }
    part(cobalt,-.16,.46,0,1.34,.29,.9);
    part(blue,-.49,.7,0,.69,.35,.87);
    part(blue,.12,.92,.22,.56,.68,.42);
    part(ink,.12,1,.22,.57,.42,.44);
    part(white,.12,1.28,.22,.59,.065,.49);
    for (const [a,b,c,d,w] of [[.15,.6,.94,1.9,.2],[.94,1.9,1.9,1.65,.17],[1.9,1.65,1.65,.35,.15]]) {
      beam(blue,at(a,b,-.16),at(c,d,-.16),w*s);
      beam(steel,at(a,b,-.04),at(c,d,-.04),.045*s,true);
    }
    part(ink,1.52,.24,-.16,.48,.4,.56,-.26);
    part(steel,1.33,.06,-.16,.53,.09,.59);
  }
  function supplies(x,z) {
    for(let i=0;i<3;i++) {
      box(stone,x,.12+i*.19,z,1,.17,.7);
      box(pearl,x,.2+i*.19,z,1.01,.024,.71);
    }
    for(const dx of [-.32,.32]) box(steel,x+dx,.31,z,.046,.61,.73);
  }
  function crane() {
    const x=-3.82,z=.46,H=8.15;
    box(pearl,x,.2,z,1.25,.4,1.25);
    for(const s of [-1,1]) {
      for(const t of [-1,1]) box(blue,x+.26*s,H/2,z+.26*t,.081,H,.081);
      for(let i=0;i<14;i++){
        const a=(i%2?1:-1)*.26, y=.35+i*.55;
        beam(blue,[x+a,y,z+s*.26],[x-a,y+.55,z+s*.26],.047);
        beam(blue,[x+s*.26,y,z+a],[x+s*.26,y+.55,z-a],.047);
      }
    }
    for(const y of [2.9,5.45,7.8,8.15]) box(cobalt,x,y,z,.91,.1,.91);
    // Triangular truss and anchored stays.
    const L=-5.73, R=5.07;
    for(const s of [-1,1]){
      box(blue,(L+R)/2,H,z+s*.21,R-L,.066,.066);
      for(let i=0;i<27;i++){
        const a=L+.4*i;
        beam(blue,[a,H,z+s*.21],[a+.2,H+.36,z],.036);
        beam(blue,[a+.2,H+.36,z],[a+.4,H,z+s*.21],.036);
      }
      beam(cobalt,[x,H,z+s*.26],[x,H+1.24,z],.067);
    }
    box(blue,(L+R)/2,H+.36,z,R-L,.055,.055);
    for(let a of [L+.15,.9,R-.8]) beam(ink,[x,H+1.24,z],[a,H+.36,z],.026);
    box(blue,x,H+1.25,z,.31,.12,.18);
    for(let i=0;i<5;i++) box(pearl,L+.1+i*.16,H-.16,z,.145,.7,.62);
    box(white,x+.57,H-.31,z,.5,.61,.55);
    box(ink,x+.61,H-.25,z,.45,.35,.565);
    for(let a of [3.87,3.98]) beam(ink,[a,H,z],[a,6.74,z],.021);
    box(blue,3.92,6.69,z,.22,.19,.18);
    beam(steel,[3.92,6.7,z],[3.92,6.43,z],.045);
    beam(steel,[3.92,6.43,z],[4.04,6.54,z],.04);
  }
  function building(x,z,w,d,count,glazed) {
    const step=.72, top=count*step;
    box(stone,x,top/2,z,w*.34,top,d*.38);
    for(const off of [-.62,.62]){
      for(let j=0;j<4;j++) box(pearl,x+off,top+.09+j*.064,z,.88,.058,.6);
      for(const k of [-1,1]) box(steel,x+off+k*.31,top+.19,z,.032,.26,.63);
    }
    for(let k=1;k<=count;k++) {
      const y=step*k;
      box(0xe0e7f2,x,y,z,w,.12,d);
      box(stone,x,y-.069,z,w-.08,.03,d-.08);
      for(let i=0;i<=4;i++) for(let j=0;j<=3;j++) {
        const a=x+(w-.37)*(i/4-.5), b=z+(d-.37)*(j/3-.5);
        if(i!==0 && i!==4 && j!==0 && j!==3) continue;
        box(pearl,a,y-step/2,b,.16,step,.16);
        if(k===count) for(const m of [-.05,.05]) box(steel,a,y+.37,b+m,.03,.62,.03);
      }
      for(const sign of [-1,1]) {
        const side=x+sign*(w/2-.05), front=z+sign*(d/2-.05);
        if(k<=glazed) {
          for(let i=0;i<9;i++) {
            const pane=(k+i)%4===0 ? 0x71bafb : (i%3===0 ? 0x2a75c0 : 0x458fdb);
            box(pane,x+w*((i+.5)/9-.5),y-.36,front,w/9-.018,.62,.065);
            box(pane,side,y-.36,z+d*((i+.5)/9-.5),.065,.62,d/9-.018);
            box(cobalt,x+w*(i/9-.5),y-.36,front,.028,.68,.09);
            box(cobalt,side,y-.36,z+d*(i/9-.5),.09,.68,.028);
          }
        }
        if(k>=glazed) {
          for(const h of [.12,.27]){
            box(blue,x,y+h,front,w,.033,.03);
            box(blue,side,y+h,z,.03,.033,d);
          }
          for(let j=0;j<6;j++){
            box(cobalt,x+(w-.1)*(j/5-.5),y+.17,front,.034,.24,.034);
            box(cobalt,side,y+.17,z+(d-.1)*(j/5-.5),.034,.24,.034);
          }
        }
      }
    }
  }
  function construction() {
    building(1.28,-1.65,4.5,4.1,9,3);
    building(-1,1.94,3.82,2.72,4,0);
    crane();
    box(stone,4.32,.01,.35,1.47,.025,8.2);
    truck(4.3,.02,1.15,.96);
    excavator(-3.65,3.89,.74);
    supplies(2.1,1.45);supplies(1.92,2.33);
    for(let i=0;i<2;i++) {
      box(blue,-4.7,.42,-3.94+i*1.3,1.98,.84,1);
      box(white,-4.7,.87,-3.94+i*1.3,2.06,.1,1.09);
      box(ink,-4.7,.53,-3.43+i*1.3,1.52,.34,.04);
    }
    for(let i=0;i<6;i++) tree(5.52,0,-4.2+i*1.52,1.12+(i%3)*.23);
    for(let i=0;i<8;i++) tree(-3.54+i*1.12,0,-4.46,1.25+(i%2)*.44);
    for(const s of [-1,1]){
      for(let j=0;j<22;j++) box(j%5 ? pearl:blue,-5.68+j*.54,.23,s*4.84,.52,.45,.075);
      box(blue,0,.465,s*4.84,11.88,.04,.12);
      box(pearl,s*5.88,.22,0,.085,.43,9.74);
      box(blue,s*5.88,.45,0,.11,.045,9.74);
    }
  }
  function bridge() {
    box(0x5db8f7,0,.075,0,11.95,.15,9.95);
    for(let i=0;i<108;i++) {
      const x=Math.sin(i*83.77)*4.17, z=Math.cos(i*62.22)*4.8;
      box(i%3===0 ? 0xa5e3ff : 0x46b1f4,x,.157,z,.15+(i%4)*.12,.012,.025);
    }
    for(const s of [-1,1]) {
      for(let j=0;j<4;j++) box(j%2?pearl:white,s*(5.17+.12*j),.32+.19*j,0,1.64-.24*j,.21,9.94);
      for(let j=0;j<12;j++) if(j<4 || j>7) tree(s*(5.4+.24*(j%2)),1,-4.45+j*.81,1.12+(j%4)*.24);
      box(pearl,5.53*s,1.65,0,.91,1.19,2.66);
      for(const a of [-1,1]) {
        box(white,4.47*s,1.3,a*.83,.35,1.96,.42);
        box(stone,4.47*s,.39,a*.83,.5,.28,.62);
      }
    }
    box(pearl,0,2.15,0,12,.25,2.55);
    box(steel,0,2.31,0,12,.08,2.34);
    box(white,0,2.37,0,12,.035,.055);
    for(const s of [-1,1]) {
      box(blue,0,2.32,s*1.24,12,.12,.09);
      box(white,0,2.52,s*1.24,12,.05,.052);
      for(let j=0;j<47;j++) box(white,-5.95+j*.259,2.42,s*1.24,.035,.23,.035);
      for(let j=0;j<24;j++) box(white,-5.85+.5*j,2.358,s*.57,.25,.018,.038);
      const x=s*2.87;
      box(white,x,.36,0,1.02,.4,3.85);
      box(stone,x,.58,0,.86,.13,3.64);
      box(white,x,1.94,0,.68,.28,3.56);
      box(pearl,x,5.09,0,.49,.24,2.16);
      for(const k of [-1,1]) {
        beam(white,[x,.49,k*1.13],[x,2.3,k*1.55],.52);
        beam(white,[x,2.15,k*1.55],[x,6.81,k*.62],.46);
        beam(blue,[x+.24,2.15,k*1.55],[x+.24,6.81,k*.62],.038);
        beam(blue,[x-.24,2.15,k*1.55],[x-.24,6.81,k*.62],.038);
        box(blue,x,6.83,k*.62,.47,.15,.47);
        for(const dir of [-1,1]) for(let j=0;j<9;j++) {
          const y=5.1+j*.187;
          beam(j%3 ? blue:cobalt,[x,y,k*(1.55-(y-2.15)*.2)],
            [x+dir*(.55+j*.275),2.35,k*1.22],.035,true);
        }
      }
    }
    // Scale vehicles driving along the deck.
    for(const [x,z] of [[-.8,.62],[1.62,-.62],[-4.2,-.62]]){
      const k=z>0?1:-1;
      box(ink,x,2.44,z,.91,.15,.4);
      box(blue,x-.17*k,2.61,z,.63,.36,.42);
      box(white,x+.31*k,2.59,z,.29,.32,.41);
      box(ink,x+.34*k,2.65,z,.26,.1,.42);
      for(const side of [-1,1]) for(const a of [-1,1])
        beam(ink,[x+a*.3,2.45,z],[x+a*.3,2.45,z+side*.225],.19,true);
    }
  }

  function extrude(shape,color,z,depth) {
    const solid = new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:24});
    place(solid,color,V(0,0,z),V(1,1,1));
    solid.dispose();
  }
  function arch(path,x,r) {
    path.moveTo(x-r,.04);
    path.lineTo(x-r,1.21);
    path.absarc(x,1.21,r,Math.PI,0,true);
    path.lineTo(x+r,.04);
    path.closePath();
    return path;
  }
  function tunnel() {
    const section = new T.Shape();
    section.moveTo(-5.93,0);
    for(const [x,y] of [[-5.93,1.82],[-4.46,3.18],[4.73,3.18],[5.93,1.98],[5.93,0]]) section.lineTo(x,y);
    section.closePath();
    for(const x of [-1.97,1.97]) section.holes.push(arch(new T.Path(),x,1.44));
    extrude(section,pearl,-3.27,4.72);
    for(const x of [-1.97,1.97]) {
      // Open-bottom portals with concentric collars on both ends of the bores.
      for(const [r,depth,color] of [[1.67,5.08,white],[1.56,5.24,blue],[1.42,5.29,steel]]) {
        const rim = new T.Shape();
        rim.moveTo(x-r,.04); rim.lineTo(x-r,1.21);
        rim.absarc(x,1.21,r,Math.PI,0,true);
        rim.lineTo(x+r,.04); rim.lineTo(x+r-.145,.04);
        rim.lineTo(x+r-.145,1.21);
        rim.absarc(x,1.21,r-.145,0,Math.PI,false);
        rim.lineTo(x-r+.145,.04); rim.closePath();
        extrude(rim,color,-.91-depth/2,depth);
      }
      for(const sign of [-1,1]){
        for(let i=0;i<5;i++) box(white,x+sign*1.25,1.35,-2.98+i*1.07,.05,.12,.65);
        for(let j=0;j<7;j++) box(j%2 ? ink : sky,x+sign*1.35,.23+j*.106,1.75,.12,.1,.035);
      }
      box(steel,x,.055,0,2.57,.1,9.98);
      for(const s of [-1,1]) {
        box(white,x+s*1.12,.116,0,.045,.012,9.98);
        box(white,x+1.29*s,.16,0,.15,.18,9.98);
        box(white,x+.82*s,2.16,-.91,.087,.08,5.24);
        for(let j=0;j<4;j++) box(blue,x+s*1.36,.25,2.27+j*.75,.13,.38,.16);
      }
      for(let j=0;j<17;j++) box(white,x,.116,-4.88+j*.59,.046,.012,.3);
    }
    // Rock cut and contour terraces above the lining.
    for(const [cx,cz,rx,rz,h] of [[0,-.91,4.58,2.26,5],[-1.47,-1,2.84,1.85,10],[2.18,-.76,2.27,1.94,7]]) {
      const bottom=cx===0?3.18:4.16;
      for(let i=0;i<h;i++) {
        const contour = new T.Shape();
        const scale = 1-i/(h+1)*(cx===0 ? .33 : .97);
        for(let j=0;j<36;j++) {
          const a=j*Math.PI/18;
          const ripple=1+.077*Math.cos(7*a+i*.27)+.046*Math.sin(5*a-i*.2);
          const u=Math.cos(a),v=Math.sin(a);
          const px=cx+rx*scale*ripple*Math.sign(u)*Math.pow(Math.abs(u),.68)+.036*i;
          const pz=cz+rz*scale*ripple*Math.sign(v)*Math.pow(Math.abs(v),.68);
          if(j===0) contour.moveTo(px,pz); else contour.lineTo(px,pz);
        }
        contour.closePath();
        const layer = new T.ExtrudeGeometry(contour,{depth:.21,bevelEnabled:false});
        layer.rotateX(Math.PI/2);
        place(layer,i%3===0 ? 0xe0e9f4 : white,V(0,bottom+i*.2+.2,0),V(1,1,1));
        layer.dispose();
      }
    }
    for(const s of [-1,1]) {
      for(let i=0;i<15;i++) {
        const px=s*(4.02+(i%4)*.45),z=1.52+Math.sin(i*31)*.3;
        place(rock,i%2?stone:pearl,V(px,.17+(i%4)*.12,z),V(.45,.45+(i%5)*.19,.49));
      }
      for(let i=0;i<13;i++){
        const z=-3.04+i*.35;
        place(rock,i%2?pearl:0xc0d0e0,V(s*(5.65+.08*Math.cos(i*3)),1.04,z),V(.38,1.04+.34*Math.cos(i*5),.39));
        if(i%3===0)tree(s*5.42,2.18,z,.82+.3*Math.sin(i));
      }
      for(let i=0;i<5;i++) tree(s*(4+i*.25),.03,-4.5+(i%2)*.32,.9+(i%3)*.25);
      for(let i=0;i<4;i++) tree(s*(3.14+i*.4),3.16,1.07,.73+(i%3)*.2);
      tree(s*1.92,4.15,-2.52,1.23);
      for(let j=0;j<17;j++) box(blue,-4+j*.5,3.34,-.91+s*2.35,.034,.33,.034);
      box(blue,0,3.49,-.91+s*2.35,8,.038,.038);
    }
    truck(2.47,.11,2.68,.8);
    excavator(-5.16,3.64,.79);
    supplies(4.59,3.95);
    supplies(4.59,2.98);
  }
  function build(index) {
    positions=[];normals=[];colors=[];indices=[];
    base();
    [construction,bridge,tunnel][index]();
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    positions=normals=colors=indices=null;
    return geometry;
  }
  window.buildSiteModel = build;
})();
