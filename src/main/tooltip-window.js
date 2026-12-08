// Event tooltip window (hover over a calendar band while the bar is expanded).
//
// A separate, tiny overlay window rather than drawing inside the bar: the bar window is
// only as thick as the bar (56px by default on the right edge), so a readable title has
// nowhere to go inside it, and resizing the bar window for a tooltip would disturb its
// bounds/hover detection and always-on-top handling. Like the bar it is click-through
// (setIgnoreMouseEvents(true)), never focusable and shown inactive — invariant #6: it
// must not steal input from the app underneath.
//
// Flow: main sends 'tooltip:show' { seq, lines } → the renderer lays the rows out and
// replies 'tooltip:measured' { seq, width, height } → main places it with core
// computeTooltipBounds and shows it. `seq` drops stale measurements when the hovered
// events change faster than a round trip. The window is created lazily on first use and
// then kept (hidden) for reuse, so the extra renderer process only exists for users who
// actually hover an event.
import path from 'node:path';
import { BrowserWindow, ipcMain, app } from 'electron';
import { computeTooltipBounds } from '../core/geometry.js';

export function createTooltipController({ log = null } = {}) {
  let win = null;
  let ready = false;
  let seq = 0;
  let pending = null; // { seq, lines, place } awaiting load or measurement
  let shownKey = null;

  ipcMain.on('tooltip:measured', (e, msg) => {
    if (!win || win.isDestroyed() || e.sender !== win.webContents) return;
    if (!pending || !msg || msg.seq !== pending.seq) return; // stale
    const size = { width: Number(msg.width) || 1, height: Number(msg.height) || 1 };
    const b = computeTooltipBounds({ ...pending.place, size });
    win.setBounds(b);
    if (!win.isVisible()) win.showInactive();
    win.setAlwaysOnTop(true, 'screen-saver');
    pending = null;
  });

  function ensure() {
    if (win && !win.isDestroyed()) return;
    ready = false;
    win = new BrowserWindow({
      width: 1,
      height: 1,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      focusable: false,
      hasShadow: false,
      show: false,
      webPreferences: {
        preload: path.join(app.getAppPath(), 'src', 'preload', 'tooltip-preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        // It sits hidden between tooltips; it must still lay out and answer at once.
        backgroundThrottling: false,
      },
    });
    win.setAlwaysOnTop(true, 'screen-saver');
    if (process.platform === 'darwin') win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
    win.setIgnoreMouseEvents(true);
    win.webContents.on('did-finish-load', () => {
      ready = true;
      if (pending) win.webContents.send('tooltip:show', { seq: pending.seq, lines: pending.lines });
    });
    win.webContents.on('render-process-gone', (_e, details) => {
      log?.warn('tooltip renderer gone; recreating on next hover', details);
      try { win.destroy(); } catch { /* already gone */ }
      win = null;
      shownKey = null;
    });
    win.loadFile('src/renderer/tooltip/index.html');
  }

  // `key` identifies the hovered event set; re-showing the same set only follows nothing
  // (an OS tooltip stays put while the pointer moves within the same item).
  function show({ key, lines, place }) {
    if (key === shownKey) return;
    ensure();
    shownKey = key;
    seq += 1;
    pending = { seq, lines, place };
    if (ready) win.webContents.send('tooltip:show', { seq, lines });
  }

  function hide() {
    shownKey = null;
    pending = null;
    if (win && !win.isDestroyed() && win.isVisible()) win.hide();
  }

  function isShown() {
    return shownKey != null;
  }

  function dispose() {
    if (win && !win.isDestroyed()) win.destroy();
    win = null;
  }

  return { show, hide, isShown, dispose };
}
