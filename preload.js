const { contextBridge, ipcRenderer } = require('electron');

console.log('Preload script loaded');

try {
    contextBridge.exposeInMainWorld('electronSerial', {
        listPorts: async () => {
            console.log('listPorts called');
            const result = await ipcRenderer.invoke('list-serial-ports');
            console.log('listPorts result:', result);
            return result;
        },
        
        openPort: (path, baudRate) => ipcRenderer.invoke('open-serial-port', { path, baudRate }),
        
        write: (portId, data) => ipcRenderer.invoke('write-serial-port', { portId, data }),
        
        closePort: (portId) => ipcRenderer.invoke('close-serial-port', { portId }),
        
        onData: (callback) => {
            ipcRenderer.on('serial-data', (event, data) => callback(data));
        },
        
        onError: (callback) => {
            ipcRenderer.on('serial-error', (event, data) => callback(data));
        },
        
        onClose: (callback) => {
            ipcRenderer.on('serial-close', (event, data) => callback(data));
        },
        
        removeListeners: () => {
            ipcRenderer.removeAllListeners('serial-data');
            ipcRenderer.removeAllListeners('serial-error');
            ipcRenderer.removeAllListeners('serial-close');
        }
    });

    contextBridge.exposeInMainWorld('isElectron', true);
    console.log('electronSerial exposed successfully');
} catch (error) {
    console.error('Failed to expose electronSerial:', error);
}
