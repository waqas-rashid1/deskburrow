import {chromium} from '@playwright/test';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const server=http.createServer(async(req,res)=>{
 try{const requested=new URL(req.url,'http://localhost').pathname;const file=path.resolve('dist','.'+(requested==='/'?'/index.html':requested));if(!file.startsWith(path.resolve('dist')+path.sep)){res.writeHead(403);return res.end();}const data=await fs.readFile(file);res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(data);}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:${server.address().port}`);
 await page.getByRole('button',{name:'The burrow',exact:true}).click();
 await page.getByRole('button',{name:'Explore the demo',exact:true}).click();
 await page.getByText('web-studio',{exact:true}).waitFor();
 await fs.mkdir('test-results',{recursive:true});
 await page.screenshot({path:'test-results/office-dark.png',fullPage:true});
 await page.getByRole('button',{name:'List view',exact:true}).click();
 assert.equal(await page.locator('.agent-row').count(),6);
 await page.locator('.agent-row').first().click();await page.getByRole('dialog').waitFor();
 await page.keyboard.press('Escape');assert.equal(await page.getByRole('dialog').count(),0);
 await page.getByRole('button',{name:'Office view',exact:true}).click();
 await page.getByRole('button',{name:'Toggle private display'}).click();
 assert.equal(await page.getByText('web-studio',{exact:true}).count(),0);
 await page.getByRole('button',{name:'Toggle private display'}).click();
 await page.getByRole('button',{name:'Connections',exact:false}).first().click();
 assert.equal(await page.locator('.connection-card').count(),3);
 await page.getByRole('button',{name:'Review connection'}).first().click();await page.getByRole('status').waitFor();
 await page.getByRole('button',{name:'Make it yours',exact:true}).click();
 await page.getByRole('button',{name:'Morning burrow'}).click();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 await page.getByRole('switch',{name:'Reduced motion'}).click();assert.equal(await page.locator('html').getAttribute('data-motion'),'reduced');
 await page.getByRole('button',{name:'The burrow',exact:true}).click();
 await page.screenshot({path:'test-results/office-light.png',fullPage:true});
 await page.setViewportSize({width:760,height:1000});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'No horizontal overflow at 760px');
 await page.screenshot({path:'test-results/office-small.png',fullPage:true});
 await page.getByRole('button',{name:'Compact view',exact:true}).click();await page.getByRole('button',{name:'Open the burrow'}).waitFor();
 await page.getByRole('button',{name:'Open the burrow'}).click();
 assert.deepEqual(errors,[]);console.log('UI checks passed: demo/list/inspector/privacy/connections/themes/reduced-motion/responsive/compact; no page errors.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
