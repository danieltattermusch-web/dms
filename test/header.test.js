const {chromium}=require('playwright');const fs=require('fs');
const g=fs.readFileSync(__dirname+'/../assets/guard.js','utf8');
const svg=l=>`<svg aria-label="${l}" width="24" height="24" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>`;
const head=`<div id=hdr style="display:flex;justify-content:space-between;align-items:center;height:60px;color:#fff"><div role=button id=back onclick="document.title+='BACK'">${svg('Zpět')}</div><span>danieel.t</span><div><a id=comp href="/direct/new/">${svg('Nová zpráva')}</a></div></div>`;
const list=`<div id=sc style="height:700px;overflow:auto"><div id=list style="height:2000px"><a href="/direct/t/1/">venus</a></div></div>`;
const body=h=>`<body style="margin:0;background:rgb(12,16,20)">${h}${list}</body>`;
(async()=>{const b=await chromium.launch(process.env.CH?{executablePath:process.env.CH}:{});const ctx=await b.newContext({viewport:{width:360,height:780},hasTouch:true,isMobile:true});const p=await ctx.newPage();
let html=body(head);await p.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
await p.addInitScript(()=>{window.calls=[];window.DMSApp={reload:()=>calls.push('reload'),settings:()=>calls.push('settings'),color:c=>calls.push('color:'+c)}});
let bad=0;const t=(n,c)=>{console.log((c?'ok   ':'FAIL ')+n);if(!c)bad++};
await p.goto('https://www.instagram.com/direct/inbox/');await p.evaluate(g);await p.waitForTimeout(400);
t('back becomes refresh',await p.$eval('#back',e=>e.hasAttribute('data-dms-refresh')));
t('arrow icon hidden',!await p.isVisible('#back svg'));
await p.click('#back');let c=await p.evaluate(()=>calls);t('refresh tap reloads, not back',c.includes('reload')&&!(await p.title()).includes('BACK'));
t('gear next to compose',await p.$eval('#comp',e=>e.previousElementSibling&&e.previousElementSibling.hasAttribute('data-dms-gear')));
await p.click('[data-dms-gear]');t('gear opens settings',(await p.evaluate(()=>calls)).includes('settings'));
t('page colour sent',(await p.evaluate(()=>calls)).some(x=>x.startsWith('color:rgb(12, 16, 20)')));
await p.evaluate(()=>window.__dmsUpd(1));t('update dot',await p.$eval('[data-dms-gear]',e=>e.classList.contains('dms-upd')));
// React re-render of header
await p.evaluate(h=>{document.getElementById('hdr').outerHTML=h},head);await p.waitForTimeout(400);
t('re-render: refresh restored',await p.$eval('#back',e=>e.hasAttribute('data-dms-refresh')));t('re-render: one gear',await p.$$eval('[data-dms-gear]',x=>x.length)===1);
// pull to refresh
await p.evaluate(()=>calls.length=0);
const cdp=await ctx.newCDPSession(p);const tp=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:180,y}]});
await tp('touchStart',300);for(let y=310;y<=520;y+=15)await tp('touchMove',y);await tp('touchEnd');await p.waitForTimeout(100);
t('pull down reloads',(await p.evaluate(()=>calls)).includes('reload'));
await p.evaluate(()=>calls.length=0);await tp('touchStart',300);for(let y=305;y<=350;y+=15)await tp('touchMove',y);await tp('touchEnd');
t('short pull does nothing',!(await p.evaluate(()=>calls)).includes('reload'));
await p.evaluate(()=>{calls.length=0;document.getElementById('sc').scrollTop=500});await tp('touchStart',300);for(let y=310;y<=520;y+=15)await tp('touchMove',y);await tp('touchEnd');
t('pull when scrolled down: no reload',!(await p.evaluate(()=>calls)).includes('reload'));
// thread: no gear, no refresh swap
html=body(head);await p.goto('https://www.instagram.com/direct/t/1/');await p.evaluate(g);await p.waitForTimeout(400);
t('in chat: back arrow stays',await p.isVisible('#back svg'));t('in chat: no gear',await p.$$eval('[data-dms-gear]',x=>x.length)===0);
// unknown header -> floating gear
html=body('<div>jiný layout</div>');await p.goto('https://www.instagram.com/direct/inbox/');await p.evaluate(g);await p.waitForTimeout(3300);
t('unknown header: floating gear',await p.isVisible('#dms-float'));
await b.close();process.exit(bad?1:0)})();
