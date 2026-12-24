import Ajv from 'ajv';
import addFormats from 'ajv-formats';
const ajv=new Ajv({allErrors:false,strict:false,ownProperties:true,validateFormats:true});addFormats(ajv);
const forbidden=new Set(['__proto__','prototype','constructor','$ref','$dynamicRef','pattern','patternProperties']);
function bounded(value,depth=0,budget={n:0}){
 if(depth>12||++budget.n>1500)throw new Error('Form is too complex.');
 if(typeof value==='string'&&value.length>8000)throw new Error('Form text exceeds the display limit.');
 if(value&&typeof value==='object')for(const [k,v]of Object.entries(value)){if(forbidden.has(k))throw new Error('This form uses an unsupported schema feature.');bounded(v,depth+1,budget);}
}
function renderable(s,depth=0){if(!s||typeof s!=='object'||depth>8)return false;const variants=s.oneOf||s.anyOf;if(variants)return variants.length<=12&&variants.every(x=>renderable(x,depth+1));if(s.type==='object')return !!s.properties&&Object.values(s.properties).every(x=>renderable(x,depth+1));if(s.type==='array')return !!s.items&&renderable(s.items,depth+1);return ['string','boolean','number','integer'].includes(s.type);}
export function formFields(schema){try{bounded(schema);if(!renderable(schema))return null;if(schema?.type!=='object'||!schema.properties||Array.isArray(schema.properties))return null;ajv.compile(schema);const fields=Object.entries(schema.properties).map(([id,p])=>({id,type:p.type||'choice',label:p.title||id,description:p.description||'',required:schema.required?.includes(id)||false,options:p.enum||[],schema:p,minLength:p.minLength,maxLength:p.maxLength,minimum:p.minimum,maximum:p.maximum}));return fields.length<=50?fields:null;}catch{return null;}}
export function validateForm(schema,input){if(!formFields(schema))throw new Error('This form schema is not supported.');if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Invalid form response.');bounded(input);
 const result=Object.fromEntries(Object.entries(input).filter(([k,v])=>Object.hasOwn(schema.properties,k)&&v!==undefined&&!(v===''&&!schema.required?.includes(k))));const validate=ajv.compile(schema);if(!validate(result))throw new Error(`Invalid form response: ${validate.errors[0].instancePath||'/'} ${validate.errors[0].message}`);return result;
}
