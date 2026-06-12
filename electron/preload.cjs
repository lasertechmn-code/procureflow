// Minimal, secure preload. Exposes only a tiny, read-only API surface.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('procureflow', {
  isDesktop: true,
  platform: process.platform,
});
