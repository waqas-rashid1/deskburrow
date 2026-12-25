import {useEffect,useId,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ArrowDownRight,ArrowRight,CheckCheck,ChevronRight,Command,Eye,GitBranch,Inbox,Plus,Search,Sparkles,Users} from 'lucide-react';
import {folder,providers} from './data';
import type {Agent,Provider,WorkChat,WorkRequest} from './types';

type DeskState='working'|'waiting'|'error'|'completed'|'idle'|'unknown';
interface Desk {id:string;title:string;project:string;provider:Provider;state:DeskState;detail:string;kind:string;chat?:WorkChat;observation?:Agent;requests:number}
const stateLabels:Record<DeskState,string>={working:'Working',waiting:'Needs you',error:'Needs review',completed:'Turn complete',idle:'Ready',unknown:'Status unknown'};
const toolFailed=(c:WorkChat)=>c.items.some(i=>(!c.turnId||i.turnId===c.turnId)&&(i.status==='failed'||i.status==='errored'||(typeof i.exitCode==='number'&&i.exitCode!==0)));
function chatState(c:WorkChat,requests:number):DeskState {
 if(requests||c.status==='waiting')return 'waiting';
 if(['working','starting'].includes(c.status))return 'working';
 if(c.error||c.status==='error'||toolFailed(c))return 'error';
 if(c.status==='completed')return 'completed';
 if(c.status==='idle')return 'idle';
 return 'unknown';
}
function observationState(a:Agent):DeskState{return ({working:'working',active:'working',attention:'waiting',error:'error',completed:'completed',observed:'idle'} as Record<string,DeskState>)[a.status]||'unknown';}

// Original SVG office furniture and burrow characters. Each desk is a real button;
// illustrations carry no interaction or hidden state of their own.
function DeskIllustration({state,provider,empty=false}:{state:DeskState;provider:Provider;empty?:boolean}) {
 const ink=providers[provider].color;
 return <svg className={`office-desk-art ${state}`} viewBox="0 0 220 155" aria-hidden="true">
  <ellipse cx="111" cy="139" rx="83" ry="11" fill="#14261b" opacity=".2"/>
  <path d="M43 83v42m133-42v42" stroke="#574c3e" strokeWidth="8"/>
  <rect x="31" y="62" width="158" height="41" rx="9" fill="#9c7757"/>
  <rect x="31" y="58" width="158" height="36" rx="8" fill="#d4b38a"/>
  <path d="M43 65h130M50 86h66" stroke="#f2d3ab" strokeWidth="2" opacity=".4"/>
  <rect x="71" y="16" width="78" height="52" rx="6" fill="#293e35"/>
  <rect x="76" y="21" width="68" height="40" rx="3" fill={state==='error'?'#513b38':state==='waiting'?'#51482e':'#1a302a'}/>
  {state==='waiting'?<g stroke="#efd48c" strokeWidth="3" strokeLinecap="round"><path d="M110 30v13"/><path d="M110 50v1"/></g>:state==='error'?<g stroke="#efafa2" strokeWidth="3" strokeLinecap="round"><path d="m91 34-7 7 7 7m38-14 7 7-7 7m-17-15-7 18"/></g>:<g className="office-screen-code" stroke={ink} strokeWidth="2.5" strokeLinecap="round"><path d="M84 30h17m6 0h20M84 38h33m-33 8h10m6 0h28M84 54h23"/></g>}
  <path d="M110 68v5m-12 0h24" stroke="#395247" strokeWidth="4" strokeLinecap="round"/>
  <rect x="83" y="78" width="55" height="10" rx="3" fill="#eee1c7"/>
  <path d="M89 81h42m-42 4h33" stroke="#bcad92"/>
  <rect x="158" y="68" width="13" height="16" rx="3" fill={ink}/><path d="M171 72c12-1 12 10 0 9" fill="none" stroke={ink} strokeWidth="3"/>
  <rect x="44" y="72" width="23" height="5" rx="1" fill="#8e9f79"/><rect x="46" y="77" width="21" height="5" rx="1" fill="#eece9d"/>
  <path d="M86 123h49v16H86z" fill="#374d3e"/><rect x="84" y="110" width="52" height="30" rx="13" fill="#56715a"/>
  {!empty&&<g className="office-character">
   <ellipse cx="110" cy="112" rx="23" ry="22" fill={ink}/>
   <path d="m89 88-5-24 21 13m26 11 5-24-21 13" fill={ink}/>
   <path d="m91 80-2-8 10 7m30 1 2-8-10 7" fill="#524a3d" opacity=".5"/>
   <ellipse cx="110" cy="94" rx="27" ry="23" fill={ink}/><ellipse cx="110" cy="100" rx="20" ry="16" fill="#f4e9d2"/>
   {state==='error'?<path d="m96 92 7 4m14 0 7-4m-21 18q7-7 14 0" fill="none" stroke="#33483a" strokeWidth="3" strokeLinecap="round"/>:<><circle cx="100" cy="94" r="3" fill="#33483a"/><circle cx="120" cy="94" r="3" fill="#33483a"/><path d="m106 104 4 4 4-4" fill="#33483a"/></>}
   <path d={state==='waiting'?'M133 112q17-10 18-29':'M88 112 79 99m53 13 9-13'} stroke={ink} strokeWidth="10" strokeLinecap="round"/>
   {state==='waiting'&&<g><rect x="156" y="20" width="33" height="28" rx="9" fill="#f2d492"/><path d="m159 44-7 8 15-5" fill="#f2d492"/><text x="172" y="40" textAnchor="middle" fill="#534227" fontSize="21" fontWeight="700">!</text></g>}
  </g>}
 </svg>;
}
function Plant(){return <svg viewBox="0 0 90 120" aria-hidden="true"><ellipse cx="46" cy="110" rx="29" ry="7" fill="#1e3524" opacity=".2"/><path d="M30 76h33l-5 32H35Z" fill="#c8a37c"/><path d="M46 80V27" stroke="#32573b" strokeWidth="5"/><path d="M45 62C4 61 13 26 13 26c30 1 33 36 32 36ZM46 50c36 3 37-32 37-32C50 17 46 50 46 50ZM45 35C23 22 34 0 34 0c25 8 13 37 11 35Z" fill="#6c9470"/><path d="M46 76C19 74 21 52 21 52c20 1 25 24 25 24Z" fill="#8aad7b"/></svg>;}

