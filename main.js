const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { SerialPort } = require('serialport');

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1000,
        minHeight: 700,
        title: '匿名科创地面站 V4.5',
        icon: path.join(__dirname, 'icon.ico'),
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        }
    });

    mainWindow.loadFile('index.html');

    mainWindow.on('closed', function () {
        mainWindow = null;
    });
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', function () {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') app.quit();
});

let activePorts = new Map();
let portIdCounter = 0;

ipcMain.handle('list-serial-ports', async () => {
    try {
        console.log('Listing serial ports...');
        const ports = await SerialPort.list();
        console.log('Found ports:', ports.length);
        return ports.map(port => ({
            path: port.path,
            manufacturer: port.manufacturer,
            serialNumber: port.serialNumber,
            pnpId: port.pnpId,
            vendorId: port.vendorId,
            productId: port.productId
        }));
    } catch (error) {
        console.error('Failed to list ports:', error);
        return [];
    }
});

ipcMain.handle('open-serial-port', async (event, { path, baudRate }) => {
    try {
        console.log('Opening port:', path, 'baudRate:', baudRate);
        const port = new SerialPort({ path, baudRate, autoOpen: false });
        const portId = ++portIdCounter;
        
        return new Promise((resolve, reject) => {
            port.open((err) => {
                if (err) {
                    console.error('Failed to open port:', err);
                    resolve({ error: err.message });
                    return;
                }
                
                activePorts.set(portId, port);
                console.log('Port opened:', path, 'portId:', portId);
                
                port.on('data', (data) => {
                    if (mainWindow && !mainWindow.isDestroyed()) {
                        mainWindow.webContents.send('serial-data', { portId, data: Array.from(data) });
                    }
                });
                
                port.on('error', (err) => {
                    console.error('Port error:', err);
                    if (mainWindow && !mainWindow.isDestroyed()) {
                        mainWindow.webContents.send('serial-error', { portId, error: err.message });
                    }
                });
                
                port.on('close', () => {
                    activePorts.delete(portId);
                    console.log('Port closed:', portId);
                    if (mainWindow && !mainWindow.isDestroyed()) {
                        mainWindow.webContents.send('serial-close', { portId });
                    }
                });
                
                resolve({ portId, success: true });
            });
        });
    } catch (error) {
        console.error('Exception opening port:', error);
        return { error: error.message };
    }
});

ipcMain.handle('write-serial-port', async (event, { portId, data }) => {
    const port = activePorts.get(portId);
    if (!port) {
        return { error: 'Port not found' };
    }
    
    return new Promise((resolve) => {
        port.write(Buffer.from(data), (err) => {
            if (err) {
                resolve({ error: err.message });
            } else {
                resolve({ success: true });
            }
        });
    });
});

ipcMain.handle('close-serial-port', async (event, { portId }) => {
    const port = activePorts.get(portId);
    if (!port) {
        return { success: true };
    }
    
    return new Promise((resolve) => {
        port.close((err) => {
            activePorts.delete(portId);
            if (err) {
                resolve({ error: err.message });
            } else {
                resolve({ success: true });
            }
        });
    });
});
