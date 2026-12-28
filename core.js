// منطق مشترك بين الاستمارة ولوحة التحكم: الأسماء، الصلات، الأعمار، كشف التكرار
(function (root) {
  var FEMALE = { 'زوجة': 1, 'بنت': 1, 'أخت': 1, 'عمة': 1, 'خالة': 1, 'زوجة ابن': 1, 'أم': 1, 'حفيدة': 1 };
  // أقارب النسب من جهة الأب، ومن عداهم مصاهرة أو خؤولة
  var BLOOD = { 'رب العائلة': 1, 'ابن': 1, 'بنت': 1, 'أخ': 1, 'أخت': 1, 'عم': 1, 'عمة': 1, 'أب': 1, 'حفيد': 1, 'حفيدة': 1 };
  var UP = { 'ابن': 0, 'بنت': 0, 'أخ': 1, 'أخت': 1, 'عم': 2, 'عمة': 2, 'أب': 2 };
  var HEAD = 'رب العائلة';

  function clean(s) {
    return String(s || '').replace(/[^\u0621-\u064A\u066E-\u06D3A-Za-z\s]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  }
  function tokens(s) {
    var w = clean(s).split(' ').filter(function (x) { return x && !/^(بن|ابن|بنت)$/.test(x); }), out = [];
    for (var i = 0; i < w.length; i++) {
      if (/^(عبد|أبو|ابو)$/.test(w[i]) && w[i + 1]) { out.push(w[i] + ' ' + w[i + 1]); i++; }
      else if (/^(الدين|الله|العابدين)$/.test(w[i]) && out.length) out[out.length - 1] += ' ' + w[i];
      else out.push(w[i]);
    }
    return out;
  }
  function norm(t) {
    return t.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ـ/g, '').replace(/\s/g, '');
  }
  function fullName(rel, typed, head, headSex) {
    var t = tokens(typed), up = UP[rel];
    if (up === undefined || (up === 0 && headSex === 'أنثى')) return t.join(' ');
    var base = tokens(head).slice(up);
    if (!base.length) return t.join(' ');
    if (t.length === 1) return t.concat(base).join(' ');
    if (norm(t[1]) === norm(base[0]) && t.length < base.length + 1) return [t[0]].concat(base).join(' ');
    return t.join(' ');
  }
  function key(full) {
    var t = tokens(full).map(norm);
    while (t.length > 1 && /^ال.+ي$/.test(t[t.length - 1])) t.pop(); // حذف اللقب
    return t.slice(0, 3);
  }
  function sexOf(rel, headSex) { return rel === HEAD ? headSex : FEMALE[rel] ? 'أنثى' : 'ذكر'; }

  // العائلة: {id, h, s, b, m:[[اسم, صلة, مواليد]], c, u, x}
  function people(fams, year) {
    var out = [];
    fams.forEach(function (f, fi) {
      function add(name, rel, b, i) {
        var full = rel === HEAD ? tokens(name).join(' ') : fullName(rel, name, f.h, f.s);
        out.push({ pid: f.id + ':' + i, fid: f.id, no: f.no || fi + 1, i: i, head: f.h, name: name, full: full, rel: rel, sex: sexOf(rel, f.s), birth: +b, age: Math.max(0, year - b), blood: !!BLOOD[rel], dup: false });
      }
      add(f.h, HEAD, f.b, 0);
      f.m.forEach(function (m, i) { add(m[0], m[1], m[2], i + 1); });
    });
    return out;
  }
  // تكرار مؤكد: الاسم الثلاثي نفسه والجنس نفسه والمواليد نفسها. مشتبه به: فرق المواليد 3 سنوات فأقل، أو اسم ثنائي
  function duplicates(ps, notdup) {
    var g = {}, exact = [], maybe = [];
    notdup = notdup || {};
    ps.forEach(function (p) {
      p.dup = false;
      var k = key(p.full); if (k.length < 2) return;
      var id = k.join(' ') + '|' + p.sex; (g[id] = g[id] || []).push(p);
    });
    Object.keys(g).forEach(function (id) {
      var list = g[id].slice().sort(function (a, b) { return a.birth - b.birth; }), run = [];
      if (list.length < 2) return;
      var strong = id.split('|')[0].split(' ').length >= 3;
      function flush() {
        if (run.length > 1) {
          var by = {}, short = function (l) { return id + '|' + l.map(function (p) { return p.fid.slice(0, 8) + ':' + p.i; }).sort().join(','); };
          run.forEach(function (p) { (by[p.birth] = by[p.birth] || []).push(p); });
          var order = function (a, b) { return (a.i ? 1 : 0) - (b.i ? 1 : 0) || a.no - b.no; };
          Object.keys(by).forEach(function (y) {
            var l = by[y].sort(order), fams = {}; l.forEach(function (p) { fams[p.fid] = 1; });
            if (l.length < 2 || notdup[short(l)]) return;
            if (strong) { l.slice(1).forEach(function (p) { p.dup = true; }); exact.push({ sig: short(l), list: l, exact: true }); }
            else if (Object.keys(fams).length > 1) maybe.push({ sig: short(l), list: l });
          });
          if (strong && Object.keys(by).length > 1 && !notdup[short(run)]) maybe.push({ sig: short(run), list: run.slice().sort(order) });
        }
        run = [];
      }
      list.forEach(function (p) {
        if (run.length && p.birth - run[run.length - 1].birth > 3) flush();
        run.push(p);
      });
      flush();
    });
    return { exact: exact, maybe: maybe };
  }
  function oddities(fams) {
    var out = [];
    fams.forEach(function (f) {
      f.m.forEach(function (m) {
        if ((m[1] === 'ابن' || m[1] === 'بنت') && m[2] - f.b < 14) out.push({ f: f, m: m, why: 'مواليد ' + m[1] + ' (' + m[2] + ') لا تتسق مع مواليد رب العائلة (' + f.b + ')' });
        if ((m[1] === 'أب' || m[1] === 'أم') && f.b - m[2] < 14) out.push({ f: f, m: m, why: 'مواليد ال' + m[1] + ' (' + m[2] + ') لا تتسق مع مواليد رب العائلة (' + f.b + ')' });
      });
    });
    return out;
  }
  var AGES = [['0 – 5', 0, 5], ['6 – 11', 6, 11], ['12 – 17', 12, 17], ['18 – 29', 18, 29], ['30 – 44', 30, 44], ['45 – 59', 45, 59], ['60 – 74', 60, 74], ['75 فأكثر', 75, 200]];
  function ageBand(a) { for (var i = 0; i < AGES.length; i++) if (a >= AGES[i][1] && a <= AGES[i][2]) return i; return 0; }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function count(n) { return n === 1 ? 'فرد واحد' : n === 2 ? 'فردان' : n % 100 >= 3 && n % 100 <= 10 ? n + ' أفراد' : n % 100 >= 11 ? n + ' فردا' : n + ' فرد'; }
  function newId() {
    var a = new Uint8Array(15), s = '';
    (root.crypto || {}).getRandomValues ? root.crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; });
    a.forEach(function (x) { s += (x < 16 ? '0' : '') + x.toString(16); });
    return s;
  }
  function api(body) {
    var c = root.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, 40000);
    return fetch(root.JARD.API, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: c ? c.signal : undefined })
      .then(function (r) { return r.json(); }).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
  }
  // رسوم الأشخاص
  function person(kind) {
    var skin = '#E9B48A', b = '';
    if (kind === 'man' || kind === 'old')
      b = '<path d="M8 60c0-13 10-19 24-19s24 6 24 19z" fill="' + (kind === 'old' ? '#6B4A2B' : '#12665A') + '"/><path d="M27 41h10l-5 9z" fill="#fff"/><path d="M13 46c-2-14 0-36 19-36s21 22 19 36l-9-7H22z" fill="#fff" stroke="#D6CDBB" stroke-width="1.5"/><circle cx="32" cy="29" r="11" fill="' + skin + '"/><path d="M19 21c5-5 21-5 26 0l-1 4c-6-4-18-4-24 0z" fill="#1C1C1C"/>' +
        (kind === 'old' ? '<path d="M22 32c1 11 6 14 10 14s9-3 10-14c-4 4-16 4-20 0z" fill="#EDEDED"/>' : '<path d="M22 32c1 7 6 9 10 9s9-2 10-9c-4 4-16 4-20 0z" fill="#3A2A20"/>');
    else if (kind === 'woman' || kind === 'oldw')
      b = '<path d="M7 60c0-17 10-24 25-24s25 7 25 24z" fill="' + (kind === 'oldw' ? '#2B2B2B' : '#8E2F55') + '"/><path d="M32 8c13 0 18 11 17 23 0 9-7 15-17 15s-17-6-17-15C14 19 19 8 32 8z" fill="' + (kind === 'oldw' ? '#444' : '#B8446F') + '"/><ellipse cx="32" cy="28" rx="10.5" ry="12" fill="' + skin + '"/><path d="M27 34q5 4 10 0" fill="none" stroke="#8A3B2A" stroke-width="2" stroke-linecap="round"/>';
    else if (kind === 'boy')
      b = '<path d="M12 60c0-12 8-17 20-17s20 5 20 17z" fill="#2F6FDE"/><circle cx="32" cy="29" r="13" fill="' + skin + '"/><path d="M18 29c-2-14 6-19 14-19s16 5 14 19c-2-6-5-9-9-9-7 1-15 1-19 9z" fill="#3A2417"/><path d="M27 35q5 4 10 0" fill="none" stroke="#8A3B2A" stroke-width="2" stroke-linecap="round"/>';
    else
      b = '<path d="M12 60c0-12 8-17 20-17s20 5 20 17z" fill="#E8862E"/><path d="M15 44c-3-22 4-34 17-34s20 12 17 34c-4 2-8 0-8-4V24H23v16c0 4-4 6-8 4z" fill="#4A2A18"/><circle cx="32" cy="29" r="11.5" fill="' + skin + '"/><path d="M20 27c1-9 23-9 24 0-7-1-10-3-12-6-2 3-6 5-12 6z" fill="#4A2A18"/><circle cx="46" cy="16" r="4" fill="#E23E57"/><path d="M27 35q5 4 10 0" fill="none" stroke="#8A3B2A" stroke-width="2" stroke-linecap="round"/>';
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' + b + '<circle cx="28" cy="28" r="1.5" fill="#222"/><circle cx="36" cy="28" r="1.5" fill="#222"/></svg>';
  }
  var KIND = { 'رب العائلة': 'man', 'زوجة': 'woman', 'ابن': 'boy', 'بنت': 'girl', 'أخ': 'man', 'أخت': 'woman', 'عم': 'old', 'خال': 'old', 'عمة': 'oldw', 'خالة': 'oldw', 'زوجة ابن': 'woman', 'زوج بنت': 'man', 'أب': 'old', 'أم': 'oldw', 'حفيد': 'boy', 'حفيدة': 'girl' };
  function icon(rel, headSex) { return person(rel === HEAD && headSex === 'أنثى' ? 'woman' : KIND[rel] || 'man'); }

  root.Core = { HEAD: HEAD, UP: UP, clean: clean, tokens: tokens, fullName: fullName, key: key, people: people, duplicates: duplicates, oddities: oddities, AGES: AGES, ageBand: ageBand, esc: esc, newId: newId, count: count, api: api, icon: icon, maxYear: function () { return Math.max(2026, new Date().getFullYear()); } };
  if (typeof module !== 'undefined') module.exports = root.Core;
})(typeof window !== 'undefined' ? window : globalThis);
