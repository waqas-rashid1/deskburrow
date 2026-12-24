import {EventEmitter} from 'node:events';
import {spawn} from 'node:child_process';

/** Private stdio transport. No shell, TCP listener, or credentials in the renderer. */
export class CodexClient extends EventEmitter {
 constructor({executable='codex',args=['app-server'],env=process.env,timeout=30000,initialize,readyNotification=true,jsonrpc=false}={}) {super();Object.assign(this,{executable,args,env,timeout,initialize,readyNotification,jsonrpc});this.next=0;this.pending=new Map();this.buffer='';this.closed=false;}
 async start(){
  this.child=spawn(this.executable,this.args,{env:this.env,stdio:['pipe','pipe','pipe'],windowsHide:true});
  this.child.stdout.setEncoding('utf8');
  this.child.stdout.on('data',chunk=>{
   this.buffer+=chunk;
   if(this.buffer.length>8*1024*1024){this.fail(new Error('Codex protocol message exceeded the size limit.'));this.close();return;}
   let end;while((end=this.buffer.indexOf('\n'))>=0){const line=this.buffer.slice(0,end);this.buffer=this.buffer.slice(end+1);if(!line.trim())continue;
    try{this.receive(JSON.parse(line));}catch{this.fail(new Error('Codex returned an invalid protocol message.'));this.close();return;}
   }
  });
  // Drain stderr; never forward logs which may contain secrets or private reasoning.
  this.child.stderr.on('data',()=>{});
  this.child.stdin.on('error',e=>this.fail(e));this.child.on('error',e=>this.fail(e));
  this.child.on('exit',code=>this.fail(new Error(`Codex connection closed (exit ${code ?? 'signal'}). Reconnect before continuing.`)));
  const result=await this.request('initialize',this.initialize||{clientInfo:{name:'deskburrow',title:'Deskburrow',version:'0.3.0'},capabilities:{experimentalApi:true}});
  if(this.readyNotification)this.send({method:'initialized',params:{}});return result;
 }
 receive(message){
  if(message.method){this.emit(Object.hasOwn(message,'id')?'request':'notification',message);return;}
  const pending=this.pending.get(message.id);if(!pending)return;clearTimeout(pending.timer);this.pending.delete(message.id);
  if(message.error)pending.reject(new Error(message.error.message||'Codex request failed'));else pending.resolve(message.result);
 }
 send(message){if(this.closed||!this.child?.stdin.writable)throw new Error('Codex is not connected.');this.child.stdin.write(JSON.stringify(this.jsonrpc?{jsonrpc:'2.0',...message}:message)+'\n');}
 request(method,params={},timeout=this.timeout){return new Promise((resolve,reject)=>{const id=++this.next;const timer=timeout?setTimeout(()=>{this.pending.delete(id);reject(new Error(`${method} timed out. Its outcome is unknown; reconnect and inspect before retrying.`));},timeout):null;this.pending.set(id,{resolve,reject,timer});try{this.send({id,method,params});}catch(e){clearTimeout(timer);this.pending.delete(id);reject(e);}});}
 respond(id,result){this.send({id,result});}
 reject(id,message='This request is not supported by Deskburrow.'){this.send({id,error:{code:-32601,message}});}
 fail(error){if(this.closed)return;this.closed=true;for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(error);}this.pending.clear();this.emit('disconnected',error);}
 close(){this.fail(new Error('Codex disconnected.'));this.child?.stdin.end();this.child?.kill();}
}
