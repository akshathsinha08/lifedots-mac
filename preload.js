const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  get: () => ipcRenderer.invoke('get'),
  save: c => ipcRenderer.invoke('save', c),
  toggleToday: () => ipcRenderer.invoke('toggle-today'),
  onChange: fn => ipcRenderer.on('cfg', (_, c) => fn(c))
});
