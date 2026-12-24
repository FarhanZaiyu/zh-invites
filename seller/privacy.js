"use strict";
(function(){var g=function(k){try{return localStorage.getItem(k)}catch(e){return null}},$=function(i){return document.getElementById(i)};
if(g("zh-light")==="1")document.documentElement.classList.add("light");
var q=new URLSearchParams(location.search).get("lang"),L=q==="ta"||(!q&&g("zh-lang")==="ta")?"ta":"en";
function show(){document.querySelectorAll("article").forEach(function(a){a.hidden=a.dataset.l!==L});document.documentElement.lang=L;$("lg").textContent=L==="en"?"தமிழ்":"English";$("bk").innerHTML='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'+(L==="en"?"Back":"பின்")}
$("lg").onclick=function(){L=L==="en"?"ta":"en";show();scrollTo(0,0)};$("bk").onclick=function(){if(history.length>1&&document.referrer.indexOf(location.origin)===0)history.back();else location.href="/"};show()})();
