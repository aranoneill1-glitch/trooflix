import { chromium } from '@playwright/test';
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:390,height:844}});
const logs=[]; p.on('console',m=>logs.push(m.text()));
await p.goto('http://localhost:3000/feed',{waitUntil:'networkidle',timeout:60000}).catch(()=>{});
await p.waitForTimeout(3000);
const before=await p.evaluate(()=>[...document.querySelectorAll('[aria-label="Full screen"],[aria-label="Exit full screen"]')].length);
// find a VISIBLE fullscreen button inside an active snap
const btn=await p.evaluateHandle(()=>{const els=[...document.querySelectorAll('[aria-label="Full screen"]')];return els.find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>0&&r.bottom<innerHeight;})||els[0];});
await btn.asElement()?.click({force:true}).catch(e=>console.log('err',e.message));
await p.waitForTimeout(1200);
const info=await p.evaluate(()=>{const exit=document.querySelector('[aria-label="Exit full screen"]');const r=exit?.getBoundingClientRect();return {hasExit:!!exit,rect:r?{x:Math.round(r.x),y:Math.round(r.y)}:null,vw:innerWidth,vh:innerHeight};});
console.log('before',before,'after',JSON.stringify(info));
await b.close();
