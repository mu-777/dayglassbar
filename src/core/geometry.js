// Bar window geometry, in DIP coordinates (Electron screen API space).
// Anchored to the *work area* (taskbar / Dock / menu bar excluded) — spec 4.2.

export function computeBarBounds(workArea, edge, thickness) {
  const t = Math.max(1, Math.round(thickness));
  switch (edge) {
    case 'top':
      return { x: workArea.x, y: workArea.y, width: workArea.width, height: t };
    case 'bottom':
      return { x: workArea.x, y: workArea.y + workArea.height - t, width: workArea.width, height: t };
    case 'left':
      return { x: workArea.x, y: workArea.y, width: t, height: workArea.height };
    case 'right':
      return { x: workArea.x + workArea.width - t, y: workArea.y, width: t, height: workArea.height };
    default:
      throw new Error(`unknown edge: ${edge}`);
  }
}

export function isHorizontal(edge) {
  return edge === 'top' || edge === 'bottom';
}

export function pointInBounds(point, bounds) {
  return (
    point.x >= bounds.x &&
    point.x < bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y < bounds.y + bounds.height
  );
}

// Axis position (0..1) of a screen point along the bar: left→right for a horizontal
// bar, top→bottom for a vertical one (the same orientation the renderer paints).
export function axisFraction(point, bounds, edge) {
  if (isHorizontal(edge)) return bounds.width > 0 ? (point.x - bounds.x) / bounds.width : NaN;
  return bounds.height > 0 ? (point.y - bounds.y) / bounds.height : NaN;
}

// Where the event tooltip window goes: beside the bar on the screen-interior side, next
// to the cursor along the bar's axis (like an OS tooltip that sits just past the
// pointer), clamped inside the work area so it never lands off-screen or under the
// taskbar (invariant #5). `size` is the measured tooltip window size.
export function computeTooltipBounds({ cursor, barBounds, edge, size, workArea, gap = 4, offset = 16 }) {
  const w = Math.max(1, Math.round(size.width));
  const h = Math.max(1, Math.round(size.height));
  let x;
  let y;
  switch (edge) {
    case 'right':
      x = barBounds.x - gap - w;
      y = cursor.y + offset;
      break;
    case 'left':
      x = barBounds.x + barBounds.width + gap;
      y = cursor.y + offset;
      break;
    case 'top':
      x = cursor.x + offset;
      y = barBounds.y + barBounds.height + gap;
      break;
    case 'bottom':
      x = cursor.x + offset;
      y = barBounds.y - gap - h;
      break;
    default:
      throw new Error(`unknown edge: ${edge}`);
  }
  // Along the axis: if it would run past the far end, flip to the other side of the cursor.
  if (isHorizontal(edge)) {
    if (x + w > workArea.x + workArea.width) x = cursor.x - offset - w;
  } else if (y + h > workArea.y + workArea.height) {
    y = cursor.y - offset - h;
  }
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  x = clamp(x, workArea.x, workArea.x + workArea.width - w);
  y = clamp(y, workArea.y, workArea.y + workArea.height - h);
  return { x: Math.round(x), y: Math.round(y), width: w, height: h };
}
