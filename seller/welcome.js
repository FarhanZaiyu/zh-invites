"use strict";
/* Cinematic welcome. Tap anywhere to skip.
   "Welcome" comes once in a seller's life: the first opening after joining (the server remembers it, seller_welcome).
   "Welcome back" comes after a log out and log in, on a new phone, or after AWAY days without opening the app. Otherwise nothing. */
const AWAY=7*864e5;let welBusy=false;
async function welcomeCheck(name,L){
 if(welBusy)return;let last=0;try{last=+localStorage.getItem("zh-last")||0}catch(e){return}
 const now=Date.now(),mark=()=>{try{localStorage.setItem("zh-last",now)}catch(e){}};
 if(last&&now-last<AWAY)return mark();
 welBusy=true;try{const k=await rpc("seller_welcome");mark();if(!$(".wel"))k==="back"?welcomeSeller(name,L,true):welcomeFirst(name,L)}catch(e){}finally{welBusy=false}
}
/* First joining: a full page with fireworks and sound. Where the browser wants a tap before any sound, a button asks for it first. */
async function welcomeFirst(name,L){
 let c=null;try{c=new (window.AudioContext||window.webkitAudioContext)();if(c.state!=="running")await Promise.race([c.resume(),new Promise(r=>setTimeout(r,350))])}catch(e){}
 if(!c||c.state==="running")return welcomeSeller(name,L,false,c);
 const o=document.createElement("div");o.className="wel first wait";o.innerHTML=`<img src="logo.webp" alt="ZH logo" width="150" height="150"><button class="btn cream">${L!=="ta"?"Tap to open your welcome":"உங்கள் வரவேற்பைத் திறக்கத் தட்டுங்கள்"}</button>`;
 document.body.append(o);$("button",o).focus({preventScroll:true});$("button",o).onclick=async()=>{try{await c.resume()}catch(e){}o.remove();welcomeSeller(name,L,false,c)};
}
function welcomeSeller(name,L,back,audio){
 const h=new Date().getHours(),en=L!=="ta",part=h<12?0:h<16?1:2;
 const hi=(en?["Good morning","Good afternoon","Good evening"]:["காலை வணக்கம்","மதிய வணக்கம்","மாலை வணக்கம்"])[part];
 const x=en?{w:"WELCOME",m:"Wishing you many sales and great success today.",f:"This wish is from the Chairman",b:"Start selling"}:{w:"நல்வரவு",m:"இன்று நிறைய விற்பனையும் பெரிய வெற்றியும் கிடைக்க வாழ்த்துகள்.",f:"இந்த வாழ்த்து Chairman-இடமிருந்து",b:"விற்கத் தொடங்கு"};
 if(back)Object.assign(x,en?{w:"WELCOME BACK",m:"Good to see you again. Wishing you many sales today."}:{w:"மீண்டும் வருக",m:"உங்களை மீண்டும் பார்ப்பதில் மகிழ்ச்சி. இன்று நிறைய விற்பனை கிடைக்க வாழ்த்துகள்."});
 const o=document.createElement("div");o.className="wel"+(back?" again":" first");o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.setAttribute("aria-label",x.w+" "+name);
 const word=en?[...x.w].map((c,i)=>`<i style="--i:${back?i*.6:i}">${c===" "?"&nbsp;":c}</i>`).join(""):`<i style="--i:2">${x.w}</i>`;
 o.innerHTML=`${back?"":"<canvas class=\"fw\"></canvas>"}<b class="bar t"></b><b class="bar d"></b><div class="wcard"><div class="wsky"><span class="ray r1"></span><span class="ray r2"></span><span class="ray r3"></span><canvas></canvas>
<svg class="arch" viewBox="0 0 300 250" aria-hidden="true"><path class="g" d="M45 250V135a105 105 0 0 1 210 0V250" pathLength="100"/><path d="M45 250V135a105 105 0 0 1 210 0V250" pathLength="100"/></svg>
<span class="flash"></span><span class="wlogo"><img src="logo.webp" alt="ZH logo"><u></u></span></div>
<div class="wtxt"><p class="whi">${esc(hi)}</p><h2 class="wword${en?"":" ta"}" aria-label="${x.w}">${word}</h2><p class="wname">${esc(name)}</p><p class="wmsg">${x.m}</p><div class="wline"></div><p class="wfrom">${x.f}</p><p class="wsig">A.M Farhan</p><button class="btn cream">${x.b}</button></div></div>`;
 const old=document.activeElement;document.body.append(o);
 let run=true;const end=()=>{if(!run)return;run=false;if(audio)try{fade.gain.setTargetAtTime(0,audio.currentTime,.12);setTimeout(()=>audio.close(),700)}catch(e){}removeEventListener("keydown",key);o.classList.add("out");setTimeout(()=>{o.remove();if(old&&old.focus)old.focus()},480)};
 const key=e=>{if(e.key==="Escape")end()};addEventListener("keydown",key);if(back)o.addEventListener("click",end);else $("button",o).addEventListener("click",end);
 let fade;if(audio)try{const m=FX.mix(audio);fade=m.out;FX.sound(m,audio.currentTime+.05)}catch(e){}
 $("button",o).focus({preventScroll:true});
 if(matchMedia("(prefers-reduced-motion:reduce)").matches)return;
 if(!back)FX.show($(".fw",o),()=>run);
 /* gold dust: a burst when the logo lands, then a slow drift */
 const c=$(".wsky canvas",o),r=c.getBoundingClientRect(),W=c.offsetWidth,H=c.offsetHeight,k=Math.min(devicePixelRatio||1,2),g=c.getContext("2d");c.width=W*k;c.height=H*k;g.scale(k,k);
 const P=Array.from({length:70},(_,i)=>{const a=Math.random()*6.283,v=.5+Math.random()*2.6;return i<42?{x:W/2,y:H*.56,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.5,s:.7+Math.random()*1.7,t:1050,p:Math.random()*6}:{x:Math.random()*W,y:H+Math.random()*60,vx:(Math.random()-.5)*.2,vy:-.25-Math.random()*.5,s:.6+Math.random()*1.3,t:0,p:Math.random()*6,d:1}});
 const t0=performance.now();let last=t0;(function f(n){if(!run)return;const dt=Math.min((n-last)/16.7,3)||0;last=n;const e=n-t0;g.clearRect(0,0,W,H);for(const q of P){if(e<q.t)continue;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.d){if(q.y<-5){q.y=H+5;q.x=Math.random()*W}}else{q.vx*=1-.016*dt;q.vy=q.vy*(1-.016*dt)+.012*dt}const age=(e-q.t)/2600,a=q.d?.5+.35*Math.sin(e/420+q.p):Math.max(0,1-age)*(.75+.25*Math.sin(e/90+q.p));if(a<=0)continue;g.globalAlpha=a*.25;g.fillStyle="#ffb547";g.beginPath();g.arc(q.x,q.y,q.s*3,0,7);g.fill();g.globalAlpha=a;g.fillStyle="#ffe2b3";g.beginPath();g.arc(q.x,q.y,q.s,0,7);g.fill()}requestAnimationFrame(f)})(t0);
}
/* The owner can watch it any time: zh-seller.zhsurprise.workers.dev/?welcome=1 (nothing is saved) */
if(new URLSearchParams(location.search).get("welcome")==="1")welcomeFirst("Mr. Farhan",store.get("zh-lang")==="ta"?"ta":"en");
