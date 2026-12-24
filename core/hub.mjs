import {EventEmitter} from 'node:events';
import {ControlRoom} from './control.mjs';
import {ClaudeClient} from './claude-client.mjs';
import {CursorClient} from './cursor-client.mjs';
const providers=['codex','claude','cursor'];
export const encode=(provider,id)=>`${provider}::${id}`;
export function decode(id){if(typeof id!=='string')throw new Error('Invalid chat ID.');const at=id.indexOf('::');if(at<0)return ['codex',id];const p=id.slice(0,at);if(!providers.includes(p))throw new Error('Unknown provider.');return [p,id.slice(at+2)];}
export class ControlHub extends EventEmitter {
 constructor(options={}){super();this.selected='codex';this.paths={codex:process.env.DESKBURROW_CODEX||'codex',claude:'claude',cursor:'agent'};this.rooms=Object.fromEntries(providers.map(provider=>{const factory=options[provider]||(provider==='claude'?o=>new ClaudeClient(o):provider==='cursor'?o=>new CursorClient(o):undefined);const r=new ControlRoom({provider,clientFactory:factory});r.on('change',()=>this.emit('change'));return [provider,r];}));}
 get connected(){return this.rooms[this.selected].connected;}get connecting(){return this.rooms[this.selected].connecting;}
 get chats(){return new Map(this.snapshot().chats.map(c=>[c.id,c]));}
 select(p){if(!providers.includes(p))throw new Error('Unknown provider.');this.selected=p;this.emit('change');return this.snapshot();}
 snapshot(){const all=providers.map(p=>({p,s:this.rooms[p].snapshot()}));return {...this.rooms[this.selected].snapshot(),provider:this.selected,runtimePath:this.paths[this.selected],providers:all.map(({p,s})=>({id:p,connected:s.connected,connecting:s.connecting,error:s.error,authMethods:this.rooms[p].client?.info?.authMethods||[]})),chats:all.flatMap(({p,s})=>s.chats.map(c=>({...c,provider:p,id:encode(p,c.id),parentId:c.parentId?encode(p,c.parentId):null,links:c.links.map(l=>({...l,from:encode(p,l.from),to:encode(p,l.to)}))}))),requests:all.flatMap(({p,s})=>s.requests.map(r=>({...r,provider:p,id:encode(p,r.id),threadId:encode(p,r.threadId)})))};}
 connect(){return this.rooms[this.selected].connect(this.paths[this.selected]);}
 async start(o){return encode(this.selected,await this.rooms[this.selected].start(o));}
 async resume(id,cwd){const [p,raw]=id.includes('::')?decode(id):[this.selected,id];return encode(p,await this.rooms[p].resume(raw,cwd));}
 prompt(id,text){const [p,raw]=decode(id);return this.rooms[p].prompt(raw,text);}
 interrupt(id){const [p,raw]=decode(id);return this.rooms[p].interrupt(raw);}
 answer(id,answer){const [p,raw]=decode(id);return this.rooms[p].answer(raw,answer);}
 async history(id,cursor){const [p,raw]=decode(id);return this.rooms[p].history(raw,cursor);}
 async children(id){const [p,raw]=decode(id);const r=this.rooms[p];r.ensure();if(p==='claude')await r.client.request('children/list',{threadId:raw});else if(p==='cursor')throw new Error('Cursor child sessions are streamed automatically when exposed by the runtime.');else await r.history(raw);r.changed();}
 async list(cursor){const provider=this.selected;const r=this.rooms[provider];r.ensure();const result=await r.client.request('thread/list',{limit:50,cursor:cursor||null});return {data:(result.data||[]).map(t=>({id:encode(provider,t.id),title:t.name||t.preview||t.id,cwd:t.cwd})),nextCursor:result.nextCursor||null};}
 restore(rows){for(const c of (rows||[]).slice(-100)){try{const [p,id]=decode(c.id);const r=this.rooms[p];const chat=r.thread({id,cwd:c.cwd,name:c.title},c.controlled!==false);chat.parentId=c.parentId?decode(c.parentId)[1]:null;chat.loaded=false;chat.status='disconnected';chat.historyNotice='Restored reference. Resume explicitly to reconcile provider history. Pending approvals were discarded; prompts were not replayed.';}catch{}}}
 async shutdown(){await Promise.all(Object.values(this.rooms).map(r=>r.shutdown()));}
}
