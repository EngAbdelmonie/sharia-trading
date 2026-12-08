/*
 * توسيع عالم الأدوات — أسهم بقطاعات متنوعة + صناديق شرعية + محظورات موثقة
 * يعمل فوق logic.js وauto-engine.js دون تعديلهما. محاكاة ورقية فقط — لا مال حقيقي.
 *
 * (أ) الأسهم: أسهم عادية فقط، بقطاعات مختلفة (تقنية، تجزئة، أغذية، رعاية صحية،
 *     كيماويات...) — كلها تمر ببوابة الفرز الشرعي AAOIFI نفسها (screenCompany).
 *     الأسهم الممتازة وأي أداة بهامش/مشتقات/بيع مكشوف محظورة محركيًا (انظر
 *     PROHIBITED_INSTRUMENTS) — وأضفنا مرشحًا ممتازًا تجريبيًا واحدًا (SA-PREFX)
 *     لتوثيق استبعاده الفعلي من البوابة نفسها.
 *
 * (ب) الصناديق الشرعية: فئة مستقلة بفرز خاص (screenFund) يفحص:
 *     1) المنهج المعلن: وجود رقابة/هيئة شرعية + التزام بفرز شرعي للأصول.
 *     2) نقاء الأصول بحسب البيانات التجريبية المدخلة (نسبة الأصول غير المتوافقة).
 *     معايير الصناديق هنا معايير داخلية للنسخة التجريبية معلنة في أسباب كل حكم —
 *     وليست فتوى. بيانات الصناديق أدناه تجريبية وهمية بالكامل؛ الصناديق الحقيقية
 *     بالاسم لا تُدخل إلا بمصدر موثق (نشرة الصندوق / رقابته الشرعية).
 *
 * كل الأسعار اصطناعية مولّدة محليًا — ليست أسعارًا حقيقية.
 */
