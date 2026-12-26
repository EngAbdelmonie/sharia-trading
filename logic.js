/*
 * منطق أداة التداول الشرعية — مرحلة 1+2 (داخلي فقط، لا مال حقيقي)
 * الفرز بمعيار AAOIFI الشرعي رقم 21 كما وثقته دراسة مكتب الخبراء 2026-12-08:
 *  - أسهم عادية فقط، ونشاط أساسي مباح
 *  - الديون الربوية ≤ 30% من القيمة السوقية
 *  - الودائع الربوية ≤ 30% من القيمة السوقية
 *  - الدخل غير المشروع ≤ 5% من إجمالي الدخل
 *  - التطهير: (أ) نسبة الدخل غير المشروع × التوزيعات المستلمة
 *             (ب) (إجمالي الدخل المحرم ÷ عدد الأسهم الكلي) × أسهم المالك  [AAOIFI]
 * تنبيه: تطبيق آلي لقواعد موثقة — ليس فتوى ولا اعتمادًا شرعيًا نهائيًا للمنتج.
 */
(function (global) {
  "use strict";

  var AAOIFI_LIMITS = { debt: 0.30, deposits: 0.30, nonPermissibleIncome: 0.05 };

  var PROHIBITED_ACTIVITIES = [
    "banking_conventional",   // بنوك تقليدية / تمويل ربوي
    "insurance_conventional", // تأمين تقليدي
    "alcohol",                // خمر
    "pork",                   // خنزير ومشتقاته
    "gambling",               // قمار
    "tobacco",                // تبغ
    "impermissible_entertainment" // ترفيه محرم
  ];

  function pct(x) { return Math.round(x * 10000) / 100; }

  /*
   * input: { name, shareType: 'ordinary'|'preferred'|'bond'|'derivative',
   *          activity: 'permissible'|<أحد PROHIBITED_ACTIVITIES>,
   *          marketCap, interestDebt, interestDeposits,
   *          nonPermissibleIncome, totalIncome }
   */
  function screenCompany(input) {
    var reasons = [];
    var ratios = {};

    if (input.shareType !== "ordinary") {
      reasons.push({ key: "shareType", ok: false,
        text: "نوع الورقة «" + input.shareType + "» — معيار AAOIFI 21 يقتصر على الأسهم العادية (لا سندات ولا ممتازة ولا مشتقات)" });
      return { verdict: "non_compliant", label: "غير متوافق", ratios: ratios, reasons: reasons };
    }
    reasons.push({ key: "shareType", ok: true, text: "أسهم عادية ✓" });

    if (PROHIBITED_ACTIVITIES.indexOf(input.activity) !== -1) {
      reasons.push({ key: "activity", ok: false,
        text: "النشاط الأساسي محرّم/مستبعد شرعًا بحسب قائمة أنشطة AAOIFI المستبعدة" });
      return { verdict: "non_compliant", label: "غير متوافق", ratios: ratios, reasons: reasons };
    }
    if (input.activity !== "permissible" && String(input.activity || "").indexOf("permissible_") !== 0) {
      reasons.push({ key: "activity", ok: false, text: "نشاط الشركة غير مُدخل/غير مصنّف — بيانات ناقصة" });
      return { verdict: "insufficient_data", label: "بيانات ناقصة", ratios: ratios, reasons: reasons };
    }
    reasons.push({ key: "activity", ok: true, text: "النشاط الأساسي مباح ✓" });

    var numeric = ["marketCap", "interestDebt", "interestDeposits", "nonPermissibleIncome", "totalIncome"];
    for (var i = 0; i < numeric.length; i++) {
      var v = input[numeric[i]];
      if (typeof v !== "number" || isNaN(v) || v < 0 || (numeric[i] === "marketCap" && v === 0) || (numeric[i] === "totalIncome" && v === 0)) {
        reasons.push({ key: "data", ok: false, text: "حقل «" + numeric[i] + "» مفقود أو غير صالح — بيانات ناقصة" });
        return { verdict: "insufficient_data", label: "بيانات ناقصة", ratios: ratios, reasons: reasons };
      }
    }

    ratios.debt = input.interestDebt / input.marketCap;
    ratios.deposits = input.interestDeposits / input.marketCap;
    ratios.nonPermissibleIncome = input.nonPermissibleIncome / input.totalIncome;

    var fail = false;
    function check(key, ratio, limit, name) {
      var ok = ratio <= limit;
      if (!ok) fail = true;
      reasons.push({ key: key, ok: ok,
        text: name + ": " + pct(ratio) + "% " + (ok ? "≤" : ">") + " الحد " + pct(limit) + "% " + (ok ? "✓" : "✗ تجاوز الحد") });
    }
    check("debt", ratios.debt, AAOIFI_LIMITS.debt, "الديون الربوية / القيمة السوقية");
    check("deposits", ratios.deposits, AAOIFI_LIMITS.deposits, "الودائع الربوية / القيمة السوقية");
    check("npIncome", ratios.nonPermissibleIncome, AAOIFI_LIMITS.nonPermissibleIncome, "الدخل غير المشروع / إجمالي الدخل");

    if (fail) return { verdict: "non_compliant", label: "غير متوافق", ratios: ratios, reasons: reasons };
    if (ratios.nonPermissibleIncome > 0) {
      reasons.push({ key: "purification", ok: true, text: "يوجد دخل غير مشروع ضمن الحد — السهم مختلط ويتطلب تطهيرًا للتوزيعات/الأرباح" });
      return { verdict: "mixed_purifiable", label: "مختلط — قابل للتطهير", ratios: ratios, reasons: reasons };
    }
    return { verdict: "pure", label: "نقي", ratios: ratios, reasons: reasons };
  }

  /*
   * حاسبة التطهير — صيغتا الدراسة الموثقة:
   * أ) نسبة الدخل غير المشروع × التوزيعات المستلمة
   * ب) (إجمالي الدخل المحرم للشركة ÷ إجمالي أسهمها) × أسهم المالك
   */
  function purificationByDividendRatio(npRatio, dividendsReceived) {
    return round2(npRatio * dividendsReceived);
  }
  function purificationPerShare(totalNonPermissibleIncome, totalSharesOutstanding, userShares) {
    if (!totalSharesOutstanding) return null;
    return round2((totalNonPermissibleIncome / totalSharesOutstanding) * userShares);
  }
  function round2(x) { return Math.round(x * 100) / 100; }

  /* ============ التداول الورقي — محفظة افتراضية بقواعد مخاطر صارمة ============
   * القيم الافتراضية أدناه إعدادات أداة قابلة للتعديل من المستخدم،
   * ومبدأ كل قاعدة (وقف خسارة / حد خسارة يومي / حد وزن) من دراسة مكتب الخبراء.
   */
  function PaperPortfolio(initialCash, rules) {
    this.rules = Object.assign({
      stopLossPct: 0.05,        // وقف خسارة لكل صفقة
      maxDailyLossPct: 0.02,    // حد خسارة يومي يوقف فتح صفقات جديدة
      maxPositionWeightPct: 0.20 // حد أقصى لوزن سهم واحد من قيمة المحفظة
    }, rules || {});
    this.cash = initialCash;
    this.dayStartEquity = initialCash;
    this.holdings = {}; // symbol -> {qty, avgCost, lastPrice}
    this.trades = [];
    this.realizedPnl = 0;
    this.halted = false;
    this.haltReason = null;
  }
  PaperPortfolio.prototype.equity = function () {
    var e = this.cash;
    for (var s in this.holdings) e += this.holdings[s].qty * this.holdings[s].lastPrice;
    return e;
  };
  PaperPortfolio.prototype.updatePrice = function (symbol, price) {
    if (!this.holdings[symbol])
      return { ok: false, error: "الرمز «" + symbol + "» غير موجود في المحفظة — حدّث سعر سهم تملكه فعليًا", equity: this.equity() };
    if (typeof price !== "number" || isNaN(price) || price <= 0)
      return { ok: false, error: "سعر غير صالح", equity: this.equity() };
    this.holdings[symbol].lastPrice = price;
    this._checkDailyLoss();
    return { ok: true, equity: this.equity(), halted: this.halted, haltReason: this.haltReason };
  };
  PaperPortfolio.prototype._checkDailyLoss = function () {
    var loss = (this.dayStartEquity - this.equity()) / this.dayStartEquity;
    if (loss >= this.rules.maxDailyLossPct && !this.halted) {
      this.halted = true;
      this.haltReason = "بلغت خسارة اليوم " + pct(loss) + "% ≥ حد الخسارة اليومي " + pct(this.rules.maxDailyLossPct) + "% — توقّف فتح صفقات جديدة اليوم";
    }
    return this.halted;
  };
  PaperPortfolio.prototype.startNewDay = function () {
    this.dayStartEquity = this.equity();
    this.halted = false; this.haltReason = null;
  };
  PaperPortfolio.prototype.buy = function (symbol, qty, price, instrumentType) {
    instrumentType = instrumentType || "ordinary_share";
    if (instrumentType !== "ordinary_share")
      return { ok: false, error: "محظور: الأداة لا تتعامل إلا بأسهم عادية — الهامش والمشتقات والبيع المكشوف محظورة كليًا" };
    if (this.halted) return { ok: false, error: "التداول موقوف اليوم: " + this.haltReason };
    if (qty <= 0 || price <= 0) return { ok: false, error: "كمية/سعر غير صالح" };
    var cost = qty * price;
    if (cost > this.cash) return { ok: false, error: "رصيد افتراضي غير كافٍ" };
    var h = this.holdings[symbol] || { qty: 0, avgCost: 0, lastPrice: price };
    var newValue = (h.qty + qty) * price;
    var equityAfter = this.equity(); // قبل الشراء؛ القيمة السوقية بعد الشراء بنفس السعر لا تغيّر الإجمالي تقريبًا
    if (newValue / equityAfter > this.rules.maxPositionWeightPct)
      return { ok: false, error: "مرفوض بقاعدة التنويع: وزن السهم سيصبح " + pct(newValue / equityAfter) + "% > الحد الأقصى " + pct(this.rules.maxPositionWeightPct) + "%" };
    h.avgCost = (h.avgCost * h.qty + cost) / (h.qty + qty);
    h.qty += qty; h.lastPrice = price;
    this.holdings[symbol] = h;
    this.cash -= cost;
    this.trades.push({ side: "buy", symbol: symbol, qty: qty, price: price, total: cost });
    return { ok: true, cash: this.cash, equity: this.equity() };
  };
  PaperPortfolio.prototype.sell = function (symbol, qty, price) {
    var h = this.holdings[symbol];
    if (!h || qty > h.qty) return { ok: false, error: "مرفوض: لا يمكن بيع أكثر مما تملك — البيع المكشوف محظور" };
    if (qty <= 0 || price <= 0) return { ok: false, error: "كمية/سعر غير صالح" };
    var proceeds = qty * price;
    var pnl = (price - h.avgCost) * qty;
    this.realizedPnl += pnl;
    this.cash += proceeds;
    h.qty -= qty; h.lastPrice = price;
    if (h.qty === 0) delete this.holdings[symbol];
    this.trades.push({ side: "sell", symbol: symbol, qty: qty, price: price, total: proceeds, pnl: pnl });
    this._checkDailyLoss();
    return { ok: true, pnl: pnl, cash: this.cash, equity: this.equity(), realizedPnl: this.realizedPnl };
  };
  PaperPortfolio.prototype.stopLossBreaches = function () {
    var out = [];
    for (var s in this.holdings) {
      var h = this.holdings[s];
      var drop = (h.avgCost - h.lastPrice) / h.avgCost;
      if (drop >= this.rules.stopLossPct) out.push({ symbol: s, dropPct: pct(drop), avgCost: h.avgCost, lastPrice: h.lastPrice });
    }
    return out;
  };

  var api = {
    AAOIFI_LIMITS: AAOIFI_LIMITS,
    PROHIBITED_ACTIVITIES: PROHIBITED_ACTIVITIES,
    screenCompany: screenCompany,
    purificationByDividendRatio: purificationByDividendRatio,
    purificationPerShare: purificationPerShare,
    PaperPortfolio: PaperPortfolio
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.TradingLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
