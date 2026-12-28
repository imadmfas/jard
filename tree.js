// شجرة النسب: بناؤها من سجلات الجرد، ثم رسمها بأشكال مختلفة
(function (W) {
  var C = W.Core, HEAD = C.HEAD, MALE = 'ذكر';
  function nm(t) { return C.tokens(t).map(function (x) { return x.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s/g, ''); }); }
  // سلسلة الاسم بلا لقب: [{n: كما كُتب, k: موحّد}]
  function chain(full) {
    var t = C.tokens(full), k = nm(full), o = t.map(function (x, i) { return { n: x, k: k[i] }; });
    while (o.length > 1 && /^ال.+ي$/.test(o[o.length - 1].k)) o.pop();
    return o;
  }
  function pre(a, b) { for (var i = 0; i < Math.min(a.length, b.length); i++) if (a[i].k !== b[i].k) return false; return true; }
  function join(c) { return c.map(function (x) { return x.k; }).join('|'); }

  /* ov: تعديلات المستخدم {معرّف: {p: الأب ('-' بلا أب), n: اسم, b: مواليد, d: متوفى, x: مخفي, s: دمج مع, new: 1, g: الجنس}} */
  function build(people, dups, ov) {
    var N = {}, alias = {}, list = [], byRec = {}, fam = {};
    function node(id, o) { o.id = id; o.kids = []; o.wives = []; o.ids = [id]; N[id] = o; alias[id] = id; list.push(o); return o; }
    function rid(p) { return p.fid.slice(0, 10) + '~' + nm(p.name).join('') + '~' + p.birth; }
    var lead = {}; dups.exact.forEach(function (g) { g.list.forEach(function (p) { lead[p.pid] = g.list[0].pid; }); });
    var recs = people.slice().sort(function (a, b) { return (lead[a.pid] && lead[a.pid] !== a.pid ? 1 : 0) - (lead[b.pid] && lead[b.pid] !== b.pid ? 1 : 0); });
    recs.forEach(function (p) {
      (fam[p.fid] = fam[p.fid] || {})[p.pid] = p; if (p.rel === HEAD) fam[p.fid].head = p;
      if (!p.blood && !lead[p.pid]) return;
      var L = lead[p.pid], o = L && byRec[L], id = rid(p);
      if (!o) { while (N[id]) id += '+'; o = node(id, { ch: chain(p.full), sex: p.sex, b: p.birth, real: true, rec: p, rs: [] }); }
      else { alias[id] = o.id; o.ids.push(id); }
      if (p.blood) o.rs.push(p); byRec[p.pid] = o;
    });
    // من ورد عند أهله بالنسب يدخل الشجرة، ومن ورد مصاهرة أو خؤولة وحدها لا يدخل
    list = list.filter(function (o) { if (o.rs.length) return true; delete N[o.id]; return false; });
    var reals = list.slice(), virt = [];
    function below(a, b) { for (var n = 0; b && n < 60; n++) { if (b === a) return true; b = b.pa; } return false; } // هل b من ذرية a
    function link(k, p) { if (k && p && !k.pa && !below(k, p)) k.pa = p; }
    function est(o) { if (o.b) return o.b; return o.eb || 0; }
    function ancestor(F, kid) { // يجد الأب صاحب السلسلة F أو ينشئه
      var id = 'v:' + (F.length > 1 ? join(F) : join(kid.ch) + '^'), eb = est(kid) ? est(kid) - 28 : 0;
      if (alias[id] && N[alias[id]]) { var h = N[alias[id]]; if (!h.b && eb && (!h.eb || eb < h.eb)) h.eb = eb; return h; }
      if (F.length > 1) {
        var ok = reals.filter(function (r) { var g = est(kid) - r.b; return r.sex === MALE && r !== kid && r.ch.length > 1 && pre(r.ch, F) && (!est(kid) || (g >= 14 && g <= 85)); });
        if (ok.length !== 1) { var full = ok.filter(function (r) { return r.ch.length >= 3 && F.length >= 3; }); if (full.length === 1) ok = full; }
        if (ok.length === 1) { alias[id] = ok[0].id; ok[0].ids.push(id); return ok[0]; }
        if (!ok.length) { var v = virt.filter(function (x) { return x.ch.length > 1 && pre(x.ch, F); }); if (v.length === 1) { alias[id] = v[0].id; v[0].ids.push(id); if (F.length > v[0].ch.length) v[0].ch = F; return v[0]; } }
      }
      var o = node(id, { ch: F, sex: MALE, b: 0, eb: eb, real: false }); virt.push(o); return o;
    }
    // 1: الصلات الصريحة داخل العائلة
    Object.keys(fam).forEach(function (fid) {
      var f = fam[fid], h = f.head && byRec[f.head.pid], ps = Object.keys(f).filter(function (k) { return k !== 'head'; }).map(function (k) { return f[k]; });
      if (!h || !N[h.id]) return;
      var dad = ps.filter(function (p) { return p.rel === 'أب'; })[0], sons = ps.filter(function (p) { return p.rel === 'ابن'; });
      if (dad) link(h, byRec[dad.pid]);
      ps.forEach(function (p) {
        var o = byRec[p.pid];
        if (p.rel === 'زوجة') { h.wives.push(p.name); return; }
        if (!o || o === h) return;
        if (p.rel === 'ابن' || p.rel === 'بنت') {
          if (h.sex === MALE) link(o, h);
          else if (o.ch.length < 2) { var id = 'h:' + fid.slice(0, 10); link(o, N[id] || node(id, { ch: [{ n: 'زوج ' + h.ch[0].n, k: '?' }], sex: MALE, b: 0, real: false, unk: true })); }
        } else if (p.rel === 'حفيد' || p.rel === 'حفيدة') {
          var s = o.ch.length > 1 ? sons.filter(function (x) { return byRec[x.pid] && byRec[x.pid].ch[0].k === o.ch[1].k; }) : [];
          if (s.length === 1) link(o, byRec[s[0].pid]);
          else if (h.sex === MALE) { link(o, h); o.warn = 'حفيد لم يُعرف أبوه، حدّده بنفسك'; }
        }
      });
    });
    // 2: سلاسل الأسماء، والأطول أولا لأنه أوثق
    function up(o) { for (var n = 0; o && !o.pa && !o.unk && o.ch.length > 1 && n < 12; n++) { var a = ancestor(o.ch.slice(1), o); if (below(o, a)) return; o.pa = a; o = a; } }
    reals.slice().sort(function (a, b) { return b.ch.length - a.ch.length; }).forEach(function (o) {
      if (!o.pa && !o.rs.some(function (p) { return p.rel !== HEAD; })) up(o);
    });
    reals.forEach(function (o) {
      if (o.pa) return;
      o.rs.forEach(function (p) {
        if (o.pa) return; var h = byRec[(fam[p.fid].head || {}).pid]; if (!h || h === o) return; up(h);
        if (p.rel === 'أخ' || p.rel === 'أخت') link(o, h.pa);
        if ((p.rel === 'عم' || p.rel === 'عمة') && h.pa) { up(h.pa); link(o, h.pa.pa); }
      });
      if (!o.pa) up(o);
    });
    list.slice().forEach(function (o) { var t = o; for (var n = 0; t && n < 20; n++) { if (!t.pa) up(t); t = t.pa; } });
    Object.keys(fam).forEach(function (fid) { Object.keys(fam[fid]).forEach(function (k) { var p = fam[fid][k]; if (k !== 'head' && p.rel === 'أم') { var h = byRec[fam[fid].head.pid]; if (h && h.pa) h.pa.wives.push(p.name); } }); });
    // الاسم نفسه تحت الأب نفسه بالمواليد نفسها شخص واحد
    function merge(o, t) {
      list.forEach(function (k) { if (k.pa === o && k !== t) k.pa = t; }); if (!t.pa && o.pa && o.pa !== t && !below(t, o.pa)) t.pa = o.pa;
      o.gone = true; t.wives = t.wives.concat(o.wives); t.ids = t.ids.concat(o.ids); o.ids.forEach(function (i) { alias[i] = t.id; });
    }
    var seen = {}; list.slice().sort(function (a, b) { return (b.real ? 1 : 0) - (a.real ? 1 : 0); }).forEach(function (o) {
      if (!o.pa || o.unk || o.gone) return; var k = o.pa.id + '/' + o.ch[0].k + '/' + o.sex, l = seen[k] = seen[k] || [];
      var t = l.filter(function (x) { return o.real ? x.b === o.b : l.length === 1 && (!est(o) || Math.abs(est(o) - est(x)) < 30); })[0]; if (t && !below(o, t.pa)) merge(o, t); else l.push(o);
    });
    list = list.filter(function (o) { return !o.gone; });
    // 3: تعديلات المستخدم
    list.forEach(function (o) { o.name = o.ch[0].n; o.auto = o.pa; });
    var K = Object.keys(ov || {});
    K.forEach(function (id) { if (ov[id].new && !N[id]) { var e = ov[id]; var o = node(id, { ch: [{ n: e.n, k: nm(e.n)[0] || '' }], sex: e.g || MALE, b: e.b || 0, real: false, own: true }); o.name = e.n; } });
    function get(id) { return N[alias[id]]; }
    K.forEach(function (id) {
      var o = get(id), e = ov[id]; if (!o) return;
      if (e.n) o.name = e.n; if (e.b) o.b = e.b; if (e.d) o.dead = true; if (e.x) o.hide = true; o.ed = true; (o.ovs = o.ovs || []).push(id);
      if (e.p === '-') { o.pa = null; o.warn = ''; } else if (e.p) { var q = get(e.p); if (q && q !== o) { var was = o.pa; o.pa = null; if (below(o, q)) o.pa = was; else { o.pa = q; o.warn = ''; } } }
    });
    K.forEach(function (id) {
      var o = get(id), t = ov[id].s && get(ov[id].s); if (!o || !t || o === t || below(o, t.pa)) return;
      merge(o, t); (t.merged = t.merged || []).push(id);
    });
    list = list.filter(function (o) { return !o.gone; });
    list.forEach(function (o) { if (o.pa) o.pa.kids.push(o); });
    list.forEach(function (o) { o.kids.sort(function (a, b) { return (est(a) || 9999) - (est(b) || 9999); }); o.wives = o.wives.filter(function (w, i, a) { return a.indexOf(w) === i; }); });
    function size(o) { return o.n = 1 + o.kids.reduce(function (s, k) { return s + size(k); }, 0); }
    var roots = list.filter(function (o) { return !o.pa; }); roots.forEach(size); roots.sort(function (a, b) { return b.n - a.n; });
    return { list: list, roots: roots, get: get };
  }
  function lineage(o) { var s = [], f = o.sex !== MALE, n = 0; while (o && n++ < 12) { s.push(o.name); o = o.pa; } return s[0] + (s.length > 1 ? (f ? ' بنت ' : ' بن ') + s.slice(1).join(' بن ') : ''); }
  function fullOf(o) { var s = [], q = o, n = 0; while (q && n++ < 5) { s.push(q.name); q = q.pa; } return s.join(' '); }

  var LAY = { natural: ['شجرة طبيعية', 'جذع وأغصان وأوراق'], down: ['عمودية', 'الجد في الأعلى والأبناء تحته'], side: ['أفقية', 'تبدأ من اليمين، تناسب العوائل الكثيرة'], radial: ['دائرية', 'الجد في المركز والأجيال حوله'], text: ['مشجّر نصي', 'قائمة متدرجة سهلة القراءة'] };
  var THEME = {
    green: { n: 'أخضر', bg: '#F6FAF1', ink: '#17321F', line: '#7A5230', m: '#1F7A4A', mt: '#fff', f: '#F2C14E', ft: '#2B2006', v: '#DCE8D3', vt: '#17321F', fr: '#1F7A4A' },
    paper: { n: 'ورق قديم', bg: '#F4E6C6', ink: '#3E2712', line: '#6E4A26', m: '#6B3E1B', mt: '#FFF6E2', f: '#B4532A', ft: '#fff', v: '#E6D0A2', vt: '#3E2712', fr: '#8A5A2B' },
    blue: { n: 'أزرق', bg: '#FFFFFF', ink: '#14172E', line: '#7C83B8', m: '#2B2FD1', mt: '#fff', f: '#F04E23', ft: '#141414', v: '#E4E6FA', vt: '#14172E', fr: '#2B2FD1' },
    night: { n: 'ليلي ذهبي', bg: '#10201C', ink: '#F7E3AE', line: '#C79A3B', m: '#E0B04A', mt: '#1B1503', f: '#F3E9D2', ft: '#33240A', v: '#23443B', vt: '#F7E3AE', fr: '#E0B04A' },
    print: { n: 'أبيض للطباعة', bg: '#FFFFFF', ink: '#000000', line: '#555555', m: '#FFFFFF', mt: '#000000', f: '#EDEDED', ft: '#000000', v: '#FFFFFF', vt: '#000000', fr: '#000000', edge: '#000000' }
  };
  var SHAPE = { round: 'مستدير', box: 'مستطيل', leaf: 'ورقة شجر', plain: 'اسم بلا إطار' }, LINE = { curve: 'منحنية', elbow: 'بزوايا', straight: 'مستقيمة' };
  var cx; function tw(s, f) { cx = cx || document.createElement('canvas').getContext('2d'); cx.font = '800 ' + f + 'px Tajawal'; return cx.measureText(s).width; }
  var esc = C.esc, R1 = function (x) { return Math.round(x * 10) / 10; };

  function data(T, o) { // يحوّل الشجرة إلى ما سيُرسم بحسب الخيارات
    var cnt = 0;
    function go(q, d) {
      cnt++; var kids = o.depth && d >= o.depth ? [] : q.kids.filter(function (k) { return !k.hide && (o.who !== 'm' || k.sex === MALE); });
      return { o: q, children: o.fold[q.id] ? [] : kids.map(function (k) { return go(k, d + 1); }), more: o.fold[q.id] ? kids.length : 0 };
    }
    var r = o.root && T.get(o.root), rs = T.roots.filter(function (x) { return !x.hide && x.n >= (o.min || 1) && (o.who !== 'm' || x.sex === MALE); });
    if (r) return { t: go(r, 1), n: cnt };
    if (rs.length === 1) return { t: go(rs[0], 1), n: cnt };
    var kids = rs.map(function (x) { return go(x, 1); });
    return { t: { tribe: true, children: kids }, n: cnt };
  }
  function draw(T, o) {
    var dd = data(T, o), th = THEME[o.theme], fs = 20, D3 = W.d3, h = D3.hierarchy(dd.t), G = '', LK = '', FX = '';
    var lab = function (d) {
      var q = d.data.o; if (!q) return { a: o.tribe, b: '' };
      var a = o.nm === 'full' || (o.nm === 'auto' && !d.parent) || (o.nm === 'auto' && d.parent && !d.parent.data.o) ? fullOf(q) : q.name, b = [];
      if (o.birth && q.b) b.push(q.b); if (o.wives && q.wives.length) b.push((q.wives.length > 1 ? 'زوجاته: ' : 'زوجته: ') + q.wives.join('، ')); if (q.dead) b.push(q.sex === MALE ? 'رحمه الله' : 'رحمها الله');
      if (d.data.more) b.push('+' + d.data.more); return { a: a, b: b.join(' · ') };
    };
    var one = !(o.birth || o.wives || h.descendants().some(function (d) { return lab(d).b; }));
    h.each(function (d) { d.L = lab(d); var big = d.data.tribe; d.fs = big ? 30 : fs; d.w = Math.max(56, tw(d.L.a, d.fs), d.L.b ? tw(d.L.b, 13) * (o.shape === 'leaf' ? 1.35 : 1) : 0) + (o.shape === 'leaf' ? 46 : 28); d.h = big ? 62 : one ? 38 : 52; });
    var ns = h.descendants(), mw = Math.max.apply(null, ns.filter(function (d) { return !d.data.tribe; }).map(function (d) { return d.w; }).concat([60])), nh = one ? 38 : 52;
    function col(d) { var q = d.data.o; if (!q) return [th.fr, th.bg]; return !q.real && !q.own ? [th.v, th.vt] : q.sex === MALE ? [th.m, th.mt] : [th.f, th.ft]; }
    function card(d, x, y, rot) {
      var c = col(d), w = d.w, H = d.h, s = d.data.tribe ? 'round' : o.shape, p = '', q = d.data.o, st = th.edge ? ' stroke="' + th.edge + '" stroke-width="1.5"' : q && !q.real && !q.own ? ' stroke="' + th.line + '" stroke-width="1.5" stroke-dasharray="5 4"' : '';
      if (d.data.tribe && th.edge) c = ['#000', '#fff'];
      if (s === 'leaf') p = '<path d="M' + R1(-w / 2) + ' 0C' + R1(-w / 3) + ' ' + R1(-H * .78) + ' ' + R1(w / 4) + ' ' + R1(-H * .78) + ' ' + R1(w / 2) + ' 0C' + R1(w / 4) + ' ' + R1(H * .78) + ' ' + R1(-w / 3) + ' ' + R1(H * .78) + ' ' + R1(-w / 2) + ' 0z" fill="' + c[0] + '"' + st + '/>';
      else if (s === 'plain') { p = '<rect x="' + R1(-w / 2 + 8) + '" y="' + -H / 2 + '" width="' + R1(w - 16) + '" height="' + H + '" fill="' + th.bg + '"/>'; c = [th.bg, q.sex === MALE || th.edge ? th.ink : o.theme === 'night' ? '#F3E9D2' : '#A5341A']; }
      else p = '<rect x="' + R1(-w / 2) + '" y="' + -H / 2 + '" width="' + R1(w) + '" height="' + H + '" rx="' + (s === 'box' ? 3 : H / 2) + '" fill="' + c[0] + '"' + st + '/>';
      var t = function (s, y, f, wt) { return '<text y="' + y + '" text-anchor="middle" direction="rtl" font-size="' + f + '" font-weight="' + wt + '" fill="' + c[1] + '">' + esc(s) + '</text>'; };
      G += '<g transform="translate(' + R1(x) + ' ' + R1(y) + ')' + (rot ? ' rotate(' + R1(rot) + ')' : '') + '"' + (q ? ' data-n="' + esc(q.id) + '" class="nd"' : '') + '>' + p + (d.L.b ? t(d.L.a, d.data.tribe ? 10 : -1, d.fs, 800) + t(d.L.b, 17, 13, 500) : t(d.L.a, d.fs * .33, d.fs, 800)) + '</g>';
    }
    function path(p, w, dash, c) { LK += '<path d="' + p + '" fill="none" stroke="' + (c || th.line) + '" stroke-width="' + R1(w) + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="7 6"' : '') + '/>'; }
    var b = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }; function ext(x, y, rw, rh) { b.x0 = Math.min(b.x0, x - rw); b.x1 = Math.max(b.x1, x + rw); b.y0 = Math.min(b.y0, y - rh); b.y1 = Math.max(b.y1, y + rh); }
    if (o.lay === 'down' || o.lay === 'side') {
      var side = o.lay === 'side', gap = nh + (side ? 12 : 58);
      D3.tree().nodeSize(side ? [gap, 1] : [1, gap]).separation(side ? function (a, c) { return a.parent === c.parent ? 1 : 1.35; } : function (a, c) { return (a.w + c.w) / 2 + (a.parent === c.parent ? 14 : 34); })(h);
      var cw = []; ns.forEach(function (d) { cw[d.depth] = Math.max(cw[d.depth] || 0, d.w); }); var cp = [0]; for (var i = 1; i < cw.length; i++) cp[i] = cp[i - 1] - cw[i - 1] / 2 - cw[i] / 2 - 64;
      ns.forEach(function (d) { if (side) { d.X = cp[d.depth] + cw[d.depth] / 2 - d.w / 2; d.Y = d.x; } else { d.X = -d.x; d.Y = d.depth * gap + (d.depth && h.data.tribe ? 16 : 0); } });
      ns.forEach(function (d) {
        ext(d.X, d.Y, d.w / 2, d.h / 2); card(d, d.X, d.Y); if (!d.parent) return; var p = d.parent, x1 = side ? p.X - p.w / 2 : p.X, y1 = side ? p.Y : p.Y + p.h / 2, x2 = side ? d.X + d.w / 2 : d.X, y2 = side ? d.Y : d.Y - d.h / 2, mx = side ? cp[d.depth] + cw[d.depth] / 2 + 32 : 0, my = y2 - 28;
        path('M' + R1(x1) + ' ' + R1(y1) + (o.line === 'straight' ? 'L' + R1(x2) + ' ' + R1(y2) : o.line === 'elbow' ? (side ? 'H' + R1(mx) + 'V' + R1(y2) + 'H' + R1(x2) : 'V' + R1(my) + 'H' + R1(x2) + 'V' + R1(y2)) : side ? 'C' + R1(mx) + ' ' + R1(y1) + ' ' + R1(mx) + ' ' + R1(y2) + ' ' + R1(x2) + ' ' + R1(y2) : 'C' + R1(x1) + ' ' + R1(my + 6) + ' ' + R1(x2) + ' ' + R1(my - 6) + ' ' + R1(x2) + ' ' + R1(y2)), 2.5, !p.data.o);
      });
    } else if (o.lay === 'text') {
      var rows = h.descendants().length, per = Math.max(24, Math.ceil(Math.sqrt(rows * 9))), rh = nh + 6, ind = 40, order = [], open = [], cx0 = 0, ci = -1, minX = 0; h.eachBefore(function (d) { order.push(d); });
      order.forEach(function (d, i) {
        if (i % per === 0) { if (i) cx0 = minX - 50; minX = cx0; } var y = (i % per) * rh, x = cx0 - d.depth * ind; d.last = !d.parent || d.parent.children[d.parent.children.length - 1] === d;
        for (var a = d.parent; a && a.parent; a = a.parent) if (!a.last) { var gx = cx0 - (a.depth - 1) * ind - 16; path('M' + gx + ' ' + (y - rh / 2) + 'V' + (y + rh / 2), 2); }
        if (d.parent) { var g2 = cx0 - (d.depth - 1) * ind - 16; path('M' + g2 + ' ' + (y - rh / 2) + 'V' + y + 'H' + x + (d.last ? '' : 'M' + g2 + ' ' + y + 'V' + (y + rh / 2)), 2); }
        var yy = d.data.tribe ? y - 16 : y; card(d, x - d.w / 2, yy); ext(x - d.w / 2, yy, d.w / 2, d.h / 2); minX = Math.min(minX, x - d.w);
      });
    } else {
      var nat = o.lay === 'natural', span = nat ? Math.PI * 1.22 : Math.PI * 2;
      D3.tree().size([1, 1]).separation(function (a, c) { return (a.parent === c.parent ? 1 : 1.5) / Math.max(1, a.depth); })(h);
      var lv = [], rr = [0]; ns.forEach(function (d) { (lv[d.depth] = lv[d.depth] || []).push(d); });
      if (!nat && ns.length > 1) ns.forEach(function (d) { d.x *= .985; });
      for (var l = 1; l < lv.length; l++) {
        var s = lv[l].slice().sort(function (a, c) { return a.x - c.x; }), need = 0, hw = Math.max.apply(null, s.map(function (d) { return d.w; })), pw = l === 1 ? (nat ? 90 : Math.max(h.w, 120)) : Math.max.apply(null, lv[l - 1].map(function (d) { return d.w; }));
        for (var j = 1; j < s.length; j++) need = Math.max(need, (nh + 8) / Math.max(1e-5, (s[j].x - s[j - 1].x) * span));
        rr[l] = Math.max(rr[l - 1] + pw / 2 + hw / 2 + 36, need + hw / 2);
      }
      var Rm = rr[rr.length - 1] || 0; if (nat) rr[0] = 0;
      ns.forEach(function (d) { d.A = nat ? -Math.PI / 2 + (d.x - .5) * -span : -Math.PI / 2 - d.x * span; d.r = rr[d.depth]; d.X = d.r * Math.cos(d.A); d.Y = d.r * Math.sin(d.A); d.lf = d.leaves().length; });
      if (nat) {
        var tl = Math.max(170, Rm * .26), bw = Math.max(26, Math.min(150, 14 + Math.sqrt(h.lf) * 9)), gy = tl;
        FX = '<ellipse cx="0" cy="' + R1(gy + 16) + '" rx="' + R1(Math.max(320, Rm * .62)) + '" ry="' + R1(34 + Rm * .02) + '" fill="' + (th.edge ? '#EEE' : th.v) + '"/>';
        LK += '<path d="M' + -bw / 2 + ' -20C' + -bw / 2 + ' ' + tl * .5 + ' ' + -bw * .7 + ' ' + tl * .8 + ' ' + -bw * 1.7 + ' ' + (gy + 14) + 'C' + -bw * .8 + ' ' + (gy + 2) + ' ' + -bw * .4 + ' ' + (gy + 6) + ' 0 ' + (gy + 24) + 'C' + bw * .4 + ' ' + (gy + 6) + ' ' + bw * .8 + ' ' + (gy + 2) + ' ' + bw * 1.7 + ' ' + (gy + 14) + 'C' + bw * .7 + ' ' + tl * .8 + ' ' + bw / 2 + ' ' + tl * .5 + ' ' + bw / 2 + ' -20z" fill="' + th.line + '"/>';
        ext(0, gy + 30, Math.max(320, Rm * .62), 30); ext(0, 0, Rm + mw / 2, 10);
      }
      ns.forEach(function (d) {
        var dg = d.A * 180 / Math.PI, fl = Math.cos(d.A) < -1e-6;
        if (!d.depth) card(d, 0, nat ? tl * .5 : 0); else card(d, d.X, d.Y, fl ? dg + 180 : dg);
        ext(d.X, d.Y, d.depth ? Math.abs(Math.cos(d.A)) * d.w / 2 + d.h / 2 : d.w / 2, d.depth ? Math.abs(Math.sin(d.A)) * d.w / 2 + d.h / 2 : d.h / 2);
        if (!d.parent) return; var p = d.parent, r1 = p.depth ? p.r + p.w / 2 - 6 : 0, r2 = d.r - d.w / 2 + 4, rm = (r1 + r2) / 2, P = function (r, a) { return R1(r * Math.cos(a)) + ' ' + R1(r * Math.sin(a)); }, pa = p.depth ? p.A : d.A * .5 - Math.PI / 4;
        if (!nat && !p.depth) pa = d.A;
        var w = nat ? Math.min(bw * .8, 3 + Math.sqrt(d.lf) * 4.2) : 2.5;
        path('M' + P(r1, pa) + (o.line === 'straight' && !nat ? 'L' + P(r2, d.A) : 'C' + P(rm, pa) + ' ' + P(rm, d.A) + ' ' + P(r2, d.A)), w, !p.data.o && !nat);
      });
    }
    var m = o.frame ? 74 : 40, top = o.title ? 96 : 0, foot = 54, w0 = b.x1 - b.x0, ww = Math.max(w0, tw(o.title || '', 44) + 40, 620), Wd = Math.ceil(ww + 2 * m), Ht = Math.ceil(b.y1 - b.y0 + 2 * m + top + foot), ox = m + (ww - w0) / 2 - b.x0, oy = m + top - b.y0, fr = '';
    if (o.frame) {
      fr = '<rect x="16" y="16" width="' + (Wd - 32) + '" height="' + (Ht - 32) + '" fill="none" stroke="' + th.fr + '" stroke-width="6"/><rect x="28" y="28" width="' + (Wd - 56) + '" height="' + (Ht - 56) + '" fill="none" stroke="' + th.fr + '" stroke-width="1.5"/>';
      [[22, 22], [Wd - 22, 22], [22, Ht - 22], [Wd - 22, Ht - 22]].forEach(function (c) { fr += '<g transform="translate(' + c[0] + ' ' + c[1] + ')" fill="' + th.bg + '" stroke="' + th.fr + '" stroke-width="3"><rect x="-17" y="-17" width="34" height="34"/><rect x="-17" y="-17" width="34" height="34" transform="rotate(45)"/><circle r="7" fill="' + th.fr + '"/></g>'; });
    }
    var gen = h.height + (h.data.tribe ? 0 : 1), sub = (dd.n === 1 ? 'اسم واحد' : dd.n === 2 ? 'اسمان' : dd.n + (dd.n % 100 >= 3 && dd.n % 100 <= 10 ? ' أسماء' : ' اسما')) + ' في ' + gen + (gen === 1 ? ' جيل' : gen === 2 ? ' جيلين' : ' أجيال') + ' · ' + new Date().toLocaleDateString('en-GB');
    var txt = function (s, y, f, wt) { return '<text x="' + Wd / 2 + '" y="' + y + '" text-anchor="middle" direction="rtl" font-size="' + f + '" font-weight="' + wt + '" fill="' + th.ink + '">' + esc(s) + '</text>'; };
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + Wd + ' ' + Ht + '" width="' + Wd + '" height="' + Ht + '" font-family="Tajawal, Arial, sans-serif"><!--F--><rect width="' + Wd + '" height="' + Ht + '" fill="' + th.bg + '"/>' + fr + (o.title ? txt(o.title, m + 44, 44, 900) : '') + '<g transform="translate(' + R1(ox) + ' ' + R1(oy) + ')">' + FX + LK + G + '</g>' + txt(sub, Ht - m - 12, 17, 800) + txt('برمجة البروفيسور عماد محمد فرحان السويداوي', Ht - m + 12, 14, 500) + '</svg>';
    return { svg: svg, w: Wd, h: Ht, n: dd.n, gen: gen, fs: fs };
  }

  var fontP;
  function fonts() { return fontP = fontP || Promise.all([500, 800, 900].reduce(function (a, w) { return a.concat([['arabic', w], ['latin', w]]); }, []).map(function (f) {
    return fetch('vendor/tajawal-' + f[0] + '-' + f[1] + '-normal.woff2').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { var s = '', u = new Uint8Array(b); for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
      return '@font-face{font-family:Tajawal;font-weight:' + f[1] + ';src:url(data:font/woff2;base64,' + btoa(s) + ') format("woff2");unicode-range:' + (f[0] === 'arabic' ? 'U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC,U+200C-200F' : 'U+0000-00FF,U+2000-200B,U+2010-206F') + '}'; });
  })).then(function (a) { return '<style>' + a.join('') + '</style>'; }).catch(function () { fontP = null; return ''; }); }
  function svgBlob(d) { return fonts().then(function (f) { return new Blob([d.svg.replace('<!--F-->', f)], { type: 'image/svg+xml;charset=utf-8' }); }); }
  function raster(d, type) {
    return svgBlob(d).then(function (b) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsDataURL(b); }); }).then(function (u) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { setTimeout(function () { ok(im); }, 250); }; im.onerror = no; im.src = u; }); }).then(function (im) {
      var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), area = ios ? 16e6 : 9e7;
      function go(area) {
        var s = Math.min(4, 15000 / d.w, 15000 / d.h, Math.sqrt(area / d.w / d.h)), c = document.createElement('canvas'); c.width = Math.round(d.w * s); c.height = Math.round(d.h * s); var x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
        return new Promise(function (ok) { c.toBlob(ok, type, .93); }).then(function (b) { if (b) return { b: b, w: c.width, h: c.height }; if (area < 3e6) throw 0; return go(area / 3); });
      }
      return go(area);
    });
  }
  var PAPER = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] };
  function fit(d, paper) { var p = PAPER[paper], L = d.w > d.h, pw = L ? p[1] : p[0], ph = L ? p[0] : p[1], k = Math.min((pw - 12) / d.w, (ph - 12) / d.h); return { pw: pw, ph: ph, k: k, mm: d.fs * k }; }
  function pdf(d, paper) {
    return raster(d, 'image/jpeg').then(function (r) { return r.b.arrayBuffer().then(function (buf) {
      var f = fit(d, paper), q = 72 / 25.4, W1 = f.pw * q, H1 = f.ph * q, w = d.w * f.k * q, h = d.h * f.k * q, parts = [], len = 0, off = [];
      function add(x) { if (typeof x === 'string') x = new TextEncoder().encode(x); parts.push(x); len += x.length; } function obj(i, s) { off[i] = len; add(i + ' 0 obj\n' + s); }
      var cs = 'q ' + w.toFixed(2) + ' 0 0 ' + h.toFixed(2) + ' ' + ((W1 - w) / 2).toFixed(2) + ' ' + ((H1 - h) / 2).toFixed(2) + ' cm /I Do Q';
      add('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>\nendobj\n'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n');
      obj(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + W1.toFixed(2) + ' ' + H1.toFixed(2) + ']/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>\nendobj\n'); obj(4, '<</Length ' + cs.length + '>>\nstream\n' + cs + '\nendstream\nendobj\n');
      obj(5, '<</Type/XObject/Subtype/Image/Width ' + r.w + '/Height ' + r.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + buf.byteLength + '>>\nstream\n'); add(new Uint8Array(buf)); add('\nendstream\nendobj\n');
      var x = len, t = 'xref\n0 6\n0000000000 65535 f \n'; for (var i = 1; i < 6; i++) t += ('0000000000' + off[i]).slice(-10) + ' 00000 n \n'; add(t + 'trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF');
      return new Blob(parts, { type: 'application/pdf' });
    }); });
  }
  function rows(T, o) { // للإكسل
    var out = [], dd = data(T, o); (function go(n, g) { var q = n.o; if (q) out.push([g, q.name, q.pa ? q.pa.name : '', lineage(q), q.sex, q.b || '', q.wives.join('، '), n.children.length, q.n - 1, q.real ? 'مسجل في الجرد' : q.own ? 'مضاف يدويا' : 'من سلسلة الأسماء']); n.children.forEach(function (c) { go(c, g + (q ? 1 : 0)); }); })(dd.t, 1);
    return [{ name: 'شجرة النسب', blocks: [{ head: ['الجيل', 'الاسم', 'الأب', 'سلسلة النسب', 'الجنس', 'المواليد', 'الزوجات', 'الأبناء', 'الذرية', 'المصدر'], widths: [8, 20, 20, 50, 9, 10, 28, 9, 9, 18], rows: out }] }];
  }
  W.Tree = { build: build, draw: draw, rows: rows, svgBlob: svgBlob, raster: raster, pdf: pdf, fit: fit, fullOf: fullOf, lineage: lineage, LAY: LAY, THEME: THEME, SHAPE: SHAPE, LINE: LINE, PAPER: PAPER };
})(window);
