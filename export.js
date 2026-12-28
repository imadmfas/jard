// تصدير إكسل: الأنواع والألوان والأعمدة
(function (W) {
  var C = W.Core;
  var THEMES = {
    blue: { n: 'أزرق', h: 'FF2B2FD1', t: 'FFFFFFFF', z: 'FFE9EAFB', b: 'FFB9BBEF' },
    orange: { n: 'برتقالي', h: 'FFF04E23', t: 'FF141414', z: 'FFFFEDE7', b: 'FFF3BBAA' },
    green: { n: 'أخضر', h: 'FF0B5A40', t: 'FFFFFFFF', z: 'FFE4F4ED', b: 'FFA9D3C2' },
    sand: { n: 'رملي', h: 'FF6B4A1E', t: 'FFFFFFFF', z: 'FFF7EFDD', b: 'FFDCC9A0' },
    print: { n: 'أبيض للطباعة', h: 'FFFFFFFF', t: 'FF000000', z: 'FFFFFFFF', b: 'FF000000' }
  };
  var COLS = {
    seq: ['ت', 6], no: ['رقم العائلة', 11], head: ['رب العائلة', 30], name: ['الاسم كما كُتب', 26], full: ['الاسم الكامل', 32], rel: ['الصلة', 13],
    sex: ['الجنس', 9], birth: ['المواليد', 10], age: ['العمر', 8], band: ['الفئة العمرية', 13], line: ['القرابة', 18], dup: ['التكرار', 12]
  };
  var TYPES = {
    all: ['الأفراد جميعا', 'سطر لكل فرد مع عائلته وصلته وعمره'],
    fam: ['خلاصة العوائل', 'سطر لكل عائلة مع أعداد الذكور والإناث'],
    cards: ['بطاقات العوائل', 'جدول مستقل لكل عائلة، مناسب للطباعة'],
    ages: ['ورقة لكل فئة عمرية', 'ثماني أوراق من الرضّع إلى كبار السن'],
    sexes: ['الذكور والإناث', 'ورقة للذكور وورقة للإناث'],
    stats: ['الإحصاءات', 'جداول الأعمار والصلات وعقود الميلاد'],
    dups: ['كشف التكرار', 'الأسماء المسجلة في أكثر من عائلة'],
    full: ['الملف الشامل', 'كل ما سبق في ملف واحد']
  };
  function val(p, k, i) { return k === 'seq' ? i + 1 : k === 'band' ? C.AGES[C.ageBand(p.age)][0] : k === 'line' ? (p.blood ? 'نسب' : 'مصاهرة أو خؤولة') : k === 'dup' ? (p.dup ? 'مكرر' : '') : p[k]; }

  // يحوّل كل نوع إلى أوراق بسيطة: {name, blocks:[{title, head, widths, rows}]}
  function sheets(type, D, o) {
    if (type === 'raw') return D.raw;
    var ps = D.people, cols = o.cols, H = cols.map(function (k) { return COLS[k][0]; }), Wd = cols.map(function (k) { return COLS[k][1]; });
    function tbl(list, title) { return { title: title, head: H, widths: Wd, rows: list.map(function (p, i) { return cols.map(function (k) { return val(p, k, i); }); }) }; }
    function group(title, head, list, f, labels) {
      var m = {}; labels.forEach(function (l) { m[l] = [0, 0]; });
      list.forEach(function (p) { var k = f(p); (m[k] = m[k] || [0, 0])[p.sex === 'ذكر' ? 0 : 1]++; });
      var rows = Object.keys(m).map(function (k) { return [k, m[k][0], m[k][1], m[k][0] + m[k][1]]; });
      rows.push(['المجموع'].concat([1, 2, 3].map(function (i) { return rows.reduce(function (a, r) { return a + r[i]; }, 0); })));
      return { title: title, head: [head, 'ذكور', 'إناث', 'المجموع'], widths: [26, 11, 11, 11], rows: rows, total: true };
    }
    if (type === 'all') return [{ name: 'الأفراد', blocks: [tbl(ps)] }];
    if (type === 'sexes') return ['ذكر', 'أنثى'].map(function (s) { return { name: s === 'ذكر' ? 'الذكور' : 'الإناث', blocks: [tbl(ps.filter(function (p) { return p.sex === s; }))] }; });
    if (type === 'ages') return C.AGES.map(function (a, i) { return { name: a[2] > 100 ? 'العمر 75 فأكثر' : 'العمر ' + a[1] + ' إلى ' + a[2], blocks: [tbl(ps.filter(function (p) { return C.ageBand(p.age) === i; }))] }; });
    var by = {}, ord = []; ps.forEach(function (p) { if (!by[p.fid]) { by[p.fid] = []; ord.push(p.fid); } by[p.fid].push(p); });
    if (type === 'fam') return [{ name: 'العوائل', blocks: [{ head: ['ت', 'رقم العائلة', 'رب العائلة', 'مواليده', 'ذكور', 'إناث', 'دون 18', '60 فأكثر', 'المجموع'], widths: [6, 11, 34, 10, 9, 9, 9, 10, 10], total: true,
      rows: (function () {
        var r = ord.map(function (id, i) { var l = by[id], n = function (f) { return l.filter(f).length; }; return [i + 1, l[0].no, l[0].head, D.births[id], n(function (p) { return p.sex === 'ذكر'; }), n(function (p) { return p.sex === 'أنثى'; }), n(function (p) { return p.age < 18; }), n(function (p) { return p.age >= 60; }), l.length]; });
        r.push(['', '', 'المجموع', ''].concat([4, 5, 6, 7, 8].map(function (i) { return r.reduce(function (a, x) { return a + x[i]; }, 0); }))); return r;
      })() }] }];
    if (type === 'cards') { var cc = cols.filter(function (k) { return k !== 'no' && k !== 'head'; }); if (!cc.length) cc = ['name', 'rel', 'birth'];
      return [{ name: 'بطاقات العوائل', blocks: ord.map(function (id) { var l = by[id]; return { title: 'العائلة ' + l[0].no + ': ' + l[0].head + ' (' + C.count(l.length) + ')', head: cc.map(function (k) { return COLS[k][0]; }), widths: cc.map(function (k) { return COLS[k][1]; }), rows: l.map(function (p, i) { return cc.map(function (k) { return val(p, k, i); }); }) }; }) }]; }
    if (type === 'stats') { var dec = {}; ps.forEach(function (p) { dec[Math.floor(p.birth / 10) * 10] = 1; });
      var dl = Object.keys(dec).sort().map(function (d) { return d + ' – ' + (+d + 9); });
      var rl = {}; ps.forEach(function (p) { rl[p.rel] = 1; });
      return [{ name: 'الإحصاءات', blocks: [
        group('الفئات العمرية', 'العمر', ps, function (p) { return C.AGES[C.ageBand(p.age)][0]; }, C.AGES.map(function (a) { return a[0]; })),
        group('الصلة برب العائلة', 'الصلة', ps, function (p) { return p.rel; }, [C.HEAD].concat(W.JARD.RELATIONS).filter(function (r) { return rl[r]; })),
        group('نوع القرابة', 'القرابة', ps, function (p) { return p.blood ? 'نسب' : 'مصاهرة أو خؤولة'; }, ['نسب', 'مصاهرة أو خؤولة']),
        group('عقود الميلاد', 'العقد', ps, function (p) { var d = Math.floor(p.birth / 10) * 10; return d + ' – ' + (d + 9); }, dl)] }]; }
    if (type === 'dups') { var rows = [], g = 0; [['مؤكد', D.dups.exact], ['مشتبه به', D.dups.maybe]].forEach(function (x) { x[1].forEach(function (d) { g++; d.list.forEach(function (p) { rows.push([g, x[0], p.full, p.birth, p.rel, p.no, p.head]); }); }); });
      return [{ name: 'التكرار', blocks: [{ head: ['المجموعة', 'الحكم', 'الاسم الكامل', 'المواليد', 'الصلة', 'رقم العائلة', 'رب العائلة'], widths: [10, 12, 32, 10, 13, 11, 30], rows: rows }] }]; }
    var out = []; ['stats', 'fam', 'all', 'sexes', 'ages', 'cards', 'dups'].forEach(function (t) { out = out.concat(sheets(t, D, o)); }); return out;
  }
  var libP;
  function lib() { return libP = libP || new Promise(function (ok, no) { if (W.ExcelJS) return ok(); var s = document.createElement('script'); s.src = 'vendor/exceljs.min.js'; s.onload = ok; s.onerror = function () { libP = null; no(new Error('lib')); }; document.head.appendChild(s); }); }
  function xlsx(type, D, o) {
    return lib().then(function () {
      var wb = new W.ExcelJS.Workbook(), T = THEMES[o.theme], F = 'Arial', line = { style: 'thin', color: { argb: T.b } }, bd = { top: line, bottom: line, left: line, right: line };
      var fill = function (c) { return { type: 'pattern', pattern: 'solid', fgColor: { argb: c } }; };
      sheets(type, D, o).forEach(function (s) {
        var n = Math.max.apply(null, s.blocks.map(function (b) { return b.head.length; }).concat([1])), one = s.blocks.length === 1;
        var ws = wb.addWorksheet(s.name, { views: [{ rightToLeft: true, showGridLines: false, state: one ? 'frozen' : 'normal', ySplit: one ? 3 : 0 }], pageSetup: { paperSize: 9, orientation: o.land ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, margins: { left: .4, right: .4, top: .5, bottom: .6, header: .2, footer: .3 } }, headerFooter: { oddFooter: '&Cصفحة &P من &N' } });
        ws.addRow([o.title + (s.blocks.length === 1 && s.name ? ' – ' + s.name : '')]); ws.addRow([o.sub]);
        ws.mergeCells(1, 1, 1, n); ws.mergeCells(2, 1, 2, n);
        ws.getRow(1).height = 34; ws.getCell(1, 1).font = { name: F, size: 18, bold: true, color: { argb: o.theme === 'print' ? 'FF000000' : T.h } }; ws.getCell(1, 1).alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getRow(2).height = 20; ws.getCell(2, 1).font = { name: F, size: 11 }; ws.getCell(2, 1).alignment = { horizontal: 'center', vertical: 'middle' };
        s.blocks.forEach(function (b, bi) {
          if (bi || !one) ws.addRow([]);
          if (b.title && !one) { var r = ws.addRow([b.title]); ws.mergeCells(r.number, 1, r.number, n); r.height = 24; r.getCell(1).font = { name: F, size: 14, bold: true }; r.getCell(1).alignment = { horizontal: 'right', vertical: 'middle' }; }
          var h = ws.addRow(b.head); h.height = 26;
          h.eachCell(function (c) { c.font = { name: F, size: 12, bold: true, color: { argb: T.t } }; c.fill = fill(T.h); c.border = bd; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; });
          if (one) { ws.autoFilter = b.rows.length ? { from: { row: h.number, column: 1 }, to: { row: h.number + b.rows.length - (b.total ? 1 : 0), column: b.head.length } } : undefined; ws.pageSetup.printTitlesRow = h.number + ':' + h.number; }
          b.rows.forEach(function (row, i) {
            var x = ws.addRow(row), tot = b.total && i === b.rows.length - 1; x.height = 21;
            for (var c = 1; c <= b.head.length; c++) { var cell = x.getCell(c); cell.font = { name: F, size: 12, bold: !!tot }; cell.border = bd; cell.alignment = { horizontal: typeof row[c - 1] === 'number' ? 'center' : 'right', vertical: 'middle' }; if (/^\d+ – \d+$/.test(row[c - 1])) cell.alignment = { horizontal: 'right', vertical: 'middle', readingOrder: 'ltr' }; if (i % 2 || tot) cell.fill = fill(T.z); }
          });
          b.widths.forEach(function (w, i) { var c = ws.getColumn(i + 1); c.width = Math.max(c.width || 0, w); });
        });
      });
      return wb.xlsx.writeBuffer();
    }).then(function (b) { return new Blob([b], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }); });
  }
  function csv(type, D, o) {
    var L = []; sheets(type, D, o).forEach(function (s) { s.blocks.forEach(function (b) { if (L.length) L.push([]); if (b.title) L.push([b.title]); L.push(b.head); L = L.concat(b.rows); }); });
    return new Blob(['\ufeff' + L.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  }
  W.Export = { THEMES: THEMES, COLS: COLS, TYPES: TYPES, sheets: sheets, xlsx: xlsx, csv: csv };
})(window);
