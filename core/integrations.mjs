import fs from 'node:fs/promises';
import path from 'node:path';
import { parse, modify, applyEdits } from 'jsonc-parser';
import { PROVIDERS } from './state.mjs';

export const hookEvents = {
  claude: ['SessionStart','UserPromptSubmit','PreToolUse','PostToolUse','PostToolUseFailure','PermissionRequest','PermissionDenied','SubagentStart','SubagentStop','Stop','SessionEnd'],
  codex: ['SessionStart','UserPromptSubmit','PreToolUse','PostToolUse','PermissionRequest','SubagentStart','SubagentStop','Stop','Interrupt','SessionEnd'],
  // Intentionally exclude Cursor's permission-decision hooks.
  cursor: ['sessionStart','beforeSubmitPrompt','postToolUse','postToolUseFailure','afterFileEdit','subagentStop','stop','sessionEnd'],
};
export function quote(arg, platform = process.platform) {
  if (platform === 'win32') {
    if (/["%\r\n]/.test(arg)) throw new Error('This path cannot safely be represented in a Windows hook command.');
    return `"${arg}"`;
  }
  return `'${arg.replaceAll("'", "'\\''")}'`;
}
export function configPath(provider, home, codexHome) {
  if (!PROVIDERS.includes(provider)) throw new Error('Unknown provider');
  return path.join(provider === 'codex' && codexHome ? codexHome : path.join(home, `.${provider}`), provider === 'claude' ? 'settings.json' : 'hooks.json');
}
function readConfig(text) {
  const errors = []; const config = parse(text || '{}', errors, {allowTrailingComma:true});
  if (errors.length || !config || typeof config !== 'object' || Array.isArray(config)) throw new Error('Configuration is not a valid JSON object. Repair it before connecting.');
  if (config.hooks !== undefined && (!config.hooks || typeof config.hooks !== 'object' || Array.isArray(config.hooks))) throw new Error('Unexpected hooks structure; no changes were made.');
  return config;
}
export function transformConfig(text, provider, commandFor, ownedCommand, remove = false) {
  if (!PROVIDERS.includes(provider)) throw new Error('Unknown provider');
  const config = readConfig(text); let result = text || '{}';
  if (provider === 'cursor' && config.version !== undefined && config.version !== 1) throw new Error('Unsupported Cursor hook schema version; no changes were made.');
  for (const event of hookEvents[provider]) {
    const existing = config.hooks?.[event] ?? [];
    if (!Array.isArray(existing)) throw new Error(`Unexpected ${event} structure; no changes were made.`);
    let next;
    if (provider === 'cursor') next = existing.filter(h => !ownedCommand(h?.command));
    else next = existing.flatMap(group => {
      if (!Array.isArray(group?.hooks)) throw new Error(`Unexpected ${event} handler; no changes were made.`);
      const hooks = group.hooks.filter(h => !ownedCommand(h?.command));
      return hooks.length ? [{...group,hooks}] : [];
    });
    if (!remove) next.push(provider === 'cursor' ? {command:commandFor(event)} : {hooks:[{type:'command',command:commandFor(event),timeout:2}]});
    if (next.length || config.hooks?.[event]) result = applyEdits(result,modify(result,['hooks',event],next.length ? next : undefined,{formattingOptions:{insertSpaces:true,tabSize:2,eol:'\n'}}));
  }
  if (provider === 'cursor' && !remove && config.version === undefined) result = applyEdits(result,modify(result,['version'],1,{formattingOptions:{insertSpaces:true,tabSize:2}}));
  return result;
}

export class Integrations {
  constructor({ home, dataDir, nodePath, hookSource, codexHome }) { Object.assign(this,{home,dataDir,nodePath,hookSource,codexHome}); }
  target(provider) { return configPath(provider,this.home,this.codexHome); }
  command(provider,event) { return [this.nodePath,path.join(this.dataDir,'hook.mjs'),provider,event,path.join(this.dataDir,'endpoint.json')].map(x=>quote(x)).join(' '); }
  owned(provider,command) {
    return typeof command === 'string' && hookEvents[provider].some(event=>command.endsWith(' '+[path.join(this.dataDir,'hook.mjs'),provider,event,path.join(this.dataDir,'endpoint.json')].map(x=>quote(x)).join(' ')));
  }
  async read(provider) {
    try {
      const stat = await fs.lstat(this.target(provider));
      if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Settings must be a regular file. Linked or managed files need manual setup.');
      if (stat.size > 2*1024*1024) throw new Error('Settings file is too large for automatic editing.');
      return await fs.readFile(this.target(provider),'utf8');
    } catch(e) { if(e.code==='ENOENT') return '{}'; throw e; }
  }
  async preview(provider, remove=false) {
    if (!this.nodePath) throw new Error('Node.js 22 or newer is required for the hook forwarder. Install Node, then restart Deskburrow.');
    const original = await this.read(provider);
    const updated = transformConfig(original,provider,e=>this.command(provider,e),c=>this.owned(provider,c),remove);
    return {provider, target:this.target(provider), original, updated, remove};
  }
  async apply(preview) {
    const {provider,original,updated} = preview;
    if (await this.read(provider) !== original) throw new Error('Settings changed since preview. Review the updated configuration again.');
    const target = this.target(provider);
    await fs.mkdir(path.dirname(target),{recursive:true});
    await fs.mkdir(this.dataDir,{recursive:true,mode:0o700});
    await fs.copyFile(this.hookSource,path.join(this.dataDir,'hook.mjs'));
    const backup = `${target}.deskburrow-${Date.now()}.bak`;
    try { await fs.copyFile(target,backup); } catch(e) { if(e.code!=='ENOENT') throw e; }
    // Preserve pre-existing mode. New config files are private.
    const mode = await fs.stat(target).then(s=>s.mode & 0o777).catch(()=>0o600);
    const tmp = `${target}.deskburrow-${process.pid}.tmp`;
    await fs.writeFile(tmp,updated,{mode,flag:'wx'});
    try { await fs.rename(tmp,target); } catch(e) { await fs.unlink(tmp).catch(()=>{}); throw e; }
    return {target, backup};
  }
  async statuses() {
    return Promise.all(PROVIDERS.map(async provider=>{
      try {
        const c = readConfig(await this.read(provider));
        let owned=0;
        for(const list of Object.values(c.hooks||{})) if(Array.isArray(list)) for(const h of list) {
          const handlers = provider==='cursor' ? [h] : h.hooks||[];
          for(const item of handlers) if(this.owned(provider,item?.command)) owned++;
        }
        return {provider, configured:owned===hookEvents[provider].length, partial:owned>0 && owned<hookEvents[provider].length, events:owned, target:this.target(provider), error:''};
      } catch(e) { return {provider,configured:false,partial:false,events:0,target:this.target(provider),error:e.message}; }
    }));
  }
}