export default function ControlOffice({chats,requests,observations,selectedId,onSelect,onObserve,onCreate,workspace}:{chats:WorkChat[];requests:WorkRequest[];observations:Agent[];selectedId?:string;onSelect:(id:string)=>void;onObserve:(id:string)=>void;onCreate:()=>void;workspace:string}) {
 const [project,setProject]=useState('all'),[filter,setFilter]=useState('all'),[query,setQuery]=useState('');
 const floor=useRef<HTMLDivElement>(null);const marker=useId().replaceAll(':','');
 const [paths,setPaths]=useState<{id:string;d:string;state:string}[]>([]);
 const desks=useMemo<Desk[]>(()=>[
  ...chats.map(c=>{const count=requests.filter(r=>r.threadId===c.id).length;const state=chatState(c,count);const last=[...c.items].reverse().find(i=>i.type!=='userMessage');return {id:c.id,title:c.title,project:c.cwd,provider:c.provider||'codex' as Provider,state,kind:c.controlled?'Controlled chat':'Child instance',chat:c,requests:count,detail:count?`${count} ${count===1?'decision':'decisions'} waiting`:c.error||last?.text||c.historyNotice||'Ready for your next task'};}),
  ...observations.map(a=>({id:`observation:${a.id}`,title:a.label,project:a.cwd,provider:a.provider,state:observationState(a),kind:'Observation only',observation:a,requests:0,detail:a.tool||'Activity from the source app'}))
 ],[chats,requests,observations]);
 const projects=[...new Set(desks.map(d=>d.project))];
 useEffect(()=>{if(project!=='all'&&!projects.includes(project))setProject('all');},[project,projects.join('\n')]);
 const visible=desks.filter(d=>(project==='all'||d.project===project)&&(filter==='all'||(filter==='attention'?['waiting','error'].includes(d.state):d.state===filter))&&`${d.title} ${d.project} ${d.provider} ${d.kind}`.toLowerCase().includes(query.toLowerCase()));
 const attention=desks.filter(d=>['waiting','error'].includes(d.state));
 const select=(d:Desk)=>{if(d.observation)onObserve(d.observation.id);else onSelect(d.id);};
 const links=chats.flatMap(c=>c.links).filter((l,i,a)=>a.findIndex(x=>x.id===l.id&&x.from===l.from&&x.to===l.to)===i);
 const recent=links.slice(-4).reverse();
 useLayoutEffect(()=>{
  const element=floor.current;if(!element)return;
  const redraw=()=>{const bounds=element.getBoundingClientRect();const buttons=new Map([...element.querySelectorAll<HTMLElement>('[data-desk-id]')].map(e=>[e.dataset.deskId!,e.getBoundingClientRect()]));setPaths(links.flatMap(l=>{const from=buttons.get(l.from),to=buttons.get(l.to);if(!from||!to||l.from===l.to)return [];let x=from.x+from.width/2-bounds.x,y=from.y+from.height/2-bounds.y,tx=to.x+to.width/2-bounds.x,ty=to.y+to.height/2-bounds.y;const vertical=Math.abs(ty-y)>Math.abs(tx-x)*.65;if(vertical){const sign=Math.sign(ty-y);y+=sign*(from.height/2+2);ty-=sign*(to.height/2+5);}else{const sign=Math.sign(tx-x);x+=sign*(from.width/2+2);tx-=sign*(to.width/2+5);}const d=vertical?`M ${x} ${y} C ${x} ${(y+ty)/2} ${tx} ${(y+ty)/2} ${tx} ${ty}`:`M ${x} ${y} C ${(x+tx)/2} ${y} ${(x+tx)/2} ${ty} ${tx} ${ty}`;return [{id:`${l.id}:${l.from}:${l.to}`,state:l.status,d}];}));};
  redraw();const observer=new ResizeObserver(redraw);observer.observe(element);return()=>observer.disconnect();
 },[visible.map(d=>d.id).join('\n'),links.map(l=>`${l.id}:${l.from}:${l.to}:${l.status}`).join('\n')]);
 return <div className="office-control">
  <section className="office-overview" aria-label="Workspace overview">
   <div><span className="overview-icon"><Users size={18}/></span><strong>{desks.length}</strong><span>Instances</span></div>
   <button onClick={()=>setFilter(filter==='working'?'all':'working')} aria-pressed={filter==='working'}><span className="overview-dot working"/><strong>{desks.filter(d=>d.state==='working').length}</strong><span>Working</span></button>
   <button onClick={()=>setFilter(filter==='attention'?'all':'attention')} aria-pressed={filter==='attention'}><span className="overview-dot waiting"/><strong>{attention.length}</strong><span>Need attention</span></button>
   <button onClick={()=>setFilter(filter==='completed'?'all':'completed')} aria-pressed={filter==='completed'}><CheckCheck size={18}/><strong>{desks.filter(d=>d.state==='completed').length}</strong><span>Turns complete</span></button>
  </section>
  <section className="office-room" aria-label="Live agent office">
   <header className="office-room-header"><div><span className="eyebrow">THE TEAM FLOOR</span><h2>{workspace}<span className="room-live"><i/>Activity</span></h2></div><button className="icon-button" onClick={onCreate} aria-label="Add a chat to the office"><Plus size={18}/></button></header>
   <div className="office-filters"><label className="room-project"><span>Project</span><select aria-label="Office project" value={project} onChange={e=>setProject(e.target.value)}><option value="all">All projects · {projects.length}</option>{projects.map(p=><option key={p} value={p}>{folder(p)}</option>)}</select></label><label className="office-search"><Search size={15}/><input aria-label="Search office instances" placeholder="Find an agent…" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
   {filter!=='all'&&<div className="office-filter-note">{filter==='attention'?'Waiting requests and reported failures':filter==='working'?'Working instances':'Completed turns'}<button onClick={()=>setFilter('all')}>Show all</button></div>}
   <div className="office-floor" ref={floor}>
    <div className="office-wall" aria-hidden="true"><div className="office-window"><i/><i/><i/><i/></div><div className="office-wall-brand"><Command size={20}/><span>deskburrow<span>.</span></span><small>A little home for your AI team</small></div><div className="office-noticeboard"><span>MAKE ROOM</span><strong>for good work.</strong><i/><i/></div></div>
    <svg className="office-connections" aria-hidden="true"><defs><marker id={marker} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="m0 0 7 3.5L0 7" fill="var(--accent)"/></marker></defs>{paths.map(p=><path key={p.id} d={p.d} markerEnd={`url(#${marker})`}/>)}</svg>
    <div className="office-desks">
     {visible.map((d,i)=><button key={d.id} data-desk-id={d.id} aria-label={`Open ${d.title} · ${d.kind} · ${stateLabels[d.state]}`} aria-pressed={selectedId===d.id} className={`office-desk ${d.state} ${selectedId===d.id?'selected':''}`} onClick={()=>select(d)}>
      <span className="desk-number">{String(i+1).padStart(2,'0')}<span>{d.chat?.parentId?<GitBranch size={12}/>:d.observation?<Eye size={12}/>:<Command size={12}/>}</span></span>
      <DeskIllustration state={d.state} provider={d.provider}/>
      <span className="desk-name" title={d.title}>{d.title}</span><span className="desk-provider">{providers[d.provider].short}<span>·</span>{d.kind}</span>
      <span className={`desk-status ${d.state}`}><i/>{stateLabels[d.state]}{d.requests>0&&<b>{d.requests}</b>}</span>
      <span className="desk-tooltip">{d.detail.slice(0,180)}</span>
     </button>)}
     {!desks.length&&<div className="office-empty"><DeskIllustration state="idle" provider="codex" empty/><h3>Your team's next chapter starts here.</h3><p>Create a chat to give an agent its first desk. Its work, questions, and collaborators will appear as they happen.</p><button className="button primary" onClick={onCreate}><Plus size={16}/>Set up your first chat</button></div>}
     {desks.length>0&&!visible.length&&<div className="office-empty filtered"><Search size={32}/><h3>No matching instances</h3><p>Try another project, status, or agent name.</p><button className="button" onClick={()=>{setQuery('');setProject('all');setFilter('all');}}>Reset filters</button></div>}
    </div>
    <div className="office-floor-footer" aria-hidden="true"><Plant/><span>EVERY DESK HAS A STORY</span><Plant/></div>
   </div>
   <footer className="office-legend"><span><i className="working"/>Working</span><span><i className="waiting"/>Needs you</span><span><i className="error"/>Needs review</span><span><GitBranch size={12}/>Reported handoff</span></footer>
  </section>
  <section className="office-attention" aria-label="Attention queue"><header><div><Inbox size={17}/><h3>Needs your attention</h3></div><span>{attention.length}</span></header>{!attention.length?<div className="attention-clear"><Sparkles size={18}/><div><strong>Nothing waiting on you.</strong><p>Questions, permissions, and reported failures collect here.</p></div></div>:attention.map(d=><button key={d.id} onClick={()=>select(d)} className="attention-row"><span className={`attention-signal ${d.state}`}>{d.state==='error'?'!':'?'}</span><span><strong>{d.title}</strong><small>{d.observation?'Review in the source app':d.requests?`${d.requests} pending ${d.requests===1?'request':'requests'} · review in chat`:d.state==='error'?'Inspect the failure and request a diagnosis':'Open the conversation to review its waiting state'}</small></span><ChevronRight size={17}/></button>)}</section>
  <section className="office-handoffs" aria-label="Reported handoffs"><header><GitBranch size={17}/><h3>Team handoffs</h3><span>{links.length}</span></header>{recent.length?recent.map(l=><button key={`${l.id}:${l.from}:${l.to}`} onClick={()=>onSelect(l.to)} className="handoff-row"><ArrowDownRight size={17}/><span><strong>{chats.find(c=>c.id===l.from)?.title||'Agent'}<ArrowRight size={12}/>{chats.find(c=>c.id===l.to)?.title||'Reported instance'}</strong><small>{l.tool} · {l.status}</small></span></button>):<p className="office-no-handoffs">When a runtime reports collaboration, the connection appears here and between desks.</p>}</section>
 </div>;
}
