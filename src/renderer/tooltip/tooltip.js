// Pure painter for the event tooltip: rows of "start time  title" built by main
// (already localized, e.g. the "(No title)" placeholder). Lays them out, then reports
// the box size so main can size and place the window (src/main/tooltip-window.js).
(() => {
  const tip = document.getElementById('tip');

  window.tooltip.onShow(({ seq, lines }) => {
    tip.textContent = '';
    for (const line of lines || []) {
      const row = document.createElement('div');
      row.className = 'row';
      const time = document.createElement('span');
      time.className = 'time';
      time.textContent = line.time;
      const title = document.createElement('span');
      title.className = line.untitled ? 'title untitled' : 'title';
      title.textContent = line.title;
      row.append(time, title);
      tip.appendChild(row);
    }
    // Measure synchronously (getBoundingClientRect forces layout). Not in a
    // requestAnimationFrame: the window is hidden between tooltips and a hidden window
    // gets no animation frames, so the reply would never come and the tooltip would only
    // ever appear once. The window's outer size = the box + the body margin that leaves
    // room for the drop shadow.
    const r = tip.getBoundingClientRect();
    const m = parseFloat(getComputedStyle(document.body).marginLeft) || 0;
    window.tooltip.measured({ seq, width: Math.ceil(r.width + m * 2), height: Math.ceil(r.height + m * 2) });
  });
})();
