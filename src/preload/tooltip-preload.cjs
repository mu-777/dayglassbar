// Preload for the event tooltip window. CommonJS (.cjs) on purpose — see bar-preload.cjs.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tooltip', {
  onShow: (cb) => ipcRenderer.on('tooltip:show', (_e, payload) => cb(payload)),
  measured: (payload) => ipcRenderer.send('tooltip:measured', payload),
});
