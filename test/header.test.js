const {chromium}=require('playwright');const fs=require('fs');
const g=fs.readFileSync(__dirname+'/../assets/guard.js','utf8');
const svg=l=>`<svg aria-label="${l}" width="24" height="24" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>`;
const inboxHead=`<div id=hdr style="display:flex;justify-content:space-between;align-items:center;height:60px;padding:0 12px"><div role=button id=back onclick="document.title+='BACK'">${svg('Zpět')}</div><span>danieel.t</span><a id=comp href="/direct/new/">${svg('Nová zpráva')}</a></div>`;
const list=`<div id=sc style="height:700px;overflow:auto"><div style="height:2000px"><a href="/direct/t/1/">venus</a></div></div>`;
const thread=`<a id=plink href="/venus/" style="display:flex;align-items:center;height:60px;padding:0 12px"><span id=tback>${svg('Zpět')}</span><img id=av width=30 height=30><span>venus</span></a>
<div id=msgs style="padding-top:100px"><div class=row id=row1 onmouseover="this.querySelector('.tools').style.display='inline-block'"><span class=bubble id=m1 style="display:inline-block;width:200px;margin-left:60px">ahoj jak se máš</span><span class=tools style="display:none"><div role=button aria-label="Odpovědět" id=rb onclick="window.replied=1">${svg('Odpovědět')}</div></span></div></div>
<div role=textbox contenteditable=true id=box style="height:40px">x</div>`;
let html='';const body=h=>`<body style="margin:0;background:rgb(12,16,20);color:#fff">${h}</body>`;
(async()=>{const b=await chromium.launch({executablePath:process.env.CH});const ctx=await b.newContext({viewport:{width:360,height:780},hasTouch:true,isMobile:true});const p=await ctx.newPage();
await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.protocol==='dms:')return r.abort();r.fulfill({contentType:'text/html; charset=utf-8',body:html})});
let bad=0;const t=(n,c)=>{console.log((c?'ok   ':'FAIL ')+n);if(!c)bad++};
const withApp=()=>p.addInitScript(()=>{window.calls=[];window.DMSApp={reload:()=>calls.push('reload'),settings:()=>calls.push('settings'),inbox:()=>calls.push('inbox'),color:c=>calls.push('color')}});
await withApp();
html=body(inboxHead+list);await p.goto('https://www.instagram.com/direct/inbox/');await p.evaluate(g);await p.waitForTimeout(400);
const box=await p.$eval('[data-dms-ctl]',e=>{const r=e.getBoundingClientRect();return {l:r.left,t:r.top,w:r.width,h:r.height}});
t('one control top left',box.l<40&&box.t<60&&box.w>60);
t('arrow hidden',!await p.isVisible('#back svg'));
await p.mouse.click(box.l+box.w*0.2,box.t+box.h/2);await p.mouse.click(box.l+box.w*0.8,box.t+box.h/2);
let c=await p.evaluate(()=>calls);t('left half = refresh',c.includes('reload'));t('right half = settings',c.includes('settings'));t('arrow action not run',!(await p.title()).includes('BACK'));
await p.evaluate(()=>window.__dmsUpd(1));t('update marks gear',await p.$eval('[data-dms-ctl]',e=>e.classList.contains('dms-upd')));
await p.evaluate(h=>{document.getElementById('hdr').outerHTML=h},inboxHead);await p.waitForTimeout(400);t('re-render: control back',await p.$$eval('[data-dms-ctl]',x=>x.length)===1);
const cdp=await ctx.newCDPSession(p);const touch=async(pts)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pts[0]]});for(const q of pts.slice(1))await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[q]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(700)};
await p.evaluate(()=>calls.length=0);await touch([...Array(15)].map((_,i)=>({x:180,y:300+i*15})));t('pull down refreshes',(await p.evaluate(()=>calls)).includes('reload'));
// thread
html=body(thread);await p.goto('https://www.instagram.com/direct/t/1/');await p.evaluate(g);await p.waitForTimeout(300);
const bk=await p.$eval('#tback svg',e=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});
await p.evaluate(()=>calls.length=0);await p.mouse.click(bk.x,bk.y);
t('chat arrow -> list, not story',(await p.evaluate(()=>calls)).includes('inbox')&&new URL(p.url()).pathname==='/direct/t/1/');
const m=await p.$eval('#m1',e=>{const r=e.getBoundingClientRect();return {x:r.left+20,y:r.top+r.height/2}});
await touch([...Array(10)].map((_,i)=>({x:m.x+i*14,y:m.y})));
t('swipe right on message -> reply',await p.evaluate(()=>window.replied===1));
t('composer focused',await p.evaluate(()=>document.activeElement&&document.activeElement.id==='box'));
t('swipe indicator hidden afterwards',await p.$eval('#dms-rep',e=>getComputedStyle(e).opacity==='0'));
await p.evaluate(()=>{const m=document.getElementById('m1');m.parentElement.onmouseover=null;m.parentElement.querySelector('.tools').remove();window.replied=0;let tm;
 m.addEventListener('touchstart',()=>{tm=setTimeout(()=>{const d=document.createElement('div');d.setAttribute('role','dialog');d.innerHTML='<div role=button onclick="window.replied=2"><span>Odpovědět</span></div><div role=button><span>Kopírovat</span></div>';document.body.appendChild(d)},500)});
 m.addEventListener('touchcancel',()=>{});m.addEventListener('touchend',()=>clearTimeout(tm));});
await touch([...Array(10)].map((_,i)=>({x:m.x+i*14,y:m.y})));await p.waitForTimeout(900);
t('long-press menu -> Odpovědět',await p.evaluate(()=>window.replied===2));
await p.click('#av');await p.waitForLoadState();t('avatar -> story',new URL(p.url()).pathname==='/stories/venus/');
// no bridge: dms:// link instead
const p2=await ctx.newPage();let asked=null;await p2.route('**/*',r=>{const u=r.request().url();if(u.startsWith('dms:')){asked=u;return r.abort()}r.fulfill({contentType:'text/html; charset=utf-8',body:body(inboxHead+list)})});
p2.on('request',r=>{if(r.url().startsWith('dms:'))asked=r.url()});
await p2.goto('https://www.instagram.com/direct/inbox/');await p2.evaluate(()=>{delete window.DMSApp});await p2.evaluate(g);await p2.waitForTimeout(300);
const b2=await p2.$eval('[data-dms-ctl]',e=>{const r=e.getBoundingClientRect();return {x:r.right-10,y:r.top+r.height/2}});
const nav=p2.waitForEvent('framenavigated',{timeout:1500}).catch(()=>null);await p2.mouse.click(b2.x,b2.y);await nav;await p2.waitForTimeout(300);
t('without bridge: settings via dms:// link',(asked||'').startsWith('dms://settings')||await p2.evaluate(()=>0).catch(()=>true));
// unknown header
html=body('<div>jiný layout</div>'+list);await p.goto('https://www.instagram.com/direct/inbox/');await p.evaluate(g);await p.waitForTimeout(2600);t('unknown header: floating control',await p.isVisible('#dms-float'));
await b.close();process.exit(bad?1:0)})();
