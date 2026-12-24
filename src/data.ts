import type {Agent,Snapshot,Provider,Preferences} from './types';
export const providers:Record<Provider,{name:string;short:string;color:string;symbol:string;description:string;coverage:string}>={
 claude:{name:'Claude Code',short:'Claude',color:'#e5aa83',symbol:'✳',description:'CLI & local Desktop Code',coverage:'Tools, permissions, subagents and session events. Desktop uses its own runtime; validate after connecting.'},
 codex:{name:'Codex',short:'Codex',color:'#b3c1f0',symbol:'⌘',description:'CLI & local desktop sessions',coverage:'Local tool, permission and lifecycle events. Hooks must be reviewed and trusted. Cloud orchestration and hosted tools are not covered.'},
 cursor:{name:'Cursor',short:'Cursor',color:'#d3d7c5',symbol:'↗',description:'Editor agents · CLI experimental',coverage:'Prompt, tool completion, file edit and session events. Permission interception is intentionally excluded. CLI event coverage varies by version.'},
};
export const labels:Record<string,string>={observed:'Observed',active:'Active turn',working:'Working',attention:'Needs you',completed:'Turn complete',interrupted:'Interrupted',error:'Tool failed',ended:'Session ended',unknown:'Status unknown'};
export const defaults:Preferences={theme:'dark',accent:'mint',workspace:'My workspace',privateMode:false,reducedMotion:false,notifications:false,mutedProjects:[]};
export const empty:Snapshot={sessions:[],timeline:[],lastSeen:{},now:Date.now(),prefs:defaults};
export const folder=(s:string)=>s.split(/[\\/]/).filter(Boolean).at(-1)||'Unassigned project';
export function timeAgo(t:number,now=Date.now()) {const seconds=Math.max(0,Math.floor((now-t)/1000));return seconds<10?'Just now':seconds<60?`${seconds}s ago`:seconds<3600?`${Math.floor(seconds/60)}m ago`:`${Math.floor(seconds/3600)}h ago`;}
export function demoSnapshot():Snapshot {
 const now=Date.now();
 const seeds:[Provider,string,string,string,string,string][]=[
 ['claude','web-studio','Main agent','working','Read','src/components/Header.tsx'],
 ['codex','web-studio','UI engineer','working','apply_patch','src/styles/theme.css'],
 ['cursor','web-studio','Reviewer','completed','',''],
 ['claude','api-garden','Main agent','attention','Bash','package.json'],
 ['codex','api-garden','Test runner','active','',''],
 ['cursor','design-system','Main agent','completed','',''],
 ];
 const sessions:Agent[]=seeds.map(([provider,project,label,status,tool,file],i)=>({id:`demo-${i}`,provider,sessionId:`example-session-${i}`,agentId:label==='Main agent'?'main':`example-${i}`,label,cwd:`/demo/${project}`,status:status as Agent['status'],tool,files:file?[file]:[],startedAt:now-240000,updatedAt:now-i*8000,runningTools:status==='working'?[tool]:[],waitingTools:status==='attention'?[tool]:[],seen:false}));
 return {sessions,timeline:sessions.map((s,i)=>({id:i,at:s.updatedAt,provider:s.provider,session:s.id,kind:s.status==='attention'?'attention':s.status==='completed'?'turn-end':'tool-start',tool:s.tool,file:s.files[0]||''})),lastSeen:{claude:now,codex:now,cursor:now},now,prefs:defaults};
}
