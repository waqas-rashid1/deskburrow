const required=['CSC_LINK','CSC_KEY_PASSWORD',...(process.platform==='darwin'?['APPLE_ID','APPLE_APP_SPECIFIC_PASSWORD','APPLE_TEAM_ID']:[])];
const missing=required.filter(k=>!process.env[k]);if(missing.length){console.error(`Release blocked: missing ${missing.join(', ')}. Unsigned previews use the separate preview workflow.`);process.exit(1);}
console.log('Required signing settings are present. electron-builder must still verify signing and notarization.');
