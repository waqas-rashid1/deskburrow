// Test-only protocol peer. Never included in the packaged application.
import readline from 'node:readline';
const send=m=>process.stdout.write(JSON.stringify(m)+'\n');let threads=0,turns=0;const pending=new Map();
const event=(method,params)=>send({method,params});
readline.createInterface({input:process.stdin}).on('line',line=>{const m=JSON.parse(line);if(!m.method){const callback=pending.get(m.id);pending.delete(m.id);callback?.(m.result);return;}if(m.method==='initialized')return;
 const result=r=>send({id:m.id,result:r});
 if(m.method==='initialize')return result({userAgent:'fixture'});
 if(m.method==='thread/start'){const thread={id:'chat-'+(++threads),cwd:m.params.cwd};result({thread});event('thread/started',{thread});return;}
 if(m.method==='turn/start'){
  const threadId=m.params.threadId,turnId='turn-'+(++turns),base={threadId,turnId};
  // Reproduce a fast streamed completion followed by a slower turn/start acknowledgement.
  if(m.params.input[0].text==='Follow up')setTimeout(()=>result({turn:{id:turnId}}),500);else result({turn:{id:turnId}});event('turn/started',{threadId,turn:{id:turnId}});
  event('item/completed',{...base,item:{type:'userMessage',id:'user-'+turnId,content:m.params.input}});
  if(m.params.input[0].text==='Nested form'){
   const id='form-'+turnId;send({id,method:'mcpServer/elicitation/request',params:{...base,mode:'form',message:'Configure the test run',requestedSchema:{type:'object',properties:{settings:{type:'object',title:'Settings',properties:{retries:{type:'integer',title:'Retries',minimum:1}},required:['retries']},tags:{type:'array',title:'Tags',items:{type:'string'},minItems:1},mode:{title:'Mode',oneOf:[{type:'string',title:'Automatic',enum:['auto']},{type:'boolean',title:'Manual'}]}},required:['settings','tags','mode']}}});
   pending.set(id,r=>{if(r.action!=='accept'||r.content.settings.retries!==2||r.content.tags[0]!=='smoke'||r.content.mode!=='auto')throw new Error('Nested form answers routed incorrectly');event('item/completed',{...base,item:{type:'agentMessage',id:'form-result-'+turnId,text:'Nested form received correctly'}});event('turn/completed',{threadId,turn:{id:turnId,status:'completed'}});});return;
  }
  if(m.params.input[0].text.startsWith('Diagnose this failure.')){event('item/completed',{...base,item:{type:'agentMessage',id:'reply-'+turnId,text:'Diagnosis received: review the missing dependency, then choose a fix.'}});event('turn/completed',{threadId,turn:{id:turnId,status:'completed'}});return;}
  if(m.params.input[0].text==='Follow up'){event('item/completed',{...base,item:{type:'agentMessage',id:'reply-'+turnId,text:'Follow-up received in '+threadId}});event('turn/completed',{threadId,turn:{id:turnId,status:'completed'}});return;}
  event('item/completed',{...base,item:{id:'spawn-'+turnId,type:'collabAgentToolCall',tool:'spawnAgent',status:'completed',senderThreadId:threadId,receiverThreadIds:['child-'+turnId],prompt:'Inspect the test fixture',agentsStates:{['child-'+turnId]:{status:'running'}}}});
  event('item/started',{...base,item:{id:'command-'+turnId,type:'commandExecution',command:'npm test',status:'inProgress'}});
  const approval='approval-'+turnId;send({id:approval,method:'item/commandExecution/requestApproval',params:{...base,itemId:'command-'+turnId,command:'npm test',cwd:m.params.cwd,reason:'Run the project checks?'}});
  pending.set(approval,response=>{
   if(response.decision!=='accept')throw new Error('Test expected explicit approval');event('serverRequest/resolved',{threadId,requestId:approval});
   const question='question-'+turnId;send({id:question,method:'item/tool/requestUserInput',params:{...base,itemId:'question',questions:[{id:'choice',header:'Scope',question:'Which checks should run?',options:[{label:'Focused',description:'Only the affected module'},{label:'All',description:'Full test suite'}]},{id:'note',header:'Note',question:'Any additional instruction?',options:null}]}});
   pending.set(question,answer=>{
    if(answer.answers.choice.answers[0]!=='Focused'||answer.answers.note.answers[0]!=='Check edge cases')throw new Error('Answers routed incorrectly');
    event('serverRequest/resolved',{threadId,requestId:question});event('item/completed',{...base,item:{id:'command-'+turnId,type:'commandExecution',command:'npm test',status:'failed',aggregatedOutput:'Missing test dependency: install the project dependencies.',exitCode:1}});
    event('item/completed',{...base,item:{id:'child-result-'+turnId,type:'collabAgentToolCall',tool:'wait',status:'completed',senderThreadId:threadId,receiverThreadIds:['child-'+turnId],agentsStates:{['child-'+turnId]:{status:'errored',message:'Missing test dependency'}}}});
    event('item/completed',{...base,item:{id:'reply-'+turnId,type:'agentMessage',text:'Checks failed because a dependency is missing. Review the output before retrying.'}});event('turn/completed',{threadId,turn:{id:turnId,status:'completed'}});
   });
  });return;
 }
 if(m.method==='turn/interrupt'){result({});event('turn/completed',{threadId:m.params.threadId,turn:{id:m.params.turnId,status:'interrupted'}});return;}
 result({data:[]});
});
