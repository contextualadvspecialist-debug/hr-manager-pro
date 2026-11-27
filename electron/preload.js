
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  // Expose specific capabilities here if needed later
  // Example: sendNotification: (msg) => ipcRenderer.send('notify', msg),
});
