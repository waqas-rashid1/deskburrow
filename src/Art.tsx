import type {Agent} from './types';
import {providers,labels} from './data';

export function Mark({size=36}:{size?:number}) {return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="19" fill="currentColor"/><path d="M16 43V28c0-13 32-13 32 0v15H16Z" fill="#213229"/><path d="m22 27-2-12 12 7 12-7-2 12" fill="#213229"/><ellipse cx="32" cy="35" rx="13" ry="12" fill="#e9efd9"/><circle cx="27" cy="32" r="2" fill="#213229"/><circle cx="37" cy="32" r="2" fill="#213229"/><path d="m29 37 3 3 3-3" fill="#213229"/><path d="M10 49h44" stroke="#213229" strokeWidth="4" strokeLinecap="round"/></svg>}
function Plant({x,y}:{x:number;y:number}){return <g transform={`translate(${x} ${y})`}><ellipse cx="0" cy="20" rx="18" ry="6" fill="#0b191b" opacity=".3"/><path d="M-11 2h22l-3 19H-8Z" fill="#a78965"/><path d="M0 4V-25M0-4c-30 0-24-26-24-26C-2-30 0-4 0-4ZM0-10c26 0 23-26 23-26C3-33 0-10 0-10Z" stroke="#4e8464" strokeWidth="3" fill="#629c75"/><path d="M0-17c-14-10-6-27-6-27C8-35 0-17 0-17Z" fill="#94b98b"/></g>}
function Desk({x,y,agent,index}:{x:number;y:number;agent?:Agent;index:number}) {
 const color=agent?providers[agent.provider].color:'#748878';
 return <g transform={`translate(${x} ${y})`} className={agent?.status==='working'?'desk-working':''}>
 <ellipse cx="0" cy="58" rx="54" ry="9" fill="#0d1b18" opacity=".18"/>
 <path d="M-49 12v37M49 12v37" stroke="#756d56" strokeWidth="7"/>
 <rect x="-60" y="-6" width="120" height="39" rx="7" fill="#9d8c6e"/>
 <rect x="-60" y="-9" width="120" height="33" rx="7" fill="#c6b594"/>
 <rect x="-29" y="-49" width="58" height="40" rx="5" fill="#263d37"/><rect x="-24" y="-44" width="48" height="29" rx="2" fill={agent?.status==='attention'?'#dbb66b':'#172a26'}/>
 <path d="M-18-36h16m-16 6h29m-29 6h20" stroke={agent?.status==='attention'?'#7d5b2c':color} strokeWidth="2" opacity=".8" className="screen-lines"/>
 <path d="M0-9v9m-10 1h20" stroke="#365047" strokeWidth="4"/><rect x="-22" y="9" width="44" height="8" rx="3" fill="#e3d7be"/>
 <rect x="37" y="3" width="10" height="12" rx="3" fill={color}/><path d="M47 5c10-1 10 9 0 8" fill="none" stroke={color} strokeWidth="2"/>
 {agent ? <g className="character">
 <rect x="-23" y="35" width="46" height="30" rx="13" fill="#344e43"/><path d="M-12 48v17m24-17v17" stroke="#172d25" strokeWidth="8"/>
 <ellipse cx="0" cy="40" rx="20" ry="18" fill={color}/>
 <circle cx="-14" cy="17" r="9" fill={color}/><circle cx="14" cy="17" r="9" fill={color}/>
 <ellipse cx="0" cy="25" rx="23" ry="20" fill={color}/><ellipse cx="0" cy="28" rx="16" ry="13" fill="#f4e9ce"/>
 <circle cx="-7" cy="24" r="2.5" fill="#324039"/><circle cx="7" cy="24" r="2.5" fill="#324039"/><path d="m-3 30 3 3 3-3" fill="#324039"/>
 {index%2===1&&<path d="M-17 20h34m-30 0v8h10v-8m7 0v8h10v-8" stroke="#555b52" strokeWidth="2" fill="none"/>}
 {agent.status==='attention'&&<g><path d="M19 39 34 18" stroke={color} strokeWidth="9" strokeLinecap="round"/><rect x="30" y="-26" width="23" height="26" rx="8" fill="#f6d58e"/><text x="41.5" y="-7" textAnchor="middle" fontSize="20" fill="#715023" fontWeight="bold">!</text></g>}
 </g>:<g opacity=".5"><rect x="-20" y="35" width="40" height="26" rx="10" fill="#456454"/><path d="M0 60v9m-12 0h24" stroke="#31483d" strokeWidth="4"/></g>}
 </g>
}
export function OfficeArt({agents,tone=0}:{agents:Agent[];tone?:number}) {
 const walls=['#354b42','#484b43','#424951'];const floors=['#4d6556','#68664e','#596570'];
 return <svg className="office-art" viewBox="0 0 600 260" aria-hidden="true">
 <defs><pattern id={`floor-${tone}`} width="30" height="24" patternUnits="userSpaceOnUse"><path d="M0 24h30M0 0v24" fill="none" stroke="#c7d5b6" strokeOpacity=".07"/></pattern></defs>
 <path d="M0 5h600v255H0Z" fill={floors[tone%3]}/><path d="M0 0h600v70H0Z" fill={walls[tone%3]}/><path d="M0 70h600v8H0Z" fill="#202e27" opacity=".45"/>
 <path d="M0 78h600v182H0Z" fill={`url(#floor-${tone})`}/>
 <g transform="translate(40 9)"><rect width="100" height="50" rx="3" fill="#243a31"/><rect x="5" y="5" width="90" height="40" fill="#8ca89b"/><path d="M50 5v40M5 26h90" stroke="#304b3e" strokeWidth="5"/><path d="m10 5 30 40m14-40 30 40" stroke="#cce1c7" strokeWidth="8" opacity=".15"/></g>
 <g transform="translate(457 12)"><rect width="100" height="42" rx="4" fill="#9c9273"/><rect x="5" y="5" width="90" height="32" rx="2" fill="#d7ca9e"/><path d="M15 15h20m-20 8h35m10-8h20" stroke="#a0916f" strokeWidth="3"/><rect x="63" y="20" width="17" height="12" fill="#c38f78"/></g>
 <circle cx="302" cy="30" r="17" fill="#26382e"/><circle cx="302" cy="30" r="13" fill="#ddd9b9"/><path d="M302 21v9l7 4" fill="none" stroke="#586853" strokeWidth="2"/>
 <Plant x={20} y={105}/><Plant x={579} y={193}/>
 <Desk x={125} y={141} agent={agents[0]} index={0}/><Desk x={300} y={141} agent={agents[1]} index={1}/><Desk x={475} y={141} agent={agents[2]} index={2}/>
 <rect x="240" y="233" width="120" height="21" rx="10" fill="#263d32" opacity=".45"/><path d="M258 244h84" stroke="#a3b293" strokeWidth="2" opacity=".3"/>
 </svg>
}
export function Badge({agent}:{agent:Agent}) {return <span className={`status ${agent.status}`}><i/>{labels[agent.status]}</span>}
