export type Provider = 'claude' | 'codex' | 'cursor';
export type Status = 'observed'|'active'|'working'|'attention'|'completed'|'interrupted'|'error'|'ended'|'unknown';
export interface Agent { id:string; provider:Provider;sessionId:string;agentId:string;label:string;cwd:string;status:Status;tool:string;files:string[];startedAt:number;updatedAt:number;runningTools:string[];waitingTools:string[];seen:boolean }
export interface Activity {id:number;at:number;provider:Provider;session:string;kind:string;tool:string;file:string}
export interface Preferences { theme:'dark'|'light';accent:'mint'|'lavender'|'peach';workspace:string;privateMode:boolean;reducedMotion:boolean;notifications:boolean;mutedProjects:string[] }
export interface Snapshot { sessions:Agent[];timeline:Activity[];lastSeen:Partial<Record<Provider,number>>;now:number;prefs:Preferences }
export interface Connection {provider:Provider;configured:boolean;partial:boolean;events:number;target:string;error:string}
export interface Connections {items:Connection[];nodeReady:boolean;collectorReady:boolean;platform:string}
export interface Preview {id:string;provider:Provider;target:string;remove:boolean;events:string[]}
export interface Bridge {
 snapshot:()=>Promise<Snapshot>; connections:()=>Promise<Connections>;preview:(p:Provider,remove:boolean)=>Promise<Preview>;
 apply:(id:string)=>Promise<{target:string;backup:string}>;preferences:(p:Partial<Preferences>)=>Promise<Preferences>;
 windowMode:(mode:string)=>Promise<{pinned:boolean}>;openProject:(id:string)=>Promise<boolean>;copySession:(id:string)=>Promise<boolean>;
 dismiss:(id:string)=>Promise<boolean>;exportCard:()=>Promise<boolean>;notifyTest:()=>Promise<boolean>;
 onState:(cb:(s:Snapshot)=>void)=>()=>void;
}
declare global { interface Window {deskburrow?:Bridge} }
