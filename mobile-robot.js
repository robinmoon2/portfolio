// =====================================================================
// Hero – a small differential-drive robot exploring the page (top-down view)
//  • occupancy grid built from the page elements marked [data-obstacle]
//  • A* path planning + line-of-sight smoothing
//  • pure-pursuit controller, wheel motors with first-order lag
//  • rotating lidar ray-cast against the page elements → point cloud
//  • odometry trail, camera FOV, ArUco marker detection
//  • modes: EXPLORE (idle), FOLLOW (mouse), GOTO (click / tap a goal)
//  • pauses off-screen, static picture with prefers-reduced-motion
// =====================================================================
(function () {
  'use strict';

  const canvas = document.getElementById('robot-canvas');
  if (!canvas || !canvas.getContext) return;
  const hero = canvas.closest('.hero') || canvas.parentElement;
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- colours ----------
  const rootStyle = getComputedStyle(document.documentElement);
  const cssVar = (n, f) => rootStyle.getPropertyValue(n).trim() || f;
  const COL = {
    bg: cssVar('--bg', '#faf7f2'),
    accent: cssVar('--accent', '#1f8a5b'),
    accentHi: cssVar('--accent-hi', '#2bab72'),
    accentLo: cssVar('--accent-lo', '#156342'),
    tele: cssVar('--tele', '#2563eb'),
    warn: cssVar('--warn', '#d98a00'),
    ok: cssVar('--ok', '#16a34a'),
    muted: cssVar('--muted', '#7a7068'),
    steel: '#2b333d',
    steelHi: '#46515e',
    steelEdge: '#6b7785',
    dark: '#1a1d22',
    pcb: '#1f5d45',
    marker: '#ffffff',
  };
  // '#rrggbb' + alpha → 'rgba(...)'
  const alpha = (hex, a) => {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  };
  const MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
  const TAU = Math.PI * 2;

  // ---------- helpers ----------
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- HUD ----------
  const $ = id => document.getElementById(id);
  const hud = {
    mode: $('hud-mode'), pose: $('hud-pose'), head: $('hud-th'), vel: $('hud-vel'),
    wl: $('hud-wl'), wr: $('hud-wr'), barL: $('hud-bar-l'), barR: $('hud-bar-r'),
    err: $('hud-err'), aruco: $('hud-aruco'), rssi: $('hud-rssi'),
  };

  // ---------- world ----------
  let W = 0, H = 0, dpr = 1, mobile = false;
  let R = 20, B = 32, VMAX = 230, WMAX = 4.2, LIDAR_RANGE = 300, CAM_RANGE = 170, LD = 46;
  const MM_PER_PX = 2.2;
  let CELL = 18, cols = 0, rows = 0, occ = null;
  let obstacles = [];
  let markers = [];

  // ---------- robot state ----------
  const robot = { x: 0, y: 0, th: -Math.PI / 2, vL: 0, vR: 0, dL: 0, dR: 0 };
  let headingErr = 0;
  let mode = 'boot';           // boot | explore | follow | goal
  let clock = 0;
  let path = [], cum = [], pathS = 0, segK = 0;
  let goal = null;              // {x, y} for click goals
  let goalReachedAt = -1;
  let waitUntil = 0;
  let markerIdx = 0;
  let lastPlan = -1, lastPlanGoal = null;
  const pointer = { x: 0, y: 0, last: -1e9, inside: false };
  let lidarAng = 0;
  let points = [];
  let trail = [];
  const detections = new Map();
  let lastAruco = '—';
  let rssi = -71;

  // =================================================================
  // Layout: obstacles, occupancy grid, markers
  // =================================================================
  function collectObstacles() {
    const hr = hero.getBoundingClientRect();
    obstacles = [...hero.querySelectorAll('[data-obstacle]')]
      .filter(el => el.offsetParent !== null)
      .map(el => {
        const r = el.getBoundingClientRect();
        return { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height };
      })
      .filter(o => o.w > 0 && o.h > 0);
  }

  function buildGrid() {
    CELL = mobile ? 14 : 18;
    cols = Math.ceil(W / CELL);
    rows = Math.ceil(H / CELL);
    occ = new Uint8Array(cols * rows);
    const inf = R + 8;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const cx = (i + 0.5) * CELL, cy = (j + 0.5) * CELL;
        let blocked = cx < inf || cx > W - inf || cy < inf || cy > H - inf;
        for (let k = 0; !blocked && k < obstacles.length; k++) {
          const o = obstacles[k];
          blocked = cx > o.x - inf && cx < o.x + o.w + inf && cy > o.y - inf && cy < o.y + o.h + inf;
        }
        occ[j * cols + i] = blocked ? 1 : 0;
      }
    }
  }

  const cellOf = (x, y) => [clamp(Math.floor(x / CELL), 0, cols - 1), clamp(Math.floor(y / CELL), 0, rows - 1)];
  const blockedAt = (x, y) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return true;
    return occ[Math.floor(y / CELL) * cols + Math.floor(x / CELL)] === 1;
  };

  function nearestFree(x, y) {
    const [si, sj] = cellOf(x, y);
    if (!occ[sj * cols + si]) return { x, y };
    const seen = new Uint8Array(cols * rows);
    const queue = [si, sj];
    seen[sj * cols + si] = 1;
    for (let h = 0; h < queue.length; h += 2) {
      const i = queue[h], j = queue[h + 1];
      if (!occ[j * cols + i]) return { x: (i + 0.5) * CELL, y: (j + 0.5) * CELL };
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= cols || nj >= rows || seen[nj * cols + ni]) continue;
        seen[nj * cols + ni] = 1;
        queue.push(ni, nj);
      }
    }
    return { x, y };
  }

  function placeMarkers() {
    const rnd = mulberry32(7);
    const count = mobile ? 4 : 6;
    const minGap = Math.min(W, H) * 0.28;
    const size = mobile ? 13 : 16;
    markers = [];
    // unique IDs: shuffle 0..49 and take them in order
    const ids = Array.from({ length: 50 }, (_, i) => i);
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    for (let tries = 0; tries < 600 && markers.length < count; tries++) {
      const x = W * (0.06 + rnd() * 0.88), y = H * (0.1 + rnd() * 0.8);
      const clear = [[0, 0], [28, 0], [-28, 0], [0, 28], [0, -28]].every(([dx, dy]) => !blockedAt(x + dx, y + dy));
      if (!clear || markers.some(m => Math.hypot(m.x - x, m.y - y) < minGap)) continue;
      const bits = Array.from({ length: 16 }, () => (rnd() > 0.5 ? 1 : 0));
      markers.push({ x, y, a: rnd() * TAU, size, id: ids[markers.length], bits });
    }
  }

  function layout() {
    const r = hero.getBoundingClientRect();
    const nW = Math.round(r.width), nH = Math.round(r.height);
    if (!nW || !nH) return false;
    const first = W === 0;
    W = nW; H = nH;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';

    mobile = W < 760;
    R = mobile ? 15 : 20;
    B = 1.7 * R;
    VMAX = mobile ? 160 : 230;
    LIDAR_RANGE = mobile ? 200 : 300;
    CAM_RANGE = mobile ? 130 : 170;
    LD = mobile ? 34 : 46;

    collectObstacles();
    buildGrid();
    placeMarkers();

    if (first) {
      const p = nearestFree(W * (mobile ? 0.5 : 0.72), H * (mobile ? 0.8 : 0.66));
      robot.x = p.x; robot.y = p.y;
    } else {
      robot.x = clamp(robot.x, R, W - R);
      robot.y = clamp(robot.y, R, H - R);
      const p = nearestFree(robot.x, robot.y);
      robot.x = p.x; robot.y = p.y;
    }
    path = []; points = []; trail = [];
    if (goal) goal = nearestFree(goal.x, goal.y);
    return true;
  }

  // =================================================================
  // A* on the occupancy grid
  // =================================================================
  function astar(from, to) {
    const s = nearestFree(from.x, from.y), g = nearestFree(to.x, to.y);
    const [si, sj] = cellOf(s.x, s.y), [gi, gj] = cellOf(g.x, g.y);
    const N = cols * rows, start = sj * cols + si, end = gj * cols + gi;
    const gScore = new Float32Array(N).fill(Infinity);
    const came = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const heap = [];
    const push = (f, i) => {
      heap.push([f, i]);
      let k = heap.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (heap[p][0] <= heap[k][0]) break;
        [heap[p], heap[k]] = [heap[k], heap[p]];
        k = p;
      }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1, r = l + 1;
          let m = k;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === k) break;
          [heap[m], heap[k]] = [heap[k], heap[m]];
          k = m;
        }
      }
      return top;
    };
    const hfn = i => {
      const dx = Math.abs((i % cols) - gi), dy = Math.abs(((i / cols) | 0) - gj);
      return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
    };

    gScore[start] = 0;
    push(hfn(start), start);
    const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
    let found = false;
    while (heap.length) {
      const [, cur] = pop();
      if (cur === end) { found = true; break; }
      if (closed[cur]) continue;
      closed[cur] = 1;
      const ci = cur % cols, cj = (cur / cols) | 0;
      for (const [di, dj, cost] of NB) {
        const ni = ci + di, nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
        const n = nj * cols + ni;
        if (occ[n] || closed[n]) continue;
        if (di && dj && (occ[cj * cols + ni] || occ[nj * cols + ci])) continue; // no corner cutting
        const ng = gScore[cur] + cost;
        if (ng < gScore[n]) {
          gScore[n] = ng;
          came[n] = cur;
          push(ng + hfn(n), n);
        }
      }
    }
    if (!found) return null;

    const cells = [];
    for (let c = end; c !== -1; c = came[c]) cells.push({ x: ((c % cols) + 0.5) * CELL, y: (((c / cols) | 0) + 0.5) * CELL });
    cells.reverse();
    cells[0] = { x: from.x, y: from.y };
    if (!blockedAt(to.x, to.y)) cells[cells.length - 1] = { x: to.x, y: to.y };
    return smooth(cells);
  }

  function lineFree(a, b) {
    const d = dist(a, b), n = Math.ceil(d / (CELL * 0.4));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (blockedAt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false;
    }
    return true;
  }

  function smooth(pts) {
    if (pts.length < 3) return pts;
    const out = [pts[0]];
    let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      while (j > i + 1 && !lineFree(pts[i], pts[j])) j--;
      out.push(pts[j]);
      i = j;
    }
    return out;
  }

  function setPath(pts) {
    path = pts || [];
    cum = [0];
    for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + dist(path[i - 1], path[i]));
    pathS = 0;
    segK = 0;
  }

  function planTo(target) {
    const p = astar(robot, target);
    setPath(p && p.length > 1 ? p : null);
    lastPlan = clock;
    lastPlanGoal = { x: target.x, y: target.y };
    return path.length > 1;
  }

  function pointAt(s) {
    const total = cum[cum.length - 1];
    s = clamp(s, 0, total);
    let k = 0;
    while (k < cum.length - 2 && cum[k + 1] < s) k++;
    const seg = cum[k + 1] - cum[k] || 1, t = (s - cum[k]) / seg;
    return { x: path[k].x + (path[k + 1].x - path[k].x) * t, y: path[k].y + (path[k + 1].y - path[k].y) * t };
  }

  function projectOnPath() {
    let best = Infinity, bestS = pathS, bestK = segK;
    for (let k = segK; k < Math.min(segK + 4, path.length - 1); k++) {
      const a = path[k], b = path[k + 1];
      const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1;
      const t = clamp(((robot.x - a.x) * vx + (robot.y - a.y) * vy) / l2, 0, 1);
      const d = Math.hypot(a.x + vx * t - robot.x, a.y + vy * t - robot.y);
      if (d < best) { best = d; bestS = cum[k] + t * Math.sqrt(l2); bestK = k; }
    }
    pathS = Math.max(pathS, bestS);
    segK = bestK;
  }

  // =================================================================
  // Behaviour
  // =================================================================
  function stopDistance() {
    return mode === 'follow' ? R * 2 : mode === 'explore' ? R * 2.4 : 5;
  }

  function onArrive() {
    setPath(null);
    if (mode === 'goal') { goalReachedAt = clock; }
    if (mode === 'explore') { waitUntil = clock + 0.9; markerIdx = (markerIdx + 1) % Math.max(1, markers.length); }
  }

  function behaviour() {
    if (mode === 'boot') {
      if (clock > 1.1) mode = 'explore';
      return;
    }
    if (mode === 'follow') {
      if (clock - pointer.last > 3.5 || !pointer.inside && clock - pointer.last > 1.2) { mode = 'explore'; setPath(null); return; }
      const moved = !lastPlanGoal || dist(lastPlanGoal, pointer) > CELL;
      if (dist(robot, pointer) > stopDistance() + 6 && (moved || !path.length) && clock - lastPlan > 0.12) planTo(pointer);
      return;
    }
    if (mode === 'goal') {
      if (goalReachedAt > 0) {
        if (clock - goalReachedAt > 1.6) { goal = null; goalReachedAt = -1; mode = 'explore'; }
      } else if (!path.length && clock - lastPlan > 0.4) {
        // path lost (collision) or never found: re-plan, give up if impossible
        if (dist(robot, goal) < 12 || !planTo(goal)) goalReachedAt = clock;
      }
      return;
    }
    // explore: visit the ArUco markers one by one
    if (!path.length && clock > waitUntil && markers.length) {
      for (let tries = 0; tries < markers.length; tries++) {
        const m = markers[markerIdx];
        if (dist(robot, m) > stopDistance() + 10 && planTo(m)) break;
        markerIdx = (markerIdx + 1) % markers.length;
      }
    }
  }

  // =================================================================
  // Control + kinematics
  // =================================================================
  function control(dt) {
    let v = 0, w = 0;
    headingErr *= 0.9;
    if (mode === 'boot') {
      w = 2.4; // spin in place while the lidar initialises
    } else if (path.length > 1) {
      projectOnPath();
      const end = path[path.length - 1];
      const dEnd = dist(robot, end), stop = stopDistance();
      if (dEnd < stop) {
        onArrive();
      } else {
        const t = pointAt(pathS + LD);
        const alpha = wrap(Math.atan2(t.y - robot.y, t.x - robot.x) - robot.th);
        headingErr = alpha;
        if (Math.abs(alpha) > 1.1) {
          w = Math.sign(alpha) * WMAX * 0.85; // turn on the spot
        } else {
          const slow = clamp((dEnd - stop) / 110, 0.18, 1);
          v = VMAX * slow * Math.max(0.25, Math.cos(alpha));
          w = clamp((2 * v * Math.sin(alpha)) / LD, -WMAX, WMAX);
        }
      }
    }

    // wheel commands, saturation, motor lag
    let cl = v - (w * B) / 2, cr = v + (w * B) / 2;
    const m = Math.max(Math.abs(cl), Math.abs(cr), VMAX) / VMAX;
    cl /= m; cr /= m;
    const k = 1 - Math.exp(-dt / 0.12);
    robot.vL += (cl - robot.vL) * k;
    robot.vR += (cr - robot.vR) * k;

    // integrate differential-drive kinematics
    const vv = (robot.vL + robot.vR) / 2, ww = (robot.vR - robot.vL) / B;
    const thMid = robot.th + (ww * dt) / 2;
    const nx = robot.x + vv * Math.cos(thMid) * dt, ny = robot.y + vv * Math.sin(thMid) * dt;
    robot.th = wrap(robot.th + ww * dt);
    if (hitsWorld(nx, ny)) {
      robot.vL = robot.vR = 0;
      if (path.length) lastPlanGoal = null; // force a re-plan
      setPath(null);
    } else {
      robot.x = nx; robot.y = ny;
    }
    robot.dL += robot.vL * dt;
    robot.dR += robot.vR * dt;
  }

  function hitsWorld(x, y) {
    const r = R * 0.85;
    if (x < r || y < r || x > W - r || y > H - r) return true;
    return obstacles.some(o => x > o.x - r && x < o.x + o.w + r && y > o.y - r && y < o.y + o.h + r);
  }

  // =================================================================
  // Sensors
  // =================================================================
  function castRay(ox, oy, ang, range) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    let t = range;
    if (dx > 1e-6) t = Math.min(t, (W - ox) / dx);
    if (dx < -1e-6) t = Math.min(t, -ox / dx);
    if (dy > 1e-6) t = Math.min(t, (H - oy) / dy);
    if (dy < -1e-6) t = Math.min(t, -oy / dy);
    for (const o of obstacles) {
      const tx1 = (o.x - ox) / dx, tx2 = (o.x + o.w - ox) / dx;
      const ty1 = (o.y - oy) / dy, ty2 = (o.y + o.h - oy) / dy;
      const tNear = Math.max(Math.min(tx1, tx2), Math.min(ty1, ty2));
      const tFar = Math.min(Math.max(tx1, tx2), Math.max(ty1, ty2));
      if (tNear > 0 && tNear <= tFar && tNear < t) t = tNear;
    }
    return t < range ? t : null;
  }

  function lidar(dt) {
    const speed = TAU * 1.5;
    const from = lidarAng, to = lidarAng + speed * dt;
    const step = (2 * Math.PI) / 180;
    for (let a = from; a < to; a += step) {
      const t = castRay(robot.x, robot.y, a, LIDAR_RANGE);
      if (t !== null) points.push({ x: robot.x + Math.cos(a) * t, y: robot.y + Math.sin(a) * t, t: clock });
    }
    lidarAng = to % TAU;
    while (points.length && (clock - points[0].t > 2.6 || points.length > 1600)) points.shift();
  }

  function camera() {
    const cx = robot.x + Math.cos(robot.th) * R * 0.8, cy = robot.y + Math.sin(robot.th) * R * 0.8;
    for (const m of markers) {
      const d = Math.hypot(m.x - cx, m.y - cy);
      if (d > CAM_RANGE) continue;
      const ang = Math.atan2(m.y - cy, m.x - cx);
      if (Math.abs(wrap(ang - robot.th)) > 0.55) continue;
      const hit = castRay(cx, cy, ang, d);
      if (hit !== null) continue; // something in the way
      detections.set(m.id, { t: clock, d });
      lastAruco = `#${String(m.id).padStart(2, '0')} · ${((d * MM_PER_PX) / 1000).toFixed(2)} m`;
    }
  }

  // =================================================================
  // Drawing
  // =================================================================
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawPoints() {
    ctx.fillStyle = COL.tele;
    for (const p of points) {
      ctx.globalAlpha = clamp(1 - (clock - p.t) / 2.6, 0, 1) * 0.85;
      ctx.fillRect(p.x - 1.2, p.y - 1.2, 2.4, 2.4);
    }
    ctx.globalAlpha = 1;
  }

  function drawMarkers() {
    for (const m of markers) {
      const s = m.size, h = s / 2;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.a);
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = COL.marker;
      ctx.fillRect(-h - 2, -h - 2, s + 4, s + 4);
      ctx.strokeStyle = alpha(COL.dark, 0.25);
      ctx.lineWidth = 1;
      ctx.strokeRect(-h - 2.5, -h - 2.5, s + 5, s + 5);
      ctx.fillStyle = COL.dark;
      ctx.fillRect(-h, -h, s, s);
      ctx.fillStyle = COL.marker;
      const c = s / 6;
      m.bits.forEach((b, i) => { if (b) ctx.fillRect(-h + c * (1 + (i % 4)), -h + c * (1 + ((i / 4) | 0)), c, c); });
      ctx.restore();

      const det = detections.get(m.id);
      if (!det) continue;
      const age = clock - det.t;
      if (age > 2.5) continue;
      const a = clamp(1 - age / 2.5, 0, 1);
      const bs = s + 12 + Math.max(0, 0.25 - age) * 40; // bracket snaps in
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = COL.ok;
      ctx.lineWidth = 1.5;
      const bh = bs / 2, l = 5;
      ctx.beginPath();
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
        ctx.moveTo(m.x + sx * bh, m.y + sy * (bh - l));
        ctx.lineTo(m.x + sx * bh, m.y + sy * bh);
        ctx.lineTo(m.x + sx * (bh - l), m.y + sy * bh);
      });
      ctx.stroke();
      ctx.fillStyle = COL.ok;
      ctx.font = `500 10px ${MONO}`;
      ctx.fillText(`ARUCO #${String(m.id).padStart(2, '0')}`, m.x + bh + 6, m.y - bh + 8);
      ctx.fillStyle = COL.muted;
      ctx.fillText(`${((det.d * MM_PER_PX) / 1000).toFixed(2)} m`, m.x + bh + 6, m.y - bh + 21);
      ctx.restore();
    }
  }

  function drawTrail() {
    ctx.save();
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = COL.accent;
    for (let i = 1; i < trail.length; i += 2) {
      const a = trail[i - 1], b = trail[i];
      ctx.globalAlpha = clamp(1 - (clock - b.t) / 7, 0, 1) * 0.45;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPath() {
    if (path.length < 2) return;
    ctx.save();
    ctx.strokeStyle = COL.tele;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 6]);
    ctx.lineDashOffset = -clock * 30;
    ctx.beginPath();
    const s = pointAt(pathS);
    ctx.moveTo(s.x, s.y);
    for (let k = segK + 1; k < path.length; k++) ctx.lineTo(path[k].x, path[k].y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = COL.bg;
    for (let k = segK + 1; k < path.length; k++) {
      const p = path[k];
      ctx.beginPath();
      ctx.rect(p.x - 3.5, p.y - 3.5, 7, 7);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGoal() {
    if (!goal) return;
    const reached = goalReachedAt > 0;
    const c = reached ? COL.ok : COL.accent;
    const pulse = (clock * 1.4) % 1;
    ctx.save();
    ctx.strokeStyle = c;
    ctx.globalAlpha = 1 - pulse;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(goal.x, goal.y, 6 + pulse * 22, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(goal.x, goal.y, 4, 0, TAU); ctx.fillStyle = c; ctx.fill();
    // flag
    ctx.beginPath(); ctx.moveTo(goal.x, goal.y); ctx.lineTo(goal.x, goal.y - 30); ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(goal.x, goal.y - 30); ctx.lineTo(goal.x + 16, goal.y - 25); ctx.lineTo(goal.x, goal.y - 20); ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
    ctx.font = `500 10px ${MONO}`;
    ctx.fillText(reached ? 'GOAL REACHED' : 'GOAL', goal.x + 20, goal.y - 22);
    ctx.restore();
  }

  function drawCursor() {
    if (mode !== 'follow') return;
    const p = pointer;
    ctx.save();
    ctx.strokeStyle = COL.tele;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, TAU); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x - 20, p.y); ctx.lineTo(p.x - 9, p.y);
    ctx.moveTo(p.x + 9, p.y); ctx.lineTo(p.x + 20, p.y);
    ctx.moveTo(p.x, p.y - 20); ctx.lineTo(p.x, p.y - 9);
    ctx.moveTo(p.x, p.y + 9); ctx.lineTo(p.x, p.y + 20);
    ctx.stroke();
    ctx.restore();
  }

  function drawSensors() {
    // lidar sweep
    ctx.save();
    ctx.translate(robot.x, robot.y);
    const g = ctx.createRadialGradient(0, 0, R, 0, 0, LIDAR_RANGE);
    g.addColorStop(0, alpha(COL.tele, 0.16));
    g.addColorStop(1, alpha(COL.tele, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, LIDAR_RANGE, lidarAng - 0.45, lidarAng);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = alpha(COL.tele, 0.55);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(lidarAng) * LIDAR_RANGE, Math.sin(lidarAng) * LIDAR_RANGE);
    ctx.stroke();

    // camera field of view
    ctx.rotate(robot.th);
    ctx.fillStyle = alpha(COL.ok, 0.07);
    ctx.strokeStyle = alpha(COL.ok, 0.4);
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(R * 0.8, 0);
    ctx.arc(R * 0.8, 0, CAM_RANGE, -0.55, 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawRobot() {
    const r = R;
    ctx.save();
    ctx.translate(robot.x, robot.y);
    ctx.rotate(robot.th);

    // shadow
    ctx.fillStyle = 'rgba(40, 30, 20, 0.16)';
    rr(-r + 3, -0.95 * r + 4, 2 * r, 1.9 * r, 0.35 * r);
    ctx.fill();

    // wheels (tread lines move with each wheel's odometry)
    [[-1, robot.dL], [1, robot.dR]].forEach(([s, d]) => {
      const wy = s * 0.86 * r - 0.17 * r;
      ctx.save();
      rr(-0.5 * r, wy, r, 0.34 * r, 0.08 * r);
      ctx.fillStyle = '#0b0f14';
      ctx.fill();
      ctx.strokeStyle = COL.steelEdge;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.clip();
      const pitch = 0.2 * r, off = ((d % pitch) + pitch) % pitch;
      ctx.strokeStyle = 'rgba(140,170,200,0.35)';
      ctx.beginPath();
      for (let x = -0.5 * r - pitch + off; x < 0.5 * r + pitch; x += pitch) {
        ctx.moveTo(x, wy);
        ctx.lineTo(x, wy + 0.34 * r);
      }
      ctx.stroke();
      ctx.restore();
    });

    // chassis
    rr(-r, -0.68 * r, 2 * r, 1.36 * r, 0.3 * r);
    const g = ctx.createLinearGradient(0, -0.68 * r, 0, 0.68 * r);
    g.addColorStop(0, COL.steelHi);
    g.addColorStop(1, COL.steel);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = COL.dark;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // PCB deck with chips
    rr(-0.72 * r, -0.48 * r, 1.12 * r, 0.96 * r, 0.08 * r);
    ctx.fillStyle = COL.pcb;
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 200, 160, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = COL.dark;
    ctx.fillRect(-0.62 * r, -0.36 * r, 0.3 * r, 0.22 * r);
    ctx.fillRect(-0.62 * r, 0.14 * r, 0.3 * r, 0.22 * r);

    // front bumper
    rr(0.7 * r, -0.6 * r, 0.3 * r, 1.2 * r, 0.12 * r);
    ctx.fillStyle = COL.accent;
    ctx.fill();

    // caster
    ctx.beginPath();
    ctx.arc(-0.86 * r, 0, 0.1 * r, 0, TAU);
    ctx.fillStyle = COL.steelEdge;
    ctx.fill();

    // camera
    ctx.fillStyle = COL.dark;
    ctx.fillRect(0.46 * r, -0.16 * r, 0.2 * r, 0.32 * r);
    ctx.beginPath();
    ctx.arc(0.62 * r, 0, 0.07 * r, 0, TAU);
    ctx.fillStyle = COL.ok;
    ctx.fill();

    // lidar puck
    ctx.beginPath();
    ctx.arc(0.02 * r, 0, 0.34 * r, 0, TAU);
    ctx.fillStyle = COL.dark;
    ctx.fill();
    ctx.strokeStyle = COL.steelEdge;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    const la = lidarAng - robot.th;
    ctx.beginPath();
    ctx.moveTo(0.02 * r, 0);
    ctx.lineTo(0.02 * r + Math.cos(la) * 0.3 * r, Math.sin(la) * 0.3 * r);
    ctx.strokeStyle = COL.tele;
    ctx.lineWidth = 2;
    ctx.stroke();

    // status LED
    ctx.beginPath();
    ctx.arc(-0.5 * r, 0.56 * r, 0.07 * r, 0, TAU);
    ctx.fillStyle = Math.sin(clock * 6) > 0 ? COL.ok : '#16402a';
    ctx.fill();

    ctx.restore();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawPoints();
    drawMarkers();
    drawTrail();
    drawPath();
    drawGoal();
    drawCursor();
    drawSensors();
    drawRobot();
  }

  // =================================================================
  // Telemetry console
  // =================================================================
  let hudT = 1;
  function updateHud(dt) {
    hudT += dt;
    if (hudT < 0.1 || !hud.mode) return;
    hudT = 0;
    const sign = v => (v < 0 ? '−' : '+');
    const m = v => ((v * MM_PER_PX) / 1000).toFixed(2);
    const rpm = v => (v * MM_PER_PX) / (TAU * 33) * 60; // 66 mm wheels
    const v = (robot.vL + robot.vR) / 2, w = (robot.vR - robot.vL) / B;
    const thDeg = -robot.th * 180 / Math.PI;

    hud.mode.textContent = reduceMotion ? 'STANDBY · STATIC' : {
      boot: 'INIT · LIDAR',
      explore: 'AUTO · EXPLORE',
      follow: 'FOLLOW · CURSOR',
      goal: goalReachedAt > 0 ? 'GOTO · REACHED' : 'GOTO · GOAL',
    }[mode];
    if (hud.pose) hud.pose.textContent = `${m(robot.x)} , ${m(H - robot.y)} m`;
    if (hud.head) hud.head.textContent = `${sign(thDeg)}${Math.abs(thDeg).toFixed(1).padStart(5, '0')}°`;
    if (hud.vel) hud.vel.textContent = `${m(Math.abs(v))} m/s  ${sign(w)}${Math.abs(w).toFixed(2)} rad/s`;
    if (hud.wl) hud.wl.textContent = `${sign(robot.vL)}${Math.abs(rpm(robot.vL)).toFixed(0).padStart(3, '0')} rpm`;
    if (hud.wr) hud.wr.textContent = `${sign(robot.vR)}${Math.abs(rpm(robot.vR)).toFixed(0).padStart(3, '0')} rpm`;
    const bar = (el, val) => {
      if (!el) return;
      const pct = clamp(Math.abs(val) / VMAX, 0, 1) * 50;
      el.style.width = pct + '%';
      el.style.left = val >= 0 ? '50%' : 50 - pct + '%';
    };
    bar(hud.barL, robot.vL);
    bar(hud.barR, robot.vR);
    const e = headingErr * 180 / Math.PI;
    if (hud.err) hud.err.textContent = `${sign(-e)}${Math.abs(e).toFixed(1)}°`;
    if (hud.aruco) hud.aruco.textContent = lastAruco;
    rssi = clamp(rssi + (Math.random() - 0.5) * 2, -92, -58);
    if (hud.rssi) hud.rssi.textContent = `${rssi.toFixed(0)} dBm`;
  }

  // =================================================================
  // Input
  // =================================================================
  function toLocal(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || reduceMotion) return;
    const p = toLocal(e);
    pointer.x = p.x; pointer.y = p.y; pointer.last = clock; pointer.inside = true;
    if (mode === 'explore' || mode === 'boot' || (mode === 'goal' && goalReachedAt > 0)) {
      mode = 'follow';
      goal = null; goalReachedAt = -1;
      setPath(null);
      lastPlanGoal = null;
    }
  });
  hero.addEventListener('pointerleave', () => { pointer.inside = false; });

  hero.addEventListener('click', e => {
    if (reduceMotion || e.target.closest('a, button')) return;
    const p = toLocal(e);
    goal = nearestFree(p.x, p.y);
    goalReachedAt = -1;
    mode = 'goal';
    planTo(goal);
  });

  // =================================================================
  // Loop
  // =================================================================
  function update(dt) {
    clock += dt;
    behaviour();
    control(dt);
    lidar(dt);
    camera();
    if (!trail.length || dist(trail[trail.length - 1], robot) > 5) trail.push({ x: robot.x, y: robot.y, t: clock });
    while (trail.length && clock - trail[0].t > 7) trail.shift();
  }

  let running = false, last = 0;
  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t;
    update(dt);
    draw();
    updateHud(dt);
    requestAnimationFrame(frame);
  }
  function start() {
    if (running || reduceMotion) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  function stop() { running = false; }

  // Still picture for reduced motion: one full lidar scan + a planned path
  function staticScene() {
    clock = 1;
    for (let a = 0; a < TAU; a += TAU / 360) {
      const t = castRay(robot.x, robot.y, a, LIDAR_RANGE);
      if (t !== null) points.push({ x: robot.x + Math.cos(a) * t, y: robot.y + Math.sin(a) * t, t: clock });
    }
    if (markers.length) { mode = 'explore'; planTo(markers[0]); }
    camera();
    draw();
    hudT = 1;
    updateHud(0);
  }

  function relayout() {
    if (!layout()) return;
    if (reduceMotion) { points = []; staticScene(); } else if (!running) draw();
  }

  if (!layout()) return;
  if (reduceMotion) staticScene(); else draw();

  if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(hero);
  else window.addEventListener('resize', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop())).observe(hero);
  } else {
    start();
  }
})();
