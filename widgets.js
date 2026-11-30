// =====================================================================
// PCB copper traces + signal pulses between the project "modules"
// (any .board element containing a .grid of .card elements)
// =====================================================================
(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';

  function svgEl(name, attrs) {
    const el = document.createElementNS(NS, name);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  function drawTraces(grid, svg) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const cards = [...grid.querySelectorAll('.card')];
    // offset* ignores CSS transforms (reveal / hover), so traces stay put
    const rects = cards.map(c => {
      const l = grid.offsetLeft + c.offsetLeft, t = grid.offsetTop + c.offsetTop;
      return { l, t, r: l + c.offsetWidth, b: t + c.offsetHeight, w: c.offsetWidth };
    });

    const routes = [];
    for (let i = 0; i < rects.length - 1; i++) {
      const a = rects[i], c = rects[i + 1];
      if (Math.abs(a.t - c.t) < 8 && c.l > a.r) {
        // same row: a 2-line bus between the castellated pads
        [74, 106].forEach(dy => routes.push({ d: `M ${a.r} ${a.t + dy} H ${c.l}`, ends: [[a.r, a.t + dy], [c.l, c.t + dy]] }));
      } else if (c.t > a.b) {
        // next row: bottom of a → top of c with 45° chamfers
        const sx = a.l + a.w / 2, sy = a.b, ex = c.l + c.w / 2, ey = c.t, my = (sy + ey) / 2;
        let d;
        if (Math.abs(ex - sx) < 2) {
          d = `M ${sx} ${sy} V ${ey}`;
        } else {
          const dir = Math.sign(ex - sx);
          const k = Math.min(14, Math.abs(ex - sx) / 2, (ey - sy) / 2 - 1);
          d = `M ${sx} ${sy} V ${my - k} L ${sx + dir * k} ${my} H ${ex - dir * k} L ${ex} ${my + k} V ${ey}`;
        }
        routes.push({ d, ends: [[sx, sy], [ex, ey]] });
      }
    }

    routes.forEach((route, i) => {
      svg.appendChild(svgEl('path', { d: route.d, class: 'trace-shadow' }));
      const trace = svgEl('path', { d: route.d, class: 'trace' });
      svg.appendChild(trace);
      route.ends.forEach(([x, y]) => svg.appendChild(svgEl('circle', { cx: x, cy: y, r: 4, class: 'via' })));
      if (reduceMotion || !trace.getTotalLength) return;
      const len = trace.getTotalLength();
      if (len < 4) return;
      const pulse = svgEl('path', { d: route.d, class: 'pulse', 'stroke-dasharray': `12 ${len + 40}` });
      svg.appendChild(pulse);
      if (pulse.animate) {
        pulse.animate([{ strokeDashoffset: 12 }, { strokeDashoffset: -len }], {
          duration: Math.max(900, len * 5),
          iterations: Infinity,
          delay: (i * 370) % 1800,
          easing: 'linear',
        });
      }
    });
  }

  document.querySelectorAll('.board').forEach(board => {
    const grid = board.querySelector('.grid');
    if (!grid) return;
    const svg = svgEl('svg', { class: 'traces', 'aria-hidden': 'true' });
    board.prepend(svg);
    let queued = false;
    const redraw = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; drawTraces(grid, svg); });
    };
    if ('ResizeObserver' in window) new ResizeObserver(redraw).observe(grid);
    new MutationObserver(redraw).observe(grid, { childList: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
    window.addEventListener('load', redraw);
    redraw();
  });
})();
