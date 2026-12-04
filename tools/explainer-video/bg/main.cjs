// Neutral "work" window behind the bar for the explainer recordings.
const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
const lang = (process.argv.find((a) => a.startsWith('--doc=')) || '--doc=en').slice(6);
Menu.setApplicationMenu(null);
app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 2000, height: 1300, backgroundColor: '#f3f2ef', autoHideMenuBar: true, title: lang === 'ja' ? 'メモ' : 'Notes' });
  win.loadFile(path.join(__dirname, `doc-${lang}.html`));
  win.maximize();
  win.on('page-title-updated', (e) => e.preventDefault());
});
