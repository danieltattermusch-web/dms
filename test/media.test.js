const {chromium}=require('playwright');const fs=require('fs');const g=fs.readFileSync(__dirname+'/../assets/guard.js','utf8');
const pages={
 '/direct/t/1/':`<a id=av href="/petr/"><img alt=av width=30 height=30></a><a id=post href="/p/ABCdef12/">post</a><a id=reel href="/reel/QQQqqq11/">reel</a><a id=feed href="/explore/">x</a>`,
 '/p/ABCdef12/':`<div id=post>post</div><a id=com href="/p/ABCdef12/comments/">comments</a><a id=other href="/p/ZZZzzz99/">more</a><a id=other2 href="/petr/reel/YYYyyy77/">more2</a>`,
 '/reel/QQQqqq11/':`<div id=r style="height:3000px">reel</div><div role=dialog id=dlg style="height:100px;overflow:auto"><div style="height:500px">c</div></div>`};
(async()=>{const b=await chromium.launch({executablePath:process.env.CH});const ctx=await b.newContext({viewport:{width:360,height:780},hasTouch:true,isMobile:true});const p=await ctx.newPage();
await p.route('**/*',r=>{const u=new URL(r.request().url());r.fulfill({contentType:'text/html; charset=utf-8',body:'<body>'+(pages[u.pathname]||('PAGE '+u.pathname))+'</body>'})});
await p.addInitScript(g);
let bad=0;const t=(n,c)=>{console.log((c?'ok   ':'FAIL ')+n);if(!c)bad++};
await p.goto('https://www.instagram.com/direct/t/1/');
await p.click('#av');await p.waitForLoadState();t('profile picture -> story',new URL(p.url()).pathname==='/stories/petr/');
await p.goto('https://www.instagram.com/direct/t/1/');await p.click('#post');await p.waitForLoadState();t('shared post opens',new URL(p.url()).pathname==='/p/ABCdef12/');
await p.waitForTimeout(300);t('comments link visible',await p.isVisible('#com'));t('other posts hidden',!await p.isVisible('#other')&&!await p.isVisible('#other2'));
await p.goto('https://www.instagram.com/direct/t/1/');await p.click('#feed');t('explore still blocked',new URL(p.url()).pathname==='/direct/t/1/');
await p.goto('https://www.instagram.com/reel/QQQqqq11/');await p.waitForTimeout(300);
t('reel page locked class',await p.evaluate(()=>document.documentElement.classList.contains('dms-reel')));
const cdp=await ctx.newCDPSession(p);const sw=async(x,y0,y1)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:y0}]});for(let y=y0;y>=y1;y-=40)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(300)};
await sw(180,600,100);t('swipe up on reel does not scroll',await p.evaluate(()=>scrollY)===0);
await b.close();process.exit(bad?1:0)})();