(function (global) {
  "use strict";

  function pct(x) { return Math.round(x * 10000) / 100; }

  /* ============ الأدوات المحظورة محركيًا — بأسبابها الموثقة ============ */
  var PROHIBITED_INSTRUMENTS = [
    { type: "preferred_share", name: "الأسهم الممتازة",
      reason: "معيار AAOIFI 21 يقتصر على الأسهم العادية؛ الأسهم الممتازة ذات الامتياز المالي الثابت عند التصفية/التوزيع تخرج عن طبيعة المشاركة في الربح والخسارة — محظورة في هذه الأداة" },
    { type: "margin", name: "التداول بالهامش (Margin)",
      reason: "الهامش قرض ربوي مشروط لمصلحة الوسيط — محظور شرعيًا ومحظور محركيًا في المحفظة الورقية (PaperPortfolio) والمحرك الآلي" },
    { type: "derivative", name: "المشتقات (عقود مستقبلية/خيارات/فروقات CFD)",
      reason: "المشتقات قائمة على الغرر والميسر غالبًا ولا تتضمن تملّكًا حقيقيًا للأصل — محظورة شرعيًا في منهج هذه الأداة ومحظورة محركيًا" },
    { type: "short_selling", name: "البيع المكشوف (Short Selling)",
      reason: "بيع ما لا يملكه البائع — محظور شرعيًا («لا تبع ما ليس عندك») ومحظور محركيًا: المحفظة ترفض بيع أكثر مما تملك" },
    { type: "bond", name: "السندات والصكوك الربوية التقليدية",
      reason: "السندات قروض بفائدة ربوية — خارج نطاق الأسهم العادية في AAOIFI 21 ومحظورة في هذه الأداة" }
  ];

  /* ============ فرز الصناديق الشرعية (معايير داخلية معلنة للنسخة التجريبية) ============
   * input: { name, fundType: 'index_sharia'|'equity_sharia',
   *          methodology: { shariaBoard: bool, shariaScreening: bool, purificationDeclared: bool },
   *          nonCompliantAssetsRatio: number (0..1), totalAssets }
   * القواعد: لا رقابة شرعية أو لا فرز معلن ⇒ غير متوافق.
   *          نسبة أصول غير متوافقة > 5% ⇒ غير متوافق.
   *          نسبة > 0% مع آلية تطهير معلنة ⇒ مختلط قابل للتطهير؛ وبدونها ⇒ غير متوافق. */
  var FUND_LIMITS = { nonCompliantAssets: 0.05 };

  function screenFund(input) {
    var reasons = [];
    if (!input || typeof input !== "object")
      return { verdict: "insufficient_data", label: "بيانات ناقصة", ratios: {}, reasons: [{ key: "data", ok: false, text: "بيانات الصندوق غير مُدخلة" }] };
    var m = input.methodology;
    if (!m || typeof m.shariaBoard !== "boolean" || typeof m.shariaScreening !== "boolean" ||
        typeof input.nonCompliantAssetsRatio !== "number" || isNaN(input.nonCompliantAssetsRatio) ||
        input.nonCompliantAssetsRatio < 0 || input.nonCompliantAssetsRatio > 1) {
      reasons.push({ key: "data", ok: false, text: "بيانات منهج الصندوق أو نسبة نقاء أصوله ناقصة/غير صالحة — بيانات ناقصة (الصناديق الحقيقية لا تُدخل إلا بنشرة موثقة ورقابة شرعية معلنة)" });
      return { verdict: "insufficient_data", label: "بيانات ناقصة", ratios: {}, reasons: reasons };
    }
    if (!m.shariaBoard) {
      reasons.push({ key: "shariaBoard", ok: false, text: "لا توجد رقابة/هيئة شرعية معلنة للصندوق — شرط أساسي لأي صندوق يُسوَّق كشرعي" });
      return { verdict: "non_compliant", label: "غير متوافق", ratios: { nonCompliantAssets: input.nonCompliantAssetsRatio }, reasons: reasons };
    }
    reasons.push({ key: "shariaBoard", ok: true, text: "رقابة/هيئة شرعية معلنة ✓ (بحسب البيانات التجريبية المدخلة)" });
    if (!m.shariaScreening) {
      reasons.push({ key: "screening", ok: false, text: "منهج الصندوق لا يعلن التزامًا بفرز شرعي لأصوله — غير متوافق" });
      return { verdict: "non_compliant", label: "غير متوافق", ratios: { nonCompliantAssets: input.nonCompliantAssetsRatio }, reasons: reasons };
    }
    reasons.push({ key: "screening", ok: true, text: "المنهج المعلن يلتزم بفرز شرعي للأصول ✓" });

    var ratio = input.nonCompliantAssetsRatio;
    if (ratio > FUND_LIMITS.nonCompliantAssets) {
      reasons.push({ key: "purity", ok: false, text: "نسبة الأصول غير المتوافقة " + pct(ratio) + "% > حد النسخة التجريبية " + pct(FUND_LIMITS.nonCompliantAssets) + "% — غير متوافق" });
      return { verdict: "non_compliant", label: "غير متوافق", ratios: { nonCompliantAssets: ratio }, reasons: reasons };
    }
    if (ratio > 0) {
      if (!m.purificationDeclared) {
        reasons.push({ key: "purity", ok: false, text: "توجد أصول غير متوافقة بنسبة " + pct(ratio) + "% دون آلية تطهير معلنة في المنهج — غير متوافق حتى تُعلن" });
        return { verdict: "non_compliant", label: "غير متوافق", ratios: { nonCompliantAssets: ratio }, reasons: reasons };
      }
      reasons.push({ key: "purity", ok: true, text: "أصول غير متوافقة " + pct(ratio) + "% ضمن الحد، مع آلية تطهير معلنة — مختلط قابل للتطهير" });
      return { verdict: "mixed_purifiable", label: "مختلط — قابل للتطهير", ratios: { nonCompliantAssets: ratio }, reasons: reasons };
    }
    reasons.push({ key: "purity", ok: true, text: "نقاء الأصول 100% بحسب البيانات التجريبية المدخلة ✓" });
    return { verdict: "pure", label: "نقي", ratios: { nonCompliantAssets: 0 }, reasons: reasons };
  }

  /* ============ مرشحون إضافيون — أسهم عادية بقطاعات متنوعة (وهميون) ============
   * بنفس صيغة CANDIDATES في auto-engine.js. SA-PREFX سهم ممتاز تجريبي:
   * الغرض الوحيد منه توثيق استبعاده من بوابة AAOIFI نفسها. */
  var EXTRA_STOCK_CANDIDATES = [
    { symbol: "SA-RETL", name: "تجزئة السعودية التجريبية (وهمية)", market: "SA", sector: "تجزئة", pattern: "trend", start: 42, vol: 0.011,
      fin: { shareType: "ordinary", activity: "permissible", marketCap: 4200000, interestDebt: 500000, interestDeposits: 200000, nonPermissibleIncome: 0, totalIncome: 1800000 } },
    { symbol: "SA-FOOD", name: "أغذية السعودية التجريبية (وهمية)", market: "SA", sector: "أغذية", pattern: "sine", start: 27, vol: 0.009,
      fin: { shareType: "ordinary", activity: "permissible", marketCap: 2600000, interestDebt: 300000, interestDeposits: 150000, nonPermissibleIncome: 20000, totalIncome: 1200000 } },
    { symbol: "EG-TECH", name: "تقنية مصر التجريبية (وهمية)", market: "EG", sector: "تقنية", pattern: "breakout", start: 15, vol: 0.013,
      fin: { shareType: "ordinary", activity: "permissible", marketCap: 1100000, interestDebt: 80000, interestDeposits: 40000, nonPermissibleIncome: 0, totalIncome: 700000 } },
    { symbol: "EG-CHEM", name: "كيماويات مصر التجريبية (وهمية)", market: "EG", sector: "كيماويات", pattern: "choppy", start: 21, vol: 0.012,
      fin: { shareType: "ordinary", activity: "permissible", marketCap: 1900000, interestDebt: 700000, interestDeposits: 100000, nonPermissibleIncome: 90000, totalIncome: 1000000 } },
    { symbol: "US-HLTH", name: "رعاية أمريكا التجريبية (وهمية)", market: "US", sector: "رعاية صحية", pattern: "trend", start: 95, vol: 0.010,
      fin: { shareType: "ordinary", activity: "permissible", marketCap: 9000000, interestDebt: 1200000, interestDeposits: 600000, nonPermissibleIncome: 0, totalIncome: 4000000 } },
    { symbol: "SA-PREFX", name: "ممتاز السعودية التجريبي (وهمي — للاستبعاد الموثق)", market: "SA", sector: "مالي", pattern: "trend", start: 55, vol: 0.008,
      fin: { shareType: "preferred", activity: "permissible", marketCap: 3500000, interestDebt: 100000, interestDeposits: 50000, nonPermissibleIncome: 0, totalIncome: 1500000 } }
  ];

  /* ============ مرشحو الصناديق الشرعية (وهميون بالكامل — بيانات تجريبية) ============
   * FND-IDXSH: صندوق مؤشرات شرعي بمنهج معلن ونقاء كامل.
   * FND-EQTSH: صندوق أسهم شرعي بمنهج معلن ونسبة غير متوافقة 2% مع تطهير معلن.
   * FND-NOBRD: صندوق بلا رقابة شرعية معلنة — للاستبعاد الموثق. */
  var FUND_CANDIDATES = [
    { symbol: "FND-IDXSH", name: "صندوق مؤشرات شرعي تجريبي (وهمي)", market: "SA", kind: "fund", fundType: "index_sharia",
      pattern: "trend", start: 25, vol: 0.007,
      fund: { methodology: { shariaBoard: true, shariaScreening: true, purificationDeclared: true }, nonCompliantAssetsRatio: 0, totalAssets: 50000000 } },
    { symbol: "FND-EQTSH", name: "صندوق أسهم شرعي تجريبي (وهمي)", market: "SA", kind: "fund", fundType: "equity_sharia",
      pattern: "sine", start: 40, vol: 0.009,
      fund: { methodology: { shariaBoard: true, shariaScreening: true, purificationDeclared: true }, nonCompliantAssetsRatio: 0.02, totalAssets: 30000000 } },
    { symbol: "FND-NOBRD", name: "صندوق بلا رقابة تجريبي (وهمي — للاستبعاد الموثق)", market: "EG", kind: "fund", fundType: "equity_sharia",
      pattern: "choppy", start: 12, vol: 0.011,
      fund: { methodology: { shariaBoard: false, shariaScreening: true, purificationDeclared: false }, nonCompliantAssetsRatio: 0.01, totalAssets: 8000000 } }
  ];

  var api = {
    PROHIBITED_INSTRUMENTS: PROHIBITED_INSTRUMENTS,
    FUND_LIMITS: FUND_LIMITS,
    screenFund: screenFund,
    EXTRA_STOCK_CANDIDATES: EXTRA_STOCK_CANDIDATES,
    FUND_CANDIDATES: FUND_CANDIDATES
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.TradingFunds = api;
})(typeof window !== "undefined" ? window : globalThis);
