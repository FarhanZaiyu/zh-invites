"use strict";
/* shared by the Seller app and the Admin app */
const SUPA="https://ntabqyjhrfhjybzuuzem.supabase.co",KEY="sb_publishable_w4ThDCkjCDMtYe5PVfDGvQ_gXJZxQ5j";
const sb=supabase.createClient(SUPA,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const money=(v,c)=>(c==="USD"?"$":"LKR ")+Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const PROD={invites:"ZH Invites",surprise:"ZH SURPRISE",museum:"ZH 3D Love Museum",books:"ZH Books",bill:"ZH Bill Pro"};
const pname=x=>(PROD[x.product]||x.pn||x.product)+(x.plan==="premium"?" Premium":x.product==="bill"&&x.plan?" · 1 "+x.plan:"");
/* a seller's own link of a product. A WhatsApp link gets the code inside the message, every other link gets ?ref=CODE */
const refLink=(url,code,name)=>{try{const u=new URL(url);if(/(^|\.)(wa\.me|whatsapp\.com)$/.test(u.hostname))u.searchParams.set("text",((u.searchParams.get("text")||"Hi, I want "+(name||"this product")+".")+" (Seller code: "+code+")").trim());else u.searchParams.set("ref",code);return u.href}catch(e){return url}};
const day=d=>new Date(d).toLocaleDateString("en-GB",{day:"numeric",month:"short"});
const when=d=>new Date(d).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit",hour12:true});
const svg=(p,s=24,w=1.8,c="")=>`<svg aria-hidden="true" class="${c}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I={mail:'<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/>',gear:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',bell:'<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21.500h4"/>',doc:'<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7"/>',chat:'<path d="M4 5h16v11H10l-5 4v-4H4z"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',out:'<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>',bin:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',gift:'<path d="M4 9h16v11H4zM3 5h18v4H3zM12 5v15"/>',bars:'<path d="M5 20V11M12 20V5M19 20v-6"/>',wallet:'<path d="M3 7h18v13H3zM3 7l13-3v3M16 13h5"/>',home:'<path d="M4 11l8-7 8 7v9H4z"/>',order:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-4 4-5.5 7.5-5.500s6.7 1.5 7.5 5.5"/>',phone:'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 17.500h2"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>',go:'<path d="M5 12h14M13 6l6 6-6 6"/>',back:'<path d="M15 5l-7 7 7 7"/>',next:'<path d="M9 5l7 7-7 7"/>',tick:'<path d="M5 12.500l4.5 4.500L19.5 7"/>',bank:'<path d="M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.600L7 7M17 17l1.4 1.400M18.4 5.600L17 7M7 17l-1.4 1.4"/>',moon:'<path d="M20 14.500A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.500z"/>'};
const SW=()=>`<button class="sw dn" role="switch" aria-label="Light screen" data-a="theme"><span>${svg(I.sun,20,1.8,"sun")}${svg(I.moon,19,1.8,"moon")}</span></button>`;
function theme(l){document.documentElement.classList.toggle("light",l);store.set("zh-light",l?"1":"");$$(".sw").forEach(b=>b.setAttribute("aria-checked",l))}
document.documentElement.classList.toggle("light",store.get("zh-light")==="1");
let toastT;function toast(m){let t=$("#toast");if(!t){t=document.createElement("div");t.id="toast";t.setAttribute("role","status");document.body.append(t)}t.textContent=m;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),3200)}
async function copy(v,msg){try{await navigator.clipboard.writeText(v)}catch(e){const a=document.createElement("textarea");a.value=v;document.body.append(a);a.select();document.execCommand("copy");a.remove()}toast(msg)}
function sheet(html){closeSheet();const s=document.createElement("div");s.className="sheet";s.setAttribute("role","dialog");s.setAttribute("aria-modal","true");s.innerHTML=`<div>${html}</div>`;s.addEventListener("click",e=>{if(e.target===s)closeSheet()});document.body.append(s);const f=$("input,button",s);if(f)f.focus({preventScroll:true});return s}
function closeSheet(){$$(".sheet").forEach(x=>x.remove())}
const field=(id,label,o={})=>`<label class="fld"><span class="dn">${o.ic?`<span class="ic">${svg(o.ic)}</span>`:""}<span class="in"><span>${esc(label)}</span><input id="${id}" type="${o.type||"text"}" value="${esc(o.value||"")}" inputmode="${o.mode||"text"}" autocomplete="${o.ac||"off"}" maxlength="${o.max||80}"></span></span></label>`;
async function auth(body){const {data:{session}}=await sb.auth.getSession();const r=await fetch(SUPA+"/functions/v1/seller-auth",{method:"POST",headers:{"Content-Type":"application/json",apikey:KEY,...(session?{Authorization:"Bearer "+session.access_token}:{})},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"failed");return d}
async function rpc(n,a){const {data,error}=await sb.rpc(n,a);if(error)throw new Error(error.message||"failed");return data}
const native=()=>window.ZHNative;
function setPoll(tok){try{if(native()&&tok)native().setPoll(tok)}catch(e){}}
function stopPoll(){try{if(native())native().setPoll("")}catch(e){}}
/* round sign-in dial: ring grows with each step, then closes */
const dialHtml=()=>`<div class="dial dn" id="dial"><svg class="ring spin" width="178" height="178" viewBox="0 0 178 178" aria-hidden="true"><circle cx="89" cy="89" r="78" pathLength="100"/></svg><span class="hub up" id="hub"><img src="logo.webp" alt="ZH logo"></span></div>`;
function ring(p,done){const c=$(".ring circle"),s=$(".ring");if(!c)return;c.style.strokeDashoffset=100-p;c.style.opacity=p?1:0;if(done){s.classList.remove("spin");$("#hub").innerHTML=`<svg class="tick" aria-hidden="true" width="58" height="58" viewBox="0 0 24 24" fill="none" stroke="var(--a)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I.tick}</svg>`}}
const goHtml=l=>`<button class="go up press" id="go" aria-label="${esc(l)}">${svg(I.go,28,2)}</button>`;
const busyRing='<svg class="fast" aria-hidden="true" width="86" height="86" viewBox="0 0 86 86"><circle cx="43" cy="43" r="41" fill="none" stroke="var(--a)" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="28 72"/></svg>';
function goBusy(b,l){const g=$("#go");if(!g)return;g.disabled=b;g.innerHTML=b?busyRing:svg(I.go,28,2)}
const wait=ms=>new Promise(r=>setTimeout(r,ms));

/* one line of the Settings page */
const setRow=(ic,label,sub,a,right="",tag="button",attr="")=>`<${tag} class="set" ${a?`data-a="${a}"`:""} ${attr}><span class="ic">${svg(ic)}</span><span>${label}${sub?`<small>${sub}</small>`:""}</span>${right||(tag==="div"?"":`<i style="color:var(--m);display:flex">${svg(I.next,20)}</i>`)}</${tag}>`;
const setCard=(h,rows)=>`<h2 class="b" style="font-size:18px;margin:26px 0 10px">${h}</h2><div class="card list" style="padding:2px 16px">${rows.join("")}</div>`;

const mr=(n,ta,tt)=>{n=String(n||"").trim();return !n||/^(mr|mrs|ms|miss|dr|திரு)\b\.?/i.test(n)||n.startsWith("திரு")?n:(tt==="Ms"?"Ms. ":ta?"திரு. ":"Mr. ")+n};
