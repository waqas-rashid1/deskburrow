import {EventEmitter} from 'node:events';
import {randomUUID} from 'node:crypto';
import {CodexClient} from './codex-client.mjs';
/** Cursor-compatible ACP endpoint. Capability negotiation is mandatory. */
export class CursorClient extends EventEmitter {
 constructor({executable='agent',transport}={}){super();this.rpc=transport||new CodexClient({executable,args:['acp'],jsonrpc:true,readyNotification:false,initialize:{protocolVersion:1,clientInfo:{name:'deskburrow',version:'0.3.0'},clientCapabilities:{subagents:{},elicitation:{form:{},url:{}}}}});this.sessions=new Map();this.pending=new Map();this.items=new Map();this.messages=new Map();}
 async start(){this.rpc.on('notification',m=>this.update(m));this.rpc.on('request',m=>this.incoming(m));this.rpc.on('disconnected',e=>this.emit('disconnected',e));this.info=await this.rpc.start();if(this.info.protocolVersion!==1){this.close();throw new Error('This executable did not negotiate ACP version 1. Select a Cursor CLI supporting `agent acp`.');}}
 event(method,params){this.emit('notification',{method,params});}
 async request(method,p={}){
  if(method==='thread/start'){const r=await this.rpc.request('session/new',{cwd:p.cwd,mcpServers:[]});const thread={id:r.sessionId,cwd:p.cwd,name:'New Cursor chat'};this.sessions.set(thread.id,thread);return {thread};}
  if(method==='thread/resume'){if(!this.info.agentCapabilities?.loadSession)throw new Error('This Cursor runtime does not support loading sessions.');const thread=this.sessions.get(p.threadId)||{id:p.threadId,cwd:p.cwd};if(thread.parent)throw new Error('Child sessions belong to their parent and cannot be resumed directly.');if(!thread.cwd)throw new Error('Choose the original project folder before resuming this Cursor session.');this.sessions.set(thread.id,thread);this.event('thread/started',{thread});await this.rpc.request('session/load',{sessionId:thread.id,cwd:thread.cwd,mcpServers:[]});return {thread};}
  if(method==='thread/list'){if(!this.info.agentCapabilities?.sessionCapabilities?.list)throw new Error('Session browsing is not supported by this Cursor runtime. Previously controlled chats remain available.');const r=await this.rpc.request('session/list',{cursor:p.cursor});return {data:(r.sessions||[]).map(s=>({id:s.sessionId,name:s.title,cwd:s.cwd})),nextCursor:r.nextCursor};}
  if(method==='thread/turns/list')throw new Error('ACP replays available history during resume; separate history pagination is not exposed.');
  if(method==='turn/start'){const s=this.sessions.get(p.threadId);if(!s||s.parent)throw new Error('Only a resumed root session accepts prompts.');const id=randomUUID();s.turnId=id;s.userText='';this.event('turn/started',{threadId:s.id,turn:{id}});void this.rpc.request('session/prompt',{sessionId:s.id,prompt:p.input.map(x=>({type:'text',text:x.text}))},0).then(r=>this.complete(s,id,r.stopReason==='cancelled'?'interrupted':'completed'),e=>this.complete(s,id,'failed',e.message));return {turn:{id}};}
  if(method==='turn/interrupt'){this.rpc.send({method:'session/cancel',params:{sessionId:p.threadId}});return {};}
  if(method==='authenticate'){const auth=this.info.authMethods?.find(x=>x.id===p.methodId);if(!auth||!['agent',undefined].includes(auth.type))throw new Error('This authentication method requires the provider’s own terminal login.');return this.rpc.request('authenticate',{methodId:auth.id},0);}
  throw new Error('This operation is not supported by the Cursor ACP runtime.');
 }
 complete(s,id,status,error){this.event('turn/completed',{threadId:s.id,turn:{id,status,error:error?{message:error}:null}});}
 update({method,params:p={}}){if(method!=='session/update')return;const s=this.sessions.get(p.sessionId);if(!s)return;const u=p.update||{},turnId=s.turnId||'history';
  if(u.sessionUpdate==='subagent_update'){
   if(!u.sessionId||u.sessionId===s.id)return;let parent=s;while(parent){if(parent.id===u.sessionId)return;parent=this.sessions.get(parent.parent);}const existing=this.sessions.get(u.sessionId);if(existing&&existing.parent!==s.id)return;
   const child={...existing,id:u.sessionId,cwd:u.cwd||existing?.cwd||s.cwd,parent:s.id,turnId};for(const field of ['state','title','description'])if(Object.hasOwn(u,field))child[field]=u[field];this.sessions.set(u.sessionId,child);
   const state=child.state;const status=state?.state==='idle'?(state.stopReason==='error'?'error':state.stopReason==='cancelled'?'interrupted':'idle'):({running:'working',requires_action:'waiting',unknown:'unknown'})[state?.state]||'unknown';
   this.event('child/updated',{parentId:s.id,threadId:child.id,cwd:child.cwd,title:child.title,description:child.description,status,error:state?.error?.message||''});return;
  }
  if(['agent_message_chunk','user_message_chunk'].includes(u.sessionUpdate)&&u.content?.type==='text'){
   const id=u.messageId||`${turnId}:${u.sessionUpdate}:${s.segment||0}`;if(u.sessionUpdate==='user_message_chunk'){if(s.userMessageId!==id){s.userMessageId=id;s.userText='';}s.userText=(s.userText||'')+u.content.text;this.event('item/completed',{threadId:s.id,turnId,item:{id,type:'userMessage',content:[{type:'text',text:s.userText}]}});return;}this.event('item/agentMessage/delta',{threadId:s.id,turnId,itemId:id,delta:u.content.text});return;
  }
  if(u.sessionUpdate==='plan'){this.event('turn/plan/updated',{threadId:s.id,plan:u.entries?.map(x=>({step:x.content,status:x.status}))});return;}
  if(['tool_call','tool_call_update'].includes(u.sessionUpdate)){
   s.segment=(s.segment||0)+1;const id=u.toolCallId;const prior=this.items.get(`${s.id}:${id}`)||{};const data={...prior,...u};this.items.set(`${s.id}:${id}`,data);
   const detail=(data.content||[]).map(x=>x.type==='content'&&x.content?.type==='text'?x.content.text:x.type==='diff'?`${x.path}\n${x.oldText||''}\n→\n${x.newText||''}`:'').filter(Boolean).join('\n');
   this.event('item/completed',{threadId:s.id,turnId,item:{id,type:'dynamicToolCall',tool:data.title||data.kind,status:data.status,detail}});return;
  }
  if(['session_message','session_message_chunk'].includes(u.sessionUpdate)&&typeof u.messageId==='string'){
   const key=`${s.id}:${u.messageId}`;const message=this.messages.get(key)||{text:''};
   if(u.sessionUpdate==='session_message'){for(const field of ['senderSessionId','recipientSessionId'])if(Object.hasOwn(u,field))message[field]=u[field];if(Object.hasOwn(u,'content'))message.text=(u.content||[]).filter(x=>x.type==='text').map(x=>x.text).join('');}
   else if(u.content?.type==='text')message.text+=u.content.text;
   message.text=message.text.slice(-64000);this.messages.set(key,message);if(this.messages.size>2000)this.messages.delete(this.messages.keys().next().value);
   this.event('item/completed',{threadId:s.id,turnId,item:{id:`session-message:${u.messageId}`,type:'sessionMessage',text:message.text,senderThreadId:message.senderSessionId,receiverThreadId:message.recipientSessionId}});
  }
 }
 incoming({id,method,params:p={}}){const s=this.sessions.get(p.sessionId);if(!s){this.rpc.reject(id);return;}
  if(method==='session/request_permission'){
   const once=p.options?.filter(o=>['allow_once','reject_once'].includes(o.kind))||[];const allow=once.find(o=>o.kind==='allow_once');this.pending.set(id,{options:once,kind:'permission'});
   this.emit('request',{id,method:'item/commandExecution/requestApproval',params:{threadId:s.id,turnId:s.turnId,reason:p.toolCall?.title,command:JSON.stringify(p.toolCall,null,2),availableDecisions:allow?['accept','decline','cancel']:['decline','cancel']}});return;
  }
  if(method==='elicitation/create'){this.pending.set(id,{kind:'form'});this.emit('request',{id,method:'mcpServer/elicitation/request',params:{...p,threadId:s.id,turnId:s.turnId}});return;}
  this.rpc.reject(id); // No advertised filesystem/terminal capabilities; no arbitrary host execution.
 }
 respond(id,r){const p=this.pending.get(id);if(!p)return;this.pending.delete(id);if(p.kind==='form'){this.rpc.respond(id,{action:r.action,...(r.content?{content:r.content}:{})});return;}const option=p.options.find(o=>o.kind===(r.decision==='accept'?'allow_once':'reject_once'));this.rpc.respond(id,{outcome:option&&r.decision!=='cancel'?{outcome:'selected',optionId:option.optionId}:{outcome:'cancelled'}});}
 reject(id){if(this.pending.has(id))this.respond(id,{decision:'cancel',action:'cancel'});else this.rpc.reject(id);}
 close(){this.rpc.close();}
}
