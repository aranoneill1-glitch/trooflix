import { chromium } from '@playwright/test';
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:390,height:844}});
await p.goto('http://localhost:3000/feed',{waitUntil:'networkidle',timeout:60000}).catch(()=>{});
await p.waitForTimeout(3000);
// instrument: count immersive DOM markers before/after clicking Full screen
await p.evaluate(()=>{window.__fs=0; document.addEventListener('click',()=>{},true);});
const btn=p.locator('[aria-label="Full screen"]').first();
await btn.scrollIntoViewIfNeeded().catch(()=>{});
await btn.click({force:true}).catch(e=>console.log('err',e.message));
await p.waitForTimeout(1200);
const txt=await p.evaluate(()=>document.body.innerText.includes('Following')||document.body.innerText.includes('Follow'));
const hasExit=await p.locator('[aria-label="Exit full screen"]').count();
console.log('Exit full screen count', hasExit, 'Follow present', txt);
await b.close();
