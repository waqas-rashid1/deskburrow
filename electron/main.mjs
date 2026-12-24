import {app,BrowserWindow,ipcMain,shell,clipboard,dialog,Notification,Tray,Menu,nativeImage} from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {Observatory} from '../core/state.mjs';
import {startCollector} from '../core/collector.mjs';
import {Integrations} from '../core/integrations.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
if (process.env.DESKBURROW_TEST_DATA) app.setPath('userData',process.env.DESKBURROW_TEST_DATA);
const dataDir = app.getPath('userData');
const store = new Observatory();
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
  await win.loadFile(path.join(root,'dist/index.html'));
  app.on('activate',show);
  app.on('before-quit',()=>{quitting=true;clearInterval(timer);collector?.server.close();fs.unlink(path.join(dataDir,'endpoint.json')).catch(()=>{});});
  app.on('window-all-closed',()=>{if(!tray)app.quit();});
  }).catch(error => { dialog.showErrorBox('Deskburrow could not start', error.message); app.exit(1); });
}
