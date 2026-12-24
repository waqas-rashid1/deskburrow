import {app,BrowserWindow,ipcMain,shell,clipboard,dialog,Notification,Tray,Menu,nativeImage} from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync,spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {Observatory} from '../core/state.mjs';
import {startCollector} from '../core/collector.mjs';
import {Integrations} from '../core/integrations.mjs';
import {ControlHub} from '../core/hub.mjs';
import {externalURL} from '../core/external.mjs';
import {updates} from './updates.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
if (process.env.DESKBURROW_TEST_DATA) app.setPath('userData',process.env.DESKBURROW_TEST_DATA);
const dataDir = app.getPath('userData');
const store = new Observatory();
const control = new ControlHub();
if(process.env.DESKBURROW_TEST_DATA&&process.env.DESKBURROW_TEST_CODEX_SCRIPT){const {CodexClient}=await import('../core/codex-client.mjs');control.rooms.codex.factory=options=>new CodexClient({...options,args:[process.env.DESKBURROW_TEST_CODEX_SCRIPT]});}
let drafts={};let saveTimer;let updater;const logins=new Map();
let controlledHistory=[];
let controlWrites=Promise.resolve();
function saveControlSettings(){
 const value=JSON.stringify({paths:control.paths,provider:control.selected,history:controlledHistory.slice(-100),chats:control.snapshot().chats.map(({id,title,cwd,controlled,parentId})=>({id,title,cwd,controlled,parentId})),drafts});
 controlWrites=controlWrites.catch(()=>{}).then(async()=>{await fs.writeFile(path.join(dataDir,'control.json.tmp'),value,{mode:0o600});await fs.rename(path.join(dataDir,'control.json.tmp'),path.join(dataDir,'control.json'));});
 return controlWrites;
}
async function rememberChat(id){const c=control.chats.get(id);controlledHistory=controlledHistory.filter(x=>x.id!==id);controlledHistory.push({id,title:c.title,cwd:c.cwd});await saveControlSettings();}
function controlSnapshot(){return {...control.snapshot(),history:controlledHistory,drafts,updates:updater?.snapshot()};}
let win, tray, collector, integrations, quitting=false, timer;
let prefs = {theme:'dark',accent:'mint',workspace:'My workspace',privateMode:false,reducedMotion:false,notifications:false,mutedProjects:[]};
const pending = new Map();
const entry = pathToFileURL(path.join(root,'dist/index.html')).href;
const allowedSender = event => event.senderFrame?.url.split('#')[0] === entry;

function handle(name,fn) { ipcMain.handle(name,(event,...args)=>{ if(!allowedSender(event)) throw new Error('Untrusted window'); return fn(...args); }); }
function send() { if(win && !win.isDestroyed()) win.webContents.send('state',{...store.snapshot(),prefs}); }
function show() { if(win) {win.show();win.focus();} }
function notify(title,body) { if(Notification.isSupported()) {const n=new Notification({title,body,icon:path.join(root,'assets/icon.png')});n.on('click',show);n.show();} }
function findNode() {
  const candidates = ['node',path.join(app.getPath('home'),'.local/bin/node'),'/usr/local/bin/node','/opt/homebrew/bin/node',process.env.DESKBURROW_NODE].filter(Boolean);
  for(const candidate of candidates) {
    const r=spawnSync(candidate,['-p','JSON.stringify({path:process.execPath,major:Number(process.versions.node.split(".")[0])})'],{encoding:'utf8',timeout:2000,windowsHide:true});
    try {const n=JSON.parse(r.stdout);if(n.major>=22&&path.isAbsolute(n.path))return n.path;} catch {}
  }
  return '';
}
let preferenceWrites = Promise.resolve();
function savePrefs(patch) {
  const result = preferenceWrites.then(() => persistPrefs(patch));
  preferenceWrites = result.catch(() => {});
  return result;
}
async function persistPrefs(patch) {
  if(!patch || typeof patch!=='object' || Array.isArray(patch)) throw new Error('Invalid preferences');
  const next={...prefs};
  for(const k of ['privateMode','reducedMotion','notifications']) if(typeof patch[k]==='boolean') next[k]=patch[k];
  if(['dark','light'].includes(patch.theme)) next.theme=patch.theme;
  if(['mint','lavender','peach'].includes(patch.accent)) next.accent=patch.accent;
  if(typeof patch.workspace==='string') next.workspace=patch.workspace.replace(/[\x00-\x1f]/g,'').slice(0,40)||'My workspace';
  if(Array.isArray(patch.mutedProjects)) next.mutedProjects=patch.mutedProjects.filter(x=>typeof x==='string').slice(0,200);
  await fs.writeFile(path.join(dataDir,'preferences.json.tmp'),JSON.stringify(next),{mode:0o600});
  await fs.rename(path.join(dataDir,'preferences.json.tmp'),path.join(dataDir,'preferences.json'));
  prefs=next;send();return prefs;
}

