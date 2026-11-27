
const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (require('electron-squirrel-startup')) {
  app.quit();
}

let mainWindow;

const createWindow = () => {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    icon: path.join(__dirname, '../public/vite.svg'), // Ensure you have an icon
    title: 'HR Manager PRO',
    backgroundColor: '#31363c', // Dark base color to prevent white flash
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Hide the default menu for a cleaner "App" feel
  mainWindow.setMenuBarVisibility(false);

  // INTERCEPT NEW WINDOWS (e.g. window.open from React)
  // This ensures links like WhatsApp, Telegram, or external sites open in the default OS browser (Chrome, Edge, etc.)
  mainWindow.webContents.setWindowOpenHandler((details) => {
    const url = details.url;
    // Check if protocol is external
    if (url.startsWith('https:') || url.startsWith('http:') || url.startsWith('mailto:') || url.startsWith('tel:')) {
      shell.openExternal(url);
      return { action: 'deny' }; // Prevent Electron from opening its own internal window
    }
    return { action: 'allow' }; // Allow internal popups if strictly necessary (usually not needed for this app)
  });

  // Determine if we are running in dev mode or production
  // We check if the app is packaged or if an env var is set
  const isDev = !app.isPackaged;

  if (isDev) {
    // In development, load from the Vite dev server
    mainWindow.loadURL('http://localhost:5173');
    // Open the DevTools.
    mainWindow.webContents.openDevTools();
  } else {
    // In production, load the built index.html
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
};

// This method will be called when Electron has finished initialization
app.on('ready', createWindow);

// Quit when all windows are closed, except on macOS.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
