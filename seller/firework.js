"use strict";
/* Fireworks with sound for the first welcome. All drawn and played by code: no files to download. */
const FX=(()=>{
 const noise=c=>{const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b};
 function mix(c){const comp=c.createDynamicsCompressor(),g=c.createGain();comp.threshold.value=-14;comp.ratio.value=6;g.gain.value=.75;g.connect(comp).connect(c.destination);return{c,out:g,n:noise(c)}}
 const env=(g,t,a,p,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
 function hiss(m,t,d,type,f0,f1,q,vol,a=.01,pan=0){const s=m.c.createBufferSource(),f=m.c.createBiquadFilter(),g=m.c.createGain(),p=m.c.createStereoPanner();s.buffer=m.n;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);p.pan.value=pan;env(g,t,a,vol,d);s.connect(f).connect(g).connect(p).connect(m.out);s.start(t,Math.random());s.stop(t+a+d+.05)}
 function tone(m,t,type,f0,f1,d,vol,a=.005,pan=0){const o=m.c.createOscillator(),g=m.c.createGain(),p=m.c.createStereoPanner();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);p.pan.value=pan;env(g,t,a,vol,d);o.connect(g).connect(p).connect(m.out);o.start(t);o.stop(t+a+d+.05)}
 const S={
  rise(m,t,d,pan){tone(m,t,"sine",650,2100,d,.05,d*.5,pan);hiss(m,t,d,"bandpass",900,3200,3,.09,d*.4,pan)},
  boom(m,t,pan,v=1){tone(m,t,"sine",150,34,.75*v,.95*v,.004,pan);hiss(m,t,.9*v,"lowpass",1500,110,.7,.8*v,.004,pan);hiss(m,t,.07,"highpass",2500,1800,.7,.35*v,.002,pan);hiss(m,t+.09,1.3,"lowpass",420,80,.7,.16*v,.05,-pan)},
  crackle(m,t,pan){for(let i=0;i<26;i++){const x=t+.25+Math.random()*1.1;hiss(m,x,.018+Math.random()*.03,"highpass",3200+Math.random()*3500,3000,1,.06+Math.random()*.12,.001,pan+(Math.random()-.5)*.5)}},
  bells(m,t){[523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>{const x=t+i*.13;tone(m,x,"sine",f,f,1.9,.16);tone(m,x,"sine",f*2.76,f*2.76,.7,.045);tone(m,x,"triangle",f/2,f/2,1.4,.05)});[523.25,659.25,783.99].forEach(f=>tone(m,t+.75,"triangle",f,f,2.6,.055,.25))}
 };
 /* when (s), where across (0-1), height (0-1), size, sound of crackle */
 const PLAN=[[.15,.2,.26,1],[.55,.82,.2,1],[1.05,.5,.24,1.5,1],[1.9,.16,.4,.9],[2.25,.86,.36,1,1],[2.9,.34,.14,1.2],[3.3,.7,.13,1.2,1],[4.1,.12,.2,1],[4.35,.88,.18,1],[4.9,.5,.12,1.6,1],[5.8,.24,.3,1],[6.1,.78,.28,1,1],[6.9,.5,.16,1.3],[7.2,.14,.14,1.1],[7.4,.87,.14,1.1,1],[7.6,.5,.1,1.7,1]];
 const COL=["#ffd27a","#ffb547","#fff3d0","#ff7d6b","#7ec8ff","#c79bff","#8df0b4","#ff9fd0"],UP=.6;
 function sound(m,t0){for(const [t,x,,z,k] of PLAN){const pan=(x-.5)*1.3;S.rise(m,t0+t,UP,pan);S.boom(m,t0+t+UP,pan,Math.min(1,.55+z*.27));if(k)S.crackle(m,t0+t+UP,pan)}S.bells(m,t0+1.65);S.bells(m,t0+8.3)}
 function show(cv,alive){
  const k=Math.min(devicePixelRatio||1,1.5);let W,H;const g=cv.getContext("2d"),fit=()=>{W=cv.offsetWidth;H=cv.offsetHeight;cv.width=W*k;cv.height=H*k;g.scale(k,k)};fit();addEventListener("resize",fit);
  const R=[],P=[],F=[];let q=PLAN.map(p=>({t:p[0],x:p[1],y:p[2],z:p[3],c:p[4]})),last=performance.now();const t0=last;
  const burst=(x,y,z,c)=>{const a=COL[Math.random()*COL.length|0],b=COL[Math.random()*3|0],n=Math.round(54*z),ring=Math.random()<.3;F.push({x,y,r:90*z,l:1});for(let i=0;i<n&&P.length<620;i++){const an=i/n*6.283+Math.random()*.1,v=(ring?3.2:.9+Math.sqrt(Math.random())*3)*z*Math.min(1.15,W/390);P.push({x,y,vx:Math.cos(an)*v,vy:Math.sin(an)*v,l:1,d:.011+Math.random()*.009,c:Math.random()<.65?a:b,s:.9+Math.random()*1.1,k:c&&Math.random()<.5})}};
  (function f(n){if(!alive()){removeEventListener("resize",fit);return}const dt=Math.min((n-last)/16.7,3)||0,e=(n-t0)/1000;last=n;
   g.globalCompositeOperation="destination-out";g.globalAlpha=1;g.fillStyle=`rgba(0,0,0,${1-Math.pow(.8,dt)})`;g.fillRect(0,0,W,H);g.globalCompositeOperation="lighter";g.lineCap="round";
   q=q.filter(s=>{if(e<s.t)return true;R.push({x:s.x*W+(Math.random()-.5)*20,y:H,y1:s.y*H,x0:s.x*W,t:s.t,z:s.z,c:s.c});return false});
   for(let i=R.length;i--;){const r=R[i],u=Math.min(1,(e-r.t)/UP),y=H-(H-r.y1)*(1-(1-u)*(1-u));g.globalAlpha=.9;g.strokeStyle="#ffdf9e";g.lineWidth=2.2;g.beginPath();g.moveTo(r.x,r.y);g.lineTo(r.x+=(Math.random()-.5)*1.2,r.y=y);g.stroke();if(u>=1){burst(r.x,r.y1,r.z,r.c);R.splice(i,1)}}
   for(let i=F.length;i--;){const b=F[i],a=g.createRadialGradient(b.x,b.y,0,b.x,b.y,b.r);a.addColorStop(0,"rgba(255,240,205,.8)");a.addColorStop(.3,"rgba(255,200,120,.25)");a.addColorStop(1,"rgba(255,181,71,0)");g.globalAlpha=b.l;g.fillStyle=a;g.fillRect(b.x-b.r,b.y-b.r,b.r*2,b.r*2);if((b.l-=.09*dt)<=0)F.splice(i,1)}
   for(let i=P.length;i--;){const p=P[i],x=p.x,y=p.y,z=Math.pow(.968,dt);p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=z;p.vy=p.vy*z+.035*dt;if((p.l-=p.d*dt)<=0){P.splice(i,1);continue}g.globalAlpha=p.k&&p.l<.55?(Math.random()<.45?1:.1):Math.min(1,p.l*1.5);g.strokeStyle=p.k&&p.l<.55?"#fff6dc":p.c;g.lineWidth=p.s*(.5+p.l);g.beginPath();g.moveTo(x,y);g.lineTo(p.x+.01,p.y);g.stroke()}
   requestAnimationFrame(f)})(t0);
 }
 return{mix,sound,show,LENGTH:9};
})();