if(!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance',show);
  app.whenReady().then(async () => {
  await fs.mkdir(dataDir,{recursive:true,mode:0o700});
  try {const settings=JSON.parse(await fs.readFile(path.join(dataDir,'control.json'),'utf8'));for(const p of ['codex','claude','cursor'])if(typeof settings.paths?.[p]==='string')control.paths[p]=settings.paths[p];if(settings.runtimePath)control.paths.codex=settings.runtimePath;if(process.env.DESKBURROW_CODEX)control.paths.codex=process.env.DESKBURROW_CODEX;if(Array.isArray(settings.history))controlledHistory=settings.history.filter(h=>typeof h?.id==='string').slice(-100).map(h=>({...h,id:h.id.includes('::')?h.id:`codex::${h.id}`}));control.restore(settings.chats||controlledHistory);if(['codex','claude','cursor'].includes(settings.provider))control.selected=settings.provider;if(settings.drafts&&typeof settings.drafts==='object')drafts=settings.drafts;}catch{}
  try {await savePrefs(JSON.parse(await fs.readFile(path.join(dataDir,'preferences.json'),'utf8')));} catch {}
  try {
    collector=await startCollector(store);
    await fs.writeFile(path.join(dataDir,'endpoint.json'),JSON.stringify({port:collector.port,token:collector.token}),{mode:0o600});
    await fs.chmod(path.join(dataDir,'endpoint.json'),0o600);
  } catch(error) { dialog.showErrorBox('Deskburrow could not start',error.message); app.exit(1); }
  integrations=new Integrations({home:process.env.DESKBURROW_TEST_HOME||app.getPath('home'),dataDir,nodePath:findNode(),hookSource:path.join(root,'scripts/hook.mjs'),codexHome:process.env.CODEX_HOME});
  win=new BrowserWindow({width:1440,height:960,minWidth:720,minHeight:540,title:'Deskburrow',backgroundColor:'#111916',icon:path.join(root,'assets/icon.png'),show:false,webPreferences:{preload:path.join(root,'electron/preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',event=>event.preventDefault());
  win.webContents.session.setPermissionRequestHandler((_web,_permission,callback)=>callback(false));
  win.webContents.session.setPermissionCheckHandler(()=>false);
  win.once('ready-to-show',()=>win.show());
  win.on('close',event=>{if(!quitting&&tray){event.preventDefault();win.hide();}});
  try {tray=new Tray(nativeImage.createFromPath(path.join(root,'assets/icon.png')).resize({width:22,height:22}));tray.setToolTip('Deskburrow');tray.setContextMenu(Menu.buildFromTemplate([{label:'Open Deskburrow',click:show},{type:'separator'},{label:'Quit Deskburrow',click:()=>{quitting=true;app.quit();}}]));tray.on('click',show);}catch{}
  Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'Deskburrow',submenu:[{label:'Show window',click:show},{label:'Quit',accelerator:'CmdOrCtrl+Q',click:()=>{quitting=true;app.quit();}}]},{label:'Edit',submenu:[{role:'copy'},{role:'paste'},{role:'selectAll'}]},{label:'View',submenu:[{role:'resetZoom'},{role:'zoomIn'},{role:'zoomOut'},{role:'togglefullscreen'}]}]));
  updater=updates({app,control,emit:()=>{if(win&&!win.isDestroyed())win.webContents.send('control-state',controlSnapshot());}});
  let lastRequests=new Set();
  control.on('change',()=>{
    clearTimeout(saveTimer);saveTimer=setTimeout(()=>void saveControlSettings().catch(()=>{}),500);
    if(win&&!win.isDestroyed())win.webContents.send('control-state',controlSnapshot());
    const requests=control.snapshot().requests;
    if(prefs.notifications&&requests.some(r=>!lastRequests.has(r.id)&&!prefs.mutedProjects.includes(control.chats.get(r.threadId)?.cwd)))notify('An agent needs your input','Open Workbench to review the request.');
    lastRequests=new Set(requests.map(r=>r.id));
  });
  handle('control-snapshot',()=>controlSnapshot());
  handle('control-connect',async()=>{await control.connect();return controlSnapshot();});
  handle('control-disconnect',async()=>{const room=control.rooms[control.selected];if(room.snapshot().chats.some(c=>['starting','working','waiting'].includes(c.status))){const r=await dialog.showMessageBox(win,{type:'question',title:'Disconnect this provider?',message:'Active chats on this connection will be interrupted.',buttons:['Keep connected','Interrupt and disconnect'],defaultId:0,cancelId:0});if(r.response!==1)return controlSnapshot();}await room.shutdown();return controlSnapshot();});
  handle('control-runtime',async()=>{
    if(control.connected||control.connecting)throw new Error('Disconnect this provider before changing its runtime.');
    const selected=await dialog.showOpenDialog(win,{title:`Choose the installed ${control.selected} executable`,properties:['openFile']});
    if(!selected.canceled)control.paths[control.selected]=selected.filePaths[0];await saveControlSettings();return control.paths[control.selected];
  });
  handle('control-provider',provider=>{control.select(provider);return controlSnapshot();});
  handle('control-list',cursor=>control.list(cursor));
  handle('control-history',(id,cursor)=>control.history(id,cursor));
  handle('control-children',id=>control.children(id));
  handle('control-draft',async(id,value)=>{if(typeof id!=='string'||!control.chats.has(id)||typeof value!=='string'||value.length>64000)throw new Error('Invalid draft.');drafts[id]=value;await saveControlSettings();return true;});
  async function openAuth(value){const url=externalURL(value);const result=await dialog.showMessageBox(win,{type:'question',title:'Open external authorization',message:`Continue in your browser at ${url.host}?`,detail:'Only proceed if you trust this provider and the requested action. Return here when finished. Closing a browser tab does not approve a request.',buttons:['Open browser','Cancel'],defaultId:1,cancelId:1});if(result.response!==0)return false;await shell.openExternal(url.href);return true;}
  handle('control-open-request',async id=>{const r=control.snapshot().requests.find(x=>x.id===id);if(!r||r.mode!=='url')throw new Error('Authorization request expired.');return openAuth(r.url);});
  handle('control-login',async methodId=>{const p=control.selected;const room=control.rooms[p];
    if(p==='codex'){room.ensure();const result=await room.client.request('account/login/start',{type:'chatgpt'});if(result.authUrl)await openAuth(result.authUrl);return 'Complete sign-in in your browser. The runtime receives the result directly.';}
    if(p==='cursor'){room.ensure();await room.client.request('authenticate',{methodId});return 'Provider authentication completed.';}
    if(logins.has(p))throw new Error('Claude sign-in is already running. Complete its browser flow first.');
    const child=spawn(control.paths.claude,['auth','login'],{stdio:['ignore','pipe','pipe'],windowsHide:true});logins.set(p,child);child.stdout.on('data',()=>{});child.stderr.on('data',()=>{});child.on('error',e=>{logins.delete(p);room.error=`Could not start Claude sign-in: ${e.message}`;room.changed();});child.on('exit',code=>{logins.delete(p);room.error=code===0?'':'Claude login did not complete. Try signing in again.';room.authNotice=code===0?'Claude sign-in completed. Connect to start working.':'';room.changed();});
    return 'Claude sign-in started. Complete the provider’s browser flow, then connect. If no browser opens, use the provider’s own login command.';
  });
  handle('control-updates',action=>updater.action(action));
  handle('control-folder',async()=>{const selected=await dialog.showOpenDialog(win,{title:'Choose the project this chat may work in',properties:['openDirectory']});return selected.canceled?'':selected.filePaths[0];});
  handle('control-start',async cwd=>{
    if(typeof cwd!=='string'||!path.isAbsolute(cwd)||!(await fs.stat(cwd)).isDirectory())throw new Error('Choose an existing absolute project folder.');
    const id=await control.start({cwd});await rememberChat(id);return id;
  });
  handle('control-resume',async (id,cwd)=>{
    const result=await dialog.showMessageBox(win,{type:'question',title:'Resume provider chat here?',message:'Stop using this chat in other clients before continuing.',detail:'Deskburrow will resume this local provider session using its configured permissions. Do not run the same chat concurrently in another client.',buttons:['Resume here','Cancel'],defaultId:1,cancelId:1});
    if(result.response!==0)return null;const loaded=await control.resume(id,cwd);await rememberChat(loaded);return loaded;
  });
  handle('control-prompt',async(id,prompt)=>{const result=await control.prompt(id,prompt);await rememberChat(id);return result;});
  handle('control-interrupt',id=>control.interrupt(id));
  handle('control-answer',(id,answer)=>control.answer(id,answer));
  handle('snapshot',()=>({...store.snapshot(),prefs}));
  handle('connections',async()=>({items:await integrations.statuses(),nodeReady:!!integrations.nodePath,collectorReady:!!collector,platform:process.platform}));
  handle('integration-preview',async(provider,remove)=>{
    const p=await integrations.preview(provider,remove===true);const id=randomUUID();pending.clear();pending.set(id,p);
    // The UI receives a summary, never the user's existing config contents.
    return {id,provider,target:p.target,remove:p.remove,events:integrations.nodePath ? (await import('../core/integrations.mjs')).hookEvents[provider] : []};
  });
  handle('integration-apply',async id=>{const p=pending.get(id);if(!p)throw new Error('Preview expired. Review the connection again.');pending.delete(id);return integrations.apply(p);});
  handle('preferences',patch=>savePrefs(patch));
  handle('dismiss',id=>store.dismiss(id));
  handle('window-mode',mode=>{
    if(mode==='compact'){win.setMinimumSize(460,240);win.setSize(540,330);win.setAlwaysOnTop(true);}
    else if(mode==='full'){win.setAlwaysOnTop(false);win.setMinimumSize(720,540);win.setSize(1440,960);}
    else if(mode==='pin'){win.setAlwaysOnTop(!win.isAlwaysOnTop());}
    return {pinned:win.isAlwaysOnTop()};
  });
  handle('open-project',async id=>{
    const s=store.sessions.get(id);if(!s||!path.isAbsolute(s.cwd))throw new Error('No local project folder is available.');
    const stat=await fs.stat(s.cwd);if(!stat.isDirectory())throw new Error('The project folder no longer exists.');
    const result=await dialog.showMessageBox(win,{type:'question',title:'Open project folder',message:'Open this folder in your file manager?',detail:s.cwd,buttons:['Open folder','Cancel'],defaultId:1,cancelId:1});
    if(result.response!==0)return false;
    const error=await shell.openPath(s.cwd);if(error)throw new Error(error);return true;
  });
  handle('copy-session',id=>{const s=store.sessions.get(id);if(!s)throw new Error('Session is no longer available.');clipboard.writeText(s.sessionId);return true;});
  handle('notify-test',()=>{notify('Your burrow is connected','Desktop notifications are ready.');return Notification.isSupported();});
  handle('export-card',async()=>{
    const all=store.snapshot().sessions;const active=all.filter(s=>['working','active'].includes(s.status)).length;
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" rx="36" fill="#111916"/><rect x="65" y="65" width="70" height="70" rx="22" fill="#b9edb0"/><text x="160" y="115" fill="#eef3e8" font-family="sans-serif" font-size="44" font-weight="bold">deskburrow</text><text x="70" y="250" fill="#eef3e8" font-family="sans-serif" font-size="64">A little home for your AI team.</text><text x="70" y="350" fill="#b9edb0" font-family="sans-serif" font-size="36">${all.length} observed agents · ${active} active</text><text x="70" y="525" fill="#a2b2a4" font-family="sans-serif" font-size="23">Local activity snapshot · Claude Code / Codex / Cursor</text><text x="70" y="565" fill="#a2b2a4" font-family="sans-serif" font-size="20">Private by design. No project names, paths, or session IDs.</text></svg>`;
    const result=await dialog.showSaveDialog(win,{defaultPath:'deskburrow-snapshot.svg',filters:[{name:'SVG image',extensions:['svg']}]});
    if(result.canceled||!result.filePath)return false;await fs.writeFile(result.filePath,svg);return true;
  });
  let notified=new Map();
  store.on('change',snapshot=>{
    send();
    for(const s of snapshot.sessions) {
      const previous=notified.get(s.id);
      if(s.status==='attention'&&previous!=='attention'&&prefs.notifications&&!prefs.mutedProjects.includes(s.cwd)) notify('An agent needs your attention',prefs.privateMode?'Open Deskburrow for details.':`${s.provider} is waiting for a permission decision in its source app.`);
      notified.set(s.id,s.status);
    }
    if(notified.size>400)notified=new Map(snapshot.sessions.map(s=>[s.id,s.status]));
  });
  timer=setInterval(send,5000);timer.unref();
  app.on('activate',show);
  let shutdownComplete=false,shutdownPending=false;
  app.on('before-quit',event=>{
    if(shutdownComplete)return;event.preventDefault();if(shutdownPending)return;shutdownPending=true;
    void (async()=>{
      const active=control.snapshot().chats.some(c=>c.controlled&&['starting','working','waiting'].includes(c.status));
      if(active){const choice=await dialog.showMessageBox(win,{type:'question',title:'Quit while agents are working?',message:'Quitting interrupts chats controlled by Deskburrow.',buttons:['Keep working','Interrupt and quit'],defaultId:0,cancelId:0});if(choice.response!==1){quitting=false;shutdownPending=false;return;}}
      clearTimeout(saveTimer);await saveControlSettings();await controlWrites;for(const child of logins.values())child.kill();await control.shutdown();quitting=true;clearInterval(timer);collector?.server.close();await fs.unlink(path.join(dataDir,'endpoint.json')).catch(()=>{});shutdownComplete=true;app.quit();
    })().catch(()=>{shutdownPending=false;quitting=false;});
  });
  app.on('window-all-closed',()=>{if(!tray)app.quit();});
  // Register quit handling before the renderer becomes observable. Early quits
  // must persist state and close the app rather than hiding it in the tray.
  await win.loadFile(path.join(root,'dist/index.html'));
  }).catch(error => {
    // Closing a window can reject its pending loadFile promise. A requested
    // shutdown is not a startup failure and must not open a blocking dialog.
    if(quitting)return;
    dialog.showErrorBox('Deskburrow could not start',error.message);app.exit(1);
  });
}
