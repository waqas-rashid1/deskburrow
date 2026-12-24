import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {Observatory} from '../core/state.mjs';
import {startCollector} from '../core/collector.mjs';

test('loopback endpoint rejects unauthenticated and browser-origin events',async()=>{
 const store=new Observatory();const c=await startCollector(store);try{
 const url=`http://127.0.0.1:${c.port}/events`;
 const body=JSON.stringify({provider:'claude',payload:{session_id:'s',hook_event_name:'Stop'}});
 assert.equal((await fetch(url,{method:'POST',body})).status,401);
 const headers={'Content-Type':'application/json',Authorization:`Bearer ${c.token}`};
 assert.equal((await fetch(url,{method:'POST',headers:{...headers,Origin:'https://untrusted.example'},body})).status,403);
 assert.equal((await fetch(url,{method:'POST',headers,body:'invalid'})).status,400);
 assert.equal((await fetch(url,{method:'POST',headers,body:JSON.stringify({provider:'no',payload:{}})})).status,422);
 assert.equal((await fetch(url,{method:'POST',headers,body})).status,204);
 assert.equal(store.snapshot().sessions[0].status,'completed');
 }finally{await c.close();}
});
test('real forwarder executable sends only metadata and exits successfully offline',async()=>{
 const store=new Observatory();const c=await startCollector(store);const temp=await fs.mkdtemp(path.join(os.tmpdir(),'deskburrow-hook-'));
 const endpoint=path.join(temp,'endpoint.json');await fs.writeFile(endpoint,JSON.stringify({port:c.port,token:c.token}));
 const execute=(provider,event)=>new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,['scripts/hook.mjs',provider,event,endpoint]);let output='';child.stdout.on('data',d=>output+=d);child.on('error',reject);child.on('close',code=>resolve({code,output}));
  child.stdin.end(JSON.stringify({session_id:'s',conversation_id:'c',prompt:'SECRET',tool_input:{command:'SECRET',file_path:'/x'},tool_name:'Read'}));
 });
 try{
 for(const p of ['claude','codex','cursor'])assert.equal((await execute(p,p==='cursor'?'postToolUse':'PostToolUse')).code,0);
 assert.equal(store.snapshot().sessions.length,3);assert.ok(!JSON.stringify(store.snapshot()).includes('SECRET'));
 assert.deepEqual(await execute('cursor','beforeSubmitPrompt'),{code:0,output:'{"continue":true}\n'});
 }finally{await c.close();}
 assert.equal((await execute('claude','Stop')).code,0);
 await fs.rm(temp,{recursive:true,force:true});
});
