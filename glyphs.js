/* glyphs.js — letter shapes in UK primary-school print formation, plus the checks that mark a child's writing.
   Units: x-height = 1, y grows downward. Baseline y=0, x-height line y=-1, ascender line y=-2, descender line y=+1.
   Each glyph: w (advance width), f (handwriting family), s (strokes in the order and direction a child is taught), say (formation patter). */
(function (root) {
  'use strict';

  const arc = (cx, cy, rx, ry, a0, a1) => {
    const n = Math.max(6, Math.round(Math.abs(a1 - a0) / 12)), p = [];
    for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    return p;
  };
  const dot = (x, y) => [[x, y], [x, y + 0.02]];
  const bowl = () => arc(0.47, -0.5, 0.4, 0.5, -35, -360);        // a d g q: start at 1 o'clock, anticlockwise
  const cup = () => [[0.1, -1], [0.1, -0.42], ...arc(0.48, -0.42, 0.38, 0.42, 180, 0), [0.86, -1]]; // u y
  const arch = (x0, r) => arc(x0 + r, -0.6, r, 0.4, 180, 360);     // n m h r

  const G = {
    // curly caterpillar letters
    c: { w: 0.95, f: 'curly', s: [arc(0.5, -0.5, 0.42, 0.5, -45, -315)], say: 'Curl around.' },
    a: { w: 1.05, f: 'curly', s: [[...bowl(), [0.87, -1], [0.87, 0]]], say: 'Round, up, and down.' },
    d: { w: 1.05, f: 'curly', s: [[...bowl(), [0.87, -2], [0.87, 0]]], say: 'Round, up tall, and down.' },
    g: { w: 1.05, f: 'curly', s: [[...bowl(), [0.87, -1], [0.87, 0.55], ...arc(0.5, 0.55, 0.37, 0.4, 0, 150)]], say: 'Round, up, down, and curl under.' },
    q: { w: 1.1, f: 'curly', s: [[...bowl(), [0.87, -1], [0.87, 0.95], [1.05, 0.75]]], say: 'Round, up, down, and flick.' },
    o: { w: 1.0, f: 'curly', s: [arc(0.5, -0.5, 0.42, 0.5, -80, -440)], say: 'All the way round.' },
    e: { w: 1.0, f: 'curly', s: [[[0.1, -0.5], ...arc(0.5, -0.5, 0.42, 0.5, 0, -315)]], say: 'Across, then curl round.' },
    s: { w: 0.95, f: 'curly', s: [[...arc(0.5, -0.75, 0.33, 0.25, -30, -270), ...arc(0.5, -0.25, 0.33, 0.25, -90, 150)]], say: 'Curl round, then back the other way.' },
    f: { w: 0.85, f: 'curly', s: [[...arc(0.62, -1.65, 0.27, 0.35, -20, -180), [0.35, 0]], [[0.08, -1], [0.68, -1]]], say: 'Over the top, straight down. Then cross.' },
    // long ladder letters
    l: { w: 0.5, f: 'ladder', s: [[[0.25, -2], [0.25, 0]]], say: 'Start tall. Straight down.' },
    i: { w: 0.5, f: 'ladder', s: [[[0.25, -1], [0.25, 0]], dot(0.25, -1.45)], say: 'Down. Then a dot.' },
    t: { w: 0.9, f: 'ladder', s: [[[0.35, -1.7], [0.35, -0.3], ...arc(0.62, -0.3, 0.27, 0.3, 180, 60)], [[0.05, -1], [0.72, -1]]], say: 'Down and curl. Then cross.' },
    u: { w: 1.05, f: 'ladder', s: [[...cup(), [0.86, 0]]], say: 'Down, round, up, and down.' },
    j: { w: 0.8, f: 'ladder', s: [[[0.55, -1], [0.55, 0.55], ...arc(0.22, 0.55, 0.33, 0.4, 0, 150)], dot(0.55, -1.45)], say: 'Down, curl under. Then a dot.' },
    y: { w: 1.05, f: 'ladder', s: [[...cup(), [0.86, 0.55], ...arc(0.5, 0.55, 0.36, 0.4, 0, 150)]], say: 'Down, round, up, down, and curl under.' },
    // one-armed robot letters
    r: { w: 0.95, f: 'robot', s: [[[0.12, -1], [0.12, 0], [0.12, -0.6], ...arc(0.5, -0.6, 0.38, 0.4, 180, 310)]], say: 'Down, back up, and over a little.' },
    n: { w: 1.05, f: 'robot', s: [[[0.12, -1], [0.12, 0], [0.12, -0.6], ...arch(0.12, 0.38), [0.88, 0]]], say: 'Down, back up, over, and down.' },
    m: { w: 1.45, f: 'robot', s: [[[0.1, -1], [0.1, 0], [0.1, -0.6], ...arch(0.1, 0.3), [0.7, 0], [0.7, -0.6], ...arch(0.7, 0.3), [1.3, 0]]], say: 'Down, up and over, down, up and over, down.' },
    h: { w: 1.05, f: 'robot', s: [[[0.12, -2], [0.12, 0], [0.12, -0.6], ...arch(0.12, 0.38), [0.88, 0]]], say: 'Start tall. Down, back up, over, and down.' },
    b: { w: 1.05, f: 'robot', s: [[[0.12, -2], [0.12, 0], [0.12, -0.5], ...arc(0.52, -0.5, 0.4, 0.5, 180, 540)]], say: 'Start tall. Down, back up, and round.' },
    p: { w: 1.05, f: 'robot', s: [[[0.12, -1], [0.12, 1], [0.12, -0.5], ...arc(0.52, -0.5, 0.4, 0.5, 180, 540)]], say: 'Down below the line, back up, and round.' },
    k: { w: 0.95, f: 'robot', s: [[[0.12, -2], [0.12, 0]], [[0.8, -1], [0.12, -0.42], [0.85, 0]]], say: 'Start tall. Down. Then in and out.' },
    // zigzag letters
    v: { w: 0.96, f: 'zigzag', s: [[[0.08, -1], [0.48, 0], [0.88, -1]]], say: 'Down and up.' },
    w: { w: 1.35, f: 'zigzag', s: [[[0.05, -1], [0.36, 0], [0.67, -1], [0.98, 0], [1.29, -1]]], say: 'Down, up, down, up.' },
    x: { w: 0.95, f: 'zigzag', s: [[[0.1, -1], [0.85, 0]], [[0.85, -1], [0.1, 0]]], say: 'Slide down. Then cross it.' },
    z: { w: 0.95, f: 'zigzag', s: [[[0.1, -1], [0.85, -1], [0.1, 0], [0.85, 0]]], say: 'Across, slide back, across.' },
    // capitals: always tall, always start at the top
    A: { w: 1.3, f: 'capital', s: [[[0.65, -2], [0.08, 0]], [[0.65, -2], [1.22, 0]], [[0.3, -0.7], [1.0, -0.7]]], say: 'Slide down. Slide down. Across.' },
    B: { w: 1.25, f: 'capital', s: [[[0.14, -2], [0.14, 0]], [[0.14, -2], [0.6, -2], ...arc(0.6, -1.5, 0.42, 0.5, -90, 90), [0.14, -1], [0.66, -1], ...arc(0.66, -0.5, 0.46, 0.5, -90, 90), [0.14, 0]]], say: 'Down. Then round, and round again.' },
    C: { w: 1.4, f: 'capital', s: [arc(0.75, -1, 0.62, 1, -50, -310)], say: 'A big curl around.' },
    D: { w: 1.35, f: 'capital', s: [[[0.14, -2], [0.14, 0]], [[0.14, -2], [0.45, -2], ...arc(0.45, -1, 0.75, 1, -90, 90), [0.14, 0]]], say: 'Down. Then a big round tummy.' },
    E: { w: 1.1, f: 'capital', s: [[[0.14, -2], [0.14, 0]], [[0.14, -2], [0.95, -2]], [[0.14, -1], [0.8, -1]], [[0.14, 0], [0.95, 0]]], say: 'Down. Across, across, across.' },
    F: { w: 1.05, f: 'capital', s: [[[0.14, -2], [0.14, 0]], [[0.14, -2], [0.95, -2]], [[0.14, -1], [0.8, -1]]], say: 'Down. Across, across.' },
    G: { w: 1.5, f: 'capital', s: [[...arc(0.75, -1, 0.62, 1, -50, -360), [0.85, -1]]], say: 'A big curl, then in.' },
    H: { w: 1.25, f: 'capital', s: [[[0.14, -2], [0.14, 0]], [[1.1, -2], [1.1, 0]], [[0.14, -1], [1.1, -1]]], say: 'Down. Down. Across.' },
    I: { w: 0.6, f: 'capital', s: [[[0.3, -2], [0.3, 0]]], say: 'Straight down.' },
    J: { w: 1.0, f: 'capital', s: [[[0.8, -2], [0.8, -0.45], ...arc(0.45, -0.45, 0.35, 0.45, 0, 180)]], say: 'Down and curl.' },
    K: { w: 1.2, f: 'capital', s: [[[0.14, -2], [0.14, 0]], [[1.05, -2], [0.14, -0.85], [1.1, 0]]], say: 'Down. Then in and out.' },
    L: { w: 1.05, f: 'capital', s: [[[0.14, -2], [0.14, 0], [0.95, 0]]], say: 'Down and across.' },
    M: { w: 1.5, f: 'capital', s: [[[0.14, -2], [0.14, 0]], [[0.14, -2], [0.75, -0.6], [1.36, -2], [1.36, 0]]], say: 'Down. Then slide, up, and down.' },
    N: { w: 1.25, f: 'capital', s: [[[0.14, -2], [0.14, 0]], [[0.14, -2], [1.1, 0], [1.1, -2]]], say: 'Down. Then slide down and up.' },
    O: { w: 1.6, f: 'capital', s: [arc(0.8, -1, 0.68, 1, -80, -440)], say: 'A big circle, all the way round.' },
    P: { w: 1.2, f: 'capital', s: [[[0.14, -2], [0.14, 0]], [[0.14, -2], [0.6, -2], ...arc(0.6, -1.45, 0.45, 0.55, -90, 90), [0.14, -0.9]]], say: 'Down. Then round at the top.' },
    Q: { w: 1.6, f: 'capital', s: [arc(0.8, -1, 0.68, 1, -80, -440), [[0.95, -0.5], [1.5, 0.1]]], say: 'A big circle. Then a little tail.' },
    R: { w: 1.25, f: 'capital', s: [[[0.14, -2], [0.14, 0]], [[0.14, -2], [0.6, -2], ...arc(0.6, -1.45, 0.45, 0.55, -90, 90), [0.3, -0.9], [1.1, 0]]], say: 'Down. Round at the top, then kick.' },
    S: { w: 1.3, f: 'capital', s: [[...arc(0.65, -1.5, 0.47, 0.5, -30, -270), ...arc(0.65, -0.5, 0.47, 0.5, -90, 150)]], say: 'A big curl round, then back.' },
    T: { w: 1.3, f: 'capital', s: [[[0.65, -2], [0.65, 0]], [[0.05, -2], [1.25, -2]]], say: 'Down. Then across the top.' },
    U: { w: 1.3, f: 'capital', s: [[[0.14, -2], [0.14, -0.6], ...arc(0.64, -0.6, 0.5, 0.6, 180, 0), [1.14, -2]]], say: 'Down, round, and up.' },
    V: { w: 1.3, f: 'capital', s: [[[0.05, -2], [0.65, 0], [1.25, -2]]], say: 'Slide down, slide up.' },
    W: { w: 1.7, f: 'capital', s: [[[0.05, -2], [0.45, 0], [0.85, -1.4], [1.25, 0], [1.65, -2]]], say: 'Down, up, down, up.' },
    X: { w: 1.25, f: 'capital', s: [[[0.1, -2], [1.15, 0]], [[1.15, -2], [0.1, 0]]], say: 'Slide down. Then cross it.' },
    Y: { w: 1.3, f: 'capital', s: [[[0.05, -2], [0.65, -1]], [[1.25, -2], [0.65, -1], [0.65, 0]]], say: 'A little slide. Then slide and straight down.' },
    Z: { w: 1.25, f: 'capital', s: [[[0.1, -2], [1.15, -2], [0.1, 0], [1.15, 0]]], say: 'Across, slide back, across.' },
    // punctuation
    '.': { w: 0.5, f: 'mark', s: [dot(0.25, -0.06)], say: 'A full stop sits on the line.' },
    ',': { w: 0.5, f: 'mark', s: [[[0.28, -0.08], [0.18, 0.25]]], say: 'A comma hangs under the line.' },
    '!': { w: 0.5, f: 'mark', s: [[[0.25, -2], [0.25, -0.5]], dot(0.25, -0.06)], say: 'Straight down. Then a dot.' },
    '?': { w: 0.95, f: 'mark', s: [[...arc(0.45, -1.55, 0.36, 0.42, -170, 60), [0.45, -0.85], [0.45, -0.5]], dot(0.45, -0.06)], say: 'Curl round, straight down. Then a dot.' },
    "'": { w: 0.4, f: 'mark', s: [[[0.22, -2], [0.16, -1.6]]], say: 'A little flick up high.' },
    // numbers: all tall, all start at the top
    '0': { w: 1.1, f: 'digit', s: [arc(0.55, -1, 0.43, 1, -80, -440)], say: 'Round and round, back to the top.' },
    '1': { w: 0.7, f: 'digit', s: [[[0.35, -2], [0.35, 0]]], say: 'Start at the top. Straight down.' },
    '2': { w: 1.1, f: 'digit', s: [[...arc(0.52, -1.48, 0.4, 0.52, -165, 35), [0.1, 0], [1.0, 0]]], say: 'Round the top, slide down, and across.' },
    '3': { w: 1.1, f: 'digit', s: [[...arc(0.48, -1.5, 0.38, 0.5, -150, 90), ...arc(0.48, -0.5, 0.44, 0.5, -90, 150)]], say: 'Round, and round again.' },
    '4': { w: 1.15, f: 'digit', s: [[[0.62, -2], [0.08, -0.62], [1.05, -0.62]], [[0.74, -1.3], [0.74, 0]]], say: 'Down and across. Then straight down.' },
    '5': { w: 1.1, f: 'digit', s: [[[0.3, -2], [0.24, -1.1], ...arc(0.5, -0.6, 0.44, 0.6, -125, 150)], [[0.3, -2], [0.98, -2]]], say: 'Down, and round. Then put on its hat.' },
    '6': { w: 1.1, f: 'digit', s: [[[0.85, -1.95], [0.5, -1.6], [0.25, -1.1], ...arc(0.55, -0.6, 0.42, 0.6, 180, -180)]], say: 'Curve down, then curl round at the bottom.' },
    '7': { w: 1.1, f: 'digit', s: [[[0.1, -2], [1.0, -2], [0.42, 0]]], say: 'Across the top, then slide down.' },
    '8': { w: 1.1, f: 'digit', s: [[...arc(0.55, -1.5, 0.36, 0.5, -30, -270), ...arc(0.55, -0.5, 0.42, 0.5, -90, 270), ...arc(0.55, -1.5, 0.36, 0.5, 90, -30)]], say: 'Make an S, then go back up.' },
    '9': { w: 1.1, f: 'digit', s: [[...arc(0.5, -1.45, 0.4, 0.55, -35, -360), [0.9, -1.9], [0.9, 0]]], say: 'Round at the top, then straight down.' },
    // signs: shown in sums, never marked
    '+': { w: 1.0, f: 'sign', s: [[[0.1, -1], [0.9, -1]], [[0.5, -1.4], [0.5, -0.6]]], say: 'Add.' },
    '-': { w: 1.0, f: 'sign', s: [[[0.1, -1], [0.9, -1]]], say: 'Take away.' },
    '×': { w: 1.0, f: 'sign', s: [[[0.16, -1.34], [0.84, -0.66]], [[0.84, -1.34], [0.16, -0.66]]], say: 'Times.' },
    '÷': { w: 1.0, f: 'sign', s: [[[0.1, -1], [0.9, -1]], dot(0.5, -1.42), dot(0.5, -0.6)], say: 'Divided by.' },
    '=': { w: 1.0, f: 'sign', s: [[[0.1, -1.2], [0.9, -1.2]], [[0.1, -0.8], [0.9, -0.8]]], say: 'Equals.' }
  };
  /* Other ways children are taught to write a number. Any of them counts. */
  const ALT = {
    '1': [[[[0.1, -1.55], [0.45, -2], [0.45, 0]]]],
    '4': [[[[0.7, -2], [0.08, -0.62], [1.05, -0.62]], [[0.7, -2], [0.7, 0]]]],
    '7': [[[[0.1, -2], [1.0, -2], [0.42, 0]], [[0.3, -1], [0.9, -1]]]],
    '9': [[[...arc(0.5, -1.45, 0.4, 0.55, -35, -360), [0.9, -1.9], [0.9, -0.5], ...arc(0.5, -0.5, 0.4, 0.5, 0, 140)]]]
  };

  const FAMILY = {
    curly: { name: 'Curly caterpillar letter', he: 'אות "זחל מסתלסל" – מתחילים כמו c' },
    ladder: { name: 'Long ladder letter', he: 'אות "סולם" – קו ישר למטה' },
    robot: { name: 'One-armed robot letter', he: 'אות "רובוט" – למטה, חזרה למעלה וקשת' },
    zigzag: { name: 'Zigzag letter', he: 'אות "זיגזג" – קווים אלכסוניים' },
    capital: { name: 'Capital letter', he: 'אות גדולה – תמיד גבוהה, מתחילים מלמעלה' },
    mark: { name: 'Punctuation', he: 'סימן פיסוק' },
    digit: { name: 'Number', he: 'ספרה – תמיד גבוהה, מתחילים מלמעלה' },
    sign: { name: 'Sign', he: 'סימן חשבון' }
  };
  const LOWER = 'abcdefghijklmnopqrstuvwxyz', UPPER = LOWER.toUpperCase(), DIGITS = '0123456789';
  const TALL = 'bdfhklt', TAIL = 'gjpqy';

  /* ---------- geometry ---------- */
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const plen = s => { let L = 0; for (let i = 1; i < s.length; i++) L += dist(s[i - 1], s[i]); return L; };
  function resample(s, n) {
    const L = plen(s);
    if (n <= 1 || L < 1e-6) return Array.from({ length: Math.max(1, n) }, () => [s[0][0], s[0][1]]);
    const step = L / (n - 1), out = [[s[0][0], s[0][1]]];
    let acc = 0, prev = s[0];
    for (let i = 1; i < s.length; i++) {
      let cur = s[i], d = dist(prev, cur);
      while (d > 0 && acc + d >= step - 1e-9 && out.length < n) {
        const t = (step - acc) / d, q = [prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t];
        out.push(q); prev = q; d = dist(prev, cur); acc = 0;
      }
      acc += d; prev = cur;
    }
    while (out.length < n) out.push([s[s.length - 1][0], s[s.length - 1][1]]);
    return out;
  }
  function bbox(strokes) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const s of strokes) for (const p of s) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
  }

  /* ---------- point-cloud matcher (order- and direction-free, so a child's own stroke order still reads) ---------- */
  const N = 32;
  function cloud(strokes) {
    strokes = strokes.filter(s => s.length);
    if (!strokes.length) return null;
    const lens = strokes.map(plen), total = lens.reduce((a, b) => a + b, 0) || 1;
    let counts = lens.map(l => Math.max(3, Math.round(N * l / total)));
    let sum = counts.reduce((a, b) => a + b, 0), big = lens.indexOf(Math.max(...lens));
    counts[big] = Math.max(3, counts[big] + (N - sum));
    let pts = [];
    strokes.forEach((s, i) => { pts = pts.concat(resample(s, counts[i])); });
    while (pts.length > N) pts.pop();
    while (pts.length < N) pts.push(pts[pts.length - 1].slice());
    const b = bbox([pts]), sc = 1 / Math.max(b.w, b.h, 1e-6);
    let cx = 0, cy = 0; pts.forEach(p => { cx += p[0]; cy += p[1]; }); cx /= N; cy /= N;
    return pts.map(p => [(p[0] - cx) * sc, (p[1] - cy) * sc]);
  }
  function cloudDist(a, b, start) {
    const n = a.length, used = new Uint8Array(n); let sum = 0, i = start;
    do {
      let min = Infinity, idx = -1;
      for (let j = 0; j < n; j++) if (!used[j]) { const d = dist(a[i], b[j]); if (d < min) { min = d; idx = j; } }
      used[idx] = 1; sum += (1 - ((i - start + n) % n) / n) * min; i = (i + 1) % n;
    } while (i !== start);
    return sum;
  }
  function match(a, b) {
    let best = Infinity; const step = Math.floor(Math.sqrt(a.length));
    for (let i = 0; i < a.length; i += step) best = Math.min(best, cloudDist(a, b, i), cloudDist(b, a, i));
    return best;
  }
  const TEMPLATE = {};
  for (const ch in G) TEMPLATE[ch] = [cloud(G[ch].s)].concat((ALT[ch] || []).map(cloud));
  const nearest = (c, ch) => Math.min(...TEMPLATE[ch].map(t => match(c, t)));

  /* Rank a drawing against one alphabet. Returns [{ch,d}] nearest first. */
  function rank(strokes, alphabet) {
    const c = cloud(strokes); if (!c) return [];
    return [...alphabet].map(ch => ({ ch, d: nearest(c, ch) })).sort((x, y) => x.d - y.d);
  }

  const LIMIT = 3.0;   // above this the drawing is not that letter, whatever the ranking says
  const NEAR = 1.2;    // a runner-up still counts when it is this close to the best match

  /* Mark one written character.
     strokes: [[[x,y],...],...] in glyph units relative to the cell (x from the glyph's left edge, y from the baseline).
     Returns {ok, issue, tips[], d, best}. issue: empty | shape | reversed | case | tall | short | tail. */
  function verify(strokes, ch) {
    strokes = strokes.filter(s => s.length);
    if (!strokes.length) return { ok: false, issue: 'empty', tips: [] };
    const b = bbox(strokes), tips = [];
    const g = G[ch];
    if (!g) return { ok: true, tips };
    if (g.f === 'mark') {
      if (ch === '.') return (b.h < 0.6 && b.w < 0.7 && b.y1 > -0.7) ? { ok: true, tips } : { ok: false, issue: 'shape', tips };
      if (ch === ',') return (b.h < 0.9 && b.y1 > -0.5) ? { ok: true, tips } : { ok: false, issue: 'shape', tips };
      if (ch === "'") return (b.h < 0.9 && b.y1 < -0.6) ? { ok: true, tips } : { ok: false, issue: 'shape', tips };
      return b.h > 1.1 ? { ok: true, tips } : { ok: false, issue: 'shape', tips };   // ? and !
    }
    if (g.f === 'sign') return { ok: true, tips };
    const digit = g.f === 'digit', upper = digit || UPPER.includes(ch), alphabet = digit ? DIGITS : upper ? UPPER : LOWER;
    const r = rank(strokes, alphabet), pos = r.findIndex(x => x.ch === ch), d = r[pos].d;
    const res = { d, best: r[0].ch, tips };
    let shapeOK = d <= LIMIT && (pos === 0 || (pos === 1 && d <= r[0].d * NEAR));
    // i and j need their dot; l must not have one — the cloud alone cannot tell
    if (shapeOK && (ch === 'i' || ch === 'j') && strokes.length < 2) tips.push('dot');
    if (!shapeOK) {
      const mirrored = strokes.map(s => s.map(p => [-p[0], p[1]]));
      const md = nearest(cloud(mirrored), ch);
      const flips = 'bdpqsczjegaknrfhy2345679'.includes(ch.toLowerCase());
      res.issue = (flips && md < d * 0.75 && md <= r[0].d * NEAR) ? 'reversed' : 'shape';
      res.ok = false; return res;
    }
    // size and place on the lines
    const main = strokes.length > 1 && (ch === 'i' || ch === 'j') ? [strokes.reduce((a, s) => plen(s) > plen(a) ? s : a)] : strokes;
    const mb = bbox(main);
    if (upper) {
      if (mb.h < 1.3 && 'COSVWXZUKPJY'.includes(ch)) { res.ok = false; res.issue = 'case'; return res; }
      if (mb.h < 1.3) tips.push('tall');
    } else if (TALL.includes(ch)) {
      if (mb.y0 > -1.3) { if (ch === 'd' || ch === 'h') { res.ok = false; res.issue = 'tall'; return res; } tips.push('tall'); }
    } else {
      const top = TAIL.includes(ch) ? -1.7 : -1.6;
      if (mb.y0 < top) { if (ch === 'a' || ch === 'n' || 'cosvwxzu'.includes(ch) && mb.h > 1.75) { res.ok = false; res.issue = 'short'; return res; } tips.push('short'); }
    }
    if (TAIL.includes(ch)) {
      if (mb.y1 < 0.22) { if ('gqy'.includes(ch)) { res.ok = false; res.issue = 'tail'; return res; } tips.push('tail'); }
    } else if (Math.abs(mb.y1) > 0.4) tips.push('line');
    res.ok = true; return res;
  }

  /* Tracing: points along the model, for coverage checks and the dotted guide. */
  function samples(ch, step) {
    const out = [];
    (G[ch] ? G[ch].s : []).forEach((s, si) => {
      const n = Math.max(2, Math.round(plen(s) / (step || 0.08)) + 1);
      resample(s, n).forEach((p, i) => out.push({ x: p[0], y: p[1], s: si, first: i === 0 }));
    });
    return out;
  }
  /* strokes in glyph units; tol in units. */
  function traceCheck(strokes, ch, tol) {
    const sm = samples(ch, 0.07), ink = [];
    strokes.forEach(s => { const n = Math.max(2, Math.round(plen(s) / 0.05) + 1); resample(s, n).forEach(p => ink.push(p)); });
    if (!ink.length) return { coverage: 0, stray: 0, startOK: false, ok: false };
    let cov = 0; for (const q of sm) { for (const p of ink) if (Math.hypot(p[0] - q.x, p[1] - q.y) <= tol) { cov++; break; } }
    let stray = 0; for (const p of ink) { let near = false; for (const q of sm) if (Math.hypot(p[0] - q.x, p[1] - q.y) <= tol * 1.6) { near = true; break; } if (!near) stray++; }
    const first = strokes[0][0], st = G[ch].s[0][0];
    const startOK = Math.hypot(first[0] - st[0], first[1] - st[1]) <= Math.max(0.45, tol * 2);
    const coverage = cov / sm.length, strayF = stray / ink.length;
    return { coverage, stray: strayF, startOK, ok: coverage >= 0.8 && strayF <= 0.28 && startOK };
  }

  /* Lay text out in a row for model writing. Returns {w, items:[{ch,x,w}]} in units. */
  function layout(text, gap) {
    gap = gap == null ? 0.16 : gap; let x = 0; const items = [];
    for (const ch of text) {
      if (ch === ' ') { x += 0.62; continue; }
      const g = G[ch]; if (!g) { x += 0.5; continue; }
      items.push({ ch, x, w: g.w }); x += g.w + gap;
    }
    return { w: Math.max(0, x - gap), items };
  }
  /* SVG path data for a glyph placed at (ox, oy) with x-height k pixels. */
  function pathD(ch, ox, oy, k) {
    return G[ch].s.map(s => 'M' + s.map(p => (ox + p[0] * k).toFixed(1) + ' ' + (oy + p[1] * k).toFixed(1)).join('L')).join('');
  }

  const api = { G, FAMILY, LOWER, UPPER, DIGITS, TALL, TAIL, arc, plen, resample, bbox, cloud, match, rank, verify, samples, traceCheck, layout, pathD, LIMIT, NEAR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Glyphs = api;
})(typeof window !== 'undefined' ? window : globalThis);
