const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("desk", (action, input = {}) =>
  ipcRenderer.invoke("desk", action, input),
);
