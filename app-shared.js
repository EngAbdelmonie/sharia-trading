
var L = window.TradingLogic;
function num(id) { var v = parseFloat(document.getElementById(id).value); return isNaN(v) ? undefined : v; }
/* تهريب أي نص خارجي/مُدخل قبل عرضه HTML (حزمة أمن نموذج 7): لا يُنفذ أي نص كوسم */
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
function safeUrl(u) { u = String(u == null ? "" : u).trim(); return /^https?:\/\//i.test(u) ? u : "#"; }
function show(id, cls, html) { var el = document.getElementById(id); el.className = "result " + cls; el.style.display = "block"; el.innerHTML = html; }
function meter(label, ratio, limit) {
  var p = Math.round(ratio * 10000) / 100, over = ratio > limit;
  var w = Math.min(100, p * 2); // مقياس عرض حتى 50%
  return '<div class="meter' + (over ? " over" : "") + '"><div class="row"><span>' + label + '</span><span>' + p + '% / الحد ' + Math.round(limit * 100) + '%</span></div>' +
    '<div class="track"><div class="fill" style="width:' + w + '%"></div><div class="limit" style="inset-inline-start:' + (limit * 200) + '%"></div></div></div>';
}

/*AUDIT-CORE-START*/
/* بطاقة الحكم القابلة للتدقيق v18 — ختم مصدر/منهجية/بصمة/حداثة/مسافة حد/سبب اختلاف.
   البصمة تجزئة قصيرة للمدخلات المنشورة في البطاقة نفسها (لا بيانات خام). */
var AUDIT_METHOD = {
  US: { version: "AAOIFI 21 — فرزنا الآلي، سنة مالية موحدة من SEC EDGAR",
        lastRescreen: "2026-12-13 (لقطة الفرز؛ إغلاق القيمة السوقية 2026-12-07)",
        nextRescreen: "عند أول قوائم مالية جديدة للشركة، ومراجعتنا المخططة للقطة 2027-03-13",
        diff: "المقام عندنا القيمة السوقية، فتتأرجح النسبة مع سعر السهم؛ جهات تقيس على إجمالي الموجودات أو متوسط قيمة سوقية قد تصل لحكم مختلف على الشركة نفسها." },
  SA_MAQASID: { version: "مركز المقاصد — دراسة القوائم المالية 2025 (منشورة 2026-10-22)",
        lastRescreen: "2026-10-22 (نشر الدراسة؛ استيرادنا 2026-12-12)",
        nextRescreen: "عند صدور دراسة المقاصد التالية على قوائم 2026",
        diff: "المقام إجمالي الموجودات لا القيمة السوقية، والبنوك خارج الدراسة أصلًا؛ فالحكم قد يختلف عن فرز AAOIFI على القيمة السوقية وعن هيئات البنوك نفسها." },
  SA_RAJHI: { version: "الهيئة الشرعية للراجحي المالية — قائمة الربع الثالث 2026",
        lastRescreen: "2026-Q3 (قائمة الهيئة؛ قراءتنا 2026-12-13)",
        nextRescreen: "عند صدور قائمة الهيئة للربع الرابع 2026",
        diff: "الحد 33٪ لا 30٪، والمقام القيمة السوقية ما لم تقل عن القيمة المؤسسية، والتصنيف ثنائي متوافق/غير متوافق؛ فالاختلاف عن المقاصد سببه الحد والمقام معًا." },
  EG: { version: "مؤشر EGX33 Shariah — البورصة المصرية، مراجعة سبتمبر 2026",
        lastRescreen: "2026-09-01 (سريان المراجعة؛ استيرادنا 2026-12-12)",
        nextRescreen: "مراجعة المؤشر النصف سنوية التالية (فبراير 2027)",
        diff: "عضوية مؤشر تختار الأكثر سيولة من المتوافقة بحدود 33٪/5٪/70٪؛ الخروج من المؤشر قد يكون لقلة السيولة لا لعدم التوافق، فهو «خارج المؤشر — بلا حكم» لا حكم بالتحريم." },
  MANUAL: { version: "AAOIFI 21 — فرز آلي على مدخلاتك اليدوية في هذه الجلسة",
        lastRescreen: "الآن، عند ضغطك زر الفرز",
        nextRescreen: "عند تحديثك المدخلات أو صدور قوائم مالية جديدة للشركة",
        diff: "المقام القيمة السوقية التي أدخلتها؛ جهات تقيس على الموجودات أو متوسط قيمة سوقية أو بحد 33٪ قد تختلف نتيجتها." }
};
function auditMethodKey(it) {
  if (!it || !it.market) return "MANUAL";
  if (it.market === "US") return "US";
  if (it.market === "EG") return "EG";
  if (it.market === "SA") return (it.symbol === "1120") ? "SA_RAJHI" : "SA_MAQASID";
  return "MANUAL";
}
function auditFingerprint(parts) {
  var s = parts.map(function (p) { return p == null ? "" : String(p); }).join("|");
  var h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ("0000000" + h.toString(16)).slice(-8);
}
function auditDistances(ratios) {
  if (!ratios) return [];
  var defs = [["debt", "الديون الربوية", 0.30], ["deposits", "الودائع الربوية", 0.30], ["np", "الدخل غير المباح", 0.05]];
  var out = [];
  defs.forEach(function (d) {
    var r = ratios[d[0]];
    if (typeof r !== "number") { out.push({ key: d[0], label: d[1], ratio: null, limit: d[2], marginPts: null }); return; }
    out.push({ key: d[0], label: d[1], ratio: r, limit: d[2],
               marginPts: Math.round((d[2] - r) * 10000) / 100, over: r > d[2] });
  });
  return out;
}
function auditDiffReason(it) {
  var base = AUDIT_METHOD[auditMethodKey(it)].diff;
  var c = (it && it.classification) || "";
  if (c.indexOf("بيانات ناقصة") >= 0)
    return "بند ناقص: لا حكم أصلًا حتى يكتمل البند الغائب من مصدره الرسمي، فلا يُقارن بحكم جهة أخرى. " + base;
  if (c.indexOf("حكم خاص") >= 0)
    return "قسم خاص بشركات القطاع العام عند المقاصد (فقرة 18) مع تطهير احتياطي، وتؤيد دخوله قائمة الراجحي المالية؛ جهات بلا هذا القسم قد تصنفه مختلطًا أو تستبعده. " + base;
  if (c.indexOf("صندوق") >= 0)
    return "حكم الصندوق بمنهجية مؤشره وإشرافه الشرعي الخاص (Yasaar) لا بفرزنا؛ اختلافه عن أي فرز سهم مفرد سببه منهجية المؤشر ومكوّناته.";
  return base;
}
function auditStampData(it) {
  var m = AUDIT_METHOD[auditMethodKey(it)];
  var r = it.ratios || null;
  return {
    source: it.source || "مدخلات يدوية في هذه الجلسة",
    sourceDate: it.sourceDate || "",
    methodVersion: m.version,
    fingerprint: auditFingerprint([it.id || it.symbol || "", it.classification || "",
      r ? r.debt : "", r ? r.deposits : "", r ? r.np : "", it.sourceDate || "", m.version]),
    lastRescreen: m.lastRescreen,
    nextRescreen: m.nextRescreen,
    distances: auditDistances(r),
    diffReason: auditDiffReason(it)
  };
}
/*AUDIT-CORE-END*/

function auditStampHtml(it) {
  var a = auditStampData(it);
  function pc(x) { return (Math.round(x * 10000) / 100) + "٪"; }
  var present = a.distances.filter(function (d) { return d.ratio !== null; });
  var nearest = present.length ? present.reduce(function (m, d) {
    return d.marginPts < m.marginPts ? d : m; }) : null;
  var nearHtml;
  if (!a.distances.length)
    nearHtml = '<div class="audit-nearest none">مسافة الحد: لا نسب منشورة عندنا لهذا المصدر — غير قابلة للحساب، ولا رقم مخترع</div>';
  else if (nearest && nearest.over)
    nearHtml = '<div class="audit-nearest over">أقرب حد: ' + nearest.label + " تجاوز الحد بـ" +
      Math.abs(nearest.marginPts) + " نقطة</div>";
  else if (nearest)
    nearHtml = '<div class="audit-nearest' + (nearest.ratio / nearest.limit >= 0.8 ? " near" : "") +
      '">أقرب حد: ' + nearest.label + " — تبقّى " + nearest.marginPts + " نقطة عن حد " +
      pc(nearest.limit) + "</div>";
  else
    nearHtml = '<div class="audit-nearest none">مسافة الحد: بنود ناقصة — لا مسافة محسوبة</div>';
  var bars = a.distances.length ? '<div class="audit-bars">' + a.distances.map(function (d) {
    if (d.ratio === null)
      return '<div class="audit-bar"><div class="ab-top"><span>' + d.label +
        '</span><b>بند ناقص — لا مسافة محسوبة</b></div>' +
        '<div class="audit-track"><div class="audit-fill missing"></div></div></div>';
    var pct = Math.min(100, Math.round(d.ratio / d.limit * 1000) / 10);
    var cls = d.over ? " over" : (d.ratio / d.limit >= 0.8 ? " near" : "");
    return '<div class="audit-bar"><div class="ab-top"><span>' + d.label + " " + pc(d.ratio) +
      " من حد " + pc(d.limit) + '</span><b>مسافة الحد ' +
      (d.over ? "تجاوز بـ" + Math.abs(d.marginPts) : "تبقّى " + d.marginPts) + ' نقطة</b></div>' +
      '<div class="audit-track"><div class="audit-fill' + cls + '" style="width:' + pct + '%"></div></div></div>';
  }).join("") + "</div>" : "";
  return '<div class="audit-stamp"><div class="audit-head"><span class="at">🧾 بطاقة حكم قابلة للتدقيق</span>' +
    '<span class="audit-fp" title="بصمة المدخلات — تتغير إن تغير أي مدخل منشور في البطاقة">' +
    a.fingerprint + "</span></div>" + nearHtml + bars +
    '<div class="audit-meta">' +
    '<div><span class="k">المصدر:</span> ' + esc(a.source) +
      (a.sourceDate ? " — " + esc(a.sourceDate) : "") + "</div>" +
    '<div><span class="k">نسخة المنهجية:</span> ' + esc(a.methodVersion) + "</div>" +
    '<div><span class="k">آخر إعادة فرز:</span> ' + esc(a.lastRescreen) + "</div>" +
    '<div><span class="k">إعادة الفرز القادمة:</span> ' + esc(a.nextRescreen) + "</div></div>" +
    '<div class="audit-diff"><span class="k">سبب اختلاف الحكم بين المنهجيات:</span> ' +
    esc(a.diffReason) + "</div>" +
    '<div class="audit-foot">بصمة المدخلات تتغير إن تغير أي مدخل منشور في البطاقة. ' +
    "الفرز الآلي والتصنيف المنسوب لمصدره ليسا فتوى ولا اعتمادًا شرعيًا خارجيًا ولا توصية شراء أو بيع.</div></div>";
}
function doScreen() {
  var r = L.screenCompany({
    name: document.getElementById("coName").value,
    shareType: document.getElementById("coType").value,
    activity: document.getElementById("coActivity").value,
    marketCap: num("coCap"), interestDebt: num("coDebt"), interestDeposits: num("coDep"),
    nonPermissibleIncome: num("coNp"), totalIncome: num("coTotal")
  });
  var cls = r.verdict === "pure" ? "pure" : (r.verdict === "mixed_purifiable" ? "mixed" : "bad");
  var html = "<b style='font-size:16px'>الحكم: " + r.label + "</b>";
  if (r.ratios && typeof r.ratios.debt === "number") {
    html += meter("الديون الربوية / القيمة السوقية", r.ratios.debt, L.AAOIFI_LIMITS.debt);
    html += meter("الودائع الربوية / القيمة السوقية", r.ratios.deposits, L.AAOIFI_LIMITS.deposits);
    html += meter("الدخل غير المشروع / إجمالي الدخل", r.ratios.nonPermissibleIncome, L.AAOIFI_LIMITS.nonPermissibleIncome);
  }
  html += "<ul>" + r.reasons.map(function (x) { return "<li>" + x.text + "</li>"; }).join("") + "</ul>";
  html += auditStampHtml({ id: "MANUAL:" + (document.getElementById("coName").value || ""),
    classification: r.label, source: "مدخلاتك اليدوية في هذه الجلسة (لا مصدر خارجي)",
    sourceDate: new Date().toISOString().slice(0, 10),
    ratios: r.ratios && typeof r.ratios.debt === "number"
      ? { debt: r.ratios.debt, deposits: r.ratios.deposits, np: r.ratios.nonPermissibleIncome } : null });
  html += '<p class="small">فرز آلي بمعيار AAOIFI 21 الموثق — ليس فتوى ولا توصية استثمارية.</p>';
  show("screenOut", cls, html);
  if (r.ratios && typeof r.ratios.nonPermissibleIncome === "number")
    document.getElementById("purRatio").value = Math.round(r.ratios.nonPermissibleIncome * 10000) / 100;
}
function doPurify() {
  var out = [];
  var ratio = num("purRatio"), div = num("purDiv");
  if (typeof ratio === "number" && typeof div === "number")
    out.push("الصيغة أ (نسبة × توزيعات): <b>" + L.purificationByDividendRatio(ratio / 100, div) + "</b>");
  var so = num("purSharesOut");
  var b = (typeof so === "number" && so > 0) ? L.purificationPerShare(num("purNpTotal") || 0, so, num("purMyShares") || 0) : null;
  if (b !== null) out.push("الصيغة ب (لكل سهم × أسهمك): <b>" + b + "</b>");
  if (!out.length) out.push("أدخل بيانات صيغة واحدة على الأقل.");
  out.push('<span class="small">يُخرج مبلغ التطهير صدقةً بلا نية ثواب التبرع المعتاد، بحسب الصيغة الموثقة في المعيار.</span>');
  show("purOut", "info", out.join("<br>"));
}
var pf = null, eqHist = [];
function drawSpark() {
  var c = document.getElementById("spark"), ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);
  if (eqHist.length < 2) return;
  var min = Math.min.apply(null, eqHist), max = Math.max.apply(null, eqHist), rg = (max - min) || 1;
  ctx.beginPath();
  eqHist.forEach(function (v, i) {
    var x = 8 + (c.width - 16) * i / (eqHist.length - 1), y = 54 - (v - min) / rg * 44;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  var cs = getComputedStyle(document.documentElement);
  ctx.strokeStyle = eqHist[eqHist.length - 1] >= eqHist[0] ? cs.getPropertyValue("--up-line").trim() : cs.getPropertyValue("--down-line").trim();
  ctx.lineWidth = 2; ctx.stroke();
}
function initPortfolio() {
  var init = num("ppInit") || 100000;
  pf = new L.PaperPortfolio(init); eqHist = [init];
  renderPf("بدأت محفظة ورقية برأس مال افتراضي " + init);
}
function renderPf(msg) {
  var halt = document.getElementById("haltBox");
  if (pf && pf.halted) { halt.style.display = "block"; halt.textContent = "⛔ " + pf.haltReason + " (البيع لتقليل المخاطر ما زال متاحًا)"; }
  else halt.style.display = "none";
  var html = msg ? esc(msg) : "";
  if (pf) {
    if (msg) eqHist.push(pf.equity());
    var pnl = pf.realizedPnl;
    html += '<div class="kpis"><div class="kpi"><div class="v">' + pf.cash.toFixed(2) + '</div><div class="k">الكاش الافتراضي</div></div>' +
      '<div class="kpi"><div class="v">' + pf.equity().toFixed(2) + '</div><div class="k">قيمة المحفظة</div></div>' +
      '<div class="kpi"><div class="v ' + (pnl >= 0 ? "up" : "down") + '">' + pnl.toFixed(2) + '</div><div class="k">ربح/خسارة محققة</div></div></div>';
    var breaches = pf.stopLossBreaches();
    if (breaches.length) html += "<br>⚠️ تجاوز وقف الخسارة: " + breaches.map(function (b) { return esc(b.symbol) + " (-" + b.dropPct + "%)"; }).join("، ");
    var rows = "";
    for (var s in pf.holdings) { var h = pf.holdings[s]; rows += '<tr><td data-label="الرمز">' + esc(s) + '</td><td data-label="الكمية">' + h.qty + '</td><td data-label="متوسط التكلفة">' + h.avgCost.toFixed(2) + '</td><td data-label="آخر سعر">' + h.lastPrice.toFixed(2) + '</td><td data-label="القيمة">' + (h.qty * h.lastPrice).toFixed(2) + "</td></tr>"; }
    document.getElementById("ppTable").innerHTML = rows ? '<table class="stack"><tr class="hrow"><th>الرمز</th><th>الكمية</th><th>متوسط التكلفة</th><th>آخر سعر</th><th>القيمة</th></tr>' + rows + "</table>" : "";
    drawSpark();
  }
  show("ppOut", "info", html);
}
function needPf() { if (!pf) initPortfolio(); }
/* المحفظة الورقية في ذاكرة الصفحة فقط — تحذير قبل فقدانها بإغلاق التبويب (لا تخزين دائم) */
window.addEventListener("beforeunload", function (e) {
  if (pf && Object.keys(pf.holdings).length) { e.preventDefault(); e.returnValue = ""; }
});
function symVal() { return document.getElementById("ppSym").value || "—"; }
function doBuy() { needPf(); var r = pf.buy(symVal(), num("ppQty") || 0, num("ppPrice") || 0); renderPf(r.ok ? "تم الشراء الورقي ✓" : "مرفوض: " + r.error); }
function doSell() { needPf(); var r = pf.sell(symVal(), num("ppQty") || 0, num("ppPrice") || 0); renderPf(r.ok ? "تم البيع الورقي ✓ (ربح/خسارة الصفقة: " + r.pnl.toFixed(2) + ")" : "مرفوض: " + r.error); }
function doPrice() { needPf(); var r = pf.updatePrice(symVal(), num("ppPrice") || 0); renderPf(r.ok ? "تم تحديث السعر ✓" : "تنبيه: " + r.error); }
function newDay() { needPf(); pf.startNewDay(); renderPf("بدأ يوم جديد — أُعيد ضبط حد الخسارة اليومي."); }

function runAutoUI() {
  var A = window.AutoEngine;
  var r = A.runAuto({ seed: 20261208, days: 120, initialCash: 100000 });
  var html = '<b>تقرير التشغيل الآلي</b> — ' + r.syntheticNotice + ' · بذرة التوليد ' + r.seed + ' · فترة ' + r.days + ' يومًا اصطناعيًا';
  html += '<div class="kpis"><div class="kpi"><div class="v">' + r.finalEquity.toFixed(2) + '</div><div class="k">قيمة المحفظة النهائية (من ' + r.initialCash + ')</div></div>' +
    '<div class="kpi"><div class="v ' + (r.realizedPnl >= 0 ? "up" : "down") + '">' + r.realizedPnl.toFixed(2) + '</div><div class="k">ربح/خسارة محققة (' + r.totalReturnPct + '%)</div></div>' +
    '<div class="kpi"><div class="v">' + r.closedTrades + ' / ' + r.wins + '</div><div class="k">صفقات مغلقة / رابحة</div></div></div>';
  html += '<br><b>المستبعدون شرعيًا آليًا:</b> ' + (r.excluded.length ? r.excluded.map(function (e) { return e.symbol + ' (' + e.verdict + ')'; }).join('، ') : 'لا أحد');
  html += '<br><b>الاستراتيجيات المختارة ولماذا:</b><table class="stack"><tr class="hrow"><th>المرشح</th><th>الاستراتيجية المختارة</th><th>درجة مدير المخاطر</th></tr>' +
    r.selections.map(function (s) { return '<tr><td data-label="المرشح">' + s.symbol + '</td><td data-label="الاستراتيجية المختارة">' + s.strategyName + '</td><td data-label="درجة مدير المخاطر">' + s.score + '</td></tr>'; }).join('') + '</table>';
  html += '<b>تقييم كل الاستراتيجيات (خاسرها ظاهر كما هو):</b><table class="stack"><tr class="hrow"><th>المرشح</th><th>الاستراتيجية</th><th>عائد %</th><th>أقصى تراجع %</th><th>صفقات</th><th>فوز %</th><th>الحكم</th></tr>' +
    r.evaluations.map(function (e) { return '<tr><td data-label="المرشح">' + e.symbol + '</td><td data-label="الاستراتيجية">' + e.strategyName + '</td><td data-label="عائد %" class="' + (e.totalReturnPct >= 0 ? "up" : "down") + '">' + e.totalReturnPct + '</td><td data-label="أقصى تراجع %">' + e.maxDrawdownPct + '</td><td data-label="صفقات">' + e.tradesCount + '</td><td data-label="فوز %">' + e.winRatePct + '</td><td data-label="الحكم">' + (e.eligible ? 'مؤهلة — درجة ' + e.score : 'فيتو: ' + e.veto) + '</td></tr>'; }).join('') + '</table>';
  html += '<b>الصفقات المنفذة آليًا:</b><table class="stack"><tr class="hrow"><th>اليوم</th><th>النوع</th><th>الرمز</th><th>الكمية</th><th>السعر</th><th>النتيجة</th><th>السبب</th></tr>' +
    r.trades.map(function (t) { return '<tr><td data-label="اليوم">' + (t.day + 1) + '</td><td data-label="النوع">' + (t.side === "buy" ? "شراء" : "بيع") + '</td><td data-label="الرمز">' + t.symbol + '</td><td data-label="الكمية">' + t.qty + '</td><td data-label="السعر">' + t.price + '</td><td data-label="النتيجة">' + (typeof t.pnl === "number" ? '<span class="' + (t.pnl >= 0 ? "up" : "down") + '">' + t.pnl + '</span>' : '—') + '</td><td data-label="السبب">' + t.reason + '</td></tr>'; }).join('') + '</table>';
  html += '<p class="small">نتيجة محاكاة على بيانات اصطناعية — ليست وعدًا ولا توقعًا لأي أداء حقيقي، ولا توجد صفقات مضمونة الربح.</p>';
  show("autoOut", "info", html);
  var lg = document.getElementById("autoLog");
  lg.style.display = "block";
  lg.innerHTML = '<b>سجل القرارات الآلية (' + r.log.length + ' قرارًا):</b>' + r.log.map(function (e) {
    return '<div class="le"><span class="actor">' + e.actor + '</span><span class="stamp">' + e.decision + '</span> ' + e.text + '</div>';
  }).join('');
}

/* Demo بنسب فرز حقيقية من سجلنا (SEC EDGAR، لقطة رادار 2026-12-13، إغلاق قيمة سوقية 2026-12-07):
   المبالغ مُطبَّعة على قيمة سوقية 100 مليون ودخل 10 ملايين لتظهر النسب الحقيقية نفسها في نموذج الفرز —
   النسب حقيقية موثقة، والمبالغ التوضيحية ليست القيم الفعلية للشركات. */
var DEMO_COMPANIES = [
  { tag: "نسب حقيقية SEC EDGAR — لقطة 2026-12-13", name: "NVIDIA (NVDA) — نسب فرز حقيقية", nameEn: "NVIDIA (NVDA) — real screening ratios", shareType: "ordinary", activity: "permissible",
    marketCap: 100000000, interestDebt: 268500, interestDeposits: 336200, nonPermissibleIncome: 106510, totalIncome: 10000000 },
  { tag: "نسب حقيقية SEC EDGAR — لقطة 2026-12-13", name: "Walmart (WMT) — نسب فرز حقيقية", nameEn: "Walmart (WMT) — real screening ratios", shareType: "ordinary", activity: "permissible",
    marketCap: 100000000, interestDebt: 4496400, interestDeposits: 1077500, nonPermissibleIncome: 5210, totalIncome: 10000000 },
  { tag: "نسب حقيقية SEC EDGAR — لقطة 2026-12-13", name: "Meta (META) — نسب فرز حقيقية", nameEn: "Meta (META) — real screening ratios", shareType: "ordinary", activity: "permissible",
    marketCap: 100000000, interestDebt: 3581600, interestDeposits: 4974600, nonPermissibleIncome: 105640, totalIncome: 10000000 }
];
function loadDemo() {
  var c = DEMO_COMPANIES[0];
  var en = /[?&]lang=en/.test(location.search) || document.documentElement.lang === "en";
  document.getElementById("coName").value = en ? c.nameEn : c.name;
  document.getElementById("coType").value = c.shareType;
  document.getElementById("coActivity").value = c.activity;
  document.getElementById("coCap").value = c.marketCap;
  document.getElementById("coDebt").value = c.interestDebt;
  document.getElementById("coDep").value = c.interestDeposits;
  document.getElementById("coNp").value = c.nonPermissibleIncome;
  document.getElementById("coTotal").value = c.totalIncome;
  document.getElementById("demoState").innerHTML = en
    ? "Demo on — filled with NVIDIA (NVDA) using its real screening ratios from SEC EDGAR (radar snapshot 2026-12-13; amounts normalised to a 100M market cap so the real ratios show in the form). Press \u201cScreen the company\u201d. <span class='demo-tag'>Paper/educational only — not a fatwa or recommendation.</span>"
    : "وضع Demo مفعّل — عُبّئت NVIDIA (NVDA) بنسب فرزها الحقيقية من SEC EDGAR (لقطة رادار 2026-12-13؛ المبالغ مُطبَّعة على قيمة سوقية 100 مليون لتظهر النسب الحقيقية في النموذج)، اضغط «افرز الشركة». <span class='demo-tag'>ورقي/تعليمي فقط — ليس فتوى ولا توصية.</span>";
}
;

/* طبقة العرض البصري v2 — تقرأ فقط من market-data.js و chart-data.js (بيانات حقيقية محفوظة) ولا تولّد أي سعر */
(function(){
  var snap = window.MARKET_SNAPSHOT, cd = window.CHART_DATA;
  ["tickerTape","tapeMeta","mktGrid","chartCaption","chartMeta","chartCanvas"].forEach(function(id){ if(!document.getElementById(id)){ var d=document.createElement(id==="chartCanvas"?"canvas":"div"); d.id=id; d.style.display="none"; document.body.appendChild(d); } });
  function pct(q){ return q.prevClose ? ((q.price-q.prevClose)/q.prevClose*100) : 0; }
  function fmt(n,d){ return Number(n).toLocaleString('en-US',{minimumFractionDigits:d||2,maximumFractionDigits:d||2}); }
  if(snap && snap.quotes){
    var html='';
    snap.quotes.forEach(function(q){ var c=pct(q); html+='<span class="tick"><b>'+q.symbol+'</b> '+fmt(q.price)+' '+q.currency+' <span class="'+(c>=0?'up':'down')+'">'+(c>=0?'+':'')+c.toFixed(2)+'%</span></span>'; });
    document.getElementById('tickerTape').innerHTML = html + html; /* نسخة ثانية للالتفاف السلس فقط — نفس الأرقام */
    document.getElementById('tapeMeta').textContent = 'مصدر الشريط: '+snap.source+' · وقت اللقطة: '+snap.fetchedAtISO+' · أسعار مؤجلة/بحثية من اللقطة — ليست بثًا حيًا لحظيًا.';
    var cards=[
      {cls:'us', title:'أمريكا — ناسداك/نيويورك', idx:'^GSPC', idxName:'S&P 500', status:'لقطة بحثية مؤجلة من مصدر غير رسمي — ليست بثًا حيًا.'},
      {cls:'sa', title:'السعودية — تداول', idx:'^TASI.SR', idxName:'مؤشر تاسي', status:'لقطة بحثية مؤجلة من مصدر غير رسمي — ليست بثًا حيًا.'},
      {cls:'eg', title:'مصر — البورصة المصرية', idx:'^CASE30', idxName:'مؤشر EGX30', status:'إغلاق يومي فقط في بياناتنا — لا تحديث لحظي.'}
    ];
    document.getElementById('mktGrid').innerHTML = cards.map(function(c){
      var q=null, n=0; snap.quotes.forEach(function(x){ if(x.symbol===c.idx) q=x; if((c.cls==='us'&&x.market==='US')||(c.cls==='sa'&&x.market==='SA')||(c.cls==='eg'&&x.market==='EG')) n++; });
      if(!q) return '';
      var ch=pct(q);
      var countLabel = n ? (n+' رموز في اللقطة') : 'مؤشر فقط — أسهم مصر مستبعدة من الشريط لأن مصدرها قديم (2024)';
      return '<div class="mkt '+c.cls+'"><h3>'+c.title+'</h3><div class="small">'+c.idxName+' · '+countLabel+'</div><div class="idx">'+fmt(q.price)+'</div><div class="chg '+(ch>=0?'up':'down')+'">'+(ch>=0?'+':'')+ch.toFixed(2)+'% عن إغلاق سابق '+fmt(q.prevClose)+' '+q.currency+'</div><div class="st">'+c.status+'<br>وقت سوق المؤشر: '+(q.marketTimeISO||'—')+'<br>ختم جلب اللقطة: '+snap.fetchedAtISO+'</div></div>';
    }).join('');
  }
  if(cd && cd.candles){
    document.getElementById('chartCaption').textContent = 'الرمز المرجعي: '+cd.symbol+' ('+cd.name+') — آخر '+cd.sessions+' جلسة من '+cd.periodFrom+' إلى '+cd.periodTo+'.';
    document.getElementById('chartMeta').innerHTML = '<span class="chip">المصدر: '+cd.source+'</span><span class="chip">الفترة: '+cd.periodFrom+' ← '+cd.periodTo+'</span><span class="chip">الجلسات: '+cd.sessions+'</span><span class="chip">العملة: '+cd.currency+'</span>';
    var cv=document.getElementById('chartCanvas'), ctx=cv.getContext('2d');
    function themeColors(){ var cs=getComputedStyle(document.documentElement); function v(n){ return cs.getPropertyValue(n).trim(); } return { bg:v('--chart-bg'), grid:v('--grid-line'), axis:v('--axis-text'), up:v('--candle-up'), down:v('--candle-down') }; }
    function draw(n){ var TC=themeColors();
      var W=cv.width,H=cv.height,padR=64,padB=22,padT=10,padL=6, iw=W-padR-padL, ih=H-padT-padB;
      ctx.clearRect(0,0,W,H); ctx.fillStyle=TC.bg; ctx.fillRect(0,0,W,H);
      var data=cd.candles, hi=-1e18, lo=1e18;
      data.forEach(function(k){ hi=Math.max(hi,k.h); lo=Math.min(lo,k.l); });
      var rg=(hi-lo)||1; hi+=rg*0.06; lo-=rg*0.06; rg=hi-lo;
      function Y(v){ return padT+ih-(v-lo)/rg*ih; }
      ctx.strokeStyle=TC.grid; ctx.fillStyle=TC.axis; ctx.font='11px Tahoma'; ctx.lineWidth=1;
      for(var g=0; g<=4; g++){ var v=lo+rg*g/4, y=Y(v); ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(W-padR,y); ctx.stroke(); ctx.fillText(fmt(v), W-padR+8, y+4); }
      var step=iw/data.length, bw=Math.max(2, step*0.62);
      for(var i=0;i<n;i++){ var k=data[i], x=padL+step*i+step/2, up=k.c>=k.o, col=up?TC.up:TC.down;
        ctx.strokeStyle=col; ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(x,Y(k.h)); ctx.lineTo(x,Y(k.l)); ctx.stroke();
        var y1=Y(Math.max(k.o,k.c)), y2=Y(Math.min(k.o,k.c)); ctx.fillRect(x-bw/2, y1, bw, Math.max(1.5, y2-y1)); }
      ctx.fillStyle=TC.axis; [0, Math.floor(data.length/2), data.length-1].forEach(function(i){ var x=padL+step*i; ctx.fillText(data[i].d, Math.min(x, W-150), H-6); });
    }
    window.__redrawChart=function(){ draw(cd.candles.length); };
    var start=null;
    function anim(ts){ if(!start) start=ts; var p=Math.min(1,(ts-start)/1300); draw(Math.max(2, Math.floor(cd.candles.length*p))); if(p<1) requestAnimationFrame(anim); }
    requestAnimationFrame(anim);
  }
})();

;

/* PWA: تسجيل Service Worker — تعبئة فقط، لا يغيّر أي منطق في الأداة */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  });
}

;

/* قفل المالك — أول استخدام على الجهاز: المالك يعيّن رقمه السري بنفسه (أرقام، 4 على الأقل)،
   ولا يُحفظ إلا بصمة PBKDF2-SHA256 (150 ألف جولة + ملح عشوائي لكل جهاز) في localStorage
   على جهازه فقط (توحيد معيار المنظومة — حزمة أمن نموذج 7). البصمة القديمة (SHA-256 ببادئة
   التطبيق) تُتحقق مرة واحدة عند أول فتح ناجح ثم تُرحَّل تلقائيًا دون فقدان بيانات الجهاز.
   لا يوجد أي رقم سري داخل هذا الكود، ولا استرجاع عند النسيان إلا بمسح بيانات الجهاز. */
(function(){
  var HKEY='stt:lock_hash', AKEY='stt:lock_attempts', WKEY='stt:lock_wait';
  var gate=document.getElementById('lockGate');
  var ITER=150000;
  function hex(buf){ return Array.prototype.map.call(new Uint8Array(buf),function(x){return ('0'+x.toString(16)).slice(-2)}).join(''); }
  function unhex(s){ var a=new Uint8Array(s.length/2); for(var i=0;i<a.length;i++) a[i]=parseInt(s.substr(i*2,2),16); return a; }
  function subtleOk(){ return !!(window.crypto&&crypto.subtle&&crypto.subtle.digest&&crypto.subtle.importKey); }
  /* البصمة القديمة — للتحقق والترحيل فقط، لا تُنشأ بها بصمات جديدة في سياق آمن */
  function shaLegacy(t){
    if(subtleOk()){
      return crypto.subtle.digest('SHA-256',new TextEncoder().encode('stt:'+t)).then(hex);
    }
    var h=0; for(var i=0;i<t.length;i++){ h=(h*31+t.charCodeAt(i))>>>0; } return Promise.resolve('w'+h);
  }
  function pbkdf2(t,saltHex,iter){
    return crypto.subtle.importKey('raw',new TextEncoder().encode('stt:'+t),'PBKDF2',false,['deriveBits'])
      .then(function(k){ return crypto.subtle.deriveBits(
        {name:'PBKDF2',hash:'SHA-256',salt:unhex(saltHex),iterations:iter},k,256); })
      .then(hex);
  }
  function newRecord(t){
    if(!subtleOk()||!crypto.getRandomValues) return shaLegacy(t); /* خارج سياق آمن فقط */
    var salt=new Uint8Array(16); crypto.getRandomValues(salt);
    var saltHex=hex(salt.buffer);
    return pbkdf2(t,saltHex,ITER).then(function(h){ return 'pbkdf2$'+ITER+'$'+saltHex+'$'+h; });
  }
  function eqConst(a,b){
    if(a.length!==b.length) return false;
    var d=0; for(var i=0;i<a.length;i++) d|=a.charCodeAt(i)^b.charCodeAt(i);
    return d===0;
  }
  /* يتحقق من الرقم مقابل المحفوظ أيًا كان جيله؛ وعند نجاح بصمة قديمة يرحّلها فورًا */
  function verify(t,saved){
    var parts=String(saved).split('$');
    if(parts[0]==='pbkdf2'&&parts.length===4){
      if(!subtleOk()) return Promise.resolve(false);
      return pbkdf2(t,parts[2],parseInt(parts[1],10)||ITER)
        .then(function(h){ return eqConst(h,parts[3]); })
        .catch(function(){ return false; });
    }
    return shaLegacy(t).then(function(h){
      if(!eqConst(h,String(saved))) return false;
      return newRecord(t).then(function(rec){
        try{ localStorage.setItem(HKEY,rec); }catch(e){}
        return true;
      }).catch(function(){ return true; }); /* فشل الترحيل لا يقفل على المالك */
    });
  }
  function openApp(){ gate.style.display='none'; document.body.style.overflow=''; try{ sessionStorage.setItem('hvi-unlocked-v30','1'); }catch(e){} }
  function waitLeft(){ try{ return Math.max(0,parseInt(localStorage.getItem(WKEY)||'0',10)-Date.now()); }catch(e){ return 0; } }
  function start(){
    var saved=null; try{ saved=localStorage.getItem(HKEY); }catch(e){}
    var setup=!saved;
    if(!setup){ try{ if(sessionStorage.getItem('hvi-unlocked-v30')==='1'){ openApp(); return; } }catch(e){} }
    gate.style.display='flex'; document.body.style.overflow='hidden';
    var pin=document.getElementById('lockPin'), pin2=document.getElementById('lockPin2'),
        btn=document.getElementById('lockBtn'), err=document.getElementById('lockErr'),
        title=document.getElementById('lockTitle'), msg=document.getElementById('lockMsg'),
        forgot=document.getElementById('lockForgot');
    pin.value=''; pin2.value=''; err.textContent='';
    if(setup){
      title.textContent='أهلًا بيك في تحرّي تريدنج';
      msg.textContent='أول مرة بس على الجهاز ده: اختر رقمك السري (أرقام، 4 على الأقل) — انت اللي بتختاره، ومحدش غيرك يعرفه، ومش بيتبعت لأي مكان. خلي بالك: لو نسيته مفيش استرجاع — الحل الوحيد مسح بيانات التطبيق على الجهاز ده، وبيضيع معاها أي محفظة ورقية وبيانات محفوظة عليه.';
      pin2.style.display='block'; forgot.style.display='none'; btn.textContent='احفظ وافتح التطبيق';
    } else {
      title.textContent='التطبيق مقفول';
      msg.textContent='اكتب رقمك السري عشان تفتح تحرّي تريدنج. لو نسيته، إعادة التعيين بتمسح بيانات التطبيق على الجهاز ده (ومنها أي محفظة ورقية) ومفيش استرجاع لها.';
      pin2.style.display='none'; forgot.style.display='inline-block'; btn.textContent='افتح التطبيق';
    }
    function applyWait(){
      var left=waitLeft(); if(left<=0) return;
      btn.disabled=true;
      var iv=setInterval(function(){
        var l=waitLeft();
        if(l<=0){ clearInterval(iv); btn.disabled=false; err.textContent=''; }
        else { err.textContent='محاولات غلط كتير — استنى '+Math.ceil(l/1000)+' ثانية وحاول تاني.'; }
      },500);
      err.textContent='محاولات غلط كتير — استنى '+Math.ceil(left/1000)+' ثانية وحاول تاني.';
    }
    applyWait();
    btn.onclick=function(){
      var v=pin.value.trim();
      if(!/^\d{4,}$/.test(v)){ err.textContent='الرقم السري لازم يكون أرقام بس، 4 أرقام على الأقل.'; return; }
      if(setup){
        if(v!==pin2.value.trim()){ err.textContent='التأكيد مش مطابق للرقم السري — راجعهم وحاول تاني.'; return; }
        newRecord(v).then(function(rec){ try{ localStorage.setItem(HKEY,rec); }catch(e){} openApp(); });
      } else {
        verify(v,saved).then(function(ok){
          if(ok){ try{ localStorage.removeItem(AKEY); localStorage.removeItem(WKEY); }catch(e){} openApp(); }
          else {
            var n=0; try{ n=parseInt(localStorage.getItem(AKEY)||'0',10)+1; localStorage.setItem(AKEY,String(n)); }catch(e){}
            if(n>=3){ var secs=Math.min(30*Math.pow(2,n-3),300); try{ localStorage.setItem(WKEY,String(Date.now()+secs*1000)); }catch(e){} applyWait(); }
            else { err.textContent='الرقم السري مش صح — حاول تاني. ('+(3-n)+' محاولات قبل الانتظار)'; }
          }
        });
      }
    };
    pin.addEventListener('keydown',function(e){ if(e.key==='Enter') btn.click(); });
    pin2.addEventListener('keydown',function(e){ if(e.key==='Enter') btn.click(); });
    forgot.onclick=function(){
      if(confirm('تحذير: إعادة تعيين القفل هتمسح نهائيًا بيانات التطبيق المحفوظة على الجهاز ده — الرقم السري وأي محفظة ورقية وبيانات تجريبية — ومفيش أي استرجاع لها، وبعدها هتعيّن رقم سري جديد. متأكد؟')){
        try{ localStorage.clear(); }catch(e){}
        start();
      }
    };
  }
  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded',start); } else { start(); }
})();

;

/* مبدّل الوضع الليلي/النهاري — عرض بصري فقط: يحفظ الاختيار على الجهاز ويعيد رسم الرسوم بألوان الثيم */
(function(){
  var KEY='stt:theme';
  var SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3L19 19M19 5l-1.7 1.7M6.7 17.3L5 19"/></svg>';
  var MOON='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.6 14.5A8.8 8.8 0 0 1 9.5 3.4a.6.6 0 0 0-.8-.8 10.2 10.2 0 1 0 12.7 12.7.6.6 0 0 0-.8-.8z"/></svg>';
  var btn=document.getElementById('themeToggle');
  function current(){ return document.documentElement.getAttribute('data-theme')==='dark' ? 'dark' : 'light'; }
  function paint(){
    if(!btn) return;
    if(current()==='light'){ btn.innerHTML=MOON+'<span class="tt-text">ليلي</span>'; }
    else { btn.innerHTML=SUN+'<span class="tt-text">نهاري</span>'; }
  }
  function apply(t){
    if(t==='dark'){ document.documentElement.setAttribute('data-theme','dark'); }
    else { document.documentElement.removeAttribute('data-theme'); }
    var m=document.getElementById('metaThemeColor'); if(m) m.setAttribute('content', t==='dark' ? '#0b0e11' : '#092240');
    try{ localStorage.setItem(KEY,t); }catch(e){}
    paint();
    if(window.__redrawChart) window.__redrawChart();
    if(window.drawSpark) window.drawSpark();
  }
  if(btn){ btn.addEventListener('click', function(){ apply(current()==='light' ? 'dark' : 'light'); }); }
  paint();
})();

;

/* تنقّل مدمج — 4 وجهات أساسية + لوحة «المزيد» (عرض فقط، لا يمس أي منطق):
   اللوحة تُفتح بزر «المزيد» وتُغلق عند اختيار قسم أو النقر خارجها أو زر Esc،
   وتمييز القسم الحالي يتم بمراقبة التمرير (Scrollspy) عند توفرها.
   على الجوال (≤720px) عنصر التنقّل نفسه ثابت أسفل الشاشة (CSS فقط) فيعمل هذا الكود
   ذاته على الشريطين العلوي والسفلي دون أي ازدواج في العناصر أو الروابط،
   وإزاحة Scrollspy العلوية تُخفَّض إلى 66px لأن التكدّس العلوي هناك هو الترويسة فقط. */
(function(){
  var btn=document.getElementById('moreBtn'), panel=document.getElementById('morePanel');
  if(!btn||!panel) return;
  var links=[].slice.call(document.querySelectorAll('a[data-nav]'));
  var moreIds=['sec-chart','sec-purify','sec-demo','sec-refs','sec-fiq','sec-zakat','sec-news'];
  function isOpen(){ return panel.classList.contains('open'); }
  function close(){ panel.classList.remove('open'); btn.setAttribute('aria-expanded','false'); }
  function toggle(e){ if(e&&e.stopPropagation) e.stopPropagation(); if(isOpen()) close(); else { panel.classList.add('open'); btn.setAttribute('aria-expanded','true'); } }
  var x=document.createElement('button'); x.type='button'; x.className='mp-close'; x.textContent='\u00d7'; x.setAttribute('aria-label','Close'); x.addEventListener('click',function(e){e.stopPropagation();close();}); panel.appendChild(x);
  btn.addEventListener('click', toggle);
  links.forEach(function(a){ a.addEventListener('click', function(){ setActive(a.getAttribute('data-sec')); close(); }); });
  document.addEventListener('click', function(e){ if(isOpen() && e.target!==btn && !panel.contains(e.target)) close(); });
  document.addEventListener('keydown', function(e){ if(e.key==='Escape') close(); });
  function setActive(id){
    links.forEach(function(a){ a.classList.toggle('active', a.getAttribute('data-sec')===id); });
    btn.classList.toggle('has-active', moreIds.indexOf(id)>=0);
  }
  setActive(document.body.getAttribute('data-page-sec') || 'sec-markets');
  if('IntersectionObserver' in window){
    var seen={};
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(en){ seen[en.target.id]=en.intersectionRatio; });
      var best=null, br=0;
      for(var id in seen){ if(seen[id]>br){ br=seen[id]; best=id; } }
      if(best) setActive(best);
    }, { rootMargin:'-' + ((window.matchMedia && window.matchMedia('(max-width: 720px)').matches) ? 66 : 112) + 'px 0px -55% 0px', threshold:[0,0.25,0.5,1] });
    ['sec-markets','sec-chart','sec-demo','sec-screen','sec-purify','sec-paper','sec-auto','sec-refs','sec-fiq','sec-zakat','sec-news'].forEach(function(id){
      var el=document.getElementById(id); if(el) io.observe(el);
    });
  }
})();

;

/* قسم الذكاء المالي — حاسبة مؤشرات + اختبار وعي. يعمل محليًا بالكامل على الجهاز،
   لا يرسل أي رقم لأي مكان، ولا يمس أي منطق قائم (عرض وقياس ذاتي فقط). */
var FIQ = { numbers: null, awareness: null };
try{ var _fn = localStorage.getItem("hvi-fiq-numbers"), _fa = localStorage.getItem("hvi-fiq-awareness"); if(_fn !== null) FIQ.numbers = +_fn; if(_fa !== null) FIQ.awareness = +_fa; }catch(e){}
var FIQ_POINTS = [[0,1,2],[0,1,2],[0,1,2],[0,1,2],[0,1,2],[0,1,2],[0,1,2],[0,1,2]];
function fiqNum(id) {
  var el = document.getElementById(id);
  var v = el ? parseFloat(el.value) : NaN;
  if (isNaN(v) || !isFinite(v) || v < 0) return 0;
  return v;
}
function fiqPct(x) { return (Math.round(x * 1000) / 10) + "%"; }
function fiqFmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
function fiqLevel(score) {
  if (score >= 80) return "ذكاء مالي عالٍ";
  if (score >= 60) return "متقدم";
  if (score >= 40) return "نامٍ";
  return "بداية الطريق";
}
function fiqShowCombined() {
  if (FIQ.numbers === null || FIQ.awareness === null) return "";
  var c = Math.round(0.7 * FIQ.numbers + 0.3 * FIQ.awareness);
  return '<p style="margin-top:8px">المتوسط المرجّح المقترح (70% أرقام + 30% وعي): <b>' + c + ' / 100</b> — ' + fiqLevel(c) + '</p>';
}
function fiqCalc() {
  var cur = document.getElementById("fiqCur").value;
  var income = fiqNum("fiqIncome"), essential = fiqNum("fiqEssential"), luxury = fiqNum("fiqLuxury"),
      saving = fiqNum("fiqSaving"), invest = fiqNum("fiqInvest"), debtTotal = fiqNum("fiqDebtTotal"),
      debtMonthly = fiqNum("fiqDebtMonthly"), emergency = fiqNum("fiqEmergency");
  var out = document.getElementById("fiqOut");
  if (income <= 0) {
    FIQ.numbers = null;
    out.className = "result info"; out.style.display = "block";
    out.innerHTML = "<b>أدخل دخلك الشهري أولًا</b> — كل المؤشرات نسبٌ من الدخل، وبدونه لا توجد درجة. بقية الأرقام اختيارية وتُحسب بصفر إن تُركت فارغة.";
    return;
  }
  var rSave = saving / income, rInv = invest / income, rDebt = debtMonthly / income, rLux = luxury / income;
  var months = essential > 0 ? emergency / essential : (emergency > 0 ? 24 : 0);
  function clamp(x) { return Math.max(0, Math.min(100, x)); }
  var sSave = clamp(rSave / 0.30 * 100);
  var sInv = clamp(rInv / 0.20 * 100);
  var sEmg = clamp(months / 6 * 100);
  var sDebt = clamp(100 * (1 - rDebt / 0.40));
  var sLux = clamp(100 * (0.30 - rLux) / 0.25);
  var score = Math.round(0.25 * sSave + 0.20 * sInv + 0.20 * sEmg + 0.20 * sDebt + 0.15 * sLux);
  FIQ.numbers = score; try{localStorage.setItem("hvi-fiq-numbers", score);}catch(e){}
  function st(kind, v) {
    if (kind === "save") return v >= 0.20 ? ["ممتاز", "good"] : (v >= 0.10 ? ["جيد", "mid"] : ["يحتاج تحسين", "low"]);
    if (kind === "inv") return v >= 0.15 ? ["ممتاز", "good"] : (v >= 0.05 ? ["جيد", "mid"] : ["يحتاج تحسين", "low"]);
    if (kind === "debt") return v <= 0 ? ["ممتاز — لا أقساط", "good"] : (v <= 0.20 ? ["جيد", "mid"] : ["يحتاج تحسين", "low"]);
    if (kind === "emg") return v >= 6 ? ["ممتاز", "good"] : (v >= 3 ? ["جيد", "mid"] : ["يحتاج تحسين", "low"]);
    return v <= 0.10 ? ["ممتاز", "good"] : (v <= 0.20 ? ["جيد", "mid"] : ["يحتاج تحسين", "low"]);
  }
  var inds = [
    { n: "معدل الادخار", v: fiqPct(rSave) + " من الدخل", s: st("save", rSave) },
    { n: "نسبة الاستثمار", v: fiqPct(rInv) + " من الدخل", s: st("inv", rInv) },
    { n: "عبء الدين (الأقساط)", v: fiqPct(rDebt) + " من الدخل" + (debtTotal > 0 ? " — إجمالي القائم " + fiqFmt(debtTotal) + " " + cur : ""), s: st("debt", rDebt) },
    { n: "صندوق الطوارئ", v: essential > 0 ? (Math.round(months * 10) / 10) + " شهر من الضروريات" : (emergency > 0 ? "لديك مدخرات طوارئ (أدخل ضرورياتك لحساب الأشهر بدقة)" : "لا مدخرات طوارئ بعد"), s: st("emg", months) },
    { n: "نسبة الكماليات", v: fiqPct(rLux) + " من الدخل", s: st("lux", rLux) }
  ];
  var tips = [];
  if (sSave < 100) { var g1 = Math.max(0, 0.20 * income - saving); tips.push({ gap: 0.25 * (100 - sSave), t: "ارفع ادخارك: حوّل مبلغًا ثابتًا يوم نزول الدخل قبل أي مصروف («ادفع لنفسك أولًا»). الوصول إلى 20% من الدخل يحتاج +" + fiqFmt(g1) + " " + cur + " شهريًا فوق ادخارك الحالي." }); }
  if (sInv < 100) { var g2 = Math.max(0, (rInv < 0.10 ? 0.10 : 0.20) * income - invest); var invTip = rInv < 0.10 ? "ابدأ/ارفع استثمارًا حلالًا منتظمًا (بعد فرزه شرعيًا والتحقق من ترخيصه) بدل ترك الفائض نقدًا يتآكل. الهدف الأولي 10% من الدخل يحتاج +" + fiqFmt(g2) + " " + cur + " شهريًا فوق استثمارك الحالي." : "أحسنت، وصلت إلى الهدف الأولي 10% من الدخل أو تجاوزته. الهدف التالي 20% من الدخل يحتاج +" + fiqFmt(g2) + " " + cur + " شهريًا فوق استثمارك الحالي، مع استمرار الفرز الشرعي والتحقق من الترخيص."; tips.push({ gap: 0.20 * (100 - sInv), t: invTip }); }
  if (sEmg < 100) { var g3 = Math.max(0, (6 - months) * essential); tips.push({ gap: 0.20 * (100 - sEmg), t: "ابنِ صندوق طوارئ حتى 6 أشهر من مصروفاتك الضرورية في حساب منفصل لا يُمسّ إلا لضرورة حقيقية" + (essential > 0 ? " — المتبقي للهدف نحو " + fiqFmt(g3) + " " + cur + "." : ".") }); }
  if (sDebt < 100) tips.push({ gap: 0.20 * (100 - sDebt), t: "سرّع التخلص من الالتزامات القائمة بأقساط إضافية كلما استطعت، ولا تُقدم على أي اقتراض ربوي جديد — كل قسط يختفي يحرّر دخلك ويرفع درجتك." });
  if (sLux < 100) tips.push({ gap: 0.15 * (100 - sLux), t: "راجع مصروفاتك الكمالية: إلغاء بند واحد متكرر كل شهر بداية كافية دون حرمان، وحوّل ما توفّره للادخار مباشرة." });
  tips.sort(function (a, b) { return b.gap - a.gap; });
  var html = '<div class="fiq-gauge"><div class="fiq-ring" style="background:conic-gradient(var(--emerald) ' + score + '%, var(--deep) ' + score + '%)"><div class="in"><span class="n">' + score + '</span><span class="t">من 100</span></div></div>' +
    '<div><div class="fiq-lvl">درجة الأرقام: ' + fiqLevel(score) + '</div><div class="fiq-bar" style="width:200px;max-width:60vw"><div class="fill" style="width:' + score + '%"></div></div>' +
    '<p class="small" style="margin-top:6px">المستويات: أقل من 40 بداية الطريق · 40–59 نامٍ · 60–79 متقدم · 80 فأكثر ذكاء مالي عالٍ</p></div></div>';
  html += inds.map(function (x) { return '<div class="fiq-ind"><span>' + x.n + ' — <span class="val">' + x.v + '</span></span><span class="st ' + x.s[1] + '">' + x.s[0] + '</span></div>'; }).join("");
  if (tips.length) html += '<p style="margin-top:10px"><b>توصيات عملية مرتبة بالأثر (أعلى فجوة أولًا):</b></p><ul class="fiq-tips">' + tips.slice(0, 4).map(function (x) { return "<li>" + x.t + "</li>"; }).join("") + "</ul>";
  else html += '<p style="margin-top:10px"><b>وضعك ممتاز في كل المؤشرات</b> — حافظ على العادات، واجعل الزكاة والصدقة بندًا ثابتًا محسوبًا في خطتك فهما بركة المال ونماؤه.</p>';
  html += fiqShowCombined();
  out.className = "result info"; out.style.display = "block"; out.innerHTML = html;
}
function fiqReset() {
  ["fiqIncome","fiqEssential","fiqLuxury","fiqSaving","fiqInvest","fiqDebtTotal","fiqDebtMonthly","fiqEmergency"].forEach(function (id) {
    var el = document.getElementById(id); if (el) el.value = "";
  });
  FIQ.numbers = null; try{localStorage.removeItem("hvi-fiq-numbers");}catch(e){}
  var out = document.getElementById("fiqOut");
  out.style.display = "none"; out.innerHTML = "";
}
try{ var _fq = JSON.parse(localStorage.getItem("hvi-fiq-answers") || "{}"); for(var _i=0;_i<8;_i++){ if(_fq[_i] !== undefined){ var _el = document.getElementById("fiqQ"+_i+"abc"[_fq[_i]]); if(_el) _el.checked = true; } } document.querySelectorAll("input[name^=fiqQ]").forEach(function(r){ r.addEventListener("change", function(){ var a = {}; try{ a = JSON.parse(localStorage.getItem("hvi-fiq-answers") || "{}"); }catch(e){} a[r.name.slice(4)] = "abc".indexOf(r.id.slice(-1)); try{ localStorage.setItem("hvi-fiq-answers", JSON.stringify(a)); }catch(e){} }); });}catch(e){}
function fiqQuizAnswer(i) {
  var ids = ["a", "b", "c"];
  for (var j = 0; j < 3; j++) {
    var el = document.getElementById("fiqQ" + i + ids[j]);
    if (el && el.checked) return j;
  }
  return -1;
}
function fiqQuiz() {
  var total = 0, missing = [];
  var stored = {}; try{ stored = JSON.parse(localStorage.getItem("hvi-fiq-answers") || "{}"); }catch(e){}
  for (var i = 0; i < 8; i++) {
    var a = fiqQuizAnswer(i); if (a < 0 && stored[i] !== undefined) a = stored[i];
    if (a < 0) missing.push(i + 1); else total += FIQ_POINTS[i][a];
  }
  var out = document.getElementById("fiqQuizOut");
  out.className = "result info"; out.style.display = "block";
  if (missing.length) {
    out.innerHTML = "<b>أكمل الاختبار:</b> لم تُجب عن الأسئلة أرقام: " + missing.join("، ") + " — أجب عن الثمانية كلها لتظهر درجتك.";
    return;
  }
  var score = Math.round(total / 16 * 100);
  FIQ.awareness = score; try{localStorage.setItem("hvi-fiq-awareness", score);}catch(e){}
  out.innerHTML = '<div class="fiq-lvl">درجة الوعي: ' + score + ' / 100 — ' + fiqLevel(score) + '</div>' +
    '<div class="fiq-bar"><div class="fill" style="width:' + score + '%"></div></div>' +
    '<p class="small" style="margin-top:6px">درجة الوعي مستقلة عن درجة الأرقام: الوعي يقود العادات، والعادات تصنع الأرقام.</p>' + fiqShowCombined();
}
function fiqQuizReset() {
  for (var i = 0; i < 8; i++) ["a", "b", "c"].forEach(function (s) {
    var el = document.getElementById("fiqQ" + i + s); if (el) el.checked = false;
  });
  FIQ.awareness = null; try{localStorage.removeItem("hvi-fiq-awareness");}catch(e){}
  var out = document.getElementById("fiqQuizOut");
  out.style.display = "none"; out.innerHTML = "";
}

;

/* حاسبة زكاة المال — حساب مساعد محلي بالكامل على الجهاز، على ضوء القواعد المشهورة
   المعلنة داخل القسم. ليست فتوى، ولا تمس أي منطق قائم. */
function zkNum(id) {
  var el = document.getElementById(id);
  var v = el ? parseFloat(el.value) : NaN;
  if (isNaN(v) || !isFinite(v) || v < 0) return 0;
  return v;
}
function zkFmt(n) {
  var r = Math.round(n * 100) / 100;
  var parts = String(r).split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return parts.join(".");
}
function zkCalc() {
  var cur = document.getElementById("zkCur").value;
  var cash = zkNum("zkCash"), goldG = zkNum("zkGoldG"), goldPrice = zkNum("zkGoldPrice"),
      silverG = zkNum("zkSilverG"), silverPrice = zkNum("zkSilverPrice"),
      trade = zkNum("zkTrade"), invest = zkNum("zkInvest"), recv = zkNum("zkRecv"),
      debtDue = zkNum("zkDebtDue");
  var deduct = document.getElementById("zkDeductDebt").checked;
  var base = document.getElementById("zkNisabBase").value;
  var hawl = document.getElementById("zkHawl").value;
  var out = document.getElementById("zkOut");
  out.className = "result info"; out.style.display = "block";
  var goldVal = goldG * goldPrice, silverVal = silverG * silverPrice;
  var warnings = [];
  if (goldG > 0 && goldPrice <= 0) warnings.push("أدخلت وزن ذهب بلا سعر جرام — لم تُحتسب له قيمة. ضع سعر اليوم.");
  if (silverG > 0 && silverPrice <= 0) warnings.push("أدخلت وزن فضة بلا سعر جرام — لم تُحتسب لها قيمة. ضع سعر اليوم.");
  var nisabPrice = base === "gold" ? goldPrice : silverPrice;
  var nisab = base === "gold" ? 85 * goldPrice : 595 * silverPrice;
  if (nisabPrice <= 0) {
    out.innerHTML = "<b>ينقص سعر الجرام لحساب النصاب:</b> النصاب المختار يعتمد على سعر جرام " + (base === "gold" ? "الذهب" : "الفضة") + " — أدخل سعر اليوم (من مصدر تثق به) ثم أعد الحساب." +
      (warnings.length ? '<p style="margin-top:6px">تنبيهات: ' + warnings.join(" · ") + "</p>" : "");
    return;
  }
  var total = cash + goldVal + silverVal + trade + invest + recv;
  var deducted = deduct ? Math.min(debtDue, total) : 0;
  var net = total - deducted;
  var reached = net >= nisab;
  var zakat = reached ? net * 0.025 : 0;
  var rows = [
    ["النقد (بنوك + كاش)", cash],
    ["الذهب (" + goldG + " جم × " + zkFmt(goldPrice) + ")", goldVal],
    ["الفضة (" + silverG + " جم × " + zkFmt(silverPrice) + ")", silverVal],
    ["عروض التجارة (بسعر البيع)", trade],
    ["استثمارات وأسهم (بالقيمة المدخلة)", invest],
    ["ديون مرجوة السداد", recv],
    ["إجمالي المال الزكوي قبل الخصم", total],
    ["الديون الحالة المخصومة" + (deduct ? "" : " (الخصم موقوف باختيارك)"), deducted],
    ["صافي المال الزكوي", net],
    ["النصاب (" + (base === "gold" ? "85 جم ذهب" : "595 جم فضة") + ")", nisab]
  ];
  var html = rows.map(function (r) {
    return '<div class="fiq-ind"><span>' + r[0] + '</span><span class="val">' + zkFmt(r[1]) + ' ' + cur + '</span></div>';
  }).join("");
  if (warnings.length) html += '<p style="margin-top:8px">تنبيهات: ' + warnings.join(" · ") + "</p>";
  if (!reached) {
    html += '<p style="margin-top:10px"><b>النتيجة: لم يبلغ مالك النصاب</b> — صافي مالك الزكوي (' + zkFmt(net) + ' ' + cur + ') أقل من النصاب (' + zkFmt(nisab) + ' ' + cur + '), فلا زكاة واجبة عليه بهذه الأرقام. والصدقة خير في كل حال.</p>';
  } else if (hawl === "no") {
    html += '<p style="margin-top:10px"><b>النتيجة: بلغ مالك النصاب، لكن لم يحل عليه الحول بعد</b> — فالمبلغ التالي <b>تقدير</b> لما سيستحق عند تمام الحول القمري إن بقي المال على حاله:</p>' +
      '<div class="zk-big">' + zkFmt(zakat) + ' <small>' + cur + ' (تقدير — الزكاة = 2.5% × الصافي)</small></div>';
  } else {
    html += '<p style="margin-top:10px"><b>النتيجة: بلغ مالك النصاب وحال عليه الحول</b> — زكاتك المستحقة:</p>' +
      '<div class="zk-big">' + zkFmt(zakat) + ' <small>' + cur + ' (ربع العشر — 2.5% × الصافي)</small></div>' +
      '<p class="small" style="margin-top:8px">من آداب الإخراج: أخرجها بنيّة خالصة وطيب نفس، وعجّل بها عند وجوبها ولا تؤخّرها بلا عذر. واحرص على إيصالها لمستحقيها من الأصناف الثمانية، والأقربون المحتاجون أولى إن كانوا من أهلها.</p>';
  }
  out.innerHTML = html;
}
function zkReset() {
  ["zkCash","zkGoldG","zkGoldPrice","zkSilverG","zkSilverPrice","zkTrade","zkInvest","zkRecv","zkDebtDue"].forEach(function (id) {
    var el = document.getElementById(id); if (el) el.value = "";
  });
  var d = document.getElementById("zkDeductDebt"); if (d) d.checked = true;
  var b = document.getElementById("zkNisabBase"); if (b) b.value = "gold";
  var h = document.getElementById("zkHawl"); if (h) h.value = "yes";
  var out = document.getElementById("zkOut");
  out.style.display = "none"; out.innerHTML = "";
}

;

/* سوق الكريبتو (مراقبة فقط) + أخبار السوق — جلب حي من متصفح المستخدم مع رجوع صادق للقطة محفوظة.
   لا تداول ولا حفظ أداء ولا توصيات؛ والفرز/المحفظة/التشغيل الآلي لا تعرف شيئًا عن هذا الكود. */
var CRYPTO_SYMS = [["BTCUSDT", "بيتكوين BTC"], ["ETHUSDT", "إيثيريوم ETH"], ["BNBUSDT", "بينانس BNB"], ["SOLUSDT", "سولانا SOL"], ["XRPUSDT", "ريبل XRP"], ["ADAUSDT", "كاردانو ADA"], ["DOGEUSDT", "دوجكوين DOGE"], ["LINKUSDT", "تشين لينك LINK"]];
function cryptoFmtPrice(p) {
  var n = parseFloat(p); if (isNaN(n)) return "—";
  var dec = n >= 1 ? 2 : 4;
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}
function cryptoVolFmt(v) {
  var n = parseFloat(v); if (isNaN(n)) return "—";
  if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
  if (n >= 1e3) return "$" + (n / 1e3).toFixed(2) + "K";
  return "$" + n.toFixed(2);
}
function cryptoRowHtml(r) {
  var c = parseFloat(r.chg), cls = isNaN(c) ? "" : (c >= 0 ? "up" : "down");
  var ct = isNaN(c) ? "—" : ((c >= 0 ? "+" : "") + (Math.round(c * 100) / 100) + "%");
  return '<tr><td data-label="العملة"><b>' + r.name + '</b></td>' +
    '<td data-label="السعر (USDT)"><span dir="ltr"><b>' + cryptoFmtPrice(r.price) + '</b></span></td>' +
    '<td data-label="تغير 24 ساعة"><span class="' + cls + '">' + ct + '</span></td>' +
    '<td data-label="أعلى / أدنى 24 ساعة"><span dir="ltr">' + cryptoFmtPrice(r.high) + ' / ' + cryptoFmtPrice(r.low) + '</span></td>' +
    '<td data-label="حجم تداول 24 ساعة"><span dir="ltr">' + cryptoVolFmt(r.qv) + '</span></td></tr>';
}
function cryptoRender(rows, stamp) {
  var box = document.getElementById("cryptoRows"), st = document.getElementById("cryptoStamp");
  if (box) box.innerHTML = rows.length ? rows.map(cryptoRowHtml).join("") : '<tr><td>لا بيانات متاحة.</td></tr>';
  if (st) st.textContent = stamp;
}
function cryptoSnapshot() {
  var s = window.CRYPTO_SNAPSHOT;
  if (!s) { cryptoRender([], "غير متاح — تعذّر الجلب ولا توجد لقطة محفوظة"); return; }
  cryptoRender(s.rows, "لقطة بناء محفوظة — " + s.at + " (تعذّر الجلب الحي الآن)");
}
function cryptoFetchSym(sym) {
  function ok(r) { if (!r.ok) throw new Error("http"); return r.json(); }
  return fetch("https://api.binance.com/api/v3/ticker/24hr?symbol=" + sym).then(ok)
    .catch(function () { return fetch("https://data-api.binance.vision/api/v3/ticker/24hr?symbol=" + sym).then(ok); });
}
function loadCrypto() {
  if (typeof fetch !== "function") { cryptoSnapshot(); return; }
  var st = document.getElementById("cryptoStamp");
  if (st) st.textContent = "جارٍ التحديث…";
  Promise.all(CRYPTO_SYMS.map(function (s) { return cryptoFetchSym(s[0]).catch(function () { return null; }); }))
    .then(function (res) {
      if (res.some(function (x) { return !x; })) { cryptoSnapshot(); return; }
      var rows = res.map(function (r, i) {
        return { name: CRYPTO_SYMS[i][1], price: r.lastPrice, chg: r.priceChangePercent, high: r.highPrice, low: r.lowPrice, qv: r.quoteVolume };
      });
      rows.sort(function (a, b) { return parseFloat(b.qv) - parseFloat(a.qv); });
      var now = new Date();
      var hh = String(now.getHours()).padStart(2, "0"), mm = String(now.getMinutes()).padStart(2, "0"), ss = String(now.getSeconds()).padStart(2, "0");
      cryptoRender(rows, "حي من Binance Public API — آخر جلب: " + hh + ":" + mm + ":" + ss);
    })
    .catch(cryptoSnapshot);
}
loadCrypto();

/* ---------- أخبار السوق (GDELT) ---------- */
var NEWS_QUERIES = {
  us: '("S&P 500" OR "Wall Street" OR Nasdaq OR "stock market")',
  sa: '(TASI OR "Saudi Tadawul" OR "Saudi stock market")',
  eg: '(EGX30 OR "Egyptian Exchange" OR "Egypt stock market")',
  crypto: '(Bitcoin OR Ethereum OR "crypto market" OR Solana)'
};
var NEWS_FILTER = {
  us: ["stock", "s&p", "nasdaq", "wall street", "dow jones", "fed ", "shares", "equities", "investors"],
  sa: ["tasi", "saudi", "tadawul", "aramco", "السعودية", "السوق السعودي", "تداول"],
  eg: ["egx", "egypt", "البورصة", "القاهرة"],
  crypto: ["bitcoin", "ethereum", "crypto", "solana", "btc", "eth ", "blockchain"]
};
var NEWS_POS = ["surge", "rally", "gain", "gains", "rise", "rises", "rose", "jump", "climb", "record", "growth", "profit", "profits", "beat", "upgrade", "bullish", "soar", "advance", "rebound", "optimism", "highs", "higher", "ارتفاع", "صعود", "مكاسب", "نمو", "أرباح", "انتعاش", "قفز", "قياسي"];
var NEWS_NEG = ["fall", "falls", "fell", "drop", "plunge", "decline", "loss", "losses", "slump", "crash", "downgrade", "bearish", "fears", "fear", "tumble", "sink", "selloff", "sell-off", "warning", "recession", "lows", "تراجع", "هبوط", "خسائر", "انخفاض", "مخاوف", "انهيار"];
var NEWS_STATE = { mkt: "us", live: {}, source: {} };
function newsSentiment(title) {
  var t = " " + String(title).toLowerCase() + " ";
  var p = 0, n = 0;
  NEWS_POS.forEach(function (k) { if (t.indexOf(k) >= 0) p++; });
  NEWS_NEG.forEach(function (k) { if (t.indexOf(k) >= 0) n++; });
  if (p > n) return ["إيجابي", "pos"];
  if (n > p) return ["سلبي", "neg"];
  return ["محايد", "neu"];
}
function newsNormDate(d) {
  var m = String(d || "").match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (m) return m[1] + "-" + m[2] + "-" + m[3] + "T" + m[4] + ":" + m[5] + ":" + m[6] + "Z";
  return d;
}
function newsWhen(d) {
  var t = Date.parse(newsNormDate(d));
  if (isNaN(t)) return String(d || "");
  var mins = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (mins < 60) return "قبل " + mins + " دقيقة";
  if (mins < 1440) return "قبل " + Math.round(mins / 60) + " ساعة";
  return "قبل " + Math.round(mins / 1440) + " يوم — " + new Date(t).toISOString().slice(0, 10);
}
function newsItems(mkt) {
  if (NEWS_STATE.live[mkt] && NEWS_STATE.live[mkt].length) return { items: NEWS_STATE.live[mkt], live: true };
  var snap = (window.NEWS_SNAPSHOT && window.NEWS_SNAPSHOT.markets[mkt]) || [];
  return { items: snap, live: false };
}
function renderNews() {
  var mkt = NEWS_STATE.mkt;
  var got = newsItems(mkt);
  var status = document.getElementById("newsStatus"), list = document.getElementById("newsList");
  if (!list) return;
  var en = /[?&]lang=en/.test(location.search) || (!/[?&]lang=ar/.test(location.search) && (function(){try{return localStorage.getItem("hvi-lang")==="en"}catch(e){return false}})());
  var built = window.NEWS_SNAPSHOT ? String(window.NEWS_SNAPSHOT.builtAt).replace(/\s*—.*$/, "") : "—";
  if (status) status.textContent = got.live
    ? (en ? "Live fetch from " + (NEWS_STATE.source[mkt] || "GDELT") + " — last fetch: " + (NEWS_STATE.fetchedAt || "now") + " · newest first."
          : "جلب حي من " + (NEWS_STATE.source[mkt] || "GDELT") + " — آخر جلب: " + (NEWS_STATE.fetchedAt || "الآن") + " · الأحدث أولًا.")
    : (en ? "Saved snapshot — collected on " + built + " · not a live broadcast (a live fetch is attempted when opening the section)."
          : "لقطة محفوظة — جُمعت بتاريخ " + (window.NEWS_SNAPSHOT ? window.NEWS_SNAPSHOT.builtAt : "—") + " · ليست بثًا حيًا (يُحاول جلب حي عند فتح القسم).");
  if (!got.items.length) {
    list.innerHTML = '<div class="news-item">' + (en ? "No news available for this market in the current snapshot — we do not fill the gap with any unverified headline. Try again later; the live fetch may succeed." : "لا أخبار متاحة لهذا السوق في اللقطة الحالية — لم نملأ الفراغ بأي عنوان غير موثق. جرّب لاحقًا فقد ينجح الجلب الحي.") + '</div>';
    return;
  }
  list.innerHTML = got.items.slice().sort(function (a, b) { return String(b.d).localeCompare(String(a.d)); }).map(function (a) {
    var s = newsSentiment(a.t);
    return '<div class="news-item"><a href="' + esc(safeUrl(a.u)) + '" target="_blank" rel="noopener noreferrer">' + esc(a.t) + '</a>' +
      '<div class="news-meta"><span>' + esc(a.s) + '</span><span>·</span><span>' + newsWhen(a.d) + '</span>' +
      '<span class="news-tag ' + s[1] + '">' + s[0] + (en ? ' — preliminary automated classification' : ' — تصنيف آلي مبدئي') + '</span></div></div>';
  }).join("");
}
function newsTab(m) {
  NEWS_STATE.mkt = m;
  var tabs = document.querySelectorAll(".news-tab");
  for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle("active", tabs[i].getAttribute("data-mkt") === m);
  renderNews();
  newsLive(m);
}
/* سلسلة احتياط RSS بعد GDELT — فقط ما ثبت سماحه بـCORS من المتصفح (اختُبر 2026-12-29 بطلب Origin):
   أمريكا CNBC + MarketWatch (Access-Control-Allow-Origin: *)، السعودية Saudi Gazette (*).
   مستبعد بتوثيق لعدم إرسال ترويسة CORS (المتصفح يحجبه): Investing.com، الوطن، أخبار24، Arab News،
   جريدة البورصة، Daily News Egypt، Cointelegraph — فمصر والكريبتو يبقيان GDELT ثم اللقطة المؤرخة. */
var NEWS_RSS = {
  us: [["CNBC", "https://www.cnbc.com/id/20910258/device/rss/rss.html"],
       ["MarketWatch", "https://feeds.content.dowjones.io/public/rss/mw_topstories"]],
  sa: [["Saudi Gazette", "https://saudigazette.com.sa/rssFeed/31"]],
  eg: [], crypto: []
};
function newsRssFallback(m) {
  var feeds = NEWS_RSS[m] || [];
  if (!feeds.length || typeof DOMParser !== "function") return;
  var filt = NEWS_FILTER[m];
  Promise.all(feeds.map(function (f) {
    return fetch(f[1]).then(function (r) { if (!r.ok) throw new Error("http"); return r.text(); })
      .then(function (xml) {
        var doc = new DOMParser().parseFromString(xml, "text/xml");
        var nodes = doc.querySelectorAll("item"), out = [];
        for (var i = 0; i < nodes.length; i++) {
          var g = function (tag) { var e = nodes[i].querySelector(tag); return e ? e.textContent.trim() : ""; };
          var title = g("title"), link = g("link"), pub = g("pubDate");
          var low = title.toLowerCase();
          if (!title || !link) continue;
          if (!filt.some(function (k) { return low.indexOf(k) >= 0; })) continue;
          var ts = Date.parse(pub);
          out.push({ t: title, s: f[0], u: link, d: isNaN(ts) ? pub : new Date(ts).toISOString() });
        }
        return out;
      }).catch(function () { return []; });
  })).then(function (lists) {
    var items = [].concat.apply([], lists);
    items.sort(function (a, b) { return String(b.d).localeCompare(String(a.d)); });
    items = items.slice(0, 8);
    if (items.length && !NEWS_STATE.live[m]) {
      NEWS_STATE.live[m] = items;
      NEWS_STATE.source[m] = feeds.map(function (f) { return f[0]; }).join(" + ") + " RSS";
      NEWS_STATE.fetchedAt = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      if (NEWS_STATE.mkt === m) renderNews();
    }
  }).catch(function () { /* تبقى اللقطة المحفوظة كما هي موسومة */ });
}
function newsLive(m) {
  if (NEWS_STATE.live[m] || typeof fetch !== "function") return;
  var url = "https://api.gdeltproject.org/api/v2/doc/doc?query=" + encodeURIComponent(NEWS_QUERIES[m]) +
    "&mode=artlist&format=json&maxrecords=10&sort=datedesc&timespan=3d";
  fetch(url).then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); })
    .then(function (j) {
      var arts = (j && j.articles) || [];
      var filt = NEWS_FILTER[m];
      var items = arts.filter(function (a) {
        var t = String(a.title || "").toLowerCase();
        return filt.some(function (k) { return t.indexOf(k) >= 0; });
      }).slice(0, 8).map(function (a) { return { t: a.title, s: a.domain, u: a.url, d: a.seendate }; });
      items.sort(function (a, b) { return String(b.d).localeCompare(String(a.d)); });
      if (items.length) { NEWS_STATE.live[m] = items; NEWS_STATE.source[m] = "GDELT"; NEWS_STATE.fetchedAt = new Date().toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"}); if (NEWS_STATE.mkt === m) renderNews(); }
      else newsRssFallback(m);
    })
    .catch(function () { newsRssFallback(m); });
}
renderNews();
newsLive("us");

;

/* ===== رادار انقلاب الحكم v15 — اعتماد مالك 2026-12-13 =====
   قائمة متابعة وسجل على جهاز المستخدم فقط (localStorage). تنبيه عند تغيّر
   تصنيف رمز متابَع بين لقطات الفرز المدمجة في التطبيق، وإنذار قرب الانقلاب
   بالأرقام على حدود AAOIFI حيث تتوفر النسب. لا توصية بيع/شراء، وليس فتوى. */
var RADAR_SNAPSHOT = {"builtAt": "2026-12-13", "note": "لقطة فرز محفوظة في التطبيق — تُقارن بما رآه جهازك في اللقطة السابقة. نسب أمريكا من SEC EDGAR (الودائع وكيل علوي متحفظ: نقدية + استثمارات قصيرة الأجل). السعودية ومصر تصنيفات منسوبة لمصادرها بلا نسب منشورة عندنا، فلا إنذار رقمي لهما.", "items": [{"id": "US:NVDA", "market": "US", "symbol": "NVDA", "name": "NVIDIA CORP", "classification": "مختلط — قابل للتطهير", "badge": "ref-mixed", "source": "فرز AAOIFI 21 من بيانات SEC EDGAR الرسمية (سنة مالية موحدة)", "sourceDate": "إغلاق القيمة السوقية 2026-12-07", "ratios": {"debt": 0.002685, "deposits": 0.003362, "np": 0.010651}, "purification": null}, {"id": "US:GOOGL", "market": "US", "symbol": "GOOGL", "name": "Alphabet Inc.", "classification": "مختلط — قابل للتطهير", "badge": "ref-mixed", "source": "فرز AAOIFI 21 من بيانات SEC EDGAR الرسمية (سنة مالية موحدة)", "sourceDate": "إغلاق القيمة السوقية 2026-12-07", "ratios": {"debt": 0.013875, "deposits": 0.035856, "np": 0.010766}, "purification": null}, {"id": "US:AMZN", "market": "US", "symbol": "AMZN", "name": "AMAZON.COM, INC.", "classification": "مختلط — قابل للتطهير", "badge": "ref-mixed", "source": "فرز AAOIFI 21 من بيانات SEC EDGAR الرسمية (سنة مالية موحدة)", "sourceDate": "إغلاق القيمة السوقية 2026-12-07", "ratios": {"debt": 0.024945, "deposits": 0.044573, "np": 0.006111}, "purification": null}, {"id": "US:META", "market": "US", "symbol": "META", "name": "Meta Platforms, Inc.", "classification": "مختلط — قابل للتطهير", "badge": "ref-mixed", "source": "فرز AAOIFI 21 من بيانات SEC EDGAR الرسمية (سنة مالية موحدة)", "sourceDate": "إغلاق القيمة السوقية 2026-12-07", "ratios": {"debt": 0.035816, "deposits": 0.049746, "np": 0.010564}, "purification": null}, {"id": "US:WMT", "market": "US", "symbol": "WMT", "name": "Walmart Inc.", "classification": "مختلط — قابل للتطهير", "badge": "ref-mixed", "source": "فرز AAOIFI 21 من بيانات SEC EDGAR الرسمية (سنة مالية موحدة)", "sourceDate": "إغلاق القيمة السوقية 2026-12-07", "ratios": {"debt": 0.044964, "deposits": 0.010775, "np": 0.000521}, "purification": null}, {"id": "US:COST", "market": "US", "symbol": "COST", "name": "COSTCO WHOLESALE CORP /NEW", "classification": "مختلط — قابل للتطهير", "badge": "ref-mixed", "source": "فرز AAOIFI 21 من بيانات SEC EDGAR الرسمية (سنة مالية موحدة)", "sourceDate": "إغلاق القيمة السوقية 2026-12-07", "ratios": {"debt": 0.012679, "deposits": 0.04383, "np": 0.002345}, "purification": null}, {"id": "US:HD", "market": "US", "symbol": "HD", "name": "HOME DEPOT, INC.", "classification": "مختلط — قابل للتطهير", "badge": "ref-mixed", "source": "فرز AAOIFI 21 من بيانات SEC EDGAR الرسمية (سنة مالية موحدة)", "sourceDate": "إغلاق القيمة السوقية 2026-12-07", "ratios": {"debt": 0.131859, "deposits": 0.003952, "np": 0.000753}, "purification": null}, {"id": "US:AAPL", "market": "US", "symbol": "AAPL", "name": "Apple Inc.", "classification": "بيانات ناقصة", "badge": "ref-none", "source": "فرز AAOIFI 21 من بيانات SEC EDGAR الرسمية (سنة مالية موحدة)", "sourceDate": "إغلاق القيمة السوقية 2026-12-07", "ratios": {"debt": 0.015775, "deposits": 0.011169, "np": null}, "purification": null}, {"id": "US:MSFT", "market": "US", "symbol": "MSFT", "name": "MICROSOFT CORP", "classification": "بيانات ناقصة", "badge": "ref-none", "source": "فرز AAOIFI 21 من بيانات SEC EDGAR الرسمية (سنة مالية موحدة)", "sourceDate": "إغلاق القيمة السوقية 2026-12-07", "ratios": {"debt": 0.011832, "deposits": 0.022565, "np": null}, "purification": null}, {"id": "US:XOM", "market": "US", "symbol": "XOM", "name": "Exxon Mobil Corporation", "classification": "بيانات ناقصة", "badge": "ref-none", "source": "فرز AAOIFI 21 من بيانات SEC EDGAR الرسمية (سنة مالية موحدة)", "sourceDate": "إغلاق القيمة السوقية 2026-12-07", "ratios": {"debt": 0.050946, "deposits": 0.015892, "np": null}, "purification": null}, {"id": "US:HLAL", "market": "US", "symbol": "HLAL", "name": "Wahed FTSE USA Shariah ETF", "classification": "صندوق شرعي — بمنهجية مؤشره وإشرافه", "badge": "ref-member", "source": "صندوق HLAL — فرز وتطهير بمنهجية مؤشره وإشرافه الشرعي (Yasaar)", "sourceDate": "2026-12-13", "ratios": null, "purification": null}, {"id": "SA:1120", "market": "SA", "symbol": "1120", "name": "مصرف الراجحي", "classification": "متوافق — بنك إسلامي بهيئة شرعية", "badge": "ref-pure", "source": "الهيئة الشرعية للراجحي المالية — قائمة الشركات المتوافقة وغير المتوافقة، الربع الثالث 2026", "sourceDate": "2026-Q3", "ratios": null, "purification": null}, {"id": "SA:1180", "market": "SA", "symbol": "1180", "name": "البنك الأهلي السعودي", "classification": "بيانات ناقصة — بنك خارج الدراسة", "badge": "ref-none", "source": "مركز المقاصد — دراسة القوائم المالية 2025 (إشراف د. محمد بن سعود العصيمي)", "sourceDate": "2026-10-22", "ratios": null, "purification": null}, {"id": "SA:1211", "market": "SA", "symbol": "1211", "name": "معادن (شركة التعدين العربية السعودية)", "classification": "مختلطة", "badge": "ref-mixed", "source": "مركز المقاصد — دراسة القوائم المالية 2025 (إشراف د. محمد بن سعود العصيمي)", "sourceDate": "2026-10-22", "ratios": null, "purification": 0.21}, {"id": "SA:2010", "market": "SA", "symbol": "2010", "name": "سابك", "classification": "مختلطة", "badge": "ref-mixed", "source": "مركز المقاصد — دراسة القوائم المالية 2025 (إشراف د. محمد بن سعود العصيمي)", "sourceDate": "2026-10-22", "ratios": null, "purification": 0.39}, {"id": "SA:2020", "market": "SA", "symbol": "2020", "name": "سابك للمغذيات الزراعية", "classification": "نقية", "badge": "ref-pure", "source": "مركز المقاصد — دراسة القوائم المالية 2025 (إشراف د. محمد بن سعود العصيمي)", "sourceDate": "2026-10-22", "ratios": null, "purification": 0.02}, {"id": "SA:2222", "market": "SA", "symbol": "2222", "name": "أرامكو السعودية", "classification": "شركات القطاع العام — حكم خاص (جائزة التداول مع تطهير احتياطي)", "badge": "ref-mixed", "source": "مركز المقاصد — دراسة القوائم المالية 2025 (إشراف د. محمد بن سعود العصيمي)", "sourceDate": "2026-10-22", "ratios": null, "purification": 0.05}, {"id": "SA:2280", "market": "SA", "symbol": "2280", "name": "المراعي", "classification": "نقية", "badge": "ref-pure", "source": "مركز المقاصد — دراسة القوائم المالية 2025 (إشراف د. محمد بن سعود العصيمي)", "sourceDate": "2026-10-22", "ratios": null, "purification": 0.02}, {"id": "SA:4002", "market": "SA", "symbol": "4002", "name": "المواساة للخدمات الطبية", "classification": "مختلطة", "badge": "ref-mixed", "source": "مركز المقاصد — دراسة القوائم المالية 2025 (إشراف د. محمد بن سعود العصيمي)", "sourceDate": "2026-10-22", "ratios": null, "purification": 0.14}, {"id": "SA:5110", "market": "SA", "symbol": "5110", "name": "السعودية للطاقة", "classification": "مختلطة", "badge": "ref-mixed", "source": "مركز المقاصد — دراسة القوائم المالية 2025 (إشراف د. محمد بن سعود العصيمي)", "sourceDate": "2026-10-22", "ratios": null, "purification": 0.04}, {"id": "SA:7010", "market": "SA", "symbol": "7010", "name": "الاتصالات السعودية (stc)", "classification": "نقية", "badge": "ref-pure", "source": "مركز المقاصد — دراسة القوائم المالية 2025 (إشراف د. محمد بن سعود العصيمي)", "sourceDate": "2026-10-22", "ratios": null, "purification": 0.03}, {"id": "EG:ORAS", "market": "EG", "symbol": "ORAS", "name": "أوراسكوم للإنشاء", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:MPCO", "market": "EG", "symbol": "MPCO", "name": "المنصورة للدواجن", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:ETEL", "market": "EG", "symbol": "ETEL", "name": "المصرية للاتصالات", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:MTIE", "market": "EG", "symbol": "MTIE", "name": "إم إم جروب", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:TMGH", "market": "EG", "symbol": "TMGH", "name": "مجموعة طلعت مصطفى", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:ISPH", "market": "EG", "symbol": "ISPH", "name": "ابن سينا فارما", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:ARCC", "market": "EG", "symbol": "ARCC", "name": "العربية للأسمنت", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:SAUD", "market": "EG", "symbol": "SAUD", "name": "بنك البركة مصر", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:SKPC", "market": "EG", "symbol": "SKPC", "name": "سيدي كرير للبتروكيماويات", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:AMOC", "market": "EG", "symbol": "AMOC", "name": "الإسكندرية للزيوت المعدنية", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:ORHD", "market": "EG", "symbol": "ORHD", "name": "أوراسكوم للتنمية مصر", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:PHDC", "market": "EG", "symbol": "PHDC", "name": "بالم هيلز", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:ORWE", "market": "EG", "symbol": "ORWE", "name": "النساجون الشرقيون", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:ETRS", "market": "EG", "symbol": "ETRS", "name": "إيجيترانس", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:JUFO", "market": "EG", "symbol": "JUFO", "name": "جهينة", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:ATQA", "market": "EG", "symbol": "ATQA", "name": "مصر الوطنية للصلب (عتاقة)", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:EGAL", "market": "EG", "symbol": "EGAL", "name": "مصر للألومنيوم", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:EFID", "market": "EG", "symbol": "EFID", "name": "إيديتا", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:CLHO", "market": "EG", "symbol": "CLHO", "name": "مستشفى كليوباترا", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:EFIH", "market": "EG", "symbol": "EFIH", "name": "إي فاينانس", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:OCDI", "market": "EG", "symbol": "OCDI", "name": "سوديك", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:GOUR", "market": "EG", "symbol": "GOUR", "name": "جورميه مصر", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:ADIB", "market": "EG", "symbol": "ADIB", "name": "مصرف أبوظبي الإسلامي مصر", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:MCQE", "market": "EG", "symbol": "MCQE", "name": "مصر للأسمنت قنا", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:MASR", "market": "EG", "symbol": "MASR", "name": "مدينة مصر", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:ICFC", "market": "EG", "symbol": "ICFC", "name": "الدولية للأسمدة والكيماويات", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:LCSW", "market": "EG", "symbol": "LCSW", "name": "ليسيكو مصر", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:RMDA", "market": "EG", "symbol": "RMDA", "name": "راميدا", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:ACGC", "market": "EG", "symbol": "ACGC", "name": "العربية لحليج الأقطان", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:IFAP", "market": "EG", "symbol": "IFAP", "name": "الدولية للمحاصيل الزراعية", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:EGAS", "market": "EG", "symbol": "EGAS", "name": "غاز مصر", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:RACC", "market": "EG", "symbol": "RACC", "name": "راية لخدمات مراكز الاتصالات", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:FAIT", "market": "EG", "symbol": "FAIT", "name": "بنك فيصل الإسلامي (جنيه)", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:FAITA", "market": "EG", "symbol": "FAITA", "name": "بنك فيصل الإسلامي (دولار)", "classification": "مكوّن EGX33", "badge": "ref-member", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:ABUK", "market": "EG", "symbol": "ABUK", "name": "Abu Qir Fertilizers & Chemical Industries Company (S.A.E)", "classification": "خارج المؤشر — بلا حكم", "badge": "ref-none", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:COMI", "market": "EG", "symbol": "COMI", "name": "Commercial International Bank Egypt (CIB) S.A.E.", "classification": "خارج المؤشر — بلا حكم", "badge": "ref-none", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:EAST", "market": "EG", "symbol": "EAST", "name": "Eastern Company S.A.E", "classification": "خارج المؤشر — بلا حكم", "badge": "ref-none", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:FWRY", "market": "EG", "symbol": "FWRY", "name": "Fawry for Banking Technology and Electronic Payments S.A.E.", "classification": "خارج المؤشر — بلا حكم", "badge": "ref-none", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:HRHO", "market": "EG", "symbol": "HRHO", "name": "EFG Holding Company S.A.E", "classification": "خارج المؤشر — بلا حكم", "badge": "ref-none", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}, {"id": "EG:SWDY", "market": "EG", "symbol": "SWDY", "name": "El Sewedy Electric Company", "classification": "خارج المؤشر — بلا حكم", "badge": "ref-none", "source": "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026", "sourceDate": "2026-09-01", "ratios": null, "purification": null}]};
/*RADAR-CORE-START*/
var RADAR_LIMITS = { debt: 0.30, deposits: 0.30, np: 0.05 };
var RADAR_LABELS = { debt: "الديون الربوية / القيمة السوقية", deposits: "الودائع الربوية / القيمة السوقية", np: "الدخل غير المباح / إجمالي الدخل" };
var RADAR_NEAR_AT = 0.8; /* إنذار قرب الانقلاب عند 80٪ من الحد فأكثر */
function radarDistances(ratios) {
  if (!ratios) return [];
  var out = [];
  ["debt", "deposits", "np"].forEach(function (k) {
    var r = ratios[k];
    if (typeof r !== "number") return;
    var limit = RADAR_LIMITS[k];
    out.push({ key: k, label: RADAR_LABELS[k], ratio: r, limit: limit,
      marginPts: Math.round((limit - r) * 10000) / 100,
      usedPct: Math.round((r / limit) * 1000) / 10,
      near: r >= limit * RADAR_NEAR_AT && r <= limit, over: r > limit });
  });
  return out;
}
function radarClosest(ratios) {
  var d = radarDistances(ratios);
  if (!d.length) return null;
  return d.reduce(function (a, b) { return b.usedPct > a.usedPct ? b : a; });
}
function radarIsNear(ratios) {
  return radarDistances(ratios).some(function (d) { return d.near || d.over; });
}
/* مقارنة لقطة جديدة بما رآه الجهاز: انقلاب = تغيّر تصنيف رمز متابَع */
function radarApplySnapshot(state, snapshot, todayISO) {
  var byId = {};
  snapshot.items.forEach(function (it) { byId[it.id] = it; });
  var flips = [];
  state.watch.forEach(function (id) {
    var it = byId[id];
    if (!it) return;
    var seen = state.seen[id];
    if (seen && seen.classification !== it.classification) {
      var flip = { id: id, symbol: it.symbol, market: it.market,
        from: seen.classification, to: it.classification, date: todayISO,
        snapshotDate: snapshot.builtAt };
      flips.push(flip);
      state.log.push({ date: todayISO, kind: "flip", id: id, symbol: it.symbol,
        market: it.market, from: seen.classification, to: it.classification,
        snapshotDate: snapshot.builtAt });
    }
    state.seen[id] = { classification: it.classification, snapshotDate: snapshot.builtAt };
  });
  return flips;
}
function radarToggleWatch(state, item, todayISO) {
  var i = state.watch.indexOf(item.id);
  if (i >= 0) {
    state.watch.splice(i, 1);
    state.log.push({ date: todayISO, kind: "unwatch", id: item.id, symbol: item.symbol,
      market: item.market, from: item.classification, to: null });
    return false;
  }
  state.watch.push(item.id);
  state.seen[item.id] = { classification: item.classification, snapshotDate: null };
  state.log.push({ date: todayISO, kind: "watch", id: item.id, symbol: item.symbol,
    market: item.market, from: null, to: item.classification });
  return true;
}
/*RADAR-CORE-END*/
(function () {
  var KEY = "stt:radar:v1";
  var state = { watch: [], seen: {}, log: [] };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) { var p = JSON.parse(raw); if (p && p.watch && p.seen && p.log) state = p; }
  } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function today() { return new Date().toISOString().slice(0, 10); }
  var byId = {};
  RADAR_SNAPSHOT.items.forEach(function (it) { byId[it.id] = it; });
  var flips = radarApplySnapshot(state, RADAR_SNAPSHOT, today());
  save();

  var MKT = { US: "🇺🇸 أمريكا — فرز AAOIFI 21 (SEC EDGAR)", SA: "🇸🇦 السعودية — المقاصد 2025 ومصدر ثانٍ موثق", EG: "🇪🇬 مصر — مؤشر EGX33 Shariah" };
  function pct(x) { return (Math.round(x * 10000) / 100) + "٪"; }
  function distHtml(it) {
    var ds = radarDistances(it.ratios);
    if (!ds.length) return "";
    return '<div class="radar-dist">' + ds.map(function (d) {
      var w = Math.min(100, d.usedPct);
      return esc(d.label) + ": <b>" + pct(d.ratio) + "</b> من حد " + pct(d.limit) +
        " — تبقّى <b>" + d.marginPts + " نقطة</b> (" + d.usedPct + "٪ من الحد)" +
        (d.over ? ' <b style="color:#dc2626">تجاوز الحد</b>' : d.near ? ' <b style="color:#d97706">قرب الانقلاب</b>' : "") +
        '<div class="radar-bar"><i class="' + (d.near || d.over ? "near" : "") + '" style="width:' + w + '%"></i></div>';
    }).join("") + "</div>";
  }
  function rowHtml(it, showDist) {
    var on = state.watch.indexOf(it.id) >= 0;
    return '<div class="radar-row"><span class="sym">' + esc(it.symbol) + '</span>' +
      '<span class="nm">' + esc(it.name) + '</span>' +
      '<span class="ref-badge ' + esc(it.badge) + '">' + esc(it.classification) + "</span>" +
      '<button type="button" class="radar-watch' + (on ? " on" : "") + '" data-radar-toggle="' + esc(it.id) + '">' +
      (on ? "★ متابَع" : "☆ تابع") + "</button>" +
      (showDist ? distHtml(it) : "") + auditStampHtml(it) + "</div>";
  }
  function render() {
    ["radarAlerts","radarWatched","radarMarkets","radarLog","radarMeta"].forEach(function(id){ if(!document.getElementById(id)){ var d=document.createElement("div"); d.id=id; d.style.display="none"; document.body.appendChild(d); } });
    var watched = state.watch.map(function (id) { return byId[id]; }).filter(Boolean);
    var near = watched.filter(function (it) { return radarIsNear(it.ratios); });
    var a = "";
    if (flips.length) {
      a += '<div class="radar-alert"><b>🔔 انقلاب حكم في قائمتك:</b><br>' + flips.map(function (f) {
        return esc(f.symbol) + ": «" + esc(f.from) + "» ← «" + esc(f.to) + "» (لقطة " + esc(f.snapshotDate) + ")";
      }).join("<br>") + '<br><span class="small">تغيّر تصنيف فقط — ليس توصية بيع أو شراء، والفرز ليس فتوى.</span></div>';
    }
    if (near.length) {
      a += '<div class="radar-near"><b>⚠️ قرب الانقلاب:</b> ' + near.map(function (it) {
        var c = radarClosest(it.ratios);
        return esc(it.symbol) + " (" + esc(c.label) + " عند " + pct(c.ratio) + " من حد " + pct(c.limit) + ")";
      }).join(" · ") + "</div>";
    }
    if (!flips.length && !near.length && watched.length) {
      a += '<div class="radar-ok">✅ لا انقلاب ولا قرب انقلاب في قائمتك في لقطة ' + esc(RADAR_SNAPSHOT.builtAt) + ".</div>";
    }
    document.getElementById("radarAlerts").innerHTML = a;
    document.getElementById("radarWatched").innerHTML = watched.length
      ? watched.map(function (it) { return rowHtml(it, true); }).join("")
      : '<p class="small">قائمتك فارغة — اضغط «☆ تابع» بجانب أي سهم بالأسفل، وسيُحفظ على جهازك ويُقارن تصنيفه عند كل لقطة فرز جديدة.</p>';
    var onlyMkt = document.body.getAttribute("data-radar-market");
    document.getElementById("radarMarkets").innerHTML = ["US", "SA", "EG"].filter(function(m){ return !onlyMkt || m === onlyMkt; }).map(function (m) {
      var onlySym = document.body.getAttribute("data-radar-symbol");
      var rows = RADAR_SNAPSHOT.items.filter(function (it) { return it.market === m && (!onlySym || it.id === onlySym); });
      return "<details" + (onlySym || m === "US" ? " open" : "") + "><summary>" + esc(MKT[m]) + " — " + rows.length + " رمزًا</summary>" +
        rows.map(function (it) { return rowHtml(it, true); }).join("") + "</details>";
    }).join("");
    var log = state.log.slice().reverse();
    document.getElementById("radarLog").innerHTML = log.length ? log.map(function (e) {
      var txt = e.kind === "flip" ? "انقلاب حكم: «" + esc(e.from) + "» ← «" + esc(e.to) + "»"
        : e.kind === "watch" ? "بدأت المتابعة — الحكم عند البدء: «" + esc(e.to) + "»"
        : "أُوقفت المتابعة (يبقى السجل محفوظًا)";
      return '<div><span class="dt">' + esc(e.date) + "</span> · " + esc(e.symbol) + " (" + esc(e.market) + ") — " + txt + "</div>";
    }).join("") : '<p class="small">لا قيود بعد — أول قيد يُكتب عند بدء متابعة أول سهم، ولا يُحذف أي قيد أبدًا.</p>';
    document.getElementById("radarMeta").textContent =
      "لقطة الرادار: " + RADAR_SNAPSHOT.builtAt + " · " + RADAR_SNAPSHOT.note;
    var btns = document.querySelectorAll("[data-radar-toggle]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        var it = byId[this.getAttribute("data-radar-toggle")];
        if (!it) return;
        radarToggleWatch(state, it, today());
        save(); render();
      });
    }
  }
  render();
})();

;

/* HVI i18n v23: presentation-only English layer. Same data, verdicts, numbers, rules.
   v23: Arabic percent sign becomes % in English mode only; dynamic short words left by
   the dictionary pass (candle caption, news relative time) are translated.
   v23 update safety: register the service worker bypassing HTTP cache for sw.js and
   reload exactly once when a new worker takes control. No data/PIN/storage is cleared. */
(function(){
"use strict";
var DICT = {"مصرف الراجحي (1120) خارج دراسة المقاصد أصلًا كسائر البنوك، وحكمه عندنا من قائمة هيئة الراجحي المالية للربع الثالث 2026: «متوافق — بنك إسلامي بهيئة شرعية»، ولا مبلغ تطهير منشورًا للمساهم لأن التنقية داخلية بهيئة المصرف فلا رقم نخترعه. وأرامكو (2222) بحكم خاص لشركات القطاع العام عند المقاصد — جائزة التداول مع تطهير احتياطي منشور 0.05 ريال، وليست «نقية»، ويؤيد دخولها ورودها متوافقة في قائمة الراجحي المالية نفسها. والبنك الأهلي (1180) يبقى وحده «بيانات ناقصة — بنك خارج الدراسة» خارج الكون: القائمة نفسها تضعه مع البنوك التقليدية غير المتوافقة وشهادة هيئته الخاصة قديمة قبل اندماج سامبا. وبذلك صار كون التداول الورقي السعودي 9 مرشحين.": "Al Rajhi Bank (1120) is outside the Al-Maqasid study altogether, like all banks, and its ruling with us comes from the Al Rajhi Financial Sharia Board list for Q3 2026: “Compliant — an Islamic bank with a Sharia board”, with no published purification amount for the shareholder because purification is handled internally by the bank's board, so we invent no figure. Aramco (2222) has a special ruling for public-sector companies at Al-Maqasid — tradable with a published precautionary purification of 0.05 riyal, and it is not “Pure”, and its inclusion is supported by its appearance as compliant in the same Al Rajhi Financial list. AlAhli Bank (1180) alone remains “Incomplete data — a bank outside the study” outside the universe: the same list places it with conventional non-compliant banks, and its own board's certificate predates the Samba merger. The Saudi paper-trading universe thus became 9 candidates.", "ملاحظة الأسهم: زكاة الأسهم تختلف بحسب القصد — فالمقتناة للتداول تُزكّى بقيمتها السوقية، والمقتناة للاستثمار الطويل فيها تفصيل عند أهل العلم (بحسب نشاط الشركة وأصولها). هذه الحاسبة تعامل ما تُدخله في بند «استثمارات وأسهم» كمال زكوي بالقيمة التي تُدخلها أنت.": "Note on shares: Zakat on shares differs by intention — shares held for trading are zakated at their market value, while shares held for long-term investment involve detailed scholarly views (depending on the company's activity and assets). This calculator treats what you enter under “Investments and shares” as zakatable wealth at the value you enter.", "إفصاح إلزامي: هذه الحاسبة أداة مساعدة حسابية على ضوء القواعد المشهورة (نصاب الذهب 85 جرامًا والفضة 595 جرامًا، والمقدار ربع العشر 2.5٪، وشرط الحول القمري)، وفي تفاصيل كثيرة — كخصم الديون وزكاة الأسهم وعروض التجارة — خلاف فقهي معتبر بين أهل العلم.": "Mandatory disclosure: this calculator is a calculation aid based on the well-known rules (gold nisab 85 grams, silver 595 grams, the amount one-quarter of one-tenth, 2.5%, and the condition of a lunar hawl), and many details — such as deducting debts, Zakat on shares and trade goods — are subject to recognised scholarly disagreement.", "الفرز الكامل بالنسب متاح حاليًا لأسهم أمريكية مختارة وصناديق شرعية موثقة البيانات. السعودية ومصر في وضع مراقبة الأسعار حتى تُستورد قوائمهما الشرعية الرسمية وتُتحقق — ونعلن «بيانات ناقصة» بصدق بدل ادعاء حكم بلا دليل.": "Full ratio screening is currently available for selected US stocks and Sharia funds with verified data. Saudi Arabia and Egypt are in price-monitoring mode until their official Sharia lists are imported and verified — and we honestly declare “Incomplete data” instead of claiming a ruling without evidence.", "قائمة ربع سنوية مقابل دراسة سنوية مقابل مراجعة مؤشر نصف سنوية تختار أكثر 33 شركة سيولة من المتوافقة — فالخروج من EGX33 قد يكون لقلة السيولة لا لعدم التوافق، ولهذا صياغتنا «خارج المؤشر — بلا حكم».": "A quarterly list versus an annual study versus a semi-annual index review that selects the 33 most liquid compliant companies — so leaving EGX33 may be due to low liquidity, not non-compliance, which is why our wording is “Outside the index — no ruling”.", "من آداب الإخراج: أخرجها بنيّة خالصة وطيب نفس، وعجّل بها عند وجوبها ولا تؤخّرها بلا عذر. واحرص على إيصالها لمستحقيها من الأصناف الثمانية، والأقربون المحتاجون أولى إن كانوا من أهلها.": "Among the etiquettes of giving it: give it with a sincere intention and a willing heart, hasten with it when it becomes due and do not delay it without excuse. Take care to deliver it to its rightful recipients among the eight categories, and needy close relatives come first if they are among those eligible.", "بقراري المالك 2026-12-12 — السعودية بنظام تاسي ومحفظة ريال منفصلة، ومصر بنظام EGX30 ومحفظة جنيه منفصلة، بقواعد حفظ رأس المال نفسها؛ وهذه القوائم مرجع تصنيفهما المنسوب لمصدره.": "By the owner's two decisions of 2026-12-12 — Saudi Arabia under the TASI system with a separate riyal portfolio, and Egypt under the EGX30 system with a separate pound portfolio, under the same capital-preservation rules; these lists are the classification reference for both, attributed to their source.", "جدول مراقبة حي من Binance Public API المجانية (بلا مفتاح وبلا أي ربط حساب): أهم العملات بترتيب حجم تداول 24 ساعة. قراءة عامة فقط — لا تنفيذ ولا إيداع ولا مفاتيح API.": "A live watch table from the free Binance Public API (no key and no account link of any kind): the top coins ranked by 24-hour trading volume. General reading only — no execution, no deposit and no API keys.", "عضوية مؤشر تختار الأكثر سيولة من المتوافقة بحدود 33٪/5٪/70٪؛ الخروج من المؤشر قد يكون لقلة السيولة لا لعدم التوافق، فهو «خارج المؤشر — بلا حكم» لا حكم بالتحريم.": "Index membership selects the most liquid compliant companies within limits of 33%/5%/70%; leaving the index may be due to low liquidity, not non-compliance, so it is “Outside the index — no ruling”, not a ruling of prohibition.", "كل نسبة تظهر بقيمتها وحدّها ومصدرها وتاريخها، والحكم النهائي مسبَّب: نقي، أو مختلط قابل للتطهير، أو غير متوافق، أو بيانات ناقصة — لا نخفي النقص ولا نجمّله.": "Every ratio is shown with its value, its limit, its source and its date, and the final verdict is reasoned: Pure, or Mixed and purifiable, or Non-compliant, or Incomplete data — we neither hide the gap nor dress it up.", "الحد 33٪ لا 30٪، والمقام القيمة السوقية ما لم تقل عن القيمة المؤسسية، والتصنيف ثنائي متوافق/غير متوافق؛ فالاختلاف عن المقاصد سببه الحد والمقام معًا.": "The limit is 33%, not 30%, and the denominator is market capitalisation unless it is below enterprise value, and the classification is binary, compliant/non-compliant; so the difference from Al-Maqasid is due to both the limit and the denominator.", "إدارة المال بوعي: تعرف أين يذهب دخلك، وتدّخر وتستثمر بانتظام، وتبني أمانك المالي خطوةً بعد خطوة. وهو مهارة تُبنى بالعادات والأرقام — لا بالموهبة وحدها.": "Managing money consciously: you know where your income goes, you save and invest regularly, and you build your financial security step by step. It is a skill built through habits and numbers — not talent alone.", "في الميزانية، وEGX33 على الأصول أو متوسط القيمة السوقية أيهما أكبر — فشركة واحدة قد تجتاز عند جهة وتسقط عند أخرى دون أن تتغير ديونها.": "In the balance sheet, while EGX33 uses assets or average market capitalisation, whichever is greater — so a single company may pass with one body and fail with another without its debts changing.", "— ضع سعر جرام الذهب (والفضة إن استخدمتها) كما هو اليوم عند الصاغة أو في سوقك، فعليه يتوقف حساب قيمة ما تملكه من المعدنين والنصاب.": "— Enter today's price per gram of gold (and silver, if you use it) as quoted by the goldsmith or in your market, because the value of the metals you own and the nisab depend on it.", "ما لم يثبت تقصير أو تعدٍّ من المضارب — والمضارب يخسر جهده ووقته. لا ربح مضمون ولا رأس مال مضمون؛ أي «ضمان» منهما يفسد الصيغة.": "Unless negligence or misconduct by the mudarib is proven — and the mudarib loses his effort and time. No guaranteed profit and no guaranteed capital; any “guarantee” of either corrupts the structure.", "حكم الصندوق بمنهجية مؤشره وإشرافه الشرعي الخاص (Yasaar) لا بفرزنا؛ اختلافه عن أي فرز سهم مفرد سببه منهجية المؤشر ومكوّناته.": "The fund's ruling follows its index methodology and its own Sharia supervision (Yasaar), not our screening; any difference from screening an individual stock is due to the index methodology and its constituents.", ": المصدر وتاريخه، نسخة المنهجية، بصمة المدخلات، آخر إعادة فرز وموعد القادمة، مسافة الحد، وسبب اختلاف الحكم بين المنهجيات.": ": the source and its date, methodology version, input fingerprint, last re-screening and next due date, distance to the limit, and the reason the verdict differs between methodologies.", "مصدرنا الأول للسعودية: دراسة القوائم المالية 2025 بإشراف د. محمد بن سعود العصيمي، منشورة 22 أكتوبر 2026 (382 شركة).": "Our primary source for Saudi Arabia: the 2025 financial-statements study supervised by Dr Mohammed bin Saud Al-Osaimi, published 22 October 2026 (382 companies).", "الهامش قرض ربوي مشروط لمصلحة الوسيط — محظور شرعيًا ومحظور محركيًا في المحفظة الورقية (PaperPortfolio) والمحرك الآلي": "Margin is a conditional riba loan for the broker's benefit — prohibited in Sharia and blocked at engine level in the Paper portfolio (PaperPortfolio) and the automated engine", "بالأرقام: كم تبقّى على حدود AAOIFI (ديون 30٪ · ودائع 30٪ · دخل غير مباح 5٪) حيث تتوفر النسب. قائمتك وسجلّك على": "In numbers: how much headroom remains to the AAOIFI limits (debts 30% · deposits 30% · impermissible income 5%) where the ratios are available. Your list and log are on", "هل العقد مكتوب ومفصّل؟ نسبة الربح، تحمّل الخسارة، صلاحيات الإدارة، التقارير الدورية، وحقك في الاطلاع والتدقيق.": "Is the contract written and detailed? Profit share, loss bearing, management powers, periodic reports, and your right to inspect and audit.", "بيع ما لا يملكه البائع — محظور شرعيًا («لا تبع ما ليس عندك») ومحظور محركيًا: المحفظة ترفض بيع أكثر مما تملك": "Selling what the seller does not own — prohibited in Sharia (“Do not sell what is not with you”) and blocked at engine level: the portfolio refuses to sell more than you own", "ملاحظة منهجية: دُرِس نموذج Predictiva/Cryptiva (مراقبة وتنبيهات سوقية) ضمن دراساتنا المرجعية، وهذه الوحدة": "Methodological note: the Predictiva/Cryptiva model (market monitoring and alerts) was studied within our reference studies, and this unit", "/* ================= مولّد أرقام عشوائية ببذرة ثابتة (نتائج قابلة لإعادة الإنتاج) ================= */": "/* ================= Seeded random number generator (reproducible results) ================= */", "* حقول الفرز بصيغة screenCompany. الأسعار تُولّد من generateSeries ببذرة مشتقة من البذرة الأساسية. */": "* Screening fields in screenCompany format. Prices are generated by generateSeries with a seed derived from the base seed. */", "الأداة معلومة وحساب وتدريب فقط: لا ندير مالك، لا ننفّذ صفقاتك، لا نبيع إشارات — قرارك يبقى لك وحدك.": "The tool is for information, calculation and training only: we do not manage your money, execute your trades, or sell signals — your decision remains yours alone.", "ابدأ صغيرًا ومتدرجًا، ولا تضع مالًا تحتاجه قريبًا أو لا تتحمل خسارته، واستشر محاميًا قبل التوقيع.": "Start small and gradually, do not put in money you need soon or cannot afford to lose, and consult a lawyer before signing.", "على غرار فكرة أخبار TradingView المرتبطة بالسوق: عناوين حقيقية من مصادر إخبارية عالمية عبر قاعدة": "Modelled on the idea of TradingView's market-linked news: real headlines from global news sources via a database", "تشغيل ورقي آلي بقواعد حفظ رأس مال معلنة، وسجلّه يُنشر بشفافية كما هو — ربحًا وخسارة — بلا تجميل.": "Automated paper operation under declared capital-preservation rules, with its log published transparently as it is — profit and loss — without embellishment.", "تحليل الأرقام والأنماط واتخاذ القرار بالأدلة لا بالانطباع — أساس قراءة الميزانيات والتقارير.": "Analysing numbers and patterns and deciding on evidence, not impression — the basis for reading balance sheets and reports.", "/* قفل المالك — أول استخدام على الجهاز: المالك يعيّن رقمه السري بنفسه (أرقام، 4 على الأقل)،": "/* Owner lock — first use on the device: the owner sets his own PIN (digits, at least 4),", "/* ================= المرشحون التجريبيون (شركات وهمية — بيانات اصطناعية) =================": "/* ================= Demo candidates (fictitious companies — synthetic data) =================", "/* ============ فرز الصناديق الشرعية (معايير داخلية معلنة للنسخة التجريبية) ============": "/* ============ Sharia fund screening (declared internal criteria for the demo version) ============", "/* 3) خبير الاستراتيجيات + مدير المخاطر: اختبار كل استراتيجية واختيار الأفضل لكل مرشح */": "/* 3) Strategy expert + risk manager: test every strategy and choose the best for each candidate */", "var budget = rules.positionWeight * (cash); // وزن من الكاش المتاح تقريبًا لوزن المحفظة": "var budget = rules.positionWeight * (cash); // weight of available cash, approximately portfolio weight", "يُخرج مبلغ التطهير صدقةً بلا نية ثواب التبرع المعتاد، بحسب الصيغة الموثقة في المعيار.": "The purification amount is given as charity without the intention of reward of ordinary donation, according to the formula documented in the standard.", "لا يوجد أي رقم سري داخل هذا الكود، ولا استرجاع عند النسيان إلا بمسح بيانات الجهاز. */": "There is no PIN inside this code, and no recovery if forgotten except by wiping the device data. */", "* يعمل فوق logic.js: بوابة الفرز الشرعي AAOIFI + محفظة PaperPortfolio بقواعد المخاطر.": "* Runs on top of logic.js: AAOIFI Sharia screening gate + PaperPortfolio with risk rules.", "لقطات أسواق موثقة بتاريخها وأخبار موسومة بمصدرها — لا أسعار وهمية ولا عناوين مخترعة.": "Market snapshots documented with their date and news tagged with its source — no fictitious prices and no invented headlines.", "/* تهريب أي نص خارجي/مُدخل قبل عرضه HTML (حزمة أمن نموذج 7): لا يُنفذ أي نص كوسم */": "/* Escape any external/entered text before displaying it as HTML (security package, model 7): no text is executed as a tag */", "كل شريك يضع حصة في رأس المال، والربح بنسبة يتفق عليها (قد تختلف عن حصص المال)، أما": "Each partner contributes a share of the capital, and profit is shared in an agreed ratio (which may differ from the capital shares), while", "مرجعيتنا لأمريكا: فرز آلي على بيانات SEC EDGAR الرسمية، سنة مالية موحدة لكل شركة.": "Our reference for the US: automated screening on official SEC EDGAR data, one unified financial year per company.", "*     2) نقاء الأصول بحسب البيانات التجريبية المدخلة (نسبة الأصول غير المتوافقة).": "*     2) Asset purity according to the demo data entered (ratio of non-compliant assets).", "على الجوال (≤720px) عنصر التنقّل نفسه ثابت أسفل الشاشة (CSS فقط) فيعمل هذا الكود": "On mobile (≤720px) the navigation element itself is fixed at the bottom of the screen (CSS only), so this code works", "/* ============ مرشحون إضافيون — أسهم عادية بقطاعات متنوعة (وهميون) ============": "/* ============ Additional candidates — ordinary shares in varied sectors (fictitious) ============", "الليلي: «ليلي ذهبي» نمط Binance (فحمي داكن + ذهبي لون فعل واحد + أرقام كبيرة).": "Night: “Golden Night”, Binance style (dark charcoal + gold as the single action colour + large numbers).", "/* ===== v11 — ألوان متعددة فوق الكحلي الهجين (طلب المالك 2026-12-11) ===== */": "/* ===== v11 — multiple colours over the hybrid navy (owner request 2026-12-11) ===== */", "* (أ) الأسهم: أسهم عادية فقط، بقطاعات مختلفة (تقنية، تجزئة، أغذية، رعاية صحية،": "* (a) Shares: ordinary shares only, in different sectors (technology, retail, food, healthcare,", "/* ===== v17 — المسار التعليمي: مالك الحلال (اعتماد مالك 2026-12-13) ===== */": "/* ===== v17 — educational path: Halal Wealth (owner approval 2026-12-13) ===== */", "درجة الوعي مستقلة عن درجة الأرقام: الوعي يقود العادات، والعادات تصنع الأرقام.": "The awareness score is independent of the numbers score: awareness drives habits, and habits create the numbers.", "* الفرز بمعيار AAOIFI الشرعي رقم 21 كما وثقته دراسة مكتب الخبراء 2026-12-08:": "* Screening under AAOIFI Sharia Standard No. 21 as documented by the Experts' Office study 2026-12-08:", "لا قيود بعد — أول قيد يُكتب عند بدء متابعة أول سهم، ولا يُحذف أي قيد أبدًا.": "No entries yet — the first entry is written when monitoring of the first share begins, and no entry is ever deleted.", "جواز المختلط مقيد بالحاجة؛ البيع عند الخروج عن الضوابط ويفضل خلال 90 يومًا": "Permissibility of the Mixed is conditioned on need; sell when it falls outside the controls, preferably within 90 days", "اللوحة تُفتح بزر «المزيد» وتُغلق عند اختيار قسم أو النقر خارجها أو زر Esc،": "The panel opens with the “More” button and closes when a section is chosen, or on clicking outside it, or with the Esc key,", "يوجد دخل غير مشروع ضمن الحد — السهم مختلط ويتطلب تطهيرًا للتوزيعات/الأرباح": "There is unlawful income within the limit — the share is Mixed and requires Purification of dividends/profits", "فيلازم المستخدم أثناء التمرير — لا صعود يدويًا لبلوغ أيقونة القسم التالي.": "So it stays with the user while scrolling — no manual scrolling up to reach the next section icon.", "مركز المقاصد — دراسة القوائم المالية 2025 (إشراف د. محمد بن سعود العصيمي)": "Al-Maqasid Center — 2025 Financial Statements Study (supervised by Dr Mohammed bin Saud Al-Osaimi)", "الأساسي: «كحلي هجين» (رأس وتنقّل كحلي عميق + محتوى فاتح + لمسة تركوازية،": "Basic: “Hybrid Navy” (deep navy header and navigation + light content + a turquoise touch,", "نقية / مختلطة / غير متوافقة / محرمة النشاط + قسم خاص لشركات القطاع العام": "Pure / Mixed / Non-compliant / Prohibited activity + a special section for public-sector companies", "/* ===== v10 — كحلي هجين + صفحة بيع v2 (اعتماد المالك 2026-12-11) =====": "/* ===== v10 — hybrid navy + sales page v2 (owner approval 2026-12-11) =====", "قائمة متابعة وسجل على جهاز المستخدم فقط (localStorage). تنبيه عند تغيّر": "A watchlist and log on the user's device only (localStorage). An alert when", "* لا توجد صفقات مضمونة الربح — المحاكاة قد تخسر، وتُعرض الخسارة كما هي.": "* There are no guaranteed-profit trades — the simulation can lose, and the loss is shown as it is.", "لا يرسل أي رقم لأي مكان، ولا يمس أي منطق قائم (عرض وقياس ذاتي فقط). */": "It sends no number anywhere, and touches no existing logic (display and self-measurement only). */", "استُوردت القائمتان باعتماد المالك من مصدريهما الموثقين، وكل تصنيف هنا": "Both lists were imported with the owner's approval from their documented sources, and every classification here", "0% مع آلية تطهير معلنة ⇒ مختلط قابل للتطهير؛ وبدونها ⇒ غير متوافق. */": "0% with a declared purification mechanism ⇒ Mixed and purifiable; without it ⇒ Non-compliant. */", "*  - محللو الأسواق (مصر/السعودية/أمريكا) .. تصنيف المرشحين حسب سوقهم": "*  - Market analysts (Egypt/Saudi Arabia/US) .. classify candidates by their market", "«الديون» هنا هي الالتزامات القائمة عليك فعلًا لقياس عبئها — والأداة": "“Debts” here are the liabilities actually owed by you, to measure their burden — and the tool", "✅ قائمة فحص اختيار الشريك القوي الأمين — اسأل وتحقق قبل أي شراكة:": "✅ Checklist for choosing a strong, trustworthy partner — ask and verify before any partnership:", "كيف نخرج؟ بند خروج واضح: متى وكيف تُقيَّم حصتك وتُصفّى بلا نزاع.": "How do we exit? A clear exit clause: when and how your share is valued and settled without dispute.", "فرز آلي بمعيار AAOIFI 21 الموثق — ليس فتوى ولا توصية استثمارية.": "Automated screening under documented AAOIFI 21 — not a fatwa and not investment advice.", "* FND-NOBRD: صندوق بلا رقابة شرعية معلنة — للاستبعاد الموثق. */": "* FND-NOBRD: a fund with no declared Sharia oversight — for documented exclusion. */", "/* بطاقات الأسواق — شريط علوي متدرج وصبغة خفيفة بلون السوق */": "/* Market cards — gradient top bar and a light tint in the market colour */", "شركات القطاع العام — حكم خاص (جائزة التداول مع تطهير احتياطي)": "Public-sector companies — special ruling (tradable with precautionary Purification)", "صندوق HLAL — فرز وتطهير بمنهجية مؤشره وإشرافه الشرعي (Yasaar)": "HLAL fund — screening and Purification under its index methodology and Sharia supervision (Yasaar)", "منهج الصندوق لا يعلن التزامًا بفرز شرعي لأصوله — غير متوافق": "The fund's methodology declares no commitment to Sharia screening of its assets — Non-compliant", "نسبة الدخل غير المباح × التوزيعات المستلمة (حاسبة التطهير)": "Impermissible income ratio × dividends received (Purification calculator)", "≤ 33٪ من إجمالي الأصول أو متوسط القيمة السوقية أيهما أكبر": "≤ 33% of total assets or average market capitalisation, whichever is greater", "تغيّر تصنيف فقط — ليس توصية بيع أو شراء، والفرز ليس فتوى.": "A classification change only — not a buy or sell recommendation, and screening is not a fatwa.", "/* 1) توليد المرشحين وأسعارهم الاصطناعية + تصنيف السوق */": "/* 1) Generate candidates and their synthetic prices + market classification */", "المصروفات الكمالية الشهرية (ترفيه/مطاعم/تسوق غير ضروري)": "Monthly discretionary expenses (entertainment/restaurants/unnecessary shopping)", "المعلنة داخل القسم. ليست فتوى، ولا تمس أي منطق قائم. */": "Declared inside the section. Not a fatwa, and touches no existing logic. */", "/* 2) بوابة الفرز الشرعي AAOIFI — لا مرور دون اجتياز */": "/* 2) AAOIFI Sharia screening gate — no passage without passing */", "* القواعد: لا رقابة شرعية أو لا فرز معلن ⇒ غير متوافق.": "* Rules: no Sharia oversight or no declared screening ⇒ Non-compliant.", "AAOIFI 21 — فرز آلي على مدخلاتك اليدوية في هذه الجلسة": "AAOIFI 21 — automated screening on your manual inputs in this session", "انتهى التشغيل الآلي: قيمة المحفظة الافتراضية النهائية": "Automated operation ended: final virtual portfolio value", "المصروفات الضرورية الشهرية (سكن/طعام/مواصلات/فواتير)": "Monthly essential expenses (housing/food/transport/bills)", "/* v10 كحلي هجين — رأس وتنقّل كحلي في الفاتح فقط */": "/* v10 hybrid navy — navy header and navigation in light mode only */", "مكونات EGX33 كاملة — 34 ورقة (33 شركة) — اضغط للعرض": "Full EGX33 constituents — 34 securities (33 companies) — tap to view", "التشغيل الآلي الكامل — فريق الخبراء (محاكاة ورقية)": "Full automated operation — expert team (paper simulation)", "» غير موجود في المحفظة — حدّث سعر سهم تملكه فعليًا": "» is not in the portfolio — update the price of a share you actually own", "عرض للاختلاف كما هو، بلا ترجيح ولا فتوى من الأداة": "Presenting the difference as it is, with no weighting and no fatwa from the tool", "التأكيد مش مطابق للرقم السري — راجعهم وحاول تاني.": "The confirmation does not match the PIN — check them and try again.", "— أدخل سعر اليوم (من مصدر تثق به) ثم أعد الحساب.": "— Enter today's price (from a source you trust), then recalculate.", "/* شارات/بطاقات الأحكام — حد جانبي ملون واضح */": "/* Verdict badges/cards — a clear coloured side border */", "مراجعة المؤشر النصف سنوية التالية (فبراير 2027)": "Next semi-annual index review (February 2027)", "// وقف الخسارة / جني الربح على المراكز المفتوحة": "// Stop-loss / take-profit on open positions", "نشاط الشركة غير مُدخل/غير مصنّف — بيانات ناقصة": "Company activity not entered/classified — Incomplete data", "منصة التداول الشرعية — فرز AAOIFI وتداول ورقي": "Sharia trading platform — AAOIFI screening and paper trading", "/* بطاقة الكريبتو + قسم الأخبار (sec-news) */": "/* Crypto card + news section (sec-news) */", "مهارة تُبنى بالعادات والأرقام لا بالموهبة فقط": "A skill built through habits and numbers, not talent alone", "جلب حي من GDELT — عُرض الآن من المصدر مباشرة.": "Live fetch from GDELT — displayed now directly from the source.", "/* أنواع الذكاء المالي وأيقوناته بالتناوب */": "/* Financial intelligence types and their icons in rotation */", "✅ لا انقلاب ولا قرب انقلاب في قائمتك في لقطة": "✅ No flip and no near-flip in your list in the snapshot", "*  - الودائع الربوية ≤ 30% من القيمة السوقية": "*  - Riba deposits ≤ 30% of market capitalisation", "/* الليلي الذهبي — لمسات ملونة خفيفة فقط */": "/* Golden night — light coloured touches only */", "بدأ يوم جديد — أُعيد ضبط حد الخسارة اليومي.": "A new day has started — the daily loss limit has been reset.", "*  - الديون الربوية ≤ 30% من القيمة السوقية": "*  - Riba debts ≤ 30% of market capitalisation", "2026-Q3 (قائمة الهيئة؛ قراءتنا 2026-12-13)": "2026-Q3 (board list; our reading 2026-12-13)", "» لم تُنفذ — الكمية المحسوبة صفر عند السعر": "» was not executed — the calculated quantity is zero at the price", "النتيجة: بلغ مالك النصاب وحال عليه الحول": "Result: your wealth has reached the nisab and a hawl has passed over it", "«بيانات عرض تجريبي — ليست شركات حقيقية»": "“Demo display data — not real companies”", "🇪🇬 مؤشر EGX33 Shariah — البورصة المصرية": "🇪🇬 EGX33 Shariah Index — the Egyptian Exchange", "ثلاث خطوات من السؤال إلى القرار الواعي.": "Three steps from question to a conscious decision.", "المعيار الشرعي رقم 21 لأيوفي (AAOIFI)": "Sharia Standard No. 21 of AAOIFI (AAOIFI)", "إجمالي الدخل المحرم للشركة (للصيغة ب)": "Total prohibited income of the company (for formula B)", "مالك الحلال: من الادخار إلى الاستثمار": "Halal Wealth: from saving to investing", "🇺🇸 أمريكا — فرز AAOIFI 21 (SEC EDGAR)": "🇺🇸 US — AAOIFI 21 screening (SEC EDGAR)", "تشغيل وضع Demo وتعبئة بيانات تجريبية": "Run Demo mode and fill in demo data", "صفحة التعريف بالأداة وقائمة الانتظار": "Tool introduction page and waitlist", "أُوقفت المتابعة (يبقى السجل محفوظًا)": "Monitoring stopped (the log remains saved)", "🤝 المضاربة — مال منك وعمل من الشريك": "🤝 Mudaraba — money from you and work from the partner", "/* الثقة والحوكمة: حد جانبي ملون */": "/* Trust and governance: coloured side border */", "شراء عند زخم صاعد قوي (عائد 10 أيام": "Buy on strong upward momentum (10-day return", "7) الزكاة والصدقة في خطتك المالية؟": "7) Zakat and charity in your financial plan?", "محفظة ورقية بسجل شفاف ربحًا وخسارة": "Paper portfolio with a transparent profit-and-loss log", "3%)، وبيع عند انعكاس الزخم تحت -1%": "3%), and sell when momentum reverses below -1%", "لماذا يختلف الحكم على السهم نفسه؟": "Why does the ruling differ on the same share?", "المجانية. عند فتح هذا القسم نحاول": "free. When this section is opened, we try", "النصاب المختار يعتمد على سعر جرام": "The selected nisab depends on the price per gram", "السندات والصكوك الربوية التقليدية": "Conventional riba bonds and sukuk", "شركات وهمية مخترعة للتجربة فقط —": "Fictitious invented companies for trial only —", "6) عند قرار شراء كبير غير ضروري؟": "6) When making a large unnecessary purchase decision?", "الدخل غير المشروع / إجمالي الدخل": "Unlawful income / total income", ",   // بنوك تقليدية / تمويل ربوي": ",   // conventional banks / riba financing", "// إشارات الاستراتيجيات المعتمدة": "// Approved strategy signals", "رسم الشموع — بيانات OHLC حقيقية": "Candlestick chart — real OHLC data", "🇸🇦 هيئة الراجحي المالية الشرعية": "🇸🇦 Al Rajhi Financial Sharia Board", "أسجّل مصروفاتي وأراجعها بانتظام": "I record my expenses and review them regularly", "إغلاق القيمة السوقية 2026-12-07": "Market capitalisation close 2026-12-07", "% — توقّف فتح صفقات جديدة اليوم": "% — stop opening new trades today", "/* شريط الثقة — شارات ملونة */": "/* Trust bar — coloured badges */", ": فرزٌ بالأرقام، وتداولٌ ورقي": ": screening by the numbers, and paper trading", "هدف مكتوب بمبلغ وموعد، وأراجعه": "A written goal with an amount and a date, and I review it", "رعاية أمريكا التجريبية (وهمية)": "America Care Demo (fictitious)", "/* أزرار رئيسية بتدرج أغنى */": "/* Primary buttons with a richer gradient */", "من هذه الأداة ولا حكمًا منها.": "from this tool, nor a ruling from it.", "وأدواتنا القائمة تكمل الصورة:": "And our existing tools complete the picture:", "حال على المال حولٌ قمري كامل؟": "Has a full lunar hawl passed over the wealth?", "البيع المكشوف (Short Selling)": "Short selling (Short Selling)", "موجة أمريكا التجريبية (وهمية)": "America Wave Demo (fictitious)", "راية لخدمات مراكز الاتصالات": "Raya for Call Center Services", "أشتري فورًا تحت تأثير العرض": "I buy immediately under the influence of the offer", "(ربع العشر — 2.5% × الصافي)": "(one-quarter of one-tenth — 2.5% × net)", "تقنية مصر التجريبية (وهمية)": "Egypt Tech Demo (fictitious)", "تعليم عام فقط لفهم الصيغ —": "General education only, to understand the formulas —", "شركة أفق التجريبية (وهمية)": "Ufuq Company Demo (fictitious)", "شريط أسعار من لقطة حقيقية": "Price ticker from a real snapshot", "بوابة الفرز الشرعي AAOIFI": "AAOIFI Sharia screening gate", "بنك فيصل الإسلامي (دولار)": "Faisal Islamic Bank (USD)", "أفكر في الأمر لكن لم أبدأ": "I think about it but have not started", "وضعك ممتاز في كل المؤشرات": "Your position is excellent across all indicators", "هل حكم الأداة فتوى شرعية؟": "Is the tool's ruling a Sharia fatwa?", "برق مصر التجريبية (وهمية)": "Barq Egypt Demo (fictitious)", "مصرف أبوظبي الإسلامي مصر": "Abu Dhabi Islamic Bank Egypt", "المستبعدون شرعيًا آليًا:": "Automatically excluded on Sharia grounds:", "ماذا عن العملات المشفرة؟": "What about cryptocurrencies?", "% يتجاوز حد مدير المخاطر": "% exceeds the risk manager limit", "لو الربح 30,000 ← نصيبك": "If profit is 30,000 → your share", "بأي معدن يُحتسب النصاب؟": "By which metal is the nisab calculated?", "🔔 انقلاب حكم في قائمتك:": "🔔 Verdict flip in your list:", ",                // تبغ": ",                // tobacco", "AAOIFI 21 — بالأرقام": "AAOIFI 21 — by the numbers", "سابك للمغذيات الزراعية": "SABIC Agri-Nutrients", "الذكاء التطبيقي/العملي": "Applied/practical intelligence", "تنبيه الأسعار: الحاسبة": "Price alert: calculator", "(الخصم موقوف باختيارك)": "(deduction suspended by your choice)", "أُغلق المركز المتبقي «": "Remaining position closed «", "أتردد ثم أشتري غالبًا": "I hesitate, then usually buy", "ليست هذه الحاسبة فتوى": "This calculator is not a fatwa", "مصر — البورصة المصرية": "Egypt — the Egyptian Exchange", "بالأرقام لا بالانطباع": "By numbers, not impression", "النشاط الأساسي مباح ✓": "Core activity is permissible ✓", "على الشاشات الأوسع (": "On wider screens (", "يختار ويملك الفيتو ←": "Chooses and holds the veto ←", "≤ 5٪ من إجمالي الدخل": "≤ 5% of total income", "الصيغ معلنة بشفافية:": "Formulas declared transparently:", "— صافي مالك الزكوي (": "— Your net zakatable wealth (", "انضم لقائمة الانتظار": "Join the waitlist", "وزن السهم بعد الصفقة": "Share weight after the trade", "كما هي موثقة — وهذا": "As documented — and this", "التصنيف وفق الدراسة": "Classification according to the study", "لا يوجد صندوق طوارئ": "There is no emergency fund", "لا مدخرات طوارئ بعد": "No emergency savings yet", "خبير الاستراتيجيات": "Strategy expert", "الدخل غير المتوافق": "Non-compliant income", "النقد (بنوك + كاش)": "Cash (banks + cash)", "مصفوفة بنفس الطول:": "Matrix of the same length:", "%) — نتيجة الصفقة:": "%) — trade result:", "احسب مبلغ التطهير": "Calculate the Purification amount", "الإيرادات المحرمة": "Prohibited revenues", "درجة مدير المخاطر": "Risk manager score", ") أقل من النصاب (": ") below the nisab (", "فرز الأسهم الشرعي": "Sharia stock screening", ": فيتو على شراء «": ": veto on buying «", "مقارنة المنهجيات": "Methodology comparison", "أوراسكوم للإنشاء": "Orascom Construction", "إجمالي الموجودات": "Total assets", "تم تحديث السعر ✓": "Price updated ✓", "— فالمبلغ التالي": "— then the following amount", "اقرأ الحكم وسببه": "Read the verdict and its reason", "الزخم (Momentum)": "Momentum (Momentum)", "رسم شموع تاريخي": "Historical candlestick chart", "تحديث سعر الرمز": "Update the symbol price", "العربية للأسمنت": "Arabian Cement", "≤ 70٪ من الأصول": "≤ 70% of assets", "احسب درجة الوعي": "Calculate the awareness score", "يومًا اصطناعيًا": "synthetic days", "— إجمالي القائم": "— total outstanding", "التطهير والزكاة": "Purification and Zakat", "» — أعلى درجة (": "» — highest score (", "القيمة السوقية": "Market capitalisation", "بنك البركة مصر": "Al Baraka Bank Egypt", "الذكاء العاطفي": "Emotional intelligence", "آخر إعادة فرز:": "Last re-screening:", "ذكاء مالي عالٍ": "High financial intelligence", "تشين لينك LINK": "Chainlink LINK", "% — غير متوافق": "% — Non-compliant", "» بإشارة بيع «": "» with a sell signal «", "بلا مال حقيقي": "With no real money", "لا أفكر فيهما": "I do not think about either", "التطبيق مقفول": "The app is locked", "السوق السعودي": "Saudi market", "مرشحًا في سوق": "candidates in market", "الفرز الشرعي": "Sharia screening", "السعر (USDT)": "Price (USDT)", "إجمالي الدخل": "Total income", "9,000 شهريًا": "9,000 per month", "3 أشهر فأكثر": "3 months or more", "أقصى تراجع %": "Maximum drawdown %", "بداية الطريق": "Start of the road", "أقسام الصفحة": "Page sections", "نوع الورقة «": "Security type «", "(عائد محاكاة": "(simulation return", "أخبار مؤثرة": "Influential news", "افرز الشركة": "Screen the company", "شروط إضافية": "Additional conditions", "يحتاج تحسين": "Needs improvement", "انضم مجانًا": "Join free", "اسمك الكريم": "Your good name", "زكاة المال": "Zakat on wealth", "افحص سهمًا": "Check a share", "أسهم عادية": "Ordinary shares", "جورميه مصر": "Gourmet Egypt", "مسافة الحد": "Distance to the limit", "سولانا SOL": "Solana SOL", "افحص السهم": "Check the share", "رعاية صحية": "Healthcare", "اعتُمد لـ«": "Approved for «", "شراء ورقي": "Paper buy", "0.05 ريال": "0.05 riyal", "بالم هيلز": "Palm Hills", "ليست فتوى": "Not a fatwa", "لماذا تثق": "Why trust", "وقف خسارة": "Stop-loss", ": أُغلق «": ": closed «", "% / الحد": "% / limit", "الجلسات:": "Sessions:", "ريبل XRP": "Ripple XRP", "قرار آلي": "Automated decision", "الأسواق": "Markets","تحرّي تريدنج": "Taharri Trading","ابحث عن رمز، شركة أو قطاع…": "Search symbol, company or sector…","الفحص الآلي ليس فتوى — تشغيل ورقي": "Automated screening is not a fatwa — paper trading", "المحفظة": "Portfolio", "التطهير": "Purification", "المضارب": "The mudarib", "آخر سعر": "Last price", "الفترة:": "Period:", "الفضة (": "Silver (", "المزايا": "Features", "): عائد": "): return", "إيديتا": "Edita", "أمريكا": "America", "تنبيه:": "Alert:", "عائد %": "Return %", "انخفاض": "Decline", "الخليج": "Gulf", "» ووزن": "» and weight", "السعر": "Price", "دولار": "dollar", "صفقات": "Trades", "اليوم": "Today", "متقدم": "Advanced", "تقدير": "Estimate", "قياسي": "Standard", "محايد": "Neutral", "الاسم": "Name", "تقنية": "Technology", "سابك": "SABIC", "ريال": "riyal", "ليلي": "Night", "هبوط": "Down", "مالي": "Financial", "فتح": "Open", "تبغ": "Tobacco", "بيع": "Sell", "قفز": "Jump", "يوم": "Day", "،": ",", "، ولا يدخل في الفرز الشرعي أو المحفظة الورقية أو التشغيل الآلي إطلاقًا. تنبيه شرعي موثّق بلا ترجيح فتوى: حكم تداول العملات المشفرة محل خلاف فقهي معاصر واسع — فهيئات ومجامع كثيرة تمنعه لعلل الغرر الفاحش وشبهة المقامرة وشدة التقلب، وبعض أهل العلم يبيح التداول الفوري (Spot) بشروط منها خلوّه من الربا والغرر الفاحش والقمار. أما الرافعة المالية والعقود الآجلة والمشتقات فمحظورة قطعًا في منهج هذه الأداة. وأي إدخال لتداول الكريبتو مستقبلًا مشروط بقرار مشرف شرعي حقيقي وبمنهجية فرز خاصة به؛ فالفرز الآلي الحالي (AAOIFI 21 للأسهم) لا ينطبق على الكريبتو ولا يُدّعى له ذلك.": ", and it does not enter Shariah screening, the paper portfolio, or automation at all. A documented Shariah notice with no fatwa preference: the ruling on trading cryptocurrencies is subject to wide contemporary juristic disagreement — many bodies and academies prohibit it due to excessive gharar (uncertainty), the semblance of gambling, and severe volatility, while some scholars permit spot trading under conditions including freedom from riba, excessive gharar, and gambling. Leverage, futures, and derivatives, however, are categorically prohibited in this tool's methodology. Any future introduction of crypto trading is conditional on a decision by a real Shariah supervisor and a dedicated screening methodology for it; the current automated screening (AAOIFI 21 for equities) does not apply to crypto and no such claim is made for it.", "قيمة الذهب = جراماته × سعر الجرام · قيمة الفضة = جراماتها × سعر الجرام · إجمالي المال الزكوي = النقد + الذهب + الفضة + عروض التجارة + الاستثمارات + الديون المرجوة · الصافي = الإجمالي − الديون الحالة (إن فعّلت الخصم) · النصاب = 85 × سعر جرام الذهب (أو 595 × سعر جرام الفضة بالخيار الآخر) · الزكاة = 2.5٪ (ربع العشر) × الصافي إن بلغ النصاب وحال عليه الحول.": "Gold value = its grams × price per gram · Silver value = its grams × price per gram · Total zakatable wealth = cash + gold + silver + trade goods + investments + debts expected to be repaid · Net = total − due debts (if you enable the deduction) · Nisab = 85 × price per gram of gold (or 595 × price per gram of silver under the other option) · Zakat = 2.5% (a quarter of a tenth) × net, if it reaches the nisab and a lunar year has passed over it.", "إفصاح: هذا القسم أداة وعي مالي عام وتعليم ذاتي — ليس استشارة مالية ولا توصية استثمارية، ودرجاته قياس ذاتي تقريبي من أرقام تُدخلها أنت. أي قرار مالي كبير يستحق مشورة مختص، والمنتجات الاستثمارية تُختار بعد فرزها الشرعي والتحقق من تراخيصها.": "Disclosure: this section is a general financial-awareness and self-education tool — it is not financial advice or an investment recommendation, and its scores are an approximate self-measurement based on numbers you enter. Any major financial decision deserves specialist advice, and investment products should be chosen after Shariah screening and verifying their licences.", "لا. الحكم تطبيق آلي لقواعد المعيار الشرعي رقم 21 لأيوفي كما هي منشورة، مع إظهار النسب والحدود والمصادر. الفتوى والاعتماد الشرعي النهائي من اختصاص مشرف شرعي حقيقي، واعتماده شرط قبل الإطلاق التجاري الكامل.": "No. The verdict is an automated application of the rules of AAOIFI Shariah Standard No. 21 as published, showing the ratios, thresholds, and sources. Fatwa and final Shariah approval are the domain of a real Shariah supervisor, and his approval is a condition before full commercial launch.", ". إنذار «قرب الانقلاب» يظهر عند بلوغ أي نسبة 80٪ من حدّها فأكثر. النسب الرقمية لأمريكا فقط (SEC EDGAR)؛ السعودية ومصر تصنيفات بلا نسب منشورة عندنا فلا إنذار رقمي لهما. وكل بطاقة حكم هنا تحمل": ". A “near-flip” alert appears when any ratio reaches 80% or more of its threshold. Numerical ratios are for the US only (SEC EDGAR); Saudi Arabia and Egypt are classifications without published ratios in our data, so there is no numerical alert for them. Every verdict card here carries", "مراقبة أسعار وأخبار فقط، بلا أي تداول ولو ورقيًا. حكمها محل خلاف فقهي معاصر واسع، والرافعة والعقود الآجلة والمشتقات محظورة قطعًا في منهج الأداة، وفرز AAOIFI للأسهم لا ينطبق عليها.": "Price and news monitoring only, with no trading at all, even on paper. Its ruling is subject to wide contemporary juristic disagreement, and leverage, futures, and derivatives are categorically prohibited in the tool's methodology, and AAOIFI equity screening does not apply to it.", "من المال الزكوي — خصم الديون الحالة قول الجمهور، وفي تفصيله خلاف معتبر (منه ما يتعلق بالأموال الظاهرة والباطنة). الخيار مفعّل افتراضيًا، ولك إيقافه اتباعًا لما تعتمده جهتك.": "from zakatable wealth — deducting due debts is the majority view, and its details involve recognized disagreement (including matters relating to apparent and hidden wealth). The option is enabled by default, and you may turn it off following what your authority adopts.", "معيار AAOIFI 21 يقتصر على الأسهم العادية؛ الأسهم الممتازة ذات الامتياز المالي الثابت عند التصفية/التوزيع تخرج عن طبيعة المشاركة في الربح والخسارة — محظورة في هذه الأداة": "AAOIFI Standard 21 is limited to ordinary shares; preferred shares with a fixed financial privilege on liquidation/distribution depart from the nature of sharing profit and loss — prohibited in this tool", "الإطلاق على مراحل: طبقة مجانية أولًا بعد استكمال شروط الاعتماد الشرعي والقانوني ومصدر البيانات التجاري. سجّل في قائمة الانتظار ليصلك الخبر، وتابع صفحة الأداة.": "Launch in stages: a free tier first, after completing the Shariah and legal approval conditions and a commercial data source. Join the waitlist to receive the news, and follow the tool's page.", ": كل عادة صغيرة متكررة (تسجيل، ادخار، سداد مبكر) ترفع درجتك فعليًا. هذا القسم يقيس وضعك من أرقامك أنت، ويعمل بالكامل على جهازك — لا يُرسل أي رقم لأي مكان.": ": every small repeated habit (recording, saving, early repayment) genuinely raises your score. This section measures your situation from your own numbers and runs entirely on your device — no number is sent anywhere.", "قسم خاص بشركات القطاع العام عند المقاصد (فقرة 18) مع تطهير احتياطي، وتؤيد دخوله قائمة الراجحي المالية؛ جهات بلا هذا القسم قد تصنفه مختلطًا أو تستبعده.": "A special section for public-sector companies at Al-Maqasid (paragraph 18) with precautionary purification, and the Al Rajhi Capital list supports its inclusion; bodies without this section may classify it as Mixed or exclude it.", "المقام عندنا القيمة السوقية، فتتأرجح النسبة مع سعر السهم؛ جهات تقيس على إجمالي الموجودات أو متوسط قيمة سوقية قد تصل لحكم مختلف على الشركة نفسها.": "Our denominator is market capitalisation, so the ratio fluctuates with the share price; bodies measuring against total assets or average market capitalisation may reach a different verdict on the same company.", "· شركات وهمية · مال افتراضي بالكامل · لا وسيط ولا مال حقيقي. نتيجة المحاكاة — ربحًا أو خسارة — تُعرض كما هي ولا تعني أي أداء مستقبلي.": "· Fictitious companies · Entirely virtual money · No broker and no real money. The simulation result — profit or loss — is shown as it is and does not imply any future performance.", "كل رقم تحت مأخوذ كما هو من ملف اللقطة المحفوظ عندنا (انظر ختم الوقت تحت كل بطاقة). لا توجد هنا أسعار حية لحظية، ولا وعود بأي ربح.": "Every number below is taken as-is from the snapshot file stored with us (see the timestamp under each card). There are no live real-time prices here, and no promises of any profit.", "/* مصدر البيانات: لقطة Yahoo Chart API جُلبت 2026-12-21T05:57:25.444Z بلا تعديل أرقام — أسهم مصر مستبعدة لقدَم مصدرها (2024) */": "/* Data source: Yahoo Chart API snapshot fetched 2026-12-21T05:57:25.444Z with no numbers altered — Egyptian stocks excluded due to the age of their source (2024) */", "الفرز تطبيق آلي لمعيار منشور، لا فتوى صادرة لنا. اعتماد مشرف شرعي حقيقي باسمه قيد الإتمام وشرط قبل الإطلاق التجاري الكامل.": "Screening is an automated application of a published standard, not a fatwa issued by us. Approval by a real, named Shariah supervisor is in progress and is a condition before full commercial launch.", "ينفّذ ورقيًا مع وقف الخسارة وجني الربح وحد الخسارة اليومي ← إغلاق وتسجيل. كل خطوة في سجل قرارات مختوم «قرار آلي» بسببها.": "It executes on paper with stop-loss, take-profit, and a daily loss limit → closing and recording. Every step is in a decision log stamped “automated decision” with its reason.", "🚩 علامات خطر فورية: ربح مضمون أو ثابت شهريًا، ضغط «الفرصة هتضيع»، رفض العقد المكتوب، طلب تحويل لحساب شخصي بلا مستندات.": "🚩 Immediate red flags: a guaranteed or fixed monthly profit, pressure that “the opportunity will be lost”, refusal of a written contract, a request to transfer to a personal account without documents.", "لا أخبار متاحة لهذا السوق في اللقطة الحالية — لم نملأ الفراغ بأي عنوان غير موثق. جرّب لاحقًا فقد ينجح الجلب الحي.": "No news is available for this market in the current snapshot — we did not fill the gap with any unverified headline. Try later; the live fetch may succeed.", "30٪ عند أيوفي مقابل 33٪ عند الراجحي وEGX33 وثلث الموجودات عند المقاصد، وEGX33 وحده يضيف حد الأصول السائلة 70٪.": "30% at AAOIFI versus 33% at Al Rajhi and EGX33 and one-third of assets at Al-Maqasid, and EGX33 alone adds a 70% liquid-assets threshold.", "var equityAfter = this.equity(); // قبل الشراء؛ القيمة السوقية بعد الشراء بنفس السعر لا تغيّر الإجمالي تقريبًا": "var equityAfter = this.equity(); // before the purchase; market value after purchase at the same price hardly changes the total", "راجع مصروفاتك الكمالية: إلغاء بند واحد متكرر كل شهر بداية كافية دون حرمان، وحوّل ما توفّره للادخار مباشرة.": "Review your discretionary spending: cancelling one recurring item each month is a sufficient start without deprivation, and move what you save straight into savings.", "قائمتك فارغة — اضغط «☆ تابع» بجانب أي سهم بالأسفل، وسيُحفظ على جهازك ويُقارن تصنيفه عند كل لقطة فرز جديدة.": "Your list is empty — tap “☆ Follow” next to any stock below; it will be saved on your device and its classification compared at each new screening snapshot.", "نتيجة محاكاة على بيانات اصطناعية — ليست وعدًا ولا توقعًا لأي أداء حقيقي، ولا توجد صفقات مضمونة الربح.": "A simulation result on synthetic data — not a promise or a forecast of any real performance, and there are no guaranteed-profit trades.", "/* لقطة أخبار حقيقية جُمعت وقت بناء النسخة من GDELT DOC API (عناوين ومصادر وروابط كما جاءت من المصدر،": "/* A real news snapshot collected when this version was built from the GDELT DOC API (headlines, sources, and links as received from the source,", "— كل المؤشرات نسبٌ من الدخل، وبدونه لا توجد درجة. بقية الأرقام اختيارية وتُحسب بصفر إن تُركت فارغة.": "— all indicators are ratios of income, and without it there is no score. The remaining numbers are optional and count as zero if left blank.", "ارتفاع الشريط ≈58px: حشوة 4+4 + أيقونة 22 + فجوة 2 + تسمية 10.5×1.65≈17.3 + حشوة عنصر 5+3 + حدّ 1.": "Bar height ≈58px: padding 4+4 + icon 22 + gap 2 + label 10.5×1.65≈17.3 + item padding 5+3 + border 1.", "الفرز الآلي والتصنيف المنسوب لمصدره ليسا فتوى ولا اعتمادًا شرعيًا خارجيًا ولا توصية شراء أو بيع.": "Automated screening and source-attributed classification are neither a fatwa nor external Shariah approval nor a buy or sell recommendation.", ". لا نعرف شريكًا لك ولا نرشح أحدًا، وأي قرار بمالك مسؤوليتك بعد دراسة وسؤال أهل العلم والقانون.": ". We do not know a partner for you and we recommend no one; any decision with your money is your responsibility after study and asking people of knowledge and law.", "لا تداول ولا حفظ أداء ولا توصيات؛ والفرز/المحفظة/التشغيل الآلي لا تعرف شيئًا عن هذا الكود. */": "No trading, no performance storage, and no recommendations; and screening/portfolio/automation know nothing about this code. */", "/* ================= مكتبة الاستراتيجيات (Spot فقط — شراء/بيع أسهم عادية) =================": "/* ================= Strategy library (Spot only — buying/selling ordinary shares) ================= */", "هل توجد قوائم مالية أو كشوف حساب تثبت حركة النشاط فعلًا؟ من يرفض الإطلاع يرفع علمًا أحمر.": "Are there financial statements or account statements that actually prove the business activity? Whoever refuses access raises a red flag.", "ابنِ صندوق طوارئ حتى 6 أشهر من مصروفاتك الضرورية في حساب منفصل لا يُمسّ إلا لضرورة حقيقية": "Build an emergency fund of up to 6 months of your essential expenses in a separate account touched only for a genuine necessity", "على جهازه فقط (توحيد معيار المنظومة — حزمة أمن نموذج 7). البصمة القديمة (SHA-256 ببادئة": "on his device only (unifying the system standard — security pack model 7). The old fingerprint (SHA-256 with prefix", "مزايا إضافية للمشتركين تُعلن لاحقًا بعد اعتمادها — لا أسعار منشورة قبل اعتمادها رسميًا.": "Additional subscriber benefits to be announced later after approval — no prices published before they are officially approved.", "المستويات: أقل من 40 بداية الطريق · 40–59 نامٍ · 60–79 متقدم · 80 فأكثر ذكاء مالي عالٍ": "Levels: below 40 Starting out · 40–59 Growing · 60–79 Advanced · 80 and above High financial intelligence", "if(!subtleOk()||!crypto.getRandomValues) return shaLegacy(t); /* خارج سياق آمن فقط */": "if(!subtleOk()||!crypto.getRandomValues) return shaLegacy(t); /* only outside a secure context */", "إطلاقًا، بل تحفّزك على التخلص من الالتزامات القائمة وعدم الدخول في قروض ربوية جديدة.": "at all; rather, it motivates you to get rid of existing obligations and not enter new riba-based loans.", "/* يتحقق من الرقم مقابل المحفوظ أيًا كان جيله؛ وعند نجاح بصمة قديمة يرحّلها فورًا */": "/* Verifies the number against the stored one whatever its generation; on a successful old fingerprint it migrates it immediately */", "data_real/series_long/AAPL.csv — سلسلة OHLC حقيقية (Yahoo Finance، تنزيل 2026-12-08)": "data_real/series_long/AAPL.csv — a real OHLC series (Yahoo Finance, downloaded 2026-12-08)", "/* حاسبة زكاة المال — حساب مساعد محلي بالكامل على الجهاز، على ضوء القواعد المشهورة": "/* Zakat on wealth calculator — a fully local helper calculation on the device, in light of the well-known rules", "بناء العلاقات والتواصل والتفاوض بفاعلية — شبكة علاقات قوية فرصٌ ودعمٌ وقت الحاجة.": "Building relationships, communication, and effective negotiation — a strong network means opportunities and support in times of need.", "* وتتبّع منحنى القيمة لحساب أقصى تراجع. بلا عمولات/انزلاق (مُعلن كحدّ للنسخة). */": "* and tracks the equity curve to calculate maximum drawdown. No commissions/slippage (declared as a limitation of this version). */", "*     PROHIBITED_INSTRUMENTS) — وأضفنا مرشحًا ممتازًا تجريبيًا واحدًا (SA-PREFX)": "*     PROHIBITED_INSTRUMENTS) — and we added one experimental preferred candidate (SA-PREFX)", "من هو بالضبط؟ هوية وسجل تجاري ونشاط حقيقي يمكن زيارته ورؤيته، لا صور ووعود فقط.": "Who exactly is he? An identity, a commercial register, and a real business that can be visited and seen, not just photos and promises.", "/* ============ التداول الورقي — محفظة افتراضية بقواعد مخاطر صارمة ============": "/* ============ Paper trading — a virtual portfolio with strict risk rules ============ */", "تحويل المعرفة إلى تنفيذ: حلّ مشكلات الواقع بخطوات عملية مجرّبة لا بنظريات فقط.": "Turning knowledge into execution: solving real-world problems with tried practical steps, not theories alone.", "* محرك التداول الآلي الكامل — وضع المحاكاة الورقية فقط (لا مال حقيقي، لا وسيط)": "* Full automated trading engine — paper simulation mode only (no real money, no broker)", "مرجعيتنا لمصر: مراجعة سبتمبر 2026 سارية من 1 سبتمبر 2026 (33 شركة / 34 ورقة).": "Our reference for Egypt: the September 2026 review effective from 1 September 2026 (33 companies / 34 securities).", "» — معيار AAOIFI 21 يقتصر على الأسهم العادية (لا سندات ولا ممتازة ولا مشتقات)": "” — AAOIFI Standard 21 is limited to ordinary shares (no bonds, preferred shares, or derivatives)", "* ومبدأ كل قاعدة (وقف خسارة / حد خسارة يومي / حد وزن) من دراسة مكتب الخبراء.": "* and the principle of every rule (stop-loss / daily loss limit / weight limit) comes from the expert desk study.", "/* ============ الأدوات المحظورة محركيًا — بأسبابها الموثقة ============ */": "/* ============ Engine-prohibited instruments — with their documented reasons ============ */", "قبل شراء أي سهم افحص حكمه، وبعد التوزيعات طهّر، وعلى مالك كله احسب الزكاة:": "Before buying any stock check its verdict, after distributions purify, and on all your wealth calculate Zakat:", ".catch(function () { /* يبقى العرض على اللقطة المحفوظة كما هو موسوم */ });": ".catch(function () { /* the display stays on the stored snapshot as labelled */ });", "*     الأسهم الممتازة وأي أداة بهامش/مشتقات/بيع مكشوف محظورة محركيًا (انظر": "*     Preferred shares and any instrument with margin/derivatives/short selling are engine-prohibited (see", "720px) لا ينطبق أيٌّ من هذا — الشريط العلوي اللاصق يبقى حرفيًا كما هو. */": "720px) none of this applies — the sticky top bar remains literally as it is. */", "* توسيع عالم الأدوات — أسهم بقطاعات متنوعة + صناديق شرعية + محظورات موثقة": "* Expanding the instrument universe — stocks across diverse sectors + Shariah funds + documented prohibitions", "نسيت الرقم السري؟ إعادة تعيين القفل (يمسح بيانات التطبيق على هذا الجهاز)": "Forgot your PIN? Reset the lock (erases the app's data on this device)", "تصنيف رمز متابَع بين لقطات الفرز المدمجة في التطبيق، وإنذار قرب الانقلاب": "Classification of a followed symbol across the screening snapshots built into the app, and a near-flip alert", "شريط أسعار من لقطة بيانات حقيقية محفوظة عندنا — ليست أسعارًا حية لحظية.": "A price ticker from a real data snapshot stored with us — not live real-time prices.", "var RADAR_NEAR_AT = 0.8; /* إنذار قرب الانقلاب عند 80٪ من الحد فأكثر */": "var RADAR_NEAR_AT = 0.8; /* near-flip alert at 80% of the threshold or more */", "/* ================= الاختبار على البيانات (Backtest) =================": "/* ================= Backtesting on data (Backtest) ================= */", "*  - خبير الاستراتيجيات ........... يشغّل مكتبة الاستراتيجيات ويقيّمها": "*  - Strategy expert ........... runs the strategy library and evaluates it", "ذاته على الشريطين العلوي والسفلي دون أي ازدواج في العناصر أو الروابط،": "itself on both the top and bottom bars without any duplication of elements or links,", "* محاكاة شراء/بيع فوري بوزن مستهدف من المحفظة، مع وقف خسارة وجني ربح،": "* Simulation of instant buying/selling at a target portfolio weight, with stop-loss and take-profit,", "/* ================= مدير المخاطر — يملك الفيتو ================= */": "/* ================= Risk manager — holds the veto ================= */", "النشاط الأساسي محرّم/مستبعد شرعًا بحسب قائمة أنشطة AAOIFI المستبعدة": "The core activity is prohibited/excluded under Shariah according to AAOIFI's list of excluded activities", "* منطق أداة التداول الشرعية — مرحلة 1+2 (داخلي فقط، لا مال حقيقي)": "* Logic of the Shariah trading tool — phases 1+2 (internal only, no real money)", "أحد مشاريع إدارلي Idarly، يملكها ويديرها المهندس عبدالمنعم درويش": "One of the Idarly projects, owned and managed by Engineer Abdelmoniem Darwish", "وتمييز القسم الحالي يتم بمراقبة التمرير (Scrollspy) عند توفرها.": "and the current section is highlighted by scroll monitoring (Scrollspy) where available.", "/* ===== v16 — مقارنة المنهجيات (أمر مالك 2026-12-13) ===== */": "/* ===== v16 — Methodology comparison (owner order 2026-12-13) ===== */", "منظومة واحدة بالعربية، من الفرز إلى التطهير إلى التدريب الآمن.": "One system in Arabic, from screening to purification to safe training.", "يدير العمل بخبرته. الربح يُقسم بنسبة متفق عليها من البداية، و": "He manages the business with his expertise. Profit is split at a ratio agreed from the start, and", "*  - التطهير: (أ) نسبة الدخل غير المشروع × التوزيعات المستلمة": "*  - Purification: (a) non-compliant income ratio × dividends received", "* الغرض الوحيد منه توثيق استبعاده من بوابة AAOIFI نفسها. */": "* Its sole purpose is documenting its exclusion by the AAOIFI gate itself. */", "* كل الأسعار اصطناعية مولّدة محليًا — ليست أسعارًا حقيقية.": "* All prices are synthetic and locally generated — not real prices.", "مثال افتراضي تعليمي (أرقام مخترعة للشرح، ليست عرض تمويل):": "A hypothetical educational example (invented numbers for explanation, not a financing offer):", "/* ===== v19 — إتقان صفحة البيع بنفس هوية الأداة ===== */": "/* ===== v19 — Refining the sales page with the tool's own identity ===== */", "/* قسم الذكاء المالي (sec-fiq) — بنفس متغيرات الثيمين */": "/* Financial intelligence section (sec-fiq) — with the same two-theme variables */", "مؤشر EGX33 Shariah — البورصة المصرية، مراجعة سبتمبر 2026": "EGX33 Shariah Index — the Egyptian Exchange, September 2026 review", "لما سيستحق عند تمام الحول القمري إن بقي المال على حاله:": "for what will be due at the completion of the lunar year if the wealth remains as it is:", "≤ 33٪ من القيمة السوقية (ما لم تقل عن القيمة المؤسسية)": "≤ 33% of market capitalisation (unless it falls below book value)", "· أسعار مؤجلة/بحثية من اللقطة — ليست بثًا حيًا لحظيًا.": "· Delayed/research prices from the snapshot — not a live real-time feed.", "البنية والمنطق والبيانات كما هي — تكسية بصرية فقط. */": "The structure, logic, and data as they are — visual styling only. */", "بصمة المدخلات تتغير إن تغير أي مدخل منشور في البطاقة.": "The inputs fingerprint changes if any input published on the card changes.", "أقسام إضافية — كل أقسام التطبيق موجودة وقابلة للوصول": "More sections — all app sections are present and reachable", "عروض التجارة — قيمة البضاعة/المخزون بسعر البيع اليوم": "Trade goods — the value of merchandise/inventory at today's selling price", "لقطة بحثية مؤجلة من مصدر غير رسمي — ليست بثًا حيًا.": "A delayed research snapshot from an unofficial source — not a live feed.", "var w = Math.min(100, p * 2); // مقياس عرض حتى 50%": "var w = Math.min(100, p * 2); // display scale up to 50%", "نقاء الأصول 100% بحسب البيانات التجريبية المدخلة ✓": "Asset purity 100% according to the experimental data entered ✓", "هذا ليس فتوى ولا اعتمادًا شرعيًا لأي منتج أو شريك": "This is neither a fatwa nor Shariah approval of any product or partner", "ممتاز السعودية التجريبي (وهمي — للاستبعاد الموثق)": "Experimental Saudi Preferred (fictitious — for documented exclusion)", "/* بطاقة الحكم: شريط علوي متدرج وعدادات ملونة */": "/* Verdict card: gradient top bar and coloured counters */", "الذكاء أنواع، والذكاء المالي أحدها — وميزته أنه": "Intelligence has types, and financial intelligence is one of them — and its advantage is that it", "/* ---------- أخبار السوق (GDELT) ---------- */": "/* ---------- Market news (GDELT) ---------- */", "وضع العرض التجريبي (Demo) — نجربها علينا أولًا": "Demo mode — we try it on ourselves first", "لقطة محفوظة موسومة بوقت جمعها — ليست بثًا حيًا": "A stored snapshot labelled with its collection time — not a live feed", "*     لتوثيق استبعاده الفعلي من البوابة نفسها.": "*     to document its actual exclusion by the gate itself.", "بيانات اصطناعية للتجربة — ليست أسعارًا حقيقية": "Synthetic data for experimentation — not real prices", "أخبار السوق — عناوين مؤثرة في أسواقنا الأربعة": "Market news — headlines affecting our four markets", "/* البطل: توهجات لونية ناعمة + عنوان متدرج */": "/* Hero: soft colour glows + gradient title */", "لا مبلغ رسمي من البورصة — لا رقم مخترع عندنا": "No official amount from the exchange — no invented number with us", "/* v2: أنماط صفحات بيع المنافسين الأقوياء */": "/* v2: styles of the strongest competitors' sales pages */", "2026-12-08 22:44 UTC — من Binance Public API": "2026-12-08 22:44 UTC — from Binance Public API", "، والفرز الآلي والتصنيفات المنسوبة لمصادرها": ", and automated screening and the classifications attributed to their sources", "إغلاق يومي فقط في بياناتنا — لا تحديث لحظي.": "Daily close only in our data — no real-time update.", "*  - الدخل غير المشروع ≤ 5% من إجمالي الدخل": "*  - Non-compliant income ≤ 5% of total income", "🇸🇦 السعودية — المقاصد 2025 ومصدر ثانٍ موثق": "🇸🇦 Saudi Arabia — Al-Maqasid 2025 and a second documented source", "والزمردي لون الحكم الشرعي داخل البطاقات).": "and emerald is the colour of the Shariah verdict inside the cards).", "/* شريط الإثبات: حد علوي ولون لكل عنصر */": "/* Proof bar: a top border and a colour for each element */", "— وهو اجتهاد جهة متخصصة بمنهجية منشورة،": "— and it is the ijtihad of a specialised body with a published methodology,", "الذكاء المالي — مؤشر وحاسبة واختبار وعي": "Financial intelligence — an index, a calculator, and an awareness test", "/* شريط لوني رفيع أسفل الرأس الكحلي */": "/* A thin colour bar below the navy header */", "المنهج المعلن يلتزم بفرز شرعي للأصول ✓": "The declared methodology adheres to Shariah screening of assets ✓", "معادن (شركة التعدين العربية السعودية)": "Ma'aden (Saudi Arabian Mining Company)", "إجمالي الديون القائمة (معلومة سياقية)": "Total outstanding debts (contextual information)", "*  - أسهم عادية فقط، ونشاط أساسي مباح": "*  - Ordinary shares only, and a permissible core activity", "حاسبة الذكاء المالي — أرقامك الشهرية": "Financial intelligence calculator — your monthly numbers", "(البيع لتقليل المخاطر ما زال متاحًا)": "(selling to reduce risk remains available)", "الثقة عندنا منهجية معلنة، لا شعارات.": "Trust with us is a declared methodology, not slogans.", "نصاب الذهب — 85 جرامًا × سعر الجرام": "Gold nisab — 85 grams × price per gram", "الحكم يظهر هكذا — مسبَّبًا بالأرقام": "The verdict appears like this — reasoned with numbers", "// فيتو على صفقة مقترحة قبل تنفيذها": "// veto on a proposed trade before executing it", "صندوق شرعي — بمنهجية مؤشره وإشرافه": "A Shariah fund — by its index methodology and supervision", "هل الربح مضمون مع المحفظة الورقية؟": "Is profit guaranteed with the paper portfolio?", "منصة الفرز الشرعي والتداول الورقي": "Shariah Screening & Paper Trading", "التبديل بين الوضع الليلي والنهاري": "Switch between dark and light mode", "🛒 المرابحة — شراء وبيع بربح معلوم": "🛒 Murabaha — buying and selling at a known profit", "أدخل بيانات صيغة واحدة على الأقل.": "Enter data for at least one formula.", "استثمارات وأسهم (بالقيمة المدخلة)": "Investments and shares (at the entered value)", "/* قسم زكاة المال (sec-zakat) */": "/* Zakat on wealth section (sec-zakat) */", "القوائم المرجعية — السعودية ومصر": "Reference lists — Saudi Arabia and Egypt", "استثمارات وأسهم — قيمتها الحالية": "Investments and shares — their current value", "الرقم السري مش صح — حاول تاني. (": "The PIN is not correct — try again. (", "*          نسبة أصول غير متوافقة": "*          non-compliant asset ratio", "/* مؤشرات KPI ملونة بالتناوب */": "/* Alternately coloured KPI indicators */", "التداول الورقي — محفظة افتراضية": "Paper trading — a virtual portfolio", "مبلغ سنوي منشور لكل سهم بالريال": "A published annual amount per share in riyals", "زكاة المال — حاسبة شرعية مساعدة": "Zakat on wealth — a Shariah helper calculator", "الدخل غير المباح / إجمالي الدخل": "Non-permissible income / total income", "صندوق مؤشرات شرعي تجريبي (وهمي)": "Experimental Shariah index fund (fictitious)", "حكم AAOIFI بالأرقام وسبب ظاهر": "An AAOIFI verdict by the numbers with a visible reason", "الاستراتيجيات المختارة ولماذا:": "The selected strategies and why:", "نور السعودية التجريبية (وهمية)": "Experimental Noor Saudi (fictitious)", "التوزيعات المستلمة (للصيغة أ)": "Dividends received (for formula A)", "الخسارة المالية على رأس المال": "The financial loss falls on the capital", "5) الاستثمار في خطتك المالية؟": "5) Investment in your financial plan?", "ينقص سعر الجرام لحساب النصاب:": "The price per gram is missing to calculate the nisab:", "صندوق أسهم شرعي تجريبي (وهمي)": "Experimental Shariah equity fund (fictitious)", "🇸🇦 مركز المقاصد — دراسة 2025": "🇸🇦 Al-Maqasid Center — 2025 study", "النتيجة: لم يبلغ مالك النصاب": "Result: your wealth has not reached the nisab", "الصيغة ب (لكل سهم × أسهمك):": "Formula B (per share × your shares):", "🇪🇬 مصر — مؤشر EGX33 Shariah": "🇪🇬 Egypt — EGX33 Shariah Index", "بنك وهمي مصري تجريبي (وهمي)": "Experimental fictitious Egyptian bank (fictitious)", "مدخلات يدوية في هذه الجلسة": "Manual inputs in this session", "شركة موج التجريبية (وهمية)": "Experimental Mawj Company (fictitious)", "لوحة القرار — ابدأ من هنا": "Decision dashboard — start here", "▶ تشغيل آلي كامل (محاكاة)": "▶ Full automation (simulation)", "الاقتراض/الاستثمار المحرم": "Prohibited borrowing/investment", "🧾 بطاقة حكم قابلة للتدقيق": "🧾 An auditable verdict card", "لم تُجب عن الأسئلة أرقام:": "Questions not answered, numbers:", "أحد PROHIBITED_ACTIVITIES": "One of PROHIBITED_ACTIVITIES", ": رفض محرك المحفظة شراء «": ": the portfolio engine refused to buy “", "بنك فيصل الإسلامي (جنيه)": "Faisal Islamic Bank (Egyptian pounds)", "محاولات غلط كتير — استنى": "Too many wrong attempts — wait", "التداول بالهامش (Margin)": "Margin trading (Margin)", "المواساة للخدمات الطبية": "Mouwasat Medical Services", "≤ 30٪ من القيمة السوقية": "≤ 30% of market capitalisation", "الذكاء التحليلي/المنطقي": "Analytical/logical intelligence", "الآن، عند ضغطك زر الفرز": "Now, when you press the screening button", "معلومة وحساب وتدريب فقط": "Information, calculation, and training only", "ارتداد RSI (تشبّع بيعي)": "RSI rebound (oversold)", "≤ 5٪ من إجمالي الإيراد": "≤ 5% of total revenue", "لا تشجع أي اقتراض ربوي": "Does not encourage any riba-based borrowing", "الصفقات المنفذة آليًا:": "Trades executed automatically:", "محفظة ورقية بسجل منشور": "A paper portfolio with a published log", "بدء محفظة ورقية جديدة": "Start a new paper portfolio", "ليست فتوى ولا ترجيحًا": "Not a fatwa and not a preference", "الذهب — الوزن بالجرام": "Gold — weight in grams", "⚠️ تجاوز وقف الخسارة:": "⚠️ Stop-loss breached:", "محاولات قبل الانتظار)": "attempts before waiting)", "ماذا تجد داخل الأداة؟": "What do you find inside the tool?", "% ≥ حد الخسارة اليومي": "% ≥ daily loss limit", "منسوب لمصدره وتاريخه": "Attributed to its source and date", "مثال افتراضي تعليمي:": "A hypothetical educational example:", "إعادة تعيين الاختبار": "Reset the test", "مختلط — قابل للتطهير": "Mixed — eligible for purification", "الطبقة المجانية تشمل": "The free tier includes", "% يتجاوز الحد الأقصى": "% exceeds the maximum threshold", "مصدر وتاريخ لكل رقم": "A source and date for every number", "— لا خادم ولا حساب.": "— no server and no account.", "تقرير التشغيل الآلي": "Automation report", "— المتبقي للهدف نحو": "— remaining to the goal toward", "خبير إدارة المحفظة": "Portfolio management expert", "⚖ مقارنة المنهجيات": "⚖ Methodology comparison", "تم الشراء الورقي ✓": "Paper purchase completed ✓", "إغلاق نهاية الفترة": "End-of-period closing", "وضع Demo التجريبي": "Experimental Demo mode", "جارٍ جلب الأسعار…": "Fetching prices…", "المصرية للاتصالات": "Telecom Egypt", "لا أتابع مصروفاتي": "I do not track my expenses", "ثانية وحاول تاني.": "seconds and try again.", "— زكاتك المستحقة:": "— your Zakat due:", ", // تأمين تقليدي": ", // conventional insurance", "» — نتيجة الصفقة:": "” — trade result:", "المنصورة للدواجن": "Mansoura Poultry", "الذكاء الاجتماعي": "Social intelligence", "السعودية — تداول": "Saudi Arabia — Tadawul", "لا بيانات متاحة.": "No data available.", "بلغت خسارة اليوم": "You have reached today's loss", "» آليًا — الحكم:": "” automatically — verdict:", "بنوك/تمويل ربوي": "Banks/riba-based finance", "— لا مبلغ منشور": "— no published amount", "مصر للأسمنت قنا": "Misr Cement Qena", "✦ حاسبة التطهير": "✦ Purification calculator", "تبويبات الأسواق": "Market tabs", "% عن إغلاق سابق": "% from a previous close", "الأسئلة الشائعة": "Frequently asked questions", "الأسهم الممتازة": "Preferred shares", "» بجني الربح (+": "” at take-profit (+", "الديون الربوية": "Riba-based debts", "مصر للألومنيوم": "Egypt Aluminium", "الادخار الشهري": "Monthly savings", "· بذرة التوليد": "· generation seed", "نسبة الاستثمار": "Investment ratio", "الحد الأقصى 5%": "Maximum 5%", "» استراتيجية «": "” strategy “", "التشغيل الآلي": "Automation", "الرسم البياني": "Chart", "المقام مختلف:": "The denominator differs:", "تجاوز الحد بـ": "Exceeds the threshold by", "صندوق الطوارئ": "Emergency fund", "انقلاب حكم: «": "Verdict flip: “", "%، أقصى تراجع": "%, maximum drawdown", "تغير 24 ساعة": "24-hour change", "مدير المخاطر": "Risk manager", "بنسبة المال.": "in proportion to the capital.", "بيانات ناقصة": "Incomplete data", "مؤهلة — درجة": "Eligible — score", "معدل الادخار": "Savings rate", "سوقك الأساسي": "Your primary market", "أسهم عادية ✓": "Ordinary shares ✓", "الرقم السري": "PIN", "أخبار السوق": "Market news", "ضوابط الثقة": "Trust controls", "مثال: DEMO1": "Example: DEMO1", "الحد مختلف:": "The threshold differs:", "درجة الوعي:": "Awareness score:", "جرّب الأداة": "Try the tool", "الحد الأقصى": "Maximum threshold", "طهّر وزكِّ": "Purify and pay Zakat", "ترفيه محرم": "Prohibited entertainment", "ليسيكو مصر": "Lecico Egypt", "مؤشر EGX30": "EGX30 Index", "٪ من الحد)": "% of the threshold)", "لماذا تثق؟": "Why trust us?", "أقصى تراجع": "Maximum drawdown", "% ضمن الحد": "% within the threshold", "0.21 ريال": "0.21 riyals", "0.14 ريال": "0.14 riyals", "إيجيترانس": "Egytrans", "ختم تدقيق": "Audit stamp", "سجل منشور": "Published log", "إشارة بيع": "Sell signal", "ليس فتوى": "Not a fatwa", "رب المال": "The capital owner", "أقرب حد:": "Nearest threshold:", "من الدخل": "of income", "★ متابَع": "★ Followed", "— السبب:": "— Reason:", "التشغيل": "Operation", "غاز مصر": "Egypt Gas", "حكم خاص": "Special verdict", "النتيجة": "Result", "العملة:": "Currency:", "البورصة": "The exchange", "الرمز «": "The symbol “", "المزيد": "More", "الكمية": "Quantity", "راميدا": "Rameda", "الحكم:": "Verdict:", "· فترة": "· period", "من 100": "out of 100", "انهيار": "Crash", "العالم": "The world", "الفرز": "Screening", "الكود": "Code", "صندوق": "Fund", "فوز %": "Win %", "النوع": "Type", "ممتاز": "Preferred", "تداول": "Trading", "تراجع": "Drawdown", "دقيقة": "minute", "حقل «": "Field “", "إشارة": "Signal", "جنيه": "Egyptian pounds", "نامٍ": "Growing", "سلبي": "Negative", "محلل": "Analyst", "خمر": "Alcohol", "أنت": "You", "إلى": "to", "قبل": "before", "١)": "1)", "من": "of", "المصدر: البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026 السارية من 1 سبتمبر 2026 (أُضيف Gourmet Egypt ومستشفى كليوباترا، وحُذف CIRA Edu وObour Land). المؤشر 33 شركة / 34 ورقة مالية (بنك فيصل بفئتين). لا مبلغ تطهير رسميًا من البورصة — يبقى فارغًا عندنا ولا نستخدم حسابات اجتهادية من مواقع ثالثة. المكونات منقولة من مرآة egxbot.com المحدثة 2026-12-12 ومتحقق منها مقابل بيانَي مراجعة فبراير وسبتمبر 2026 الرسميين؛ صفحة مكونات البورصة المباشرة لم نصلها بعد.": "Source: Egyptian Exchange — EGX33 Shariah Index, September 2026 review effective from 1 September 2026 (Gourmet Egypt and Cleopatra Hospital were added, and CIRA Edu and Obour Land were removed). The index has 33 companies / 34 securities (Faisal Bank with two classes). There is no official purification amount from the Exchange — it stays blank with us and we do not use discretionary calculations from third-party websites. The constituents were copied from the egxbot.com mirror updated 2026-12-12 and verified against the official February and September 2026 review statements; we have not yet reached the Exchange's live constituents page.", "إخلاءات: التصنيفات اجتهاد جهاتها المسماة بمنهجيات منشورة تختلف عن معيار AAOIFI 21 الذي تفرز به الأداة أمريكا — تُعرض كما هي ولا تُدمج في رقم واحد. إعادة نشر القائمتين داخل منتج تجاري تحتاج إذنًا مكتوبًا من مركز المقاصد وترخيص مؤشرات البورصة المصرية قبل أي بيع. الملفات المرافقة: reference-saudi-template.csv · reference-egx33-template.csv · reference-lists.md · reference-lists-data.js": "Disclaimers: The classifications are the ijtihad of their named bodies under published methodologies that differ from the AAOIFI 21 standard by which the tool screens America — they are shown as they are and are not merged into a single figure. Republishing the two lists inside a commercial product requires written permission from Al-Maqasid Center and an Egyptian Exchange index licence before any sale. Accompanying files: reference-saudi-template.csv · reference-egx33-template.csv · reference-lists.md · reference-lists-data.js", "أول مرة بس على الجهاز ده: اختر رقمك السري (أرقام، 4 على الأقل) — انت اللي بتختاره، ومحدش غيرك يعرفه، ومش بيتبعت لأي مكان. خلي بالك: لو نسيته مفيش استرجاع — الحل الوحيد مسح بيانات التطبيق على الجهاز ده، وبيضيع معاها أي محفظة ورقية وبيانات محفوظة عليه.": "First time only on this device: choose your PIN (digits, at least 4) — you choose it yourself, no one else knows it, and it is not sent anywhere. Be careful: if you forget it there is no recovery — the only solution is clearing the app data on this device, and any paper portfolio and data saved on it will be lost with it.", "«خارج المؤشر — بلا حكم» لا تعني غير متوافق شرعيًا: المؤشر يختار أكثر 33 شركة سيولة من المتوافقة، فغير العضو غير مُقيَّم في هذا المؤشر فحسب. أسماء الرموز الستة خارج المؤشر بالإنجليزية كما هي في بيانات أسعارنا الموثقة.": "\"Outside the index — no verdict\" does not mean Shariah non-compliant: the index selects the 33 most liquid compliant companies, so a non-member is simply not evaluated in this index. The names of the six symbols outside the index are in English as they are in our documented price data.", "في نصاب النقود المعاصرة: من جهات الإفتاء من يقدّم نصاب الذهب، ومنها من يقدّم الأنفع للفقراء (وهو غالبًا نصاب الفضة لأنه أقلّ قيمة) — اختر ما تتبعه جهتك الموثوقة؛ الحاسبة تعرض القولين ولا ترجّح فتوى.": "On the nisab of modern money: some fatwa bodies give precedence to the gold nisab, and some to what is more beneficial to the poor (usually the silver nisab because it is lower in value) — choose what your trusted body follows; the calculator shows both views and does not prefer a fatwa.", ". الأمثلة الرقمية افتراضية موسومة للتعليم فقط، ولا تعد بعائد ولا تمثل أداءً فعليًا. راجعته اللجنة الداخلية 2026-12-13 واعتماد المالك فوقها؛ والمشرف الشرعي الخارجي بوابة قبل أي بيع مدفوع.": ". The numerical examples are hypothetical, labelled for education only, do not promise a return and do not represent actual performance. Reviewed by the internal committee 2026-12-13 with the owner's approval above it; the external Shariah supervisor is a gate before any paid sale.", "، ثم تبيعه لك بثمن معلوم = التكلفة + ربح متفق عليه من البداية، تدفعه أقساطًا. الفرق الجوهري عن القرض الربوي: فيه أصل حقيقي انتقلت ملكيته ومخاطرته، والثمن ثابت لا يزيد بالتأخير.": ", then sells it to you at a known price = cost + profit agreed from the start, which you pay in instalments. The essential difference from a riba-based loan: there is a real asset whose ownership and risk have transferred, and the price is fixed and does not increase with delay.", "الزكاة ركن عظيم وبركة للمال. هذه الحاسبة تجمع أموالك الزكوية وتخصم ما عليها (بحسب اختيارك) وتقارن بالنصاب وتحسب ربع العشر — من أرقام تُدخلها أنت، وتعمل بالكامل على جهازك.": "Zakat is a great pillar and a blessing for wealth. This calculator totals your zakatable assets, deducts what is owed on them (according to your choice), compares with the nisab and calculates a quarter of a tenth — from numbers you enter yourself, and it works entirely on your device.", "لا توجد صفقات مضمونة الربح، والتداول قد يخسّر رأس المال. المحفظة الورقية محاكاة بلا مال حقيقي لقياس القواعد والسجل بشفافية، وأداؤها الماضي لا يضمن أي أداء مستقبلي.": "There are no guaranteed-profit trades, and trading may lose capital. The paper portfolio is a simulation with no real money to measure the rules and record transparently, and its past performance does not guarantee any future performance.", "أجب بصدق عمّا تفعله فعلًا لا عمّا تتمناه. درجته «درجة الوعي» وتُعرض بجانب «درجة الأرقام» منفصلة، مع متوسط مرجّح مقترح (70٪ أرقام + 30٪ وعي) إن حسبت الاثنتين.": "Answer honestly about what you actually do, not what you wish. Its score is the \"Awareness score\" and is shown beside the \"Numbers score\" separately, with a suggested weighted average (70% numbers + 30% awareness) if you calculate both.", "/* تطبيق الثيم المحفوظ قبل الرسم — الافتراضي «كحلي هجين» (اعتماد المالك 2026-12-11) والليلي الذهبي اختياري */(function(){try{var t=localStorage.getItem(": "/* Apply the saved theme before rendering — the default is \"Hybrid navy\" (owner approval 2026-12-11) and golden night is optional */(function(){try{var t=localStorage.getItem(\"", "أداة عربية تفحص الأسهم بمعيار AAOIFI 21 خطوة بخطوة، وتحسب تطهيرك وزكاتك، وتدرّبك بمحفظة ورقية سجلّها منشور بشفافية — بلا وعود ربح وبلا توصيات شخصية.": "An Arabic tool that screens stocks by the AAOIFI 21 standard step by step, calculates your purification and your zakat, and trains you with a paper portfolio whose record is published transparently — with no profit promises and no personal recommendations.", "افحص أي سهم بمعيار AAOIFI 21 بالأرقام وسبب ظاهر، احسب تطهيرك وزكاتك، وتدرّب بمحفظة ورقية بسجل منشور بشفافية. طبقة مجانية وقائمة انتظار.": "Screen any stock by the AAOIFI 21 standard by the numbers with a visible reason, calculate your purification and your zakat, and train with a paper portfolio with a transparently published record. Free tier and waitlist.", "سرّع التخلص من الالتزامات القائمة بأقساط إضافية كلما استطعت، ولا تُقدم على أي اقتراض ربوي جديد — كل قسط يختفي يحرّر دخلك ويرفع درجتك.": "Speed up clearing existing obligations with extra instalments whenever you can, and do not take on any new riba-based borrowing — every instalment that disappears frees your income and raises your score.", "الصيغة أ: نسبة الدخل غير المشروع × التوزيعات المستلمة. الصيغة ب (AAOIFI): (إجمالي الدخل المحرم للشركة ÷ إجمالي أسهمها) × أسهمك.": "Formula A: non-permissible income ratio × dividends received. Formula B (AAOIFI): (company's total haram income ÷ its total shares) × your shares.", "ابدأ/ارفع استثمارًا حلالًا منتظمًا (بعد فرزه شرعيًا والتحقق من ترخيصه) بدل ترك الفائض نقدًا يتآكل. الهدف الأولي 10% من الدخل يحتاج +": "Start/increase a regular halal investment (after screening it for Shariah compliance and verifying its licence) instead of leaving the surplus as cash eroding. The initial target of 10% of income needs +", "أحسنت، وصلت إلى الهدف الأولي 10% من الدخل أو تجاوزته. الهدف التالي 20% من الدخل يحتاج +": "Well done, you have reached or passed the initial target of 10% of income. The next target of 20% of income needs +", "شهريًا فوق استثمارك الحالي.": " per month above your current investment.", "شهريًا فوق استثمارك الحالي، مع استمرار الفرز الشرعي والتحقق من الترخيص.": " per month above your current investment, while keeping up Shariah screening and licence verification.", "في هذه المعاينة يُحفظ تسجيلك على جهازك فقط ولا يغادره. عند الإطلاق الرسمي ستُعلن سياسة الخصوصية كاملة قبل جمع أي بيانات.": "In this preview your registration is saved on your device only and does not leave it. At the official launch the full privacy policy will be announced before any data is collected.", "/* الافتراضي «كحلي هجين» والليلي الذهبي اختياري — نفس مفتاح حفظ التطبيق */(function(){try{var t=localStorage.getItem(": "/* The default is \"Hybrid navy\" and golden night is optional — same app save key */(function(){try{var t=localStorage.getItem(\"", "ارفع ادخارك: حوّل مبلغًا ثابتًا يوم نزول الدخل قبل أي مصروف («ادفع لنفسك أولًا»). الوصول إلى 20% من الدخل يحتاج +": "Raise your saving: transfer a fixed amount on the day income arrives before any expense (\"pay yourself first\"). Reaching 20% of income needs +", "/* طبقة العرض البصري v2 — تقرأ فقط من market-data.js و chart-data.js (بيانات حقيقية محفوظة) ولا تولّد أي سعر */": "/* Visual display layer v2 — reads only from market-data.js and chart-data.js (saved real data) and does not generate any price */", "الرسم تاريخي تعليمي من بيانات محفوظة — الحركة فيه حركةُ رسمٍ تدريجية عند التحميل فقط، وليست تحديث أسعار حيًا.": "The chart is historical and educational from saved data — the movement in it is only gradual chart movement on loading, not a live price update.", "عندك مال مدّخر ومش عارف تحركه إزاي من غير ربا ومن غير ما يضيع؟ دي خريطة تعليمية بسيطة لأشهر ثلاث صيغ شرعية —": "Do you have saved money and don't know how to move it without riba and without it being lost? This is a simple educational map of the three most famous Shariah formulas —", "/* مبدّل الوضع الليلي/النهاري — عرض بصري فقط: يحفظ الاختيار على الجهاز ويعيد رسم الرسوم بألوان الثيم */": "/* Night/day mode switcher — visual display only: saves the choice on the device and redraws the charts in theme colours */", "/* شريط تنقّل مدمج (قانون «التطبيق مش صفحة هبوط»): 4 وجهات أساسية + لوحة «المزيد» — بلا أي لفّ أفقي */": "/* Compact navigation bar (\"the app is not a landing page\" rule): 4 main destinations + a \"More\" panel — with no horizontal scrolling at all */", "احسب مبلغ تطهير أرباحك وزكاة مالك، وتدرّب بمحفظة ورقية بقواعد مخاطر صارمة قبل أن تخاطر بمالك الحقيقي.": "Calculate your profit purification amount and your wealth zakat, and train with a paper portfolio under strict risk rules before you risk your real money.", "محفظتنا الورقية تعمل بقواعد معلنة وسجلّها يظهر كما هو، فتقيس الأداة على أدائها الموثق لا على وعودها.": "Our paper portfolio works under announced rules and its record is shown as it is, so you measure the tool by its documented performance, not by its promises.", "/* v8 — لوحة قرار + بطاقة حكم موحدة (دراسة مرجعية عالمية 2026-12-10): أنماط عامة لا نسخ تصاميم */": "/* v8 — decision panel + unified verdict card (global reference study 2026-12-10): general patterns, not copied designs */", "قواعد الفرز وحدودها ومصادر الأرقام وتواريخها ظاهرة في كل حكم، وتستطيع إعادة الحساب بنفسك والتحقق.": "The screening rules, their limits, the sources of the numbers and their dates are visible in every verdict, and you can recalculate yourself and verify.", "فهم مشاعرك وإدارتها وفهم مشاعر الآخرين — وهو ما يحمي قراراتك المالية من الاندفاع والخوف والطمع.": "Understanding and managing your emotions and understanding others' emotions — which protects your financial decisions from impulsiveness, fear and greed.", "// درجة الاختيار: عائد معدّل بالمخاطرة = العائد − 1.2 × أقصى تراجع + مكافأة صغيرة لنسبة الفوز": "// Selection score: risk-adjusted return = return − 1.2 × maximum drawdown + a small bonus for win rate", "— بأمثلة رقمية افتراضية، وقائمة فحص تساعدك تختار شريكًا قويًا أمينًا قبل ما تحط جنيه واحد.": "— with hypothetical numerical examples, and a checklist that helps you choose a strong, trustworthy partner before you put in a single pound.", "الهيئة الشرعية للراجحي المالية — قائمة الشركات المتوافقة وغير المتوافقة، الربع الثالث 2026": "Al Rajhi Financial's Shariah Board — list of compliant and non-compliant companies, Q3 2026", "بعد ترشيح صلة بالعنوان موثّق في FIQ-REPORT.md) + لقطة أسعار كريبتو من Binance Public API.": "after documenting a title link in FIQ-REPORT.md) + a crypto price snapshot from Binance Public API.", "التطبيق) تُتحقق مرة واحدة عند أول فتح ناجح ثم تُرحَّل تلقائيًا دون فقدان بيانات الجهاز.": "the app) are verified once at the first successful opening and then migrated automatically without losing device data.", "انضم لقائمة الانتظار ليصلك خبر الطبقة المجانية أولًا، وجرّب الأداة بنفسك قبل أي التزام.": "Join the waitlist to receive news of the free tier first, and try the tool yourself before any commitment.", "محظور: الأداة لا تتعامل إلا بأسهم عادية — الهامش والمشتقات والبيع المكشوف محظورة كليًا": "Prohibited: the tool deals only in ordinary shares — margin, derivatives and short selling are completely prohibited", "وإزاحة Scrollspy العلوية تُخفَّض إلى 66px لأن التكدّس العلوي هناك هو الترويسة فقط. */": "and the Scrollspy top offset is reduced to 66px because the top stacking there is the header only. */", "/* بطاقة الحكم القابلة للتدقيق v18 — ختم مصدر/منهجية/بصمة/حداثة/مسافة حد/سبب اختلاف.": "/* Auditable verdict card v18 — source/methodology/fingerprint/freshness/threshold-distance/difference-reason stamp.", "نقد وذهب وفضة وعروض تجارة واستثمارات وديون، بنصاب وحول واضحين — تقدير مساعد لا فتوى.": "Cash, gold, silver, trade goods, investments and debts, with clear nisab and hawl — an assisting estimate, not a fatwa.", "/* ================= التشغيل الآلي الكامل A-to-Z (محاكاة ورقية) ================= */": "/* ================= Full automated operation A-to-Z (paper simulation) ================= */", "*             (ب) (إجمالي الدخل المحرم ÷ عدد الأسهم الكلي) × أسهم المالك  [AAOIFI]": "*             (B) (total haram income ÷ total number of shares) × owner's shares  [AAOIFI]", "/* قسم الذكاء المالي — حاسبة مؤشرات + اختبار وعي. يعمل محليًا بالكامل على الجهاز،": "/* Financial intelligence section — indicators calculator + awareness test. Works locally entirely on the device,", "أصل تكلفته 100,000 — ربح متفق عليه 8,000 — الثمن الإجمالي 108,000 على 12 قسطًا =": "An asset costing 100,000 — agreed profit 8,000 — total price 108,000 over 12 instalments =", ". لا يُخترع هنا أي عنوان: كل خبر بعنوانه ومصدره ورابطه الأصلي كما جاء من المصدر.": ". No headline is invented here: every news item with its headline, source and original link as it came from the source.", "*     معايير الصناديق هنا معايير داخلية للنسخة التجريبية معلنة في أسباب كل حكم —": "*     The fund criteria here are internal criteria for the trial version, announced in the reasons for each verdict —", "*     كيماويات...) — كلها تمر ببوابة الفرز الشرعي AAOIFI نفسها (screenCompany).": "*     chemicals...) — all pass through the same AAOIFI Shariah screening gate (screenCompany).", "/* قائمة الانتظار في المعاينة: حفظ محلي على الجهاز فقط — بلا أي إرسال خارجي */": "/* Waitlist in the preview: local saving on the device only — with no external sending at all */", "* البارامترات معلنة في params. لا هامش ولا مشتقات ولا بيع مكشوف في أي منها. */": "* The parameters are announced in params. No margin, derivatives or short selling in any of them. */", "مسافة الحد: لا نسب منشورة عندنا لهذا المصدر — غير قابلة للحساب، ولا رقم مخترع": "Threshold distance: we have no published ratios for this source — not calculable, and no invented number", "/* ===== v18 — بطاقة الحكم القابلة للتدقيق (اعتماد مالك 2026-12-20) ===== */": "/* ===== v18 — Auditable verdict card (owner approval 2026-12-20) ===== */", "التعبير الواضح كتابةً وحديثًا — يفتح أبواب التعلم والتفاوض وعرض أفكارك بثقة.": "Clear expression in writing and speech — opens doors to learning, negotiation and presenting your ideas with confidence.", "var shock = (rnd() + rnd() + rnd() - 1.5) / 1.5 * vol; // توزيع مثلثي تقريبي": "var shock = (rnd() + rnd() + rnd() - 1.5) / 1.5 * vol; // approximate triangular distribution", "}).catch(function(){ return true; }); /* فشل الترحيل لا يقفل على المالك */": "}).catch(function(){ return true; }); /* Migration failure does not lock out the owner */", "بالأرقام على حدود AAOIFI حيث تتوفر النسب. لا توصية بيع/شراء، وليس فتوى. */": "in numbers against AAOIFI limits where ratios are available. No buy/sell recommendation, and it is not a fatwa. */", "لا توجد رقابة/هيئة شرعية معلنة للصندوق — شرط أساسي لأي صندوق يُسوَّق كشرعي": "There is no announced Shariah supervision/board for the fund — an essential condition for any fund marketed as Shariah-compliant", "البصمة تجزئة قصيرة للمدخلات المنشورة في البطاقة نفسها (لا بيانات خام). */": "The fingerprint is a short hash of the inputs published in the card itself (no raw data). */", "*  - مدير المخاطر ................. يملك حق الفيتو على أي استراتيجية/صفقة": "*  - Risk manager ................. holds veto power over any strategy/trade", "وتعمل بمنهجيتنا الخاصة قيد الإعداد — لا علاقة تشغيلية ولا بيانات مشتركة.": "and works under our own methodology in preparation — no operational relationship and no shared data.", "*     1) المنهج المعلن: وجود رقابة/هيئة شرعية + التزام بفرز شرعي للأصول.": "*     1) The announced approach: existence of Shariah supervision/board + commitment to Shariah screening of assets.", "هل الصيغة راجعها عالم أو جهة شرعية موثوقة بعقدها الفعلي، لا باسمها فقط؟": "Was the formula reviewed by a scholar or a trusted Shariah body on its actual contract, not just its name?", "/* مقارنة لقطة جديدة بما رآه الجهاز: انقلاب = تغيّر تصنيف رمز متابَع */": "/* Comparing a new snapshot with what the device saw: a flip = a change in the classification of a tracked symbol */", "/* 4) التنفيذ الآلي في المحفظة الورقية — متابعة يومية بقواعد المخاطر */": "/* 4) Automated execution in the paper portfolio — daily follow-up under risk rules */", "شراء عند اختراق أعلى سعر في 20 يومًا، وبيع عند كسر أدنى سعر في 10 أيام": "Buy on a breakout above the highest price in 20 days, and sell on a break below the lowest price in 10 days", "*     بالاسم لا تُدخل إلا بمصدر موثق (نشرة الصندوق / رقابته الشرعية).": "*     by name are entered only with a documented source (fund prospectus / its Shariah supervision).", "/* ===== v19 — إتقان احترافي موحد: الأداة كلها + صفحة البيع ===== */": "/* ===== v19 — Unified professional refinement: the whole tool + sales page ===== */", "عند أول قوائم مالية جديدة للشركة، ومراجعتنا المخططة للقطة 2027-03-13": "at the company's first new financial statements, and our planned review of the 2027-03-13 snapshot", "/* الجداول على الجوال: بطاقات مكدّسة بعناوين — لا لفّ أفقي أبدًا */": "/* Tables on mobile: stacked cards with headings — never horizontal scrolling */", "maxPositionWeightPct: 0.20 // حد أقصى لوزن سهم واحد من قيمة المحفظة": "maxPositionWeightPct: 0.20 // maximum weight of a single stock out of portfolio value", "⚠️ هذه مقارنة تعليمية بين اجتهادات جهات مسماة بمنهجيات منشورة —": "⚠️ This is an educational comparison between the ijtihad of named bodies with published methodologies —", "* ب) (إجمالي الدخل المحرم للشركة ÷ إجمالي أسهمها) × أسهم المالك": "* B) (company's total haram income ÷ its total shares) × owner's shares", "أدخلت وزن فضة بلا سعر جرام — لم تُحتسب لها قيمة. ضع سعر اليوم.": "You entered a silver weight with no gram price — no value was counted for it. Enter today's price.", "* (ب) الصناديق الشرعية: فئة مستقلة بفرز خاص (screenFund) يفحص:": "* (B) Shariah funds: an independent category with special screening (screenFund) that checks:", "مركز المقاصد — دراسة القوائم المالية 2025 (منشورة 2026-10-22)": "Al-Maqasid Center — study of 2025 financial statements (published 2026-10-22)", "مؤشر فقط — أسهم مصر مستبعدة من الشريط لأن مصدرها قديم (2024)": "Index only — Egypt stocks are excluded from the ticker because their source is old (2024)", "فرز AAOIFI 21 من بيانات SEC EDGAR الرسمية (سنة مالية موحدة)": "AAOIFI 21 screening from official SEC EDGAR data (consolidated fiscal year)", "شراء عند هبوط RSI تحت 30 (تشبع بيعي)، وبيع عند صعوده فوق 55": "Buy when RSI falls below 30 (oversold), and sell when it rises above 55", "3) صندوق الطوارئ عندك يكفي كم شهرًا من مصروفاتك الضرورية؟": "3) Your emergency fund covers how many months of your essential expenses?", "طبقة مجانية عند الإطلاق لتقيس الأداة بنفسك قبل أي التزام.": "A free tier at launch so you can measure the tool yourself before any commitment.", "2026-12-13 (لقطة الفرز؛ إغلاق القيمة السوقية 2026-12-07)": "2026-12-13 (screening snapshot; market-cap close 2026-12-07)", "البورصة المصرية — مؤشر EGX33 Shariah، مراجعة سبتمبر 2026": "Egyptian Exchange — EGX33 Shariah Index, September 2026 review", "% دون آلية تطهير معلنة في المنهج — غير متوافق حتى تُعلن": "% with no announced purification mechanism in the methodology — non-compliant until announced", "؛ وللحالات الخاصة راجِع أهل العلم أو جهة إفتاء موثوقة.": "; and for special cases consult people of knowledge or a trusted fatwa body.", "/* النداء الختامي: تدرج غني من الكحلي إلى التركوازي */": "/* Closing call: rich gradient from navy to turquoise */", "مدخرات الطوارئ الحالية (إجمالي المبلغ المخصص للطوارئ)": "Current emergency savings (total amount set aside for emergencies)", "تحرّي تريدنج — فرز AAOIFI بالأرقام بالعربية": "Taharri Trading — AAOIFI screening by the numbers", "أداة التداول الشرعية — فرز AAOIFI بالأرقام بالعربية": "Taharri Trading — AAOIFI screening by the numbers", "⚠️ الرادار يعرض تغيّر التصنيف والمسافة عن الحد فقط —": "⚠️ The radar shows only classification change and distance from the threshold —", "عند تحديثك المدخلات أو صدور قوائم مالية جديدة للشركة": "when you update the inputs or new financial statements are issued for the company", "لديك مدخرات طوارئ (أدخل ضرورياتك لحساب الأشهر بدقة)": "You have emergency savings (enter your essentials to calculate the months accurately)", "الرقم السري لازم يكون أرقام بس، 4 أرقام على الأقل.": "The PIN must be digits only, at least 4 digits.", "/* ================= المؤشرات ================= */": "/* ================= Indicators ================= */", "1) لو وصلك مبلغ إضافي غير متوقع، أول تصرف غالبًا؟": "1) If you received an unexpected extra amount, what is usually your first action?", "البورصة تواصل الصعود بمنتصف تعاملات اليوم الإثنين": "The Exchange continues rising by mid-trading on Monday", "* أ) نسبة الدخل غير المشروع × التوزيعات المستلمة": "* A) non-permissible income ratio × dividends received", "؛ فإن تعذّر (لا اتصال أو تقييد من المصدر) تُعرض": "; if that is not possible (no connection or source restriction), it is shown", "· ليست بثًا حيًا (يُحاول جلب حي عند فتح القسم).": "· Not a live broadcast (a live fetch is attempted when opening the section).", "فتتأرجح النسبة مع سعر السهم، والمقاصد يقيس على": "so the ratio swings with the share price, and Al-Maqasid measures on", "2026-10-22 (نشر الدراسة؛ استيرادنا 2026-12-12)": "2026-10-22 (study publication; our import 2026-12-12)", "auto-engine: logic.js (TradingLogic) غير محمّل": "auto-engine: logic.js (TradingLogic) not loaded", "🇪🇬 مصر — رموزنا التسعة وفق مؤشر EGX33 Shariah": "🇪🇬 Egypt — our nine symbols according to the EGX33 Shariah Index", "عند صدور دراسة المقاصد التالية على قوائم 2026": "when Al-Maqasid's next study on 2026 financial statements is issued", "/* المزايا الست: أيقونة وحد بلون لكل بطاقة */": "/* The six features: an icon and a coloured border for each card */", "تقييم كل الاستراتيجيات (خاسرها ظاهر كما هو):": "Evaluation of all strategies (its loser shown as it is):", "/* v10 كحلي هجين — رأس كحلي في الفاتح فقط */": "/* v10 Hybrid navy — navy header in light mode only */", "بدء تشغيل آلي كامل في وضع المحاكاة الورقية —": "Starting full automated operation in paper simulation mode —", "أوزّعه: ادخار/استثمار، وسداد التزام إن وُجد": "I allocate it: saving/investing, and paying an obligation if one exists", "غير متاح — تعذّر الجلب ولا توجد لقطة محفوظة": "Unavailable — fetch failed and there is no saved snapshot", "/* أيقونات عناوين الأقسام — لون لكل قسم */": "/* Section title icons — a colour for each section */", "أسواقنا الثلاثة — بلقطة حقيقية واحدة موثقة": "Our three markets — with one documented real snapshot", "فحص الأسهم وحكمها المسبَّب بالنسب والحدود.": "Screening stocks and their reasoned verdict with ratios and limits.", "ابدأ بمعرفة حكم سهمك — مجانًا عند الإطلاق": "Start by knowing your stock's verdict — free at launch", "واجب، بلا مبلغ منشور لكل سهم في القائمة": "Obligatory, with no published amount per share in the list", "4) علاقتك بالاقتراض والتقسيط للكماليات؟": "4) Your relationship with borrowing and instalments for luxuries?", "التداول الورقي السعودي والمصري مفتوحان": "Saudi and Egyptian paper trading are open", "» — يُستبعد من التشغيل الآلي هذا اليوم": "\" — excluded from automated operation today", "مقارنة المنهجيات — لماذا يختلف الحكم؟": "Methodology comparison — why does the verdict differ?", "2) هل تعرف بدقة أين يذهب دخلك كل شهر؟": "2) Do you know exactly where your income goes each month?", ",                   // خنزير ومشتقاته": ",                   // pork and its derivatives", "أنتظر 48 ساعة وأقارن وأراجع ميزانيتي": "I wait 48 hours, compare and review my budget", "تم البيع الورقي ✓ (ربح/خسارة الصفقة:": "Paper sale done ✓ (trade profit/loss:", "/* تبويبات الأخبار وقائمة المزيد */": "/* News tabs and More list */", "؛ الحكم دائمًا منسوب لجهته وتاريخه.": "; the verdict is always attributed to its body and date.", "— أجب عن الثمانية كلها لتظهر درجتك.": "— Answer all eight for your score to appear.", "متابعة سجل المحفظة الورقية المنشور.": "Follow the published paper portfolio record.", "الخسارة فبنسبة حصص رأس المال حتمًا": "Loss is necessarily in proportion to capital shares", "بدأت المتابعة — الحكم عند البدء: «": "Follow-up started — verdict at start: \"", "» مفقود أو غير صالح — بيانات ناقصة": "\" missing or invalid — Incomplete data", "🗂️ سجل التغيّرات — مؤرخ ولا يُحذف": "🗂️ Change log — dated and never deleted", "سعر جرام الذهب اليوم (تُدخله أنت)": "Today's gold gram price (you enter it)", "بدأت محفظة ورقية برأس مال افتراضي": "Started a paper portfolio with virtual capital", "الودائع الربوية من القيمة السوقية": "riba-based deposits of market value", "تدريب بلا مال حقيقي وقواعد مخاطر": "Training with no real money and risk rules", "أيوفي والراجحي يقيسان الديون على": "AAOIFI and Al Rajhi measure debts on", "ديون لي على آخرين — مرجوة السداد": "Debts owed to me by others — expected to be repaid", "(تقدير — الزكاة = 2.5% × الصافي)": "(Estimate — Zakat = 2.5% × net)", "تجزئة السعودية التجريبية (وهمية)": "Saudi trial retail (fictitious)", "حاسبتا تطهير وزكاة مال مساعدتان": "Two assisting purification and wealth zakat calculators", "متوافق — بنك إسلامي بهيئة شرعية": "Compliant — Islamic bank with a Shariah board", "مراجعة نصف سنوية (فبراير/أغسطس)": "Semi-annual review (February/August)", "سبب اختلاف الحكم بين المنهجيات:": "Reason the verdict differs between methodologies:", "مشرف شرعي باسمه شرط قبل الإطلاق": "A named Shariah supervisor is a condition before launch", "بيانات أمريكا التجريبية (وهمية)": "US trial data (fictitious)", "الفرز الشرعي — معيار AAOIFI 21": "Shariah screening — AAOIFI 21 standard", "بطاقة الحكم — هكذا ترى النتيجة": "Verdict card — this is how you see the result", "موج السعودية التجريبية (وهمية)": "Saudi trial wave (fictitious)", "إجمالي أسهم الشركة (للصيغة ب)": "Total company shares (for Formula B)", "لو الربح 45,000 ← لكلٍّ منكما": "If profit is 45,000 ← for each of you", "8) هدفك المالي للسنة القادمة؟": "8) Your financial goal for next year?", "إجمالي المال الزكوي قبل الخصم": "Total zakatable wealth before deduction", "* فريق الخبراء كوحدات برمجية:": "* Expert team as software units:", "الاقتراض والاستثمارات بفوائد": "Borrowing and interest-bearing investments", "مثال توضيحي لبطاقة حكم الفرز": "Illustrative example of a screening verdict card", "شركة سديم التجريبية (وهمية)": "Sadeem trial company (fictitious)", "حاسبتا التطهير وزكاة المال.": "The two purification and wealth zakat calculators.", "الفرز هنا تطبيق آلي لقواعد": "Screening here is automated application of rules", "الإسكندرية للزيوت المعدنية": "Alexandria Mineral Oils", "بند ناقص — لا مسافة محسوبة": "Missing item — no calculated distance", "لقطة محفوظة — جُمعت بتاريخ": "Saved snapshot — collected on", "مصر الوطنية للصلب (عتاقة)": "Egypt National Steel (Ataqa)", "سنوية على القوائم المدققة": "Annual on audited financial statements", "قيمة المحفظة النهائية (من": "Final portfolio value (from", "عروض التجارة (بسعر البيع)": "Trade goods (at selling price)", "بيانات الصندوق غير مُدخلة": "Fund data not entered", "معاينة v20 — قبل الإطلاق": "Preview v20 — before launch", "الاتصالات السعودية (stc)": "Saudi Telecom (stc)", "عند كل قوائم مالية جديدة": "at every new financial statements", "ليس فتوى — ونقولها بوضوح": "Not a fatwa — and we say it clearly", "تقاطع المتوسطات المتحركة": "Moving average crossover", "قائمة ربع سنوية تقريبًا": "Roughly quarterly list", "أتركه في الحساب دون خطة": "I leave it in the account with no plan", "أمريكا — ناسداك/نيويورك": "America — Nasdaq/New York", ",                // خمر": ",                // alcohol", "— عيّنة غير كافية للحكم": "— insufficient sample for a verdict", "≤ ثلث إجمالي الموجودات": "≤ one-third of total assets", "احسب درجة ذكائي المالي": "Calculate my financial intelligence score", "أدخل دخلك الشهري أولًا": "Enter your monthly income first", "سجل ورقي منشور بشفافية": "Transparent published paper record", "خارج المؤشر — بلا حكم": "Outside the index — no verdict", "◈ الفرز الشرعي للأسهم": "◈ Shariah stock screening", "الفضة — الوزن بالجرام": "Silver — weight in grams", "الاستراتيجية المختارة": "Selected strategy", "/* الأسئلة الشائعة */": "/* Frequently asked questions */", "فرز AAOIFI بالأرقام": "AAOIFI screening by the numbers", "رصيد افتراضي غير كافٍ": "Insufficient virtual balance", "البنك الأهلي السعودي": "Saudi National Bank", "أنواع الذكاء باختصار": "Types of intelligence in brief", "نعم — حال عليه الحول": "Yes — a hawl has passed over it", "/* خطوات كيف تعمل */": "/* How it works steps */", "ما الأسواق المشمولة؟": "What markets are covered?", "— فيتو مدير المخاطر:": "— Risk manager veto:", "أعلى / أدنى 24 ساعة": "24-hour high / low", "ثلاثة أسباب رئيسية:": "Three main reasons:", "صفقات مغلقة / رابحة": "Closed / winning trades", "حد النسخة التجريبية": "Trial version limit", "التطهير السنوي/سهم": "Annual purification/share", "العملة (تسمية فقط)": "Currency (label only)", "احفظ وافتح التطبيق": "Save and open the app", "أقل من الحد الأدنى": "Less than the minimum", "حجم تداول 24 ساعة": "24-hour trading volume", "مستقلة عنه تمامًا": "completely independent of it", "مجموعة طلعت مصطفى": "Talaat Moustafa Group", "خصم الديون الحالة": "Deducting due debts", "ديون مرجوة السداد": "Debts expected to be repaid", "— تصنيف آلي مبدئي": "— preliminary automated classification", "كمية/سعر غير صالح": "Invalid quantity/price", "أكّد الرقم السري": "Confirm the PIN", "أسهمك (للصيغة ب)": "Your shares (for Formula B)", "مستشفى كليوباترا": "Cleopatra Hospital", "ألجأ إليه كثيرًا": "I resort to it often", "ممتاز — لا أقساط": "Excellent — no instalments", "⚠️ قرب الانقلاب:": "⚠️ Near a flip:", "5% ⇒ غير متوافق.": "5% ⇒ Non-compliant.", "%) — صفقات مغلقة": "%) — closed trades", "أرامكو السعودية": "Saudi Aramco", "⭐ قائمة متابعتك": "⭐ Your watchlist", "عند التذكّر فقط": "Only when I remember", "الكاش الافتراضي": "Virtual cash", "وقت سوق المؤشر:": "Index market time:", "الحد الأقصى 30%": "Maximum 30%", "*          نسبة": "*          ratio", "محفظتي الورقية": "My paper portfolio", "النشاط الأساسي": "Core activity", "— لا مبلغ رسمي": "— no official amount", "الإيراد المحرم": "Haram income", "احسب زكاة مالي": "Calculate my wealth zakat", "رموز في اللقطة": "Symbols in the snapshot", "نسبة الكماليات": "Luxury ratio", "ذكاء مالي شخصي": "Personal financial intelligence", ": إشارة شراء «": ": buy signal \"", "حاسبة التطهير": "Purification calculator", "الذكاء اللغوي": "Linguistic intelligence", "متوسط التكلفة": "Average cost", "درجة الأرقام:": "Numbers score:", "لقطة الرادار:": "Radar snapshot:", "% − 1.2×تراجع": "% − 1.2×drawdown", "الكريبتو هنا": "Crypto here", "مصرف الراجحي": "Al Rajhi Bank", "✦ زكاة المال": "✦ Wealth zakat", "قيمة المحفظة": "Portfolio value", "مصدر الشريط:": "Ticker source:", "إيثيريوم ETH": "Ethereum ETH", "أكثر ما يهمك": "What matters most to you", "✗ تجاوز الحد": "✗ Exceeded the limit", "مالك الحلال": "Your halal money", "منصة عالمية": "Global platform", "جارٍ الجلب…": "Fetching…", "مكوّن EGX33": "EGX33 constituent", "جهة التمويل": "Financing body", "بيتكوين BTC": "Bitcoin BTC", "طهّر وتدرّب": "Purify and train", "عدد الصفقات": "Number of trades", "اسم الشركة": "Company name", "إم إم جروب": "MM Group", "جلبًا حيًا": "a live fetch", "595 جم فضة": "595 g silver", "تجاوز الحد": "Exceeded the limit", "فتح الأداة": "Open the tool", "» — الحكم:": "\" — verdict:", ": أُغلقت «": ": closed \"", "0.39 ريال": "0.39 riyals", "0.04 ريال": "0.04 riyals", "مدينة مصر": "Madinet Masr", "مؤشر تاسي": "TASI index", "كيف تعمل؟": "How does it work?", "مصر (EGX)": "Egypt (EGX)", "بيع ورقي": "Paper sell", "السعودية": "Saudi Arabia", "تجاوز بـ": "Exceeded by", "تنبيهات:": "Alerts:", "كيف تعمل": "How it works", "%، صفقات": "%, trades", "التصنيف": "Classification", "الدورية": "Frequency", "— تبقّى": "— remaining", ") — آخر": ") — last", "شهريًا.": "monthly.", "القاهرة": "Cairo", "جني ربح": "Take profit", "العملة": "Currency", "الشركة": "Company", "البنوك": "Banks", "القيمة": "Value", "لا أحد": "No one", "ارتفاع": "Rise", "إيجابي": "Positive", "النظام": "System", "سندات": "Bonds", "جهينة": "Juhayna", "من حد": "from threshold", "الحكم": "Verdict", "السبب": "Reason", "الذهب": "Gold", "مكاسب": "Gains", "خسائر": "Losses", "يوم —": "day —", "تجزئة": "Retail", "مباح": "Permissible", "نقية": "Pure", "نقطة": "point", "جم ×": "g ×", "ساعة": "hour", "صنّف": "Classify", "وهو": "and it is", "جيد": "Good", "عند": "at", "٢)": "2)", "ش": "Sh", "؛": ";", "المصدر الأساس: مركز المقاصد — دراسة القوائم المالية 2025 (إشراف د. محمد بن سعود العصيمي)، منشورة 22 أكتوبر 2026. الدراسة شملت 382 شركة وصندوقًا: 286 نقية، 80 مختلطة، 15 غير متوافقة، وأرامكو بقسم «شركات القطاع العام» (فقرة 18 من المنهجية)، والبنوك خارج الدراسة. التطهير مبلغ سنوي لكل سهم بالريال كما نشرته الدراسة. ومصدر ثانٍ باعتماد المالك 2026-12-13: قائمة الهيئة الشرعية للراجحي المالية للربع الثالث 2026 لحكم مصرف الراجحي وتأييد أرامكو.": "Primary source: Al-Maqasid Center — Financial Statements Study 2025 (supervised by Dr. Mohammed bin Saud Al-Osaimi), published 22 October 2026. The study covered 382 companies and funds: 286 Pure, 80 Mixed, 15 Non-compliant, and Aramco in the “Public Sector Companies” section (paragraph 18 of the methodology), with banks outside the study. Purification is an annual amount per share in riyals as published by the study. A second source, approved by the owner on 2026-12-13: the Shariah Board list of Al Rajhi Capital for Q3 2026 for the ruling on Al Rajhi Bank and confirmation of Aramco.", "معدل الادخار = الادخار ÷ الدخل · نسبة الاستثمار = الاستثمار ÷ الدخل · عبء الدين = الأقساط الشهرية ÷ الدخل · أشهر الطوارئ = مدخرات الطوارئ ÷ المصروفات الضرورية · نسبة الكماليات = الكماليات ÷ الدخل. والدرجة المركبة (0–100) = ادخار 25٪ + استثمار 20٪ + طوارئ 20٪ + عبء دين 20٪ (عكسيًا) + كماليات 15٪ (عكسيًا)، وكل مؤشر يُقاس حتى هدفه: ادخار 30٪، استثمار 20٪، طوارئ 6 أشهر، وعبء دين وكماليات أقلّ فأفضل.": "Savings rate = Savings ÷ Income · Investment ratio = Investment ÷ Income · Debt burden = Monthly installments ÷ Income · Emergency months = Emergency savings ÷ Essential expenses · Luxuries ratio = Luxuries ÷ Income. The composite score (0–100) = Savings 25% + Investment 20% + Emergency 20% + Debt burden 20% (inversely) + Luxuries 15% (inversely), and each indicator is measured up to its target: Savings 30%, Investment 20%, Emergency 6 months, and lower debt burden and luxuries are better.", "وسم الأثر بجانب كل خبر «تصنيف آلي مبدئي» تمنحه خوارزمية كلمات مفتاحية بسيطة (كلمات صعود/هبوط في العنوان) — ليس تحليلًا بشريًا ولا توصية، وقد يخطئ في العناوين المركّبة. أخبار الكريبتو هنا للمتابعة فقط كما هو موضح في بطاقة سوق الكريبتو: مراقبة بلا تداول.": "The impact tag next to each news item, “Preliminary automated classification”, is assigned by a simple keyword algorithm (up/down words in the headline) — it is not human analysis or a recommendation, and it may err on compound headlines. Crypto news here is for monitoring only, as explained in the crypto market card: monitoring without trading.", "لقطة فرز محفوظة في التطبيق — تُقارن بما رآه جهازك في اللقطة السابقة. نسب أمريكا من SEC EDGAR (الودائع وكيل علوي متحفظ: نقدية + استثمارات قصيرة الأجل). السعودية ومصر تصنيفات منسوبة لمصادرها بلا نسب منشورة عندنا، فلا إنذار رقمي لهما.": "A screening snapshot saved in the app — compared with what your device saw in the previous snapshot. US ratios are from SEC EDGAR (deposits are a conservative upper-bound proxy: cash + short-term investments). Saudi Arabia and Egypt are classifications attributed to their sources, with no ratios published by us, so there is no numeric alert for them.", "مال افتراضي بالكامل. قواعد مخاطر مفعّلة افتراضيًا: وقف خسارة 5% لكل صفقة، حد خسارة يومي 2% يوقف فتح صفقات جديدة، حد أقصى لوزن السهم الواحد 20%. الهامش والمشتقات والبيع المكشوف محظورة داخل الأداة.": "Entirely virtual money. Risk rules enabled by default: a 5% Stop-loss per trade, a 2% daily loss limit that stops opening new trades, and a maximum weight of 20% for a single stock. Margin, derivatives and short selling are prohibited inside the tool.", "تحذير: إعادة تعيين القفل هتمسح نهائيًا بيانات التطبيق المحفوظة على الجهاز ده — الرقم السري وأي محفظة ورقية وبيانات تجريبية — ومفيش أي استرجاع لها، وبعدها هتعيّن رقم سري جديد. متأكد؟": "Warning: resetting the lock will permanently erase the app data saved on this device — the PIN, any Paper portfolio and demo data — with no recovery at all, after which you will set a new PIN. Are you sure?", "صادرة لنا ولا اعتمادًا شرعيًا نهائيًا للمنتج. الاعتماد الشرعي النهائي بمشرف شرعي حقيقي شرط قبل أي إطلاق تجاري. البيانات والأسعار تُدخل يدويًا — لا توجد بيانات حية في هذه النسخة.": "issued to us, nor final Shariah approval of the product. Final Shariah approval by a real Shariah supervisor is a condition before any commercial launch. Data and prices are entered manually — there is no live data in this version.", "الفرز الآلي وفق معيار AAOIFI 21 ليس فتوى، والتداول الورقي محاكاة بلا مال حقيقي ولا وعد بربح ولا توصيات استثمارية. لا توجد صفقات مضمونة الربح، والتداول قد يخسّر رأس المال.": "Automated screening under AAOIFI Standard 21 is not a fatwa, and paper trading is a simulation with no real money, no promise of profit and no investment recommendations. There are no guaranteed-profit trades, and trading can lose capital.", "المصدر والتاريخ كما في الجدول أعلاه: البورصة المصرية — EGX33 Shariah، مراجعة سبتمبر 2026 سارية من 1 سبتمبر 2026. بنك فيصل بورقتين: FAIT بالجنيه وFAITA بالدولار.": "Source and date as in the table above: The Egyptian Exchange — EGX33 Shariah, September 2026 review effective from 1 September 2026. Faisal Bank has two securities: FAIT in pounds and FAITA in dollars.", "السهم الواحد قد يكون «متوافقًا» عند جهة و«مختلطًا» عند أخرى، لأن كل جهة تقيس بنسب وحدود ومقام مختلف. هنا المنهجيات الأربع التي تعتمدها الأداة جنبًا إلى جنب —": "The same stock may be “compliant” with one body and “Mixed” with another, because each body measures with different ratios, limits and denominators. Here are the four methodologies the tool relies on, side by side —", "أبدًا. الأداة معلومة وحساب وتدريب ورقي فقط: لا إدارة أموال، لا تنفيذ للغير، لا ربط بحساب وساطة، ولا توصيات استثمارية شخصية. قرار الشراء والبيع قرارك وحدك.": "Never. The tool is information, calculation and paper training only: no money management, no execution for others, no link to a brokerage account, and no personal investment recommendations. The buy and sell decision is yours alone.", "اكتب رقمك السري عشان تفتح أداة التداول الشرعية. لو نسيته، إعادة التعيين بتمسح بيانات التطبيق على الجهاز ده (ومنها أي محفظة ورقية) ومفيش استرجاع لها.": "Enter your PIN to open the Shariah trading tool. If you forgot it, resetting erases the app data on this device (including any Paper portfolio) with no recovery.", "المقام إجمالي الموجودات لا القيمة السوقية، والبنوك خارج الدراسة أصلًا؛ فالحكم قد يختلف عن فرز AAOIFI على القيمة السوقية وعن هيئات البنوك نفسها.": "The denominator is total assets, not market capitalization, and banks are outside the study in the first place; so the ruling may differ from AAOIFI screening on market capitalization and from the banks' own boards.", "بيانات منهج الصندوق أو نسبة نقاء أصوله ناقصة/غير صالحة — بيانات ناقصة (الصناديق الحقيقية لا تُدخل إلا بنشرة موثقة ورقابة شرعية معلنة)": "Fund methodology data or its asset purity ratio is missing/invalid — Incomplete data (real funds are only entered with a documented prospectus and declared Shariah supervision)", "Yahoo Finance Chart API (غير رسمي — بحث/محاكاة ورقية فقط)؛ أسهم مصر مستبعدة من الشريط لأن مصدرها قديم (2024) — مؤشر EGX30 فقط": "Yahoo Finance Chart API (unofficial — research/paper simulation only); Egyptian stocks are excluded from the ticker because their source is old (2024) — EGX30 index only", "المشتقات قائمة على الغرر والميسر غالبًا ولا تتضمن تملّكًا حقيقيًا للأصل — محظورة شرعيًا في منهج هذه الأداة ومحظورة محركيًا": "Derivatives are generally based on gharar (excessive uncertainty) and maysir (gambling) and do not involve real ownership of the asset — prohibited under Shariah in this tool's methodology and blocked in the engine", "⚠️ لا توجد صفقات مضمونة الربح — التداول قد يخسّر رأس المال — هذه الأداة تعليمية/فرز ومحاكاة، ولا تقدم توصيات استثمارية.": "⚠️ There are no guaranteed-profit trades — trading can lose capital — this tool is for education/screening and simulation, and does not provide investment recommendations.", "أدخل بيانات الشركة أو اخترها من القوائم، فيمرّ نشاطها ونسبها المالية على قواعد المعيار الشرعي 21 لأيوفي واحدةً تلو الأخرى.": "Enter the company data or choose it from the lists, and its activity and financial ratios will pass through the rules of AAOIFI Shariah Standard 21 one by one.", "الفرز الآلي وفق معيار AAOIFI 21 ليس فتوى، والتداول الورقي محاكاة بلا مال حقيقي ولا وعد بربح ولا توصيات استثمارية.": "Automated screening under AAOIFI Standard 21 is not a fatwa, and paper trading is a simulation with no real money, no promise of profit and no investment recommendations.", "/* أيقونات الوجهات: لا تظهر إلا في الشريط السفلي على الجوال (≤720px) — الشريط العلوي الواسع يبقى نصيًا كما هو */": "/* Destination icons: shown only in the bottom bar on mobile (≤720px) — the wide top bar stays text-only as it is */", "، ولا توصية بيع أو شراء. إعادة نشر القوائم تجاريًا بإذن مكتوب من جهاتها (المقاصد/البورصة المصرية) قبل أي بيع.": ", and no buy or sell recommendation. Commercial republication of the lists requires written permission from their bodies (Al-Maqasid/The Egyptian Exchange) before any sale.", "المقام القيمة السوقية التي أدخلتها؛ جهات تقيس على الموجودات أو متوسط قيمة سوقية أو بحد 33٪ قد تختلف نتيجتها.": "The denominator is the market capitalization you entered; bodies that measure against assets or average market capitalization, or with a 33% limit, may reach a different result.", "حكم مسبَّب بالنسب والحدود والمصادر والتواريخ — تعرف لماذا اجتاز السهم أو سقط، لا مجرد لون أخضر أو أحمر.": "A reasoned ruling with ratios, limits, sources and dates — you know why the stock passed or failed, not just a green or red color.", "اسأل قبل التوقيع: هل امتلكت الجهة الأصل فعلًا قبل بيعه لي؟ وهل الثمن الإجمالي مكتوب ثابتًا من أول يوم؟": "Ask before signing: did the entity actually own the asset before selling it to me? And is the total price written as fixed from day one?", "نشاط الشركة أولًا، ثم الديون والودائع والدخل غير المشروع بحدودها الشرعية، وحكم مسبَّب لكل سهم وصندوق.": "Company activity first, then debts, deposits and impermissible income with their Shariah limits, and a reasoned ruling for every stock and fund.", "/* شريط تنقّل سفلي ثابت على الجوال (≤720px): عنصر .tabs نفسه يُعاد تموضعه أسفل الشاشة ويثبت (fixed)": "/* Fixed bottom navigation bar on mobile (≤720px): the .tabs element itself is repositioned at the bottom of the screen and fixed (fixed)", "سجّل اهتمامك ليصلك خبر الإطلاق أولًا. التسجيل في هذه المعاينة محلي على جهازك فقط ولا يُرسل لأي جهة.": "Register your interest to be the first to hear about the launch. Registration in this preview is local to your device only and is not sent to any party.", "/* سوق الكريبتو (مراقبة فقط) + أخبار السوق — جلب حي من متصفح المستخدم مع رجوع صادق للقطة محفوظة.": "/* Crypto market (monitoring only) + market news — live fetching from the user's browser with an honest fallback to a saved snapshot.", "⚠️ شرح تعليمي مبسط لصيغ مشهورة في فقه المعاملات — التفاصيل والشروط تختلف بحسب العقد والجهة، و": "⚠️ A simplified educational explanation of well-known contract forms in the fiqh of transactions — details and conditions differ by contract and entity, and", "— حافظ على العادات، واجعل الزكاة والصدقة بندًا ثابتًا محسوبًا في خطتك فهما بركة المال ونماؤه.": "— keep up the habits, and make Zakat and charity a fixed, calculated item in your plan, for they are the blessing and growth of wealth.", "/* المحفظة الورقية في ذاكرة الصفحة فقط — تحذير قبل فقدانها بإغلاق التبويب (لا تخزين دائم) */": "/* The Paper portfolio is in page memory only — a warning before losing it by closing the tab (no permanent storage) */", "مبلغ التطهير المستحق عن توزيعاتك وأرباحك بالصيغتين المعروفتين، بخطوات ظاهرة لا صندوق أسود.": "The Purification amount due on your dividends and profits under the two well-known formulas, with visible steps, not a black box.", "بند ناقص: لا حكم أصلًا حتى يكتمل البند الغائب من مصدره الرسمي، فلا يُقارن بحكم جهة أخرى.": "Missing item: no ruling at all until the missing item is completed from its official source, so it is not compared with another body's ruling.", "هذه لقطة بتاريخ جمعها — ليست بثًا حيًا؛ التطبيق يحاول جلبًا حيًا عند فتح قسم الأخبار. */": "This is a snapshot dated at its collection — not a live feed; the app attempts a live fetch when the news section is opened. */", "السندات قروض بفائدة ربوية — خارج نطاق الأسهم العادية في AAOIFI 21 ومحظورة في هذه الأداة": "Bonds are interest-bearing riba loans — outside the scope of ordinary shares in AAOIFI 21 and prohibited in this tool", "مصدرنا الثاني للسعودية: قائمة الربع الثالث 2026 على صفحتها الرسمية، قُرئت 2026-12-13.": "Our second source for Saudi Arabia: the Q3 2026 list on its official page, read on 2026-12-13.", "ولا يُحفظ إلا بصمة PBKDF2-SHA256 (150 ألف جولة + ملح عشوائي لكل جهاز) في localStorage": "and only a PBKDF2-SHA256 fingerprint is stored (150 thousand rounds + a random salt per device) in localStorage", "/* ============ مرشحو الصناديق الشرعية (وهميون بالكامل — بيانات تجريبية) ============": "/* ============ Shariah fund candidates (entirely fictitious — demo data) ============", "درجة لصحتك المالية من أرقامك أنت: ادخار واستثمار وطوارئ وديون، بتوصيات مرتبة بالأثر.": "A score for your financial health from your own numbers: savings, investment, emergency fund and debts, with recommendations ranked by impact.", "لو الخسارة 20,000 بلا تقصير منه ← رأس مالك يصير 180,000، وهو لا يأخذ شيئًا عن جهده.": "If the loss is 20,000 with no negligence on his part → your capital becomes 180,000, and he takes nothing for his effort.", "تابع أسهمًا من أكواننا المصنفة في الأسواق الثلاثة، فينبهك الرادار داخل التطبيق إذا": "Follow stocks from our classified universes in the three markets, and the in-app radar will alert you if", "* يعمل فوق logic.js وauto-engine.js دون تعديلهما. محاكاة ورقية فقط — لا مال حقيقي.": "* Runs on top of logic.js and auto-engine.js without modifying them. Paper simulation only — no real money.", ". ومن صورها المشاركة المتناقصة: تشتري حصة الشريك تدريجيًا حتى تملك الأصل كاملًا.": ". One of its forms is diminishing musharakah: you gradually buy the partner's share until you own the asset in full.", "/* البصمة القديمة — للتحقق والترحيل فقط، لا تُنشأ بها بصمات جديدة في سياق آمن */": "/* The old fingerprint — for verification and migration only; no new fingerprints are created with it in a secure context */", "*     وليست فتوى. بيانات الصناديق أدناه تجريبية وهمية بالكامل؛ الصناديق الحقيقية": "*     and is not a fatwa. The fund data below is entirely fictitious demo data; real funds", "/* بيانات شموع حقيقية: آخر 120 جلسة من data_real/series_long/AAPL.csv كما هي */": "/* Real candlestick data: the last 120 sessions from data_real/series_long/AAPL.csv as they are */", "* تنبيه: تطبيق آلي لقواعد موثقة — ليس فتوى ولا اعتمادًا شرعيًا نهائيًا للمنتج.": "* Note: automated application of documented rules — it is not a fatwa nor final Shariah approval of the product.", ". هذه نتيجة محاكاة على بيانات اصطناعية، وليست وعدًا ولا توقعًا لأي أداء حقيقي.": ". This is a simulation result on synthetic data, and is neither a promise nor a forecast of any real performance.", "وضع Demo مفعّل — عُبّئت أول شركة وهمية («أفق التجريبية»)، اضغط «افرز الشركة».": "Demo mode is on — the first fictitious company (“Demo Ufuq”) has been filled in; press “Screen the company”.", "لا وساطة شراكات، ولا إدارة مال، ولا توصية استثمارية، ولا جمع أموال، ولا فتوى": "No partnership brokerage, no money management, no investment recommendation, no fundraising, and no fatwa", ").innerHTML = html + html; /* نسخة ثانية للالتفاف السلس فقط — نفس الأرقام */": ").innerHTML = html + html; /* a second copy for smooth wrapping only — the same numbers */", "/* ===== بطاقة الحكم v19: ختم مميز، أقرب حد بلمحة، مسافة حد بأشرطة ===== */": "/* ===== Ruling card v19: distinctive stamp, nearest limit at a glance, limit distance with bars ===== */", "* FND-EQTSH: صندوق أسهم شرعي بمنهج معلن ونسبة غير متوافقة 2% مع تطهير معلن.": "* FND-EQTSH: a Shariah equity fund with a declared methodology and a 2% Non-compliant ratio with declared Purification.", "تم تسجيل اهتمامك على هذا الجهاز ✓ — شكرًا لثقتك، وسنعلن الإطلاق هنا أولًا.": "Your interest has been registered on this device ✓ — thank you for your trust; we will announce the launch here first.", "// تحديث أسعار المراكز المفتوحة أولًا (يرصد حد الخسارة اليومي داخل المحرك)": "// Update open position prices first (monitors the daily loss limit inside the engine)", "/* تنقّل مدمج — 4 وجهات أساسية + لوحة «المزيد» (عرض فقط، لا يمس أي منطق):": "/* Compact navigation — 4 main destinations + a “More” panel (display only, does not touch any logic):", "/* توليد سلسلة أسعار اصطناعية. النمط: trend | sine | breakout | choppy */": "/* Generate a synthetic price series. Pattern: trend | sine | breakout | choppy */", "الأداة نفسها تعمل Automatic من A إلى Z داخل المحاكاة فقط: توليد مرشحين ←": "The tool itself works Automatic from A to Z inside the simulation only: generating candidates ←", "*  - بوابة الفرز الشرعي AAOIFI .... لا مرشح يمر دون اجتياز screenCompany": "*  - AAOIFI Shariah screening gate .... no candidate passes without passing screenCompany", "/* PWA: تسجيل Service Worker — تعبئة فقط، لا يغيّر أي منطق في الأداة */": "/* PWA: Service Worker registration — filling only; it does not change any logic in the tool */", "* الأسعار هنا اصطناعية مولّدة محليًا ببذرة ثابتة — ليست أسعارًا حقيقية.": "* Prices here are synthetic, generated locally with a fixed seed — not real prices.", "/* ===== v12 — جداول القوائم المرجعية (استيراد السعودية ومصر) ===== */": "/* ===== v12 — Reference list tables (Saudi Arabia and Egypt import) ===== */", "ما خبرته الموثقة في نفس النشاط؟ اطلب مراجع شركاء سابقين وكلّمهم بنفسك.": "What is his documented experience in the same activity? Ask for references from previous partners and speak to them yourself.", "محظور محركيًا: لا هامش ولا مشتقات ولا بيع مكشوف — أسهم عادية فورية فقط": "Blocked in the engine: no margin, no derivatives and no short selling — spot ordinary shares only", "مشروع 300,000 — أنت 200,000 وشريكك 100,000، والربح مناصفة باتفاقكما.": "A 300,000 project — you 200,000 and your partner 100,000, with profit split equally by your agreement.", "* بنفس صيغة CANDIDATES في auto-engine.js. SA-PREFX سهم ممتاز تجريبي:": "* In the same CANDIDATES format in auto-engine.js. SA-PREFX is a demo preferred share:", "/* ===== v15 — رادار انقلاب الحكم (اعتماد مالك 2026-12-13) ===== */": "/* ===== v15 — Ruling-flip radar (owner approval 2026-12-13) ===== */", "🇸🇦 السعودية — رموزنا العشرة وفق دراسة مركز المقاصد ومصدر ثانٍ موثق": "🇸🇦 Saudi Arabia — our ten symbols according to the Al-Maqasid Center study and a documented second source", "* القيم الافتراضية أدناه إعدادات أداة قابلة للتعديل من المستخدم،": "* The default values below are tool settings adjustable by the user,", "maxDailyLossPct: 0.02,    // حد خسارة يومي يوقف فتح صفقات جديدة": "maxDailyLossPct: 0.02,    // daily loss limit that stops opening new trades", "/* ===== رادار انقلاب الحكم v15 — اعتماد مالك 2026-12-13 =====": "/* ===== Ruling-flip radar v15 — owner approval 2026-12-13 =====", "شراء عند تقاطع المتوسط القصير فوق الطويل، وبيع عند تقاطعه تحته": "Buy when the short average crosses above the long one, and sell when it crosses below it", "أدخلت وزن ذهب بلا سعر جرام — لم تُحتسب له قيمة. ضع سعر اليوم.": "You entered a gold weight with no price per gram — no value was calculated for it. Enter today's price.", "رأس مال 200,000، واتفاق على قسمة الربح 60٪ لك و40٪ للمضارب.": "Capital of 200,000, and an agreement to split profit 60% to you and 40% to the mudarib.", "), فلا زكاة واجبة عليه بهذه الأرقام. والصدقة خير في كل حال.": "), so no Zakat is due on it with these numbers. And charity is good in every case.", "*  - خبير إدارة المحفظة ........... حجم الصفقة ضمن حد الوزن": "*  - Portfolio management expert ........... trade size within the weight limit", "رقابة/هيئة شرعية معلنة ✓ (بحسب البيانات التجريبية المدخلة)": "Declared Shariah supervision/board ✓ (according to the demo data entered)", "// تقييم استراتيجية بعد اختبارها: أهلية أو فيتو بسبب رقمي": "// Evaluate a strategy after testing it: eligibility or a veto for a numeric reason", "الهيئة الشرعية للراجحي المالية — قائمة الربع الثالث 2026": "Al Rajhi Capital Shariah Board — Q3 2026 list", "/* مبدّل الوضع الليلي/النهاري — نفس مفتاح حفظ التطبيق */": "/* Dark/light mode toggle — the same app save key */", "التداول موقوف اليوم بحد الخسارة اليومي — لا صفقات جديدة": "Trading is halted today by the daily loss limit — no new trades", "بصمة المدخلات — تتغير إن تغير أي مدخل منشور في البطاقة": "Input fingerprint — changes if any input published in the card changes", "مرفوض: لا يمكن بيع أكثر مما تملك — البيع المكشوف محظور": "Rejected: you cannot sell more than you own — short selling is prohibited", "AAOIFI 21 — فرزنا الآلي، سنة مالية موحدة من SEC EDGAR": "AAOIFI 21 — our automated screening, a unified financial year from SEC EDGAR", "* FND-IDXSH: صندوق مؤشرات شرعي بمنهج معلن ونقاء كامل.": "* FND-IDXSH: a Shariah index fund with a declared methodology and full purity.", "نقي / مختلط قابل للتطهير / غير متوافق / بيانات ناقصة": "Pure / Mixed and purifiable / Non-compliant / Incomplete data", "% ضمن الحد، مع آلية تطهير معلنة — مختلط قابل للتطهير": "% within the limit, with a declared Purification mechanism — Mixed and purifiable", "النتيجة: بلغ مالك النصاب، لكن لم يحل عليه الحول بعد": "Result: your wealth has reached the nisab, but a full lunar year has not yet passed over it", "/* الطبقة المجانية وقائمة الانتظار: صبغات ناعمة */": "/* Free tier and waitlist: soft tints */", "مراقبة أسعار وأخبار فقط — بلا أي تداول ولو ورقيًا": "Price and news monitoring only — with no trading at all, not even on paper", "سهم متابَع بين لقطة فرز وأخرى، ويحذّرك مبكرًا عند": "a followed stock between one screening snapshot and another, and warns you early when", "2026-09-01 (سريان المراجعة؛ استيرادنا 2026-12-12)": "2026-09-01 (review effective date; our import 2026-12-12)", "(لا صفقة دون اجتيازها) ← محللو الأسواق الثلاثة ←": "(no trade without passing it) ← the three market analysts ←", "صندوق بلا رقابة تجريبي (وهمي — للاستبعاد الموثق)": "Demo fund with no supervision (fictitious — for documented exclusion)", "stopLossPct: 0.05,        // وقف خسارة لكل صفقة": "stopLossPct: 0.05,        // Stop-loss per trade", "اختبار الوعي المالي السريع (اختياري — 8 أسئلة)": "Quick financial awareness test (optional — 8 questions)", "المتوسط المرجّح المقترح (70% أرقام + 30% وعي):": "Suggested weighted average (70% numbers + 30% awareness):", "0) { // إغلاق قسري بنهاية السلسلة بسعر الإغلاق": "0) { // forced close at the end of the series at the closing price", "عضوية مؤشر: مكوّن EGX33 / خارج المؤشر بلا حكم": "Index membership: EGX33 constituent / outside the index with no ruling", "مدخلاتك اليدوية في هذه الجلسة (لا مصدر خارجي)": "Your manual inputs in this session (no external source)", "/* الزمردي لون الحكم الشرعي داخل البطاقات */": "/* Emerald is the Shariah ruling color inside the cards */", "/* بلاطات القرار الأربع — كل واحدة بلونها */": "/* The four decision tiles — each in its own color */", "توصيات عملية مرتبة بالأثر (أعلى فجوة أولًا):": "Practical recommendations ranked by impact (largest gap first):", "فرز شرعي بالعربية — بالأرقام وسببًا ظاهرًا": "Shariah screening in Arabic — by the numbers with a visible reason", "/* بطل الشاشة الأولى: توهجات لونية ناعمة */": "/* First-screen hero: soft color glows */", "أتجنّبه، وإن وُجد التزام قائم أسدّده مبكرًا": "I avoid it, and if there is an existing obligation I settle it early", "/* عناوين الأقسام: خط متدرج أسفل العنوان */": "/* Section headings: a gradient line under the heading */", "وحدة مراقبة الكريبتو (Binance) — قراءة فقط": "Crypto monitoring unit (Binance) — read-only", "المشتقات (عقود مستقبلية/خيارات/فروقات CFD)": "Derivatives (futures/options/CFDs)", "مسافة الحد: بنود ناقصة — لا مسافة محسوبة": "Limit distance: missing items — no calculated distance", "* حاسبة التطهير — صيغتا الدراسة الموثقة:": "* Purification calculator — the two documented study formulas:", "عند صدور قائمة الهيئة للربع الرابع 2026": "When the board's Q4 2026 list is issued", "الذكاء المالي وأخبار الأسواق بمصادرها.": "Financial intelligence and market news with their sources.", "» بنهاية فترة المحاكاة — نتيجة الصفقة:": "” at the end of the simulation period — trade result:", "خارج الدراسة — تُترك لهيئاتها الشرعية": "Outside the study — left to their own Shariah boards", "لا تجلب أي سعر بنفسها ولا تخترع سعرًا": "It does not fetch any price itself and does not invent a price", "مرفوض بقاعدة التنويع: وزن السهم سيصبح": "Rejected by the diversification rule: the stock weight would become", "نصاب الفضة — 595 جرامًا × سعر الجرام": "Silver nisab — 595 grams × price per gram", "بيانات عرض تجريبي — ليست شركة حقيقية": "Demo display data — not a real company", "نسبة الدخل غير المشروع % (للصيغة أ)": "Impermissible income ratio % (for Formula A)", "🇺🇸 أيوفي AAOIFI — المعيار الشرعي 21": "🇺🇸 AAOIFI — Shariah Standard 21", "حي من Binance Public API — آخر جلب:": "Live from Binance Public API — last fetch:", "هل تديرون أموالي أو تنفّذون صفقاتي؟": "Do you manage my money or execute my trades?", "أستثمر بانتظام في أدوات حلال موثقة": "I invest regularly in documented halal instruments", "معيار شرعي منشور نطبّقه بالأرقام": "A published Shariah standard we apply by the numbers", "* كل استراتيجية: signals(prices) -": "* Each strategy: signals(prices) -", "≤ 5٪ (خُفضت من 10٪ في يوليو 2024)": "≤ 5% (lowered from 10% in July 2024)", "سعر جرام الفضة اليوم (تُدخله أنت)": "Today's silver price per gram (you enter it)", "أهلًا بيك في أداة التداول الشرعية": "Welcome to the Shariah trading tool", "الدخل غير المشروع من إجمالي الدخل": "Impermissible income out of total income", "ورقي — بلا مال حقيقي ولا وعد ربح": "Paper — with no real money and no promise of profit", "🧩 المشاركة — مال وعمل من الطرفين": "🧩 Musharakah — money and work from both parties", "الودائع الربوية / القيمة السوقية": "Riba deposits / market capitalization", "الديون الربوية من القيمة السوقية": "Riba debts out of market capitalization", "أغذية السعودية التجريبية (وهمية)": "Demo Saudi Foods (fictitious)", "عناوين أسواقنا بمصدرها وتاريخها": "Our market headlines with their source and date", "بيانات ناقصة — بنك خارج الدراسة": "Incomplete data — a bank outside the study", "تشتري الأصل بنفسها أولًا وتملكه": "It buys the asset itself first and owns it", "الديون الربوية / القيمة السوقية": "Riba debts / market capitalization", "لا إدارة أموال ولا توصيات شخصية": "No money management and no personal recommendations", "% + مكافأة فوز، وبصفقات كافية (": "% + a win bonus, and with enough trades (", "يختبر 4 استراتيجيات ويقيّمها ←": "tests 4 strategies and evaluates them ←", "كيماويات مصر التجريبية (وهمية)": "Demo Egypt Chemicals (fictitious)", "// إغلاق ما تبقى بنهاية الفترة": "// Close what remains at the end of the period", "رأس المال الافتراضي الابتدائي": "Initial virtual capital", "لو الخسارة 30,000 ← تتحمل أنت": "If the loss is 30,000 ← you bear it", "ديون عليّ — حالةّ مستحقة الآن": "Debts I owe — due and payable now", "انضم لقائمة الانتظار — مجانًا": "Join the waitlist — free", "ديون أمريكا التجريبية (وهمية)": "Demo America Debts (fictitious)", "حدود هذا القسم ثابتة ومعلنة:": "This section's limits are fixed and declared:", "الدولية للأسمدة والكيماويات": "International Company for Fertilizers and Chemicals", "متوافق / غير متوافق (ثنائي)": "Compliant / Non-compliant (binary)", "كل البيانات هنا عرض تجريبي.": "All data here is a demo display.", "توجد أصول غير متوافقة بنسبة": "There are Non-compliant assets at a ratio of", "لا توصية بيع أو شراء أبدًا": "Never a buy or sell recommendation", "الصيغة أ (نسبة × توزيعات):": "Formula A (ratio × dividends):", "منهجية موثقة لا صندوق أسود": "A documented methodology, not a black box", "الدولية للمحاصيل الزراعية": "International Agricultural Crops Company", "أصرفه في كماليات أو ترفيه": "I spend it on luxuries or entertainment", "شهريًا فوق ادخارك الحالي.": "monthly on top of your current savings.", "مثال توضيحي بحدود المعيار": "Illustrative example with the standard's limits", "نسبة الأصول غير المتوافقة": "Non-compliant assets ratio", "التداول الورقي — المحفظة": "Paper trading — the portfolio", "سيدي كرير للبتروكيماويات": "Sidi Kerir Petrochemicals", "عندي نظرة عامة دون تسجيل": "I have a general overview without registering", "المحفظة الورقية والتدريب": "Paper portfolio and training", "اختراق النطاق (Breakout)": "Range breakout (Breakout)", "التوقيت والغرض مختلفان:": "The timing and purpose differ:", "لا أستثمر ولا أخطط لذلك": "I do not invest and do not plan to", "(تعذّر الجلب الحي الآن)": "(live fetch failed right now)", ",               // قمار": ",               // gambling", "لا استراتيجية مؤهلة لـ«": "No strategy qualifies for “", "مرابحة ومضاربة ومشاركة": "Murabaha, mudarabah and musharakah", "بند ثابت محسوب في خطتي": "A fixed, calculated item in my plan", "الديون الحالة المخصومة": "Deducted due debts", "متى الإطلاق وكيف أعرف؟": "When is the launch and how will I know?", "العربية لحليج الأقطان": "Arab Cotton Ginning Company", "مبلغ الاستثمار الشهري": "Monthly investment amount", "لا — لم يتم الحول بعد": "No — the lunar year has not yet completed", "سجل القرارات الآلية (": "Automated decisions log (", "/* شارات ثقة ملونة */": "/* Colored trust badges */", "أسواق وأخبار بمصادرها": "Markets and news with their sources", "تحرّي تريدنج": "Taharri Trading", "أداة التداول الشرعية": "Taharri Trading", "الفرز الآلي ليس فتوى": "Automated screening is not a fatwa", "أوراسكوم للتنمية مصر": "Orascom Development Egypt", "أقساط الديون الشهرية": "Monthly debt installments", "إعادة الفرز القادمة:": "Next re-screening:", "قبل ما تشتري أي سهم،": "Before you buy any stock,", "التداول موقوف اليوم:": "Trading halted today:", "— إشارة استراتيجية «": "— strategy signal “", "إعادة تعيين الحاسبة": "Reset the calculator", "عبء الدين (الأقساط)": "Debt burden (installments)", "رادار انقلاب الحكم": "Ruling-flip radar", "مثال: شركة تجريبية": "Example: a demo company", "التصنيف وفق المؤشر": "Classification according to the index", "أحيانًا عند الحاجة": "Sometimes when needed", "لقطة بناء محفوظة —": "Saved build snapshot —", "السعودية (Tadawul)": "Saudi Arabia (Tadawul)", "الدخل غير المشروع": "Impermissible income", "النساجون الشرقيون": "Oriental Weavers", "ربح/خسارة محققة (": "Realized profit/loss (", "صافي المال الزكوي": "Net zakatable wealth", "البريد الإلكتروني": "Email address", "» بوقف الخسارة (−": "” by Stop-loss (−", "القوائم المرجعية": "Reference lists", "رسم قيمة المحفظة": "Portfolio value chart", "الدخل غير المباح": "Impermissible income", "لا يوجد هدف واضح": "There is no clear goal", "شهر من الضروريات": "months of essentials", "اعرف حكمه الشرعي": "Know its Shariah ruling", "أصول غير متوافقة": "Non-compliant assets", "↻ تحديث الأسعار": "↻ Refresh prices", "الودائع الربوية": "Riba deposits", "السعودية للطاقة": "Saudi Energy", "الاقتراض الربوي": "Riba borrowing", "هدف عام في ذهني": "A general goal in my mind", "ربح/خسارة محققة": "Realized profit/loss", "ختم جلب اللقطة:": "Snapshot fetch stamp:", "بلا إدارة أموال": "With no money management", "— بذرة التوليد:": "— generation seed:", "خنزير ومشتقاته": "Pork and its derivatives", "ابن سينا فارما": "Ibn Sina Pharma", "الأصول السائلة": "Liquid assets", "نسخة المنهجية:": "Methodology version:", "الرمز المرجعي:": "Reference symbol:", "أكمل الاختبار:": "Complete the test:", "قائمة الانتظار": "Waitlist", ": فُتحت صفقة «": ": a trade was opened “", "الذكاء المالي": "Financial intelligence", "أقل من 3 أشهر": "Less than 3 months", "· وقت اللقطة:": "· Snapshot time:", "جارٍ التحديث…": "Updating…", "// ترفيه محرم": "// prohibited entertainment", "أقسام المنصة": "Platform sections", "أقسام إضافية": "Additional sections", "تأمين تقليدي": "Conventional insurance", "قرب الانقلاب": "Close to flipping", "الدخل الشهري": "Monthly income", "الاستراتيجية": "The strategy", "افتح التطبيق": "Open the app", "دوجكوين DOGE": "Dogecoin DOGE", "سجّل اهتمامي": "Register my interest", "سعر غير صالح": "Invalid price", "بهوية شرعية": "with a Shariah identity", "أسهم ممتازة": "Preferred shares", "تغيّر تصنيف": "Classification changed", "تنبيه شرعي:": "Shariah alert:", "كاردانو ADA": "Cardano ADA", "ابدأ مجانًا": "Start free", "أمريكا (US)": "America (US)", "نوع الورقة": "Security type", "إي فاينانس": "e-Finance", "نقطة عن حد": "points from a limit", "بينانس BNB": "Binance Coin BNB", "أدلة الثقة": "Trust evidence", "غير متوافق": "Non-compliant", "، نسبة فوز": ", win rate", "منها رابحة": "of them winning", "0.02 ريال": "0.02 riyals", "0.03 ريال": "0.03 riyals", "جهازك فقط": "your device only", "85 جم ذهب": "85 g of gold", "كل الأداة": "The whole tool", "استُبعد «": "Excluded “", "يوم جديد": "A new day", "الكريبتو": "Crypto", "قرارًا):": "decisions):", "النصاب (": "The nisab (", "كيماويات": "Chemicals", "— الدرجة": "— score", "المراعي": "Almarai", "والشريك": "and the partner", "المصدر:": "Source:", "جلسة من": "sessions of", "الذهب (": "Gold (", "» (لقطة": "” (snapshot", "اجتاز «": "Passed “", "مشتقات": "Derivatives", "مختلطة": "Mixed", "ونصيبه": "and his share", "مرفوض:": "Rejected:", "المرشح": "The candidate", "انتعاش": "Recovery", "☆ تابع": "☆ Follow", ": عائد": ": return", "الرمز": "Symbol", "سوديك": "SODIC", "تبقّى": "Remaining", "فيتو:": "Veto:", "نهاري": "Light", "الفضة": "Silver", "أرباح": "Profits", "مخاوف": "Concerns", "رمزًا": "symbols", "أغذية": "Foods", "قمار": "Gambling", "≤ 5٪": "≤ 5%", "شراء": "Buy", "صعود": "Rising", "الحد": "The limit", "بسعر": "at a price of", "مصر": "Egypt", "نمو": "Growth", "نقي": "Pure", "٣)": "3)", "٪": "%", "الصناديق الشرعية — محفظة ورقية منفصلة": "Sharia funds — a separate paper portfolio", "محفظة صناديق ورقية بقواعد V4 نفسها — ليست توصية ولا مالًا حقيقيًا، والفرز ليس فتوى. لقطة 2026-12-23 من مصدر Yahoo غير الرسمي للبحث والتشغيل الورقي فقط.": "A paper funds portfolio under the same V4 rules — not a recommendation and not real money, and screening is not a fatwa. Snapshot of 2026-12-23 from the unofficial Yahoo source, for research and paper running only.", "HLAL — صندوق واعد FTSE أمريكا الشرعي": "HLAL — Wahed FTSE USA Shariah ETF", "المنهجية: FTSE Shariah USA بفرز Yasaar Limited، والرسوم 0.50% سنويًا.": "Methodology: FTSE Shariah USA screened by Yasaar Limited; fees 0.50% a year.", "التطهير: مبلغ لكل سهم ربعيًا ينشره الصندوق، ويعادل 5% من التوزيع في الأرباع المنشورة حتى فحصنا.": "Purification: a per-share amount published quarterly by the fund, equal to 5% of the distribution in the quarters published up to our check.", "آخر سعر 67.328 دولار، والتصويت 1/3، ولا مركز مفتوح.": "Last price 67.328 dollars, vote 1/3, no open position.", "SPUS — صندوق SP Funds S&P 500 الشرعي": "SPUS — SP Funds S&P 500 Sharia ETF", "المنهجية: S&P 500 Shariah بفرز AAOIFI، والرسوم 0.45% سنويًا.": "Methodology: S&P 500 Shariah with AAOIFI screening; fees 0.45% a year.", "التطهير: عامل ربعي منشور، وكان 1.66% من التوزيعات في الربع الثاني 2026.": "Purification: a published quarterly factor, 1.66% of distributions in Q2 2026.", "آخر سعر 54.755 دولار، والتصويت 1/3، ولا مركز مفتوح.": "Last price 54.755 dollars, vote 1/3, no open position.", "نظام السوق هابط بفارق -0.32% تحت متوسط 200 يوم، فالمحفظة الورقية 100,000 دولار نقدًا بالكامل ولا صفقات بعد.": "The market regime is bearish, -0.32% below the 200-day average, so the paper portfolio is 100,000 dollars fully in cash with no trades yet.", "صندوق الراجحي 9413 وصناديق EGX33 المصرية مراقبة فقط: لا عامل تطهير منشور ولا تغذية سعر موثقة عندنا، فلا دخول ولا رقم مخترع.": "The Al Rajhi 9413 fund and the Egyptian EGX33 funds are watch-only: no published purification factor and no verified price feed on our side, so no entry and no invented number.", "معاينة v28 — قبل الإطلاق": "Preview v27 — before launch", "معاينة v23 — قبل الإطلاق": "Preview v23 — before launch", "معاينة v22 — قبل الإطلاق": "Preview v23 — before launch", "معاينة v21 — قبل الإطلاق": "Preview v23 — before launch", "أداة عربية وإنجليزية تفحص الأسهم بمعيار AAOIFI 21 خطوة بخطوة، وتحسب تطهيرك وزكاتك، وتدرّبك بمحفظة ورقية سجلّها منشور بشفافية — بلا وعود ربح وبلا توصيات شخصية.": "A bilingual Arabic and English tool that screens stocks by the AAOIFI 21 standard step by step, calculates your purification and your zakat, and trains you with a paper portfolio whose record is published transparently — with no profit promises and no personal recommendations.", "الفرز الكامل بالنسب متاح حاليًا لأسهم أمريكية مختارة وصناديق شرعية موثقة البيانات. السعودية ومصر لهما قوائم مرجعية مستوردة بتصنيف منسوب لمصدره ومحافظ ورقية للتدريب، ونعلن «بيانات ناقصة» بصدق حيث لا دليل كافيًا بدل ادعاء حكم بلا دليل.": "Full ratio screening is currently available for selected US stocks and Sharia funds with verified data. Saudi Arabia and Egypt have imported reference lists with source-attributed classification and paper training portfolios, and we honestly declare “Incomplete data” where evidence is insufficient instead of claiming a ruling without evidence.", "خطط الاستثمار — قريب ومتوسط وبعيد": "Investment plans — short, medium and long", "استثمار لا مضاربة: هدف وموعد وتوزيع وشراء تدريجي، بلا وقف خسارة 3% وبلا بيع مذعور عند هبوط.": "Investing, not speculation: a goal, a date, an allocation and gradual buying, with no 3% stop-loss and no panic selling on a fall.", "محافظ ورقية تعليمية منفصلة — ليست توصية شخصية ولا فتوى ولا وعد عائد، وقد تنخفض القيمة ولا تعود.": "Separate educational paper portfolios — not personal advice, not a fatwa and no return promise; value may fall and not recover.", "قريب — حتى سنة": "Short — up to 1 year", "حفظ رأس المال لهدف قريب أولًا.": "Capital preservation for a near goal first.", "التوزيع الهدف: نقد 60% وصناديق شرعية 25% وأسهم مجتازة 15%.": "Target allocation: 60% cash, 25% Sharia funds, 15% screened stocks.", "شراء تدريجي على 6 دفعات شهرية وإعادة توازن ربع سنوية.": "Gradual buying over 6 monthly tranches and quarterly rebalancing.", "آخر 3 أشهر قبل الهدف تحويل تدريجي للنقد.": "In the last 3 months before the goal, shift gradually to cash.", "أول دفعة ورقية 6,666.67 دولار من 100,000 افتراضية، والنقد المتبقي 93,333.36 دولار.": "First paper tranche 6,666.67 dollars of a hypothetical 100,000, with 93,333.36 dollars cash remaining.", "متوسط — 1 إلى 3 سنوات": "Medium — 1 to 3 years", "توازن بين النمو والحفظ مع نقد احتياطي معتبر.": "A balance of growth and preservation with a material cash reserve.", "التوزيع الهدف: نقد 30% وصناديق شرعية 40% وأسهم مجتازة 30%.": "Target allocation: 30% cash, 40% Sharia funds, 30% screened stocks.", "شراء تدريجي على 6 دفعات شهرية وإعادة توازن نصف سنوية.": "Gradual buying over 6 monthly tranches and semi-annual rebalancing.", "قبل سنة من الهدف خفض الأسهم تدريجيًا.": "One year before the goal, reduce stocks gradually.", "أول دفعة ورقية 11,666.67 دولار من 100,000 افتراضية، والنقد المتبقي 88,333.31 دولار.": "First paper tranche 11,666.67 dollars of a hypothetical 100,000, with 88,333.31 dollars cash remaining.", "بعيد — أكثر من 3 سنوات": "Long — over 3 years", "نمو طويل الأجل مع تقلب عالٍ وسنوات خاسرة ممكنة، بلا أي ضمان.": "Long-term growth with high volatility and possible losing years, with no guarantee at all.", "التوزيع الهدف: نقد 10% وصناديق شرعية 45% وأسهم مجتازة 45%.": "Target allocation: 10% cash, 45% Sharia funds, 45% screened stocks.", "شراء تدريجي على 12 دفعة شهرية وإعادة توازن سنوية.": "Gradual buying over 12 monthly tranches and annual rebalancing.", "لا تحويل للنقد إلا عند اقتراب الهدف أو تغير الظروف.": "No shift to cash except as the goal approaches or circumstances change.", "أول دفعة ورقية 7,500 دولار من 100,000 افتراضية، والنقد المتبقي 92,500.03 دولار.": "First paper tranche 7,500 dollars of a hypothetical 100,000, with 92,500.03 dollars cash remaining.", "الكون واحد للآفاق الثلاثة: 7 أسهم مختلطة مجتازة فرز AAOIFI وصندوقا HLAL وSPUS، موزعة بالتساوي داخل كل فئة.": "One universe for all three horizons: 7 mixed stocks passing AAOIFI screening plus the HLAL and SPUS funds, equally weighted within each class.", "الخروج عند انقلاب الحكم الشرعي أو تغير الهدف، وإعادة التوازن عند انحراف أكثر من 5 نقاط مئوية، ومراجعة الخطة عند هبوط 20% من القمة لا بيع تلقائي.": "Exit when the Sharia verdict flips or the goal changes, rebalance on drift over 5 percentage points, and review the plan on a 20% fall from peak rather than selling automatically.", "التطهير عند كل توزيع فعلي بعامل منشور فقط، والزكاة بحسب قصد الاقتناء مع تفصيل أهل العلم.": "Purification on each actual distribution using a published factor only, and Zakat according to holding intention with scholarly detail.", "أول جلسة ورقية 2026-12-24 بأسعار إغلاق 2026-12-23 من مصدر Yahoo غير الرسمي للبحث والتشغيل الورقي فقط.": "First paper session 2026-12-24 at 2026-12-23 closing prices from the unofficial Yahoo source, for research and paper running only.", "قواعد الاستثمار العام — أرض وشقة ومشروع": "General Investment Rules — Land, Apartment and Business", "تعليم عام لاتخاذ قرار أهدى، وليس توصية شخصية ولا فتوى ولا وعد عائد. الأفضل يتحدد بهدفك وأفقك وحاجتك للسيولة وقدرتك على تحمل الخسارة، فلا توجد إجابة واحدة لكل الناس.": "General education for a calmer decision, not personal advice, a fatwa, or a return promise. The best choice depends on your goal, horizon, liquidity needs and loss capacity, so there is no single answer for everyone.", "قبل أي شراء — خمسة أسئلة": "Before Any Purchase — Five Questions", "ما الهدف ومتى تحتاج المال؟ مال تحتاجه قريبًا لا يدخل أصلًا بطيء البيع أو عالي التقلب.": "What is the goal and when do you need the money? Money needed soon does not belong in a slow-selling or highly volatile asset.", "هل عندك صندوق طوارئ منفصل وديون مكلفة مسددة أو مجدولة؟ لا تستثمر مال الطوارئ ولا مالًا مقترضًا بضغط.": "Do you have a separate emergency fund and costly debts repaid or scheduled? Do not invest emergency money or pressured borrowed money.", "ما أسوأ خسارة تستطيع تحملها دون بيع مذعور أو تعطيل حياتك؟ اكتب الرقم قبل الشراء لا بعده.": "What is the worst loss you can bear without panic selling or disrupting your life? Write the number before buying, not after.", "كيف تخرج؟ اعرف مدة البيع وتكلفته ومن المشتري المحتمل قبل الدخول.": "How do you exit? Know the selling time, its cost and the likely buyer before entering.", "هل تفهم الأصل وعقده ورسومه وضرائبه وزكاته وتطهيره؟ إن لم تستطع شرحه ببساطة فلا تشتره بعد.": "Do you understand the asset, its contract, fees, taxes, Zakat and purification? If you cannot explain it simply, do not buy it yet.", "الأراضي — الملكية قبل السعر": "Land — Ownership Before Price", "تحقق من سند الملكية وسلسلة العقود والتسجيل والشهر العقاري أو الجهة الرسمية المختصة، ولا تعتمد على صورة عقد أو وعد وسيط.": "Verify the title deed, chain of contracts, registration and the competent official authority; never rely on a contract photo or a broker promise.", "طابق الحدود والمساحة على الطبيعة، واسأل عن التقسيم والتراخيص والمرافق والطريق والارتفاقات ونزع الملكية وأي نزاع أو رهن أو حجز.": "Match boundaries and area on the ground, and ask about subdivision, permits, utilities, road access, easements, expropriation, and any dispute, mortgage or seizure.", "الأرض غالبًا بلا دخل دوري وسيولتها بطيئة، فاحسب رسوم التسجيل والصيانة والحراسة والضرائب وسنوات الانتظار ضمن التكلفة.": "Land usually pays no periodic income and is slow to sell, so count registration, upkeep, guarding, taxes and years of waiting in the cost.", "قارن بسعر متر صفقات حقيقية قريبة لا أسعار إعلانات، واترك هامش أمان لأن إعادة البيع قد تأخذ شهورًا أو سنوات.": "Compare with real nearby transaction prices per metre, not listing prices, and leave a safety margin because resale may take months or years.", "الشقق — العائد الصافي لا الإيجار المعلن": "Apartments — Net Yield, Not Advertised Rent", "احسب العائد الصافي بعد الشغور والصيانة والإدارة والرسوم والضرائب والتأمين وتكلفة الشراء والتشطيب، لا الإيجار الإجمالي وحده.": "Calculate net yield after vacancy, maintenance, management, fees, taxes, insurance, purchase costs and finishing, not gross rent alone.", "افحص الموقع والطلب الإيجاري الحقيقي وحالة البناء والسباكة والكهرباء والمصعد والجراج ورسوم اتحاد الملاك وسهولة إعادة البيع.": "Inspect location, real rental demand, building condition, plumbing, electricity, lift, parking, owners association fees and resale ease.", "مثال افتراضي معلن: شقة بمليون جنيه تؤجر بستة آلاف شهريًا، الإجمالي 72 ألفًا سنويًا أي 7.2% قبل المصاريف.": "Declared hypothetical example: a one-million-pound apartment renting for six thousand monthly grosses 72 thousand yearly, or 7.2% before expenses.", "لو خسرت شهر شغور 6 آلاف، ودفعت صيانة 6 آلاف، وإدارة ورسومًا وضرائب 6 آلاف، يصبح الصافي 54 ألفًا أي 5.4% من السعر.": "With one vacant month losing 6 thousand, maintenance of 6 thousand, and management, fees and taxes of 6 thousand, net becomes 54 thousand, or 5.4% of price.", "ولو كانت تكاليف الشراء والتشطيب 30 ألفًا، فالمقام الحقيقي مليون و30 ألفًا والعائد الصافي نحو 5.24%، قبل تغير السعر أو الإيجار.": "If purchase and finishing costs are 30 thousand, the real denominator is one million thirty thousand and net yield is about 5.24%, before price or rent changes.", "الدخول في مشروع أو شراكة": "Entering a Business or Partnership", "اطلب دراسة جدوى وتدفقًا نقديًا شهريًا وسيناريو خسارة، لا رقم ربح سنوي واحدًا بلا افتراضات مكتوبة.": "Ask for a feasibility study, monthly cash flow and a loss scenario, not one annual profit figure without written assumptions.", "تحقق من الشريك وسجله ومراجعه وقوائمه وحساباته، وزر النشاط بنفسك، وابدأ صغيرًا ومتدرجًا.": "Verify the partner, record, references, statements and accounts, visit the activity yourself, and start small in stages.", "العقد يكتب نسبة الربح وتحمل الخسارة والصلاحيات والتقارير والتدقيق وحل النزاع وبند الخروج وتقييم الحصة وموعد التصفية.": "The contract states profit share, loss bearing, authority, reporting, audit, dispute resolution, exit clause, share valuation and settlement timing.", "لا تضع كل مالك في مشروع واحد أو شريك واحد، فالتركز يجعل خطأ واحدًا خسارة عمر.": "Do not put all your money in one business or one partner; concentration turns one mistake into a lifetime loss.", "علامات خطر: ربح مضمون ثابت، ضغط الفرصة ستضيع، رفض العقد أو الحسابات، وتحويل لحساب شخصي بلا مستندات.": "Danger signs: a fixed guaranteed profit, pressure that the chance will vanish, refusal of contract or accounts, and transfer to a personal account without documents.", "مقارنة البدائل بنفس المعايير": "Comparing Alternatives on the Same Criteria", "البديل": "Alternative", "العائد المتوقع": "Expected return", "المخاطر": "Risk", "السيولة": "Liquidity", "الجهد": "Effort", "المدة المناسبة": "Suitable horizon", "صكوك وشهادات إسلامية": "Islamic sukuk and certificates", "منشور ومتغير وغير مضمون": "Published, variable, not guaranteed", "أقل تقلبًا مع مخاطر جهة وتضخم واسترداد": "Lower volatility with issuer, inflation and redemption risk", "متوسطة بحسب الشروط": "Medium, by terms", "منخفض": "Low", "قريب ومتوسط": "Short and medium", "أسهم وصناديق شرعية": "Sharia stocks and funds", "غير مضمون وقد ينخفض رأس المال": "Not guaranteed; capital may fall", "تقلب سوق وحكم شرعي": "Market and Sharia-verdict risk", "عالية غالبًا": "Usually high", "متوسط": "Medium", "متوسط وبعيد": "Medium and long", "ذهب": "Gold", "بلا دخل دوري وسعره متقلب": "No periodic income; price volatile", "سعر وحفظ وفروق بيع وشراء": "Price, custody and buy-sell spread", "عالية": "High", "تنويع طويل": "Long-term diversification", "شقة مؤجرة": "Rented apartment", "إيجار صافٍ بعد المصاريف": "Net rent after expenses", "شغور وصيانة وموقع وتركز": "Vacancy, maintenance, location, concentration", "بطيئة": "Slow", "عالٍ": "High", "بعيد": "Long", "أرض": "Land", "بلا دخل غالبًا ورهان سعر": "Usually no income; a price bet", "ملكية ونزاع وانتظار": "Title, dispute and waiting", "بطيئة جدًا": "Very slow", "بعيد جدًا": "Very long", "مشروع أو شراكة": "Business or partnership", "قد يكون الأعلى وقد يخسر كله": "May be highest and may lose everything", "تشغيل وشريك وتركز": "Operations, partner, concentration", "ضعيفة": "Weak", "عالٍ جدًا": "Very high", "بعيد وبخبرة": "Long, with expertise", "مثال المليون جنيه — ثلاثة سيناريوهات تعليمية": "The One-Million-Pound Example — Three Educational Scenarios", "التوزيعات افتراضية للتعليم وليست توصية، ولا نفترض عائدًا للأسهم أو الصناديق أو الذهب أو العقار. أرقام الصكوك والشهادات منشورة ومتغيرة وغير مضمونة كما هو موضح بعد الجدول.": "Allocations are hypothetical for education, not a recommendation, and we assume no return for stocks, funds, gold or real estate. Sukuk and certificate figures are published, variable and not guaranteed, as explained after the table.", "البند": "Item", "محافظ": "Conservative", "متوازن": "Balanced", "نقد طوارئ منفصل": "Separate emergency cash", "صناديق شرعية": "Sharia funds", "أسهم مجتازة الفرز": "Screened stocks", "عقار أو دفعة عقار موثقة": "Real estate or documented property payment", "المحافظ يناسب هدفًا قريبًا أو تحملًا منخفضًا، ولا عقار فيه لأن المبلغ المتبقي لا يشتري وحدة كاملة بلا تركز.": "Conservative suits a near goal or low tolerance, with no real estate because the remainder cannot buy a whole unit without concentration.", "المتوازن يناسب أفقًا متوسطًا ودخلًا دوريًا مع نمو، والعقار فيه دفعة أو حصة موثقة فقط لا وعد مطور.": "Balanced suits a medium horizon and periodic income with growth; its real estate is only a documented payment or share, not a developer promise.", "النمو يناسب أفقًا بعيدًا وتحمل تقلب وسنوات خاسرة، ولا يصلح لمال هدف قريب.": "Growth suits a long horizon and tolerance for volatility and losing years, and does not fit money for a near goal.", "أرقام منشورة بتاريخها لا وعود: صكوك مصرف أبوظبي الإسلامي مصر المتغيرة بلس بعائد متوقع 20.50% شهريًا وفق جدول 1 ديسمبر 2026، بحد أدنى مئة ألف جنيه ولمدة ثلاث سنوات.": "Published dated figures, not promises: Abu Dhabi Islamic Bank Egypt variable-plus sukuk at an expected 20.50% monthly payout per the 1 December 2026 table, minimum one hundred thousand pounds over three years.", "وشهادة بنك البركة مصر البلاتينية بعائد متغير 19.50% سنويًا يصرف شهريًا تحت الحساب حتى التسوية، وفق المنشور 19 ديسمبر 2026 ولمدة ثلاث سنوات.": "And Al Baraka Bank Egypt platinum certificate at a variable 19.50% yearly paid monthly on account until settlement, per publication on 19 December 2026 over three years.", "وشهادة بنك فيصل الإسلامي ازدهار وزعت فعليًا ما يعادل 18% سنويًا عن الربع الثالث 2026 ابتداء من 18 أكتوبر 2026، وهو توزيع فترة ماضية لا نسبة مضمونة لخمس سنوات.": "And Faisal Islamic Bank Azdehar actually distributed the equivalent of 18% yearly for Q3 2026 from 18 October 2026, a past-period distribution, not a guaranteed rate for five years.", "لو ثبت عائد الصكوك والشهادات افتراضيًا بين 19.50% و20.50% سنة كاملة، فدخل هذا البند وحده تقريبًا: المحافظ 97.5 إلى 102.5 ألف، والمتوازن 68.25 إلى 71.75 ألف، والنمو 29.25 إلى 30.75 ألف جنيه سنويًا.": "If the sukuk and certificate return hypothetically held between 19.50% and 20.50% for a full year, this item alone would pay roughly: conservative 97.5 to 102.5 thousand, balanced 68.25 to 71.75 thousand, and growth 29.25 to 30.75 thousand pounds yearly.", "هذا قبل الزكاة والضرائب والرسوم والتضخم وتغير العائد وشروط الاسترداد المبكر، ويجب تأكيد الشروط كتابة من البنك قبل أي قرار.": "This is before Zakat, taxes, fees, inflation, return changes and early-redemption terms, and terms must be confirmed in writing from the bank before any decision.", "الأفضل إذن ليس أعلى رقم منشور، بل ما يناسب موعد هدفك وسيولتك وتحملك وجهدك، مع تنويع لا يضع المليون كله في أصل أو جهة أو شريك واحد.": "The best is therefore not the highest published figure, but what fits your goal date, liquidity, tolerance and effort, diversified so the whole million is not in one asset, issuer or partner.", "قائمة فحص قبل التوقيع": "Checklist Before Signing", "أرض: سند وسلسلة ملكية وتسجيل وحدود على الطبيعة ومرافق وتراخيص وخلو نزاع ورهن وسعر صفقات حقيقية وخطة خروج.": "Land: deed, title chain, registration, boundaries on the ground, utilities, permits, no dispute or mortgage, real transaction prices and an exit plan.", "شقة: ملكية وتسجيل وحالة بناء ومصاريف كاملة وعائد صافٍ مكتوب وطلب إيجاري حقيقي ورسوم اتحاد ملاك وسهولة بيع.": "Apartment: ownership, registration, building condition, full expenses, written net yield, real rental demand, owners fees and ease of sale.", "مشروع: جدوى وتدفق نقدي وسيناريو خسارة وشريك موثق وحسابات وعقد وخروج وتقييم حصة وحد أقصى للتركز.": "Business: feasibility, cash flow, loss scenario, verified partner, accounts, contract, exit, share valuation and a concentration cap.", "صكوك وأسهم وصناديق: جهة ومنهجية شرعية ورسوم واسترداد وتطهير وزكاة ومصدر رقم وتاريخه، ولا قرار من إعلان وحده.": "Sukuk, stocks and funds: issuer, Sharia methodology, fees, redemption, purification, Zakat, source and date of every figure, and no decision from an advertisement alone.", "تمرينك قبل أي قرار: اكتب الهدف والموعد وصندوق الطوارئ وأسوأ خسارة وخطة الخروج، ثم قارن بديلين على الأقل بنفس المعايير الستة.": "Your exercise before any decision: write the goal, date, emergency fund, worst loss and exit plan, then compare at least two alternatives on the same six criteria.", "150 ألف جنيه": "150 thousand pounds", "100 ألف جنيه": "100 thousand pounds", "500 ألف جنيه": "500 thousand pounds", "350 ألف جنيه": "350 thousand pounds", "200 ألف جنيه": "200 thousand pounds", "250 ألف جنيه": "250 thousand pounds", "0 ألف جنيه": "0 thousand pounds", "الدرس 1 — افرز أي سهم ببطاقة الحكم قبل أي شراء": "Lesson 1 — Screen any stock with the verdict card before any purchase", "الهدف: تعرف حكم السهم بالأرقام، لا بانطباع ولا بتوصية من أحد.": "Goal: know a stock's ruling by the numbers, not by impression or anyone's tip.", "افتح قسم الفرز واختر السهم، واقرأ الحكم أولًا: نقي، أو مختلط قابل للتطهير، أو غير متوافق، أو بيانات ناقصة.": "Open the screening section, pick the stock, and read the verdict first: Pure, Mixed (purifiable), Non-compliant, or Incomplete data.", "راجع النسب الثلاث مقابل حدود AAOIFI: الديون الربوية حتى 30%، والودائع الربوية حتى 30%، والدخل غير المشروع حتى 5%.": "Check the three ratios against the AAOIFI limits: interest-bearing debt up to 30%, interest deposits up to 30%, and non-compliant income up to 5%.", "اقرأ ختم التدقيق في البطاقة: مصدر البيانات وتاريخها وموعد إعادة الفرز، وكم تبعد كل نسبة عن حدها.": "Read the audit stamp on the card: the data source and its date, the re-screening date, and how far each ratio is from its limit.", "مثال افتراضي تعليمي: شركة ديونها 12% وودائعها 8% ودخلها غير المشروع 1.5% — كلها تحت الحدود، فهي مختلطة قابلة للتطهير لا نقية، لأن عندها دخلًا غير مشروع أصلًا.": "Hypothetical teaching example: a company with 12% debt, 8% deposits and 1.5% non-compliant income — all under the limits, so it is Mixed and purifiable, not Pure, because it has non-compliant income at all.", "تمرينك الآن: افتح الفرز، واختر سهمًا واحدًا، واكتب لنفسك حكمه وأقرب نسبة لحدها قبل أن تكمل الدرس.": "Your exercise now: open screening, pick one stock, and note its verdict and its ratio closest to the limit before continuing.", "افتح قسم الفرز الشرعي": "Open the Sharia screening section", "سؤال تحقق: سهم دخله غير المشروع 6% وديونه 10%، ما حكمه بمعيار AAOIFI؟": "Check question: a stock with 6% non-compliant income and 10% debt — what is its AAOIFI verdict?", "مختلط قابل للتطهير لأن الديون قليلة": "Mixed and purifiable because debt is low", "غير متوافق لأن الدخل غير المشروع تجاوز حد 5%": "Non-compliant because non-compliant income exceeded the 5% limit", "نقي لأن أغلب دخله حلال": "Pure because most of its income is halal", "تجاوز أي حد واحد يكفي لعدم التوافق، مهما كانت بقية النسب مريحة.": "Exceeding any single limit is enough for non-compliance, however comfortable the other ratios are.", "الدرس 2 — ابنِ خطتك: قريب ومتوسط وبعيد، أسهمًا وصناديق": "Lesson 2 — Build your plan: near, medium and far, stocks and funds", "الهدف: مالك له هدف وموعد، والتوزيع يتبع الموعد لا المزاج ولا أخبار اليوم.": "Goal: your money has a goal and a date, and allocation follows the date, not mood or today's news.", "حدد الهدف والموعد أولًا: قريب حتى سنة، أو متوسط من سنة لثلاث، أو بعيد أكثر من ثلاث سنوات.": "Set the goal and date first: near (up to one year), medium (one to three years), or far (more than three years).", "وزّع بحسب الأفق كما في قسم خطط الاستثمار: كلما اقترب الموعد زاد النقد وقلّت الأسهم، والعكس في البعيد.": "Allocate by horizon as in the investment plans section: the nearer the date, the more cash and fewer stocks, and the reverse for far goals.", "الصناديق الشرعية تنوّع جاهز برسوم سنوية معلنة، والأسهم المفروزة اختيارك المباشر ومسؤولية متابعتها عليك.": "Sharia funds are ready diversification with a stated annual fee; screened stocks are your direct choice and your follow-up duty.", "مثال افتراضي تعليمي: هدف بعد سنتين بمبلغ 60,000 — توزيع متوسط يعني نقد 18,000 وصناديق 24,000 وأسهم مجتازة 18,000، لا كل المبلغ في سهم واحد.": "Hypothetical teaching example: a goal in two years of 60,000 — a medium allocation means 18,000 cash, 24,000 funds and 18,000 screened stocks, not everything in one stock.", "تمرينك الآن: افتح خطط الاستثمار، واختر الأفق الذي يشبه هدفك، وقارن توزيعه بما كنت ستفعله بلا خطة.": "Your exercise now: open the investment plans, pick the horizon matching your goal, and compare its allocation with what you would have done without a plan.", "افتح قسم خطط الاستثمار": "Open the investment plans section", "سؤال تحقق: مال تحتاجه بعد 8 أشهر لمصروف معروف، أين مكانه في الخطة؟": "Check question: money you need in 8 months for a known expense — where does it belong in the plan?", "كله في أسهم لأن السوق قد يصعد": "All in stocks because the market may rise", "أغلبه نقد في أفق قريب، لأن الموعد لا يحتمل هبوطًا": "Mostly cash in a near horizon, because the date cannot absorb a fall", "في صندوق واحد بلا نقد احتياطي": "In one fund with no cash reserve", "قرب الموعد يعني أن حفظ رأس المال يسبق أي نمو محتمل، والهبوط قبل الموعد قد لا يتعوض.": "A near date means capital preservation comes before any possible growth; a fall before the date may not recover in time.", "الدرس 3 — الشراء التدريجي وإعادة التوازن بلا انفعال": "Lesson 3 — Gradual buying and rebalancing without emotion", "الهدف: تدخل السوق على دفعات مجدولة، وترجع لتوزيعك المستهدف بقاعدة مكتوبة لا بإحساس.": "Goal: enter the market in scheduled tranches, and return to your target allocation by a written rule, not a feeling.", "قسّم مبلغ الاستثمار دفعات شهرية متساوية بحسب أفقك، واشترِ في موعدها سواء صعد السوق أو هبط.": "Split the investment amount into equal monthly tranches by your horizon, and buy on schedule whether the market rose or fell.", "راجع التوزيع في موعده: إن انحرف أي بند أكثر من 5 نقاط مئوية عن هدفه، أعد التوازن بالدفعة الجديدة أولًا.": "Review allocation on schedule: if any sleeve drifts more than 5 percentage points from target, rebalance using the new tranche first.", "لا بيع مذعور عند هبوط في خطة استثمار، والخروج يكون لانقلاب الحكم الشرعي أو تغير الهدف أو اقتراب موعده.": "No panic selling on a fall in an investment plan; exit is for a flipped Sharia verdict, a changed goal, or its approaching date.", "مثال افتراضي تعليمي: 12,000 على 6 دفعات شهرية يعني 2,000 كل شهر، فتشتري وحدات أكثر حين يهبط السعر وأقل حين يصعد، ومتوسط تكلفتك يتوزع على الزمن.": "Hypothetical teaching example: 12,000 over 6 monthly tranches means 2,000 a month, so you buy more units when price falls and fewer when it rises, spreading your average cost over time.", "تمرينك الآن: احسب دفعتك الشهرية الافتراضية من مبلغ تختاره وعدد دفعات أفقك، واكتب موعد إعادة توازنك القادم.": "Your exercise now: compute your hypothetical monthly tranche from an amount you choose and your horizon's tranche count, and write your next rebalancing date.", "راجع دفعات خطط الاستثمار": "Review the investment plan tranches", "سؤال تحقق: هبط السوق 15% وأنت في خطة بعيدة ودفعتك الشهرية غدًا، ما التصرف الموافق للخطة؟": "Check question: the market fell 15%, you are in a far plan, and your monthly tranche is tomorrow — what matches the plan?", "توقف الدفعات حتى يعود السوق للصعود": "Stop tranches until the market rises again", "تبيع كل شيء خوفًا من هبوط أكبر": "Sell everything fearing a bigger fall", "تنفذ دفعتك في موعدها، فالهبوط جزء متوقع من أفق بعيد": "Execute your tranche on schedule; falls are an expected part of a far horizon", "الشراء التدريجي يعمل أصلًا لأنك تشتري في الهبوط والصعود بلا محاولة توقيت السوق.": "Gradual buying works precisely because you buy through falls and rises without trying to time the market.", "الدرس 4 — التطهير والزكاة بحاسبات الأداة خطوة بخطوة": "Lesson 4 — Purification and Zakat with the tool's calculators, step by step", "الهدف: كل توزيع يصلك من سهم أو صندوق مختلط له نصيب تطهير، ومالك كله له زكاة بحسب قصده.": "Goal: every distribution from a mixed stock or fund carries a purification share, and all your wealth carries Zakat by intention.", "عند وصول توزيع فعلي، افتح حاسبة التطهير وأدخل التوزيع ونسبة الدخل غير المشروع أو عامل الصندوق المنشور فقط.": "When an actual distribution arrives, open the purification calculator and enter the distribution with the non-compliant income ratio or the fund's published factor only.", "مبلغ التطهير يُتبرع به ولا يُنتفع به، وسجّله بتاريخه حتى لا يختلط بمالك الحلال.": "The purification amount is donated and never benefited from; record it with its date so it never mixes with your halal money.", "للزكاة افتح حاسبة زكاة المال، واعلم أن أسهم التداول تُزكّى بقيمتها السوقية، وأسهم الاستثمار الطويل فيها تفصيل عند أهل العلم.": "For Zakat open the wealth Zakat calculator, and know trading shares are zakated at market value while long-term investment shares carry scholarly detail.", "مثال افتراضي تعليمي: توزيع 5,000 من سهم نسبة دخله غير المشروع 1.08% يعني تطهير 54 بالضبط، وهو نفس حساب الحاسبة.": "Hypothetical teaching example: a 5,000 distribution from a stock with 1.08% non-compliant income means exactly 54 of purification, the same as the calculator.", "تمرينك الآن: جرّب حاسبة التطهير بالمثال نفسه وتأكد أن الناتج 54، ثم جرّب حاسبة الزكاة بأرقام افتراضية.": "Your exercise now: try the purification calculator with the same example and confirm the result is 54, then try the Zakat calculator with hypothetical figures.", "افتح حاسبة التطهير": "Open the purification calculator", "سؤال تحقق: وصلك توزيع من صندوق شرعي مختلط، متى تحسب التطهير؟": "Check question: a distribution arrived from a mixed Sharia fund — when do you compute purification?", "عند التوزيع الفعلي وبعامل الصندوق المنشور بتاريخه": "At the actual distribution, using the fund's published factor with its date", "عند شراء الصندوق قبل أي توزيع": "When buying the fund, before any distribution", "لا تطهير على الصناديق أبدًا": "Funds never need purification", "التطهير مرتبط بتوزيع فعلي وصل إليك وبعامل منشور، لا برقم مخترع ولا بتوقع.": "Purification attaches to an actual distribution you received and a published factor, never an invented figure or a forecast.", "الدرس 5 — إدارة المخاطر: حفظ رأس المال أولًا": "Lesson 5 — Risk management: capital preservation first", "الهدف: تبقى في اللعبة مهما حدث، لأن خسارة كبيرة تحتاج ربحًا أكبر بكثير لتعويضها.": "Goal: stay in the game whatever happens, because a large loss needs a far larger gain to recover.", "لا تضع مالًا تحتاجه قريبًا أو لا تتحمل خسارته في السوق أصلًا، واحتفظ باحتياطي نقدي خارج الاستثمار.": "Never put money you need soon or cannot afford to lose into the market at all, and keep a cash reserve outside investing.", "نوّع بين أسهم وصناديق ونقد، ولا يتجاوز مركز واحد وزنًا يهدد خطتك كلها إن سقط.": "Diversify across stocks, funds and cash, and let no single position weigh enough to threaten your whole plan if it falls.", "اكتب قواعدك قبل الشراء: متى تراجع، ومتى تخرج، وكم أقصى هبوط تتحمله دون تغيير الخطة.": "Write your rules before buying: when you review, when you exit, and the deepest fall you can bear without changing the plan.", "مثال افتراضي تعليمي: خسارة 50% من 100,000 تترك 50,000، والعودة إلى 100,000 تحتاج ربح 100% لا 50%، لذلك تجنب الخسارة الكبيرة أهم من مطاردة الربح.": "Hypothetical teaching example: a 50% loss on 100,000 leaves 50,000, and returning to 100,000 needs a 100% gain, not 50% — avoiding the big loss matters more than chasing profit.", "تمرينك الآن: اكتب ثلاث قواعد مخاطر لنفسك، وحدد أكبر وزن تقبله لمركز واحد في خطتك الافتراضية.": "Your exercise now: write three risk rules for yourself, and set the largest weight you accept for one position in your hypothetical plan.", "راجع قسم الصناديق الشرعية": "Review the Sharia funds section", "سؤال تحقق: خسرت محفظة 50%، كم تحتاج من الربح لتعود كما كانت؟": "Check question: a portfolio lost 50% — how much gain does it need to return to where it was?", "50% فقط": "Only 50%", "100% لأن القاعدة صارت نصف ما كانت": "100%, because the base became half of what it was", "25% مع الوقت": "25% over time", "النسبة تُحسب من القاعدة الجديدة الأصغر، ولهذا حفظ رأس المال يسبق طلب النمو.": "The percentage is computed on the new smaller base, which is why preserving capital precedes seeking growth.", "الدرس 6 — أخطاء المبتدئين التي تكلف أكثر من السوق": "Lesson 6 — Beginner mistakes that cost more than the market", "الهدف: تعرف الأخطاء الشائعة قبل أن تدفع ثمنها من مالك.": "Goal: know the common mistakes before paying for them with your money.", "شراء سهم لأن سعره صعد أو لأن مشهورًا ذكره، بلا فرز شرعي وبلا خطة وبلا موعد هدف.": "Buying a stock because its price rose or a celebrity mentioned it, with no Sharia screening, no plan and no goal date.", "وضع كل المال في مركز واحد، أو مال محتاج قريبًا، ثم البيع مذعورًا عند أول هبوط.": "Putting all the money in one position, or money needed soon, then panic-selling at the first fall.", "تصديق وعد ربح مضمون أو ثابت، فلا استثمار شرعي ولا غيره يضمن الربح، والضمان علامة خطر.": "Believing a guaranteed or fixed profit promise; no investment, Sharia or otherwise, guarantees profit, and a guarantee is a danger sign.", "مثال افتراضي تعليمي: مبتدئ وضع 80,000 كلها في سهم واحد هبط 40% فصارت 48,000 وباع مذعورًا، بينما خطة موزعة كانت ستجعل نفس الهبوط أثرًا محدودًا على جزء من المال فقط.": "Hypothetical teaching example: a beginner put all 80,000 in one stock that fell 40% to 48,000 and panic-sold, while a diversified plan would have confined the same fall to part of the money.", "تمرينك الآن: راجع قائمة فحص الشريك والعلامات الحمراء في مالك الحلال، واكتب خطأين ستتجنبهما صراحة في خطتك.": "Your exercise now: review the partner checklist and red flags in Halal Owner, and write two mistakes you will explicitly avoid in your plan.", "افتح مسار مالك الحلال": "Open the Halal Owner track", "سؤال تحقق: عرض عليك أحدهم ربحًا ثابتًا مضمونًا شهريًا بلا مخاطرة، ما التصرف الصحيح؟": "Check question: someone offers you a fixed guaranteed monthly profit with no risk — what is right?", "ابدأ بمبلغ صغير للتجربة": "Start with a small amount to test", "ارفض وابتعد، فالضمان علامة خطر لا فرصة": "Refuse and walk away; a guarantee is a danger sign, not an opportunity", "اطلب نسبة أعلى قبل الدخول": "Ask for a higher rate before joining", "الربح في الاستثمار الحقيقي غير مضمون أبدًا، ومن يضمنه إما يجهل أو يخدع.": "Profit in real investing is never guaranteed; whoever guarantees it either does not know or is deceiving.", "الدرس 7 — تدرّب ورقيًا أولًا، ولا مال حقيقي قبل الإتقان": "Lesson 7 — Practice on paper first; no real money before mastery", "الهدف: تخطئ بمال افتراضي وتتعلم، قبل أن تخطئ بمالك الحقيقي.": "Goal: make your mistakes with virtual money and learn, before making them with real money.", "شغّل محفظة ورقية بخطتك نفسها: نفس الأفق والتوزيع والدفعات، وسجّل كل قرار وسببه بتاريخه.": "Run a paper portfolio with your own plan: same horizon, allocation and tranches, and log every decision with its reason and date.", "راجع النتيجة بصدق شهريًا: هل التزمت قواعدك، وأين خالفتها، وهل خالفتها خوفًا أم طمعًا؟": "Review the result honestly each month: did you follow your rules, where did you break them, and was it fear or greed?", "لا تنتقل لمال حقيقي إلا بعد سجل ورقي ممتد والتزام مثبت، وبمبلغ صغير تتحمل خسارته كاملة.": "Move to real money only after an extended paper record and proven discipline, with a small amount you can afford to lose entirely.", "مثال افتراضي تعليمي: متدرب ورقي خالف خطته وباع مذعورًا مرتين في ثلاثة أشهر، فاكتشف أن مشكلته انفعال لا تحليل، وعالجها بلا خسارة حقيقية واحدة.": "Hypothetical teaching example: a paper trainee broke his plan and panic-sold twice in three months, discovering his problem was emotion not analysis, and fixed it without one real loss.", "تمرينك الآن: افتح محفظتك الورقية وابدأ جلسة تدريب بخطة أفق واحد، وسجّل أول قرار وسببه.": "Your exercise now: open your paper portfolio, start a training session with one horizon plan, and log your first decision and its reason.", "افتح المحفظة الورقية للتدريب": "Open the paper portfolio for training", "سؤال تحقق: ربحت محفظتك الورقية شهرًا واحدًا، هل تنتقل بكل مالك الحقيقي؟": "Check question: your paper portfolio gained for one month — do you move all your real money in?", "نعم، فالنتيجة أثبتت الطريقة": "Yes, the result proved the method", "لا، شهر واحد لا يثبت شيئًا، والسجل الممتد والالتزام أولًا ثم مبلغ صغير": "No; one month proves nothing — an extended record and discipline first, then a small amount", "نعم إن كان الربح كبيرًا": "Yes if the gain was large", "شهر واحد قد يكون حظ سوق صاعد، والإثبات يحتاج زمنًا وظروفًا مختلفة والتزامًا موثقًا.": "One month may be a rising market's luck; proof needs time, varied conditions and documented discipline.", "الكورس العملي — طبّق بنفسك خطوة بخطوة": "The practical course — apply it yourself, step by step", "سبعة دروس قصيرة تنقلك من فرز السهم إلى خطة استثمار وتدريب ورقي، كل درس بشرح ومثال افتراضي معلن وتمرين داخل الأداة وسؤال تحقق.": "Seven short lessons taking you from screening a stock to an investment plan and paper training, each with an explanation, a declared hypothetical example, an in-tool exercise and a check question.", "تعليم عام فقط — ليست توصية شخصية ولا فتوى ولا وعد عائد، والأمثلة أرقام افتراضية للشرح لا عروض ولا نتائج متوقعة.": "General education only — not personal advice, not a fatwa and no return promise; examples are hypothetical figures for explanation, not offers or expected results.", "تقدمك في الكورس:": "Your course progress:", "دروس مكتملة": "lessons completed", "علّم الدرس مكتملًا": "Mark lesson complete", "الدرس مكتمل — اضغط للإلغاء": "Lesson complete — tap to undo", "أحسنت، إجابة صحيحة.": "Well done, correct answer.", "ليست الإجابة الصحيحة، اقرأ التوضيح وحاول فهم السبب.": "Not the correct answer; read the explanation and understand the reason.", "تمرين تطبيقي داخل الأداة": "Hands-on exercise inside the tool", "كورس عملي": "Practical course", "معاينة v29 — قبل الإطلاق": "Preview v29 — before launch"};
Object.assign(DICT, {"أسواقنا الثلاثة":"Our three markets","أمريكا والسعودية ومصر بلقطة حقيقية واحدة موثقة ووحدة مراقبة الكريبتو":"US, Saudi Arabia and Egypt in one documented snapshot, plus the crypto watch unit","أمريكا والسعودية ومصر بلقطة موثقة ووحدة الكريبتو":"US, Saudi Arabia and Egypt in a documented snapshot, plus the crypto unit","الأسواق":"Markets","صفحة مستقلة قصيرة — اختر وجهتك":"A short standalone page — choose your destination","كل حاسبة في صفحة مستقلة قصيرة — اختر وجهتك.":"Each calculator on its own short page — choose your destination.","كل الحاسبات":"All calculators","نسبة الدخل غير المشروع في التوزيعات المستلمة":"The non-permissible income share of distributions received","حاسبة شرعية مساعدة بالنصاب والحول":"A helpful Shariah calculator with nisab and hawl","مؤشر وحاسبة درجة الأرقام":"Index and numbers-score calculator","ثمانية أسئلة ودرجة الوعي":"Eight questions and an awareness score","اختبار الوعي المالي السريع — ثمانية أسئلة، ودرجته تظهر بجانب درجة الأرقام من صفحة حاسبة الذكاء المالي إن حسبتها.":"The quick financial awareness quiz — eight questions; its score appears beside the numbers score from the financial intelligence calculator page if you computed it.","دروس الكورس السبعة":"The seven course lessons","كل درس صفحة مستقلة — اختر وجهتك":"Each lesson on its own page — choose your destination","درس مستقل قصير بتمرين وسؤال تحقق":"A short standalone lesson with an exercise and a check question","← كل دروس الكورس":"← All course lessons","أقسام مالك الحلال":"Halal Wealth sections","كل قسم صفحة مستقلة — اختر وجهتك":"Each section on its own page — choose your destination","ثلاث صيغ شرعية بأمثلة وقائمة فحص الشريك":"Three Shariah contracts with examples and a partner checklist","قواعد الاستثمار: أرض وشقة":"Investment rules: land and apartments","خمسة أسئلة قبل الشراء والعائد الصافي":"Five questions before buying, and net yield","مشروع أو شراكة ومقارنة البدائل":"Projects, partnerships and comparing alternatives","بنفس المعايير الستة":"By the same six criteria","ثلاثة سيناريوهات وقائمة فحص قبل التوقيع":"Three scenarios and a pre-signing checklist","← مالك الحلال — كل الأقسام":"← Halal Wealth — all sections","المرابحة والمضاربة والمشاركة":"Murabaha, mudaraba and musharaka","قواعد الاستثمار العام: أرض وشقة":"General investment rules: land and apartments","الدخول في مشروع ومقارنة البدائل":"Entering a project and comparing alternatives","مثال المليون جنيه وقائمة الفحص":"The one-million-pound example and checklist","أقسام الرادار والمنهجيات":"Radar and methodology sections","تنبيهات انقلاب الحكم وقرب الانقلاب":"Verdict-flip and near-flip alerts","رموز أمريكا":"US symbols","رموز السعودية":"Saudi symbols","رموز مصر":"Egypt symbols","🇺🇸 رموز أمريكا — فرز AAOIFI 21":"US symbols — AAOIFI 21 screening","🇸🇦 رموز السعودية — المقاصد 2025":"Saudi symbols — Al-Maqasid 2025","🇪🇬 رموز مصر — مؤشر EGX33 Shariah":"Egypt symbols — EGX33 Shariah index","فرز AAOIFI 21 على بيانات SEC EDGAR":"AAOIFI 21 screening on SEC EDGAR data","دراسة المقاصد 2025 ومصدر ثانٍ موثق":"Al-Maqasid 2025 study and a documented second source","مؤشر EGX33 Shariah":"EGX33 Shariah index","مؤرخ ولا يُحذف":"Dated and never deleted","لماذا يختلف الحكم بين الجهات الأربع":"Why the ruling differs among the four bodies","← الرادار والمنهجيات — كل الأقسام":"← Radar and methodologies — all sections","رادار أمريكا":"US radar","رادار السعودية":"Saudi radar","رادار مصر":"Egypt radar","سجل تغيّرات الرادار":"Radar change log","كل قسم في صفحة مستقلة قصيرة — اختر وجهتك.":"Each section on its own short page — choose your destination.","أقسام الصناديق والخطط":"Funds and plans sections","محفظة ورقية منفصلة HLAL وSPUS":"A separate paper portfolio: HLAL and SPUS","قريب ومتوسط وبعيد بالشراء التدريجي":"Short, medium and long term with gradual buying","أقسام المحفظة":"Portfolio sections","محفظة افتراضية بسجل شفاف":"A virtual portfolio with a transparent log","نجربها علينا أولًا ببيانات تجريبية":"We try it on ourselves first with demo data","معاينة v39 — قبل الإطلاق":"Preview v39 — before launch","اختبار الوعي المالي":"Financial awareness quiz","مثال المليون جنيه":"The one-million-pound example","قائمة متابعتك":"Your watchlist","سجل التغيّرات":"Change log","الصناديق الشرعية":"Sharia funds","خطط الاستثمار":"Investment plans","التداول الورقي":"Paper trading","وضع العرض التجريبي":"Demo mode","الحاسبات":"Calculators","وحدة مراقبة الكريبتو":"Crypto watch unit","قراءة فقط من Binance بمنهجية مسودة موسومة":"Read-only from Binance, labelled draft methodology","أمريكا والسعودية ومصر بلقطة حقيقية واحدة موثقة":"US, Saudi Arabia and Egypt in one documented real snapshot","أكمل الأسئلة 5–8 ←":"Continue questions 5-8","الأسئلة 5–8 من اختبار الوعي المالي — إجاباتك الأولى محفوظة على جهازك.":"Questions 5-8 of the financial awareness quiz — your first answers are saved on your device.","قائمة فحص قبل التوقيع":"Pre-signing checklist","قبل أي توقيع على أرض أو شقة أو مشروع":"Before signing for land, an apartment or a project","منهجية واحدة في صفحة مستقلة قصيرة":"One methodology on its own short page","المنهجيات الأربع":"The four methodologies","كل جهة صفحة مستقلة — اختر وجهتك":"Each body on its own page — choose your destination","← مقارنة المنهجيات — كل الجهات":"← Methodology comparison — all bodies","ثلاثة سيناريوهات تعليمية":"Three educational scenarios","أيوفي AAOIFI — المعيار الشرعي 21":"AAOIFI — Shariah Standard 21","هيئة الراجحي المالية الشرعية":"Al Rajhi Financial Sharia Board","مركز المقاصد — دراسة 2025":"Al-Maqasid Centre — 2025 study","مؤشر EGX33 Shariah — البورصة المصرية":"EGX33 Shariah index — the Egyptian Exchange","كل رمز صفحة مستقلة قصيرة ببطاقة حكمه — اختر وجهتك":"Each symbol on its own short page with its verdict card — choose your destination"});
Object.assign(DICT, {"افتح صفحة الرسم البياني كاملة":"Open the full chart page","افتح صفحة كاملة":"Open the full page","الرسم تاريخي تعليمي من بيانات محفوظة — الحركة فيه حركةُ رسمٍ تدريجية عند التحميل فقط، وليست تحديث أسعار حيًا.":"The chart is historical and educational from saved data — the movement in it is only gradual chart movement on loading, not a live price update.","رجوع":"Back","تقديم":"Forward","رجوع للصفحة السابقة":"Back to previous page","تقديم للصفحة التالية":"Forward to next page","التنقل في المتصفح":"Browser navigation","افتح القسم ▾":"Open section ▾","أغلق القسم ▴":"Close section ▴","اختر النشاط الأساسي للشركة…":"Choose the company core activity…","نشاط مباح":"Permissible activity","نشاط محرم (يُستبعد مباشرة)":"Prohibited activity (excluded at once)","تقنية وبرمجيات":"Technology and software","تجارة وتجزئة":"Trade and retail","صناعة وتصنيع":"Industry and manufacturing","خدمات مباحة":"Permissible services","مباح — أخرى":"Permissible — other","خمور":"Alcohol","اختر النشاط الذي يدرّ معظم دخل الشركة. النشاط المحرم يُستبعد فورًا قبل النسب، والمباح يكمل فحص النسب المالية الثلاث.":"Choose the activity that earns most of the company income. A prohibited activity is excluded at once before the ratios; a permissible one continues to the three financial ratio checks.","أهلًا بيك في تحرّي تريدنج":"Welcome to Taharri Trading","اكتب رقمك السري عشان تفتح تحرّي تريدنج. لو نسيته، إعادة التعيين بتمسح بيانات التطبيق على الجهاز ده (ومنها أي محفظة ورقية) ومفيش استرجاع لها.":"Enter your PIN to open Taharri Trading. If you forget it, resetting wipes this device app data (including any paper portfolio) with no recovery.","ابحث عن رمز، شركة أو قطاع…":"Search a symbol, company or sector…","الباقات":"Plans","تسجيل الدخول":"Sign in","أهلًا بيك في تحرّي تريدنج":"Welcome to Taharri Trading","تحرّي تريدنج — منصة التداول الشرعي":"Taharri Trading — Sharia Trading Platform","منصة التداول الشرعي":"Sharia Trading Platform","ملخص الأسواق الثلاثة وشريط الأسعار ولوحة القرار": "Summary of our three markets, price tape and decision board", "شموع الرمز المرجعي من بيانات حقيقية محفوظة": "Reference-symbol candles from stored real data", "حكم AAOIFI 21 بالأرقام وبطاقة قابلة للتدقيق": "AAOIFI 21 verdict by the numbers with an auditable card", "محفظة تدريب ورقية ووضع Demo بلا مال حقيقي": "Paper training portfolio and Demo mode, no real money", "محرك V4 الورقي وقواعد حفظ رأس المال": "The V4 paper engine and capital-preservation rules", "الصناديق وخطط الاستثمار": "Funds and investment plans", "صناديق شرعية وخطط قريب ومتوسط وبعيد": "Sharia funds and short, medium and long plans", "قائمتا السعودية ومصر بمصدرهما وتاريخهما": "Saudi and Egypt lists with source and date", "الرادار والمنهجيات": "Radar and methodologies", "رادار انقلاب الحكم ومقارنة المنهجيات": "Verdict-flip radar and methodology comparison", "من الادخار إلى الاستثمار وقواعد الاستثمار العام": "From saving to investing, plus general investment rules", "سبعة دروس قصيرة بتمرين وسؤال تحقق": "Seven short lessons with an exercise and a check question", "تطهير الأسهم وزكاة المال والذكاء المالي": "Stock purification, zakat on wealth and financial intelligence", "عناوين أسواقنا بمصدرها وتاريخها": "Headlines for our markets with source and date", "الكورس العملي": "Practical course", "كل صفحات المنصة": "All platform pages", "كل صفحة مستقلة — اختر وجهتك": "Each page stands alone — choose your destination", "معاينة v37 — قبل الإطلاق": "Preview v37 — before launch", "الصناديق": "Funds", "القوائم": "Lists", "الرادار": "Radar", "الكورس": "Course", "الحاسبات": "Calculators", "الأخبار": "News", "المحفظة الورقية": "Paper portfolio", "صفحة التعريف وقائمة الانتظار": "About page and waitlist", "الخصوصية بالإنجليزية": "Privacy (English)", "الشروط بالإنجليزية": "Terms (English)"});
var KEYS = Object.keys(DICT).filter(function(k){return k.length>=4;}).sort(function(a,b){return b.length-a.length;});
var AR = /[\u0600-\u06FF]/;
var ATTRS = ["placeholder","title","aria-label","alt","data-label"];
function ago(n, unit){ return n + " " + unit + (n === "1" ? "" : "s") + " ago"; }
function tr(s){
  if(!s) return s;
  var out = s;
  if(AR.test(out)){
    var t = out.trim();
    if(DICT[t]) out = out.replace(t, DICT[t]);
    else { for(var i=0;i<KEYS.length;i++){ var k=KEYS[i]; if(out.indexOf(k)>-1) out = out.split(k).join(DICT[k]); } }
    /* dynamic residues the >=4-char dictionary pass cannot reach */
    out = out.replace(/قبل\s+(\d+)\s+minute\b/g, function(m,n){ return ago(n,"minute"); });
    out = out.replace(/قبل\s+(\d+)\s+hour\b/g, function(m,n){ return ago(n,"hour"); });
    out = out.replace(/قبل\s+(\d+)\s+[Dd]ay\b/g, function(m,n){ return ago(n,"day"); });
    out = out.replace(/sessions of\s+/g, "sessions from ");
    out = out.replace(/(^|\s)إلى(?=\s|$)/g, "$1to");
    out = out.replace(/(^|\s)قبل(?=\s|$)/g, "$1before");
  }
  out = out.replace(/٪/g, "%");
  return out;
}
function trAttrs(el){
  if(!el.getAttribute) return;
  for(var i=0;i<ATTRS.length;i++){
    var v = el.getAttribute(ATTRS[i]);
    if(v && AR.test(v)){ var nv = tr(v); if(nv !== v) el.setAttribute(ATTRS[i], nv); }
  }
}
function walk(root){
  if(root.nodeType === 1) trAttrs(root);
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  var n; while(n = w.nextNode()){ if(AR.test(n.nodeValue)) n.nodeValue = tr(n.nodeValue); }
  var els = root.querySelectorAll ? root.querySelectorAll("[placeholder],[title],[aria-label],[alt],[data-label]") : [];
  for(var i=0;i<els.length;i++) trAttrs(els[i]);
}
var lang = "ar";
try{ lang = localStorage.getItem("hvi-lang") || "ar"; }catch(e){}
if(/[?&]lang=en/.test(location.search)) lang = "en";
if(/[?&]lang=ar/.test(location.search)) lang = "ar";
var btn = document.createElement("button");
btn.id = "hviLangToggle"; btn.type = "button";
btn.textContent = lang === "en" ? "عربي" : "English";
btn.setAttribute("aria-label", lang === "en" ? "Switch to Arabic" : "Switch to English");
btn.onclick = function(){
  var next = lang === "en" ? "ar" : "en";
  try{ localStorage.setItem("hvi-lang", next); }catch(e){}
  location.search = "?lang=" + next;
};
function apply(){
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
  var host = document.querySelector("header .wrap") || document.querySelector("header") || document.body;
  host.appendChild(btn);
  if(lang !== "en") return;
  document.title = tr(document.title);
  walk(document.body);
  var obs = new MutationObserver(function(muts){
    muts.forEach(function(m){
      if(m.type === "attributes"){ trAttrs(m.target); return; }
      m.addedNodes.forEach(function(node){
        if(node.nodeType === 3 && AR.test(node.nodeValue)) node.nodeValue = tr(node.nodeValue);
        else if(node.nodeType === 1 && node.id !== "hviLangToggle") walk(node);
      });
      if(m.type === "characterData" && AR.test(m.target.nodeValue)) m.target.nodeValue = tr(m.target.nodeValue);
    });
  });
  obs.observe(document.body, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:ATTRS});
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply); else apply();
/* --- v23 service-worker update safety (presentation/update only) --- */
if("serviceWorker" in navigator){
  var hadController = !!navigator.serviceWorker.controller;
  var reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", function(){
    if(!hadController || reloaded) return;
    try{
      if(sessionStorage.getItem("hvi-sw-reloaded-v23")) return;
      sessionStorage.setItem("hvi-sw-reloaded-v23", "1");
    }catch(e){}
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker.register("sw.js", {updateViaCache:"none"})
    .then(function(reg){ if(reg && reg.update) reg.update().catch(function(){}); })
    .catch(function(){});
}
})();

;

/* v29 practical course: progress on device + quiz check (education only) */
(function(){
  var KEY = "hvi-course-v1";
  function load(){ try{ return JSON.parse(localStorage.getItem(KEY) || "{}"); }catch(e){ return {}; } }
  function save(s){ try{ localStorage.setItem(KEY, JSON.stringify(s)); }catch(e){} }
  function refresh(){
    var s = load(), n = 0;
    for(var k in s){ if(s[k]) n++; } /* v38: lessons on own pages; count stored */
    document.querySelectorAll(".course-done").forEach(function(b){
      var done = !!s[b.getAttribute("data-lesson")];
      b.textContent = done ? "الدرس مكتمل — اضغط للإلغاء" : "علّم الدرس مكتملًا";
      var art = b.closest(".course-lesson");
      if(art) art.classList.toggle("done", done);
    });
    var num = document.getElementById("courseProgNum");
    if(num) num.textContent = n + " / 7";
    var bar = document.getElementById("courseProgBar");
    if(bar) bar.style.width = Math.round(n / 7 * 100) + "%";
  }
  document.querySelectorAll(".course-done").forEach(function(b){
    b.addEventListener("click", function(){
      var s = load(), k = b.getAttribute("data-lesson");
      if(s[k]) delete s[k]; else s[k] = 1;
      save(s); refresh();
    });
  });
  document.querySelectorAll(".course-quiz").forEach(function(q){
    var correct = parseInt(q.getAttribute("data-correct"), 10);
    q.querySelectorAll(".course-opt").forEach(function(opt){
      opt.addEventListener("click", function(){
        var i = parseInt(opt.getAttribute("data-i"), 10);
        q.querySelectorAll(".course-opt").forEach(function(o){ o.classList.remove("right","wrong"); });
        opt.classList.add(i === correct ? "right" : "wrong");
        var fb = q.querySelector(".course-feedback");
        fb.hidden = false;
        fb.textContent = i === correct ? "أحسنت، إجابة صحيحة." : "ليست الإجابة الصحيحة، اقرأ التوضيح وحاول فهم السبب.";
        q.querySelector(".course-why").hidden = false;
      });
    });
  });
  refresh();
})();


;(function(){var i=document.getElementById('topSearch');if(!i)return;
/* v35 search: visible results, clickable, Enter opens first match (Arabic + English) */
var pages=[
 ['الأسواق markets','index.html','الأسواق','Markets'],
 ['الرسم البياني chart شموع','chart.html','الرسم البياني','Chart'],
 ['الفرز screen شرعي حكم','screen.html','الفرز الشرعي','Shariah screening'],
 ['المحفظة portfolio ورقية','portfolio.html','المحفظة الورقية','Paper portfolio'],
 ['التشغيل auto آلي','auto.html','التشغيل الآلي','Automated trading'],
 ['الصناديق funds استثمار','funds.html','الصناديق','Funds'],
 ['القوائم lists مرجعية','lists.html','القوائم المرجعية','Reference lists'],
 ['الرادار radar منهجيات انقلاب','radar.html','الرادار والمنهجيات','Radar and methodologies'],
 ['مالك الحلال learn ادخار استثمار','learn.html','مالك الحلال','Halal Wealth'],
 ['الكورس course دروس','course.html','الكورس العملي','Practical course'],
 ['الحاسبات calculators زكاة تطهير ذكاء مالي','calculators.html','الحاسبات — زكاة وتطهير','Calculators — zakat and purification'],
 ['الأخبار news','news.html','الأخبار','News'],
 ['أسواقنا الثلاثة markets أمريكا السعودية مصر كريبتو','markets.html','أسواقنا الثلاثة','Our three markets'],
 ['حاسبة التطهير purify purification','purify.html','حاسبة التطهير','Purification calculator'],
 ['زكاة المال zakat','zakat.html','زكاة المال','Zakat on wealth'],
 ['الذكاء المالي fiq financial intelligence','fiq.html','الذكاء المالي','Financial intelligence'],
 ['اختبار الوعي المالي quiz awareness','fiq-quiz.html','اختبار الوعي المالي','Financial awareness quiz'],
 ['قائمة متابعتك watchlist radar','radar-watch.html','قائمة متابعتك','Your watchlist'],
 ['رادار أمريكا radar US','radar-us.html','رموز أمريكا','US symbols'],
 ['رادار السعودية radar Saudi','radar-sa.html','رموز السعودية','Saudi symbols'],
 ['رادار مصر radar Egypt','radar-eg.html','رموز مصر','Egypt symbols'],
 ['سجل تغيّرات الرادار log','radar-log.html','سجل التغيّرات','Change log'],
 ['مقارنة المنهجيات methods methodologies','methods.html','مقارنة المنهجيات','Methodology comparison'],
 ['المرابحة المضاربة المشاركة contracts murabaha','learn-contracts.html','المرابحة والمضاربة والمشاركة','Murabaha, mudaraba and musharaka'],
 ['قواعد الاستثمار أرض شقة rules property','learn-rules.html','قواعد الاستثمار: أرض وشقة','Investment rules: land and apartments'],
 ['مشروع شراكة مقارنة البدائل project','learn-project.html','مشروع أو شراكة ومقارنة البدائل','Projects, partnerships and alternatives'],
 ['مثال المليون جنيه million','learn-million.html','مثال المليون جنيه','The one-million-pound example'],
 ['الصناديق الشرعية funds HLAL SPUS','sharia-funds.html','الصناديق الشرعية','Sharia funds'],
 ['خطط الاستثمار invest plans','invest-plans.html','خطط الاستثمار','Investment plans'],
 ['التداول الورقي paper portfolio','paper.html','التداول الورقي','Paper trading'],
 ['وضع العرض التجريبي demo','demo.html','وضع العرض التجريبي','Demo mode'],
 ['الدرس 1 course lesson 1','course-1.html','الدرس 1','Lesson 1'],
 ['الدرس 2 course lesson 2','course-2.html','الدرس 2','Lesson 2'],
 ['الدرس 3 course lesson 3','course-3.html','الدرس 3','Lesson 3'],
 ['الدرس 4 course lesson 4','course-4.html','الدرس 4','Lesson 4'],
 ['الدرس 5 course lesson 5','course-5.html','الدرس 5','Lesson 5'],
 ['الدرس 6 course lesson 6','course-6.html','الدرس 6','Lesson 6'],
 ['الدرس 7 course lesson 7','course-7.html','الدرس 7','Lesson 7'],
 ['الباقات pricing خطط اشتراك','pricing.html','الباقات','Plans'],
 ['تسجيل الدخول login جوجل فيسبوك','login.html','تسجيل الدخول','Sign in'],
 ['صفحة التعريف landing قائمة انتظار','landing.html','صفحة التعريف وقائمة الانتظار','About page and waitlist']];
function norm(s){return String(s||'').toLowerCase().replace(/[\u064B-\u0652]/g,'').replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').trim();}
var en=/[?&]lang=en/.test(location.search)||document.documentElement.lang==='en';
var box=document.createElement('div');box.id='searchResults';box.className='search-results';box.hidden=true;
i.closest('.top-search').appendChild(box);
function matches(q){q=norm(q);if(!q)return[];return pages.filter(function(p){return norm(p[0]).indexOf(q)>-1||q.split(' ').some(function(w){return w.length>2&&norm(p[0]).indexOf(w)>-1;});});}
function render(){var q=i.value.trim();var m=matches(q);
 if(!q){box.hidden=true;box.innerHTML='';return;}
 box.hidden=false;
 box.innerHTML=m.length?m.map(function(p){return '<a class="search-hit" href="'+p[1]+'">'+(en?p[3]:p[2])+'</a>';}).join('')
  :'<div class="search-none">'+(en?'No matching page — try: screening, zakat, plans':'لا صفحة مطابقة — جرّب: فرز، زكاة، باقات')+'</div>';}
i.addEventListener('input',render);
i.addEventListener('focus',render);
document.addEventListener('click',function(e){if(!box.contains(e.target)&&e.target!==i)box.hidden=true;});
i.addEventListener('keydown',function(e){if(e.key!=='Enter')return;e.preventDefault();var m=matches(i.value);
 if(m.length){location.href=m[0][1];}else{render();}});})();

/* v33: long educational content as short openable cards (zero deletion) */
(function(){
 function foldCard(titleEl, bodyNodes, grid){
   var card=document.createElement('div');card.className='fold-card';
   card.appendChild(titleEl);
   var body=document.createElement('div');body.className='fold-body';body.hidden=true;
   bodyNodes.forEach(function(n){body.appendChild(n)});
   var btn=document.createElement('button');btn.type='button';btn.className='fold-toggle';
   btn.textContent='+';btn.setAttribute('aria-expanded','false');
   btn.addEventListener('click',function(){body.hidden=!body.hidden;btn.textContent=body.hidden?'+':'−';btn.setAttribute('aria-expanded',String(!body.hidden))});
   card.appendChild(btn);card.appendChild(body);grid.appendChild(card);
 }
 function groupByH3(sec){
   if(!sec||sec.dataset.folded)return;sec.dataset.folded='1';
   var kids=Array.prototype.slice.call(sec.children);
   var firstH3=kids.findIndex(function(k){return k.tagName==='H3'});
   if(firstH3<0)return;
   var grid=document.createElement('div');grid.className='fold-grid';
   sec.insertBefore(grid,kids[firstH3]);
   var i=firstH3;
   while(i<kids.length){
     if(kids[i].tagName!=='H3'){grid.appendChild(kids[i]);i++;continue}
     var title=kids[i],body=[];i++;
     while(i<kids.length&&kids[i].tagName!=='H3'){body.push(kids[i]);i++}
     foldCard(title,body,grid);
   }
 }
 function foldArticles(sec){
   if(!sec||sec.dataset.folded)return;sec.dataset.folded='1';
   var arts=Array.prototype.slice.call(sec.querySelectorAll(':scope > article, :scope > div > article'));
   if(!arts.length)return;
   var grid=document.createElement('div');grid.className='fold-grid';
   arts[0].parentNode.insertBefore(grid,arts[0]);
   arts.forEach(function(a){
     var h=a.querySelector('h3')||a.firstElementChild;
     var rest=Array.prototype.slice.call(a.childNodes).filter(function(n){return n!==h});
     foldCard(h,rest,grid);a.remove();
   });
 }
 document.addEventListener('DOMContentLoaded',function(){
   ['sec-learn','sec-radar','sec-methods','sec-refs'].forEach(function(id){groupByH3(document.getElementById(id))});
   ['sec-course','sec-funds','sec-invest'].forEach(function(id){foldArticles(document.getElementById(id))});
 });
})();

/* v35: mobile shortening — foldable cards/sections (content kept, openable; desktop open) */
(function(){
 function isMobile(){return window.innerWidth<=767;}
 function toggleBtn(body){
   var en=document.documentElement.lang==='en';
   var btn=document.createElement('button');btn.type='button';btn.className='fold-toggle fold-toggle-v35';
   function paint(){btn.textContent=body.hidden?(en?'Open section ▾':'افتح القسم ▾'):(en?'Close section ▴':'أغلق القسم ▴');
     btn.setAttribute('aria-expanded',String(!body.hidden));}
   btn.addEventListener('click',function(){body.hidden=!body.hidden;paint();});
   body.hidden=isMobile();paint();return btn;
 }
 function foldCards(sel){
   document.querySelectorAll(sel).forEach(function(card){
     if(card.dataset.v35fold)return;card.dataset.v35fold='1';
     var h=card.querySelector('h3,h2');if(!h)return;
     var body=document.createElement('div');body.className='fold-body';
     Array.prototype.slice.call(card.childNodes).forEach(function(n){if(n!==h)body.appendChild(n);});
     card.appendChild(toggleBtn(body));card.appendChild(body);
   });
 }
 function foldSection(id,keepIntro){
   var sec=document.getElementById(id);if(!sec||sec.dataset.v35fold)return;sec.dataset.v35fold='1';
   var kids=Array.prototype.slice.call(sec.children);var keep=0;
   kids.forEach(function(k,i){if(k.tagName==='H2'||(keepIntro&&k.tagName==='P'&&i<3))keep=i+1;});
   if(keep>=kids.length)return;
   var body=document.createElement('div');body.className='fold-body';
   kids.slice(keep).forEach(function(k){body.appendChild(k);});
   sec.appendChild(toggleBtn(body));sec.appendChild(body);
 }
 function foldH3Groups(id){
   var sec=typeof id==='string'?document.getElementById(id):id;if(!sec)return;
   var kids=Array.prototype.slice.call(sec.children);var i=0;
   while(i<kids.length){
     if(kids[i].tagName!=='H3'){i++;continue;}
     var h=kids[i],body=document.createElement('div');body.className='fold-body';var j=i+1;
     while(j<kids.length&&kids[j].tagName!=='H3'){body.appendChild(kids[j]);j++;}
     if(body.childNodes.length){h.after(toggleBtn(body));h.after(body);}
     i=j;
   }
 }
 document.addEventListener('DOMContentLoaded',function(){
   foldCards('.learn-card');foldCards('.meth-card');foldCards('.mkt.crypto');
   foldH3Groups('sec-learn');foldH3Groups('sec-radar');
   document.querySelectorAll('#sec-learn .learn-check').forEach(function(el){foldH3Groups(el);});
   foldSection('sec-zakat',true);foldSection('sec-fiq',true);
   /* v36: home chart never folded — first screen on all sizes */
   var act=document.getElementById('coActivity'),hint=document.getElementById('coActivityHint');
   if(act&&hint){act.addEventListener('change',function(){
     var en=document.documentElement.lang==='en';var v=act.value;
     hint.textContent=!v?(en?'Choose the activity that earns most of the company income.':'اختر النشاط الذي يدرّ معظم دخل الشركة.')
       :(v.indexOf('permissible')===0?(en?'Permissible activity — the three AAOIFI ratio checks will decide.':'نشاط مباح — الحسم لنسب AAOIFI المالية الثلاث.')
       :(en?'Prohibited activity — excluded at once, before any ratio.':'نشاط محرم — يُستبعد فورًا قبل أي نسبة.'));
   });}
 });
})();

/* ===== أسعار أقرب للحي + نتائج ورقية حقيقية (2026-12-29) =====
   اختبار CORS فعلي من بيئة العمل 2026-12-29 (طلبات Origin: https://example.github.io):
   - CNBC Quote العام: 200 + Access-Control-Allow-Origin: * — أمريكا (أسهم/HLAL/SPUS/.SPX/.IXIC)
     ومصر (رموز .CA الأربعون + EGX30) بأسعار ووقت آخر تداول. السعودية غير موجودة فيه (code≠0 لكل الصيغ).
   - Binance data-api.binance.vision: 200 + ACAO * (api.binance.com رد 451 من موقع بيئة العمل بلا ACAO).
   - CoinGecko العام: 200 + ACAO * — احتياط الكريبتو بعد Binance.
   - Stooq CSV: مهلة قراءة متكررة من بيئة العمل — لم يثبت، فلم يُعتمد. Yahoo Chart: 200 بلا ACAO — محجوب متصفحيًا.
   - TradingView scanner للسعودية: مهلة + preflight لا يسمح Content-Type — لم يُعتمد.
   كلها مصادر عامة غير رسمية للبحث والمحاكاة الورقية فقط — ليست بيانات مرخّصة للبيع ولا بثًا لحظيًا مضمونًا؛
   عند فشل الجلب يبقى عرض اللقطة المؤرخة كما هو موسومًا. السعودية تبقى لقطة موسومة لعدم ثبوت مصدر CORS لها. */
(function () {
  var en = /[?&]lang=en/.test(location.search) ||
    (!/[?&]lang=ar/.test(location.search) && (function () { try { return localStorage.getItem("hvi-lang") === "en"; } catch (e) { return false; } })());
  function L(ar, enTxt) { return en ? enTxt : ar; }
  function esc2(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt2(n) { return Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function nowTime() { return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }); }

  /* ---------- CNBC: شريط الأسعار + بطاقات الأسواق + الرادار ---------- */
  var CNBC_MAP = { "^GSPC": ".SPX", "^IXIC": ".IXIC", "^CASE30": "EGX30" };
  function cnbcSymbol(sym, market) {
    if (CNBC_MAP[sym]) return CNBC_MAP[sym];
    if (market === "US") return sym;
    if (market === "EG") return sym + ".CA";
    return null; /* السعودية: لا مصدر CORS مثبت — تبقى اللقطة */
  }
  function cnbcFetch(symbols) {
    var url = "https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=" +
      encodeURIComponent(symbols.join("|")) + "&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json";
    return fetch(url).then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); })
      .then(function (j) {
        var out = {};
        ((j.FormattedQuoteResult || {}).FormattedQuote || []).forEach(function (q) {
          if (q.code === 0 && q.last != null) {
            out[q.symbol] = {
              price: parseFloat(String(q.last).replace(/,/g, "")),
              chgPct: parseFloat(String(q.change_pct || "0").replace(/[+%]/g, "")),
              prevClose: parseFloat(String(q.previous_day_closing || "").replace(/,/g, "")),
              currency: q.currencyCode || "", time: q.last_time || ""
            };
          }
        });
        return out;
      });
  }
  var snap = window.MARKET_SNAPSHOT;
  if (snap && snap.quotes && typeof fetch === "function") {
    var wanted = [], byCnbc = {};
    snap.quotes.forEach(function (q) {
      var cs = cnbcSymbol(q.symbol, q.market === "INDEX" ? (q.symbol === "^CASE30" ? "EG" : "US") : q.market);
      if (cs) { wanted.push(cs); byCnbc[cs] = q; }
    });
    /* رموز مصر في الرادار (ليست في لقطة الشريط) تُجلب معها لعرض سعرها في بطاقات الرادار */
    var radarEg = [];
    if (typeof RADAR_SNAPSHOT !== "undefined") {
      RADAR_SNAPSHOT.items.forEach(function (it) { if (it.market === "EG") radarEg.push(it.symbol + ".CA"); });
    }
    cnbcFetch(wanted.concat(radarEg)).then(function (quotes) {
      window.__cnbcQuotes = quotes;
      var got = wanted.filter(function (s) { return quotes[s]; });
      if (!got.length) return; /* تبقى اللقطة المؤرخة كما هي */
      var latest = got.map(function (s) { return quotes[s].time; }).sort().pop() || "";
      var tape = document.getElementById("tickerTape"), meta = document.getElementById("tapeMeta");
      if (tape) {
        var html = "";
        snap.quotes.forEach(function (q) {
          var cs = cnbcSymbol(q.symbol, q.market === "INDEX" ? (q.symbol === "^CASE30" ? "EG" : "US") : q.market);
          var live = cs && quotes[cs];
          var price = live ? live.price : q.price;
          var chg = live ? live.chgPct : (q.prevClose ? (q.price - q.prevClose) / q.prevClose * 100 : 0);
          html += '<span class="tick"><b>' + esc2(q.symbol) + "</b> " + fmt2(price) + " " + esc2(q.currency) +
            ' <span class="' + (chg >= 0 ? "up" : "down") + '">' + (chg >= 0 ? "+" : "") + chg.toFixed(2) + "%</span>" +
            (live ? "" : ' <span class="small">(' + L("لقطة", "snapshot") + ")</span>") + "</span>";
        });
        tape.innerHTML = html + html;
      }
      if (meta) meta.textContent = L(
        "أمريكا ومصر: جلب من CNBC Quote العام (غير رسمي — بحث/محاكاة ورقية فقط، قد يكون مؤجلًا وليس بيانات مرخّصة للبيع) · آخر جلب: " + nowTime() + " · وقت آخر سعر من المصدر: " + latest + " · السعودية: لقطة مؤرخة " + snap.fetchedAtISO + " (لا مصدر CORS مثبت لها بعد). عند تعذر الجلب تعود اللقطة كاملة.",
        "US & Egypt: fetched from the public CNBC Quote service (unofficial — research/paper simulation only, may be delayed, not licensed data for sale) · last fetch: " + nowTime() + " · latest source quote time: " + latest + " · Saudi Arabia: dated snapshot " + snap.fetchedAtISO + " (no proven CORS source yet). If fetching fails, the full snapshot returns.");
      [["us", ".SPX", "USD"], ["eg", "EGX30", "EGP"]].forEach(function (c) {
        var card = document.querySelector(".mkt." + c[0]), q = quotes[c[1]];
        if (!card || !q) return;
        var idx = card.querySelector(".idx"), chgEl = card.querySelector(".chg"), st = card.querySelector(".st");
        if (idx) idx.textContent = fmt2(q.price);
        if (chgEl) {
          chgEl.className = "chg " + (q.chgPct >= 0 ? "up" : "down");
          chgEl.textContent = (q.chgPct >= 0 ? "+" : "") + q.chgPct.toFixed(2) + "% " +
            L("عن إغلاق سابق", "vs previous close") + " " + fmt2(q.prevClose) + " " + c[2];
        }
        if (st) st.textContent = L(
          "جلب CNBC العام (غير رسمي، بحثي/ورقي، قد يكون مؤجلًا) — وقت سعر المصدر: " + q.time + " · آخر جلب: " + nowTime(),
          "Public CNBC fetch (unofficial, research/paper, may be delayed) — source quote time: " + q.time + " · last fetch: " + nowTime());
      });
      injectRadarPrices(quotes);
    }).catch(function () { /* فشل الجلب: تبقى اللقطة المؤرخة موسومة كما هي */ });
  }
  function injectRadarPrices(quotes) {
    quotes = quotes || window.__cnbcQuotes;
    if (!quotes) return;
    var rows = document.querySelectorAll(".radar-row");
    var market = document.body.getAttribute("data-radar-market");
    rows.forEach(function (row) {
      if (row.querySelector(".radar-live-price")) return;
      var symEl = row.querySelector(".sym");
      if (!symEl) return;
      var sym = symEl.textContent.trim();
      var mkt = market;
      if (!mkt) {
        var d = row.closest("details"), sum = d ? d.querySelector("summary").textContent : "";
        mkt = /السعودية|Saudi/.test(sum) ? "SA" : /مصر|Egypt/.test(sum) ? "EG" : "US";
      }
      var span = document.createElement("span");
      span.className = "radar-live-price small";
      if (mkt === "SA") {
        span.textContent = " · " + L("السعر: لقطة مؤرخة (لا مصدر CORS مثبت للسعودية)", "Price: dated snapshot (no proven CORS source for Saudi Arabia)");
        row.appendChild(span); return;
      }
      var q = quotes[mkt === "EG" ? sym + ".CA" : sym];
      if (!q) return;
      span.innerHTML = " · <b>" + fmt2(q.price) + " " + esc2(q.currency) + '</b> <span class="' +
        (q.chgPct >= 0 ? "up" : "down") + '">' + (q.chgPct >= 0 ? "+" : "") + q.chgPct.toFixed(2) + "%</span> (" +
        L("CNBC عام، وقت المصدر ", "public CNBC, source time ") + esc2(q.time) + ")";
      row.appendChild(span);
    });
  }
  if (typeof MutationObserver === "function") {
    ["radarMarkets", "radarWatched"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) new MutationObserver(function () { injectRadarPrices(); }).observe(el, { childList: true });
    });
  }

  /* ---------- الكريبتو: CoinGecko احتياطًا بعد Binance ---------- */
  if (typeof fetch === "function" && document.getElementById("cryptoRows")) {
    var cgTried = false;
    function cgFallback() {
      if (cgTried) return; cgTried = true;
      var ids = "bitcoin,ethereum,binancecoin,solana,ripple,cardano,dogecoin,chainlink";
      fetch("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=" + ids + "&order=market_cap_desc")
        .then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); })
        .then(function (arr) {
          if (!arr || !arr.length || typeof cryptoRender !== "function") return;
          var rows = arr.map(function (c) {
            return { name: c.name + " " + String(c.symbol || "").toUpperCase(), price: c.current_price,
              chg: c.price_change_percentage_24h, high: c.high_24h, low: c.low_24h, qv: c.total_volume };
          });
          cryptoRender(rows, L("جلب من CoinGecko العام (احتياط بعد تعذر Binance — قد يكون مؤجلًا، مراقبة فقط) — آخر جلب: ",
            "Fetched from public CoinGecko (fallback after Binance failed — may be delayed, monitoring only) — last fetch: ") + nowTime());
        }).catch(function () { /* تبقى لقطة Binance المؤرخة */ });
    }
    /* لحظة سقوط Binance للقطة هي زناد الاحتياط، مع فحص دوري احتياطي إن سبق السقوطُ هذا الكود */
    if (typeof cryptoSnapshot === "function") {
      var origSnap = cryptoSnapshot;
      cryptoSnapshot = function () { origSnap(); cgFallback(); };
    }
    var cgPolls = 0;
    var cgTimer = setInterval(function () {
      cgPolls++;
      var st = document.getElementById("cryptoStamp");
      if (!st || cgTried || cgPolls > 40) { clearInterval(cgTimer); return; }
      if (st.textContent.indexOf("لقطة بناء") >= 0 || st.textContent.indexOf("غير متاح") >= 0 ||
          st.textContent.indexOf("Saved build snapshot") >= 0) { clearInterval(cgTimer); cgFallback(); }
    }, 700);
  }

  /* ---------- لوحات الصفحات: نتائج ورقية حقيقية مؤرخة + تطهير منشور ---------- */
  var page = (location.pathname.split("/").pop() || "").toLowerCase();
  function panel(secId, html) {
    var sec = document.getElementById(secId);
    if (!sec) return null;
    var div = document.createElement("div");
    div.className = "result info"; div.style.marginTop = "10px"; div.innerHTML = html;
    sec.appendChild(div); return div;
  }
  var PAPER = {
    asOf: "2026-12-29",
    us: { equity: 100297.97, cash: 53328.92, realized: 452.26, sessions: 89, lastAt: "2026-12-29 10:52 UTC",
      holdings: [["AMZN", 43, 274.21, 274.04], ["META", 16, 736.89, 729.11], ["WMT", 96, 124.71, 124.33], ["COST", 11, 1051.81, 1053.08]] },
    sa: { equity: 100000, sessions: 36, lastAt: "2026-12-29 06:29 UTC", noteAr: "بلا مراكز — نظام تاسي هابط (9749.17 تحت متوسط 200 يوم 10705.14، إغلاق 2026-12-28) فالمحرك خارج السوق حفظًا لرأس المال",
      noteEn: "No positions — TASI regime is bearish (9,749.17 below its 200-day average 10,705.14, close 2026-12-28), so the engine stays out to preserve capital" },
    eg: { equity: 100000, sessions: 35, lastAt: "2026-12-29 06:30 UTC", noteAr: "بلا مراكز حاليًا", noteEn: "No current positions" },
    funds: { equity: 100000, sessions: 12, lastAt: "2026-12-29", noteAr: "بلا مراكز حاليًا", noteEn: "No current positions" }
  };
  function paperHtml() {
    var h = PAPER.us.holdings.map(function (x) {
      return "<li>" + x[0] + ": " + x[1] + " × " + L("متوسط تكلفة", "avg cost") + " " + fmt2(x[2]) + " · " +
        L("آخر سعر في اللقطة", "last snapshot price") + " " + fmt2(x[3]) + " USD</li>";
    }).join("");
    return "<b>" + L("نتائج المحرك الورقي الحقيقية عندنا — لقطة حالة مؤرخة " + PAPER.asOf + " (مال افتراضي 100,000 لكل محفظة، لا مال حقيقي ولا وعد بربح)",
      "Our real paper-engine results — dated state snapshot " + PAPER.asOf + " (virtual 100,000 per portfolio, no real money, no profit promise)") + "</b><ul>" +
      "<li>" + L("أمريكا", "US") + ": " + fmt2(PAPER.us.equity) + " USD (" + (PAPER.us.equity >= 100000 ? "+" : "") +
        ((PAPER.us.equity - 100000) / 1000).toFixed(2) + "%) · " + L("كاش", "cash") + " " + fmt2(PAPER.us.cash) +
        " · " + L("محقق", "realised") + " " + fmt2(PAPER.us.realized) + " · " + PAPER.us.sessions + " " + L("جلسة، آخرها", "sessions, last") + " " + PAPER.us.lastAt + "<ul>" + h + "</ul></li>" +
      "<li>" + L("السعودية", "Saudi Arabia") + ": " + fmt2(PAPER.sa.equity) + " SAR · " + PAPER.sa.sessions + " " + L("جلسة، آخرها", "sessions, last") + " " + PAPER.sa.lastAt + " — " + L(PAPER.sa.noteAr, PAPER.sa.noteEn) + "</li>" +
      "<li>" + L("مصر", "Egypt") + ": " + fmt2(PAPER.eg.equity) + " EGP · " + PAPER.eg.sessions + " " + L("جلسة، آخرها", "sessions, last") + " " + PAPER.eg.lastAt + " — " + L(PAPER.eg.noteAr, PAPER.eg.noteEn) + "</li>" +
      "<li>" + L("الصناديق الشرعية", "Shariah funds") + ": " + fmt2(PAPER.funds.equity) + " · " + PAPER.funds.sessions + " " + L("جلسة", "sessions") + " — " + L(PAPER.funds.noteAr, PAPER.funds.noteEn) + "</li></ul>" +
      '<span class="small">' + L("هذه نتائج محركَنا الورقي الفعلية كما سجّلتها ملفات حالته بتاريخها — تُعرض ربحًا أو خسارة كما هي، ولا تعني أداءً مستقبليًا. المحاكاة الاصطناعية بالأسفل منفصلة عنها وموسومة.",
        "These are our actual paper-engine results as recorded in its state files on that date — shown profit or loss as-is, implying no future performance. The synthetic simulation below is separate and labelled.") + "</span>";
  }
  if (page === "auto.html") panel("sec-auto", paperHtml());
  if (page === "demo.html") {
    var sec = document.getElementById("sec-demo");
    if (sec) {
      var p = sec.querySelector("p.small");
      if (p) p.innerHTML = L(
        "شركات حقيقية بنسب فرزها الموثقة من SEC EDGAR (لقطة رادار 2026-12-13) — <span class='demo-tag'>المبالغ مُطبَّعة لتظهر النسب الحقيقية في النموذج؛ ورقي/تعليمي فقط</span>.",
        "Real companies with their documented SEC EDGAR screening ratios (radar snapshot 2026-12-13) — <span class='demo-tag'>amounts normalised so the real ratios show in the form; paper/educational only</span>.");
      var btn = sec.querySelector("button.demo");
      if (btn) btn.textContent = L("تشغيل Demo بنسب NVIDIA الحقيقية", "Run Demo with NVIDIA's real ratios");
    }
    panel("sec-demo", paperHtml());
  }
  if (page === "news.html") {
    panel("sec-news", '<span class="small">' + L(
      "سلسلة الجلب: GDELT أولًا، ثم خلاصات RSS المسموح بها متصفحيًا (CNBC + MarketWatch لأمريكا، Saudi Gazette للسعودية — ثبت سماحها بـCORS في اختبار 2026-12-29)، ثم اللقطة المحفوظة المؤرخة. خلاصات Investing.com والوطن وأخبار24 وArab News والبورصة وDaily News Egypt وCointelegraph لا ترسل ترويسة CORS فيحجبها المتصفح، فاستُبعدت من الجلب المباشر وتدخل عناوينها عبر لقطاتنا المؤرخة فقط.",
      "Fetch chain: GDELT first, then browser-permitted RSS feeds (CNBC + MarketWatch for the US, Saudi Gazette for Saudi Arabia — CORS verified 2026-12-29), then the dated saved snapshot. Investing.com, Al Watan, Akhbar24, Arab News, Al Borsa, Daily News Egypt and Cointelegraph send no CORS header, so browsers block them; they are excluded from direct fetching and their headlines enter only via our dated snapshots.") + "</span>");
  }
  if (page === "purify.html") {
    var SA_PUR = [
      ["1211", "معادن", "Maaden", 0.21], ["2010", "سابك", "SABIC", 0.39],
      ["2020", "سابك للمغذيات الزراعية", "SABIC Agri-Nutrients", 0.02], ["2222", "أرامكو السعودية (تطهير احتياطي)", "Saudi Aramco (precautionary)", 0.05],
      ["2280", "المراعي", "Almarai", 0.02], ["4002", "المواساة", "Mouwasat", 0.14],
      ["5110", "السعودية للطاقة", "Saudi Electricity", 0.04], ["7010", "الاتصالات السعودية stc", "stc", 0.03]
    ];
    var opts = SA_PUR.map(function (x, i) {
      return '<option value="' + i + '">' + x[0] + " — " + esc2(en ? x[2] : x[1]) + " · " + x[3].toFixed(2) + " SAR/" + L("سهم سنويًا", "share/year") + "</option>";
    }).join("");
    var div = panel("sec-purify",
      "<b>" + L("مبالغ التطهير السعودية المنشورة لكل سهم — احسب مباشرة", "Published Saudi purification amounts per share — calculate directly") + "</b>" +
      '<div class="grid"><div><label>' + L("السهم (المبلغ المنشور)", "Share (published amount)") + '</label><select id="purSaSym">' + opts + "</select></div>" +
      "<div><label>" + L("عدد أسهمك", "Your shares") + '</label><input id="purSaShares" type="number" min="0" step="1"></div></div>' +
      '<button type="button" id="purSaBtn">' + L("احسب بالمبلغ المنشور", "Calculate with the published amount") + "</button>" +
      '<div id="purSaOut" class="small" style="margin-top:8px"></div>' +
      '<p class="small">' + L(
        "المصدر: مركز المقاصد — دراسة القوائم المالية 2025 (إشراف د. محمد بن سعود العصيمي)، منشورة 2026-10-22؛ المبلغ سنوي لكل سهم بالريال كما نشرته الدراسة. مصرف الراجحي (1120) لا مبلغ منشورًا للمساهم (تنقية داخلية بهيئته الشرعية، قائمة الراجحي المالية ربع ثالث 2026) والبنك الأهلي (1180) خارج الدراسة — فلا رقم لهما عندنا. مصر: مؤشر EGX33 Shariah (مراجعة سبتمبر 2026) لا ينشر مبلغ تطهير رسميًا، فيبقى فارغًا ولا نخترع رقمًا — استخدم الصيغتين بالأعلى ببيانات موثقة إن توفرت.",
        "Source: Al-Maqasid Center — 2025 financial-statements study (supervised by Dr. Mohammed bin Saud Al-Osaimi), published 2026-10-22; annual amount per share in SAR as published. Al Rajhi Bank (1120) has no published per-shareholder amount (internal purification by its Shariah board; Al Rajhi Capital Q3 2026 list) and Saudi National Bank (1180) is outside the study — so we show no figure for them. Egypt: the EGX33 Shariah index (September 2026 review) publishes no official purification amount, so it stays blank and we invent none — use the two formulas above with documented inputs if available.") + "</p>");
    if (div) {
      div.querySelector("#purSaBtn").addEventListener("click", function () {
        var x = SA_PUR[Number(div.querySelector("#purSaSym").value)];
        var n = Number(div.querySelector("#purSaShares").value);
        var out = div.querySelector("#purSaOut");
        if (!x || !(n > 0)) { out.textContent = L("أدخل عدد أسهم أكبر من صفر.", "Enter a share count above zero."); return; }
        out.innerHTML = "<b>" + x[0] + " " + esc2(en ? x[2] : x[1]) + "</b>: " + x[3].toFixed(2) + " × " + n +
          " = <b>" + fmt2(x[3] * n) + " SAR</b> " + L("سنويًا (مبلغ المقاصد المنشور 2026-10-22). يُخرج صدقةً بلا نية ثواب التبرع المعتاد.",
            "per year (Al-Maqasid published amount, 2026-10-22). Given as charity without the usual donation-reward intention.");
      });
    }
  }
})();

/* عدّاد الزيارات لصفحات المنصة: analytics.js مرة واحدة (حارس داخلي يمنع التكرار) */
(function(){if(window.__taharriAnalyticsLoaded)return;var s=document.createElement("script");s.defer=true;s.src="analytics.js";document.head.appendChild(s);})();
