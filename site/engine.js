/* ZH Invites – invite renderer. Needs i18n.js, templates.js, config.js */
(function(){
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rm=matchMedia("(prefers-reduced-motion:reduce)").matches;

function sample(tplId){
  const t=ZH_TPL.find(x=>x.id===tplId)||ZH_TPL[0],o=ZH_OCC[t.occ].d;
  const d=new Date();d.setDate(d.getDate()+60);const iso=d.toISOString().slice(0,10);
  const r=new Date(d);r.setDate(r.getDate()-14);
  return {tpl:t.id,lang:"en",a:o.a,b:o.b,intro:o.intro,request:o.request,quote:o.quote,quoteTr:o.quoteTr,quoteRef:o.quoteRef,letter:o.letter,
    date:iso,time:"16:30",venue:"Rosewood Grand Hall",address:"Galle Road, Colombo 03",map:"",prog:o.prog.map(x=>x.slice()),dress:o.dress,
    colors:[t.c.env,t.c.gold,t.c.acc,t.c.bg],rsvpBy:r.toISOString().slice(0,10),music:true,photos:[],
    show:{quote:true,letter:true,scratch:true,save:true,prog:true,venue:true,dress:true,gallery:false,rsvp:true},sample:true};
}

/* ---------- styles built from template colours ---------- */
function themeCSS(t){const c=t.c;return `:root{--bg:${c.bg};--ink:${c.ink};--acc:${c.acc};--gold:${c.gold};--env:${c.env};--env2:${c.env2};--script:"${t.script}",cursive;--head:"${t.head}",serif}`}

const PAT={
 star:"M48 6l12 30 30 12-30 12-12 30-12-30L6 48l30-12z|C48 48 14",
 mandala:"M48 8a40 40 0 1 0 .1 0|M48 20a28 28 0 1 0 .1 0|M48 8v80M8 48h80M20 20l56 56M76 20L20 76",
 kolam:"M48 10l38 38-38 38-38-38z|C48 48 6|C48 22 3|C48 74 3|C22 48 3|C74 48 3",
 lace:"M0 48q24-30 48 0t48 0|M0 0q24 30 48 0t48 0|C48 48 6",
 leaf:"M48 10c20 20 20 56 0 76-20-20-20-56 0-76z|M48 14v70",
 dots:"C24 24 3|C72 72 3|C72 24 1.5|C24 72 1.5"};
function patURL(name,light,dark){
  const parts=(PAT[name]||PAT.star).split("|");
  const el=parts.map(p=>p[0]==="C"?(([x,y,r])=>`<circle cx='${x}' cy='${y}' r='${r}'/>`)(p.slice(1).trim().split(" ")):`<path d='${p}'/>`).join("");
  const svg=`<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'><g fill='none' stroke-width='1.3'><g stroke='${light}' transform='translate(-.8 -.8)'>${el}</g><g stroke='${dark}'>${el}</g></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
function shade(hex,amt){let n=parseInt(hex.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(v+(amt>0?(255-v)*amt:v*amt))));return "#"+[f(r),f(g),f(b)].map(v=>v.toString(16).padStart(2,"0")).join("")}
function isDark(hex){const n=parseInt(hex.slice(1),16);return ((n>>16)*299+((n>>8&255)*587)+((n&255)*114))/1000<120}

/* ---------- openings ---------- */
function sealSVG(t,txt){
  let pts=[];for(let i=0;i<180;i++){const a=2*Math.PI*i/180,r=86+5*Math.sin(a*14)+2*Math.sin(a*5+1);pts.push((100+r*Math.cos(a)).toFixed(1)+" "+(100+r*Math.sin(a)).toFixed(1))}
  const d="M"+pts.join(" L")+"Z";
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="sb" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="${shade(t.c.acc,.25)}"/><stop offset=".55" stop-color="${t.c.acc}"/><stop offset="1" stop-color="${shade(t.c.acc,-.45)}"/></radialGradient><radialGradient id="sg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff4c2"/><stop offset=".5" stop-color="#e9b84a"/><stop offset="1" stop-color="#a8721c"/></radialGradient></defs>
  <path fill="url(#sb)" d="${d}"/><path class="sgold" fill="url(#sg)" d="${d}"/>
  <circle cx="100" cy="100" r="66" fill="none" stroke="rgba(255,230,180,.55)" stroke-width="2"/><circle cx="100" cy="100" r="58" fill="none" stroke="rgba(30,10,0,.3)" stroke-width="1.5" stroke-dasharray="2 5"/>
  <text x="100" y="${/[؀-ۿ]/.test(txt)?118:114}" text-anchor="middle" font-family="${/[؀-ۿ]/.test(txt)?"Amiri":t.script},serif" font-weight="700" font-size="${txt.length>5?34:44}" fill="rgba(255,235,190,.95)" stroke="rgba(40,15,0,.3)" stroke-width=".8">${esc(txt)}</text></svg>`;
}
function openingHTML(t,data,L){
  const a=(data.a||"").trim(),b=(data.b||"").trim();
  const ini=b?(a[0]||"")+" & "+(b[0]||""):(a[0]||"✦");
  const hint=`<p class="o-inv"><span>${esc(L.inv)}</span><span class="o-hint">${esc(L.tap)}</span></p>`;
  const flash=`<div class="o-flash"></div>`;
  if(t.open==="seal")return `<div class="op op-seal"><div class="o-emb"></div><div class="o-flap"></div><div class="o-rays"></div><button class="o-seal o-go" aria-label="${esc(L.tap)}">${sealSVG(t,ini)}</button>${hint}${flash}</div>`;
  if(t.open==="doors")return `<div class="op op-doors"><button class="o-gate o-go" aria-label="${esc(L.tap)}"><span class="o-door l"><i></i></span><span class="o-door r"><i></i></span><span class="o-badge">${sealSVG(t,ini)}</span></button>${hint}${flash}</div>`;
  if(t.open==="curtain")return `<div class="op op-curtain"><div class="o-spot"></div><div class="o-cur l"></div><div class="o-cur r"></div><div class="o-valance"></div><button class="o-cbtn o-go" aria-label="${esc(L.tap)}"><span class="o-names">${esc(a)}${b?"<i>&amp;</i>"+esc(b):""}</span></button>${hint}${flash}</div>`;
  return `<div class="op op-letter"><div class="o-emb"></div><button class="o-env o-go" aria-label="${esc(L.tap)}"><span class="o-back"></span><span class="o-card"><b>${esc(a)}${b?" &amp; "+esc(b):""}</b><small>${esc(L.inv)}</small></span><span class="o-front"></span><span class="o-lid"></span><span class="o-wax">${sealSVG(t,ini)}</span></button>${hint}${flash}</div>`;
}
const OPEN_CSS=`
.op{position:fixed;inset:0;z-index:50;display:grid;place-items:center;overflow:hidden;background:var(--env)}
.op.gone{opacity:0;transition:opacity 1.3s ease;pointer-events:none}
.o-emb{position:absolute;inset:0;opacity:.9}
.o-inv{position:absolute;bottom:11%;inset-inline:0;text-align:center;font:600 15px/1.5 var(--head);color:var(--oink);padding:0 20px;z-index:4}
.o-hint{display:block;font:400 14px var(--body);opacity:.75;margin-top:6px;animation:op-p 2s ease-in-out infinite}
@keyframes op-p{50%{opacity:.3}}
.o-flash{position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,#fffbe8,#fff3c4 40%,#ffe9a8);opacity:0;pointer-events:none;z-index:5}
.go .o-flash{animation:op-fl 1.1s ease-in forwards;animation-delay:var(--fd,1.9s)}
@keyframes op-fl{to{opacity:1}}
.o-go{border:0;padding:0;background:none;cursor:pointer}
.o-seal svg,.o-badge svg,.o-wax svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 10px 14px rgba(40,20,5,.45));transition:filter 1s}
.sgold{opacity:0;transition:opacity 1.1s}
.go .sgold{opacity:1}.go .o-seal svg,.go .o-badge svg{filter:drop-shadow(0 0 30px #ffd977) drop-shadow(0 0 70px #ffcf5a)}
/* seal */
.o-flap{position:absolute;top:0;left:-5%;right:-5%;height:52%;background:linear-gradient(180deg,var(--env2),var(--env));clip-path:polygon(0 0,100% 0,50% 100%);filter:drop-shadow(0 6px 10px rgba(0,0,0,.2))}
.o-seal{position:relative;z-index:2;width:min(200px,52vw);aspect-ratio:1;margin-top:4vh}
.o-rays{position:absolute;left:50%;top:calc(50% + 2vh);width:240vmax;height:240vmax;margin:-120vmax 0 0 -120vmax;background:repeating-conic-gradient(rgba(255,236,170,.9) 0 3deg,transparent 3deg 14deg);-webkit-mask:radial-gradient(circle,#000 8%,transparent 45%);mask:radial-gradient(circle,#000 8%,transparent 45%);opacity:0;transform:scale(.2);pointer-events:none;z-index:1}
.go .o-rays{animation:op-r 2.6s cubic-bezier(.3,.6,.2,1) .6s forwards}
@keyframes op-r{to{opacity:1;transform:scale(1.4) rotate(40deg)}}
/* doors */
.op-doors{perspective:1400px;background:linear-gradient(rgba(0,0,0,.15),rgba(0,0,0,.15)),var(--art) center/cover,var(--env)}
.o-gate{position:relative;width:min(360px,88vw);height:min(620px,74svh);transform-style:preserve-3d}
.o-door{position:absolute;top:0;bottom:0;width:50%;background:linear-gradient(160deg,var(--env2),var(--env));border:2px solid var(--gold);transition:transform 1.9s cubic-bezier(.6,.05,.25,1) .5s;overflow:hidden;box-shadow:inset 0 0 40px rgba(0,0,0,.25)}
.o-door.l{left:0;transform-origin:left center;border-radius:100% 0 0 0/40% 0 0 0}
.o-door.r{right:0;transform-origin:right center;border-radius:0 100% 0 0/0 40% 0 0}
.o-door::before{content:"";position:absolute;inset:9%;border:1px solid var(--gold);border-radius:inherit;opacity:.7}
.o-door::after{content:"";position:absolute;inset:0;background-image:var(--patd);background-size:64px;opacity:.55}
.o-door i{position:absolute;top:55%;width:9px;height:28px;border-radius:6px;background:var(--gold);z-index:2}
.l i{right:12px}.r i{left:12px}
.go .o-door.l{transform:rotateY(-110deg)}.go .o-door.r{transform:rotateY(110deg)}
.o-badge{position:absolute;left:50%;top:54%;width:96px;height:96px;margin:-48px 0 0 -48px;z-index:3;transition:opacity .6s .4s,transform .6s .4s}
.go .o-badge{opacity:0;transform:scale(1.3)}
.op-doors{--fd:1.7s}
/* curtain */
.op-curtain{background:radial-gradient(ellipse at 50% 40%,transparent,rgba(0,0,0,.55) 75%),var(--art) center/cover,var(--env)}
.o-spot{position:absolute;left:50%;top:-10%;width:120vw;height:120%;margin-left:-60vw;background:radial-gradient(ellipse 30% 60% at 50% 0%,rgba(255,240,200,.35),transparent 70%);pointer-events:none}
.o-cur{position:absolute;top:0;bottom:0;width:52%;z-index:3;background:repeating-linear-gradient(90deg,rgba(0,0,0,.35) 0,rgba(255,255,255,.08) 22px,rgba(0,0,0,.35) 44px),linear-gradient(180deg,var(--env2),var(--env));box-shadow:inset 0 -60px 80px rgba(0,0,0,.4);transition:transform 2.2s cubic-bezier(.65,.05,.3,1) .3s}
.o-cur.l{left:0;transform-origin:left top}.o-cur.r{right:0;transform-origin:right top}
.go .o-cur.l{transform:translateX(-92%) scaleX(.6)}.go .o-cur.r{transform:translateX(92%) scaleX(.6)}
.o-valance{position:absolute;top:0;left:0;right:0;height:70px;z-index:4;background:radial-gradient(ellipse 60px 40px at 60px 0,var(--env2) 98%,transparent) 0 0/120px 70px repeat-x;filter:drop-shadow(0 6px 8px rgba(0,0,0,.5));border-top:6px solid var(--gold)}
.o-cbtn{position:absolute;inset:0;z-index:4}
.o-names{position:absolute;left:0;right:0;top:40%;font:400 clamp(40px,12vw,64px)/1.1 var(--script);color:var(--gold);text-shadow:0 2px 20px rgba(0,0,0,.6);opacity:0;transition:opacity 1.2s 1.6s}
.o-names i{display:block;font-size:.5em;font-style:normal}
.go .o-names{opacity:1}
.op-curtain .o-inv{color:var(--gold)}
.go .o-inv{opacity:0;transition:opacity .4s}
.op-curtain{--fd:3.3s}
/* letter */
.op-letter{perspective:1200px}
.o-env{position:relative;width:min(330px,84vw);aspect-ratio:1.45;margin-top:-4vh;transform-style:preserve-3d}
.o-back,.o-front,.o-lid{position:absolute;left:0;right:0}
.o-back{inset:0;background:var(--env2);border-radius:6px;box-shadow:0 30px 60px -20px rgba(0,0,0,.45)}
.o-front{inset:0;z-index:3;background:linear-gradient(160deg,var(--env2),var(--env));clip-path:polygon(0 0,50% 56%,100% 0,100% 100%,0 100%);border-radius:6px}
.o-lid{top:0;height:62%;z-index:4;background:linear-gradient(180deg,var(--env),var(--env2));clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:top;transition:transform .9s ease .3s,z-index 0s .75s}
.go .o-lid{transform:rotateX(180deg);z-index:1}
.o-card{position:absolute;left:6%;right:6%;top:8%;height:84%;z-index:2;background:#fff;border-radius:4px;display:grid;place-content:center;text-align:center;padding:10px;box-shadow:0 4px 12px rgba(0,0,0,.12);transition:transform 1.2s cubic-bezier(.3,.7,.2,1) 1s}
.o-card b{font:400 clamp(26px,8vw,36px)/1.1 var(--script);color:var(--acc)}
.o-card small{font:500 13px var(--head);color:var(--ink);opacity:.7;margin-top:6px}
.go .o-card{transform:translateY(-62%)}
.o-wax{position:absolute;left:50%;top:50%;width:70px;height:70px;margin:-35px 0 0 -35px;z-index:5;transition:opacity .4s}
.go .o-wax{opacity:0}
.op-letter{--fd:2.4s}
`;

/* ---------- sections ---------- */
function fmtDate(iso,lang,opt){try{return new Intl.DateTimeFormat(lang,opt).format(new Date(iso+"T12:00:00"))}catch(e){return iso}}
function fmtTime(hm,lang){if(!hm)return"";const[h,m]=hm.split(":");try{return new Intl.DateTimeFormat(lang,{hour:"numeric",minute:"2-digit"}).format(new Date(2000,0,1,+h,+m))}catch(e){return hm}}
function body(t,d,L,lang){
  const S=d.show||{},a=esc(d.a),b=esc(d.b);
  const orn=`<svg class="orn" viewBox="0 0 160 20" aria-hidden="true"><path d="M0 10h62M98 10h62" stroke="currentColor"/><path d="M80 1l9 9-9 9-9-9z" fill="none" stroke="currentColor"/><circle cx="80" cy="10" r="2.5" fill="currentColor"/></svg>`;
  const day=fmtDate(d.date,lang,{weekday:"long"}),dt=fmtDate(d.date,lang,{day:"numeric",month:"long",year:"numeric"}),tm=fmtTime(d.time,lang);
  let h=`<section class="hero"><img src="${esc(t.art)}" alt="" onerror="this.remove()"><div class="hp" aria-hidden="true"></div><div class="ht">
  <p>${esc(d.intro)}</p><h1 class="nm">${a}${b?`<i>&amp;</i>${b}`:""}</h1><p>${esc(d.request)}</p>
  <button class="down" aria-label="Scroll"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button></div>${d.sample?`<p class="samp">Sample text · edit everything in the editor</p>`:""}</section>`;
  if(S.quote&&d.quote)h+=`<section class="s rv">${orn}<p class="qt" dir="auto">${esc(d.quote)}</p>${d.quoteTr?`<p class="tr">${esc(d.quoteTr)}</p>`:""}${d.quoteRef?`<p class="ref">${esc(d.quoteRef)}</p>`:""}</section>`;
  if(S.letter&&d.letter)h+=`<section class="s rv"><div class="letter"><p dir="auto">${esc(d.letter).replace(/\n/g,"<br>")}</p><p class="sig">${a}${b?" &amp; "+b:""}</p></div></section>`;
  if(S.scratch)h+=`<section class="s rv"><h2>${esc(L.scrT)}</h2><div class="scr"><div class="under"><div><small>${esc(day)}</small><b>${esc(dt)}</b><span>${esc(tm)}</span></div></div><canvas aria-label="${esc(L.scrS)}" tabindex="0"></canvas></div><p class="sub">${esc(L.scrS)}</p></section>`;
  if(S.save){h+=`<section class="s rv"><h2>${esc(L.save)}</h2><div class="cal"><h3>${esc(fmtDate(d.date,lang,{month:"long",year:"numeric"}))}</h3><div class="g">${calGrid(d.date,lang)}</div></div>
  <a class="btn" target="_blank" rel="noopener" href="${calLink(d)}">${esc(L.addCal)}</a>
  <div class="cd"><div><b data-cd="d">0</b><small>${esc(L.d)}</small></div><div><b data-cd="h">0</b><small>${esc(L.h)}</small></div><div><b data-cd="m">0</b><small>${esc(L.m)}</small></div><div><b data-cd="s">0</b><small>${esc(L.s)}</small></div></div></section>`}
  if(S.prog&&d.prog&&d.prog.length)h+=`<section class="s rv"><h2>${esc(L.prog)}</h2><ol class="tl">${d.prog.map(r=>`<li><time>${esc(r[0])}</time><div><b>${esc(r[1])}</b><span>${esc(r[2]||"")}</span></div></li>`).join("")}</ol></section>`;
  if(S.venue&&d.venue){const m=/^https?:\/\//i.test(d.map||"")?d.map:("https://maps.google.com/?q="+encodeURIComponent(d.venue+" "+(d.address||"")));
    h+=`<section class="s rv"><h2>${esc(L.ven)}</h2><div class="venue"><div class="map"><svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"><path d="M-10 120C80 110 140 60 220 70s150 40 200 20"/><path d="M60 -10l40 190"/><path d="M300 -10l-30 190"/></g><path d="M200 40c-12 0-22 10-22 22 0 17 22 38 22 38s22-21 22-38c0-12-10-22-22-22z" fill="var(--acc)"/><circle cx="200" cy="62" r="7" fill="#fff"/></svg></div><div class="vt"><b>${esc(d.venue)}</b><p>${esc(d.address)}</p><p>${esc(day)}, ${esc(dt)} · ${esc(tm)}</p><a class="btn" href="${esc(m)}" target="_blank" rel="noopener">${esc(L.dir)}</a></div></div></section>`}
  if(S.gallery&&d.photos&&d.photos.length)h+=`<section class="s rv"><h2>${esc(L.gal)}</h2><div class="gal">${d.photos.map(p=>`<img src="${esc(p)}" alt="" loading="lazy">`).join("")}</div></section>`;
  if(S.dress&&d.dress)h+=`<section class="s rv"><h2>${esc(L.dress)}</h2><div class="dc">${(d.colors||[]).map(c=>/^#[0-9a-f]{3,8}$/i.test(c)?`<i style="background:${c}"></i>`:"").join("")}</div><p class="sub">${esc(d.dress)}</p></section>`;
  if(S.rsvp)h+=`<section class="s rv rs"><h2>${esc(L.join)}</h2>${d.rsvpBy?`<p class="sub">${esc(L.by.replace("{d}",fmtDate(d.rsvpBy,lang,{day:"numeric",month:"long",year:"numeric"})))}</p>`:""}
  <form class="rf"><label>${esc(L.nmL)}<input name="n" required autocomplete="name" maxlength="80"></label>
  <div class="ch"><button type="button" data-a="yes" aria-pressed="true">${esc(L.yes)}</button><button type="button" data-a="no" aria-pressed="false">${esc(L.no)}</button></div>
  <label class="cl">${esc(L.cnt)}<select name="c">${[1,2,3,4,5,6,7,8].map(n=>`<option>${n}</option>`).join("")}</select></label>
  <label>${esc(L.msgL)}<input name="m" maxlength="300"></label><button class="btn">${esc(L.send)}</button></form><p class="thx" hidden></p></section>`;
  h+=`<footer><a class="mk" href="https://zh-invites.zhsurprise.workers.dev/?from=invite" target="_blank" rel="noopener">${esc(L.foot)}. Make yours</a></footer>`;
  return h;
}
function calGrid(iso,lang){const d=new Date(iso+"T12:00:00"),y=d.getFullYear(),m=d.getMonth(),first=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();
  const wk=[...Array(7)].map((_,i)=>{try{return new Intl.DateTimeFormat(lang,{weekday:"narrow"}).format(new Date(2023,0,1+i))}catch(e){return"SMTWTFS"[i]}});
  let h=wk.map(w=>`<span class="w">${esc(w)}</span>`).join("")+"<span></span>".repeat(first);for(let i=1;i<=n;i++)h+=`<span class="${i===d.getDate()?"on":""}">${i}</span>`;return h}
function calLink(d){const s=String(d.date||"").replace(/\D/g,"").slice(0,8)+"T"+((String(d.time||"12:00").replace(/\D/g,"")||"1200").padStart(4,"0").slice(0,4))+"00";
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent((d.a||"")+(d.b?" & "+d.b:""))+"&dates="+s+"/"+s+"&location="+encodeURIComponent((d.venue||"")+", "+(d.address||""))}

const BODY_CSS=`
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 var(--body);overflow-x:clip}
body.lock{overflow:hidden;height:100svh}
h2{font:600 clamp(28px,8vw,38px)/1.15 var(--head);margin:0 0 14px;text-align:center;color:var(--acc)}
.hero{position:relative;height:100svh;overflow:hidden;display:grid;place-items:center;background:linear-gradient(180deg,var(--env2),var(--bg))}
.hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.22);transition:transform 9s cubic-bezier(.2,.6,.2,1)}
.opened .hero img{transform:scale(1.08)}
.hero img{translate:calc(var(--px,0)*-22px) calc(var(--py,0)*-16px)}
.hp{position:absolute;inset:-20px;z-index:1;pointer-events:none;translate:calc(var(--px,0)*12px) calc(var(--py,0)*9px);background-image:radial-gradient(circle,rgba(255,236,180,.9) 0 1.5px,transparent 2.5px),radial-gradient(circle,rgba(255,236,180,.6) 0 1px,transparent 2px),radial-gradient(circle,rgba(255,255,255,.7) 0 1px,transparent 2px);background-size:140px 160px,90px 110px,210px 190px;background-position:10px 20px,50px 70px,120px 30px;animation:twk 4s ease-in-out infinite alternate;mix-blend-mode:screen}
@keyframes twk{from{opacity:.35}to{opacity:.9}}
.ht{transform:perspective(900px) rotateY(calc(var(--px,0)*8deg)) rotateX(calc(var(--py,0)*-6deg)) translateZ(0);translate:calc(var(--px,0)*10px) calc(var(--py,0)*8px);transition:transform .2s ease-out}
.hero::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 42% 36% at 50% 46%,var(--glow),transparent 72%),linear-gradient(transparent 72%,var(--bg))}
.ht{position:relative;z-index:2;text-align:center;margin-top:-4vh;padding:0 18px;max-width:330px}
.ht p{margin:0;font:500 15px/1.5 var(--head);color:var(--hink)}
.nm{font:400 clamp(46px,14vw,72px)/1.02 var(--script);color:var(--hacc);margin:10px 0;text-shadow:0 2px 16px var(--glow);overflow-wrap:anywhere}
.nm i{display:block;font-size:.5em;font-style:normal;color:var(--gold)}
.ht>*{opacity:0;transform:translateY(14px);transition:opacity 1.4s,transform 1.4s}
.opened .ht>*{opacity:1;transform:none}
.opened .ht>:nth-child(1){transition-delay:1s}.opened .ht>:nth-child(2){transition-delay:1.6s}.opened .ht>:nth-child(3){transition-delay:2.3s}.opened .ht>:nth-child(4){transition-delay:3s}
.down{display:block;margin:22px auto 0;width:44px;height:44px;border-radius:50%;border:1px solid var(--hink);background:rgba(255,255,255,.35);cursor:pointer;animation:bob 2s ease-in-out infinite}
@keyframes bob{50%{translate:0 6px}}
.down svg{width:18px;stroke:var(--hink);fill:none;stroke-width:2}
.samp{position:absolute;bottom:14px;inset-inline:0;text-align:center;font-size:13px;color:var(--hink);z-index:2;opacity:.8}
section.s{padding:60px 20px;max-width:560px;margin:0 auto;text-align:center}
.rv{opacity:0;transform:translateY(24px);transition:opacity 1s,transform 1s}.rv.in{opacity:1;transform:none}
.orn{display:block;width:160px;height:20px;margin:0 auto 22px;color:var(--gold)}
.qt{font:400 23px/1.8 Amiri,var(--head);color:var(--acc);margin:0 0 12px}
.tr{font:italic 500 18px/1.6 var(--head);margin:0 0 6px}
.ref{font-size:13px;opacity:.7;margin:0}
.letter{background:#fff;border-radius:6px;padding:28px 22px;box-shadow:0 20px 40px -22px rgba(0,0,0,.3);position:relative;text-align:start;color:#3a3230}
.letter::before{content:"";position:absolute;inset:8px;border:1px solid var(--gold);opacity:.45;border-radius:3px;pointer-events:none}
.letter p{margin:0 0 12px}
.sig{font:400 30px var(--script);color:var(--acc);margin:0!important}
.scr{position:relative;width:min(300px,86vw);aspect-ratio:1/1.05;margin:0 auto 14px}
.under{position:absolute;inset:0;display:grid;place-content:center;background:#fff;clip-path:path("M150 285C60 220 8 170 8 98 8 48 46 12 92 12c28 0 47 14 58 34 11-20 30-34 58-34 46 0 84 36 84 86 0 72-52 122-142 187z");text-align:center;color:#3a3230}
.under small{font:600 15px var(--head);opacity:.7}.under b{display:block;font:400 34px/1.1 var(--script);color:var(--acc);margin:6px 10px;max-width:220px}.under span{font:600 17px var(--head)}
.scr canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;transition:opacity .8s}
.scr.done canvas{opacity:0;pointer-events:none}
.sub{font-size:15px;opacity:.75;margin:0}
.cal{background:#fff;color:#3a3230;border-radius:10px;padding:22px 16px;box-shadow:0 20px 40px -24px rgba(0,0,0,.3)}
.cal h3{font:400 38px/1.1 var(--script);color:var(--acc);margin:0 0 14px}
.g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;font-size:14px}.g span{padding:7px 0;position:relative;z-index:0}.g .w{font-size:13px;opacity:.55}
.g .on{color:#fff;font-weight:600}.g .on::before{content:"";position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:var(--acc);z-index:-1;box-shadow:0 0 0 4px color-mix(in srgb,var(--gold) 30%,transparent)}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 24px;border-radius:24px;background:var(--acc);color:#fff;text-decoration:none;font-weight:500;border:0;cursor:pointer;margin-top:18px;font-size:16px}
.cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:26px}
.cd div{position:relative;background:linear-gradient(180deg,#2b2226 0 50%,#1d1619 50% 100%);color:#fff;border-radius:12px;padding:16px 0 10px;box-shadow:0 14px 26px -14px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.12);perspective:300px}
.cd div::after{content:"";position:absolute;left:0;right:0;top:calc(50% - 10px);height:1px;background:rgba(0,0,0,.6);box-shadow:0 1px 0 rgba(255,255,255,.06)}
.cd b{display:block;font:600 34px/1 var(--head);color:var(--gold);transform-origin:50% 60%;backface-visibility:hidden}
.cd b.fl{animation:flipd .55s cubic-bezier(.3,1.3,.5,1)}
@keyframes flipd{0%{transform:rotateX(-100deg);opacity:.3}100%{transform:none;opacity:1}}
.cd small{font-size:13px;opacity:.7;display:block;margin-top:8px}
.tl{list-style:none;margin:0;padding:0;text-align:start;position:relative}
.tl::before{content:"";position:absolute;top:8px;bottom:8px;inset-inline-start:86px;width:1px;background:var(--gold);opacity:.6}
.tl li{display:grid;grid-template-columns:74px minmax(0,1fr);gap:26px;padding:12px 0;position:relative}
.tl li::after{content:"";position:absolute;inset-inline-start:82px;top:20px;width:9px;height:9px;border-radius:50%;background:var(--gold);box-shadow:0 0 0 4px var(--bg)}
.tl time{font:600 16px var(--head);color:var(--acc);text-align:end}
.tl b{display:block;font:600 20px/1.25 var(--head)}.tl span{font-size:15px;opacity:.75}
.venue{border-radius:14px;overflow:hidden;background:#fff;color:#3a3230;box-shadow:0 20px 40px -24px rgba(0,0,0,.35)}
.map{height:160px;background:color-mix(in srgb,var(--env2) 60%,#fff)}.map svg{width:100%;height:100%}
.vt{padding:20px}.vt b{display:block;font:600 23px/1.2 var(--head);color:var(--acc)}.vt p{margin:4px 0 0;opacity:.75}
.gal{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.gal img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px}
.dc{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:6px 0 12px}.dc i{width:44px;height:44px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}
.rs form{background:#fff;color:#3a3230;border-radius:14px;padding:24px 18px;text-align:start;margin-top:18px;box-shadow:0 20px 40px -24px rgba(0,0,0,.35)}
.rs label{display:block;font-size:14px;margin:0 0 14px}
.rs input,.rs select{display:block;width:100%;min-height:48px;margin-top:5px;padding:0 14px;border:1px solid #ddd;border-radius:10px;font:16px var(--body);background:#fff;color:#222}
.ch{display:flex;gap:8px;margin:0 0 14px}.ch button{flex:1;min-height:48px;border-radius:10px;border:1.5px solid var(--acc);background:#fff;color:var(--acc);cursor:pointer;font:inherit}
.ch button[aria-pressed=true]{background:var(--acc);color:#fff}
.rs .btn{width:100%;margin-top:4px}
.thx{font:500 20px/1.5 var(--head);color:var(--acc);padding:20px 0}
.rf input,.rf select,.rf textarea{box-sizing:border-box;max-width:100%}footer .mk{color:inherit;display:inline-block;padding:14px 18px;text-underline-offset:4px}footer{text-align:center;font-size:14px;opacity:.75;padding:30px 0 90px}
.wm{position:fixed;z-index:70;bottom:0;left:0;right:0;background:rgba(0,0,0,.72);color:#fff;text-align:center;font:500 13px/1.4 system-ui,sans-serif;padding:8px 12px;pointer-events:none}
.wmx{position:fixed;inset:0;z-index:69;pointer-events:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='160'%3E%3Ctext x='10' y='90' transform='rotate(-24 110 80)' font-family='sans-serif' font-size='18' font-weight='700' fill='rgba(0,0,0,0.09)'%3EZH INVITES PREVIEW%3C/text%3E%3C/svg%3E")}
#snd{position:fixed;bottom:16px;inset-inline-end:14px;z-index:60;width:48px;height:48px;border-radius:50%;border:1px solid rgba(0,0,0,.15);background:rgba(255,255,255,.9);display:none;place-items:center;cursor:pointer}
.opened #snd{display:grid}#snd svg{width:22px;height:22px;stroke:var(--acc);fill:none;stroke-width:1.8}
.lsw{position:fixed;top:max(10px,env(safe-area-inset-top));inset-inline-end:10px;z-index:60}
.lsw select{min-height:40px;border-radius:20px;border:1px solid rgba(0,0,0,.15);background:rgba(255,255,255,.88);padding:0 10px;font:14px var(--body);color:#333}
:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
`;

/* ---------- behaviour ---------- */
let audio=null;
function pad(){try{const ac=new (window.AudioContext||window.webkitAudioContext)(),g=ac.createGain();g.gain.value=0;g.connect(ac.destination);
 const ch=[[196,246.9,293.7],[174.6,220,261.6],[164.8,207.7,246.9],[174.6,220,293.7]];let i=0;
 const play=()=>{const t=ac.currentTime;ch[i%4].forEach(f=>[1,2].forEach(m=>{const o=ac.createOscillator(),v=ac.createGain();o.type=m===1?"sine":"triangle";o.frequency.value=f*m;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(m===1?.05:.012,t+1.5);v.gain.linearRampToValueAtTime(0,t+4.2);o.connect(v).connect(g);o.start(t);o.stop(t+4.3)}));
  const b=ac.createOscillator(),bg=ac.createGain();b.frequency.value=[1175,1047,988,1047][i%4];bg.gain.setValueAtTime(0,t+.5);bg.gain.linearRampToValueAtTime(.03,t+.55);bg.gain.exponentialRampToValueAtTime(.0001,t+2.5);b.connect(bg).connect(g);b.start(t+.5);b.stop(t+2.6);i++};
 play();setInterval(play,4000);g.gain.linearRampToValueAtTime(.9,ac.currentTime+3);
 [880,1175,1568,1760,2349].forEach((f,k)=>{const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+.4+k*.16;o.frequency.value=f;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.05,t+.03);v.gain.exponentialRampToValueAtTime(.0001,t+2.2);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+2.3)});
 audio={ac,g,on:true}}catch(e){}}

