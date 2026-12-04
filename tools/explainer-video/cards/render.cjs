// Renders the title/outro cards (card.html) to <out>/{title,outro}-{en,ja}.png at 1920x1080.
//   node_modules\electron\dist\electron.exe tools\explainer-video\cards\render.cjs --out=<work>\img
//
// The approved look (2026-12-04) has the card laid out in a 1280x720 CSS viewport and scaled up x1.5 to
// 1920x1080 (it came from the window being clamped to a 200%-scaled screen). Pin that explicitly so the
// result doesn't depend on the display: zoom = 1920/1280 = 1.5, and never clamp the window to the screen.
// .cjs on purpose: the repo package.json is "type": "module", so a .js file here can't use require().
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const W = 1920, H = 1080, LAYOUT_W = 1280;
const out = process.argv.find((a) => a.startsWith('--out=')).slice(6);
app.disableHardwareAcceleration();
app.on('window-all-closed', () => {}); // keep running between the per-card windows

app.whenReady().then(async () => {
  fs.mkdirSync(out, { recursive: true });
  for (const lang of ['en', 'ja']) for (const kind of ['title', 'outro']) {
    const w = new BrowserWindow({
      width: W, height: H, show: false, useContentSize: true, enableLargerThanScreen: true,
      webPreferences: { offscreen: true },
    });
    await new Promise((r) => {
      w.webContents.once('did-finish-load', r);
      w.loadFile(path.join(__dirname, 'card.html'), { query: { kind, lang } }).catch(() => {});
    });
    // Set after load: Chromium keeps a per-origin zoom in the profile, which would override
    // webPreferences.zoomFactor on later runs.
    w.webContents.setZoomFactor(W / LAYOUT_W);
    await new Promise((r) => setTimeout(r, 800));
    let img = await w.webContents.capturePage();
    img = img.resize({ width: W, height: H, quality: 'best' }); // no-op at 100%; downsizes on HiDPI
    fs.writeFileSync(path.join(out, `${kind}-${lang}.png`), img.toPNG());
    w.destroy();
  }
  app.quit();
});
