// A deliberately bounded subset of MCP form schemas. Unsupported schemas cannot be accepted.
export function formFields(schema){
 if(!schema||schema.type!=='object'||!schema.properties||typeof schema.properties!=='object'||Array.isArray(schema.properties))return null;
 if(Object.keys(schema).some(k=>!['$schema','type','properties','required','title','description','additionalProperties'].includes(k)))return null;
 const entries=Object.entries(schema.properties);if(entries.length>30)return null;const fields=[];
 for(const [id,p] of entries){
  if(['__proto__','constructor','prototype'].includes(id)||!p||typeof p!=='object')return null;
  if(!['string','boolean','number','integer'].includes(p.type))return null;
  if(Object.keys(p).some(k=>!['type','title','description','default','enum','enumNames','minLength','maxLength','minimum','maximum'].includes(k)))return null;
  if(p.enum&&(!Array.isArray(p.enum)||!p.enum.every(v=>typeof v==='string')||p.enum.length>100))return null;
  fields.push({id,type:p.type,label:p.title||id,description:p.description||'',required:schema.required?.includes(id)||false,options:p.enum||[],minLength:p.minLength,maxLength:p.maxLength,minimum:p.minimum,maximum:p.maximum});
 }
 if((schema.required||[]).some(id=>!fields.some(f=>f.id===id)))return null;
 return fields;
}
export function validateForm(schema,input){
 const fields=formFields(schema);if(!fields)throw new Error('This form schema is not supported.');if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Invalid form response.');const result={};
 for(const f of fields){const v=input[f.id];if(v===undefined||v===''){if(f.required)throw new Error(`Complete ${f.label}.`);continue;}
  if(f.type==='string'){if(typeof v!=='string'||v.length>8000||v.length<(f.minLength??0)||v.length>(f.maxLength??8000)||(f.options.length&&!f.options.includes(v)))throw new Error(`Invalid value for ${f.label}.`);}
  else if(f.type==='boolean'){if(typeof v!=='boolean')throw new Error(`Choose yes or no for ${f.label}.`);}
  else if(typeof v!=='number'||!Number.isFinite(v)||(f.type==='integer'&&!Number.isInteger(v))||v<(f.minimum??-Infinity)||v>(f.maximum??Infinity))throw new Error(`Invalid number for ${f.label}.`);
  result[f.id]=v;
 }
 return result;
}
