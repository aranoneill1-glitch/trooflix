import { chromium } from '@playwright/test';
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:390,height:844}});
await p.goto('http://localhost:3000/feed',{waitUntil:'networkidle',timeout:60000}).catch(()=>{});
await p.waitForTimeout(3000);
const total=await p.locator('[aria-label="Full screen"]').count();
console.log('total FS', total);
// dump events by wrapping setImmersive indirectly: listen for aria changes
const before=await p.locator('[aria-label="Exit full screen"]').count();
await p.locator('[aria-label="Full screen"]').first().click({force:true});
await p.waitForTimeout(800);
const after=await p.locator('[aria-label="Exit full screen"]').count();
const bodyFullscreen=await p.evaluate(()=>!!document.fullscreenElement);
const pb0=await p.evaluate(()=>document.querySelector('[class*="pb-0"]')!==null);
console.log({before,after,bodyFullscreen,pb0});
await b.close();
