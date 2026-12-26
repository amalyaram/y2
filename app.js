/* app.js — screens, the pencil pad, the activities, voice and microphone, saving, and the grown-ups report. */
(function () {
  'use strict';
  const Gl = window.Glyphs, C = window.Curriculum, E = window.Engine, M = window.Maths, Sc = window.Science;
  const G = Gl.G, UNITS = C.UNITS;
  const $ = (s, r) => (r || document).querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);
  const cap = async name => { try { return window.claude && window.claude.use ? await window.claude.use(name) : null; } catch (e) { return null; } };
  const clone = o => JSON.parse(JSON.stringify(o));
  const cssMemo = {};
  const css = name => cssMemo[name] || (cssMemo[name] = getComputedStyle(document.documentElement).getPropertyValue(name).trim());

  /* ================= saving ================= */
  const LS = 'roadY2.v1';
  const Store = {
    S: E.newState(), days: {}, db: null, dbState: 'local', itemsDoc: false,
    dirty: new Set(), dirtyDays: new Set(), dirtyMeta: false, writing: false, timer: 0, connecting: false,
    loadLocal() {
      try {
        const j = JSON.parse(localStorage.getItem(LS) || 'null');
        if (j && j.S) { const base = E.newState(); this.S = Object.assign(base, j.S); this.S.set = Object.assign(E.newState().set, j.S.set || {}); this.days = j.days || {}; }
        if (j && j.S) { this.fixSettings((j.S.set || {}).v); this.place(j.S.pl); }
      } catch (e) { /* storage may be unavailable: play on with a fresh state */ }
    },
    /* savedV: the settings version found in the saved copy, before defaults were filled in */
    fixSettings(savedV) { const st = this.S.set; if ((savedV || 1) < 2) { st.rate = 0.95; st.voice = ''; } st.v = 2; st.rate = Math.max(0.8, Math.min(1.1, +st.rate || 0.95)); },
    /* One time only: a copy saved before the wider start moves up to it. savedPl: the flag as it was saved. */
    place(savedPl) { if (!savedPl && this.S.unit < E.START_UNIT) this.S.unit = E.START_UNIT; this.S.pl = 1; },
    saveLocal() {
      try {
        const keys = Object.keys(this.days).sort(); while (keys.length > 60) delete this.days[keys.shift()];
        localStorage.setItem(LS, JSON.stringify({ S: this.S, days: this.days }));
      } catch (e) { /* ignore */ }
    },
    today() { const k = E.dayKey(); return this.days[k] || (this.days[k] = E.newDay(k, this.S.unit)); },
    touch(itemKey, dayKey) {
      this.S.rev = Date.now(); this.dirtyMeta = true;
      if (itemKey) this.dirty.add(itemKey); if (dayKey) this.dirtyDays.add(dayKey);
      this.saveLocal(); this.schedule();
    },
    schedule() { if (this.dbState !== 'ready') return; clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 1500); },
    async flush() {
      if (this.writing || this.dbState !== 'ready') return;
      this.writing = true;
      try {
        if (this.dirtyMeta) { const m = clone(this.S); delete m.items; await this.db.doc('app/state').set(m); this.dirtyMeta = false; }
        if (this.dirty.size) {
          const keys = [...this.dirty];
          if (!this.itemsDoc) { await this.db.doc('app/items').set({ items: clone(this.S.items) }); this.itemsDoc = true; }
          else { const patch = {}; keys.forEach(k => { if (this.S.items[k]) patch[k] = this.S.items[k].slice(); }); await this.db.doc('app/items').update({ items: patch }); }
          keys.forEach(k => this.dirty.delete(k));
        }
        for (const k of [...this.dirtyDays]) { if (this.days[k]) await this.db.doc('days/' + k).set(clone(this.days[k])); this.dirtyDays.delete(k); }
      } catch (e) {
        if (e && (e.code === 'revoked' || e.code === 'not_granted' || e.code === 'invalid_argument')) this.dbState = 'off';
      }
      this.writing = false; syncChip();
      if (this.dbState === 'ready' && (this.dirtyMeta || this.dirty.size || this.dirtyDays.size)) { clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 8000); }
    },
    /* Read what other devices saved and merge it with this device. Nothing is written until a confirmed read has answered. */
    async connect() {
      if (this.connecting) return; this.connecting = true; let changed = false;
      try {
        if (!this.db) this.db = await cap('db');
        if (!this.db) { this.dbState = 'off'; return; }
        const db = this.db;
        const [st, it, dq] = await withTimeout(Promise.all([db.doc('app/state').get(), db.doc('app/items').get(), db.collection('days').orderBy('d', 'desc').limit(60).get()]), 10000);
        const confirmed = !st.metadata.fromCache && !it.metadata.fromCache && !dq.metadata.fromCache;
        if (st.exists) {
          const r = st.data();
          if ((r.rev || 0) > (this.S.rev || 0)) { const items = this.S.items; this.S = Object.assign(E.newState(), clone(r)); this.S.set = Object.assign(E.newState().set, r.set || {}); this.S.items = items; this.fixSettings((r.set || {}).v); this.place(r.pl); changed = true; }
          else if ((this.S.rev || 0) > (r.rev || 0)) this.dirtyMeta = true;
        } else if (this.S.rev) this.dirtyMeta = true;
        const remote = it.exists ? (it.data().items || {}) : {};
        if (confirmed) this.itemsDoc = it.exists;
        for (const k in remote) { const a = this.S.items[k], b = remote[k]; if (Array.isArray(b) && (!a || b[1] > a[1])) { this.S.items[k] = b.slice(); changed = true; } }
        for (const k in this.S.items) { const b = remote[k]; if (!b || this.S.items[k][1] > b[1]) this.dirty.add(k); }
        const seen = new Set();
        dq.docs.forEach(d => { const r = d.data(); if (!r || !r.d) return; seen.add(r.d); const a = this.days[r.d]; if (!a || (r.n || 0) > (a.n || 0)) { this.days[r.d] = Object.assign(E.newDay(r.d, 0), clone(r)); changed = true; } else if ((a.n || 0) > (r.n || 0)) this.dirtyDays.add(r.d); });
        Object.keys(this.days).forEach(k => { if (!seen.has(k) && this.days[k].n) this.dirtyDays.add(k); });
        this.saveLocal();
        if (confirmed) { this.dbState = 'ready'; if (this.dirtyMeta || this.dirty.size || this.dirtyDays.size) this.schedule(); }
        else { this.dbState = 'stale'; setTimeout(() => this.connect(), 20000); }
      } catch (e) {
        this.dbState = this.db ? 'stale' : 'off';
      } finally { this.connecting = false; syncChip(); refreshAll(changed); }
    },
    async reset() {
      const keep = { name: this.S.name, set: this.S.set };
      const dayKeys = Object.keys(this.days);
      this.S = Object.assign(E.newState(), keep); this.S.rev = Date.now(); this.days = {}; this.dirty.clear(); this.dirtyDays.clear(); this.saveLocal();
      if (this.dbState === 'ready') {
        try {
          const m = clone(this.S); delete m.items; await this.db.doc('app/state').set(m); await this.db.doc('app/items').set({ items: {} }); this.itemsDoc = true;
          for (const k of dayKeys) await this.db.doc('days/' + k).delete();
        } catch (e) { /* local reset still stands */ }
      }
    }
  };
  let S = Store.S;
  function syncChip() {
    const c = $('#pSync'); if (!c) return;
    c.textContent = { ready: 'מסונכרן בין המכשירים', stale: 'מתחבר… מוצגים נתונים שמורים', off: 'נתונים מהמכשיר הזה בלבד', local: 'טוען נתונים…' }[Store.dbState];
  }

  /* ================= voice (British English) ================= */
  /* The device supplies the voice, so quality depends on what is installed. Pick the most natural British one:
     downloaded Premium/Enhanced voices first, never the robotic or novelty ones. */
  const ODD = /eloquence|novelty|\b(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Kathy|Ralph)\b/i;
  const LIKED = ['Serena', 'Kate', 'Stephanie', 'Jamie', 'Martha', 'Daniel', 'Arthur', 'Oliver', 'Google UK English Female', 'Google UK English Male'];
  const Voice = {
    list: [], v: null, gen: 0,
    grade(v) { const id = (v.voiceURI || '') + ' ' + v.name; return /premium/i.test(id) ? 3 : /enhanced/i.test(id) ? 2 : 1; },
    liked(v) { const id = (v.voiceURI || '') + ' ' + v.name, k = LIKED.findIndex(n => id.includes(n)); return k < 0 ? LIKED.length : k; },   // names are localised, the URI is not
    init() {
      if (!('speechSynthesis' in window)) return;
      const load = () => {
        this.list = speechSynthesis.getVoices().filter(v => /^en[-_]GB/i.test(v.lang) && !ODD.test((v.voiceURI || '') + ' ' + v.name))
          .sort((a, b) => this.grade(b) - this.grade(a) || this.liked(a) - this.liked(b));
        this.choose(); fillVoices();
      };
      load(); try { speechSynthesis.onvoiceschanged = load; } catch (e) { /* older engines */ }
    },
    choose() { this.v = this.list.find(v => v.name === S.set.voice) || this.list[0] || null; },
    one(text, rate) {
      return new Promise(res => {
        if (!('speechSynthesis' in window) || !text) return res();
        const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; if (this.v) u.voice = this.v;
        u.rate = Math.max(0.8, Math.min(1.1, (rate || 1) * S.set.rate)); u.pitch = 1; u.volume = 1;   // slower or re-pitched speech turns muddy
        let done = false; const fin = () => { if (!done) { done = true; res(); } };
        u.onend = fin; u.onerror = fin; setTimeout(fin, 2500 + text.length * 160);
        try { speechSynthesis.speak(u); } catch (e) { fin(); }
      });
    },
    /* speak('a', {t:'b', rate:.9}, {pause:400}, …) — a newer call silences an older one. */
    async speak(...items) {
      const gen = ++this.gen; this.hush(); await sleep(70);
      for (const it of items) {
        if (gen !== this.gen) return; if (!it) continue;
        if (it.pause) { await sleep(it.pause); continue; }
        await this.one(typeof it === 'string' ? it : it.t, typeof it === 'string' ? 1 : it.rate);
      }
    },
    hush() { try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } },
    stop() { this.gen++; this.hush(); }
  };

  /* ================= microphone ================= */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const Ear = {
    off: false, rec: null,
    can() { return !!SR && !this.off; },
    /* test(transcript) → true when the child said it. Must be called straight from a tap. */
    listen(test, ms) {
      return new Promise(res => {
        let rec; try { rec = new SR(); } catch (e) { return res({ err: 'unavailable' }); }
        rec.lang = 'en-GB'; rec.interimResults = true; rec.maxAlternatives = 5; rec.continuous = false;
        let heard = '', pass = false, err = null, done = false;
        const fin = () => { if (done) return; done = true; clearTimeout(t); try { rec.abort(); } catch (_) { /* ignore */ } this.rec = null; setTimeout(() => res({ pass, heard, err }), 300); };
        rec.onresult = e => {
          for (let i = e.resultIndex; i < e.results.length; i++) for (let j = 0; j < e.results[i].length; j++) {
            const tx = (e.results[i][j].transcript || '').trim(); if (!tx) continue;
            if (j === 0) heard = tx;
            if (!pass && test(tx)) { pass = true; try { rec.stop(); } catch (_) { /* ignore */ } }
          }
        };
        rec.onerror = e => { err = e.error; };
        rec.onend = fin;
        const t = setTimeout(() => { try { rec.stop(); } catch (_) { /* ignore */ } setTimeout(fin, 700); }, ms || 7000);
        this.rec = rec;
        try { rec.start(); } catch (e) { err = 'unavailable'; fin(); }
      });
    },
    stop() { try { if (this.rec) this.rec.abort(); } catch (e) { /* ignore */ } }
  };
  const FATAL = ['not-allowed', 'service-not-allowed', 'audio-capture', 'unavailable', 'language-not-supported', 'network'];
  const norm = s => s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
  function lev(a, b) {
    const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 3;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
  }
  function wordHit(tok, target, lenient) {
    if (tok === target) return true;
    const h = C.HOMOPHONES[target]; if (h && h.includes(tok)) return true;
    if (target.length >= 4) return lev(tok, target) <= 1;
    return !!lenient && tok[0] === target[0] && lev(tok, target) <= 1;
  }
  const hearsWord = (word, lenient) => { const t = norm(word); return tx => { const n = norm(tx); return n.replace(/ /g, '') === t || n.split(' ').some(k => wordHit(k, t, lenient)); }; };
  const hearsSentence = text => { const want = norm(text).split(' '); return tx => { const got = norm(tx).split(' '); let hit = 0; want.forEach(w => { if (got.some(k => wordHit(k, w, true))) hit++; }); return hit / want.length >= 0.7; }; };

  /* ================= little sounds ================= */
  const Sfx = {
    ac: null,
    tone(freqs, dur, type) {
      try {
        this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)();
        const t0 = this.ac.currentTime;
        freqs.forEach((f, i) => {
          const o = this.ac.createOscillator(), g = this.ac.createGain(); o.type = type || 'sine'; o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, t0 + i * dur); g.gain.exponentialRampToValueAtTime(0.16, t0 + i * dur + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + (i + 1) * dur);
          o.connect(g).connect(this.ac.destination); o.start(t0 + i * dur); o.stop(t0 + (i + 1) * dur + 0.02);
        });
      } catch (e) { /* sound is optional */ }
    },
    good() { this.tone([660, 880, 1175], 0.11); }, bad() { this.tone([220, 196], 0.14, 'triangle'); }, tap() { this.tone([520], 0.05); }, win() { this.tone([523, 659, 784, 1047, 1319], 0.12); }
  };

  /* ================= model writing as SVG ================= */
  /* o: {xh, wrap (units), buttons (segments from Curriculum.segment), paper, write (animate), label} */
  function modelSVG(text, o) {
    o = o || {}; const xh = o.xh || 40, maxU = o.wrap || 999;
    const rows = []; let cur = '';
    text.split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (cur && Gl.layout(t).w > maxU) { rows.push(cur); cur = w; } else cur = t; });
    rows.push(cur);
    const lays = rows.map(r => Gl.layout(r)), rowU = o.buttons ? 3.9 : 3.5;
    const W = (Math.max(...lays.map(l => l.w)) + 1.2) * xh, H = rows.length * rowU * xh, sw = (xh * 0.1).toFixed(1);
    let s = `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" class="model${o.write ? ' write' : ''}" role="img" aria-label="${esc(o.label == null ? text : o.label)}">`;
    let delay = 0.3, idx = 0;
    lays.forEach((l, r) => {
      const base = (r * rowU + 2.3) * xh, x0 = (W - l.w * xh) / 2;
      if (o.paper !== false) {
        const bx = -6000, bw = W + 12000;   // the paper runs past the drawing; the container clips it
        s += `<rect x="${bx}" y="${base - 2 * xh}" width="${bw}" height="${xh}" fill="${css('--sky')}"/><rect x="${bx}" y="${base - xh}" width="${bw}" height="${xh}" fill="${css('--grass')}"/><rect x="${bx}" y="${base}" width="${bw}" height="${xh}" fill="${css('--earth')}"/>`;
        s += `<line x1="${bx}" x2="${bx + bw}" y1="${base}" y2="${base}" stroke="${css('--earth-deep')}" stroke-width="${(xh * 0.04).toFixed(1)}"/>`;
      }
      const cx = [];
      l.items.forEach(it => {
        const ox = x0 + it.x * xh; cx.push([ox, ox + it.w * xh]);
        s += `<g data-i="${idx++}">`;
        G[it.ch].s.forEach(st => {
          if (Gl.plen(st) < 0.1) s += `<circle class="dotmark" cx="${(ox + st[0][0] * xh).toFixed(1)}" cy="${(base + st[0][1] * xh).toFixed(1)}" r="${(xh * 0.075).toFixed(1)}"/>`;
          else { s += `<path class="st" pathLength="1" stroke-width="${sw}" style="--d:${delay.toFixed(2)}s" d="M${st.map(p => (ox + p[0] * xh).toFixed(1) + ' ' + (base + p[1] * xh).toFixed(1)).join('L')}"/>`; delay += 0.09; }
        });
        s += '</g>';
      });
      if (o.buttons && rows.length === 1) {
        const y = base + 1.4 * xh;
        o.buttons.forEach((sg, k) => {
          const a = cx[sg.at[0]], b = cx[sg.at[sg.at.length - 1]]; if (!a || !b) return;
          const split = sg.g.includes('_');
          if (sg.at.length === 1) s += `<circle class="sbdot" data-seg="${k}" cx="${((a[0] + a[1]) / 2).toFixed(1)}" cy="${y.toFixed(1)}" r="${(xh * 0.1).toFixed(1)}"/>`;
          else if (split) { const x1 = (a[0] + a[1]) / 2, x2 = (b[0] + b[1]) / 2; s += `<path class="sb" data-seg="${k}" d="M${x1.toFixed(1)} ${(y - xh * 0.1).toFixed(1)}Q${((x1 + x2) / 2).toFixed(1)} ${(y + xh * 0.75).toFixed(1)} ${x2.toFixed(1)} ${(y - xh * 0.1).toFixed(1)}"/>`; }
          else s += `<line class="sb" data-seg="${k}" x1="${(a[0] + xh * 0.1).toFixed(1)}" x2="${(b[1] - xh * 0.1).toFixed(1)}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
        });
      }
    });
    return s + '</svg>';
  }

  /* ================= the pencil pad ================= */
  const MARKS = '.,!?\'';
  /* [sky left, grass right, earth left, sky right] */
  const GARDEN = [['☀️', '🌷', '🐛', '☁️'], ['🌈', '🌼', '🐌', '🦋'], ['⛅', '🌸', '🐞', '🐦'], ['🎈', '🍄', '🐜', '🐝'], ['⭐', '🌻', '🥕', '🪁'], ['🌙', '🐇', '🍓', '✨']];
  class Pad {
    constructor(host) {
      this.host = host; this.g = el('canvas'); this.c = el('canvas'); host.append(this.g, this.c);
      this.gx = this.g.getContext('2d'); this.cx = this.c.getContext('2d');
      this.strokes = []; this.cells = []; this.spec = null; this.pen = false; this.cur = null; this.onStroke = null; this.locked = false; this.W = 0; this.H = 0; this.raf = 0;
      const c = this.c;
      c.addEventListener('pointerdown', e => this.down(e)); c.addEventListener('pointermove', e => this.move(e));
      c.addEventListener('pointerup', e => this.up(e)); c.addEventListener('pointercancel', e => this.up(e));
      c.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
      c.addEventListener('contextmenu', e => e.preventDefault());
      new ResizeObserver(() => this.resize()).observe(host);
    }
    set(spec) { cancelAnimationFrame(this.raf); Pad.turn = (Pad.turn || 0) + 1; this.deco = GARDEN[Pad.turn % GARDEN.length]; this.spec = spec; this.strokes = []; this.locked = false; this.onStroke = null; this.cells = spec.cells.map(c => Object.assign({}, c)); this.fit(true); }
    resize() { this.fit(false); }
    fit(force) {
      const r = this.host.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return;
      if (!force && Math.abs(r.width - this.W) < 1 && Math.abs(r.height - this.H) < 1) return;
      if (!force) this.strokes = [];
      this.W = r.width; this.H = r.height; this.dpr = Math.min(2.5, window.devicePixelRatio || 1);
      [this.g, this.c].forEach(cv => { cv.width = Math.round(this.W * this.dpr); cv.height = Math.round(this.H * this.dpr); });
      if (this.spec) { this.layout(); this.drawGuide(); this.drawInk(); }
    }
    layout() {
      const { W, H } = this, cells = this.cells, ROW = 3.9;
      const cw = c => c.space ? 0.75 : MARKS.includes(c.ch) ? 0.9 : Math.max(1.45, (G[c.ch] ? G[c.ch].w : 1) + 0.38);
      const wrap = maxU => {
        const rows = [[]]; let used = 0, word = [], wordW = 0, over = false;
        const flush = () => { if (!word.length) return; if (used && used + wordW > maxU) { const row = rows[rows.length - 1]; while (row.length && row[row.length - 1].space) row.pop(); rows.push([]); used = 0; } if (wordW > maxU) over = true; rows[rows.length - 1].push(...word); used += wordW; word = []; wordW = 0; };
        cells.forEach(c => { if (c.space) { flush(); if (used) { rows[rows.length - 1].push(c); used += cw(c); } } else { word.push(c); wordW += cw(c); } });
        flush(); return { rows: rows.filter(r => r.length), over };
      };
      let xh = Math.min(this.spec.maxXh || 62, H / ROW), res;
      for (;;) { res = wrap((W - 28) / xh); if ((!res.over && res.rows.length * ROW * xh <= H + 1) || xh <= 14) break; xh *= 0.95; }
      this.xh = xh; this.rows = [];
      const y0 = (H - res.rows.length * ROW * xh) / 2;
      res.rows.forEach((row, r) => {
        const base = y0 + r * ROW * xh + 2.35 * xh, width = row.reduce((a, c) => a + cw(c), 0) * xh; let x = (W - width) / 2;
        this.rows.push({ base });
        row.forEach(c => { c.w = cw(c) * xh; c.x = x; c.base = base; c.row = r; c.gx = x + (c.w - (G[c.ch] ? G[c.ch].w : 0) * xh) / 2; x += c.w; });
      });
      cells.forEach(c => { if (c.row == null) { c.row = -1; c.w = 0; c.x = -999; } });
    }
    path(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
    glyphPts(c) { const k = this.xh; return G[c.ch].s.map(s => s.map(p => [c.gx + p[0] * k, c.base + p[1] * k])); }
    drawGuide() {
      const g = this.gx, { W, H, xh } = this; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, W, H);
      const sky = css('--sky'), grass = css('--grass'), earth = css('--earth'), ink = css('--ink');
      this.rows.forEach(r => {
        g.fillStyle = sky; g.fillRect(0, r.base - 2 * xh, W, xh); g.fillStyle = grass; g.fillRect(0, r.base - xh, W, xh); g.fillStyle = earth; g.fillRect(0, r.base, W, xh);
        g.strokeStyle = css('--sky-deep'); g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, r.base - 2 * xh); g.lineTo(W, r.base - 2 * xh); g.stroke();
        g.strokeStyle = css('--grass-deep'); g.setLineDash([10, 9]); g.beginPath(); g.moveTo(0, r.base - xh); g.lineTo(W, r.base - xh); g.stroke(); g.setLineDash([]);
        g.strokeStyle = css('--earth-deep'); g.lineWidth = 3; g.beginPath(); g.moveTo(0, r.base); g.lineTo(W, r.base); g.stroke();
      });
      // little garden friends in the margins, a different set each task; only where nobody writes
      this.rows.forEach((r, ri) => {
        const row = this.cells.filter(c => c.row === ri && !c.space); if (!row.length || !this.deco) return;
        const room = Math.min(row[0].x, W - (row[row.length - 1].x + row[row.length - 1].w)), s = Math.min(xh * 0.62, 52);
        if (room < s * 1.9) return;
        g.font = s + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const lx = s * 0.95, rx = W - s * 0.95, d = this.deco;
        g.fillText(d[0], lx, r.base - 1.5 * xh); g.fillText(d[3], rx, r.base - 1.5 * xh); g.fillText(d[1], rx, r.base - 0.48 * xh); g.fillText(d[2], lx, r.base + 0.5 * xh);
      });
      g.lineCap = 'round'; g.lineJoin = 'round';
      this.cells.forEach(c => {
        if (c.space || c.row < 0) return;
        if (!c.given) {
          const top = c.base - 2.12 * xh, h = 3.24 * xh, pad = Math.min(4, c.w * 0.06);
          g.fillStyle = c.state === 'ok' ? 'rgba(46,158,79,.28)' : c.state === 'bad' ? 'rgba(224,87,43,.3)' : 'rgba(255,255,255,.5)';
          g.strokeStyle = c.state === 'ok' ? css('--ok') : c.state === 'bad' ? css('--bad') : 'rgba(27,40,80,.28)';
          g.lineWidth = c.state ? 3 : 1.5; if (!c.state) g.setLineDash([5, 6]);
          g.beginPath(); if (g.roundRect) g.roundRect(c.x + pad, top, c.w - 2 * pad, h, Math.min(14, xh * 0.3)); else g.rect(c.x + pad, top, c.w - 2 * pad, h); g.fill(); g.stroke(); g.setLineDash([]);
        }
        if (c.given) { g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = xh * 0.1; this.glyphPts(c).forEach(s => { if (Gl.plen(s) < xh * 0.1) { g.beginPath(); g.arc(s[0][0], s[0][1], xh * 0.075, 0, 7); g.fill(); } else this.path(g, s); }); }
        else if (c.ghost) this.drawGhost(g, c);
      });
      (this.spec.buttons || []).forEach(b => {
        const a = this.cells[b.at[0]], z = this.cells[b.at[b.at.length - 1]]; if (!a || !z || a.row < 0 || a.row !== z.row) return;
        const y = a.base + 1.3 * xh; g.strokeStyle = g.fillStyle = css('--red'); g.lineWidth = Math.max(3, xh * 0.07);
        if (b.at.length === 1) { g.beginPath(); g.arc(a.x + a.w / 2, y, Math.max(4, xh * 0.09), 0, 7); g.fill(); }
        else if (b.split) { const x1 = a.x + a.w / 2, x2 = z.x + z.w / 2; g.beginPath(); g.moveTo(x1, y - xh * 0.08); g.quadraticCurveTo((x1 + x2) / 2, y + xh * 0.6, x2, y - xh * 0.08); g.stroke(); }
        else { g.beginPath(); g.moveTo(a.x + a.w * 0.22, y); g.lineTo(z.x + z.w * 0.78, y); g.stroke(); }
      });
    }
    drawGhost(g, c) {
      const xh = this.xh, strokes = this.glyphPts(c);
      g.strokeStyle = 'rgba(27,40,80,.13)'; g.lineWidth = xh * 0.2; strokes.forEach(s => { if (Gl.plen(s) >= xh * 0.1) this.path(g, s); });
      g.strokeStyle = 'rgba(27,40,80,.55)'; g.fillStyle = 'rgba(27,40,80,.55)'; g.lineWidth = Math.max(2, xh * 0.035); g.setLineDash([0.1, Math.max(7, xh * 0.13)]);
      strokes.forEach(s => { if (Gl.plen(s) < xh * 0.1) { g.setLineDash([]); g.beginPath(); g.arc(s[0][0], s[0][1], xh * 0.07, 0, 7); g.fill(); g.setLineDash([0.1, Math.max(7, xh * 0.13)]); } else this.path(g, s); });
      g.setLineDash([]);
      if (xh < 34) return;       // too small for start marks
      const placed = [];
      strokes.forEach((s, i) => {
        const L = Gl.plen(s), r = Math.max(9, xh * 0.13);
        if (L > xh * 0.5) {       // direction arrow a little way along the stroke
          const pts = Gl.resample(s, 24), a = pts[4], b = pts[5], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), z = r * 0.95;
          g.save(); g.translate(b[0], b[1]); g.rotate(ang); g.beginPath(); g.moveTo(z, 0); g.lineTo(-z * 0.7, -z * 0.75); g.lineTo(-z * 0.7, z * 0.75); g.closePath(); g.fillStyle = css('--red'); g.fill(); g.restore();
        }
        let p = s[0]; if (placed.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < r * 2.2)) p = [p[0] - r * 1.6, p[1] - r * 1.2];
        placed.push(p);
        g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fillStyle = css('--ok'); g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
        g.fillStyle = '#fff'; g.font = `700 ${Math.round(r * 1.25)}px Grandstander, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), p[0], p[1] + 1);
      });
    }
    inkWidth() { return Math.max(3, Math.min(9, this.xh * 0.09)); }
    drawInk() {
      const c = this.cx; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.W, this.H);
      c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = css('--ink'); c.lineWidth = this.inkWidth();
      this.strokes.forEach(s => { if (s.length < 2 || Gl.plen(s) < 2) { c.beginPath(); c.arc(s[0][0], s[0][1], c.lineWidth * 0.75, 0, 7); c.fill(); } else this.path(c, s); });
    }
    pos(e) { return [e.clientX - this.rect.left, e.clientY - this.rect.top]; }
    down(e) {
      if (this.locked || this.cur || !this.spec) return;
      if (e.pointerType === 'pen') this.pen = true; else if (this.pen && e.pointerType === 'touch') return;   // palm rejection once a pencil is in use
      e.preventDefault(); this.rect = this.c.getBoundingClientRect();
      try { this.c.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      this.cur = { id: e.pointerId, pts: [this.pos(e)] }; this.strokes.push(this.cur.pts);
    }
    move(e) {
      if (!this.cur || e.pointerId !== this.cur.id) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null, list = evs && evs.length ? evs : [e], c = this.cx, pts = this.cur.pts;
      c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = css('--ink'); c.lineWidth = this.inkWidth();
      for (const ev of list) { const p = this.pos(ev), q = pts[pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.2) continue; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(p[0], p[1]); c.stroke(); pts.push(p); }
    }
    up(e) {
      if (!this.cur || e.pointerId !== this.cur.id) return;
      const pts = this.cur.pts; this.cur = null;
      if (pts.length < 2) { pts.push([pts[0][0], pts[0][1] + 0.5]); this.drawInk(); }
      if (this.onStroke) this.onStroke();
    }
    cellOf(s) {
      const b = Gl.bbox([s]), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, xh = this.xh;
      let row = 0, best = Infinity; this.rows.forEach((r, i) => { const d = Math.abs(cy - (r.base - 0.5 * xh)); if (d < best) { best = d; row = i; } });
      let hit = -1; best = Infinity;
      this.cells.forEach((c, i) => { if (c.space || c.given || c.row !== row) return; const d = cx < c.x ? c.x - cx : cx > c.x + c.w ? cx - (c.x + c.w) : 0; if (d < best) { best = d; hit = i; } });
      return best <= xh * 1.2 ? hit : -1;
    }
    byCell() { const map = {}; this.strokes.forEach(s => { const i = this.cellOf(s); if (i >= 0) (map[i] = map[i] || []).push(s); }); return map; }
    units(strokes, c) { const k = this.xh; return strokes.map(s => s.map(p => [(p[0] - c.gx) / k, (p[1] - c.base) / k])); }
    /* Mark every cell the child had to write. → [{i, ch, res}] */
    check() {
      const map = this.byCell(), out = [];
      this.cells.forEach((c, i) => {
        if (c.space || c.given || c.row < 0) return;
        const u = this.units(map[i] || [], c);
        out.push({ i, ch: c.ch, res: this.spec.mode === 'trace' ? Object.assign({ tips: [] }, u.length ? Gl.traceCheck(u, c.ch, 0.32) : { ok: false, coverage: 0 }) : Gl.verify(u, c.ch) });
      });
      return out;
    }
    hasInk() { return this.strokes.length > 0; }
    mark(results) { results.forEach(r => { this.cells[r.i].state = r.res.ok ? 'ok' : 'bad'; }); this.drawGuide(); }
    unmark() { this.cells.forEach(c => { c.state = null; }); this.drawGuide(); }
    clearCells(idx) { const set = new Set(idx); this.strokes = this.strokes.filter(s => !set.has(this.cellOf(s))); this.drawInk(); }
    ghost(idx) { idx.forEach(i => { this.cells[i].ghost = true; }); this.drawGuide(); }
    clear() { this.strokes = []; this.drawInk(); }
    undo() { this.strokes.pop(); this.drawInk(); }
    /* Draw cell i the way a teacher would, then wipe it. */
    demo(i, done) {
      cancelAnimationFrame(this.raf);
      const cell = this.cells[i]; if (!cell || !G[cell.ch]) { if (done) done(); return; }
      const strokes = this.glyphPts(cell), lens = strokes.map(s => Gl.plen(s)), total = lens.reduce((a, b) => a + b, 0) || 1;
      const dur = 1500 + 450 * strokes.length, t0 = performance.now(), c = this.cx, token = this.spec;
      const frame = now => {
        if (this.spec !== token) return;
        const f = Math.min(1, (now - t0) / dur); this.drawInk();
        c.strokeStyle = c.fillStyle = css('--red'); c.lineWidth = this.inkWidth() * 1.15;
        let left = f * total, tip = strokes[0][0];
        for (let k = 0; k < strokes.length && left > 0; k++) {
          const s = strokes[k];
          if (lens[k] < 2) { c.beginPath(); c.arc(s[0][0], s[0][1], c.lineWidth * 0.75, 0, 7); c.fill(); tip = s[0]; left -= lens[k] + 0.01; continue; }
          const part = Math.min(lens[k], left), n = Math.max(2, Math.round(part / 3)), pts = Gl.resample(s, Math.max(2, Math.round(lens[k] / 3))).slice(0, n);
          this.path(c, pts); tip = pts[pts.length - 1]; left -= lens[k];
        }
        c.beginPath(); c.arc(tip[0], tip[1], c.lineWidth * 1.3, 0, 7); c.fill();
        if (f < 1) this.raf = requestAnimationFrame(frame);
        else setTimeout(() => { if (this.spec === token) { this.drawInk(); if (done) done(); } }, 600);
      };
      this.raf = requestAnimationFrame(frame);
    }
    blob() {
      return new Promise(res => {
        const cv = el('canvas'); cv.width = Math.round(this.W); cv.height = Math.round(this.H); const x = cv.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(this.g, 0, 0, cv.width, cv.height); x.drawImage(this.c, 0, 0, cv.width, cv.height);
        cv.toBlob(b => res(b), 'image/png');
      });
    }
  }

  /* Ask Claude to read the handwriting when the local check says no. → true / false / null (could not ask) */
  async function aiReads(pad, expected) {
    try {
      const sample = await cap('sample'); if (!sample) return null;
      const lim = sample.limits ? await sample.limits() : null; if (lim && lim.images === false) return null;
      const blob = await pad.blob(); if (!blob) return null;
      const r = await withTimeout(sample('A child aged five or six wrote on lined handwriting paper with a stylus. Dark blue marks are the writing; any neatly printed letters and the red dots are printed guides, not the child\'s work. '
        + 'The text that should now be on the paper, guides and writing together, is: "' + expected + '". Read the handwriting generously, as a Reception teacher would: ignore neatness, size and spacing, but a wrong, missing or back-to-front letter (b for d, p for q) does not count. '
        + 'Answer with JSON only: {"read":"<what it says>","match":true|false}', { images: [blob], cache: false }), 15000);
      const m = /\{[\s\S]*\}/.exec(r && r.text || ''); if (!m) return null;
      return !!JSON.parse(m[0]).match;
    } catch (e) { if (e && e.code === 'not_granted') { S.set.ai = false; Store.touch(); } return null; }
  }

  /* ================= screens ================= */
  const VIEWS = ['home', 'run', 'done', 'parent'];
  let view = 'home';
  function show(name) { view = name; VIEWS.forEach(v => { $('#' + v).hidden = v !== name; }); if (name !== 'run') { Vid.stop(); Voice.stop(); Ear.stop(); } }
  let toastTimer = 0;
  function toast(msg, kind, ms) { const t = $('#toast'); t.textContent = msg; t.className = 'toast' + (kind ? ' ' + kind : ''); t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms || 2600); }
  function showPic(pic, pop) { const p = $('#pPic'); p.textContent = pic || ''; p.classList.remove('pop'); if (pic && pop) { void p.offsetWidth; p.classList.add('pop'); } }
  function setPrompt(text, he, pic, say) { $('#pText').textContent = text; $('#pHe').textContent = he || ''; showPic(pic); Run.say = say || (() => Voice.speak(text)); Run.say(); }
  function setActions(list) {
    const box = $('#actions'); box.textContent = '';
    list.forEach(a => {
      if (!a) return;
      const b = el('button', 'btn ' + (a.cls || '')); b.type = 'button'; b.append(a.label); if (a.he) { const s = el('small', '', a.he); s.lang = 'he'; s.dir = 'rtl'; b.append(s); }
      if (a.id) b.id = a.id; b.onclick = () => a.fn(b); box.append(b);
    });
  }
  let pad = null;
  function usePad(spec) { $('#card').hidden = true; $('#pad').hidden = false; if (!pad) pad = new Pad($('#pad')); pad.set(spec); return pad; }
  function useCard() { $('#pad').hidden = true; const c = $('#card'); c.hidden = false; c.className = 'card'; c.textContent = ''; return c; }

  const FRIENDS = ['🦄', '🐰', '🦋', '🌟', '🐱', '🌈', '🎀', '🧁', '🐥', '🌸'];
  const PAPER = ['#D62A72', '#7B4FD0', '#1C9C76', '#FFC933', '#2F7DB5', '#E36A32'];
  /* A burst of paper pieces from the middle of an element. */
  function confetti(from, n) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = from.getBoundingClientRect(), box = el('div', 'confetti'); box.style.transform = `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px)`;
    for (let i = 0; i < n; i++) {
      const p = el('i'), a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 170;
      p.style.setProperty('--c', PAPER[i % PAPER.length]); p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d * 0.8 + 60 + 'px');
      p.style.setProperty('--r', Math.random() * 720 - 360 + 'deg'); p.style.setProperty('--t', 0.7 + Math.random() * 0.5 + 's'); box.append(p);
    }
    document.body.append(box); setTimeout(() => box.remove(), 1400);
  }
  const PRAISE = ['Brilliant!', 'Well done!', 'Super work!', 'Lovely!', 'Spot on!', 'Top marks!', 'Fantastic!', 'You did it!', 'Splendid!'];
  const SUM_AGAIN = ['Not quite. Have another go.', 'Check again. Count carefully.', 'Nearly. Try once more.'];
  const AGAIN = ['Nearly. Have another go.', 'Not quite. Try again.', 'Good try. Once more.'];
  const any = a => a[Math.floor(Math.random() * a.length)];
  const STICKERS = ['🚌', '👑', '☂️', '🏰', '🦊', '💂', '🎡', '🍓', '🦔', '🚂', '⚽', '🧸', '🌈', '🦉', '🍎', '🚀', '🐝', '🌻', '🎈', '🦄', '🐿️', '🍰', '🎠', '🪁'];

  /* ================= running a set of tasks ================= */
  const Run = {
    q: [], i: 0, lesson: false, round: '', tries: 0, hinted: false, t0: 0, info: null, marks: [], say: null, busy: false, starsAtStart: 0,
    start(q, o) {
      o = o || {}; if (!q.length) return;
      this.q = q; this.i = o.i || 0; this.lesson = !!o.lesson; this.maths = !!o.maths; this.sci = !!o.sci; this.round = o.round || ''; this.marks = o.marks || []; this.starsAtStart = o.starsAtStart == null ? S.stars : o.starsAtStart; this.stat = o.stat || { n: 0, ok: 0 };
      show('run'); this.go();
    },
    go() {
      const t = this.q[this.i]; Vid.stop(); Quiz.gen++; this.tries = 0; this.hinted = false; this.busy = false; this.reveal = null; this.t0 = Date.now(); this.info = { rev: [], tips: [] };
      $('#toast').hidden = true; $('#rStars').textContent = '★ ' + S.stars;
      const pips = $('#pips'); pips.textContent = ''; this.q.forEach((_, k) => { const p = el('i', k < this.i ? (this.marks[k] ? 'good' : 'soso') : k === this.i ? 'now' : ''); pips.append(p); });
      $('#run').dataset.kind = E.CAT_OF[t.k] || 'film';
      ACT[t.k](t);
    },
    miss() { this.tries++; Sfx.bad(); },
    record(firstTry) {
      const t = this.q[this.i], day = Store.today();
      if (!day.n) { const y = new Date(); y.setDate(y.getDate() - 1); S.streak = S.lastDay === E.dayKey(y) ? S.streak + 1 : S.lastDay === day.d ? S.streak : 1; S.lastDay = day.d; }
      const mastered = E.answer(S, t, firstTry);
      this.info.ms = Date.now() - this.t0; E.logAnswer(day, t, firstTry, this.info, mastered); day.unit = S.unit;
      this.marks[this.i] = firstTry; this.stat.n++; if (firstTry) this.stat.ok++;
      S.stars += firstTry ? 2 : 1; Store.touch(t.key, day.d);
    },
    async win(note) {
      if (this.busy) return; this.busy = true;
      const firstTry = this.tries === 0 && !this.hinted; this.record(firstTry);
      Sfx.good(); $('#rStars').textContent = '★ ' + S.stars; if (pad) pad.locked = true;
      const rv = this.reveal; if (rv) showPic(rv.pic, true);            // reading: the picture comes after she has read the word, never as a clue
      const praise = note || any(PRAISE); toast(praise + ' ' + any(FRIENDS), 'good', 1800); confetti($('#toast'), 16);
      await Voice.speak(praise, rv && rv.word); await sleep(rv ? 900 : 350); this.next();
    },
    async skip() { if (this.busy) return; this.busy = true; this.tries = Math.max(1, this.tries); this.record(false); this.next(); },
    next() { this.i++; if (this.i >= this.q.length) this.finish(); else this.go(); },
    finish() {
      const day = Store.today(); let sticker = '⭐'; const before = S.unit;
      if (this.lesson) { day.lessons++; S.lessons++; sticker = STICKERS[(S.stickers.length) % STICKERS.length]; S.stickers.push(sticker); S.stars += 5; }
      const muBefore = M.mu(S), suBefore = Sc.su(S);
      while (E.maybeAdvance(S)) { /* may clear more than one unit */ }
      M.advance(S); Sc.advance(S);
      day.unit = S.unit; Store.touch(null, day.d);
      Sfx.win(); show('done'); setTimeout(() => confetti($('#dSticker'), 44), 250);
      const pctOk = this.stat.n ? Math.round(this.stat.ok / this.stat.n * 100) : 0;
      $('#dSticker').textContent = sticker;
      $('#dTitle').textContent = this.lesson ? 'Lesson complete!' : 'Round complete!';
      $('#dSub').textContent = `${this.stat.ok} of ${this.stat.n} right first time · ${S.stars - this.starsAtStart} stars earned`;
      $('#dHe').textContent = this.lesson ? 'השיעור היומי הושלם. כל הכבוד!' : 'סיימת את הסבב.';
      const nw = $('#dNew'), moved = S.unit !== before || M.mu(S) !== muBefore || Sc.su(S) !== suBefore; nw.hidden = !moved;
      if (moved) nw.textContent = Sc.su(S) !== suBefore ? 'New in science: ' + Sc.TOPICS[Sc.su(S)].title : M.mu(S) !== muBefore ? 'New in maths: ' + M.SKILLS[M.mu(S)].title : 'New on the road: ' + UNITS[S.unit].title;
      Voice.speak(this.lesson ? `Lesson complete, ${S.name}! ${pctOk >= 80 ? 'What a star you are!' : 'Good work today!'}` : 'Round complete. Well done!', moved ? 'You have unlocked something new!' : '');
      this.q = [];
    },
    snapshot() { return this.q.length && view === 'run' ? { q: this.q, i: this.i, lesson: this.lesson, maths: this.maths, sci: this.sci, round: this.round, marks: this.marks, starsAtStart: this.starsAtStart, stat: this.stat } : null; }
  };

  /* ---------- writing tasks ---------- */
  const ISSUE = {
    reversed: ch => `Oops, ${sayLetter(ch)} is back to front. Look, then try again.`, tall: ch => `Make ${sayLetter(ch)} a tall letter. Reach up to the sky.`, short: ch => `${sayLetter(ch)} is a small letter. Keep it in the grass.`,
    tail: ch => `The tail of ${sayLetter(ch)} goes down into the earth.`, case: ch => `Use a capital letter there. Make it tall.`, shape: () => any(AGAIN), empty: () => 'Fill in every box.'
  };
  const TIP = { tall: 'Tall letters reach the sky.', short: 'Small letters stay in the grass.', tail: 'Tails go down into the earth.', line: 'Sit your letters on the line.', dot: 'Remember the dot!' };
  const sayLetter = ch => Gl.DIGITS.includes(ch) ? 'the number ' + ch : Gl.UPPER.includes(ch) ? 'capital ' + ch : MARKS.includes(ch) ? 'the mark' : 'the letter ' + ch.toUpperCase();
  function buttonsFor(word) { const sg = C.segment(word); return sg ? sg.map(x => ({ at: x.at, split: x.g.includes('_') })) : []; }

  /* Listening tasks: one tap says the word (or sentence) again, as often as she likes, with no penalty. */
  const hearBtn = text => ({ label: 'Hear it again', he: 'לשמוע שוב', cls: 'hear', id: 'hearBtn', fn: () => Voice.speak(text) });

  /* Shared flow: write, tap Check, see which boxes are right, fix the others. */
  function writing(spec, expected, extra) {
    const p = usePad(spec);
    const check = async btn => {
      if (Run.busy) return;
      if (!p.hasInk()) { toast('Write with your pencil first.'); return; }
      const res = p.check(), bad = res.filter(r => !r.res.ok);
      res.forEach(r => { if (r.res.issue === 'reversed') Run.info.rev.push(r.ch); (r.res.tips || []).forEach(t => Run.info.tips.push(t)); });
      if (!bad.length) { p.mark(res); const tip = res.map(r => r.res.tips[0]).find(Boolean); return Run.win(tip && Run.tries === 0 ? any(PRAISE) + ' ' + TIP[tip] : null); }
      if (S.set.ai && bad.every(r => r.res.issue !== 'empty')) {
        btn.disabled = true; toast('Let me look closely…', '', 9000); const ok = await aiReads(p, expected); btn.disabled = false; $('#toast').hidden = true;
        if (ok) { Run.info.ai = 1; p.mark(res.map(r => ({ i: r.i, res: { ok: true } }))); return Run.win(); }
      }
      Run.miss(); p.mark(res);
      const first = bad[0], sum = spec.sum, msg = sum && first.res.issue !== 'empty' ? any(SUM_AGAIN) : (ISSUE[first.res.issue] || ISSUE.shape)(first.ch);
      toast(msg, 'warn', 3200); Voice.speak(msg);
      await sleep(1100); if (Run.busy) return;
      p.clearCells(bad.map(r => r.i)); p.unmark();
      if (sum) { if (Run.tries >= 3) { p.ghost(bad.map(r => r.i)); Voice.speak('Here is the answer. Trace over it.'); } else if (Run.tries === 2) Voice.speak('Tap Show me how, and watch.'); }
      else if (Run.tries >= 2) { p.ghost(bad.map(r => r.i)); Voice.speak('Trace over the grey letters.'); }
      if (Run.tries >= 3 && !$('#skipBtn')) { const b = el('button', 'btn quiet', 'Skip'); b.id = 'skipBtn'; b.type = 'button'; b.onclick = () => Run.skip(); $('#actions').prepend(b); }
    };
    setActions([...(extra || []), { label: 'Undo', he: 'ביטול קו', cls: 'quiet', fn: () => p.undo() }, { label: 'Rub out', he: 'מחיקה', cls: 'quiet', fn: () => p.clear() }, { label: 'Check', he: 'בדיקה', cls: 'go', fn: check }]);
    return p;
  }

  /* ---------- maths films: an animated, spoken explanation of one sum ---------- */
  const Vid = {
    gen: 0, paused: false,
    stop() { this.gen++; this.paused = false; },
    /* Plays every step; false if it was stopped or replaced before the end. */
    async play(svg, sub, steps) {
      const gen = ++this.gen; this.paused = false;
      const st = new M.Stage(svg);
      for (const step of steps) {
        while (this.paused && gen === this.gen) await sleep(150);
        if (gen !== this.gen || view !== 'run') return false;
        step.draw(st); sub.textContent = step.say;
        await Promise.all([Voice.speak(step.say), sleep(700 + step.say.length * 22)]);
        if (gen !== this.gen) return false;
        await sleep(300);
      }
      return gen === this.gen;
    }
  };
  /* A film: {title, he, aria, steps(), fresh()} — fresh gives another example of the same kind, where there is one. */
  const sumFilm = (id, q) => ({ title: M.byId[id].title, he: M.byId[id].he, aria: M.full(q), steps: () => M.scene(id, q), fresh: () => sumFilm(id, M.byId[id].make(Math.random)) });
  const sciFilm = id => ({ title: Sc.byId[id].title, he: Sc.byId[id].he, steps: () => Sc.scene(id) });
  /* Show a film. After it: watch again, another example, or carry on (o.next, labelled o.go). */
  function watch(film, o) {
    const c = useCard(); c.classList.add('film');
    c.innerHTML = `<span class="tag">${esc(film.title)}</span><svg class="mv" viewBox="0 0 1000 480" role="img" aria-label="${esc(film.aria || film.title)}"></svg><p class="mv-sub" id="mvSub" aria-live="polite"></p>`;
    $('#pText').textContent = 'Watch and listen.'; $('#pHe').textContent = film.he; showPic('');
    const svg = $('svg', c), sub = $('#mvSub');
    const pause = { label: 'Pause', he: 'עצירה', cls: 'quiet', fn: b => { Vid.paused = !Vid.paused; if (Vid.paused) Voice.stop(); b.firstChild.textContent = Vid.paused ? 'Play' : 'Pause'; b.lastChild.textContent = Vid.paused ? 'המשך' : 'עצירה'; } };
    const go = { label: o.go, he: o.goHe, cls: 'go', fn: () => { Vid.stop(); Voice.stop(); o.next(); } };
    const start = async f => {
      film = f; setActions([pause, go]);
      if (await Vid.play(svg, sub, film.steps())) setActions([{ label: 'Watch again', he: 'לראות שוב', cls: 'hear', fn: () => start(film) }, o.more && film.fresh ? { label: 'Another one', he: 'דוגמה אחרת', cls: 'quiet', fn: () => start(film.fresh()) } : null, go]);
    };
    Run.say = () => start(film); start(film);
  }
  const afterFilm = () => ({ more: true, go: Run.i < Run.q.length - 1 ? 'Now I try' : 'Finish', goHe: Run.i < Run.q.length - 1 ? 'עכשיו אני' : 'סיום', next: () => { Run.marks[Run.i] = true; Run.next(); } });
  /* Look – Say – Cover – Write – Check, for words learnt whole. */
  function lookCoverWrite(w, tag, what, pic) {
    const look = () => {
      const c = useCard(); c.innerHTML = `<span class="tag">${esc(tag)}</span>` + (pic ? `<div class="sq-pic small">${pic}</div>` : '') + modelSVG(w, { xh: 70 });
      setPrompt(`Look at the ${what}. Say it. Then it hides.`, 'Look – Say – Cover – Write – Check', '', () => Voice.speak(`Look at the ${what}.`, w, 'Say it. Then it hides.'));
      setActions([{ label: 'Hide it. I am ready', he: 'להסתיר, אני מוכנה', cls: 'go', fn: write }]);
    };
    const write = () => {
      setPrompt('Now write it from memory.', 'לכתוב מהזיכרון', pic || '', () => Voice.speak('Now write', w));
      writing({ cells: [...w].map(ch => ({ ch })), maxXh: 84 }, w, [hearBtn(w), { label: 'Look again', he: 'להציץ שוב', cls: 'quiet', fn: () => { Run.hinted = true; look(); } }]);
    };
    look();
  }
  const Quiz = { gen: 0 };

  const ACT = {
    /* a maths film on its own: nothing to mark */
    mvid(t) { watch(sumFilm(t.skill, t.q), afterFilm()); },
    sfilm(t) { watch(sciFilm(t.topic), afterFilm()); },
    /* science: a picture question, answered by tapping */
    sq(t) {
      const q = t.q, c = useCard(); c.classList.add('quiz');
      c.innerHTML = (q.plant ? '<svg class="mv plant" viewBox="330 95 340 372" role="img" aria-label="a plant"></svg>' : q.pic ? `<div class="sq-pic">${q.pic}</div>` + (q.name ? `<p class="sq-name">${esc(q.name)}</p>` : '') : '') + '<div class="sq-opts"></div>';
      if (q.plant) Sc.plant(new M.Stage($('svg', c)), Sc.PLANT_PARTS, q.plant);
      const box = $('.sq-opts', c), btns = q.opts.map(o => { const b = el('button', 'sq-opt' + (o.e ? '' : ' text')); b.type = 'button'; if (o.e) b.append(el('span', 'sq-e', o.e)); b.append(el('b', '', o.t)); box.append(b); return b; });
      /* the question, then each choice read out while it lights up — she cannot read "herbivore" yet */
      const readOut = async () => {
        const g = ++Quiz.gen; btns.forEach(b => b.classList.remove('saying')); await Voice.speak(q.ask);
        for (let i = 0; i < btns.length; i++) { if (g !== Quiz.gen || view !== 'run' || Run.q[Run.i] !== t) return; btns[i].classList.add('saying'); await Voice.speak(q.opts[i].t); btns[i].classList.remove('saying'); await sleep(120); }
      };
      setPrompt(q.ask, Sc.byId[t.topic].he, '', readOut); setActions([]);
      btns.forEach((b, i) => { b.onclick = () => {
        if (Run.busy) return; Quiz.gen++; btns.forEach(x => x.classList.remove('saying'));
        if (i === q.right) { b.classList.add('right'); return Run.win(q.yes); }
        b.classList.add('wrong'); b.disabled = true; Run.miss(); Voice.speak(q.opts[i].t + '.', any(AGAIN));
        if (Run.tries >= 2) btns[q.right].classList.add('hint');
      }; });
    },
    /* science: a key word, learnt whole */
    sword(t) { lookCoverWrite(t.word, 'Science word', 'science word', t.pic); },
    /* a sum: it is printed on the lines, she writes the answer */
    math(t) {
      const q = t.q, sk = M.byId[t.skill];
      setPrompt(q.ask, sk.he, '', () => Voice.speak(q.ask));
      const how = { label: 'Show me how', he: 'סרטון הסבר לתרגיל הזה', cls: 'hear', id: 'howBtn', fn: () => { Run.hinted = true; watch(sumFilm(t.skill, q), { go: 'Back to my sum', goHe: 'חזרה לתרגיל', next: () => ACT.math(t) }); } };
      writing({ cells: M.cells(q), maxXh: 96, sum: true }, M.full(q), [how]);
    },
    nform(t) { ACT.form(t); },
    /* watch → trace → write alone */
    form(t) {
      const ch = t.ch, g = G[ch], fam = Gl.FAMILY[g.f], known = !t.teach && (S.items[t.key] || [0])[0] >= 2, big = { maxXh: 118 };
      const write = () => {
        setPrompt(`Now write ${sayLetter(ch)} on your own.`, 'עכשיו לבד, בלי קווי עזר', '', () => Voice.speak(`Now write ${sayLetter(ch)} on your own.`));
        writing(Object.assign({ cells: [{ ch }] }, big), ch, [{ label: 'Show me', he: 'להראות שוב', cls: 'quiet', fn: () => { Run.hinted = true; trace(); } }]);
      };
      const trace = () => {
        setPrompt(`Trace ${sayLetter(ch)}. Start at the green dot.`, fam.he, '', () => Voice.speak(`${fam.name}.`, g.say, 'Now you trace it. Start at the green dot.'));
        const p = usePad(Object.assign({ cells: [{ ch, ghost: true }], mode: 'trace' }, big));
        p.locked = true; p.demo(0, () => { p.locked = false; });
        p.onStroke = () => {
          const r = p.check()[0].res;
          if (r.ok) { p.locked = true; Sfx.good(); toast('Good tracing!', 'good', 1200); setTimeout(write, 1100); }
          else if (p.strokes.length >= g.s.length && r.coverage >= 0.8 && !r.startOK) { toast('Start at the green dot.', 'warn'); Voice.speak('Start at the green dot.'); setTimeout(() => p.clear(), 700); }
          else if (p.strokes.length >= g.s.length + 2 || r.stray > 0.45) { toast('Stay on the dotted line.', 'warn'); Voice.speak('Stay on the dotted line.'); setTimeout(() => p.clear(), 700); }
        };
        setActions([{ label: 'Watch again', he: 'להראות שוב', cls: 'quiet', fn: () => { p.clear(); p.locked = true; Voice.speak(g.say); p.demo(0, () => { p.locked = false; }); } }, { label: 'Rub out', he: 'מחיקה', cls: 'quiet', fn: () => p.clear() }]);
      };
      if (known) write(); else trace();
    },
    /* a word with one sound missing */
    gpc(t) { ACT.gap(t, 'Listen. Write the missing sound.', 'להקשיב למילה ולכתוב את הצליל החסר'); },
    vowel(t) { ACT.gap(t, 'Which vowel sound is missing? Write it.', 'איזו תנועה (vowel) חסרה? a e i o u'); },
    gap(t, text, he) {
      const w = C.plain(t.word), sg = C.segment(t.word), at = sg[t.seg].at;
      setPrompt(text, he, C.EMOJI[w.toLowerCase()] || '', () => Voice.speak(text, w, { pause: 500 }, w));
      writing({ cells: [...w].map((ch, i) => ({ ch, given: !at.includes(i) })), buttons: buttonsFor(t.word), maxXh: 92 }, w, [hearBtn(w)]);
    },
    spell(t) {
      const w = C.plain(t.word), text = 'Listen. Write the word.';
      setPrompt(text, 'לכתוב את המילה ששומעים · נקודה = צליל אחד, קו = שתי אותיות לצליל אחד', C.EMOJI[w.toLowerCase()] || '', () => Voice.speak(text, w, { pause: 500 }, w));
      writing({ cells: [...w].map(ch => ({ ch })), buttons: buttonsFor(t.word), maxXh: 84 }, w, [hearBtn(w)]);
    },
    /* look, say, cover, write, check */
    twrite(t) { lookCoverWrite(t.word, 'Tricky word', 'tricky word'); },
    swrite(t) {
      const text = 'Listen. Write the sentence.';
      setPrompt(text, 'אות גדולה בהתחלה · רווח בין מילים · נקודה בסוף', '', () => Voice.speak(text, t.text, { pause: 700 }, { t: t.text, rate: 0.9 }));
      writing({ cells: [...t.text].map(ch => ch === ' ' ? { space: true } : { ch }), maxXh: 58 }, t.text, [hearBtn(t.text)]);
    },
    /* reading aloud */
    read(t) { reading(t, C.plain(t.word), { text: 'Read the word out loud.', he: 'לקרוא את המילה בקול', buttons: C.segment(t.word), test: lenient => hearsWord(C.plain(t.word), lenient) }); },
    tread(t) { reading(t, t.word, { text: 'A tricky word. Read it out loud.', he: 'מילה חריגה – קוראים אותה כמילה שלמה', tag: 'Tricky word', test: lenient => hearsWord(t.word, lenient) }); },
    sread(t) { reading(t, t.text, { text: 'Read the sentence out loud.', he: 'לקרוא את המשפט בקול', test: () => hearsSentence(t.text), wrap: 13, ms: 12000 }); },
    alien(t) { reading(t, t.word, { text: 'An alien word! Sound it out, then read it.', he: 'מילת "חייזר" (לא מילה אמיתית) – בודקת פענוח צלילים, כמו במבחן הפוניקס של Year 1', tag: 'Alien word 👽', tagCls: 'alien', buttons: C.segment(t.word), selfOnly: true }); }
  };

  function reading(t, text, o) {
    const c = useCard();
    c.innerHTML = (o.tag ? `<span class="tag ${o.tagCls || ''}">${esc(o.tag)}</span>` : '') + modelSVG(text, { xh: 64, buttons: o.buttons || null, wrap: o.wrap }) + '<p class="heard" id="heard"></p>';
    setPrompt(o.text, o.he, '', () => Voice.speak(o.text));
    const svg = $('svg', c), heard = $('#heard');
    const pic = C.EMOJI[text.toLowerCase()]; if (pic) Run.reveal = { pic, word: text };
    const soundOut = async () => {
      Run.hinted = true; if (pic) showPic(pic, true); Voice.speak({ t: text, rate: 0.85 }, { pause: 300 }, text);
      if (o.buttons) for (const sg of o.buttons) { const gs = sg.at.map(i => $(`g[data-i="${i}"]`, svg)).filter(Boolean); gs.forEach(g => g.classList.add('hi')); await sleep(480); gs.forEach(g => g.classList.remove('hi')); }
    };
    const help = { label: 'Help me', he: 'עזרה: לשמוע לאט', cls: 'quiet', fn: soundOut };
    const selfCheck = () => {
      setActions([help, { label: 'I have read it. Check', he: 'קראתי – לבדוק', cls: 'go', fn: async () => {
        await Voice.speak(text);
        setActions([{ label: 'Not the same', he: 'אמרתי אחרת', cls: 'quiet', fn: () => { Run.miss(); soundOut(); setActions([{ label: 'Now I can read it', he: 'עכשיו אני יודעת', cls: 'ok', fn: () => { Run.info.self = 1; Run.win(); } }]); } },
          { label: 'I said the same', he: 'אמרתי אותו דבר', cls: 'ok', fn: () => { Run.info.self = 1; Run.win(); } }]);
      } }]);
    };
    const mic = { label: 'Read to me', he: 'לחצי וקראי בקול', cls: 'go', id: 'micBtn', fn: async btn => {
      if (btn.classList.contains('listening')) return;
      Voice.stop(); btn.classList.add('listening'); btn.firstChild.textContent = 'Listening…'; heard.textContent = '';
      const r = await Ear.listen(o.test(Run.tries >= 1), o.ms);
      btn.classList.remove('listening'); btn.firstChild.textContent = 'Read to me';
      if (view !== 'run' || Run.q[Run.i] !== t || Run.busy) return;
      if (r.pass) { Run.info.mic = 1; return Run.win(); }
      if (r.err && FATAL.includes(r.err)) { Ear.off = true; toast('The microphone is not ready. Check it yourself.', '', 3500); return selfCheck(); }
      Run.miss(); Run.info.mic = 1; heard.textContent = r.heard ? `I heard: “${r.heard}”` : 'I did not hear you.';
      Voice.speak(r.heard ? 'Not quite. Try again.' : 'I did not hear you. Try again.');
      if (Run.tries >= 2) setActions([help, { label: 'Check it myself', he: 'בדיקה עצמית', cls: 'quiet', fn: selfCheck }, mic]);
    } };
    const withMic = () => setActions([help, mic]);
    if (Ear.can() && !o.selfOnly) withMic(); else selfCheck();
  }

  /* ================= home ================= */
  const TILES = [['letters', 'Letters', 'כתיבת אותיות', 'a b c'], ['sounds', 'Sounds', 'צלילים', 'sh ch'], ['vowels', 'Vowels', 'תנועות', 'a e i o u'], ['reading', 'Read aloud', 'קריאה בקול', 'cat'],
    ['spelling', 'Spelling', 'איות', 'dog'], ['tricky', 'Tricky words', 'מילים חריגות', 'the'], ['sentences', 'Sentences', 'משפטים', 'I can.']];
  function cleanName() { const n = [...(S.name || 'Shirly')].filter(ch => G[ch]).join('').slice(0, 14); return n || 'Shirly'; }
  function renderHome() {
    const u = UNITS[S.unit], pr = E.unitProgress(S, S.unit), day = Store.today();
    $('#hStars').textContent = '★ ' + S.stars; $('#hStreak').textContent = (S.streak || 0) + (S.streak === 1 ? ' day' : ' days');
    $('#hero').innerHTML = modelSVG('Hello ' + cleanName(), { xh: 46, write: true, label: 'Hello ' + cleanName() });
    $('#tTitle').textContent = (u.gr.length ? 'New sounds: ' : '') + u.title.replace(/_/g, '-');
    $('#tSub').textContent = `${C.STAGES[u.stage].name} · step ${S.unit + 1} of ${UNITS.length} · about 12 minutes` + (day.lessons ? ` · ${day.lessons} done today` : '');
    $('#tMeter').style.width = Math.round(pr.pct * 100) + '%';
    $('#startLesson').firstChild.textContent = day.lessons ? 'Again' : 'Start';
    const tiles = $('#tiles'); tiles.textContent = '';
    TILES.forEach(([id, name, he, sample]) => {
      const b = el('button', 'tile'); b.type = 'button'; b.innerHTML = modelSVG(sample, { xh: 22, label: '' });
      b.append(el('b', '', name)); const s = el('small', '', he); s.lang = 'he'; s.dir = 'rtl'; b.append(s);
      b.onclick = () => { Sfx.tap(); const q = E.planRound(S, id); if (q.length) Run.start(q, { round: id }); };
      tiles.append(b);
    });
    const mi = M.mu(S), msk = M.SKILLS[mi];
    $('#mTitle').textContent = msk.title;
    $('#mSub').textContent = `Step ${mi + 1} of ${M.SKILLS.length} · a short film, then sums to write · about 8 minutes`;
    $('#mMeter').style.width = Math.round(M.progress(S, mi).pct * 100) + '%';
    const mt = $('#mTiles'); mt.textContent = '';
    M.SKILLS.forEach((sk, i) => {
      const b = el('button', 'tile film' + (i === mi ? ' now' : '')); b.type = 'button'; b.innerHTML = modelSVG(sk.demo, { xh: 15, label: '' });
      b.append(el('b', '', sk.title)); const sm = el('small', '', sk.he.split(' – ')[0]); sm.lang = 'he'; sm.dir = 'rtl'; b.append(sm);
      b.onclick = () => { Sfx.tap(); Run.start(M.round(sk.id), { round: 'maths:' + sk.id }); };
      mt.append(b);
    });
    const si = Sc.su(S), top = Sc.TOPICS[si];
    $('#sTitle').textContent = top.title;
    $('#sSub').textContent = `Topic ${si + 1} of ${Sc.TOPICS.length} · a short film, picture questions, two words to write · about 6 minutes`;
    $('#sMeter').style.width = Math.round(Sc.progress(S, si).pct * 100) + '%';
    const stl = $('#sTiles'); stl.textContent = '';
    Sc.TOPICS.forEach((tp, i) => {
      const b = el('button', 'tile film' + (i === si ? ' now' : '')); b.type = 'button'; b.append(el('span', 'tile-pic', tp.pic), el('b', '', tp.title));
      const sm = el('small', '', tp.he.split(' – ')[0]); sm.lang = 'he'; sm.dir = 'rtl'; b.append(sm);
      b.onclick = () => { Sfx.tap(); Run.start(Sc.round(tp.id), { round: 'sci:' + tp.id }); };
      stl.append(b);
    });
    const road = $('#road'); road.textContent = ''; let stage = -1;
    UNITS.forEach((x, i) => { if (x.stage !== stage) { stage = x.stage; road.append(el('span', 'stage-tag', C.STAGES[stage].name)); } const st = el('span', 'stone' + (i < S.unit ? ' done' : i === S.unit ? ' now' : ''), String(i + 1)); st.title = x.title; road.append(st); });
    road.append(el('span', 'flag', 'Year 2'));
    const sb = $('#stickers'); sb.textContent = '';
    if (!S.stickers.length) sb.append(el('p', '', 'Finish a lesson to win your first sticker.')); else S.stickers.slice(-40).forEach(x => sb.append(el('span', '', x)));
  }
  function startLesson() { Sfx.tap(); const q = E.planLesson(S); Run.start(q, { lesson: true }); }
  function startMaths() { Sfx.tap(); Run.start(M.plan(S), { lesson: true, maths: true }); }
  function startScience() { Sfx.tap(); Run.start(Sc.plan(S), { lesson: true, sci: true }); }
  /* The same kind of practice again, whichever it was. */
  function again() {
    const r = Run.round, q = Run.maths ? M.plan(S) : Run.sci ? Sc.plan(S) : r.startsWith('maths:') ? M.round(r.slice(6)) : r.startsWith('sci:') ? Sc.round(r.slice(4)) : r ? E.planRound(S, r) : E.planLesson(S);
    if (q.length) Run.start(q, { lesson: !r, maths: Run.maths, sci: Run.sci, round: r }); else { show('home'); renderHome(); }
  }

  /* ================= grown-ups ================= */
  let pDay = E.dayKey();
  const heDate = k => { const [y, m, d] = k.split('-'); return d + '.' + m; };
  function renderParent() {
    syncChip();
    const todayK = E.dayKey(), keys = []; for (let i = 0; i < 14; i++) { const d = new Date(); d.setDate(d.getDate() - i); keys.push(E.dayKey(d)); }
    if (!keys.includes(pDay)) pDay = todayK;
    const dbox = $('#pDays'); dbox.textContent = '';
    keys.forEach(k => { const d = Store.days[k], b = el('button', (k === pDay ? 'on' : '') + (d && d.n ? '' : ' empty'), k === todayK ? 'היום' : heDate(k)); b.type = 'button'; b.onclick = () => { pDay = k; renderParent(); }; dbox.append(b); });
    const day = Store.days[pDay] || E.newDay(pDay, S.unit), rep = E.report(day, S);
    $('#pDayTitle').textContent = pDay === todayK ? 'הדוח של היום' : 'הדוח של ' + heDate(pDay);
    const tl = $('#pTiles'); tl.textContent = '';
    [[rep.mins, 'דקות תרגול'], [day.n, 'תרגילים'], [day.n ? rep.pct + '%' : '–', 'הצלחה בניסיון ראשון'], [S.streak || 0, 'ימים ברצף']].forEach(([v, l]) => { const s = el('div', 'stat'); s.append(el('b', '', String(v)), el('span', '', l)); tl.append(s); });
    const cb = $('#pCats'); cb.textContent = '';
    rep.cats.forEach(c => { const r = el('div', 'cat'); r.append(el('span', '', c.icon + ' ' + c.he)); const bg = el('div', 'bar-bg'), i = el('i', c.pct >= 80 ? '' : c.pct >= 55 ? 'mid' : 'low'); i.style.width = c.pct + '%'; bg.append(i); r.append(bg, el('span', 'num', `${c.ok}/${c.n} · ${c.pct}%`)); cb.append(r); });
    if (!rep.cats.length) cb.append(el('p', 'note', 'אין נתוני תרגול ליום הזה.'));
    const lb = $('#pLists'); lb.textContent = '';
    const list = (title, items, cls) => { if (!items.length) return; const d = el('div', 'list'); d.append(el('b', '', title)); items.forEach(x => { const p = el('span', 'pill ' + cls, x.text); if (x.note) p.append(' ', el('small', '', x.note)); d.append(p); }); lb.append(d); };
    const short = id => ({ form: 'כתיבה', gpc: 'צליל', vowel: 'תנועה', read: 'קריאה', spell: 'איות', tricky: 'חריגה', sent: 'משפט' }[id] || '');
    list('נרכש היום:', rep.won.slice(0, 24).map(x => ({ text: x.text, note: short(x.cat) })), 'good');
    list('לחזק:', rep.hard.slice(0, 24).map(x => ({ text: x.text, note: short(x.cat) + (x.n > 1 ? ' ×' + x.n : '') })), 'weak');
    list('היפוכי אותיות:', rep.revs.map(r => ({ text: r[0], note: '×' + r[1] })), 'weak');
    list('הערות כתיבה:', rep.tips.map(tp => ({ text: '×' + tp[1], note: E.TIP_HE[tp[0]] || tp[0] })), '');
    if (day.mic[0] || day.self) lb.append(el('p', 'note', `קריאה בקול: ${day.mic[1]} מתוך ${day.mic[0]} אומתו במיקרופון, ${day.self} בבדיקה עצמית.` + (day.ai ? ` Claude אישר ${day.ai} כתיבות שהבדיקה המקומית פסלה.` : '')));
    const ab = $('#pAdvice'); ab.textContent = ''; rep.advice.forEach(a => ab.append(el('p', '', a)));
    $('#pCopy').onclick = async b => { try { await navigator.clipboard.writeText(rep.text); $('#pCopy').textContent = 'הועתק ✓'; } catch (e) { $('#pCopy').textContent = 'ההעתקה נחסמה – אפשר לסמן את הטקסט ידנית'; const o = $('#pAiOut'); o.hidden = false; o.textContent = rep.text; o.style.whiteSpace = 'pre-wrap'; } };
    $('#pCopy').textContent = 'העתקת הדוח (לוואטסאפ)';
    const ai = $('#pAi'); ai.hidden = !S.set.ai; $('#pAiOut').hidden = true;
    ai.onclick = async () => {
      const out = $('#pAiOut'); out.hidden = false; out.style.whiteSpace = 'pre-wrap'; out.textContent = 'Claude כותב סיכום…';
      try {
        const sample = await cap('sample'); if (!sample) throw 0;
        const r = await sample('את/ה מורה מנוסה לקריאה וכתיבה בשיטה הבריטית (phonics). להלן דוח יומי אוטומטי של ילדה שלומדת אנגלית כשפה שנייה ומתכוננת ל-Year 2. כתוב/כתבי להורה סיכום קצר בעברית: 3–4 משפטים על מה הלך טוב ומה דורש חיזוק, ועוד שתי פעילויות קונקרטיות של חמש דקות לבית. בלי כותרות ובלי רשימות ארוכות.\n\n' + rep.text, { cache: false });
        out.textContent = r.text || 'לא התקבלה תשובה.';
      } catch (e) { out.textContent = 'לא ניתן לקבל סיכום כרגע.'; }
    };
    // road
    $('#pLevel').textContent = rep.levelHe; $('#pRoad').style.width = Math.round(rep.road * 100) + '%';
    $('#pRoadNote').textContent = `יחידה ${S.unit + 1} מתוך ${UNITS.length} · ${Math.round(rep.road * 100)}% מהדרך · ${Object.values(S.items).filter(i => i[0] >= E.MASTERED).length} פריטים נשלטים`;
    const ub = $('#pUnit'); ub.textContent = '';
    const row = (label, pair) => { if (!pair[1]) return; const r = el('div', 'cat'); r.append(el('span', '', label)); const bg = el('div', 'bar-bg'), i = el('i'); i.style.width = Math.min(100, Math.round(pair[0] / pair[1] * 100)) + '%'; bg.append(i); r.append(bg, el('span', 'num', `${Math.min(pair[0], pair[1])}/${pair[1]}`)); ub.append(r); };
    ub.append(el('p', 'note', 'מה נדרש כדי לסיים את היחידה הנוכחית (' + rep.unit.title.replace(/_/g, '-') + '):'));
    row('צלילים חדשים', rep.prog.g); row('מילים שנקראו נכון', rep.prog.r); row('מילים שנכתבו נכון', rep.prog.w);
    renderChart(keys.slice().reverse());
    // settings
    $('#sName').value = S.name; $('#sRate').value = S.set.rate; $('#sAi').checked = !!S.set.ai;
    const su = $('#sUnit'); su.textContent = ''; UNITS.forEach((x, i) => { const o = el('option', '', `${i + 1}. ${x.title.replace(/_/g, '-')} (${C.STAGES[x.stage].name})`); o.value = i; su.append(o); }); su.value = S.unit;
    const sm = $('#sMu'); sm.textContent = ''; M.SKILLS.forEach((x, i) => { const o = el('option', '', `${i + 1}. ${x.title} · ${x.he}`); o.value = i; sm.append(o); }); sm.value = M.mu(S);
    const ss = $('#sSu'); ss.textContent = ''; Sc.TOPICS.forEach((x, i) => { const o = el('option', '', `${i + 1}. ${x.title} · ${x.he.split(' – ')[0]}`); o.value = i; ss.append(o); }); ss.value = Sc.su(S);
    fillVoices();
    const lt = $('#sLetters'); lt.textContent = '';
    [...Gl.LOWER + Gl.UPPER].forEach(ch => { const key = (Gl.UPPER.includes(ch) ? 'F_' : 'f_') + ch, b = el('button', (S.items[key] || [0])[0] >= E.MASTERED ? 'known' : '', ch); b.type = 'button'; b.onclick = () => Run.start([{ k: 'form', ch, key, teach: true }], { round: 'letters' }); lt.append(b); });
    $('#sMicNote').textContent = SR ? 'לוחצים, מאשרים גישה, ואומרים מילה באנגלית. באישור הראשון הדף נטען מחדש.' : 'הדפדפן הזה לא תומך בזיהוי דיבור. הקריאה תיבדק בבדיקה עצמית. ב-iPad יש לפתוח ב-Safari.';
  }
  function fillVoices() {
    const sel = $('#sVoice'); if (!sel) return; sel.textContent = '';
    Voice.list.forEach(v => { const o = el('option', '', v.name.replace(/\s*\(.*$/, '') + (Voice.grade(v) > 1 ? ' · איכות גבוהה' : ' · בסיסי')); o.value = v.name; sel.append(o); });
    if (Voice.v) sel.value = Voice.v.name;
    const best = Voice.list.length ? Voice.grade(Voice.list[0]) : 0;
    $('#sVoiceNote').textContent = best > 1 ? 'נבחר קול בריטי באיכות גבוהה.'
      : (best ? 'במכשיר מותקן רק קול בריטי בסיסי, והוא נשמע עמום. ' : 'לא נמצא קול בריטי במכשיר. ')
        + 'לקול ברור: הגדרות ה-iPad ‹ נגישות ‹ תוכן מוקרא (Spoken Content / Read & Speak) ‹ קולות ‹ אנגלית ‹ אנגלית (בריטניה) ‹ לבחור Serena או Kate ולהוריד את הגרסה Premium או Enhanced. אחר כך לסגור ולפתוח את המשחק – הוא יבחר בקול החדש לבד.';
  }
  function renderChart(keys) {
    const W = 520, H = 190, L = 34, R = 34, T = 12, B = 26, pw = W - L - R, ph = H - T - B, n = keys.length;
    const rows = keys.map(k => { const d = Store.days[k]; return { k, mins: d ? d.ms / 60000 : 0, pct: d && d.n ? d.ok / d.n * 100 : null }; });
    const top = Math.max(10, Math.ceil(Math.max(...rows.map(r => r.mins)) / 5) * 5), bw = pw / n;
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="דקות תרגול ואחוז הצלחה ב-14 הימים האחרונים">`;
    [0, 0.5, 1].forEach(f => { const y = T + ph * (1 - f); s += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="${css('--rule')}"/><text x="${L - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="${css('--ink-soft')}">${Math.round(top * f)}</text><text x="${W - R + 6}" y="${y + 4}" font-size="11" fill="${css('--red')}">${Math.round(100 * f)}%</text>`; });
    rows.forEach((r, i) => { const h = ph * r.mins / top, x = L + i * bw + bw * 0.18; if (r.mins > 0) s += `<rect x="${x.toFixed(1)}" y="${(T + ph - h).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${css('--grass-deep')}"/>`; if (i % 2 === (n - 1) % 2) s += `<text x="${(L + i * bw + bw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="${css('--ink-soft')}">${heDate(r.k)}</text>`; });
    const pts = rows.map((r, i) => r.pct == null ? null : [L + i * bw + bw / 2, T + ph * (1 - r.pct / 100)]).filter(Boolean);
    if (pts.length > 1) s += `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="${css('--red')}" stroke-width="2.5" stroke-linejoin="round"/>`;
    pts.forEach((p, i) => { s += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i === pts.length - 1 ? 5 : 3.5}" fill="${css('--red')}" stroke="#fff" stroke-width="1.5"/>`; });
    $('#pChart').innerHTML = s + '</svg>';
  }
  function wireParent() {
    const hold = $('#toParent'); let timer = 0;
    const startHold = e => { e.preventDefault(); hold.classList.add('holding'); timer = setTimeout(() => { hold.classList.remove('holding'); show('parent'); renderParent(); Store.connect(); }, 1100); };
    const endHold = () => { clearTimeout(timer); hold.classList.remove('holding'); };
    hold.addEventListener('pointerdown', startHold); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => hold.addEventListener(ev, endHold));
    hold.addEventListener('keydown', e => { if (e.key === 'Enter') { show('parent'); renderParent(); } });
    $('#pBack').onclick = () => { show('home'); renderHome(); };
    $('#sName').addEventListener('change', e => { S.name = e.target.value.trim() || 'Shirly'; Store.touch(); });
    $('#sRate').addEventListener('change', e => { S.set.rate = +e.target.value; Store.touch(); Voice.speak('This is how fast I speak.'); });
    $('#sVoice').addEventListener('change', e => { S.set.voice = e.target.value; Voice.choose(); Store.touch(); Voice.speak('Hello! I am your British voice.'); });
    $('#sVoiceTest').onclick = () => Voice.speak(`Hello ${S.name}! Shall we read and write today?`);
    $('#sUnit').addEventListener('change', e => { S.unit = +e.target.value; Store.touch(); renderParent(); });
    $('#sMu').addEventListener('change', e => { S.mu = +e.target.value; Store.touch(); renderParent(); });
    $('#sSu').addEventListener('change', e => { S.su = +e.target.value; Store.touch(); renderParent(); });
    $('#sMic').onclick = async () => {
      const note = $('#sMicNote'); if (!SR) return;
      note.textContent = 'מקשיב… אמרו מילה באנגלית.'; Ear.off = false;
      const r = await Ear.listen(() => false, 5000);
      note.textContent = r.err && FATAL.includes(r.err) ? 'אין גישה למיקרופון (' + r.err + '). אם הופיעה בקשת אישור – לאשר ולנסות שוב אחרי שהדף נטען. באפליקציית Claude המיקרופון לא זמין; לפתוח ב-Safari.' : r.heard ? 'המיקרופון עובד. שמעתי: "' + r.heard + '"' : 'המיקרופון פתוח אבל לא נשמע דיבור. לנסות שוב קרוב יותר.';
      if (r.err && FATAL.includes(r.err)) Ear.off = true;
    };
    $('#sAi').addEventListener('change', async e => {
      const note = $('#sAiNote');
      if (!e.target.checked) { S.set.ai = false; Store.touch(); note.textContent = ''; renderParent(); return; }
      note.textContent = 'בודק חיבור ל-Claude…';
      try { const sample = await cap('sample'); if (!sample) throw 0; await withTimeout(sample('Reply with the single word: ready', { cache: false }), 20000); S.set.ai = true; note.textContent = 'פעיל. כל בדיקה כזו משתמשת במכסת Claude של החשבון.'; }
      catch (err) { S.set.ai = false; e.target.checked = false; note.textContent = 'לא זמין כאן (צריך לפתוח את הדף מתוך claude.ai ולאשר).'; }
      Store.touch(); $('#pAi').hidden = !S.set.ai;
    });
    let armed = 0;
    $('#sReset').onclick = async () => {
      const note = $('#sResetNote');
      if (Date.now() - armed > 6000) { armed = Date.now(); note.textContent = 'לחיצה נוספת תוך 6 שניות תמחק את כל ההתקדמות והדוחות. אי אפשר לשחזר.'; return; }
      armed = 0; await Store.reset(); S = Store.S; note.textContent = 'ההתקדמות נמחקה.'; renderParent();
    };
  }

  function refreshAll(changed) { S = Store.S; Voice.choose(); if (!changed) return; if (view === 'home') renderHome(); else if (view === 'parent') renderParent(); }

  /* ================= start ================= */
  function boot(saved) {
    Store.loadLocal(); S = Store.S; Voice.init();
    $('#startLesson').onclick = startLesson; $('#startMaths').onclick = startMaths; $('#startScience').onclick = startScience;
    $('#quit').onclick = () => { Run.q = []; show('home'); renderHome(); };
    $('#again').onclick = () => { if (Run.say) Run.say(); };
    $('#dHome').onclick = () => { show('home'); renderHome(); };
    $('#dMore').onclick = again;
    wireParent(); renderHome();
    if (saved && saved.run && saved.run.q && saved.run.q.length) Run.start(saved.run.q, saved.run);
    Store.connect();
    document.addEventListener('visibilitychange', () => { if (document.hidden) { Voice.stop(); Ear.stop(); Store.flush(); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (pad && pad.spec) pad.drawGuide(); });
    // the copy installed from its own website works offline; inside claude.ai service workers are not allowed
    if ('serviceWorker' in navigator && location.protocol === 'https:' && /\.github\.io$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ run: Run.snapshot() }));
  if (hot && hot.ready) hot.ready(d => boot(d || {})); else boot((hot && hot.data) || {});
  window.RoadY2 = { Store, Run, Pad, modelSVG, get pad() { return pad; }, show, renderParent, renderHome };
})();
