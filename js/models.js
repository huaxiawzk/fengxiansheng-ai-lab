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
    for(let n=0;n<9;n++){
      const h=(n+1)*.72+.06;
      for(const sign of [-1,1]){
        box(0x47edff,1.28,h,-1.65+2.055*sign,4.51,.023,.026);
        box(0x47edff,1.28+2.26*sign,h,-1.65,.026,.023,4.12);
        if(n<4)box(0x47edff,-1,h,1.94+1.36*sign,3.8,.022,.025);
        for(let j=0;j<5;j++)if((n+j)%3===0)box(0xff9242,1.28+j*.77-1.55,h-.36,-1.65+sign*1.8,.45,.12,.12);
      }
    }
    box(0xff9242,-3.82,9.48,.46,.12,.13,.12);
    box(0x47edff,-.33,8.51,.46,10.82,.027,.035);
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
  // Continuous cable-stayed crossing. Sub-mesh colours mark emissive rails,
  // beacons, and the two moving traffic lanes for the night shader.
  function bridge() {
    const light=0x47edff, ice=0xebfdff, amber=0xff9242, steelBlue=0x3e73a3;
    const length=94;
    box(steel,0,1.93,0,length,.36,2.29);
    box(ink,0,2.14,0,length,.09,2.7);
    box(stone,0,2.2,0,length,.04,2.78);
    box(ink,0,2.23,0,length,.035,2.59);
    box(blue,0,2.275,0,length,.07,.08);
    for(const s of [-1,1]){
      box(steelBlue,0,2.02,s*1.28,length,.2,.13);
      box(light,0,2.14,s*1.377,length,.025,.025);
      box(blue,0,1.925,s*1.32,length,.035,.047);
      box(light,0,1.77,s*1.145,length,.018,.021);
      box(white,0,2.32,s*1.35,length,.038,.05);
      box(ice,0,2.413,s*1.35,length,.023,.023);
      for(let i=-160;i<161;i++)box(pearl,i*.24,2.32,s*1.344,.015,.18,.022);
      for(let i=-90;i<91;i++)box(stone,i*.44,2.249,s*.605,.23,.008,.016);
      for(let i=0;i<3;i++) {
        // Markers interpreted in the fragment shader as direction and speed.
        box(s===1?0xff00ff:0x00ff00,0,2.285+i*.028,s*(.27+.33*i),length,.036,.067);
      }
      for(let i=-24;i<=24;i++){
        const x=i*1.48+.24;
        if(Math.abs(Math.abs(x)-4.6)<.48)continue;
        beam(steel,[x,2.35,s*1.29],[x,2.97,s*1.29],.023);
        beam(stone,[x,2.96,s*1.29],[x,3.01,s*1.11],.026);
        box(amber,x,3.009,s*1.08,.09,.046,.12);
      }
      for(let i=0;i<9;i++){
        const x=s*(10.4+i*4.52);
        box(steel,x,.83,0,.39,1.81,1.55);
        box(pearl,x,1.605,0,.49,.31,2.2);
        box(light,x,.9,.77,.076,1.62,.024);
      }
    }
    // Sloping paired shafts with a recessed illuminated spine.
    for(const x of [-4.6,4.6]){
      const axis=y=>1.67-(y-2.22)*.172;
      box(stone,x,.165,0,1.12,.33,4.4);
      box(light,x,.34,0,1.13,.018,4.42);
      box(white,x,.43,0,.97,.178,4.2);
      box(pearl,x,1.65,0,.57,.36,3.52);
      box(white,x,6.04,0,.36,.23,2.15);
      box(light,x,5.917,0,.34,.023,2.15);
      box(pearl,x,8.09,0,.34,.2,1.35);
      for(const s of [-1,1]){
        const at=(y,o=0,dx=0)=>[x+dx,y,s*(axis(y)+o)];
        beam(pearl,[x,.51,s*1.31],at(2.21),.53);
        beam(light,[x,.51,s*1.58],at(2.21,.273),.025);
        beam(white,at(2.12),at(8.44),.427);
        beam(steelBlue,at(2.16,.218),at(8.42,.218),.148);
        for(const dx of [-.215,.215]){
          beam(light,at(2.15,.212,dx),at(8.435,.212,dx),.024);
          beam(blue,at(2.15,-.202,dx),at(8.435,-.202,dx),.035);
          beam(steel,at(2.38,0,dx),at(8.4,0,dx),.042);
        }
        beam(ice,at(2.16,.301),at(8.42,.301),.023);
        box(steelBlue,x,8.46,s*axis(8.44),.454,.1,.478);
        box(amber,x,8.54,s*axis(8.44),.12,.095,.12);
        for(let j=0;j<12;j++){
          const y=6.16+.183*j;
          for(const direction of [-1,1]){
            const dx=direction*(.79+.296*j);
            const end=[x+dx,2.35,s*1.39];
            beam(j%4===3?ice:0x82deff,at(y,0,.19*direction),end,.024,true);
            box(stone,...end,.082,.15,.082);
            box(amber,x+dx,2.44,s*1.39,.046,.047,.046);
          }
        }
      }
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
    for(const x of [-1.97,1.97]){
      for(let j=0;j<36;j++){
        const a=Math.PI*j/36,b=Math.PI*(j+1)/36;
        beam(0x47edff,[x+Math.cos(a)*1.52,1.21+Math.sin(a)*1.52,1.72],[x+Math.cos(b)*1.52,1.21+Math.sin(b)*1.52,1.72],.044);
      }
      for(let j=0;j<8;j++)for(const k of [-1,1])box(0xff9242,x+k*1.29,1.42,1.6-j*.71,.068,.061,.23);
    }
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
    if(index!==1)base();
    [construction,bridge,tunnel,tunnel][index]();
    if(index===3){
      // Extend the alignment past both portals for the drive-through shot.
      for(const x of [-1.97,1.97]){
        for(const s of [-1,1]){
          box(steel,x,.052,17*s,2.57,.1,24.04);
          for(const k of [-1,1]){
            box(white,x+k*1.12,.116,17*s,.043,.012,24);
            box(steel,x+k*1.25,.22,17*s,.18,.23,24);
            box(0x47edff,x+k*1.25,.342,17*s,.05,.028,24);
          }
          for(let i=0;i<39;i++)box(white,x,.116,s*(5.22+.61*i),.04,.012,.29);
        }
        for(let i=0;i<11;i++){
          const z=1.49-i*.47;
          for(let j=0;j<24;j++){
            const a=Math.PI*j/24,b=Math.PI*(j+1)/24;
            beam(i%3===0?0x47edff:steel,[x+1.395*Math.cos(a),1.21+1.395*Math.sin(a),z],[x+1.395*Math.cos(b),1.21+1.395*Math.sin(b),z],.023);
          }
        }
      }
    }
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
