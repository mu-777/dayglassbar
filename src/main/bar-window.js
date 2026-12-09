// The bar overlay window (spec 4.2 / 4.4).
//
// Hover mechanism (spec 4.4 — goal-level requirement, realized here as a design
// decision recorded in docs/design.md):
//   - The window ALWAYS ignores mouse input (setIgnoreMouseEvents(true,
//     { forward: true })), even while expanded, so every gesture — maximized-
//     window tabs, close buttons, scrollbars, and plain clicks on whatever sits
//     under the bar — passes straight through. The bar is a pure heads-up
//     display; settings are opened from the tray, never by clicking the bar.
//   - The main process polls the global cursor position (idle: every 250ms,
//     near the bar: every 60ms). When the cursor stays inside the bar for
//     `hover.dwellMs`, the window expands (it only grows in size — input stays
//     transparent); when the cursor leaves it for two consecutive fast polls,
//     it collapses.
//   - While expanded, the same poll also hit-tests the cursor against the calendar
//     bands. When it rests on one for `appearance.calendar.tooltip.dwellMs` (its own
//     dwell, separate from the expand dwell), a tooltip window (tooltip-window.js) shows
//     the start time + title of every event there. It hides when the cursor leaves the
//     bands, the bar collapses, or the band itself passes.
import path from 'node:path';
import { BrowserWindow, screen, app } from 'electron';
import { getBarState, getNextInterval, formatMinutes, dateKeyOf, parseDateKey, WEEKDAY_KEYS } from '../core/schedule.js';
import { computeBarBounds, pointInBounds, axisFraction } from '../core/geometry.js';
import { eventsAtFraction, eventTooltipLines } from '../core/calendar.js';
import { createTooltipController } from './tooltip-window.js';
import { displayInfo, findDisplay } from '../core/display.js';
import { t, DEFAULT_LANGUAGE } from '../core/i18n.js';
import { createFakeEventSource } from './calendar/fake-events.js';

const POLL_IDLE_MS = 250;
const POLL_NEAR_MS = 60;

// Dev-only escape hatch for environments that don't composite the transparent,
// always-on-top, click-through overlay (notably WSLg). When the env var is set,
// the bar is created as an ordinary opaque, focusable window so it actually shows
// on screen for visual checks. Unset by default → production behavior is unchanged.
const WSL_VISIBLE = /^(1|true|yes|on)$/i.test(process.env.DAYGLASSBAR_WSL_VISIBLE || '');

