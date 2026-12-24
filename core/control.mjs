import {EventEmitter} from 'node:events';
import {CodexClient} from './codex-client.mjs';
import {formFields,validateForm} from './forms.mjs';

const text=(v,max=32000)=>typeof v==='string'?v.slice(0,max):'';
const key=id=>`${typeof id}:${id}`;
const ACTIVE=new Set(['starting','working','waiting']);
export function recovery(message=''){
 if(/auth|login|401|unauthorized/i.test(message))return 'Sign in to the selected provider runtime, reconnect, then send your prompt again.';
 if(/quota|limit|429/i.test(message))return 'Check your usage allowance or wait for the limit to reset before sending another prompt.';
 if(/sandbox|permission|denied/i.test(message))return 'Review the requested command and folder permissions. Do not disable sandboxing to retry blindly.';
 if(/connect|network|timeout|closed/i.test(message))return 'Check the connection, reconnect, and inspect the chat before retrying. The previous action may have completed.';
 return 'Inspect the failed action and its output. Describe the correction in a follow-up prompt; no automatic retry has been performed.';
}
export class ControlRoom extends EventEmitter {
 constructor({provider='codex',clientFactory=options=>new CodexClient(options)}={}){super();this.provider=provider;this.factory=clientFactory;this.chats=new Map();this.requests=new Map();this.connected=false;this.error='';this.connecting=false;}
 snapshot(){return {connected:this.connected,connecting:this.connecting,error:this.error,authNotice:this.authNotice||'',chats:[...this.chats.values()],requests:[...this.requests.values()].map(({wireId,...r})=>r)};}
 changed(){this.emit('change',this.snapshot());}
 async connect(executable){
  if(this.connected)return this.snapshot();if(this.connecting)throw new Error('Connection already in progress.');
  this.connecting=true;this.error='';this.changed();this.client=this.factory({executable});
  const client=this.client;client.on('notification',m=>{if(this.client===client)this.event(m);});client.on('request',m=>{if(this.client===client)this.incoming(m);else client.reject(m.id);});
  this.client.on('disconnected',e=>{if(this.client!==client)return;this.connected=false;this.error=text(e.message);this.requests.clear();for(const c of this.chats.values()){c.loaded=false;if(ACTIVE.has(c.status)){c.status='disconnected';c.error=this.error;}}this.changed();});
  try{await this.client.start();this.connected=true;}catch(e){this.error=text(e.message);this.client.close();throw e;}finally{this.connecting=false;this.changed();}
  return this.snapshot();
 }
 ensure(){if(!this.connected)throw new Error('Connect the selected provider runtime first.');}
 thread(thread,controlled=false){
  if(!thread?.id)return null;let c=this.chats.get(thread.id);
  if(!c){if(this.chats.size>=100)throw new Error('This window has reached its 100-chat limit. Restart to free memory.');c={id:thread.id,title:text(thread.name||thread.preview||`New ${this.provider==='codex'?'Codex':this.provider==='claude'?'Claude':'Cursor'} chat`,120),cwd:text(thread.cwd,4096),status:'idle',turnId:null,items:[],links:[],plan:[],error:'',controlled,parentId:null,loaded:true};this.chats.set(c.id,c);}
  if(controlled)c.controlled=true;if(thread.cwd)c.cwd=text(thread.cwd,4096);return c;
 }
 async start({cwd}){this.ensure();const r=await this.client.request('thread/start',{cwd,approvalPolicy:'on-request',sandbox:'workspace-write'});const c=this.thread(r.thread,true);this.changed();return c.id;}
 async resume(id,cwd){this.ensure();if(typeof id!=='string'||!id||id.length>256)throw new Error('Enter a valid thread ID.');const current=this.chats.get(id);if(current&&ACTIVE.has(current.status))throw new Error('This chat is active. Interrupt it before resuming.');
  const r=await this.client.request('thread/resume',{threadId:id,cwd:cwd||current?.cwd,excludeTurns:true,approvalPolicy:'on-request',sandbox:'workspace-write'});const c=this.thread(r.thread,true);c.loaded=true;c.status='idle';c.error='';
  try{await this.history(id);}catch(e){c.historyNotice=e.message;}
  this.changed();return c.id;
 }
 async history(id,cursor){this.ensure();const c=this.chats.get(id);if(!c)throw new Error('Unknown chat.');let h,entries;
 if(this.provider==='codex'){try{h=await this.client.request('thread/items/list',{threadId:id,limit:100,cursor:cursor||null,sortDirection:'desc'});entries=[...(h.data||[])].reverse().map(x=>({item:x.item,turnId:x.turnId}));}catch(e){if(cursor||!/not supported|unknown method|method not found/i.test(e.message))throw e;}}
 if(!h){h=await this.client.request('thread/turns/list',{threadId:id,limit:20,cursor:cursor||null,sortDirection:'desc',itemsView:'full'});entries=[...(h.data||[])].reverse().flatMap(t=>(t.items||[]).map(item=>({item,turnId:t.id})));}
 const page={...c,items:[],links:[],historyOnly:true};for(const {item,turnId}of entries)this.item(page,item,turnId,true);c.historyPage=page.items;c.historyCursor=h.nextCursor||null;c.historyNotice=this.provider==='claude'?'History pages run oldest first.':'History pages run newest first.';if(!cursor&&c.items.length===0)c.items=page.items.slice(-300);this.changed();return {items:page.items,nextCursor:c.historyCursor};}
 async prompt(id,prompt){this.ensure();const c=this.chats.get(id);if(!c?.controlled||!c.loaded)throw new Error('Resume this chat before sending a prompt.');if(ACTIVE.has(c.status))throw new Error('Wait for this turn to finish or interrupt it first.');if(typeof prompt!=='string'||!prompt.trim()||prompt.length>64000)throw new Error('Enter a prompt between 1 and 64,000 characters.');
  c.status='starting';c.error='';this.changed();
  try{const r=await this.client.request('turn/start',{threadId:id,input:[{type:'text',text:prompt}]});if(c.status==='starting'){c.turnId=r.turn.id;c.status='working';}if(/^New (Codex|Claude|Cursor) chat$/.test(c.title))c.title=prompt.slice(0,80);this.changed();return true;}
  catch(e){c.status='error';c.error=text(e.message);if(/timed out/.test(e.message))c.loaded=false;this.changed();throw e;}
 }
 async interrupt(id){this.ensure();const c=this.chats.get(id);if(!c?.controlled||!c.turnId||!ACTIVE.has(c.status))throw new Error('No active controlled turn to interrupt.');await this.client.request('turn/interrupt',{threadId:id,turnId:c.turnId});}
 item(c,item,turnId,done=false){
  if(!item||item.type==='reasoning')return;
  const allowed=['sessionMessage','userMessage','agentMessage','plan','commandExecution','fileChange','mcpToolCall','dynamicToolCall','collabToolCall','collabAgentToolCall','subAgentActivity','webSearch','contextCompaction'];if(!allowed.includes(item.type))return;
  const id=text(item.id,256);if(!id)return;let target=c.items.find(i=>i.id===id);if(!target){target={id,turnId,type:item.type,status:'inProgress',text:'',output:''};c.items.push(target);if(!c.historyOnly&&c.items.length>300)c.items.shift();}
  target.status=text(item.status,40)||(done?'completed':'inProgress');
  if(item.type==='userMessage')target.text=(item.content||[]).filter(x=>x.type==='text').map(x=>text(x.text)).join('\n').slice(0,64000);
  if(['agentMessage','plan','sessionMessage'].includes(item.type))target.text=text(item.text,64000);
  if(item.type==='sessionMessage'&&item.senderThreadId&&item.receiverThreadId&&item.senderThreadId!==item.receiverThreadId&&[item.senderThreadId,item.receiverThreadId].includes(c.id)&&this.chats.has(item.senderThreadId)&&this.chats.has(item.receiverThreadId)){
   const link={id,from:item.senderThreadId,to:item.receiverThreadId,tool:'message',prompt:target.text,status:'reported'};const index=c.links.findIndex(l=>l.id===id);if(index>=0)c.links[index]=link;else c.links.push(link);
  }
  if(item.type==='commandExecution'){target.text=text(item.command);if(item.aggregatedOutput!==undefined)target.output=text(item.aggregatedOutput,64000);target.exitCode=item.exitCode;}
  if(item.type==='fileChange'){target.truncated=(item.changes||[]).length>80||(item.changes||[]).some(x=>typeof x.diff==='string'&&x.diff.length>64000);target.changes=(item.changes||[]).slice(0,80).map(x=>({path:text(x.path,4096),diff:text(x.diff,64000),kind:typeof x.kind==='string'?x.kind:text(x.kind?.type,40)}));}
  if(['mcpToolCall','dynamicToolCall'].includes(item.type)){if(item.server||item.tool)target.text=[item.server,item.tool].filter(Boolean).join(' / ');if(item.detail!==undefined)target.output=text(item.detail,64000);if(item.error)target.output=text(typeof item.error==='string'?item.error:item.error.message);}
  if(item.type==='webSearch')target.text=text(item.query);
  if(item.type==='subAgentActivity'&&item.agentThreadId){
   target.text=`${text(item.kind)} · ${text(item.agentPath)}`;
   const child=this.thread({id:item.agentThreadId,cwd:c.cwd,name:text(item.agentPath)||'Subagent'});child.parentId??=c.id;
   if(!c.historyOnly)child.status=({started:'working',interacted:'working',interrupted:'interrupted',completed:'completed'})[item.kind]||child.status;
   if(!c.links.some(l=>l.id===id))c.links.push({id,from:c.id,to:child.id,tool:text(item.kind),prompt:'',status:target.status});
  }
  if(['collabToolCall','collabAgentToolCall'].includes(item.type)){
   target.text=text(item.tool,100);target.prompt=text(item.prompt);
   const receivers=[item.newThreadId,item.receiverThreadId,...(item.receiverThreadIds||[])].filter(x=>typeof x==='string');
   for(const receiver of new Set(receivers)){
    const sender=item.senderThreadId||c.id;const linkId=`${id}:${receiver}`;let link=c.links.find(x=>x.id===linkId);if(!link){link={id:linkId,from:sender,to:receiver,tool:target.text,prompt:target.prompt,status:target.status};c.links.push(link);if(c.links.length>200)c.links.shift();}Object.assign(link,{status:target.status});
    const child=this.thread({id:receiver,cwd:c.cwd,name:'Agent '+receiver.slice(0,8)});child.parentId??=sender;child.loaded=true;
    const reported=item.agentsStates?.[receiver]?.status||item.agentStatus?.[receiver]?.status||item.agentStatus;
    if(!c.historyOnly&&typeof reported==='string')child.status=({completed:'completed',errored:'error',running:'working',pendingInit:'starting',shutdown:'ended',interrupted:'interrupted',notFound:'unknown',unknown:'unknown'})[reported]||child.status;
    const message=item.agentsStates?.[receiver]?.message;if(typeof message==='string'){if(child.status==='error')child.error=text(message);else if(child.status==='completed')this.item(child,{type:'agentMessage',id:`result:${id}`,text:message},turnId,true);}
    if(!c.historyOnly&&!done&&/spawn|send|resume/i.test(target.text))child.status='working';
   }
  }
 }
 event({method,params:p={}}){
  if(method==='child/updated'){
   const parent=this.chats.get(p.parentId);if(!parent||p.threadId===parent.id)return;const existing=this.chats.get(p.threadId);if(existing?.parentId&&existing.parentId!==parent.id)return;const child=this.thread({id:p.threadId,cwd:p.cwd||parent.cwd,name:p.title||'Subagent'});child.parentId=parent.id;if(p.title)child.title=text(p.title,120);child.status=['working','waiting','idle','error','interrupted','unknown'].includes(p.status)?p.status:'unknown';child.error=text(p.error);const link={id:`child:${child.id}`,from:parent.id,to:child.id,tool:'subagent',prompt:text(p.description),status:child.status};const index=parent.links.findIndex(l=>l.id===link.id);if(index>=0)parent.links[index]=link;else parent.links.push(link);this.changed();return;
  }
  if(method==='account/login/completed'){this.authNotice=p.success?'Provider sign-in completed.':text(p.error)||'Provider sign-in failed.';this.changed();return;}
  if(method==='thread/started'){this.thread(p.thread);this.changed();return;}
  if(method==='serverRequest/resolved'){this.requests.delete(key(p.requestId));this.refreshWaiting(p.threadId);this.changed();return;}
  const c=this.chats.get(p.threadId);if(!c)return;
  if(method==='turn/started'){c.turnId=p.turn.id;c.status='working';c.error='';}
  if(method==='turn/completed'&&(!c.turnId||c.turnId===p.turn.id)){c.status=p.turn.status==='failed'?'error':p.turn.status==='interrupted'?'interrupted':'completed';c.error=text(p.turn.error?.message);for(const [id,r] of this.requests)if(r.threadId===c.id)this.requests.delete(id);}
  if(method==='error'){c.error=text(p.error?.message);c.retrying=!!p.willRetry;if(!p.willRetry&&!ACTIVE.has(c.status))c.status='error';}
  if(method==='thread/status/changed'){const type=p.status?.type;if(type==='idle'&&!ACTIVE.has(c.status))c.status='idle';if(type==='systemError')c.status='error';}
  if(method==='turn/plan/updated')c.plan=(p.plan||[]).slice(0,60).map(x=>({step:text(x.step,2000),status:text(x.status,40)}));
  if(method==='item/started'||method==='item/completed')this.item(c,p.item,p.turnId,method==='item/completed');
  if(['item/agentMessage/delta','item/commandExecution/outputDelta','item/plan/delta'].includes(method)){
   let i=c.items.find(i=>i.id===p.itemId);if(!i){this.item(c,{id:p.itemId,type:method.includes('commandExecution')?'commandExecution':method.includes('/plan/')?'plan':'agentMessage'},p.turnId);i=c.items.find(i=>i.id===p.itemId);}if(i){const field=method.includes('outputDelta')?'output':'text';i[field]=(i[field]+text(p.delta,64000)).slice(-64000);}
  }
  this.changed();
 }
 refreshWaiting(id){const c=this.chats.get(id);if(c?.status==='waiting'&&![...this.requests.values()].some(r=>r.threadId===id))c.status='working';}
 incoming({id,method,params:p={}}){
  const supported=['item/commandExecution/requestApproval','item/fileChange/requestApproval','item/tool/requestUserInput','tool/requestUserInput','item/permissions/requestApproval','mcpServer/elicitation/request'];
  if(!supported.includes(method)||!this.chats.has(p.threadId)){this.client.reject(id);return;}
  if(this.requests.size>=100){this.client.reject(id,'Too many outstanding requests.');return;}
  const c=this.chats.get(p.threadId);const item=c.items.find(i=>i.id===p.itemId);
  if(JSON.stringify(p).length>128000||item?.truncated||(typeof p.command==='string'&&p.command.length>32000)){
   this.client.reject(id,'Approval details exceed the safe display limit; inspect this action in the source client.');c.error='A request could not be displayed completely and was rejected. Inspect it in the source client before retrying.';this.changed();return;
  }
  const r={id:key(id),wireId:id,method,threadId:p.threadId,turnId:p.turnId,itemId:p.itemId,reason:text(p.reason||p.message),command:text(p.command||item?.text),cwd:text(p.cwd||c.cwd,4096),changes:item?.changes||[],grantRoot:text(p.grantRoot,4096),network:p.networkApprovalContext,permissions:p.permissions,questions:p.questions,mode:p.mode,schema:p.requestedSchema,formFields:(p.mode||'form')==='form'?formFields(p.requestedSchema):null,url:text(p.url,4096),decisions:Array.isArray(p.availableDecisions)?p.availableDecisions.filter(x=>typeof x==='string'&&['accept','decline','cancel'].includes(x)):['accept','decline','cancel']};
  this.requests.set(r.id,r);c.status='waiting';this.changed();
 }
 answer(requestId,answer){this.ensure();const r=this.requests.get(requestId);if(!r)throw new Error('This request expired or was already answered.');const c=this.chats.get(r.threadId);if(r.turnId&&c.turnId&&r.turnId!==c.turnId)throw new Error('This request belongs to an earlier turn.');let result;
  if(r.method.endsWith('requestUserInput')){const answers={};for(const q of r.questions||[]){const value=answer?.answers?.[q.id];if(typeof value!=='string'||!value.trim()||value.length>8000)throw new Error('Answer every question before submitting.');answers[q.id]={answers:[value]};}result={answers};}
  else if(r.method==='item/permissions/requestApproval'){if(!['accept','decline'].includes(answer?.decision))throw new Error('Invalid permission decision.');result={permissions:answer.decision==='accept'?Object.fromEntries(Object.entries(r.permissions||{}).filter(([,v])=>v!=null)):{},scope:'turn'};}
  else if(r.method==='mcpServer/elicitation/request'){if(!['accept','decline','cancel'].includes(answer?.decision))throw new Error('Invalid form decision.');if(answer.decision==='accept'&&r.mode!=='url'&&!r.formFields)throw new Error('This form cannot be accepted by Deskburrow.');result={action:answer.decision,content:answer.decision==='accept'&&r.mode!=='url'?validateForm(r.schema,answer.content):null};}
  else{if(!r.decisions.includes(answer?.decision))throw new Error('Decision was not offered for this request.');result={decision:answer.decision};}
  this.client.respond(r.wireId,result);this.requests.delete(requestId);this.refreshWaiting(r.threadId);this.changed();return true;
 }
 async shutdown(){
  if(this.connected){const active=[...this.chats.values()].filter(c=>c.controlled&&c.turnId&&ACTIVE.has(c.status));await Promise.race([Promise.allSettled(active.map(c=>this.client.request('turn/interrupt',{threadId:c.id,turnId:c.turnId}))),new Promise(r=>setTimeout(r,1500))]);}
  this.close();
 }
 close(){this.client?.close();}
}
