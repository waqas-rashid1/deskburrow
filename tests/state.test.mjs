import test from 'node:test';
import assert from 'node:assert/strict';
import {Observatory,normalize} from '../core/state.mjs';
const event=(hook_event_name,extra={})=>({session_id:'s',cwd:'/projects/app',hook_event_name,...extra});
test('all adapters strip content and keep only monitoring metadata',()=>{
  for(const provider of ['claude','codex','cursor']) {
    const out=normalize(provider,event('PostToolUse',{prompt:'SECRET',tool_input:{command:'SECRET',file_path:'/x'},tool_response:'SECRET',reasoning:'SECRET'}));
    assert.equal(out.file,'/x');assert.ok(!JSON.stringify(out).includes('SECRET'));
  }
  assert.equal(normalize('unknown',event('Stop')),null);
  assert.equal(normalize('claude',{}),null);
  assert.equal(normalize('claude',event('Unsupported')),null);
});
test('provider/session/agent identities never collide',()=>{
  const s=new Observatory();for(const p of ['claude','codex','cursor'])s.ingest(p,event('SessionStart'));
  s.ingest('claude',event('SubagentStart',{agent_id:'helper'}));assert.equal(s.snapshot().sessions.length,4);
});
test('parallel completion does not clear an unrelated permission request',()=>{
  const s=new Observatory();s.ingest('claude',event('PreToolUse',{tool_name:'Bash',tool_use_id:'a'}));
  s.ingest('claude',event('PreToolUse',{tool_name:'Read',tool_use_id:'b'}));
  s.ingest('claude',event('PermissionRequest',{tool_name:'Bash'}));
  s.ingest('claude',event('PostToolUse',{tool_name:'Read',tool_use_id:'b'}));
  assert.equal(s.snapshot().sessions[0].status,'attention');
  s.ingest('claude',event('PostToolUse',{tool_name:'Bash',tool_use_id:'a'}));
  assert.equal(s.snapshot().sessions[0].status,'active');
});
test('stale activity becomes unknown, never successful',()=>{
  let now=100;const s=new Observatory({clock:()=>now,staleMs:100});s.ingest('codex',event('UserPromptSubmit'));now=201;
  assert.equal(s.snapshot().sessions[0].status,'unknown');s.ingest('codex',event('Stop'));now=999;
  assert.equal(s.snapshot().sessions[0].status,'completed');
});
test('parent completion does not close its child',()=>{
 const s=new Observatory();s.ingest('codex',event('SubagentStart',{agent_id:'a'}));s.ingest('codex',event('Stop'));
 assert.equal(s.snapshot().sessions.find(a=>a.agentId==='a').status,'active');
});
test('Cursor completion errors and aborted turns are distinguished',()=>{
 const s=new Observatory();s.ingest('cursor',{conversation_id:'c',hook_event_name:'stop',status:'error'});
 assert.equal(s.snapshot().sessions[0].status,'error');
 s.ingest('cursor',{conversation_id:'c',hook_event_name:'stop',status:'aborted'});
 assert.equal(s.snapshot().sessions[0].status,'interrupted');
});
test('memory is bounded and active sessions cannot be dismissed',()=>{
 const s=new Observatory({maxSessions:2});for(let i=0;i<600;i++)s.ingest('claude',event('UserPromptSubmit',{session_id:String(i)}));
 assert.equal(s.snapshot().sessions.length,2);assert.equal(s.timeline.length,500);
 assert.equal(s.dismiss(s.snapshot().sessions[0].id),false);
});
