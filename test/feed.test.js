const {chromium}=require('playwright');const fs=require('fs');const g=fs.readFileSync(__dirname+'/../assets/guard.js','utf8');
const vids=n=>[...Array(n)].map((_,i)=>`<div style="height:780px;scroll-snap-align:start"><video style="width:100%;height:760px;background:#333"></video></div>`).join('');
const pages={
 '/reel/AAAaaa11/':`<div id=f style="height:780px;overflow-y:auto;scroll-snap-type:y mandatory">${vids(3)}</div>`,
 '/direct/t/1/':`<div id=chat style="height:700px;overflow-y:auto"><div style="height:1500px">msgs<video style="width:200px;height:300px"></video></div></div><div role=textbox contenteditable=true>x</div><div id=ov style="position:fixed;inset:0;overflow-y:auto;scroll-snap-type:y mandatory;background:#000">${vids(3)}</div>`,
 '/direct/t/2/':`<div id=chat style="height:700px;overflow-y:auto"><div style="height:3000px">msgs<video style="width:300px;height:600px"></video></div></div>`};
(async()=>{const b=await chromium.launch({executablePath:process.env.CH});const ctx=await b.newContext({viewport:{width:360,height:780},hasTouch:true,isMobile:true});const p=await ctx.newPage();
await p.route('**/*',r=>{const u=new URL(r.request().url());r.fulfill({contentType:'text/html; charset=utf-8',body:'<meta name=viewport content="width=device-width,initial-scale=1"><body style="margin:0">'+(pages[u.pathname]||'x')+'</body>'})});
await p.addInitScript(()=>{window.calls=[];window.DMSApp={back:()=>calls.push('back'),inbox:()=>calls.push('inbox'),color:()=>{}}});
await p.addInitScript(g);
let bad=0;const t=(n,c)=>{console.log((c?'ok   ':'FAIL ')+n);if(!c)bad++};
await p.goto('https://www.instagram.com/reel/AAAaaa11/');await p.waitForTimeout(600);
await p.evaluate(()=>{document.getElementById('f').scrollTop=780});await p.waitForTimeout(400);t('reel page: cannot scroll to next',await p.$eval('#f',e=>e.scrollTop)===0);
await p.goto('https://www.instagram.com/direct/t/1/');await p.waitForTimeout(600);
await p.evaluate(()=>{document.getElementById('ov').scrollTop=1560});await p.waitForTimeout(400);t('viewer inside chat: locked',await p.$eval('#ov',e=>e.scrollTop)===0);
await p.evaluate(()=>{document.getElementById('chat').scrollTop=300});await p.waitForTimeout(400);t('chat itself still scrolls',await p.$eval('#chat',e=>e.scrollTop)===300);
await p.goto('https://www.instagram.com/direct/t/2/');await p.waitForTimeout(600);
await p.evaluate(()=>{document.getElementById('chat').scrollTop=500});await p.waitForTimeout(400);t('chat with one big video scrolls',await p.$eval('#chat',e=>e.scrollTop)===500);
await p.goto('https://www.instagram.com/reel/AAAaaa11/');await p.waitForTimeout(400);await p.evaluate(()=>{calls.length=0;history.replaceState(null,'','/reel/BBBbbb22/')});await p.waitForTimeout(500);
t('address moves to another reel -> back to chat',(await p.evaluate(()=>calls)).includes('back'));
await b.close();process.exit(bad?1:0)})();
