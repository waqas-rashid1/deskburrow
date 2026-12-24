const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('deskburrow', {
  snapshot: () => ipcRenderer.invoke('snapshot'),
  connections: () => ipcRenderer.invoke('connections'),
  preview: (provider,remove) => ipcRenderer.invoke('integration-preview',provider,remove),
  apply: id => ipcRenderer.invoke('integration-apply',id),
  preferences: patch => ipcRenderer.invoke('preferences',patch),
  windowMode: mode => ipcRenderer.invoke('window-mode',mode),
  openProject: id => ipcRenderer.invoke('open-project',id),
  copySession: id => ipcRenderer.invoke('copy-session',id),
  dismiss: id => ipcRenderer.invoke('dismiss',id),
  exportCard: () => ipcRenderer.invoke('export-card'),
  notifyTest: () => ipcRenderer.invoke('notify-test'),
  onState: callback => { const fn = (_,state)=>callback(state); ipcRenderer.on('state',fn); return ()=>ipcRenderer.removeListener('state',fn); },
});
