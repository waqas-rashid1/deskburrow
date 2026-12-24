import {spawnSync} from 'node:child_process';

// Playwright launches a cmd.exe wrapper on Windows. Killing just that wrapper
// leaves Electron holding the profile lock, so the crash check must stop its tree.
function killTestProcess(child) {
 if(process.platform==='win32') {
  const result=spawnSync('taskkill',['/pid',String(child.pid),'/T','/F'],{windowsHide:true,timeout:5000});
  if(result.error)throw result.error;
  if(result.status!==0&&child.exitCode===null&&child.signalCode===null)throw new Error('Could not terminate the isolated Electron process tree.');
 } else child.kill('SIGKILL');
}

export async function stopTestApp(instance,{crash=false,timeoutMs=10000,terminate=killTestProcess}={}) {
 const child=instance.process();
 if(child.exitCode!==null||child.signalCode!==null)return;
 await new Promise((resolve,reject)=>{
  const finish=error=>{clearTimeout(timer);child.removeListener('exit',onExit);child.removeListener('error',onError);error?reject(error):resolve();};
  const onExit=()=>finish();
  const onError=error=>finish(error);
  const timer=setTimeout(()=>{
   // Reject even if no exit event arrives; cleanup must never wait indefinitely.
   child.removeListener('exit',onExit);
   try{terminate(child);}catch{}
   finish(new Error(`Isolated Electron test process did not exit within ${timeoutMs} ms.`));
  },timeoutMs);
  child.once('exit',onExit);child.once('error',onError);
  try{if(crash)terminate(child);else void instance.evaluate(({Menu})=>{
   const quit=Menu.getApplicationMenu()?.items.find(item=>item.label==='Deskburrow')?.submenu?.items.find(item=>item.label==='Quit');
   if(!quit)throw new Error('Deskburrow Quit menu is unavailable.');
   // Return the inspector response before quitting. Exercise the same menu
   // action users invoke, without Playwright closing the context beforehand.
   setImmediate(()=>quit.click());
  }).catch(onError);}catch(error){finish(error);}
 });
}
