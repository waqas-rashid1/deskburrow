import {EventEmitter} from 'node:events';
import {randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const exec=promisify(execFile);
// Provider-owned sessions and permission callbacks. No terminal scraping.
export class ClaudeClient extends EventEmitter {
 constructor({executable='claude',sdk}={}){super();this.executable=executable;this.sdk=sdk;this.sessions=new Map();this.pending=new Map();this.runs=new Map();this.toolAgents=new Map();this.knownAgents=new Set();this.agentParents=new Map();}
 async start(){this.sdk??=await import('@anthropic-ai/claude-agent-sdk');await exec(this.executable,['--version'],{timeout:15000,windowsHide:true});}
 event(method,params){this.emit('notification',{method,params});}
 emitItem(threadId,turnId,item){this.event('item/completed',{threadId,turnId,item});}
 async request(method,p={}){
  if(method==='thread/start'){const thread={id:randomUUID(),cwd:p.cwd,name:'New Claude chat'};this.sessions.set(thread.id,{...thread,fresh:true});return {thread};}
  if(method==='thread/resume'){const info=await this.sdk.getSessionInfo(p.threadId);if(!info)throw new Error('Claude session not found.');const thread={id:info.sessionId,cwd:info.cwd,name:info.summary};this.sessions.set(thread.id,thread);return {thread};}
  if(method==='thread/list'){const offset=Number(p.cursor||0);const rows=await this.sdk.listSessions({limit:50,offset});return {data:rows.map(x=>({id:x.sessionId,name:x.summary,cwd:x.cwd})),nextCursor:rows.length===50?String(offset+50):null};}
  if(method==='thread/turns/list'){
   const s=this.sessions.get(p.threadId);const offset=Number(p.cursor||0);const opts={limit:50,offset,dir:s?.cwd};const rows=s?.parent?await this.sdk.getSubagentMessages(s.parent.split('/agent/')[0],s.agent,opts):await this.sdk.getSessionMessages(p.threadId,opts);
   return {data:rows.map(m=>({id:m.uuid,items:this.items(m)})).reverse(),nextCursor:rows.length===50?String(offset+50):null};
  }
  if(method==='children/list'){const s=this.sessions.get(p.threadId);const ids=await this.sdk.listSubagents(p.threadId,{dir:s?.cwd});for(const id of ids)this.child(p.threadId,id,id,'unknown');return {};}
  if(method==='turn/start'){const s=this.sessions.get(p.threadId);if(!s)throw new Error('Resume this Claude session first.');const turnId=randomUUID();const abort=new AbortController();this.runs.set(p.threadId,{abort,turnId});this.event('turn/started',{threadId:p.threadId,turn:{id:turnId}});void this.run(s,turnId,p.input.map(x=>x.text).join('\n'),abort);return {turn:{id:turnId}};}
  if(method==='turn/interrupt'){this.runs.get(p.threadId)?.abort.abort();return {};}
  throw new Error('This Claude runtime operation is not supported.');
 }
 child(parent,agent,title,status='running'){
  parent=this.agentParents.get(agent)||parent;this.agentParents.set(agent,parent);const id=`${parent}/agent/${agent}`;if(!this.sessions.has(id))this.sessions.set(id,{id,parent,agent,cwd:this.sessions.get(parent)?.cwd});this.knownAgents.add(agent);
  this.event('item/completed',{threadId:parent,item:{id:`child:${agent}`,type:'collabAgentToolCall',tool:'subagent',receiverThreadIds:[id],agentsStates:{[id]:{status}},prompt:title}});return id;
 }
 items(m){const blocks=typeof m.message?.content==='string'?[{type:'text',text:m.message.content}]:m.message?.content||[];return blocks.flatMap((b,i)=>{
  const id=`${m.uuid}:${i}`;if(b.type==='text'&&blocks.slice(0,i).some(x=>x.type==='text'))return [];if(b.type==='text')b={...b,text:blocks.filter(x=>x.type==='text').map(x=>x.text).join('\n')};
  if(b.type==='text')return [{id,type:m.type==='user'?'userMessage':'agentMessage',text:b.text,content:[{type:'text',text:b.text}]}];
  if(b.type==='tool_use')return [{id:b.id,type:'dynamicToolCall',tool:b.name,status:'inProgress',detail:JSON.stringify(b.input)}];
  if(b.type==='tool_result')return [{id:b.tool_use_id,type:'dynamicToolCall',status:b.is_error?'failed':'completed',detail:typeof b.content==='string'?b.content:JSON.stringify((b.content||[]).filter(x=>x.type==='text'))}];
  return []; // Thinking and other private payloads are never forwarded.
 });}
 async ask(method,params,signal,translate){if(signal?.aborted)return {behavior:'deny',message:'Request cancelled.'};return new Promise(resolve=>{const id=randomUUID();const finish=value=>{signal?.removeEventListener('abort',cancel);this.pending.delete(id);resolve(translate(value));};const cancel=()=>{finish({decision:'cancel',action:'cancel'});this.event('serverRequest/resolved',{threadId:params.threadId,requestId:id});};this.pending.set(id,finish);signal?.addEventListener('abort',cancel,{once:true});this.emit('request',{id,method,params});});}
 async run(s,turnId,prompt,abort){let failure;try{
  this.emitItem(s.id,turnId,{id:`user:${turnId}`,type:'userMessage',content:[{type:'text',text:prompt}]});
  const options={cwd:s.cwd,pathToClaudeCodeExecutable:this.executable,abortController:abort,permissionMode:'default',includePartialMessages:true,...(s.fresh?{sessionId:s.id}:{resume:s.id}),
   canUseTool:(tool,input,o)=>{
    const threadId=o.agentID?this.child(s.id,o.agentID,'Permission requested by subagent'):s.id;
    if(tool==='AskUserQuestion')return this.ask('item/tool/requestUserInput',{threadId,turnId,questions:(input.questions||[]).map((q,i)=>({...q,id:String(i)}))},o.signal,r=>r.answers?{behavior:'allow',updatedInput:{...input,answers:Object.fromEntries((input.questions||[]).map((q,i)=>[q.question,r.answers[String(i)]?.answers?.[0]||'']))}}:{behavior:'deny',message:'Question cancelled.'});
    return this.ask('item/commandExecution/requestApproval',{threadId,turnId,reason:`Claude requests ${tool}`,command:JSON.stringify(input,null,2),cwd:s.cwd},o.signal,r=>r.decision==='accept'?{behavior:'allow',updatedInput:input}:{behavior:'deny',message:'Declined in Deskburrow.'});
   },onElicitation:(r,o)=>this.ask('mcpServer/elicitation/request',{...r,threadId:s.id,turnId},o.signal,r=>({action:r.action||'cancel',...(r.content?{content:r.content}:{})}))};
  const query=this.sdk.query({prompt,options});this.runs.get(s.id).query=query;
  for await(const m of query){s.fresh=false;
   if(m.type==='assistant'||m.type==='user'){const agent=this.toolAgents.get(m.parent_tool_use_id);const target=agent?this.child(s.id,agent,'Delegated tool activity'):s.id;for(const item of this.items(m)){if(item.type==='agentMessage'&&m.message?.id)item.id=`stream:${m.message.id}`;this.emitItem(target,turnId,item);}}
   if(m.type==='system'&&m.subtype==='task_started'&&m.task_type==='local_agent'){if(m.tool_use_id)this.toolAgents.set(m.tool_use_id,m.task_id);this.child(m.parent_task_id?this.child(s.id,m.parent_task_id,'Parent subagent'):s.id,m.task_id,m.description);}
   if(m.type==='system'&&m.subtype==='task_notification'&&this.knownAgents.has(m.task_id))this.child(s.id,m.task_id,m.summary,m.status==='failed'?'errored':m.status==='stopped'?'interrupted':'completed');
   if(m.type==='stream_event'){const e=m.event;const targetAgent=this.toolAgents.get(m.parent_tool_use_id);const target=targetAgent?this.child(s.id,targetAgent,'Delegated activity'):s.id;const run=this.runs.get(s.id);run.streams??=new Map();if(e?.type==='message_start')run.streams.set(target,e.message?.id);if(e?.type==='content_block_delta'&&e.delta?.type==='text_delta'){this.event('item/agentMessage/delta',{threadId:target,turnId,itemId:`stream:${run.streams.get(target)||turnId}`,delta:e.delta.text});}}
   if(m.type==='result'&&m.is_error)failure=(m.errors||['Claude reported a failed turn.']).join('\n');
  }
 }catch(e){if(!abort.signal.aborted)failure=e.message;}finally{this.runs.delete(s.id);this.event('turn/completed',{threadId:s.id,turn:{id:turnId,status:abort.signal.aborted?'interrupted':failure?'failed':'completed',error:failure?{message:failure}:null}});}}
 respond(id,result){this.pending.get(id)?.(result);}
 reject(id){this.respond(id,{decision:'decline',action:'decline'});}
 close(){for(const r of this.runs.values()){r.abort.abort();r.query?.close?.();}for(const id of this.pending.keys())this.reject(id);this.emit('disconnected',new Error('Claude connection closed.'));}
}
