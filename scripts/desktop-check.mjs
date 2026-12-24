import {_electron as electron} from '@playwright/test';
import {stopTestApp} from './lib/electron-test.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'deskburrow-desktop-'));
const data=path.join(temp,'data'),home=path.join(temp,'home');await fs.mkdir(home);
const env={...process.env,DESKBURROW_TEST_DATA:data,DESKBURROW_TEST_HOME:home,CODEX_HOME:path.join(home,'.codex')};delete env.ELECTRON_RUN_AS_NODE;
const app=await electron.launch({...(process.env.DESKBURROW_EXECUTABLE ? {executablePath:process.env.DESKBURROW_EXECUTABLE,args:[]} : {args:['.']}),env,timeout:30000});
try{
 const page=await app.firstWindow();await page.getByRole('button',{name:'The burrow',exact:true}).click();await page.getByRole('heading',{name:'Good work happens here.'}).waitFor();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const security=await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];const p=w.webContents.getLastWebPreferences();return {nodeIntegration:p.nodeIntegration,contextIsolation:p.contextIsolation,sandbox:p.sandbox};});
 assert.deepEqual(security,{nodeIntegration:false,contextIsolation:true,sandbox:true});
 await page.evaluate(() => Promise.all([window.deskburrow.preferences({workspace:'Concurrent save'}),window.deskburrow.preferences({accent:'peach'})]));
 const saved=JSON.parse(await fs.readFile(path.join(data,'preferences.json'),'utf8'));assert.equal(saved.workspace,'Concurrent save');assert.equal(saved.accent,'peach');
 await page.getByRole('button',{name:'Connect an agent'}).click();
 for(const provider of ['claude','codex','cursor']){
   const result=await page.evaluate(async p=>{const preview=await window.deskburrow.preview(p,false);return await window.deskburrow.apply(preview.id);},provider);
   assert.ok(result.target.startsWith(home));
   const child=spawn(process.execPath,[path.join(data,'hook.mjs'),provider,provider==='cursor'?'beforeSubmitPrompt':'UserPromptSubmit',path.join(data,'endpoint.json')]);
   child.stdin.end(JSON.stringify({session_id:`test-${provider}`,conversation_id:`test-${provider}`,cwd:home}));
   await new Promise((resolve,reject)=>{child.on('error',reject);child.on('close',code=>code===0?resolve():reject(new Error('Hook failed')));});
 }
 await page.getByRole('button',{name:'The burrow',exact:true}).click();
 await page.waitForFunction(()=>document.querySelectorAll('.desk-label').length===3);
 const snapshot=await page.evaluate(()=>window.deskburrow.snapshot());assert.equal(snapshot.sessions.length,3);
 await page.getByRole('button',{name:'Compact view'}).click();assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isAlwaysOnTop()),true);
 await page.getByRole('button',{name:'Open the burrow'}).click();
 for(const provider of ['claude','codex','cursor'])await page.evaluate(async p=>{const preview=await window.deskburrow.preview(p,true);return window.deskburrow.apply(preview.id);},provider);
 const status=await page.evaluate(()=>window.deskburrow.connections());assert.ok(status.items.every(i=>!i.configured));
 await page.getByRole('button',{name:'Explore the demo',exact:true}).click();
 await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(200);
 await fs.mkdir('test-results',{recursive:true});await page.screenshot({path:'test-results/desktop.png',fullPage:true});
 assert.deepEqual(errors,[]);
 console.log('Native desktop passed: sandbox/preload IPC, all three hook install-forwarder-collector-UI paths, compact window, safe removal. Used isolated temporary provider settings only.');
}finally{try{await stopTestApp(app);}finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});}}
