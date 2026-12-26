/* maths.js — number work from Year 1 towards Year 2, the way English primary schools teach it:
   something to see first (number line, ten frame, tens and ones, equal groups), then the written sum.
   Holds the skills in teaching order, the question makers, the lesson plan, and the animated explanations.
   An explanation is a list of steps {say, draw(stage)}: the same code explains any numbers, so every sum has its own film. */
(function (root) {
  'use strict';

  const int = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
  const upTo = n => Array.from({ length: n }, (_, i) => i + 1);
  const list = a => a.join(', ') + '.';
  const tens = n => n === 1 ? '1 ten' : n + ' tens';
  const ones = n => n === 1 ? '1 one' : n + ' ones';

  /* ---------- the films ---------- */
  function hops(from, n, dir, steps, lead) {
    for (let i = 1; i <= n; i++) {
      const a = from + dir * (i - 1), b = from + dir * i;
      steps.push({ say: (i === 1 ? lead + ' ' : '') + b + '.', draw: s => s.hop(a, b, dir > 0 ? '+1' : '−1') });
    }
  }
  const SCENE = {
    add10(q) {
      const { a, b, ans } = q, steps = [];
      steps.push({ say: `${a} add ${b}. Let's count on along the number line.`, draw: s => { s.eq(`${a} + ${b} = ?`); s.line(0, 10); } });
      steps.push({ say: `Start at ${a}. Put ${a} in your head.`, draw: s => { s.spot(a); s.ring(a); } });
      hops(a, b, 1, steps, `Now count on ${b}.`);
      steps.push({ say: `We landed on ${ans}. So ${a} add ${b} equals ${ans}.`, draw: s => { s.ring(ans); s.eq(`${a} + ${b} = ${ans}`); } });
      return steps;
    },
    bonds10(q) {
      const { a, ans } = q;
      return [
        { say: `${a} add what makes 10? Let's use a ten frame.`, draw: s => { s.eq(`${a} + ? = 10`); s.dots('f', 0, { x: 320, y: 190, pitch: 76, r: 28, frame: true }); } },
        { say: `Here are ${a} red counters.`, draw: s => s.add('f', a, 'c-red') },
        { say: `Fill the empty boxes with yellow counters. ${list(upTo(ans))}`, draw: s => s.add('f', ans, 'c-sun') },
        { say: `${ans} more makes 10. So ${a} add ${ans} equals 10.`, draw: s => s.eq(`${a} + ${ans} = 10`) },
        { say: `${a} and ${ans} are number bonds to 10.`, draw: s => s.text('note', 500, 440, `${a} and ${ans} make 10`) }
      ];
    },
    sub10(q) {
      const { a, b, ans } = q, steps = [];
      steps.push({ say: `${a} take away ${b}. Let's count back along the number line.`, draw: s => { s.eq(`${a} − ${b} = ?`); s.line(0, 10); } });
      steps.push({ say: `Start at ${a}.`, draw: s => { s.spot(a); s.ring(a); } });
      hops(a, b, -1, steps, `Now count back ${b}.`);
      steps.push({ say: `We landed on ${ans}. So ${a} take away ${b} equals ${ans}.`, draw: s => { s.ring(ans); s.eq(`${a} − ${b} = ${ans}`); } });
      return steps;
    },
    take(q) {
      const { a, b, ans } = q;
      return [
        { say: `${a} take away ${b}. Let's use counters.`, draw: s => s.eq(`${a} − ${b} = ?`) },
        { say: `Here are ${a} counters.`, draw: s => s.dots('c', a, { x: 320, y: 190, pitch: 76, r: 28, cls: 'c-sky' }) },
        { say: `Take away ${b}. Cross them out. ${list(upTo(b))}`, draw: s => s.cross('c', b) },
        { say: `Count what is left. ${list(upTo(ans))}`, draw: s => s.glow('c') },
        { say: `${ans} are left. So ${a} take away ${b} equals ${ans}.`, draw: s => s.eq(`${a} − ${b} = ${ans}`) }
      ];
    },
    add20(q) {
      const { a, b, ans } = q, k = 10 - a, r = b - k;
      return [
        { say: `${a} add ${b}. This one goes past 10, so let's make 10 first.`, draw: s => { s.eq(`${a} + ${b} = ?`); s.line(0, 20); } },
        { say: `Start at ${a}.`, draw: s => { s.spot(a); s.ring(a); } },
        { say: `${a} needs ${k} more to make 10. So split ${b} into ${k} and ${r}.`, draw: s => s.text('split', 500, 150, `${b}  is  ${k}  and  ${r}`) },
        { say: `Add ${k}. That makes 10.`, draw: s => { s.hop(a, 10, '+' + k); s.ring(10); } },
        { say: `Now add the ${r} that is left. 10 add ${r} is ${ans}.`, draw: s => s.hop(10, ans, '+' + r) },
        { say: `So ${a} add ${b} equals ${ans}.`, draw: s => { s.ring(ans); s.eq(`${a} + ${b} = ${ans}`); } }
      ];
    },
    sub20(q) {
      const { a, b, ans } = q, k = a - 10, r = b - k;
      return [
        { say: `${a} take away ${b}. This one goes back past 10, so let's stop at 10 on the way.`, draw: s => { s.eq(`${a} − ${b} = ?`); s.line(0, 20); } },
        { say: `Start at ${a}.`, draw: s => { s.spot(a); s.ring(a); } },
        { say: `${a} is ${k} more than 10. So split ${b} into ${k} and ${r}.`, draw: s => s.text('split', 500, 150, `${b}  is  ${k}  and  ${r}`) },
        { say: `Take away ${k}. That gets us back to 10.`, draw: s => { s.hop(a, 10, '−' + k); s.ring(10); } },
        { say: `Now take away the ${r} that is left. 10 take away ${r} is ${ans}.`, draw: s => s.hop(10, ans, '−' + r) },
        { say: `So ${a} take away ${b} equals ${ans}.`, draw: s => { s.ring(ans); s.eq(`${a} − ${b} = ${ans}`); } }
      ];
    },
    double(q) {
      const { a, ans } = q, big = a > 5, o = { x: big ? 150 : 320, pitch: big ? 72 : 76, r: big ? 26 : 28, cols: big ? 10 : 5 };
      return [
        { say: `Double ${a}. Double means the same number, two times. ${a} add ${a}.`, draw: s => s.eq(`${a} + ${a} = ?`) },
        { say: `Here are ${a}.`, draw: s => s.dots('top', a, Object.assign({ y: 180, cls: 'c-red' }, o)) },
        { say: `And here are ${a} more.`, draw: s => s.dots('bot', a, Object.assign({ y: 300, cls: 'c-sky' }, o)) },
        { say: `Altogether that makes ${ans}.`, draw: s => { s.glow('top'); s.glow('bot'); } },
        { say: `So double ${a} is ${ans}. ${a} add ${a} equals ${ans}.`, draw: s => s.eq(`${a} + ${a} = ${ans}`) }
      ];
    },
    place(q) {
      const { a, b, ans } = q, t = a / 10;
      return [
        { say: `${a} add ${b}. Let's think in tens and ones.`, draw: s => s.eq(`${a} + ${b} = ?`) },
        { say: `${a} is ${tens(t)}. Count in tens. ${list(upTo(t).map(x => x * 10))}`, draw: s => { s.rods('n', t, 0, 110, 150, { h: 240 }); s.text('lt', 110 + t * 21, 440, tens(t)); } },
        { say: `And here are ${ones(b)}.`, draw: s => { s.rods('m', 0, b, 660, 150, { h: 240, cls: 'c-sky' }); s.text('lo', 700, 440, ones(b)); } },
        { say: `${tens(t)} and ${ones(b)} make ${ans}.`, draw: s => s.eq(`${a} + ${b} = ${ans}`) },
        { say: `In ${ans}, the ${t} stands for ${tens(t)}, and the ${b} stands for ${ones(b)}.`, draw: s => { s.glow('nT'); s.glow('mO'); } }
      ];
    },
    add2(q) {
      const { a, b, ans } = q, at = Math.floor(a / 10), ao = a % 10, bt = Math.floor(b / 10), bo = b % 10;
      return [
        { say: `${a} add ${b}. Write the numbers one under the other. Tens under tens, ones under ones.`, draw: s => { s.eq(`${a} + ${b} = ?`); s.column(a, b, '+'); } },
        { say: `${a} is ${tens(at)} and ${ones(ao)}.`, draw: s => s.rods('a', at, ao, 110, 140, { h: 130 }) },
        { say: `${b} is ${tens(bt)} and ${ones(bo)}.`, draw: s => s.rods('b', bt, bo, 110, 310, { h: 130, cls: 'c-sky' }) },
        { say: `Add the ones first. ${ao} add ${bo} is ${ao + bo}.`, draw: s => { s.glow('aO'); s.glow('bO'); s.colAns(0, ao + bo); } },
        { say: `Now add the tens. ${tens(at)} add ${tens(bt)} is ${tens(at + bt)}.`, draw: s => { s.glow('aT'); s.glow('bT'); s.colAns(1, at + bt); } },
        { say: `${tens(at + bt)} and ${ones(ao + bo)} make ${ans}. So ${a} add ${b} equals ${ans}.`, draw: s => s.eq(`${a} + ${b} = ${ans}`) }
      ];
    },
    sub2(q) {
      const { a, b, ans } = q, at = Math.floor(a / 10), ao = a % 10, bt = Math.floor(b / 10), bo = b % 10;
      return [
        { say: `${a} take away ${b}. Write the numbers one under the other. Tens under tens, ones under ones.`, draw: s => { s.eq(`${a} − ${b} = ?`); s.column(a, b, '−'); } },
        { say: `${a} is ${tens(at)} and ${ones(ao)}.`, draw: s => s.rods('a', at, ao, 130, 170, { h: 220 }) },
        { say: `Take away the ones first. ${ao} take away ${bo} is ${ao - bo}.`, draw: s => { s.cross('aO', bo); s.colAns(0, ao - bo); } },
        { say: `Now take away the tens. ${tens(at)} take away ${tens(bt)} is ${tens(at - bt)}.`, draw: s => { s.cross('aT', bt); s.colAns(1, at - bt); } },
        { say: `${tens(at - bt)} and ${ones(ao - bo)} are left. So ${a} take away ${b} equals ${ans}.`, draw: s => s.eq(`${a} − ${b} = ${ans}`) }
      ];
    },
    times(q) {
      const { a, b, ans } = q, steps = [];
      steps.push({ say: `${a} times ${b}. That means ${a} lots of ${b}.`, draw: s => { s.eq(`${a} × ${b} = ?`); s.boxes('g', a, b); } });
      for (let i = 1; i <= a; i++) steps.push({ say: (i === 1 ? `Count in ${b}s. ` : '') + (b * i) + '.', draw: s => { s.fill('g', i - 1, b, 'c-red'); s.tag('g', i - 1, String(b * i)); } });
      steps.push({ say: `${a} lots of ${b} is ${ans}. So ${a} times ${b} equals ${ans}.`, draw: s => s.eq(`${a} × ${b} = ${ans}`) });
      return steps;
    },
    share(q) {
      const { a, b, ans } = q, steps = [];
      steps.push({ say: `${a} shared between ${b}. Let's share them out fairly.`, draw: s => s.eq(`${a} ÷ ${b} = ?`) });
      steps.push({ say: `Here are ${a} counters.`, draw: s => s.dots('pile', a, { x: 500 - Math.min(a, 10) * 21 + 21, y: 150, pitch: 42, r: 15, cols: 10, cls: 'c-sun' }) });
      steps.push({ say: `And here are ${b} plates.`, draw: s => s.boxes('p', b, ans, { y: 270, show: true }) });
      for (let i = 1; i <= ans; i++) steps.push({ say: i === 1 ? 'One for each plate.' : i === 2 ? 'One more each.' : i === ans ? 'And the last ones.' : 'And one more each.', draw: s => { s.cross('pile', b, { plain: true, from: 'start' }); for (let p = 0; p < b; p++) s.fill('p', p, 1, 'c-sun'); } });
      steps.push({ say: `Every plate has ${ans}. So ${a} divided by ${b} equals ${ans}.`, draw: s => { for (let p = 0; p < b; p++) s.tag('p', p, String(ans)); s.eq(`${a} ÷ ${b} = ${ans}`); } });
      return steps;
    }
  };

  /* ---------- skills, in teaching order ---------- */
  const mk = (a, sign, b, ans, ask, eq) => ({ a, b, ans, ask, eq: eq || `${a}${sign}${b}=?` });
  const SKILLS = [
    { id: 'add10', title: 'Adding: count on', he: 'חיבור עד 10 – סופרים קדימה על ציר המספרים', demo: '5+3',
      make(r) { const b = int(r, 1, 3), a = int(r, Math.max(2, b), 10 - b); return mk(a, '+', b, a + b, `What is ${a} add ${b}?`); } },
    { id: 'bonds10', title: 'Number bonds to 10', he: 'צמדים ל-10 – כמה חסר כדי להגיע ל-10', demo: '7+3',
      make(r) { const a = int(r, 1, 9); return mk(a, '+', 10 - a, 10 - a, `${a} add what makes 10?`, `${a}+?=10`); } },
    { id: 'sub10', title: 'Taking away: count back', he: 'חיסור עד 10 – סופרים אחורה על ציר המספרים', demo: '9-2',
      make(r) { const b = int(r, 1, 3), a = int(r, b + 2, 10); return mk(a, '-', b, a - b, `What is ${a} take away ${b}?`); } },
    { id: 'take', title: 'Taking away with counters', he: 'חיסור עד 10 – מוחקים ונשאר', demo: '8-5',
      make(r) { const a = int(r, 5, 10), b = int(r, 2, a - 1); return mk(a, '-', b, a - b, `What is ${a} take away ${b}?`); } },
    { id: 'add20', title: 'Adding past 10', he: 'חיבור עד 20 – משלימים קודם ל-10', demo: '8+5',
      make(r) { const a = int(r, 6, 9), b = int(r, 11 - a, 9); return mk(a, '+', b, a + b, `What is ${a} add ${b}?`); } },
    { id: 'sub20', title: 'Taking away past 10', he: 'חיסור עד 20 – חוזרים קודם ל-10', demo: '13-5',
      make(r) { const a = int(r, 11, 17), b = int(r, a - 9, 9); return mk(a, '-', b, a - b, `What is ${a} take away ${b}?`); } },
    { id: 'double', title: 'Doubles', he: 'כפולות – אותו מספר פעמיים', demo: '6+6',
      make(r) { const a = int(r, 1, 10); return mk(a, '+', a, 2 * a, `What is double ${a}?`); } },
    { id: 'place', title: 'Tens and ones', he: 'עשרות ואחדות', demo: '30+4',
      make(r) { const a = 10 * int(r, 1, 9), b = int(r, 1, 9); return mk(a, '+', b, a + b, `What is ${a} add ${b}?`); } },
    { id: 'add2', title: 'Adding bigger numbers', he: 'חיבור מספרים דו-ספרתיים – אחדות ואז עשרות', demo: '23+14',
      make(r) { const at = int(r, 1, 6), bt = int(r, 1, 9 - at), ao = int(r, 1, 8), bo = int(r, 1, 9 - ao); return mk(at * 10 + ao, '+', bt * 10 + bo, (at + bt) * 10 + ao + bo, `What is ${at * 10 + ao} add ${bt * 10 + bo}?`); } },
    { id: 'sub2', title: 'Taking away bigger numbers', he: 'חיסור מספרים דו-ספרתיים – אחדות ואז עשרות', demo: '47-23',
      make(r) { const at = int(r, 2, 9), bt = int(r, 1, at - 1), ao = int(r, 1, 9), bo = int(r, 1, ao); return mk(at * 10 + ao, '-', bt * 10 + bo, (at - bt) * 10 + ao - bo, `What is ${at * 10 + ao} take away ${bt * 10 + bo}?`); } },
    { id: 'times', title: 'Times: equal groups', he: 'כפל – קבוצות שוות, סופרים בדילוגים של 2, 5, 10', demo: '3×2',
      make(r) { const b = [2, 5, 10][int(r, 0, 2)], a = int(r, 2, 6); return mk(a, '×', b, a * b, `What is ${a} times ${b}?`); } },
    { id: 'share', title: 'Dividing: sharing', he: 'חילוק – מחלקים שווה בשווה', demo: '8÷2',
      make(r) { const b = int(r, 2, 5), ans = int(r, 2, Math.min(6, Math.floor(20 / b))); return mk(b * ans, '÷', b, ans, `What is ${b * ans} shared between ${b}?`); } }
  ];
  const byId = {}; SKILLS.forEach((s, i) => { s.i = i; byId[s.id] = s; });
  const scene = (id, q) => SCENE[id](q);
  /* The sum as it is spoken and as it sits on the page once answered. */
  const full = q => q.eq.replace('?', String(q.ans));
  /* Boxes for the writing pad: the sum is printed, the answer is hers to write. */
  const cells = q => [].concat(...[...q.eq].map(ch => ch === '?' ? [...String(q.ans)].map(d => ({ ch: d })) : [{ ch, given: true }]));

  /* ---------- progress and today's maths lesson ---------- */
  const DIGIT_ORDER = '1740698235';                  // straight ones first, then the curly ones
  const box = (S, key) => (S.items[key] || [0])[0];
  const NEED = 12;                                   // sums of one kind before moving on, with the last few right
  const mu = S => Math.max(0, Math.min(SKILLS.length - 1, S.mu || 0));
  function progress(S, i) {
    const it = S.items['m_' + SKILLS[i].id] || [0, 0, 0, 0];
    return { n: it[1], box: it[0], pct: Math.min(1, (Math.min(it[1], NEED) / NEED + Math.min(it[0], 4) / 4) / 2), done: it[1] >= NEED && it[0] >= 4 };
  }
  function advance(S) {
    if (mu(S) < SKILLS.length - 1 && progress(S, mu(S)).done) { S.mu = mu(S) + 1; return true; }
    return false;
  }
  const roadPct = S => Math.min(1, (mu(S) + progress(S, mu(S)).pct) / SKILLS.length);
  function questions(sk, n, rnd, seen) {
    const out = []; seen = seen || new Set();
    for (let tries = 0; out.length < n && tries < 60; tries++) {
      const q = sk.make(rnd); if (seen.has(q.eq)) continue;
      seen.add(q.eq); out.push({ k: 'math', skill: sk.id, q, key: 'm_' + sk.id });
    }
    return out;
  }
  const film = (sk, rnd) => ({ k: 'mvid', skill: sk.id, q: sk.make(rnd), key: 'mv_' + sk.id });
  function plan(S, rnd) {
    rnd = rnd || Math.random;
    const i = mu(S), sk = SKILLS[i], out = [], seen = new Set();
    [...DIGIT_ORDER].filter(d => box(S, 'n_' + d) < 2).slice(0, 2).forEach(d => out.push({ k: 'nform', ch: d, key: 'n_' + d }));
    if (!S.items['m_' + sk.id]) out.push(film(sk, rnd));
    out.push(...questions(sk, 5, rnd, seen));
    if (i > 0) {
      const old = SKILLS.slice(0, i).map(s => ({ s, w: box(S, 'm_' + s.id) + rnd() * 2 })).sort((a, b) => a.w - b.w).slice(0, 2);
      old.forEach(o => out.push(...questions(o.s, 1, rnd, seen)));
    }
    return out;
  }
  /* Free play from a film card: watch it, then four sums of that kind. */
  function round(id, rnd) { rnd = rnd || Math.random; const sk = byId[id]; return [film(sk, rnd)].concat(questions(sk, 4, rnd)); }
  function label(key) {
    if (key.startsWith('n_')) return 'כתיבת הספרה ' + key.slice(2);
    const s = byId[key.slice(key.indexOf('_') + 1)]; return s ? s.title : key;
  }

  /* ---------- the stage the films are drawn on (browser only) ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  class Stage {
    constructor(svg) { this.svg = svg; this.clear(); }
    clear() { this.svg.textContent = ''; this.sets = {}; this.texts = {}; this.L = null; this.mark = null; this.col = null; }
    el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || this.svg).appendChild(e); return e; }
    pop(e, delay) { e.classList.add('mv-pop'); if (delay) e.style.animationDelay = delay + 'ms'; return e; }
    text(id, x, y, str, cls) {
      let t = this.texts[id];
      if (!t) t = this.texts[id] = this.el('text', { x, y, 'text-anchor': 'middle', class: cls || 'mv-note' });
      t.textContent = str; t.classList.remove('mv-pop'); void t.getBoundingClientRect(); t.classList.add('mv-pop'); return t;
    }
    eq(str) { this.text('eq', 500, 86, str, 'mv-eq'); }
    /* a picture (emoji) of a given size, centred on x, y */
    pic(id, x, y, emoji, size) {
      const t = this.texts[id] = this.el('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'mv-pic' });
      t.style.fontSize = (size || 64) + 'px'; t.textContent = emoji; return this.pop(t);
    }
    bump(id) { const t = this.texts[id]; if (!t) return; t.classList.remove('mv-pop', 'mv-glow'); void t.getBoundingClientRect(); t.classList.add('mv-glow'); }
    /* number line */
    line(lo, hi) {
      const L = this.L = { lo, hi, x0: 70, x1: 930, y: 350 }, small = hi - lo > 12;
      this.el('line', { x1: L.x0 - 30, y1: L.y, x2: L.x1 + 30, y2: L.y, class: 'mv-axis' });
      for (let n = lo; n <= hi; n++) {
        const x = this.X(n);
        this.el('line', { x1: x, y1: L.y - 14, x2: x, y2: L.y + 14, class: 'mv-axis' });
        this.el('text', { x, y: L.y + 56, 'text-anchor': 'middle', class: small ? 'mv-tick small' : 'mv-tick' }).textContent = n;
      }
    }
    X(n) { const L = this.L; return L.x0 + (n - L.lo) * (L.x1 - L.x0) / (L.hi - L.lo); }
    spot(n) {
      if (!this.mark) this.mark = this.el('circle', { r: 17, cx: 0, cy: 0, class: 'mv-spot' });
      this.mark.style.transform = `translate(${this.X(n)}px, ${this.L.y}px)`;
    }
    ring(n) { this.pop(this.el('circle', { cx: this.X(n), cy: this.L.y + 45, r: this.L.hi - this.L.lo > 12 ? 21 : 27, class: 'mv-ring' })); }
    hop(a, b, label) {
      const xa = this.X(a), xb = this.X(b), y = this.L.y, h = Math.min(190, 70 + Math.abs(xb - xa) * 0.5), mx = (xa + xb) / 2;
      const p = this.el('path', { d: `M${xa} ${y} Q${mx} ${y - h} ${xb} ${y}`, class: 'mv-hop' });
      const len = p.getTotalLength ? p.getTotalLength() : 300;
      p.style.strokeDasharray = len; p.style.strokeDashoffset = len; void p.getBoundingClientRect(); p.style.strokeDashoffset = 0;
      this.pop(this.el('text', { x: mx, y: y - h / 2 - 14, 'text-anchor': 'middle', class: 'mv-hoptag' }), 250).textContent = label;
      if (this.mark) this.spot(b);
    }
    /* counters in rows; frame draws the ten-frame boxes */
    dots(id, n, o) {
      o = Object.assign({ x: 320, y: 190, pitch: 76, r: 28, cols: 5, cls: 'c-red' }, o);
      const set = this.sets[id] = { o, items: [], gone: 0 };
      if (o.frame) for (let i = 0; i < 10; i++) this.el('rect', { x: o.x + (i % 5) * o.pitch - o.pitch / 2, y: o.y + Math.floor(i / 5) * o.pitch - o.pitch / 2, width: o.pitch, height: o.pitch, class: 'mv-frame' });
      if (n) this.add(id, n, o.cls);
      return set;
    }
    add(id, k, cls) {
      const set = this.sets[id], o = set.o;
      for (let j = 0; j < k; j++) {
        const i = set.items.length, cx = o.x + (i % o.cols) * o.pitch, cy = o.y + Math.floor(i / o.cols) * o.pitch;
        set.items.push({ cx, cy, w: o.r * 2, h: o.r * 2, e: this.pop(this.el('circle', { cx, cy, r: o.r, class: 'mv-dot ' + (cls || o.cls) }), j * 140) });
      }
    }
    /* cross out the last k (or, from the start, simply take them away) */
    cross(id, k, o) {
      o = o || {}; const set = this.sets[id]; if (!set) return;
      const left = set.items.filter(it => !it.gone), pick = o.from === 'start' ? left.slice(0, k) : left.slice(-k);
      pick.forEach((it, j) => {
        it.gone = true; it.e.style.transitionDelay = j * 120 + 'ms'; it.e.classList.add('mv-gone');
        if (o.plain) return;
        const d = Math.min(it.w, it.h) * 0.42;
        this.pop(this.el('path', { d: `M${it.cx - d} ${it.cy - d}L${it.cx + d} ${it.cy + d}M${it.cx + d} ${it.cy - d}L${it.cx - d} ${it.cy + d}`, class: 'mv-x' }), j * 120);
      });
    }
    glow(id) { const set = this.sets[id]; if (!set) return; set.items.filter(it => !it.gone).forEach((it, j) => { it.e.classList.remove('mv-glow'); void it.e.getBoundingClientRect(); it.e.style.animationDelay = j * 90 + 'ms'; it.e.classList.add('mv-glow'); }); }
    /* tens rods and ones cubes: sets id+'T' and id+'O' */
    rods(id, t, o, x, y, opt) {
      opt = Object.assign({ h: 200, cls: 'c-red' }, opt);
      const seg = opt.h / 10, w = seg * 1.25, T = this.sets[id + 'T'] = { items: [] }, O = this.sets[id + 'O'] = { items: [] };
      for (let i = 0; i < t; i++) {
        const g = this.pop(this.el('g', { class: 'mv-rod ' + opt.cls }), i * 140), rx = x + i * (w + 12);
        this.el('rect', { x: rx, y, width: w, height: opt.h, rx: 3 }, g);
        for (let k = 1; k < 10; k++) this.el('line', { x1: rx, y1: y + k * seg, x2: rx + w, y2: y + k * seg }, g);
        T.items.push({ cx: rx + w / 2, cy: y + opt.h / 2, w: w * 2.2, h: opt.h * 0.5, e: g });
      }
      const ox = x + t * (w + 12) + (t ? 26 : 0);
      for (let i = 0; i < o; i++) {
        const cx = ox + Math.floor(i / 5) * (w + 10), cy = y + opt.h - w - (i % 5) * (w + 6);
        O.items.push({ cx: cx + w / 2, cy: cy + w / 2, w, h: w, e: this.pop(this.el('rect', { x: cx, y: cy, width: w, height: w, rx: 3, class: 'mv-cube ' + opt.cls }), (t + i) * 110) });
      }
    }
    /* equal groups / plates */
    boxes(id, g, cap, o) {
      o = Object.assign({ y: 180, show: false }, o);
      const cols = cap <= 3 ? cap : cap === 4 ? 2 : cap <= 6 ? 3 : 5, rows = Math.ceil(cap / cols);
      const pitch = g <= 3 ? 44 : g <= 4 ? 38 : g <= 5 ? 30 : 24, bw = cols * pitch + 22, bh = rows * pitch + 22, gap = g <= 4 ? 34 : 16;
      const x0 = 500 - (g * bw + (g - 1) * gap) / 2, B = this.sets[id] = { boxes: [], pitch, cols, bw, bh, y: o.y };
      for (let i = 0; i < g; i++) {
        const x = x0 + i * (bw + gap), e = this.el('rect', { x, y: o.y, width: bw, height: bh, rx: 16, class: 'mv-box' });
        if (o.show) this.pop(e, i * 100); else e.style.opacity = 0;
        B.boxes.push({ x, e, n: 0 });
      }
    }
    fill(id, i, k, cls) {
      const B = this.sets[id], b = B.boxes[i]; b.e.style.opacity = 1;
      for (let j = 0; j < k; j++) {
        const n = b.n++, cx = b.x + 11 + B.pitch / 2 + (n % B.cols) * B.pitch, cy = B.y + 11 + B.pitch / 2 + Math.floor(n / B.cols) * B.pitch;
        this.pop(this.el('circle', { cx, cy, r: B.pitch * 0.36, class: 'mv-dot ' + cls }), j * 70 + i * 60);
      }
    }
    tag(id, i, str) { const B = this.sets[id], b = B.boxes[i]; this.text(id + ':' + i, b.x + B.bw / 2, B.y + B.bh + 46, str, 'mv-tag'); }
    /* the written sum, tens under tens and ones under ones */
    column(a, b, sign) {
      const x = 800, y = 170, dx = 62, C = this.col = { x, y, dx };
      const put = (cx, cy, s, cls) => { this.el('text', { x: cx, y: cy, 'text-anchor': 'middle', class: cls || 'mv-col' }).textContent = s; };
      put(x, y - 62, 'T', 'mv-colhead'); put(x + dx, y - 62, 'O', 'mv-colhead');
      const row = (n, cy) => { const s = String(n); if (s.length > 1) put(x, cy, s[0]); put(x + dx, cy, s[s.length - 1]); };
      row(a, y); row(b, y + 74); put(x - dx, y + 74, sign);
      this.el('line', { x1: x - dx - 26, y1: y + 98, x2: x + dx + 34, y2: y + 98, class: 'mv-axis' });
      C.ay = y + 168;
    }
    colAns(place, digit) { const C = this.col; this.pop(this.el('text', { x: C.x + (place === 0 ? C.dx : 0), y: C.ay, 'text-anchor': 'middle', class: 'mv-col ans' })).textContent = digit; }
  }

  const api = { SKILLS, byId, scene, full, cells, plan, round, questions, progress, advance, roadPct, label, mu, DIGIT_ORDER, Stage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Maths = api;
})(typeof window !== 'undefined' ? window : globalThis);
