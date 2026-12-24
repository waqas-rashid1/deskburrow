import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {stopTestApp} from '../scripts/lib/electron-test.mjs';

function application({exitCode=null,signalCode=null,close}={}) {
 const child=Object.assign(new EventEmitter(),{exitCode,signalCode});
 return {child,instance:{process:()=>child,evaluate:close||(()=>{setImmediate(()=>child.emit('exit',0));return Promise.resolve();})}};
}
test('Electron cleanup returns when the process has already exited by signal',async()=>{
 const {instance}=application({signalCode:'SIGKILL',close:()=>assert.fail('Must not close a dead process')});
 await stopTestApp(instance);
});
test('Electron cleanup observes graceful process exit',async()=>{
 const {child,instance}=application();await stopTestApp(instance);
 assert.equal(child.listenerCount('exit'),0);assert.equal(child.listenerCount('error'),0);
});
test('Electron cleanup rejects on a deadline even when no exit event arrives',async()=>{
 const {child,instance}=application({close:()=>new Promise(()=>{})});let killed=0;
 await assert.rejects(stopTestApp(instance,{timeoutMs:20,terminate:()=>{killed++;}}),/did not exit/);
 assert.equal(killed,1);assert.equal(child.listenerCount('exit'),0);assert.equal(child.listenerCount('error'),0);
});
test('Electron crash cleanup uses termination instead of graceful quit',async()=>{
 const {child,instance}=application({close:()=>assert.fail('Crash must skip graceful quit')});
 await stopTestApp(instance,{crash:true,terminate:()=>setImmediate(()=>child.emit('exit',null,'SIGKILL'))});
 assert.equal(child.listenerCount('exit'),0);
});
test('Electron cleanup surfaces quit-request errors without waiting for exit',async()=>{
 const {instance}=application({close:()=>Promise.reject(new Error('close failed'))});
 await assert.rejects(stopTestApp(instance),/close failed/);
});
