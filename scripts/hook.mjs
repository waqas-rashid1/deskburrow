// Installed into the app's private data directory. Never emit provider decisions.
import fs from 'node:fs';
import http from 'node:http';

const [provider, event, endpointFile] = process.argv.slice(2);
let input = ''; let size = 0;
const finish = () => { process.exitCode = 0; };
const deadline = setTimeout(() => process.exit(0), 900);
process.stdin.on('data', c => { size += c.length; if (size > 8*1024*1024) process.exit(0); input += c; });
process.stdin.on('error', finish);
process.stdin.on('end', () => {
  // Cursor's prompt hook explicitly requires a continue field. No permission hooks
  // are installed for Cursor; observing must not grant or deny tool permissions.
  if (provider === 'cursor' && event === 'beforeSubmitPrompt') process.stdout.write('{"continue":true}\n');
  try {
    const raw = JSON.parse(input);
    const payload = { hook_event_name: event };
    for (const key of ['session_id','conversation_id','parent_conversation_id','agent_id','subagent_id','agent_type','subagent_type','cwd','tool_name','tool_use_id','tool_call_id','file_path','status']) {
      if (typeof raw[key] === 'string') payload[key] = raw[key].slice(0,1024);
    }
    if (Array.isArray(raw.workspace_roots)) payload.workspace_roots = raw.workspace_roots.filter(x => typeof x === 'string').slice(0,1).map(x=>x.slice(0,1024));
    if (typeof raw.tool_input?.file_path === 'string') payload.file_path = raw.tool_input.file_path.slice(0,1024);
    const { port, token } = JSON.parse(fs.readFileSync(endpointFile,'utf8'));
    if (!Number.isInteger(port) || port < 1 || port > 65535 || typeof token !== 'string') return;
    const req = http.request({host:'127.0.0.1', port, path:'/events', method:'POST', headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`}, timeout:600}, res=>{res.resume(); res.on('end',()=>clearTimeout(deadline));});
    req.on('error',()=>clearTimeout(deadline)); req.on('timeout',()=>req.destroy());
    req.end(JSON.stringify({provider,payload}));
  } catch { clearTimeout(deadline); }
});