// `isTemporarilyHidden` is the tray's "hide until tomorrow" switch (main owns the state);
// `onHiddenChanged` fires when the bar actually hides or comes back, which is how the tray
// checkmark clears itself when the hide expires overnight — no timer needed, the per-second
// tick already re-reads the switch.
export function createBarController({
  store,
  timeSource,
  calendar = null,
  log = null,
  isTemporarilyHidden = () => false,
  onHiddenChanged = null,
}) {
  // Dev-only fake events (DAYGLASSBAR_FAKE_EVENTS); the real events come from the
  // CalendarService (`calendar`). Both expose normalized { startMs, endMs, title }.
  const fakeEvents = createFakeEventSource(process.env);
  let win = null;
  let expanded = false;
  let insideSinceMs = null;
  let outsideStreak = 0;
  let pollTimer = null;
  let tickTimer = null;
  let quitting = false;
  let displayFallbackActive = false; // log only when the configured-display fallback toggles
  let wasHidden = false; // last observed temporary-hide state, for onHiddenChanged
  let lastState = null; // last pushed bar state (for tooltip hit-testing between ticks)
  let lastLang = DEFAULT_LANGUAGE;
  const tooltip = createTooltipController({ log: log?.child ? log.child('tooltip') : log });
  let tipKey = null; // hovered event set (by identity) the dwell is counting for
  let tipSinceMs = null;

  app.on('before-quit', () => {
    quitting = true;
  });

  const appearance = () => store.get().appearance;
  const hover = () => store.get().behavior.hover;

  function pickDisplay() {
    // Fall back to the primary display when the configured one is unavailable
    // (spec 4.2: disconnected display → primary, restored on reconnect). The lookup goes
    // through core findDisplay so a display whose *id* changed across a restart — which is
    // routine on Windows — is still recognized by its saved descriptor instead of silently
    // reverting to primary (src/core/display.js).
    const ap = appearance();
    const wanted = ap.displayId;
    const displays = screen.getAllDisplays();
    const match = findDisplay(displays.map(displayInfo), wanted, ap.displayMatch);
    const found = match ? displays.find((d) => d.id === match.id) : null;
    const onFallback = (wanted != null || ap.displayMatch) && !found;
    if (onFallback !== displayFallbackActive) {
      displayFallbackActive = onFallback;
      if (onFallback) log?.warn('configured display unavailable; using primary', { wanted });
      else if (found) log?.info('configured display available again', { wanted });
    }
    return found || screen.getPrimaryDisplay();
  }

  function currentBounds() {
    const t = expanded ? hover().expandedThickness : appearance().thickness;
    return computeBarBounds(pickDisplay().workArea, appearance().edge, t);
  }

  function applyBounds() {
    if (!win || win.isDestroyed()) return;
    const b = currentBounds();
    // Workaround: with resizable:false some platforms ignore programmatic
    // resizes, so toggle it around setBounds.
    win.setResizable(true);
    win.setBounds(b);
    win.setResizable(false);
    // "The bar vanished" is the one failure users can't diagnose themselves, and the usual
    // cause is bounds landing somewhere unexpected. Record what we asked for and what the OS
    // actually gave us, so a diagnostics dump answers it.
    log?.debug('bar bounds applied', { requested: b, actual: win.getBounds(), displayId: pickDisplay().id });
  }

  // Re-assert always-on-top. Two independent facts make this necessary:
  //   1. Electron (v7+) drops a window's top-most status when it loses focus
  //      unless an explicit level is given — hence 'screen-saver', not the
  //      default (electron/electron#20933).
  //   2. Even with the flag set, Windows lets top-most windows overlap, and a
  //      frameless/transparent overlay can silently fall behind once another
  //      window is activated; there is no event for "I got covered" and no
  //      "super top-most" flag (Raymond Chen, Old New Thing 2011-03-10). The
  //      established Electron workaround (electron/electron#2097) is to re-apply
  //      setAlwaysOnTop on a timer — here, from the existing poll() loop.
  // We only ever set it to true (never the false→true toggle, which steals
  // top-most from other apps — electron/electron#31536).
  function raise() {
    if (!win || win.isDestroyed() || !win.isVisible()) return;
    win.setAlwaysOnTop(true, 'screen-saver');
    if (process.platform === 'darwin') {
      win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
    }
  }

  function create() {
    win = new BrowserWindow({
      ...currentBounds(),
      frame: false,
      transparent: !WSL_VISIBLE,
      backgroundColor: WSL_VISIBLE ? '#1e1e1e' : undefined,
      alwaysOnTop: true,
      skipTaskbar: !WSL_VISIBLE,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      focusable: WSL_VISIBLE,
      hasShadow: false,
      show: false,
      webPreferences: {
        preload: path.join(app.getAppPath(), 'src', 'preload', 'bar-preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    win.setAlwaysOnTop(true, 'screen-saver');
    if (process.platform === 'darwin') {
      win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
    }
    if (!WSL_VISIBLE) win.setIgnoreMouseEvents(true, { forward: true });
    win.on('close', (e) => {
      if (!quitting) e.preventDefault(); // the bar cannot be closed, only quit via the tray
    });
    win.webContents.on('did-finish-load', () => pushState());
    win.webContents.on('did-fail-load', (_e, code, desc, url) =>
      log?.error('bar renderer failed to load', { code, desc, url }));
    win.webContents.on('render-process-gone', (_e, details) => {
      log?.error('bar renderer gone; reloading', details);
      // The bar is always-resident and has no fallback UI: if its renderer crashes it would
      // otherwise stay blank until the next app restart. Reload it so the bar comes back on
      // its own (a short delay avoids hot-looping if the crash is immediate/repeated).
      setTimeout(() => { if (win && !win.isDestroyed()) win.webContents.reload(); }, 1000);
    });
    win.loadFile('src/renderer/bar/index.html');
    const ap = appearance();
    log?.info('bar window created', { edge: ap.edge, thickness: ap.thickness, displayId: ap.displayId, transparent: !WSL_VISIBLE });
  }

  // Recompute from the wall clock and push to the renderer. Never accumulate
  // elapsed time (CLAUDE.md invariant #1) — this single line is why sleep /
  // resume / clock changes are handled correctly.
  function pushState() {
    if (!win || win.isDestroyed()) return;
    // Tray "hide until tomorrow": one choke point, checked every tick — so the bar also
    // comes back on its own the moment the hide expires (invariant #1: always recomputed
    // from the clock, never from a timer that sleep could stall).
    const hidden = isTemporarilyHidden();
    if (hidden !== wasHidden) {
      wasHidden = hidden;
      log?.info(hidden ? 'bar temporarily hidden' : 'bar visible again');
      onHiddenChanged?.(hidden);
    }
    if (hidden) {
      if (win.isVisible()) win.hide();
      resetTooltip();
      return;
    }
    const settings = store.get();
    const ap = settings.appearance;
    const now = timeSource.now();
    // The service already returns [] when the overlay is disabled or no account is
    // connected. The fake source (dev) both supplies events and forces the overlay on so
    // bands show without toggling settings; in production calendarEnabled follows the setting.
    const serviceEvents = calendar ? calendar.getEvents() : [];
    const events = fakeEvents.enabled ? [...serviceEvents, ...fakeEvents.eventsAround(now)] : serviceEvents;
    const c = ap.calendar || {};
    const calendarEnabled = Boolean((c.google && c.google.enabled) || (c.outlook && c.outlook.enabled)) || fakeEvents.enabled;
    const state = getBarState(settings.schedule, now, {
      tickIntervalMinutes: ap.ticks.enabled ? ap.ticks.intervalMinutes : 0,
      events,
      calendarEnabled,
    });
    lastState = state;
    if (state.mode === 'hidden') {
      if (win.isVisible()) win.hide(); // OFF day: fully hidden (spec 5)
      resetTooltip();
    } else if (!win.isVisible()) {
      win.showInactive();
      raise(); // re-assert top-most immediately on show; poll() keeps it raised after
    }
    // The bar renderer holds no language logic: it gets its few words from here,
    // localized to the current setting (CLAUDE.md invariant #3 — text only on hover).
    const lang = settings.language || DEFAULT_LANGUAGE;
    lastLang = lang;
    const strings = { outside: t(lang, 'bar.outside'), remainingFmt: t(lang, 'bar.remainingFmt') };
    // Outside any interval, also say *when* the next one starts (D-4) so a hover isn't
    // just "nothing right now" — e.g. "Next Mon 9:00". Only meaningful in 'empty' mode.
    if (state.mode === 'empty') {
      const next = getNextInterval(settings.schedule, now);
      if (next) {
        const startLabel = formatMinutes(Math.round((next.startMs - next.anchorMidnightMs) / 60000));
        const startsToday = next.anchorKey === dateKeyOf(new Date(now));
        const label = startsToday
          ? startLabel
          : `${t(lang, `weekday.short.${WEEKDAY_KEYS[parseDateKey(next.anchorKey).getDay()]}`)} ${startLabel}`;
        strings.next = t(lang, 'bar.nextFmt', { v: label });
      }
    }
    win.webContents.send('bar:state', { state, appearance: ap, expanded, strings });
  }

  function setExpanded(next) {
    if (!win || win.isDestroyed() || expanded === next) return;
    expanded = next;
    if (!next) resetTooltip();
    // Expansion only changes the window size, never its input transparency: the
    // bar stays click-through (setIgnoreMouseEvents stays true) at all times so
    // it never steals clicks from the app underneath.
    applyBounds();
    pushState();
  }

  function poll() {
    let delay = POLL_IDLE_MS;
    try {
      if (win && !win.isDestroyed() && win.isVisible()) {
        raise(); // keep the bar in front of all windows between ticks
        const pt = screen.getCursorScreenPoint();
        const inside = pointInBounds(pt, win.getBounds());
        if (inside) {
          outsideStreak = 0;
          delay = POLL_NEAR_MS;
          if (!expanded) {
            if (insideSinceMs == null) insideSinceMs = Date.now();
            if (Date.now() - insideSinceMs >= hover().dwellMs) setExpanded(true);
          } else {
            updateTooltip(pt);
          }
        } else {
          resetTooltip();
          insideSinceMs = null;
          if (expanded) {
            delay = POLL_NEAR_MS;
            outsideStreak += 1;
            if (outsideStreak >= 2) {
              outsideStreak = 0;
              setExpanded(false);
            }
          }
        }
      } else {
        insideSinceMs = null;
        resetTooltip();
      }
    } catch {
      // screen API hiccups while displays are being attached/detached — retry next poll
    }
    pollTimer = setTimeout(poll, delay);
  }

  // Tooltip over calendar bands (expanded bar only). Recomputed from the latest state on
  // every poll, so a band that passes while hovered (it shrinks from the "now" side)
  // drops out of the tooltip by itself.
  function updateTooltip(pt) {
    const tip = appearance().calendar?.tooltip;
    if (!tip || !tip.enabled || !lastState || lastState.mode !== 'active' || !lastState.events?.length) {
      resetTooltip();
      return;
    }
    const b = win.getBounds();
    const edge = appearance().edge;
    const hits = eventsAtFraction(lastState.events, axisFraction(pt, b, edge));
    if (!hits.length) {
      resetTooltip();
      return;
    }
    const key = hits.map((h) => `${h.provider}|${h.startMs}|${h.title}`).join('\n');
    if (key !== tipKey) {
      tipKey = key;
      // Moving from one band straight onto another while a tooltip is up switches it at
      // once (like OS tooltips); only the first appearance waits for the dwell.
      tipSinceMs = tooltip.isShown() ? -Infinity : Date.now();
    }
    if (Date.now() - tipSinceMs < tip.dwellMs) return;
    tooltip.show({
      key,
      lines: eventTooltipLines(hits, t(lastLang, 'bar.untitled')),
      place: { cursor: pt, barBounds: b, edge, workArea: pickDisplay().workArea },
    });
  }

  function resetTooltip() {
    tipKey = null;
    tipSinceMs = null;
    tooltip.hide();
  }

  function onDisplaysChanged() {
    applyBounds();
    pushState();
  }

  function start() {
    create();
    // Guard the per-second tick: a throwing tick would otherwise stop all updates silently.
    tickTimer = setInterval(() => {
      try {
        pushState();
      } catch (err) {
        log?.error('bar tick failed', err);
      }
    }, 1000);
    poll();
    screen.on('display-added', onDisplaysChanged);
    screen.on('display-removed', onDisplaysChanged);
    screen.on('display-metrics-changed', onDisplaysChanged);
    store.onChange(() => {
      resetTooltip();
      if (expanded) setExpanded(false);
      applyBounds();
      pushState();
    });
    // Repaint when the calendar cache changes (connect/disconnect/refresh), so newly
    // fetched events appear without waiting for the next second tick.
    if (calendar) calendar.onChange(() => pushState());
  }

  function dispose() {
    if (tickTimer) clearInterval(tickTimer);
    if (pollTimer) clearTimeout(pollTimer);
    tooltip.dispose();
    if (win && !win.isDestroyed()) win.destroy();
  }

  // Recompute and repaint now (main calls this after toggling the temporary hide, so the
  // bar reacts to the tray immediately instead of on the next second tick).
  function refresh() {
    try {
      pushState();
    } catch (err) {
      log?.error('bar refresh failed', err);
    }
  }

  return { start, dispose, refresh };
}
