/*
 * محرك التداول الآلي الكامل — وضع المحاكاة الورقية فقط (لا مال حقيقي، لا وسيط)
 * يعمل فوق logic.js: بوابة الفرز الشرعي AAOIFI + محفظة PaperPortfolio بقواعد المخاطر.
 *
 * فريق الخبراء كوحدات برمجية:
 *  - بوابة الفرز الشرعي AAOIFI .... لا مرشح يمر دون اجتياز screenCompany
 *  - محللو الأسواق (مصر/السعودية/أمريكا) .. تصنيف المرشحين حسب سوقهم
 *  - خبير الاستراتيجيات ........... يشغّل مكتبة الاستراتيجيات ويقيّمها
 *  - خبير إدارة المحفظة ........... حجم الصفقة ضمن حد الوزن
 *  - مدير المخاطر ................. يملك حق الفيتو على أي استراتيجية/صفقة
 *
 * الأسعار هنا اصطناعية مولّدة محليًا ببذرة ثابتة — ليست أسعارًا حقيقية.
 * لا توجد صفقات مضمونة الربح — المحاكاة قد تخسر، وتُعرض الخسارة كما هي.
 */
(function (global) {
  "use strict";

  var TL = null;
  if (typeof module !== "undefined" && module.exports) {
    try { TL = require("./logic.js"); } catch (e) { TL = null; }
  }
  if (!TL && typeof global !== "undefined") TL = global.TradingLogic;
  if (!TL) throw new Error("auto-engine: logic.js (TradingLogic) غير محمّل");

  function pct(x) { return Math.round(x * 10000) / 100; }
  function round2(x) { return Math.round(x * 100) / 100; }

  /* ================= مولّد أرقام عشوائية ببذرة ثابتة (نتائج قابلة لإعادة الإنتاج) ================= */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var SYNTHETIC_NOTICE = "بيانات اصطناعية للتجربة — ليست أسعارًا حقيقية";

  /* توليد سلسلة أسعار اصطناعية. النمط: trend | sine | breakout | choppy */
  function generateSeries(seed, days, startPrice, pattern, vol) {
    var rnd = mulberry32(seed);
    var prices = [startPrice];
    for (var i = 1; i < days; i++) {
      var drift = 0;
      if (pattern === "trend") drift = 0.0016;
      else if (pattern === "breakout") drift = i < days * 0.45 ? 0 : 0.0028;
      else if (pattern === "sine") drift = Math.sin(i / 9) * 0.006;
      else drift = (rnd() - 0.5) * 0.0008; // choppy
      var shock = (rnd() + rnd() + rnd() - 1.5) / 1.5 * vol; // توزيع مثلثي تقريبي
      var next = prices[i - 1] * (1 + drift + shock);
      prices.push(round2(Math.max(1, next)));
    }
    return prices;
  }

  /* ================= المؤشرات ================= */
  function sma(prices, period, idx) {
    if (idx < period - 1) return null;
    var s = 0;
    for (var i = idx - period + 1; i <= idx; i++) s += prices[i];
    return s / period;
  }
  function rsi(prices, period, idx) {
    if (idx < period) return null;
    var gains = 0, losses = 0;
    for (var i = idx - period + 1; i <= idx; i++) {
      var d = prices[i] - prices[i - 1];
      if (d > 0) gains += d; else losses -= d;
    }
    if (losses === 0) return 100;
    var rs = gains / losses;
    return 100 - 100 / (1 + rs);
  }

  /* ================= مكتبة الاستراتيجيات (Spot فقط — شراء/بيع أسهم عادية) =================
   * كل استراتيجية: signals(prices) -> مصفوفة بنفس الطول: 'buy' | 'sell' | null
   * البارامترات معلنة في params. لا هامش ولا مشتقات ولا بيع مكشوف في أي منها. */
  var STRATEGIES = [
    {
      id: "ma_cross", name: "تقاطع المتوسطات المتحركة",
      params: { fast: 5, slow: 20 },
      desc: "شراء عند تقاطع المتوسط القصير فوق الطويل، وبيع عند تقاطعه تحته",
      signals: function (prices) {
        var f = this.params.fast, s = this.params.slow, out = new Array(prices.length).fill(null);
        for (var i = 1; i < prices.length; i++) {
          var f0 = sma(prices, f, i - 1), s0 = sma(prices, s, i - 1);
          var f1 = sma(prices, f, i), s1 = sma(prices, s, i);
          if (f0 === null || s0 === null || f1 === null || s1 === null) continue;
          if (f0 <= s0 && f1 > s1) out[i] = "buy";
          else if (f0 >= s0 && f1 < s1) out[i] = "sell";
        }
        return out;
      }
    },
    {
      id: "momentum", name: "الزخم (Momentum)",
      params: { lookback: 10, buyThreshold: 0.03, sellThreshold: -0.01 },
      desc: "شراء عند زخم صاعد قوي (عائد 10 أيام > 3%)، وبيع عند انعكاس الزخم تحت -1%",
      signals: function (prices) {
        var L = this.params.lookback, out = new Array(prices.length).fill(null);
        var inPos = false;
        for (var i = L; i < prices.length; i++) {
          var roc = prices[i] / prices[i - L] - 1;
          if (!inPos && roc > this.params.buyThreshold) { out[i] = "buy"; inPos = true; }
          else if (inPos && roc < this.params.sellThreshold) { out[i] = "sell"; inPos = false; }
        }
        return out;
      }
    },
    {
      id: "rsi_reversion", name: "ارتداد RSI (تشبّع بيعي)",
      params: { period: 14, buyBelow: 30, sellAbove: 55 },
      desc: "شراء عند هبوط RSI تحت 30 (تشبع بيعي)، وبيع عند صعوده فوق 55",
      signals: function (prices) {
        var out = new Array(prices.length).fill(null), inPos = false;
        for (var i = 0; i < prices.length; i++) {
          var v = rsi(prices, this.params.period, i);
          if (v === null) continue;
          if (!inPos && v < this.params.buyBelow) { out[i] = "buy"; inPos = true; }
          else if (inPos && v > this.params.sellAbove) { out[i] = "sell"; inPos = false; }
        }
        return out;
      }
    },
    {
      id: "breakout", name: "اختراق النطاق (Breakout)",
      params: { entryWindow: 20, exitWindow: 10 },
      desc: "شراء عند اختراق أعلى سعر في 20 يومًا، وبيع عند كسر أدنى سعر في 10 أيام",
      signals: function (prices) {
        var ew = this.params.entryWindow, xw = this.params.exitWindow;
        var out = new Array(prices.length).fill(null), inPos = false;
        for (var i = ew; i < prices.length; i++) {
          var hi = Math.max.apply(null, prices.slice(i - ew, i));
          var lo = Math.min.apply(null, prices.slice(Math.max(0, i - xw), i));
          if (!inPos && prices[i] > hi) { out[i] = "buy"; inPos = true; }
          else if (inPos && prices[i] < lo) { out[i] = "sell"; inPos = false; }
        }
        return out;
      }
    }
  ];
  function getStrategy(id) {
    for (var i = 0; i < STRATEGIES.length; i++) if (STRATEGIES[i].id === id) return STRATEGIES[i];
    return null;
  }

  /* ================= الاختبار على البيانات (Backtest) =================
   * محاكاة شراء/بيع فوري بوزن مستهدف من المحفظة، مع وقف خسارة وجني ربح،
   * وتتبّع منحنى القيمة لحساب أقصى تراجع. بلا عمولات/انزلاق (مُعلن كحدّ للنسخة). */
  var BT_RULES = { positionWeight: 0.20, stopLossPct: 0.05, takeProfitPct: 0.12 };

  function backtest(strategy, prices, initialCash, rules) {
    rules = Object.assign({}, BT_RULES, rules || {});
    var signals = strategy.signals(prices);
    var cash = initialCash, qty = 0, entryPrice = 0;
    var equityCurve = [], trades = [], wins = 0;
    for (var i = 0; i < prices.length; i++) {
      var p = prices[i];
      if (qty > 0) {
        var chg = (p - entryPrice) / entryPrice;
        if (chg <= -rules.stopLossPct || chg >= rules.takeProfitPct || signals[i] === "sell") {
          var pnl = (p - entryPrice) * qty;
          cash += qty * p;
          trades.push({ entryIdx: null, exitIdx: i, entryPrice: entryPrice, exitPrice: p, qty: qty, pnl: round2(pnl),
            exitReason: chg <= -rules.stopLossPct ? "وقف خسارة" : (chg >= rules.takeProfitPct ? "جني ربح" : "إشارة بيع") });
          if (pnl > 0) wins++;
          qty = 0;
        }
      }
      if (qty === 0 && signals[i] === "buy" && i < prices.length - 1) {
        var budget = rules.positionWeight * (cash); // وزن من الكاش المتاح تقريبًا لوزن المحفظة
        var q = Math.floor(budget / p);
        if (q > 0) { qty = q; entryPrice = p; cash -= q * p; }
      }
      equityCurve.push(round2(cash + qty * p));
    }
    if (qty > 0) { // إغلاق قسري بنهاية السلسلة بسعر الإغلاق
      var lp = prices[prices.length - 1];
      var pnl2 = (lp - entryPrice) * qty;
      cash += qty * lp;
      trades.push({ entryIdx: null, exitIdx: prices.length - 1, entryPrice: entryPrice, exitPrice: lp, qty: qty, pnl: round2(pnl2), exitReason: "إغلاق نهاية الفترة" });
      if (pnl2 > 0) wins++;
      equityCurve[equityCurve.length - 1] = round2(cash);
    }
    var peak = -Infinity, maxDD = 0;
    for (var j = 0; j < equityCurve.length; j++) {
      if (equityCurve[j] > peak) peak = equityCurve[j];
      if (peak > 0) maxDD = Math.max(maxDD, (peak - equityCurve[j]) / peak);
    }
    var totalReturn = (cash - initialCash) / initialCash;
    return {
      strategyId: strategy.id, strategyName: strategy.name,
      finalEquity: round2(cash), totalReturn: totalReturn, totalReturnPct: pct(totalReturn),
      maxDrawdown: maxDD, maxDrawdownPct: pct(maxDD),
      tradesCount: trades.length, wins: wins,
      winRate: trades.length ? wins / trades.length : 0,
      winRatePct: trades.length ? pct(wins / trades.length) : 0,
      trades: trades, equityCurve: equityCurve
    };
  }

  /* ================= مدير المخاطر — يملك الفيتو ================= */
  var RiskManager = {
    limits: { minTrades: 2, maxDrawdown: 0.30, maxPositionWeightPct: 0.20 },
    // تقييم استراتيجية بعد اختبارها: أهلية أو فيتو بسبب رقمي
    evaluateStrategy: function (metrics) {
      if (metrics.tradesCount < this.limits.minTrades)
        return { eligible: false, veto: "عدد الصفقات " + metrics.tradesCount + " أقل من الحد الأدنى " + this.limits.minTrades + " — عيّنة غير كافية للحكم" };
      if (metrics.maxDrawdown > this.limits.maxDrawdown)
        return { eligible: false, veto: "أقصى تراجع " + metrics.maxDrawdownPct + "% يتجاوز حد مدير المخاطر " + pct(this.limits.maxDrawdown) + "%" };
      return { eligible: true, veto: null };
    },
    // درجة الاختيار: عائد معدّل بالمخاطرة = العائد − 1.2 × أقصى تراجع + مكافأة صغيرة لنسبة الفوز
    score: function (metrics) {
      return round2((metrics.totalReturn - 1.2 * metrics.maxDrawdown + 0.05 * metrics.winRate) * 100);
    },
    // فيتو على صفقة مقترحة قبل تنفيذها
    checkTrade: function (req) {
      if (req.instrumentType && req.instrumentType !== "ordinary_share")
        return { veto: true, reason: "محظور محركيًا: لا هامش ولا مشتقات ولا بيع مكشوف — أسهم عادية فورية فقط" };
      if (req.weightAfter > this.limits.maxPositionWeightPct)
        return { veto: true, reason: "وزن السهم بعد الصفقة " + pct(req.weightAfter) + "% يتجاوز الحد الأقصى " + pct(this.limits.maxPositionWeightPct) + "%" };
      if (req.halted)
        return { veto: true, reason: "التداول موقوف اليوم بحد الخسارة اليومي — لا صفقات جديدة" };
      return { veto: false, reason: null };
    }
  };

  /* ================= المرشحون التجريبيون (شركات وهمية — بيانات اصطناعية) =================
   * حقول الفرز بصيغة screenCompany. الأسعار تُولّد من generateSeries ببذرة مشتقة من البذرة الأساسية. */
  var MARKET_NAMES = { SA: "السعودية (Tadawul)", EG: "مصر (EGX)", US: "أمريكا (US)" };
  var CANDIDATES = [
    { symbol: "SA-NUR", name: "نور السعودية التجريبية (وهمية)", market: "SA", pattern: "trend", start: 50, vol: 0.012,
      fin: { shareType: "ordinary", activity: "permissible", marketCap: 5000000, interestDebt: 400000, interestDeposits: 250000, nonPermissibleIncome: 0, totalIncome: 2000000 } },
    { symbol: "SA-MAWJ", name: "موج السعودية التجريبية (وهمية)", market: "SA", pattern: "sine", start: 32, vol: 0.010,
      fin: { shareType: "ordinary", activity: "permissible", marketCap: 3000000, interestDebt: 450000, interestDeposits: 300000, nonPermissibleIncome: 60000, totalIncome: 2000000 } },
    { symbol: "EG-BARQ", name: "برق مصر التجريبية (وهمية)", market: "EG", pattern: "breakout", start: 18, vol: 0.009,
      fin: { shareType: "ordinary", activity: "permissible", marketCap: 1500000, interestDebt: 150000, interestDeposits: 60000, nonPermissibleIncome: 0, totalIncome: 900000 } },
    { symbol: "EG-BANKX", name: "بنك وهمي مصري تجريبي (وهمي)", market: "EG", pattern: "trend", start: 24, vol: 0.011,
      fin: { shareType: "ordinary", activity: "banking_conventional", marketCap: 8000000, interestDebt: 0, interestDeposits: 0, nonPermissibleIncome: 0, totalIncome: 3000000 } },
    { symbol: "US-DEBTX", name: "ديون أمريكا التجريبية (وهمية)", market: "US", pattern: "trend", start: 80, vol: 0.013,
      fin: { shareType: "ordinary", activity: "permissible", marketCap: 10000000, interestDebt: 4500000, interestDeposits: 500000, nonPermissibleIncome: 100000, totalIncome: 5000000 } },
    { symbol: "US-NODATA", name: "بيانات أمريكا التجريبية (وهمية)", market: "US", pattern: "choppy", start: 45, vol: 0.012,
      fin: { shareType: "ordinary", activity: "permissible", marketCap: 4000000, interestDebt: 200000, interestDeposits: 100000, nonPermissibleIncome: 50000, totalIncome: undefined } },
    { symbol: "US-WAVE", name: "موجة أمريكا التجريبية (وهمية)", market: "US", pattern: "sine", start: 60, vol: 0.011,
      fin: { shareType: "ordinary", activity: "permissible", marketCap: 6000000, interestDebt: 900000, interestDeposits: 700000, nonPermissibleIncome: 0, totalIncome: 2500000 } }
  ];

  /* ================= التشغيل الآلي الكامل A-to-Z (محاكاة ورقية) ================= */
  function runAuto(options) {
    options = Object.assign({ seed: 20261208, days: 120, initialCash: 100000 }, options || {});
    var log = [];
    function entry(actor, text) { log.push({ actor: actor, decision: "قرار آلي", text: text }); }

    entry("النظام", "بدء تشغيل آلي كامل في وضع المحاكاة الورقية — " + SYNTHETIC_NOTICE + " — بذرة التوليد: " + options.seed);

    /* 1) توليد المرشحين وأسعارهم الاصطناعية + تصنيف السوق */
    var universe = CANDIDATES.map(function (c, idx) {
      var series = generateSeries(options.seed + idx * 7919, options.days, c.start, c.pattern, c.vol);
      return { symbol: c.symbol, name: c.name, market: c.market, fin: c.fin, series: series };
    });
    var byMarket = {};
    universe.forEach(function (u) { (byMarket[u.market] = byMarket[u.market] || []).push(u.symbol); });
    Object.keys(byMarket).forEach(function (m) {
      entry("محلل " + MARKET_NAMES[m], "صنّف " + byMarket[m].length + " مرشحًا في سوق " + MARKET_NAMES[m] + ": " + byMarket[m].join("، "));
    });

    /* 2) بوابة الفرز الشرعي AAOIFI — لا مرور دون اجتياز */
    var passed = [], excluded = [];
    universe.forEach(function (u) {
      var r = TL.screenCompany(Object.assign({ name: u.name }, u.fin));
      u.screen = r;
      if (r.verdict === "pure" || r.verdict === "mixed_purifiable") {
        passed.push(u);
        entry("بوابة الفرز الشرعي AAOIFI", "اجتاز «" + u.symbol + "» — الحكم: " + r.label + " (" +
          r.reasons.filter(function (x) { return x.key === "debt" || x.key === "deposits" || x.key === "npIncome"; })
            .map(function (x) { return x.text; }).join("؛ ") + ")");
      } else {
        excluded.push({ symbol: u.symbol, verdict: r.label, reason: r.reasons.filter(function (x) { return !x.ok; }).map(function (x) { return x.text; }).join("؛ ") });
        entry("بوابة الفرز الشرعي AAOIFI", "استُبعد «" + u.symbol + "» آليًا — الحكم: " + r.label + " — السبب: " +
          r.reasons.filter(function (x) { return !x.ok; }).map(function (x) { return x.text; }).join("؛ "));
      }
    });

    /* 3) خبير الاستراتيجيات + مدير المخاطر: اختبار كل استراتيجية واختيار الأفضل لكل مرشح */
    var evaluations = [], selections = [];
    passed.forEach(function (u) {
      var rows = STRATEGIES.map(function (st) {
        var m = backtest(st, u.series, options.initialCash);
        var ev = RiskManager.evaluateStrategy(m);
        var sc = ev.eligible ? RiskManager.score(m) : null;
        var row = { symbol: u.symbol, strategyId: st.id, strategyName: st.name, metrics: m, eligible: ev.eligible, veto: ev.veto, score: sc };
        evaluations.push(row);
        return row;
      });
      var eligible = rows.filter(function (r) { return r.eligible; })
        .sort(function (a, b) { return b.score - a.score; });
      rows.forEach(function (r) {
        entry("خبير الاستراتيجيات", "«" + u.symbol + "» × " + r.strategyName + ": عائد " + r.metrics.totalReturnPct + "%، أقصى تراجع " +
          r.metrics.maxDrawdownPct + "%، صفقات " + r.metrics.tradesCount + "، نسبة فوز " + r.metrics.winRatePct + "%" +
          (r.eligible ? " — الدرجة " + r.score : " — فيتو مدير المخاطر: " + r.veto));
      });
      if (!eligible.length) {
        entry("مدير المخاطر", "لا استراتيجية مؤهلة لـ«" + u.symbol + "» — يُستبعد من التشغيل الآلي هذا اليوم");
        return;
      }
      var best = eligible[0];
      var sel = { symbol: u.symbol, strategyId: best.strategyId, strategyName: best.strategyName, score: best.score, metrics: best.metrics,
        signals: getStrategy(best.strategyId).signals(u.series) };
      selections.push(sel);
      entry("مدير المخاطر", "اعتُمد لـ«" + u.symbol + "» استراتيجية «" + best.strategyName + "» — أعلى درجة (" + best.score + "): عائد " +
        best.metrics.totalReturnPct + "% − 1.2×تراجع " + best.metrics.maxDrawdownPct + "% + مكافأة فوز، وبصفقات كافية (" + best.metrics.tradesCount + ")");
    });

    /* 4) التنفيذ الآلي في المحفظة الورقية — متابعة يومية بقواعد المخاطر */
    var pf = new TL.PaperPortfolio(options.initialCash);
    var executed = [];
    var days = options.days;
    var selBySymbol = {};
    selections.forEach(function (s) { selBySymbol[s.symbol] = s; });
    var seriesBySymbol = {};
    passed.forEach(function (u) { seriesBySymbol[u.symbol] = u.series; });

    for (var d = 0; d < days; d++) {
      if (d > 0) pf.startNewDay();
      // تحديث أسعار المراكز المفتوحة أولًا (يرصد حد الخسارة اليومي داخل المحرك)
      Object.keys(pf.holdings).forEach(function (sym) { pf.updatePrice(sym, seriesBySymbol[sym][d]); });
      // وقف الخسارة / جني الربح على المراكز المفتوحة
      pf.stopLossBreaches().forEach(function (b) {
        var h = pf.holdings[b.symbol];
        var q0 = h.qty;
        var r = pf.sell(b.symbol, q0, seriesBySymbol[b.symbol][d]);
        if (r.ok) { executed.push({ day: d, side: "sell", symbol: b.symbol, qty: q0, price: seriesBySymbol[b.symbol][d], pnl: round2(r.pnl), reason: "وقف خسارة" });
          entry("مدير المخاطر", "يوم " + (d + 1) + ": أُغلق «" + b.symbol + "» بوقف الخسارة (−" + b.dropPct + "%) — نتيجة الصفقة: " + round2(r.pnl)); }
      });
      Object.keys(pf.holdings).forEach(function (sym) {
        var h = pf.holdings[sym];
        var gain = (h.lastPrice - h.avgCost) / h.avgCost;
        if (gain >= BT_RULES.takeProfitPct) {
          var q1 = h.qty;
          var r = pf.sell(sym, q1, h.lastPrice);
          if (r.ok) { executed.push({ day: d, side: "sell", symbol: sym, qty: q1, price: h.lastPrice, pnl: round2(r.pnl), reason: "جني ربح" });
            entry("مدير المخاطر", "يوم " + (d + 1) + ": أُغلق «" + sym + "» بجني الربح (+" + pct(gain) + "%) — نتيجة الصفقة: " + round2(r.pnl)); }
        }
      });
      // إشارات الاستراتيجيات المعتمدة
      selections.forEach(function (sel) {
        var sig = sel.signals[d];
        if (!sig) return;
        var price = seriesBySymbol[sel.symbol][d];
        var held = pf.holdings[sel.symbol];
        if (sig === "buy" && !held) {
          var equityNow = pf.equity();
          var qty = Math.floor((pf.rules.maxPositionWeightPct * equityNow) / price);
          if (qty <= 0) { entry("خبير إدارة المحفظة", "يوم " + (d + 1) + ": إشارة شراء «" + sel.symbol + "» لم تُنفذ — الكمية المحسوبة صفر عند السعر " + price); return; }
          var weightAfter = (qty * price) / equityNow;
          var veto = RiskManager.checkTrade({ instrumentType: "ordinary_share", weightAfter: weightAfter, halted: pf.halted });
          if (veto.veto) { entry("مدير المخاطر", "يوم " + (d + 1) + ": فيتو على شراء «" + sel.symbol + "» — " + veto.reason); return; }
          var rb = pf.buy(sel.symbol, qty, price);
          if (rb.ok) { executed.push({ day: d, side: "buy", symbol: sel.symbol, qty: qty, price: price, reason: "إشارة " + sel.strategyName });
            entry("خبير إدارة المحفظة", "يوم " + (d + 1) + ": فُتحت صفقة «" + sel.symbol + "» × " + qty + " بسعر " + price + " — إشارة استراتيجية «" + sel.strategyName + "» ووزن " + pct(weightAfter) + "% ضمن الحد"); }
          else entry("مدير المخاطر", "يوم " + (d + 1) + ": رفض محرك المحفظة شراء «" + sel.symbol + "» — " + rb.error);
        } else if (sig === "sell" && held) {
          var q2 = held.qty;
          var rs = pf.sell(sel.symbol, q2, price);
          if (rs.ok) { executed.push({ day: d, side: "sell", symbol: sel.symbol, qty: q2, price: price, pnl: round2(rs.pnl), reason: "إشارة بيع " + sel.strategyName });
            entry("خبير الاستراتيجيات", "يوم " + (d + 1) + ": أُغلقت «" + sel.symbol + "» بإشارة بيع «" + sel.strategyName + "» — نتيجة الصفقة: " + round2(rs.pnl)); }
        }
      });
    }
    // إغلاق ما تبقى بنهاية الفترة
    Object.keys(pf.holdings).forEach(function (sym) {
      var h = pf.holdings[sym], last = seriesBySymbol[sym][days - 1];
      var q3 = h.qty;
      pf.updatePrice(sym, last);
      var r = pf.sell(sym, q3, last);
      if (r.ok) { executed.push({ day: days - 1, side: "sell", symbol: sym, qty: q3, price: last, pnl: round2(r.pnl), reason: "إغلاق نهاية الفترة" });
        entry("النظام", "أُغلق المركز المتبقي «" + sym + "» بنهاية فترة المحاكاة — نتيجة الصفقة: " + round2(r.pnl)); }
    });

    var closedPnl = executed.filter(function (t) { return typeof t.pnl === "number"; });
    var winsCount = closedPnl.filter(function (t) { return t.pnl > 0; }).length;
    var report = {
      syntheticNotice: SYNTHETIC_NOTICE,
      seed: options.seed, days: days, initialCash: options.initialCash,
      excluded: excluded,
      passedSymbols: passed.map(function (u) { return u.symbol; }),
      evaluations: evaluations.map(function (e) {
        return { symbol: e.symbol, strategyId: e.strategyId, strategyName: e.strategyName, eligible: e.eligible, veto: e.veto, score: e.score,
          totalReturnPct: e.metrics.totalReturnPct, maxDrawdownPct: e.metrics.maxDrawdownPct, tradesCount: e.metrics.tradesCount, winRatePct: e.metrics.winRatePct };
      }),
      selections: selections.map(function (s) { return { symbol: s.symbol, strategyId: s.strategyId, strategyName: s.strategyName, score: s.score }; }),
      trades: executed,
      closedTrades: closedPnl.length,
      wins: winsCount,
      finalEquity: round2(pf.equity()),
      realizedPnl: round2(pf.realizedPnl),
      totalReturnPct: pct((pf.equity() - options.initialCash) / options.initialCash),
      log: log
    };
    entry("النظام", "انتهى التشغيل الآلي: قيمة المحفظة الافتراضية النهائية " + report.finalEquity + " من " + options.initialCash +
      " (عائد محاكاة " + report.totalReturnPct + "%) — صفقات مغلقة " + report.closedTrades + " منها رابحة " + winsCount +
      ". هذه نتيجة محاكاة على بيانات اصطناعية، وليست وعدًا ولا توقعًا لأي أداء حقيقي.");
    return report;
  }

  var api = {
    SYNTHETIC_NOTICE: SYNTHETIC_NOTICE,
    mulberry32: mulberry32,
    generateSeries: generateSeries,
    sma: sma, rsi: rsi,
    STRATEGIES: STRATEGIES, getStrategy: getStrategy,
    backtest: backtest, BT_RULES: BT_RULES,
    RiskManager: RiskManager,
    CANDIDATES: CANDIDATES, MARKET_NAMES: MARKET_NAMES,
    runAuto: runAuto
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.AutoEngine = api;
})(typeof window !== "undefined" ? window : globalThis);
