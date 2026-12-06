const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hoaHonLucDesktop', {
  isDesktop: true,
  platform: process.platform,
  toggleFullscreen: () => ipcRenderer.invoke('desktop:toggle-fullscreen'),
  getFullscreen: () => ipcRenderer.invoke('desktop:get-fullscreen'),
  quitGame: () => ipcRenderer.invoke('desktop:quit'),
  openSavesFolder: () => ipcRenderer.invoke('desktop:open-saves-folder'),
  saveProgress: (payload) => ipcRenderer.invoke('desktop:save-progress', payload),
  loadProgress: () => ipcRenderer.invoke('desktop:load-progress'),
});
