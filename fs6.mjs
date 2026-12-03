import { chromium } from '@playwright/test';
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:390,height:844}});
await p.goto('http://localhost:3000/feed',{waitUntil:'networkidle',timeout:60000}).catch(()=>{});
await p.waitForTimeout(3000);
const res=await p.evaluate(()=>{
  const els=[...document.querySelectorAll('[aria-label="Full screen"]')];
  const el=els.find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;})||els[0];
  const r=el.getBoundingClientRect();
  const info={x:r.x,y:r.y,w:r.width,h:r.height,pe:getComputedStyle(el).pointerEvents,vis:getComputedStyle(el).visibility,disp:getComputedStyle(el).display,n:els.length};
  el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));
  return info;
});
await p.waitForTimeout(800);
console.log(JSON.stringify(res),'Exit', await p.locator('[aria-label="Exit full screen"]').count());
await b.close();
