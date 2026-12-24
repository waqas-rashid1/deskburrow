import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {parse} from 'jsonc-parser';
import {Integrations,hookEvents,transformConfig,quote} from '../core/integrations.mjs';
const command=e=>`deskburrow-test ${e}`;
const owned=c=>typeof c==='string'&&c.startsWith('deskburrow-test ');
test('JSONC comments and unrelated settings/hooks survive installation and removal',()=>{
 const original='{// keep this comment\n"model":"mine","hooks":{"Stop":[{"hooks":[{"type":"command","command":"other"}]}]}}';
 const installed=transformConfig(original,'claude',command,owned);
 assert.ok(installed.includes('// keep this comment'));assert.equal(parse(installed).model,'mine');
 assert.equal(parse(installed).hooks.Stop.length,2);
 const repeated=transformConfig(installed,'claude',command,owned);
 assert.equal(parse(repeated).hooks.Stop.length,2);
 const removed=parse(transformConfig(repeated,'claude',command,owned,true));
 assert.deepEqual(removed,parse(original));
});
test('Cursor profile contains no permission-decision hooks',()=>{
 for(const e of ['preToolUse','beforeShellExecution','beforeMCPExecution','beforeReadFile','subagentStart'])assert.ok(!hookEvents.cursor.includes(e));
 const c=parse(transformConfig('{}','cursor',command,owned));assert.equal(c.version,1);assert.equal(c.hooks.stop[0].command,command('stop'));
});
test('malformed configuration is not overwritten',()=>{
 for(const text of ['{invalid','[]','null','{"hooks":42}','{"hooks":{"Stop":{}}}'])assert.throws(()=>transformConfig(text,'claude',command,owned));
});
test('paths are shell quoted and unsafe Windows expansions rejected',()=>{
 assert.equal(quote("/a 'b/$HOME",'linux'),"'/a '\\''b/$HOME'");
 assert.throws(()=>quote('C:\\%SECRET%\\x','win32'));
});
test('installer detects concurrent edits, creates backups and uninstalls owned hooks',async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'deskburrow-config-'));try {
 const hook=path.join(temp,'source.mjs');await fs.writeFile(hook,'// test');
 const i=new Integrations({home:temp,dataDir:path.join(temp,'data'),nodePath:process.execPath,hookSource:hook});
 const preview=await i.preview('codex');await i.apply(preview);
 assert.equal((await i.statuses()).find(x=>x.provider==='codex').configured,true);
 const removal=await i.preview('codex',true);
 await fs.writeFile(i.target('codex'),removal.original+'\n');
 await assert.rejects(i.apply(removal),/changed since preview/);
 const actual=await i.preview('codex',true);const result=await i.apply(actual);
 assert.equal((await i.statuses()).find(x=>x.provider==='codex').configured,false);
 assert.ok(await fs.stat(result.backup));
 }finally{await fs.rm(temp,{recursive:true,force:true});}
});

test('unknown Cursor schema is rejected',()=>{
 assert.throws(()=>transformConfig('{"version":2}', 'cursor',command,owned),/Unsupported Cursor/);
});
test('linked settings are never replaced',async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'deskburrow-link-'));try {
 const i=new Integrations({home:temp,dataDir:path.join(temp,'data'),nodePath:process.execPath});
 await fs.mkdir(path.dirname(i.target('claude')),{recursive:true});
 const original=path.join(temp,'managed.json');await fs.writeFile(original,'{}');
 await fs.symlink(original,i.target('claude'));
 await assert.rejects(i.preview('claude'),/regular file/);
 assert.equal(await fs.readFile(original,'utf8'),'{}');
 }finally{await fs.rm(temp,{recursive:true,force:true});}
});
