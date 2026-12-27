/* Counts for the owner: how many phones visit, start and open the payment page each day. No names, no numbers, no cookies. */
(function(){
if(window.zhStep)return;
var me=document.currentScript,app=me&&(me.getAttribute("data-app")||(/[?&]app=([a-z]+)/.exec(me.src)||[])[1])||"";
var day=new Date(Date.now()+19800000).toISOString().slice(0,10),q=window.zhQ||[];
function send(step){try{var k="funnel_"+app+"_"+step;if(localStorage.getItem(k)===day)return;localStorage.setItem(k,day)}catch(e){}
try{fetch("https://zh-apps.zhsurprise.workers.dev/step",{method:"POST",keepalive:true,body:JSON.stringify({app:app,step:step})}).catch(function(){})}catch(e){}}
window.zhStep=send;window.zhQ={push:send};
send("visit");if(/[?&]from=(gift|invite|museum|book|bill|shop)/.test(location.search))send("made");
for(var i=0;i<q.length;i++)send(q[i]);
})();