function scratch(box){const cv=box.querySelector("canvas"),cx=cv.getContext("2d");
 const heart=new Path2D("M150 285C60 220 8 170 8 98 8 48 46 12 92 12c28 0 47 14 58 34 11-20 30-34 58-34 46 0 84 36 84 86 0 72-52 122-142 187z");
 const paint=()=>{const r=box.getBoundingClientRect(),dpr=devicePixelRatio||1;if(!r.width)return;cv.width=r.width*dpr;cv.height=r.height*dpr;const sc=r.width/300*dpr;cx.setTransform(sc,0,0,sc,0,0);
  const gr=cx.createLinearGradient(0,0,300,300);gr.addColorStop(0,"#f6dd94");gr.addColorStop(.45,"#c9973f");gr.addColorStop(.7,"#f3d68a");gr.addColorStop(1,"#a8721c");
  cx.fillStyle=gr;cx.fill(heart);cx.fillStyle="rgba(255,255,255,.2)";for(let k=0;k<160;k++){cx.beginPath();cx.arc(Math.random()*300,Math.random()*290,Math.random()*1.6,0,7);cx.fill()}};
 const ro=new ResizeObserver(()=>{if(!box.classList.contains("done"))paint()});ro.observe(box);
 let down=false,n=0;
 const go=e=>{if(!down)return;const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*300,y=(e.clientY-r.top)/r.width*300;
  cx.globalCompositeOperation="destination-out";cx.beginPath();cx.arc(x,y,24,0,7);cx.fill();cx.globalCompositeOperation="source-over";
  if(++n%12===0){const dd=cx.getImageData(0,0,cv.width,cv.height).data;let a=0,t=0;for(let k=3;k<dd.length;k+=64){t++;if(dd[k]>0)a++}if(a/t<.22)box.classList.add("done")}};
 cv.addEventListener("pointerdown",e=>{down=true;cv.setPointerCapture(e.pointerId);go(e)});cv.addEventListener("pointermove",go);
 cv.addEventListener("pointerup",()=>down=false);cv.addEventListener("pointercancel",()=>down=false);
 cv.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")box.classList.add("done")})}

function countdown(d){const els=document.querySelectorAll("[data-cd]");if(!els.length)return;const target=new Date(d.date+"T"+(d.time||"12:00")+":00").getTime();
 const p=v=>String(v).padStart(2,"0");const tick=()=>{const s=Math.max(0,Math.floor((target-Date.now())/1000));const v={d:Math.floor(s/86400),h:p(Math.floor(s%86400/3600)),m:p(Math.floor(s%3600/60)),s:p(s%60)};els.forEach(e=>{const nv=String(v[e.dataset.cd]);if(e.textContent!==nv){e.textContent=nv;e.classList.remove("fl");void e.offsetWidth;e.classList.add("fl")}})};tick();setInterval(tick,1000)}

/* ---------- public API ---------- */
window.ZHRender=function(root,data,opts){
 opts=opts||{};const t=ZH_TPL.find(x=>x.id===data.tpl)||ZH_TPL[0];
 const lang=ZH_L[data.lang]?data.lang:"en",L=ZH_L[lang];
 document.documentElement.lang=lang;document.documentElement.dir=ZH_RTL.includes(lang)?"rtl":"ltr";
 const dark=isDark(t.c.env),heroDark=["christian-classic","eng-velvet","bday-gold","custom-luxe","eid-lantern","nikah-emerald"].includes(t.id);
 const vars=`:root{--body:"Jost","Noto Sans Tamil","Noto Sans Sinhala","Noto Sans Devanagari","Noto Sans Malayalam","Noto Sans Bengali",Amiri,system-ui,sans-serif;--oink:${dark?shade(t.c.gold,.35):shade(t.c.acc,-.1)};--patd:${patURL(t.pat,"rgba(255,255,255,.35)",t.c.gold)};
 --glow:${heroDark?"rgba(0,0,0,.45)":"rgba(255,248,235,.75)"};--hink:${heroDark?"#f6ead2":shade(t.c.ink,.1)};--hacc:${heroDark?t.c.gold:t.c.acc};--art:url('${t.art}')}
 .o-emb{background-image:${patURL(t.pat,dark?"rgba(255,255,255,.12)":"rgba(255,255,255,.7)",dark?shade(t.c.env,.18):shade(t.c.env,-.14))}}`;
 let st=document.getElementById("zh-st");if(!st){st=document.createElement("style");st.id="zh-st";document.head.appendChild(st)}
 st.textContent=themeCSS(t)+vars+BODY_CSS+OPEN_CSS;
 document.body.className="lock";
 root.innerHTML=(opts.skipOpen?"":openingHTML(t,data,L))+`<main>${body(t,data,L,lang)}</main>`+
  `<button id="snd" aria-label="Sound"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="w" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg></button>`+
  (opts.langs?`<div class="lsw"><select aria-label="Language">${opts.langs.map(l=>`<option value="${l}"${l===lang?" selected":""}>${esc(ZH_LANGS[l])}</option>`).join("")}</select></div>`:"")+
  (opts.watermark?`<div class="wmx"></div><div class="wm">${esc(L.wm)}</div>`:"");
 const op=root.querySelector(".op");
 const reveal=()=>{document.body.classList.remove("lock");document.body.classList.add("opened")};
 if(op){const go=op.querySelector(".o-go");go.addEventListener("click",()=>{if(op.classList.contains("go"))return;op.classList.add("go");if(data.music!==false&&!opts.mute)pad();
   const ms=rm?100:({seal:3200,doors:2900,curtain:4500,letter:3600})[t.open];setTimeout(()=>{reveal();op.classList.add("gone");setTimeout(()=>op.remove(),1400)},ms)})}
 else reveal();
 const sd=root.querySelector("#snd");sd.onclick=()=>{if(!audio){pad();return}audio.on=!audio.on;audio.g.gain.linearRampToValueAtTime(audio.on?.9:0,audio.ac.currentTime+.5);sd.querySelector(".w").style.display=audio.on?"":"none"};
 const dn=root.querySelector(".down");if(dn)dn.onclick=()=>{const s=root.querySelector("section.s");s&&s.scrollIntoView({behavior:rm?"auto":"smooth"})};
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});
 root.querySelectorAll(".rv").forEach(s=>io.observe(s));
 root.querySelectorAll(".scr").forEach(scratch);countdown(data);
 const hero=root.querySelector(".hero");if(hero&&!rm){let tx=0,ty=0,cx=0,cy=0;
  const set=(x,y)=>{tx=Math.max(-1,Math.min(1,x));ty=Math.max(-1,Math.min(1,y))};
  hero.addEventListener("pointermove",e=>{const r=hero.getBoundingClientRect();set((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1)});
  hero.addEventListener("pointerleave",()=>set(0,0));
  if(!window.__zhOri){window.__zhOri=1;addEventListener("deviceorientation",e=>{if(e.gamma!=null)window.__zhTilt=[e.gamma/30,(e.beta-45)/30]})}
  (function lp(){if(!hero.isConnected)return;if(window.__zhTilt)set(window.__zhTilt[0],window.__zhTilt[1]);cx+=(tx-cx)*.08;cy+=(ty-cy)*.08;hero.style.setProperty("--px",cx.toFixed(3));hero.style.setProperty("--py",cy.toFixed(3));requestAnimationFrame(lp)})()}
 const ls=root.querySelector(".lsw select");if(ls)ls.onchange=()=>{data.lang=ls.value;ZHRender(root,data,Object.assign({},opts,{skipOpen:true}))};
 const f=root.querySelector(".rf");if(f){let ans="yes";
  f.querySelectorAll(".ch button").forEach(b=>b.onclick=()=>{ans=b.dataset.a;f.querySelectorAll(".ch button").forEach(x=>x.setAttribute("aria-pressed",x===b));f.querySelector(".cl").hidden=ans==="no"});
  f.onsubmit=async e=>{e.preventDefault();const n=f.n.value.trim();const row={name:n,attending:ans==="yes",guests:ans==="yes"?+f.c.value:0,message:f.m.value.trim()};
   const btn=f.querySelector(".btn");btn.disabled=true;
   try{if(opts.onRSVP)await opts.onRSVP(row)}catch(err){btn.disabled=false;btn.textContent="Couldn't send. Check your connection and try again.";return}
   const th=root.querySelector(".thx");th.textContent=L[ans==="yes"?"thxY":"thxN"].replace("{n}",n);f.hidden=true;th.hidden=false}}
};
window.ZHSample=sample;
})();
