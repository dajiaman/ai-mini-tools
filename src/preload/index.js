import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  saveImage: (url, id) => ipcRenderer.invoke('save-image', url, id),
  deleteImage: (filePath) => ipcRenderer.invoke('delete-image', filePath),
  importFile: (path, type) => ipcRenderer.invoke('import-file', path, type),
  importFileBuffer: (arrayBuffer, fileName) =>
    ipcRenderer.invoke('import-file-buffer', arrayBuffer, fileName),
  exportFile: (filePath) => ipcRenderer.invoke('export-file', filePath)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  window.electron = electronAPI
  window.api = api
}
