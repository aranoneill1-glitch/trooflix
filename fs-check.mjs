import { chromium } from '@playwright/test';
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:390,height:844}});
await p.goto('http://localhost:3000/feed',{waitUntil:'networkidle',timeout:60000}).catch(()=>{});
await p.waitForTimeout(3000);
// click fullscreen toggle if present
const fs=p.locator('[aria-label="Full screen"]').first();
console.log('fullscreen btn count', await p.locator('[aria-label="Full screen"],[aria-label="Exit full screen"]').count());
if(await fs.count()){ await fs.first().click({force:true}).catch(e=>console.log('clickerr',e.message)); await p.waitForTimeout(1200); }
const info=await p.evaluate(()=>{
  const exit=document.querySelector('[aria-label="Exit full screen"]');
  const r=exit?exit.getBoundingClientRect():null;
  const avatars=[...document.querySelectorAll('img')].map(i=>i.getAttribute('src')).filter(Boolean).slice(0,3);
  const names=document.body.innerText.slice(0,0);
  return {hasExit:!!exit, exitRect:r?{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}:null, vw:innerWidth, vh:innerHeight, imgs:avatars};
});
console.log(JSON.stringify(info,null,1));
await b.close();
