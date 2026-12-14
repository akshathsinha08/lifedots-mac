const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  get: () => ipcRenderer.invoke('get'),
  save: c => ipcRenderer.invoke('save', c),
});
