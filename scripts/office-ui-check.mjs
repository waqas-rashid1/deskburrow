import {chromium,expect} from '@playwright/test';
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
 const page=await browser.newPage({viewport:{width:1600,height:1160},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  // Explicitly synthetic browser bridge; never included in the app build.
  const prefs={theme:'dark',accent:'mint',workspace:'Studio / North',privateMode:false,reducedMotion:false,notifications:false,mutedProjects:[]};
  const callbacks=[],controls=[];const drafts={};
  const project='/demo/deskburrow';
  const make=(id,title,provider,status,extra={})=>({id,title,provider,status,cwd:project,turnId:null,items:[],links:[],plan:[],error:'',controlled:true,loaded:true,parentId:null,...extra});
  const item=(id,text,type='agentMessage',status='completed',output='')=>({id,turnId:'turn-1',type,status,text,output});
  const chats=[
   make('codex::lead','Build the new workspace','codex','waiting',{items:[item('u1','Create a calm, functional office for our coding agents.','userMessage'),item('a1','The workspace layout is ready. I have delegated the interface review and am waiting for your approval to run the integration checks.')],plan:[{step:'Map the workspace structure',status:'completed'},{step:'Build the office and chat panel',status:'completed'},{step:'Run integration checks',status:'pending'}],links:[{id:'l1',from:'codex::lead',to:'codex::design',tool:'spawnAgent',prompt:'Review the office layout and interaction states.',status:'working'},{id:'l2',from:'codex::lead',to:'codex::checks',tool:'spawnAgent',prompt:'Run the desktop integration checks.',status:'errored'}]}),
   make('codex::design','Interface reviewer','codex','working',{controlled:false,parentId:'codex::lead',items:[item('d1','Reviewing keyboard focus and responsive layouts.','commandExecution','inProgress')]}),
   make('claude::api','Connect the activity feed','claude','working',{items:[item('c1','Wiring events into the live activity feed.','agentMessage','inProgress')]}),
   make('codex::checks','Integration checks','codex','error',{controlled:false,parentId:'codex::lead',error:'The browser dependency is unavailable.',items:[item('t1','npm run test:ui','commandExecution','failed','Chrome is not available at the selected path.')]}),
   make('cursor::docs','Update the project guide','cursor','completed',{items:[item('g1','The setup guide now documents provider capabilities and the new workspace.')]})
  ];
  const requests=[{id:'codex::approval',threadId:'codex::lead',turnId:'turn-1',method:'item/commandExecution/requestApproval',reason:'Run the integration checks for the new office?',command:'npm run test:workbench',cwd:project,decisions:['accept','decline','cancel']}];
  const observation={id:'observed-review',provider:'claude',sessionId:'external-review',agentId:'main',label:'Source-app review',cwd:'/demo/design-system',status:'working',tool:'Read',files:[],startedAt:Date.now(),updatedAt:Date.now(),runningTools:['Read'],waitingTools:[],seen:false};
  const snapshot=()=>({sessions:[observation],timeline:[],lastSeen:{},now:Date.now(),prefs:{...prefs}});
  const control=()=>({connected:true,connecting:false,error:'',provider:'codex',runtimePath:'codex',providers:['codex','claude','cursor'].map(id=>({id,connected:true,connecting:false,error:'',authMethods:[]})),history:[],chats,requests,drafts});
  const emit=()=>controls.forEach(fn=>fn(control()));
  window.deskburrow={snapshot:async()=>snapshot(),onState:fn=>{callbacks.push(fn);return()=>{};},connections:async()=>({items:[],nodeReady:true,collectorReady:true,platform:'test'}),controlSnapshot:async()=>control(),onControl:fn=>{controls.push(fn);return()=>{};},preferences:async patch=>{Object.assign(prefs,patch);callbacks.forEach(fn=>fn(snapshot()));return {...prefs};},controlDraft:async(id,text)=>{drafts[id]=text;return true;},controlAnswer:async(id,answer)=>{window.__officeDecisions=(window.__officeDecisions||[]).concat({id,answer});requests.splice(requests.findIndex(r=>r.id===id),1);chats[0].status='completed';emit();return true;},controlPrompt:async(id,text)=>{window.__officePrompts=(window.__officePrompts||[]).concat({id,text});const c=chats.find(c=>c.id===id);c.items.push(item('follow-up-'+c.items.length,text,'userMessage'));emit();return true;},controlProvider:async()=>control(),controlHistory:async()=>({items:[],nextCursor:null}),controlChildren:async()=>{},windowMode:async()=>({pinned:false})};
 });
 await page.goto(`http://127.0.0.1:${server.address().port}`);
 await expect(page.locator('.office-desk')).toHaveCount(6);
 await expect(page.locator('.office-connections>path')).toHaveCount(2);
 await fs.mkdir('test-results',{recursive:true});
 await page.locator('.mission-heading .eyebrow').evaluate(el=>{el.textContent='DESIGN PREVIEW · SYNTHETIC AGENTS';});
 await page.screenshot({path:'test-results/team-office-dark.png',fullPage:true});
 await page.getByRole('button',{name:/Open Integration checks · Child instance/}).click();
 await expect(page.getByRole('region',{name:'Selected agent conversation'}).getByText('The browser dependency is unavailable.')).toBeVisible();
 await page.getByRole('button',{name:'← Parent agent'}).click();
 await page.getByRole('button',{name:'Approve once',exact:true}).click();
 assert.equal(await page.evaluate(()=>window.__officeDecisions.length),1);
 await expect(page.getByRole('button',{name:'Approve once',exact:true})).toHaveCount(0);
 await page.getByLabel('Your next prompt · same chat, retained context').fill('Check the narrow layout next.');
 await page.getByRole('button',{name:'Send prompt',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>window.__officePrompts?.length||0)).toBe(1);
 assert.equal(await page.evaluate(()=>window.__officePrompts[0].id),'codex::lead');
 await page.getByRole('combobox',{name:'Office project'}).selectOption('/demo/design-system');
 await expect(page.locator('.office-desk')).toHaveCount(1);
 await page.getByRole('button',{name:/Open Source-app review/}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');
 await page.getByRole('combobox',{name:'Office project'}).selectOption('all');
 await page.getByRole('textbox',{name:'Search office instances'}).fill('Interface reviewer');await expect(page.locator('.office-desk')).toHaveCount(1);
 await page.getByRole('textbox',{name:'Search office instances'}).fill('');
 await page.getByRole('button',{name:'Chat view',exact:true}).click();await expect(page.locator('.chat-rail')).toBeVisible();
 await page.getByRole('button',{name:'Team office',exact:true}).click();await expect(page.locator('.chat-rail')).toBeHidden();
 await page.getByRole('button',{name:'Toggle private display'}).click();await expect(page.getByText('Workbench hidden for privacy')).toBeVisible();await expect(page.locator('.office-desk')).toHaveCount(0);await page.getByRole('button',{name:'Toggle private display'}).click();
 await page.evaluate(()=>window.deskburrow.preferences({theme:'light',reducedMotion:true}));
 await expect(page.locator('html')).toHaveAttribute('data-theme','light');
 await expect(page.locator('html')).toHaveAttribute('data-motion','reduced');
 await page.locator('.mission-heading .eyebrow').evaluate(el=>{el.textContent='DESIGN PREVIEW · SYNTHETIC AGENTS';});
 await page.screenshot({path:'test-results/team-office-light.png',fullPage:true});
 for(const width of [1100,900,760,550]){await page.setViewportSize({width,height:1100});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),`No overflow at ${width}px`);}
 await page.screenshot({path:'test-results/team-office-small.png',fullPage:true});
 assert.deepEqual(errors,[]);console.log('Team office UI passed: real selection routing, decisions, follow-up, projects/search, observed inspector, view switch, privacy, themes and responsive layout. Synthetic bridge only.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
