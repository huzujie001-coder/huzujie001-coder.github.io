(()=>{
 'use strict';
 const canvas=document.querySelector('#cursor-light'),ctx=canvas.getContext('2d');
 const fine=matchMedia('(hover:hover) and (pointer:fine)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const mist=[];let enabled=false,raf=0,lastFrame=0,lastMove=-Infinity,width=0,height=0,x=0,y=0,followX=0,followY=0,hasPointer=false;
 const clamp=v=>Math.max(0,Math.min(1,v));
 function size(){const d=Math.min(devicePixelRatio||1,1.5);width=innerWidth;height=innerHeight;canvas.width=Math.round(width*d);canvas.height=Math.round(height*d);ctx.setTransform(d,0,0,d,0,0)}
 function clear(){cancelAnimationFrame(raf);raf=0;lastFrame=0;mist.length=0;hasPointer=false;lastMove=-Infinity;ctx.clearRect(0,0,width,height)}
 function configure(){enabled=fine.matches&&!reduced.matches;canvas.hidden=!enabled;clear()}
 function wake(){if(!raf&&enabled&&!document.hidden)raf=requestAnimationFrame(paint)}
 function move(e){if(!enabled||e.pointerType==='touch')return;const now=performance.now(),oldX=x,oldY=y;if(!hasPointer){x=e.clientX;y=e.clientY;followX=x;followY=y;hasPointer=true}x=e.clientX;y=e.clientY;const distance=Math.hypot(x-oldX,y-oldY);if(distance>3&&distance<200){const steps=Math.min(5,Math.ceil(distance/16));for(let i=1;i<=steps;i++)mist.push({x:oldX+(x-oldX)*i/steps,y:oldY+(y-oldY)*i/steps,born:now,angle:Math.atan2(y-oldY,x-oldX),speed:Math.min(distance/35,1)})}if(mist.length>45)mist.splice(0,mist.length-45);lastMove=now;wake()}
 function haze(px,py,radius,alpha,angle,stretch){ctx.save();ctx.translate(px,py);ctx.rotate(angle);ctx.scale(stretch,.82);const glow=ctx.createRadialGradient(0,0,0,0,0,radius);glow.addColorStop(0,`rgba(88,198,237,${alpha})`);glow.addColorStop(.28,`rgba(55,163,222,${alpha*.72})`);glow.addColorStop(.62,`rgba(28,110,194,${alpha*.24})`);glow.addColorStop(1,'rgba(24,100,180,0)');ctx.fillStyle=glow;ctx.fillRect(-radius,-radius,radius*2,radius*2);ctx.restore()}
 function paint(now){raf=0;if(!enabled||document.hidden)return;const dt=Math.min(40,now-(lastFrame||now));lastFrame=now;ctx.clearRect(0,0,width,height);while(mist.length&&now-mist[0].born>900)mist.shift();const ease=1-Math.exp(-Math.max(dt,16)/90);followX+=(x-followX)*ease;followY+=(y-followY)*ease;const fade=clamp(1-(now-lastMove-70)/850);
  ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<mist.length;i++){const p=mist[i],age=(now-p.born)/900,life=(1-age)**2;haze(p.x,p.y,32+age*30,life*.018,p.angle,1.25+p.speed*.3)}
  if(fade>0&&hasPointer){const angle=Math.atan2(y-followY,x-followX),lag=Math.min(Math.hypot(x-followX,y-followY)/60,1);haze(followX,followY,82,fade*.075,angle,1.1+lag*.3);haze(followX-12,followY+9,46,fade*.022,angle+.4,1.3)}ctx.restore();if(mist.length||fade>0)wake();else lastFrame=0
 }
 addEventListener('pointermove',move,{passive:true});document.documentElement.addEventListener('pointerleave',()=>{lastMove=performance.now()-450;wake()});addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});addEventListener('resize',()=>{size();clear()});fine.addEventListener('change',configure);reduced.addEventListener('change',configure);size();configure();
})();
