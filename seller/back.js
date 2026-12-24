"use strict";
(function(){var q=new URLSearchParams(location.search),p=new URLSearchParams();
if(/^[0-9a-f-]{36}$/.test(q.get("g")||""))p.set("g",q.get("g"));else p.set("e",/^[a-z_]{3,12}$/.test(q.get("e")||"")?q.get("e"):"failed");
var u=q.get("m")==="app"?"zhseller://auth-callback?"+p:"/?"+p;document.getElementById("go").href=u;location.replace(u)})();
