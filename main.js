const { app, BrowserWindow } = require('electron');
const path = require('path');

// Start the Express server alongside the Electron app
require('./server.js');

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        title: "Video Downloader",
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
        }
    });

    // Hide the default menu bar
    mainWindow.setMenuBarVisibility(false);

    // Give the express server a split second to bind to the port
    setTimeout(() => {
        mainWindow.loadURL('http://localhost:3000');
    }, 500);

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// Wait for Electron to be ready
app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// Quit when all windows are closed, except on macOS
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
