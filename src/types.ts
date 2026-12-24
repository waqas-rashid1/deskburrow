export type Provider = 'claude' | 'codex' | 'cursor';
export type Status = 'observed'|'active'|'working'|'attention'|'completed'|'interrupted'|'error'|'ended'|'unknown';
export interface Agent { id:string; provider:Provider;sessionId:string;agentId:string;label:string;cwd:string;status:Status;tool:string;files:string[];startedAt:number;updatedAt:number;runningTools:string[];waitingTools:string[];seen:boolean }
export interface Activity {id:number;at:number;provider:Provider;session:string;kind:string;tool:string;file:string}
export interface Preferences { theme:'dark'|'light';accent:'mint'|'lavender'|'peach';workspace:string;privateMode:boolean;reducedMotion:boolean;notifications:boolean;mutedProjects:string[] }
export interface Snapshot { sessions:Agent[];timeline:Activity[];lastSeen:Partial<Record<Provider,number>>;now:number;prefs:Preferences }
export interface Connection {provider:Provider;configured:boolean;partial:boolean;events:number;target:string;error:string}
export interface Connections {items:Connection[];nodeReady:boolean;collectorReady:boolean;platform:string}
export interface Preview {id:string;provider:Provider;target:string;remove:boolean;events:string[]}
export interface WorkItem {id:string;turnId:string;type:string;status:string;text:string;output:string;prompt?:string;exitCode?:number;changes?:{path:string;diff:string;kind:string}[]}
export interface WorkChat {id:string;title:string;cwd:string;status:string;turnId:string|null;items:WorkItem[];links:{id:string;from:string;to:string;tool:string;prompt:string;status:string}[];plan:{step:string;status:string}[];error:string;controlled:boolean;loaded:boolean;parentId:string|null;retrying?:boolean;historyNotice?:string}
export interface WorkRequest {id:string;method:string;threadId:string;turnId:string;reason:string;command:string;cwd:string;grantRoot:string;changes:{path:string;diff:string;kind:string}[];network?:unknown;permissions?:unknown;questions?:{id:string;header:string;question:string;isSecret?:boolean;options?:{label:string;description:string}[]}[];mode?:string;formFields?:{id:string;type:string;label:string;description:string;required:boolean;options:string[];minLength?:number;maxLength?:number;minimum?:number;maximum?:number}[]|null;url?:string;decisions:string[]}
export interface ControlSnapshot {connected:boolean;connecting:boolean;error:string;runtimePath:string;history:{id:string;title:string;cwd:string}[];chats:WorkChat[];requests:WorkRequest[]}
export interface Bridge {
 controlSnapshot:()=>Promise<ControlSnapshot>;controlConnect:()=>Promise<ControlSnapshot>;controlRuntime:()=>Promise<string>;controlFolder:()=>Promise<string>;
 controlStart:(cwd:string)=>Promise<string>;controlResume:(id:string)=>Promise<string|null>;controlPrompt:(id:string,prompt:string)=>Promise<boolean>;controlInterrupt:(id:string)=>Promise<void>;
 controlAnswer:(id:string,answer:{decision?:string;content?:Record<string,unknown>;answers?:Record<string,string>})=>Promise<boolean>;onControl:(cb:(s:ControlSnapshot)=>void)=>()=>void;

 snapshot:()=>Promise<Snapshot>; connections:()=>Promise<Connections>;preview:(p:Provider,remove:boolean)=>Promise<Preview>;
 apply:(id:string)=>Promise<{target:string;backup:string}>;preferences:(p:Partial<Preferences>)=>Promise<Preferences>;
 windowMode:(mode:string)=>Promise<{pinned:boolean}>;openProject:(id:string)=>Promise<boolean>;copySession:(id:string)=>Promise<boolean>;
 dismiss:(id:string)=>Promise<boolean>;exportCard:()=>Promise<boolean>;notifyTest:()=>Promise<boolean>;
 onState:(cb:(s:Snapshot)=>void)=>()=>void;
}
declare global { interface Window {deskburrow?:Bridge} }
