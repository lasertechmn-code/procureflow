// Minimal, secure preload. Exposes only a tiny, read-only API surface.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('procureflow', {
  isDesktop: true,
  platform: process.platform,
  refocus: () => ipcRenderer.send('pf:refocus'),
});
