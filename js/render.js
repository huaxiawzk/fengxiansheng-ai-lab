// WebGL 2 renderer for the Three.js geometries. One indexed draw for the
// model, one for its reflection, then a full-screen pass for light and water.
function createNightRenderer(gl,T){
  const vertex=`#version 300 es
    layout(location=0) in vec3 p;
    layout(location=1) in vec3 n;
    layout(location=2) in vec3 col;
    uniform mat4 vp;
    uniform float mirror;
    out vec3 color,normal,world;
    out float depth;
    void main(){
      vec3 pos=p;
      if(mirror>0.)pos.y=-pos.y;
      gl_Position=vp*vec4(pos,1.);
      normal=n;
      color=pow(max(col,vec3(0)),vec3(.4545));
      depth=gl_Position.w;
      world=p;
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec3 color,normal,world;
    in float depth;
    uniform float time,mirror,scan,wire;
    uniform int kind;
    out vec4 outputColor;
    void main(){
      vec3 c=color;
      vec3 N=normalize(normal);
      float bright=dot(c,vec3(.28,.56,.16));
      float diffuse=max(dot(N,normalize(vec3(-.65,.8,.45))),0.);
      float side=abs(N.x);
      float blue=clamp((c.b-c.r)*2.,0.,1.);
      float night=.15+.66*diffuse+.22*side;
      vec3 ink=mix(vec3(.27,.63,1.16),vec3(.04,.46,.99),blue);
      vec3 light=ink*night*bright;
      if(kind!=1){
        light*=vec3(.6,.68,.8);
        light+=vec3(.015,.06,.13)*pow(max(.0,N.z),3.);
        if(c.r<.16&&c.b>.8)light+=vec3(.016,.23,.49);
        if(world.y<0.)light*=.44;
        if(abs(world.y+.17)<.029)light=vec3(.05,.81,1.);
      }
      if(c.g>.84&&c.b>.97&&c.r<.72){
        light=mix(vec3(.13,.67,1.),vec3(.48,.98,1.),1.-c.r);
      }
      if(c.g>.97&&c.b>.97&&c.r>.89&&c.r<.95)light=vec3(.77,.98,1.);
      if(c.r>.97&&c.b<.48)light=vec3(1.,.59,.23);
      bool outbound=c.g<.02&&c.r>.97;
      if(outbound||(c.g>.99&&c.b<.02)){
        float lane=abs(world.z);
        float phase=fract(world.x*.39+(outbound?1.:-1.)*time*(.56+lane*.3)+lane*5.3);
        float t=pow(phase,3.);
        light=mix(outbound?vec3(1.,.21,.03):vec3(.07,.5,1.),outbound?vec3(1.,.95,.64):vec3(.84,1.,1.),t)*(.52+.8*phase);
      }
      float sweep=mod(time*1.5,22.)-11.;
      float beam=1.-smoothstep(0.,.72,abs(world.x-sweep));
      light+=vec3(.01,.28,.37)*beam*scan;
      if(wire>.5)light=vec3(.15,.78,1.)*(.42+bright*.53+beam);
      else light=mix(light,vec3(.016,.07,.18)*(.6+bright),scan);
      float fade=1.-smoothstep(26.,53.,depth);
      if(mirror>0.){
        float k=kind==1?.86:.46;
        light*=vec3(.66,.86,1.)*k*exp(-.21*abs(world.y));
        outputColor=vec4(light,fade*.53);
      }else outputColor=vec4(light,fade);
    }`;
  const screenVertex=`#version 300 es
    out vec2 uv;
    void main(){
      uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  const post=`#version 300 es
    precision highp float;
    uniform sampler2D frame;
    uniform float time,scan;
    in vec2 uv;
    out vec4 outputColor;
    float hash(float t){return fract(sin(t*841.328)*4587.12);}
    void main(){
      vec4 here=textureLod(frame,uv,0.);
      vec2 p=uv;
      if(here.a<.8 && uv.y<.465){
        float ripple=hash(floor(gl_FragCoord.y*.85)*.016+floor(uv.x*40.)*.003);
        float wave=sin(time*1.7+uv.y*440.+uv.x*9.)*.36;
        p+=vec2((ripple-.5+wave)*.015,(ripple-.5)*.007);
        vec4 r=textureLod(frame,p,0.);
        if(r.a>.08 && r.a<.61)here=r*vec4(vec3(.54+1.28*ripple),.94);
      }
      vec3 halo=vec3(0.);
      for(int i=1;i<=5;++i){
        vec3 col=textureLod(frame,uv,float(i)).rgb;
        halo+=col*max(.04,max(col.r,col.b)-.19)*.38;
      }
      float edge=length((uv-.5)*vec2(.8,.66));
      vec3 rgb=here.rgb*here.a+halo*vec3(.66,.85,1.1);
      float a=max(here.a,clamp(max(halo.r,halo.b)*.66,.0,1.));
      outputColor=vec4(rgb*(1.1-edge*.36),a);
    }`;
  function program(v,f){
    const pg=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,src);
      gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(pg,sh);gl.deleteShader(sh);
    }
    gl.linkProgram(pg);
    if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));
    return pg;
  }
  const main=program(vertex,fragment),finish=program(screenVertex,post);
  const uniforms=(p,names)=>Object.fromEntries(names.split(' ').map(name=>[name,gl.getUniformLocation(p,name)]));
  const u=uniforms(main,'vp time kind scan mirror wire'),postU=uniforms(finish,'time');
  const models=[];
  function upload(index){
    const g=window.buildSiteModel(index);
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    for(const [i,name] of ['position','normal','color'].entries()){
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,g.attributes[name].array,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0);
    }
    const triangles=g.index.array;
    const edges=[];
    const pos=g.attributes.position.array;
    for(let j=0;j<triangles.length;j+=3){
      const a=triangles[j],b=triangles[j+1],c=triangles[j+2];
      const dot=(a,b,c)=>(pos[3*b]-pos[3*a])*(pos[3*c]-pos[3*a])+(pos[3*b+1]-pos[3*a+1])*(pos[3*c+1]-pos[3*a+1])+(pos[3*b+2]-pos[3*a+2])*(pos[3*c+2]-pos[3*a+2]);
      if(Math.abs(dot(a,b,c))>.00001)edges.push(b,c);
      if(Math.abs(dot(b,c,a))>.00001)edges.push(c,a);
      if(Math.abs(dot(c,a,b))>.00001)edges.push(a,b);
    }
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer);
    const packed=new Uint32Array(triangles.length+edges.length);
    packed.set(triangles);packed.set(edges,triangles.length);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,packed,gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    g.dispose();
    return {vao,count:triangles.length,edges:edges.length};
  }
  const target=gl.createFramebuffer(),tex=gl.createTexture(),depth=gl.createRenderbuffer();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  let width,height;
  function resize(w,h){
    if(width===w&&height===h)return;
    width=w;height=h;
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,width,height);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  }
  return (index,vp,time,scan)=>{
    resize(gl.canvas.width,gl.canvas.height);
    const model=models[index]||(models[index]=upload(index));
    gl.viewport(0,0,width,height);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.bindTexture(gl.TEXTURE_2D,null);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
    gl.useProgram(main);
    gl.uniformMatrix4fv(u.vp,false,vp.elements);
    gl.uniform1i(u.kind,index);
    gl.uniform1f(u.time,time);
    gl.uniform1f(u.scan,scan);
    gl.bindVertexArray(model.vao);
    gl.uniform1f(u.wire,0);
    for(const reflect of [1,0]){
      gl.uniform1f(u.mirror,reflect);
      if(reflect===0)gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_INT,0);
    }
    if(scan>0){
      gl.uniform1f(u.wire,1);
      gl.enable(gl.BLEND);gl.blendColor(1,1,1,scan);
      gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);
      gl.disable(gl.DEPTH_TEST);
      gl.drawElements(gl.LINES,model.edges,gl.UNSIGNED_INT,model.count*4);
      gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.disable(gl.DEPTH_TEST);
    gl.bindTexture(gl.TEXTURE_2D,tex);gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(finish);
    gl.uniform1f(postU.time,time);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}
