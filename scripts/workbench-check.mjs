import {_electron as electron,expect} from '@playwright/test';
import {stopTestApp} from './lib/electron-test.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'deskburrow-workbench-'));
const env={...process.env,DESKBURROW_TEST_DATA:path.join(temp,'data'),DESKBURROW_TEST_HOME:temp,CODEX_HOME:path.join(temp,'.codex'),DESKBURROW_CODEX:process.execPath,DESKBURROW_TEST_CODEX_SCRIPT:path.resolve('tests/fixtures/codex-server.mjs')};delete env.ELECTRON_RUN_AS_NODE;
const launchOptions={...(process.env.DESKBURROW_EXECUTABLE?{executablePath:process.env.DESKBURROW_EXECUTABLE,args:[]}:{args:['.']}),env,timeout:30000};
let app,page;
try{
 app=await electron.launch(launchOptions);
 page=await app.firstWindow();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.getByRole('button',{name:'Workbench',exact:true}).click();await page.getByRole('button',{name:'Connect Codex',exact:true}).click();await page.getByText('Codex connected',{exact:true}).waitFor();
 await page.getByRole('textbox',{name:'Project folder'}).fill(temp);await page.getByRole('button',{name:'Create chat',exact:true}).click();
 await page.getByLabel('Your next prompt · same chat, retained context').fill('Inspect the project');await page.getByRole('button',{name:'Send prompt',exact:true}).click();
 await page.getByRole('button',{name:'Approve once',exact:true}).click();
 await page.getByRole('button',{name:'Focused Only the affected module'}).click();await page.getByRole('group',{name:'Note: Any additional instruction?'}).getByRole('textbox').fill('Check edge cases');await page.getByRole('button',{name:'Send answers'}).click();
 await page.locator('.chat-work').getByText('Checks failed because a dependency is missing. Review the output before retrying.').waitFor();assert.equal(await page.getByRole('img',{name:'Agent error',exact:true}).count(),1);
 await expect(page.locator('.office-desk')).toHaveCount(2);await page.getByRole('button',{name:/Child instance/}).first().click();await page.locator('.chat-work').getByRole('button',{name:'← Parent agent'}).click();await page.getByRole('button',{name:'Ask agent to diagnose →',exact:true}).click();await page.locator('.chat-work').getByText('Diagnosis received: review the missing dependency, then choose a fix.',{exact:true}).waitFor();
 await page.getByLabel('Your next prompt · same chat, retained context').fill('Follow up');await page.getByRole('button',{name:'Send prompt',exact:true}).click();await page.getByText('Follow-up received in chat-1').last().waitFor();
 await page.getByLabel('Your next prompt · same chat, retained context').fill('Nested form');await expect(page.getByRole('button',{name:'Send prompt',exact:true})).toBeEnabled();await expect(page.getByLabel('Your next prompt · same chat, retained context')).toHaveValue('Nested form');await page.getByRole('button',{name:'Send prompt',exact:true}).click();
 await page.getByRole('spinbutton',{name:'Retries',exact:true}).fill('2');await page.getByRole('button',{name:'Add item',exact:true}).click();await page.getByRole('textbox',{name:'Tags 1',exact:true}).fill('smoke');await page.getByRole('combobox',{name:'Mode variant',exact:true}).selectOption('0');await page.getByRole('combobox',{name:'Mode',exact:true}).selectOption('0');await page.getByRole('button',{name:'Submit form',exact:true}).click();await page.locator('.chat-work').getByText('Nested form received correctly',{exact:true}).waitFor();
 await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(200);await page.screenshot({path:'test-results/workbench.png',fullPage:true});
 await page.getByText('Start or resume a chat',{exact:true}).click();await page.getByRole('button',{name:'Create chat',exact:true}).click();
 await page.getByRole('combobox',{name:'Control provider'}).selectOption('claude');await page.getByRole('button',{name:'Connect Claude',exact:true}).waitFor();await page.getByRole('combobox',{name:'Control provider'}).selectOption('codex');
 const snapshot=await page.evaluate(()=>window.deskburrow.controlSnapshot());assert.equal(snapshot.chats.filter(c=>c.controlled).length,2);assert.equal(snapshot.requests.length,0);
 await page.getByRole('button',{name:'Toggle private display'}).click();await page.getByText('Workbench hidden for privacy').waitFor();assert.equal(await page.getByRole('textbox',{name:'Your next prompt · same chat, retained context'}).count(),0);
 await page.evaluate(async()=>{const s=await window.deskburrow.controlSnapshot();await window.deskburrow.controlDraft(s.chats.find(c=>c.controlled).id,'Draft survives restart');});
 console.log('Checking crash recovery.');await stopTestApp(app,{crash:true});app=null;const settingsFile=path.join(temp,'data','control.json');const saved=JSON.parse(await fs.readFile(settingsFile,'utf8'));saved.history=saved.history.map(h=>({...h,id:h.id.replace(/^codex::/,'')}));await fs.writeFile(settingsFile,JSON.stringify(saved));app=await electron.launch(launchOptions);const reopened=await app.firstWindow();page=reopened;const restored=await reopened.evaluate(()=>window.deskburrow.controlSnapshot());assert.equal(restored.chats.filter(c=>c.controlled).length,2);assert.ok(restored.chats.every(c=>!c.loaded));assert.equal(restored.requests.length,0);assert.ok(restored.history.every(h=>h.id.startsWith('codex::')));assert.ok(Object.values(restored.drafts).includes('Draft survives restart'));
 assert.deepEqual(errors,[]);
}catch(error){
 console.error('Workbench check failed:',error);
 await fs.mkdir('test-results',{recursive:true});
 if(page&&!page.isClosed())await page.screenshot({path:'test-results/workbench-failure.png',fullPage:true,timeout:5000}).catch(()=>{});
 throw error;
}finally{
 try{if(app){console.log('Checking graceful shutdown.');await stopTestApp(app);}}
 finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
}
console.log('Workbench native checks passed: approvals, input, child/error views, diagnosis, follow-ups, nested forms, provider switching, crash recovery, privacy and graceful shutdown. Test protocol peer only.');
