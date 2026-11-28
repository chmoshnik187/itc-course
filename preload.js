'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  loadState: () => ipcRenderer.sendSync('state:load'),
  saveState: (data) => ipcRenderer.send('state:save', data),
  exportState: (data) => ipcRenderer.invoke('state:export', data),
  importState: () => ipcRenderer.invoke('state:import'),
  openDataFolder: () => ipcRenderer.invoke('app:openDataFolder'),
  copyText: (text) => ipcRenderer.invoke('app:copyText', text),
  getInfo: () => ipcRenderer.sendSync('app:info')
});
