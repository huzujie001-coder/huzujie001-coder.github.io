(()=>{
 'use strict';
 const canvas=document.querySelector('#space-3d'),host=canvas.parentElement;
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,powerPreference:'low-power',premultipliedAlpha:true});
 if(!gl){host.classList.add('is-fallback');return}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const vs=`attribute vec3 aPosition; attribute float aGlow; uniform vec2 uResolution;uniform float uTime;uniform float uScroll;uniform vec2 uPointer;uniform float uPoints;varying float vAlpha;varying float vGlow;
 void main(){vec3 p=aPosition;float ay=uTime*.13+uScroll*.25+uPointer.x*.13;float ax=.48+sin(uTime*.09)*.18+uPointer.y*.09;mat2 ry=mat2(cos(ay),-sin(ay),sin(ay),cos(ay));mat2 rx=mat2(cos(ax),-sin(ax),sin(ax),cos(ax));p.xz=ry*p.xz;p.yz=rx*p.yz;p.y+=sin(uScroll*.7)*.25;float depth=p.z+7.0;float aspect=uResolution.x/uResolution.y;vec2 pos=p.xy*2.45/depth;pos.x/=aspect;pos.x+=.48;pos.y+=.08;gl_Position=vec4(pos,0.0,1.0);gl_PointSize=(1.8+2.8*aGlow)*min(1.6,7.0/depth);vAlpha=clamp((p.z+4.5)/8.0,.12,.9);vGlow=aGlow;}`;
 const fs=`precision mediump float;varying float vAlpha;varying float vGlow;uniform float uPoints;void main(){float alpha=vAlpha*(.22+vGlow*.48);if(uPoints>.5){float d=length(gl_PointCoord-vec2(.5));alpha*=1.0-smoothstep(.08,.5,d);}vec3 color=mix(vec3(.10,.38,.85),vec3(.30,.85,1.0),vGlow);gl_FragColor=vec4(color,alpha);}`;
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Shader compile failed');return s}
 let program;
 try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Shader link failed')}catch{host.classList.add('is-fallback');return}
 gl.useProgram(program);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
 const geometry=[];function vertex(x,y,z,g){geometry.push(x,y,z,g)}
 // A toroidal surface and nested orbital curves are projected from actual 3D coordinates.
 function torus(u,v){const R=2.45,r=.68;return[(R+r*Math.cos(v))*Math.cos(u),r*Math.sin(v),(R+r*Math.cos(v))*Math.sin(u)]}
 for(let j=0;j<14;j++)for(let i=0;i<100;i++){const a=torus(i/100*Math.PI*2,j/14*Math.PI*2),b=torus((i+1)/100*Math.PI*2,j/14*Math.PI*2);vertex(...a,j%4===0?.6:.15);vertex(...b,j%4===0?.6:.15)}
 for(let j=0;j<28;j++)for(let i=0;i<24;i++){const a=torus(j/28*Math.PI*2,i/24*Math.PI*2),b=torus(j/28*Math.PI*2,(i+1)/24*Math.PI*2);vertex(...a,.12);vertex(...b,.12)}
 for(let ring=0;ring<2;ring++)for(let i=0;i<180;i++){for(const n of [i,i+1]){const a=n/180*Math.PI*2,r=3.6+ring*.35;vertex(Math.cos(a)*r,Math.sin(a)*r*.62,Math.sin(a)*r*.45,ring?.13:.4)}}
 const lineCount=geometry.length/4;let seed=57;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<150;i++)vertex((random()-.5)*13,(random()-.5)*9,(random()-.5)*7,random()*.8+.2);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(geometry),gl.STATIC_DRAW);
 const p=gl.getAttribLocation(program,'aPosition'),g=gl.getAttribLocation(program,'aGlow');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,3,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(g);gl.vertexAttribPointer(g,1,gl.FLOAT,false,16,12);
 const uniforms={};for(const name of ['uResolution','uTime','uScroll','uPointer','uPoints'])uniforms[name]=gl.getUniformLocation(program,name);
 let raf=0,last=0,width=0,height=0,pointerX=0,pointerY=0,contextLost=false;
 function size(){const d=Math.min(devicePixelRatio||1,innerWidth<760?1:1.5);width=innerWidth;height=innerHeight;canvas.width=Math.round(width*d);canvas.height=Math.round(height*d);gl.viewport(0,0,canvas.width,canvas.height);wake()}
 function draw(now){raf=0;if(document.hidden||contextLost)return;if(!reduced.matches&&now-last<33){raf=requestAnimationFrame(draw);return}last=now;gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(uniforms.uResolution,width,height);gl.uniform1f(uniforms.uTime,reduced.matches?0:now*.001);gl.uniform1f(uniforms.uScroll,reduced.matches?0:scrollY/Math.max(height,1));gl.uniform2f(uniforms.uPointer,reduced.matches?0:pointerX,reduced.matches?0:pointerY);gl.uniform1f(uniforms.uPoints,0);gl.drawArrays(gl.LINES,0,lineCount);gl.uniform1f(uniforms.uPoints,1);gl.drawArrays(gl.POINTS,lineCount,150);if(!reduced.matches)raf=requestAnimationFrame(draw)}
 function wake(){if(!raf&&!document.hidden&&!contextLost)raf=requestAnimationFrame(draw)}
 addEventListener('resize',size);if(matchMedia('(pointer:fine)').matches)addEventListener('pointermove',e=>{pointerX=e.clientX/Math.max(width,1)-.5;pointerY=e.clientY/Math.max(height,1)-.5},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else wake()});reduced.addEventListener('change',wake);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;cancelAnimationFrame(raf);raf=0;host.classList.add('is-fallback')});size();
})();
