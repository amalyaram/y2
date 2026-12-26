/* engine.js — the learning algorithm: what each item's mastery is, what today's lesson holds,
   when a unit is finished, and the daily report for the parent. No DOM. */
(function (root) {
  'use strict';
  const C = root.Curriculum || require('./curriculum.js');
  const Gl = root.Glyphs || require('./glyphs.js');
  const M = root.Maths || require('./maths.js');
  const Sc = root.Science || require('./science.js');
  const { UNITS, STAGES } = C;

  /* Report categories. */
  const CATS = {
    form: { he: 'כתיבת אותיות (formation)', icon: '✏️' },
    gpc: { he: 'צלילים ואותיות (phonics)', icon: '🔤' },
    vowel: { he: 'תנועות (vowels)', icon: '🅰️' },
    read: { he: 'קריאה בקול', icon: '🎤' },
    spell: { he: 'איות וכתיבת מילים', icon: '📝' },
    tricky: { he: 'מילים חריגות (tricky words)', icon: '⭐' },
    sent: { he: 'משפטים – קריאה וכתיבה', icon: '💬' },
    math: { he: 'חשבון (maths)', icon: '🔢' },
    sci: { he: 'מדעים (science)', icon: '🔬' }
  };
  const CAT_OF = { form: 'form', gpc: 'gpc', vowel: 'vowel', read: 'read', alien: 'read', spell: 'spell', tread: 'tricky', twrite: 'tricky', sread: 'sent', swrite: 'sent', math: 'math', nform: 'math', sq: 'sci', sword: 'sci' };
  const GAP = [0, 0, 1, 2, 4, 8];          // days before an item in box b comes back
  const MASTERED = 3;
  /* She starts with every single-letter sound up to h b f l in play (bed, dog, sun…), not on s a t p alone:
     the first set has five words, which made every lesson the same. Skipped sounds come back as revision. */
  const START_UNIT = 4;
  const low = w => C.plain(w).toLowerCase();
  const hasPic = w => !!C.EMOJI[low(w)];
  const tagOf = t => t.word ? low(t.word) : t.text || null;      // what a task is about, to keep one lesson from repeating itself

  const dayNum = d => { d = d || new Date(); return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); };
  const dayKey = d => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  function newState() {
    return { v: 1, name: 'Shirly', unit: START_UNIT, stars: 0, stickers: [], streak: 0, lastDay: '', lessons: 0, set: { rate: 0.95, voice: '', ai: false, v: 2 }, items: {}, rev: 0, pl: 1, mu: 0, su: 0 };
  }
  function newDay(key, unit) {
    return { d: key, n: 0, ok: 0, ms: 0, lessons: 0, unit: unit || 0, k: {}, mic: [0, 0], self: 0, ai: 0, hard: {}, won: [], rev: {}, tips: {} };
  }

  /* ---------- item pools ---------- */
  const introduced = [];   // per unit: letters first met there
  (function () {
    const seen = new Set();
    UNITS.forEach(u => {
      const fresh = [];
      u.gr.forEach(g => [...g.replace('_', '')].forEach(ch => { if (!seen.has(ch)) { seen.add(ch); fresh.push(ch); } }));
      introduced.push(fresh.concat([...(u.caps || '')]));
    });
  })();

  function wordFor(g, ui, rnd, used) {
    let own = [], other = [];
    for (let k = 0; k <= ui; k++) UNITS[k].words.forEach(w => {
      const sg = C.segment(w); if (!sg) return;
      const at = sg.findIndex(x => x.g === g); if (at < 0) return;
      (UNITS[k].gr.includes(g) ? own : other).push({ word: w, seg: at });
    });
    let list = own.length ? own : other; if (!list.length) return null;
    if (used) { const free = list.filter(x => !used.has(low(x.word))); if (free.length) list = free; }
    return list.map(x => ({ x, r: rnd() * (hasPic(x.word) ? 0.6 : 1) })).sort((a, b) => a.r - b.r)[0].x;   // words with a picture come up more often
  }
  function vowelSeg(w) {
    const sg = C.segment(w); if (!sg) return -1;
    return sg.findIndex(x => C.VOWEL_GR.has(x.g));
  }

  /* All candidate tasks of one kind from units 0..ui. Each: {k, key, u, ...}. */
  function pool(kind, ui, rnd) {
    const out = [];
    for (let k = 0; k <= ui; k++) {
      const u = UNITS[k];
      if (kind === 'form') introduced[k].forEach(ch => out.push({ k: 'form', ch, key: (Gl.UPPER.includes(ch) ? 'F_' : 'f_') + ch, u: k }));
      else if (kind === 'gpc') u.gr.forEach(g => out.push({ k: 'gpc', g, key: 'g_' + g, u: k }));
      else if (kind === 'vowel') u.words.forEach(w => { const s = vowelSeg(w); if (s >= 0 && C.plain(w).length <= 7) out.push({ k: 'vowel', word: w, seg: s, key: 'v_' + C.plain(w), u: k }); });
      else if (kind === 'read') u.words.forEach(w => out.push({ k: 'read', word: w, key: 'r_' + C.plain(w), u: k }));
      else if (kind === 'spell') u.words.forEach(w => { if (C.plain(w).length <= 9) out.push({ k: 'spell', word: w, key: 'w_' + C.plain(w), u: k }); });
      else if (kind === 'tread') u.tricky.forEach(w => out.push({ k: 'tread', word: w, key: 'tr_' + w, u: k }));
      else if (kind === 'twrite') u.tricky.forEach(w => out.push({ k: 'twrite', word: w, key: 'tw_' + w, u: k }));
      else if (kind === 'sread') u.sent.forEach((t, i) => out.push({ k: 'sread', text: t, key: 'sr_' + u.id + '_' + i, u: k }));
      else if (kind === 'swrite') u.sent.forEach((t, i) => { if (t.length <= 24) out.push({ k: 'swrite', text: t, key: 'sw_' + u.id + '_' + i, u: k }); });
      else if (kind === 'alien') u.alien.forEach(w => out.push({ k: 'alien', word: w, key: 'al_' + w, u: k }));
    }
    return out;
  }

  /* Choose n tasks: new work from the current unit first, with room kept for weak and due items. */
  /* used: words already in this lesson, so one word is not asked three ways in a row. */
  function pick(S, kind, n, ui, today, rnd, skip, used) {
    if (n <= 0) return [];
    let cands = pool(kind, ui, rnd).filter(t => !(skip && skip.has(t.key)));
    if (used) { const free = cands.filter(t => !used.has(tagOf(t))); if (free.length >= n) cands = free; }
    const pri = t => {
      const it = S.items[t.key];
      if (!it) return t.u === ui ? 0 : 2;                          // never met, from an earlier unit: revise it
      if (it[3] === today && it[0] >= 2) return 5;                 // done well today already
      if (it[0] < MASTERED) return 1;
      return today - it[3] >= GAP[Math.min(5, it[0])] ? 2 : 4;
    };
    const rows = cands.map((t, i) => ({ t, p: pri(t), r: rnd() * (t.word && hasPic(t.word) ? 0.6 : 1), i, box: (S.items[t.key] || [0])[0] }));
    const order = (a, b) => a.p - b.p || (a.p === 0 && kind !== 'read' && kind !== 'spell' && kind !== 'vowel' ? a.i - b.i : a.p === 1 ? a.box - b.box || a.r - b.r : a.r - b.r);
    rows.sort(order);
    const fresh = rows.filter(r => r.p === 0), review = rows.filter(r => r.p === 1 || r.p === 2), rest = rows.filter(r => r.p > 2);
    const keep = review.length ? Math.max(n >= 3 ? 1 : 0, Math.floor(n / 3)) : 0;
    const chosen = fresh.slice(0, n - keep).concat(review).slice(0, n);
    for (const r of rest) { if (chosen.length >= n) break; chosen.push(r); }
    return chosen.map(r => finish(r.t, ui, rnd, used)).filter(Boolean);
  }
  function finish(t, ui, rnd, used) {
    if (t.k === 'gpc') { const w = wordFor(t.g, ui, rnd, used); if (!w) return null; t = Object.assign({}, t, w); }
    if (used && tagOf(t)) used.add(tagOf(t));
    return t;
  }

  const RECIPE = [['form', 2], ['gpc', 3], ['read', 3], ['vowel', 2], ['spell', 3], ['tread', 1], ['twrite', 1], ['alien', 1], ['sread', 1], ['swrite', 1]];
  function planLesson(S, today, rnd) {
    rnd = rnd || Math.random; today = today == null ? dayNum() : today;
    const ui = S.unit, got = {}, used = new Set();
    RECIPE.forEach(([k, n]) => {
      if (k === 'swrite' && ui < 4) n = 0;
      if (k === 'alien' && ui < 1) n = 0;
      got[k] = pick(S, k, n, ui, today, rnd, null, used);
    });
    // a unit with no new sounds (blends, endings) gives its room to reading and spelling
    const spare = (3 - got.gpc.length) + (2 - got.form.length);
    if (spare > 0) {
      const seen = new Set([...got.read, ...got.spell].map(t => t.key));
      got.read = got.read.concat(pick(S, 'read', Math.ceil(spare / 2), ui, today, rnd, seen, used));
      got.spell = got.spell.concat(pick(S, 'spell', Math.floor(spare / 2), ui, today, rnd, seen, used));
    }
    const out = [];
    ['form', 'gpc', 'read', 'vowel', 'spell', 'tread', 'twrite', 'alien', 'sread', 'swrite'].forEach(k => out.push(...got[k]));
    return out;
  }
  const ROUND = { letters: [['form', 5]], sounds: [['gpc', 6]], vowels: [['vowel', 6]], reading: [['read', 5], ['alien', 1]], spelling: [['spell', 5]], tricky: [['tread', 3], ['twrite', 3]], sentences: [['sread', 3], ['swrite', 2]] };
  function planRound(S, name, today, rnd) {
    rnd = rnd || Math.random; today = today == null ? dayNum() : today;
    let out = []; const used = new Set();
    (ROUND[name] || []).forEach(([k, n]) => { out = out.concat(pick(S, k, n, S.unit, today, rnd, null, used)); });
    return out;
  }

  /* ---------- marking ---------- */
  /* Returns true when the item has just become mastered. */
  function answer(S, task, firstTry, today) {
    today = today == null ? dayNum() : today;
    const it = S.items[task.key] || [0, 0, 0, today], was = it[0];
    if (firstTry) { it[2]++; it[0] = it[1] === 0 ? 2 : Math.min(5, it[0] + 1); } else it[0] = Math.max(0, it[0] - 1);
    it[1]++; it[3] = today; S.items[task.key] = it;
    return was < MASTERED && it[0] >= MASTERED;
  }

  function unitProgress(S, ui) {
    const u = UNITS[ui], okAt = (key, b) => { const it = S.items[key]; return it && it[2] > 0 && it[0] >= b; };
    const g = u.gr.filter(x => okAt('g_' + x, 2)).length, gNeed = Math.ceil(u.gr.length * 0.8);
    const r = u.words.filter(w => okAt('r_' + C.plain(w), 1)).length, rNeed = Math.min(5, u.words.length);
    const w = u.words.filter(x => okAt('w_' + C.plain(x), 1)).length, wNeed = Math.min(5, u.words.filter(x => C.plain(x).length <= 9).length);
    const parts = [[g, gNeed], [r, rNeed], [w, wNeed]].filter(p => p[1] > 0);
    const pct = parts.reduce((a, p) => a + Math.min(1, p[0] / p[1]), 0) / parts.length;
    return { g: [g, gNeed], r: [r, rNeed], w: [w, wNeed], pct, done: parts.every(p => p[0] >= p[1]) };
  }
  function maybeAdvance(S) {
    if (S.unit < UNITS.length - 1 && unitProgress(S, S.unit).done) { S.unit++; return true; }
    return false;
  }
  /* 0..1 along the whole road to Year 2. */
  function roadPct(S) { return Math.min(1, (S.unit + unitProgress(S, S.unit).pct) / UNITS.length); }

  function label(key) {
    const i = key.indexOf('_'), pre = key.slice(0, i), rest = key.slice(i + 1);
    if (pre === 'm' || pre === 'n') return M.label(key);
    if (pre === 'sc' || pre === 'scw') return Sc.label(key);
    if (pre === 'sr' || pre === 'sw') { const [uid, n] = rest.split('_'); const u = UNITS.find(x => x.id === uid); return u ? u.sent[+n] : rest; }
    return rest.replace('_', '-');
  }
  const KIND_OF_KEY = { f: 'form', F: 'form', g: 'gpc', v: 'vowel', r: 'read', al: 'read', w: 'spell', tr: 'tricky', tw: 'tricky', sr: 'sent', sw: 'sent', m: 'math', n: 'math', sc: 'sci', scw: 'sci' };
  const catOfKey = key => KIND_OF_KEY[key.slice(0, key.indexOf('_'))];

  /* info: {ms, mic:true|false|undefined, self, ai, rev:[chars], tips:[names]} */
  function logAnswer(day, task, firstTry, info, becameMastered) {
    info = info || {};
    const cat = CAT_OF[task.k];
    day.n++; if (firstTry) day.ok++;
    day.ms += Math.min(120000, Math.max(0, info.ms || 0));
    const c = day.k[cat] || (day.k[cat] = [0, 0]); c[0]++; if (firstTry) c[1]++;
    if (info.mic) { day.mic[0]++; if (firstTry) day.mic[1]++; }
    if (info.self) day.self++;
    if (info.ai) day.ai++;
    if (!firstTry) day.hard[task.key] = (day.hard[task.key] || 0) + 1;
    if (becameMastered && day.won.length < 60 && !day.won.includes(task.key)) day.won.push(task.key);
    (info.rev || []).forEach(ch => { day.rev[ch] = (day.rev[ch] || 0) + 1; });
    (info.tips || []).forEach(t => { day.tips[t] = (day.tips[t] || 0) + 1; });
  }

  /* ---------- the parent's daily report (Hebrew) ---------- */
  const TIP_HE = { tall: 'אותיות גבוהות (b d h k l t ואותיות גדולות) לא מגיעות עד הקו העליון', short: 'אותיות קטנות נכתבות גבוהות מדי', tail: 'זנב האות (g j p q y) לא יורד מתחת לשורה', line: 'האות לא יושבת על השורה', dot: 'שכחה נקודה ב-i / j' };
  const pc = (a, b) => b ? Math.round(a / b * 100) : 0;
  function levelHe(S) {
    const u = UNITS[S.unit];
    return STAGES[u.stage].he;
  }
  function report(day, S) {
    const u = UNITS[S.unit], prog = unitProgress(S, S.unit);
    const mins = Math.round(day.ms / 60000);
    const cats = Object.keys(CATS).filter(k => day.k[k]).map(k => ({ id: k, he: CATS[k].he, icon: CATS[k].icon, n: day.k[k][0], ok: day.k[k][1], pct: pc(day.k[k][1], day.k[k][0]) }));
    const hard = Object.entries(day.hard).sort((a, b) => b[1] - a[1]).map(([key, n]) => ({ key, cat: catOfKey(key), text: label(key), n }));
    const won = day.won.map(key => ({ key, cat: catOfKey(key), text: label(key) }));
    const revs = Object.entries(day.rev).sort((a, b) => b[1] - a[1]);
    const tips = Object.entries(day.tips).sort((a, b) => b[1] - a[1]);
    const advice = [];
    if (!day.n) advice.push('היום עדיין לא היה תרגול. שיעור יומי אחד לוקח כ-10–15 דקות.');
    else {
      const weak = cats.filter(c => c.n >= 2 && c.pct < 60).sort((a, b) => a.pct - b.pct)[0];
      if (weak) advice.push({ sci: 'מדעים: לדבר על זה בחיי היום-יום – ממה עשוי הכיסא? איזו עונה עכשיו? איזו חיה זו ומה היא אוכלת? באנגלית, במילים מהסרטונים.', math: 'חשבון: לתרגל עם חפצים אמיתיים (קוביות, פסטה, מטבעות) – לספור קדימה ואחורה בקול, ולהראות חיבור וחיסור בידיים לפני שכותבים.', form: 'כדאי לתרגל יחד כתיבת אותיות: להתחיל תמיד מהנקודה הירוקה ולומר בקול את הכיוון ("round, up, and down").', gpc: 'לחזק את הקשר צליל–אות: לשאול במהלך היום "באיזה צליל מתחילה המילה…?"', vowel: 'לחזק תנועות: להאריך את הצליל האמצעי במילה (c-aaa-t) ולשאול איזו אות שומעים.', read: 'קריאה בקול: לקרוא יחד ספר קצר, ולתת לה "ללחוץ" על כל צליל ואז לחבר (sound it out, then blend).', spell: 'איות: לבקש ממנה "לספור צלילים על האצבעות" לפני הכתיבה (c-a-t = שלושה צלילים).', tricky: 'מילים חריגות נלמדות בצילום: Look – Say – Cover – Write – Check. שתיים–שלוש מילים ביום על פתק במקרר.', sent: 'משפטים: להזכיר – אות גדולה בהתחלה, רווח אצבע בין מילים, נקודה בסוף.' }[weak.id]);
      if (revs.length) advice.push('נצפו היפוכי אותיות (' + revs.map(r => r[0]).join(', ') + '). זה תקין בגיל הזה; עוזר לתרגל את שתי האותיות בנפרד, כל אחת עם משפט הכיוון שלה.');
      if (pc(day.ok, day.n) >= 90 && day.n >= 10) advice.push('הצלחה גבוהה מאוד היום – האלגוריתם יקדם אותה מהר יותר לחומר חדש.');
      if (day.self > day.mic[0] && day.self >= 3) advice.push('רוב הקריאה נבדקה בבדיקה עצמית ולא במיקרופון. כדאי לשבת לידה מדי פעם ולהקשיב.');
      if (!advice.length) advice.push('להמשיך באותו קצב – שיעור אחד ביום.');
    }
    const L = [];
    L.push('📘 דוח יומי – ' + S.name + ' · ' + day.d.split('-').reverse().join('.'));
    if (!day.n) L.push('לא היה תרגול ביום הזה.');
    else {
      L.push('⏱ ' + mins + ' דק׳ תרגול · ' + day.n + ' תרגילים · ' + pc(day.ok, day.n) + '% הצלחה בניסיון ראשון' + (day.lessons ? ' · ' + day.lessons + ' שיעורים הושלמו' : ''));
      L.push('');
      L.push('לפי תחום:');
      cats.forEach(c => L.push(c.icon + ' ' + c.he + ': ' + c.ok + '/' + c.n + ' (' + c.pct + '%)'));
      if (day.mic[0] || day.self) L.push('🎙 קריאה בקול: ' + day.mic[1] + ' מתוך ' + day.mic[0] + ' אומתו במיקרופון' + (day.self ? ', ' + day.self + ' בבדיקה עצמית' : ''));
      if (won.length) L.push('💪 נרכש היום: ' + won.slice(0, 14).map(w => w.text).join(', '));
      if (hard.length) L.push('🔁 לחזק: ' + hard.slice(0, 12).map(h => h.text).join(', '));
      if (revs.length) L.push('↔️ היפוכי אותיות: ' + revs.map(r => r[0] + ' ×' + r[1]).join(', '));
      if (tips.length) L.push('📏 הערות כתיבה: ' + tips.map(t => (TIP_HE[t[0]] || t[0]) + ' ×' + t[1]).join('; '));
    }
    L.push('');
    L.push('🎯 רמה: ' + levelHe(S));
    L.push('יחידה ' + (S.unit + 1) + ' מתוך ' + UNITS.length + ' (' + u.title + ') · ' + Math.round(prog.pct * 100) + '% מהיחידה · ' + Math.round(roadPct(S) * 100) + '% מהדרך ל-Year 2');
    L.push('🔢 חשבון: שלב ' + (M.mu(S) + 1) + ' מתוך ' + M.SKILLS.length + ' (' + M.SKILLS[M.mu(S)].title + ') · ' + Math.round(M.roadPct(S) * 100) + '% מהדרך');
    L.push('🔬 מדעים: נושא ' + (Sc.su(S) + 1) + ' מתוך ' + Sc.TOPICS.length + ' (' + Sc.TOPICS[Sc.su(S)].title + ') · ' + Math.round(Sc.roadPct(S) * 100) + '% מהדרך');
    L.push('');
    advice.forEach(a => L.push('💡 ' + a));
    return { mins, pct: pc(day.ok, day.n), cats, hard, won, revs, tips, advice, text: L.join('\n'), levelHe: levelHe(S), unit: u, prog, road: roadPct(S) };
  }

  const api = { CATS, CAT_OF, MASTERED, START_UNIT, dayNum, dayKey, newState, newDay, pool, pick, planLesson, planRound, answer, unitProgress, maybeAdvance, roadPct, label, catOfKey, logAnswer, report, TIP_HE, introduced };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
