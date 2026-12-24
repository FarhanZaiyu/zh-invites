/* Seller link: ?ref=CODE is remembered for 30 days on this phone. */
(function(){var K="zh-ref";
 function get(){try{var r=JSON.parse(localStorage.getItem(K)||"null");return r&&Date.now()-r.t<2592e6?r.c:""}catch(e){return ""}}
 function set(c){c=String(c||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,14);try{c?localStorage.setItem(K,JSON.stringify({c:c,t:Date.now()})):localStorage.removeItem(K)}catch(e){}return c}
 var q=new URLSearchParams(location.search).get("ref");if(q)set(q);
 window.ZHRef={get:get,set:set}})();
