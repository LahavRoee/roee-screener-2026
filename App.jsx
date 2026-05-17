import React, { useState, useEffect, useRef } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
  BarChart,
  Bar
} from 'recharts';
import { Search, TrendingUp, AlertCircle, DollarSign, Calculator, BarChart3, Info, Activity, Percent, Scale, TrendingDown, BookOpen, Radar, RefreshCw, Zap, Volume2, ChevronRight } from 'lucide-react';

// ─────────────────────────────────────────────────────────
// SCREENER TICKER LIST — popular US stocks to scan
// ─────────────────────────────────────────────────────────
const SCREENER_TICKERS = [
  'AAPL','MSFT','NVDA','TSLA','GOOGL','AMZN','META','AMD','PLTR','MU',
  'INTC','ORCL','CRM','NFLX','ADBE','AVGO','QCOM','ARM','SNOW','SOFI',
  'RIVN','LCID','COIN','HOOD','RBLX','UBER','LYFT','ABNB','SHOP','SQ',
  'PYPL','ROKU','TWLO','ZM','DOCU','DDOG','NET','CRWD','PANW','OKTA',
  'CVX','XOM','BA','GE','F','GM','DIS','NKLA','SPCE','NIO'
];

// ─────────────────────────────────────────────────────────
// MOCK DATA GENERATOR (deterministic per ticker)
// ─────────────────────────────────────────────────────────
const generateMockData = (ticker, forScreener = false) => {
  const sum = ticker.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);

  const basePrice    = (sum % 200) + 50;
  const peRatio      = ((sum % 40) + 8).toFixed(1);
  const revGrowth    = ((sum % 30) - 5).toFixed(1);
  const grossMargin  = ((sum % 50) + 20);
  const sharesOut    = (sum % 1000) + 500;        // millions
  const currentFcf   = ((basePrice * sharesOut * 0.05) / 1000).toFixed(2); // billions

  const rsi          = (30 + (sum % 50)).toFixed(1);
  const beta         = (0.5 + (sum % 150) / 100).toFixed(2);
  const roe          = ((sum % 30) + 5).toFixed(1);
  const debtToEquity = ((sum % 200) / 100).toFixed(2);

  // Volume: base average + day-to-day variance
  const avgVolume    = ((sum % 50) + 10) * 1_000_000; // 10M – 60M

  const fullHistory  = [];
  let currentPrice   = basePrice * 0.8;
  const daysOfHistory = 200;

  // Seeded pseudo-random using a simple LCG so data is deterministic
  let seed = sum;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) & 0xffffffff;
    return (seed >>> 0) / 0xffffffff;
  };

  for (let i = daysOfHistory; i >= 0; i--) {
    const volatility = (sum % 5) + 1;
    const change     = 1 + ((rand() - 0.45) * (volatility / 100));
    currentPrice     = currentPrice * change;

    // Volume spikes are seeded too
    const volMultiplier = 0.4 + rand() * 2.2; // 0.4x – 2.6x avg
    const dayVolume     = Math.round(avgVolume * volMultiplier);

    const date = new Date();
    date.setDate(date.getDate() - i);
    fullHistory.push({
      date: date.toLocaleDateString('he-IL', { month: 'short', day: 'numeric' }),
      rawDate: date,
      price: Number(currentPrice.toFixed(2)),
      volume: dayVolume
    });
  }

  // ── Moving averages & crossover signals ──────────────────
  const chartData  = [];
  const displayDays = 60;
  let recentBullishCross = false;
  let crossDaysAgo       = null;
  let crossPrice         = null;
  let crossVolume        = null;

  for (let i = daysOfHistory - displayDays; i <= daysOfHistory; i++) {
    const calcMA = (days) => {
      if (i < days) return null;
      let s = 0;
      for (let j = 0; j < days; j++) s += fullHistory[i - j].price;
      return Number((s / days).toFixed(2));
    };
    const calcAvgVol = (days) => {
      if (i < days) return null;
      let s = 0;
      for (let j = 0; j < days; j++) s += fullHistory[i - j].volume;
      return Math.round(s / days);
    };

    const point = {
      date:    fullHistory[i].date,
      price:   fullHistory[i].price,
      volume:  fullHistory[i].volume,
      avgVol:  calcAvgVol(20),
      ma10:    calcMA(10),
      ma20:    calcMA(20),
      ma50:    calcMA(50),
      ma150:   calcMA(150),
    };

    chartData.push(point);

    if (chartData.length > 1) {
      const prev = chartData[chartData.length - 2];
      const curr = chartData[chartData.length - 1];

      if (prev.ma10 != null && prev.ma20 != null && curr.ma10 != null && curr.ma20 != null) {
        if (prev.ma10 <= prev.ma20 && curr.ma10 > curr.ma20) {
          curr.bullishCross = curr.price;
          const daysBack = daysOfHistory - i;
          if (daysBack <= 10) {
            recentBullishCross = true;
            crossDaysAgo       = daysBack;
            crossPrice         = curr.price;
            crossVolume        = curr.volume;
          }
        }
        if (prev.ma10 >= prev.ma20 && curr.ma10 < curr.ma20) {
          curr.bearishCross = curr.price;
        }
      }
    }
  }

  const latest       = chartData[chartData.length - 1];
  const finalPrice   = latest.price;
  const latestVolume = latest.volume;
  const latestAvgVol = latest.avgVol || avgVolume;
  const volumeRatio  = latestVolume / latestAvgVol;

  return {
    ticker: ticker.toUpperCase(),
    companyName: `${ticker.toUpperCase()} Corp`,
    price: finalPrice,
    peRatio,
    revGrowth,
    grossMargin,
    marketCap: ((finalPrice * sharesOut) / 1000).toFixed(2),
    sharesOut,
    fcf: currentFcf,
    rsi,
    beta,
    roe,
    debtToEquity,
    avgVolume,
    latestVolume,
    volumeRatio,
    // Screener-specific
    recentBullishCross,
    crossDaysAgo,
    crossPrice,
    crossVolume,
    ma10: latest.ma10,
    ma20: latest.ma20,
    chartData
  };
};

// ─────────────────────────────────────────────────────────
// SCREENER LOGIC
// ─────────────────────────────────────────────────────────
const MIN_VOLUME_RATIO = 1.5; // current volume must be ≥ 1.5× 20-day avg

const runScreener = () => {
  const results = [];
  for (const ticker of SCREENER_TICKERS) {
    const d = generateMockData(ticker, true);
    if (d.recentBullishCross && d.volumeRatio >= MIN_VOLUME_RATIO) {
      results.push(d);
    }
  }
  // Sort: freshest cross first, then highest volume ratio
  results.sort((a, b) => a.crossDaysAgo - b.crossDaysAgo || b.volumeRatio - a.volumeRatio);
  return results;
};

// ─────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────
const fmtVol = (n) => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(0)}K`;
  return n;
};

// ─────────────────────────────────────────────────────────
// APP
// ─────────────────────────────────────────────────────────
export default function App() {
  const [searchInput,    setSearchInput]    = useState('');
  const [currentTicker,  setCurrentTicker]  = useState('AAPL');
  const [stockData,      setStockData]      = useState(null);
  const [loading,        setLoading]        = useState(true);

  const [dcfInputs, setDcfInputs] = useState({
    growth1_5:       '15',
    growth6_10:      '8',
    terminalMultiple: '15',
    discountRate:    '10'
  });
  const [dcfResult, setDcfResult] = useState(null);

  // ── Screener state ──────────────────────────────────────
  const [screenerResults,  setScreenerResults]  = useState([]);
  const [screenerRunning,  setScreenerRunning]  = useState(false);
  const [screenerDone,     setScreenerDone]     = useState(false);
  const [screenerProgress, setScreenerProgress] = useState(0);

  // ── Load stock data ─────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    setTimeout(() => {
      setStockData(generateMockData(currentTicker));
      setLoading(false);
    }, 600);
  }, [currentTicker]);

  // ── DCF calculation ─────────────────────────────────────
  useEffect(() => {
    if (!stockData) return;
    try {
      const currentFcf = parseFloat(stockData.fcf);
      const g1    = parseFloat(dcfInputs.growth1_5)        / 100;
      const g2    = parseFloat(dcfInputs.growth6_10)       / 100;
      const tMult = parseFloat(dcfInputs.terminalMultiple);
      const dRate = parseFloat(dcfInputs.discountRate)     / 100;
      const shares = parseFloat(stockData.sharesOut);
      if ([currentFcf, g1, g2, tMult, dRate, shares].some(isNaN)) { setDcfResult(null); return; }

      let pvOfFcf = 0, projectedFcf = currentFcf;
      for (let i = 1; i <= 5;  i++) { projectedFcf *= (1 + g1); pvOfFcf += projectedFcf / Math.pow(1 + dRate, i); }
      for (let i = 6; i <= 10; i++) { projectedFcf *= (1 + g2); pvOfFcf += projectedFcf / Math.pow(1 + dRate, i); }

      const pvTerminal            = (projectedFcf * tMult) / Math.pow(1 + dRate, 10);
      const intrinsicValuePerShare = ((pvOfFcf + pvTerminal) * 1000) / shares;
      setDcfResult({
        fairValue:       intrinsicValuePerShare.toFixed(2),
        marginOfSafety: (((intrinsicValuePerShare - stockData.price) / intrinsicValuePerShare) * 100).toFixed(1)
      });
    } catch { setDcfResult(null); }
  }, [dcfInputs, stockData]);

  // ── Search ──────────────────────────────────────────────
  const handleSearch = (e) => {
    e.preventDefault();
    if (searchInput.trim()) setCurrentTicker(searchInput.trim().toUpperCase());
  };

  // ── Screener runner (async with progress) ───────────────
  const handleRunScreener = () => {
    setScreenerRunning(true);
    setScreenerDone(false);
    setScreenerResults([]);
    setScreenerProgress(0);

    const total   = SCREENER_TICKERS.length;
    const batch   = 5;
    let processed = 0;
    const found   = [];

    const processNext = () => {
      const chunk = SCREENER_TICKERS.slice(processed, processed + batch);
      for (const ticker of chunk) {
        const d = generateMockData(ticker, true);
        if (d.recentBullishCross && d.volumeRatio >= MIN_VOLUME_RATIO) found.push(d);
      }
      processed += chunk.length;
      setScreenerProgress(Math.round((processed / total) * 100));

      if (processed < total) {
        setTimeout(processNext, 40); // allow UI to breathe between batches
      } else {
        found.sort((a, b) => a.crossDaysAgo - b.crossDaysAgo || b.volumeRatio - a.volumeRatio);
        setScreenerResults([...found]);
        setScreenerRunning(false);
        setScreenerDone(true);
      }
    };

    setTimeout(processNext, 80);
  };

  // ── Loading screen ──────────────────────────────────────
  if (loading || !stockData) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center font-sans" dir="rtl">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8 font-sans selection:bg-indigo-500/30" dir="rtl">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* ── Header & Search ── */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
              ניתוח מניות מתקדם
            </h1>
            <p className="text-slate-400 text-sm mt-1">הערכת שווי וניתוח פונדמנטלי (השראת Tom Nash)</p>
          </div>
          <form onSubmit={handleSearch} className="relative w-full md:w-auto">
            <input
              type="text"
              placeholder="חפש סימול מניה (למשל TSLA)..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full md:w-64 bg-slate-800 border border-slate-700 text-white px-4 py-2 pr-10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
            <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors">
              <Search className="w-5 h-5" />
            </button>
          </form>
        </div>

        {/* ══════════════════════════════════════════════════
            SCREENER PANEL
        ══════════════════════════════════════════════════ */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
          {/* Header bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-500/10 rounded-lg">
                <Radar className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">סורק מניות — MA10 חוצה את MA20</h2>
                <p className="text-sm text-slate-400 mt-0.5">
                  מחפש בין {SCREENER_TICKERS.length} מניות: חצייה שורית (MA10 &gt; MA20) + נפח מסחר גבוה פי 1.5× ומעלה
                </p>
              </div>
            </div>
            <button
              onClick={handleRunScreener}
              disabled={screenerRunning}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 disabled:text-indigo-600 text-white font-semibold px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-indigo-900/40"
            >
              {screenerRunning
                ? <RefreshCw className="w-4 h-4 animate-spin" />
                : <Zap className="w-4 h-4" />
              }
              {screenerRunning ? `סורק... ${screenerProgress}%` : 'הפעל סריקה'}
            </button>
          </div>

          {/* Progress bar */}
          {screenerRunning && (
            <div className="h-1 bg-slate-800">
              <div
                className="h-full bg-indigo-500 transition-all duration-100"
                style={{ width: `${screenerProgress}%` }}
              />
            </div>
          )}

          {/* Results */}
          {screenerDone && (
            <div className="p-6">
              {screenerResults.length === 0 ? (
                <div className="text-center py-10 text-slate-500">
                  <AlertCircle className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p>לא נמצאו מניות שעומדות בקריטריונים כרגע.</p>
                </div>
              ) : (
                <>
                  <p className="text-sm text-emerald-400 mb-4 flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    נמצאו <strong>{screenerResults.length}</strong> מניות עם איתות חצייה שורית + נפח גבוה
                  </p>

                  {/* Table — desktop */}
                  <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-800">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-800/60 text-slate-400 text-right">
                          <th className="px-4 py-3 font-medium">סימול</th>
                          <th className="px-4 py-3 font-medium">מחיר</th>
                          <th className="px-4 py-3 font-medium">MA10</th>
                          <th className="px-4 py-3 font-medium">MA20</th>
                          <th className="px-4 py-3 font-medium">פער MA10/MA20</th>
                          <th className="px-4 py-3 font-medium flex items-center gap-1 justify-end"><Volume2 className="w-3.5 h-3.5"/>נפח יחסי</th>
                          <th className="px-4 py-3 font-medium">נפח נוכחי</th>
                          <th className="px-4 py-3 font-medium">חצייה לפני</th>
                          <th className="px-4 py-3 font-medium">פעולה</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {screenerResults.map((s) => {
                          const maDiff = s.ma10 && s.ma20
                            ? (((s.ma10 - s.ma20) / s.ma20) * 100).toFixed(2)
                            : '—';
                          return (
                            <tr
                              key={s.ticker}
                              className="hover:bg-slate-800/40 transition-colors cursor-pointer"
                              onClick={() => setCurrentTicker(s.ticker)}
                            >
                              <td className="px-4 py-3">
                                <span className="font-bold text-white">{s.ticker}</span>
                              </td>
                              <td className="px-4 py-3 text-slate-200">${s.price.toFixed(2)}</td>
                              <td className="px-4 py-3 text-amber-400">${s.ma10?.toFixed(2)}</td>
                              <td className="px-4 py-3 text-emerald-400">${s.ma20?.toFixed(2)}</td>
                              <td className="px-4 py-3">
                                <span className="text-emerald-400 font-semibold">+{maDiff}%</span>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2 justify-end">
                                  <div className="w-20 bg-slate-700 rounded-full h-1.5">
                                    <div
                                      className="h-1.5 rounded-full bg-indigo-400"
                                      style={{ width: `${Math.min(100, (s.volumeRatio / 3) * 100)}%` }}
                                    />
                                  </div>
                                  <span className={`font-semibold ${s.volumeRatio >= 2 ? 'text-rose-400' : 'text-indigo-300'}`}>
                                    {s.volumeRatio.toFixed(1)}×
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-slate-300">{fmtVol(s.latestVolume)}</td>
                              <td className="px-4 py-3">
                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                                  s.crossDaysAgo === 0 ? 'bg-emerald-500/20 text-emerald-300' :
                                  s.crossDaysAgo <= 3 ? 'bg-blue-500/20 text-blue-300' :
                                  'bg-slate-700 text-slate-400'
                                }`}>
                                  {s.crossDaysAgo === 0 ? 'היום' : `לפני ${s.crossDaysAgo} ימים`}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  className="text-indigo-400 hover:text-white flex items-center gap-1 text-xs font-medium transition-colors"
                                  onClick={(e) => { e.stopPropagation(); setCurrentTicker(s.ticker); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                >
                                  נתח <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Cards — mobile */}
                  <div className="md:hidden space-y-3">
                    {screenerResults.map((s) => {
                      const maDiff = s.ma10 && s.ma20
                        ? (((s.ma10 - s.ma20) / s.ma20) * 100).toFixed(2)
                        : '—';
                      return (
                        <div
                          key={s.ticker}
                          className="bg-slate-800/50 rounded-xl p-4 border border-slate-700 cursor-pointer"
                          onClick={() => { setCurrentTicker(s.ticker); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                        >
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <span className="text-lg font-bold text-white">{s.ticker}</span>
                              <span className="text-slate-400 text-sm mr-2">${s.price.toFixed(2)}</span>
                            </div>
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                              s.crossDaysAgo === 0 ? 'bg-emerald-500/20 text-emerald-300' :
                              s.crossDaysAgo <= 3 ? 'bg-blue-500/20 text-blue-300' :
                              'bg-slate-700 text-slate-400'
                            }`}>
                              {s.crossDaysAgo === 0 ? 'חצייה היום' : `חצייה לפני ${s.crossDaysAgo} ימים`}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-sm">
                            <div className="text-center">
                              <div className="text-slate-500 text-xs mb-1">MA10</div>
                              <div className="text-amber-400 font-semibold">${s.ma10?.toFixed(2)}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-slate-500 text-xs mb-1">MA20</div>
                              <div className="text-emerald-400 font-semibold">${s.ma20?.toFixed(2)}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-slate-500 text-xs mb-1">נפח יחסי</div>
                              <div className={`font-semibold ${s.volumeRatio >= 2 ? 'text-rose-400' : 'text-indigo-300'}`}>{s.volumeRatio.toFixed(1)}×</div>
                            </div>
                          </div>
                          <div className="mt-3 text-center">
                            <span className="text-emerald-400 text-xs font-semibold">פער MA: +{maDiff}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Screener legend */}
                  <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-500 border-t border-slate-800 pt-4">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>MA10 (קצר)</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block"></span>MA20 (ארוך)</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-400 inline-block"></span>נפח &gt;1.5× ממוצע</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block"></span>נפח &gt;2× (חזק מאוד)</span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Empty state before first run */}
          {!screenerRunning && !screenerDone && (
            <div className="p-10 text-center text-slate-600">
              <Radar className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">לחץ על "הפעל סריקה" כדי לאתר מניות עם איתות חצייה שורית</p>
            </div>
          )}
        </div>

        {/* ── Main Ticker Info ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-xl md:col-span-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-4xl font-bold text-white">{stockData.ticker}</h2>
                <span className="text-sm font-medium px-2 py-1 bg-slate-800 rounded-md text-slate-300">{stockData.companyName}</span>
              </div>
              <div className="text-5xl font-black text-white mb-6">
                ${stockData.price.toFixed(2)}
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-slate-800">
                <span className="text-slate-400 flex items-center gap-2"><DollarSign className="w-4 h-4"/> שווי שוק</span>
                <span className="font-semibold">{stockData.marketCap}B</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-slate-800">
                <span className="text-slate-400 flex items-center gap-2"><BarChart3 className="w-4 h-4"/> מכפיל רווח (P/E)</span>
                <span className={`font-semibold ${stockData.peRatio > 25 ? 'text-amber-400' : 'text-emerald-400'}`}>{stockData.peRatio}</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-slate-800">
                <span className="text-slate-400 flex items-center gap-2"><TrendingUp className="w-4 h-4"/> צמיחת הכנסות</span>
                <span className={`font-semibold ${stockData.revGrowth > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{stockData.revGrowth}%</span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-slate-800">
                <span className="text-slate-400 flex items-center gap-2"><Activity className="w-4 h-4"/> שולי רווח גולמי</span>
                <span className="font-semibold">{stockData.grossMargin}%</span>
              </div>
              {/* Volume row */}
              <div className="flex justify-between items-center">
                <span className="text-slate-400 flex items-center gap-2"><Volume2 className="w-4 h-4"/> נפח יחסי</span>
                <span className={`font-semibold ${stockData.volumeRatio >= 2 ? 'text-rose-400' : stockData.volumeRatio >= 1.5 ? 'text-indigo-300' : 'text-slate-300'}`}>
                  {stockData.volumeRatio.toFixed(1)}× ({fmtVol(stockData.latestVolume)})
                </span>
              </div>
            </div>
          </div>

          {/* Price chart */}
          <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-xl md:col-span-2">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-300">
              <TrendingUp className="w-5 h-5 text-indigo-400"/>
              מגמת מחיר וממוצעים נעים
            </h3>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stockData.chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickMargin={10} />
                  <YAxis stroke="#94a3b8" fontSize={12} domain={['auto', 'auto']} tickFormatter={(v) => `$${v}`} orientation="right" />
                  <RechartsTooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '0.5rem', color: '#f8fafc' }}
                    itemStyle={{ color: '#f8fafc' }}
                    labelStyle={{ color: '#94a3b8', marginBottom: '0.5rem' }}
                  />
                  <Legend verticalAlign="top" height={36}/>
                  <Line name="מחיר"  type="monotone" dataKey="price" stroke="#60a5fa" strokeWidth={3} dot={false} activeDot={{ r: 8, fill: '#60a5fa' }} />
                  <Line name="MA 10" type="monotone" dataKey="ma10"  stroke="#f59e0b" strokeWidth={1.5} dot={false} />
                  <Line name="MA 20" type="monotone" dataKey="ma20"  stroke="#10b981" strokeWidth={1.5} dot={false} />
                  <Line name="MA 50" type="monotone" dataKey="ma50"  stroke="#8b5cf6" strokeWidth={1.5} dot={false} strokeDasharray="5 5" />
                  <Line name="MA 150" type="monotone" dataKey="ma150" stroke="#f43f5e" strokeWidth={1.5} dot={false} />
                  <Line name="חצייה שורית (MA10 > MA20)" type="monotone" dataKey="bullishCross" stroke="none"
                    dot={{ r: 7, fill: '#10b981', stroke: '#ffffff', strokeWidth: 2, style: { filter: 'drop-shadow(0px 0px 10px #10b981)' } }} activeDot={false} />
                  <Line name="חצייה דובית (MA10 < MA20)" type="monotone" dataKey="bearishCross" stroke="none"
                    dot={{ r: 7, fill: '#ef4444', stroke: '#ffffff', strokeWidth: 2, style: { filter: 'drop-shadow(0px 0px 10px #ef4444)' } }} activeDot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Volume mini-chart */}
            <div className="h-[80px] w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stockData.chartData} margin={{ top: 0, right: 20, bottom: 0, left: 0 }}>
                  <YAxis hide domain={['auto', 'auto']} />
                  <XAxis dataKey="date" hide />
                  <RechartsTooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '0.5rem', color: '#f8fafc', fontSize: 11 }}
                    formatter={(v) => [fmtVol(v), 'נפח']}
                    labelStyle={{ color: '#94a3b8' }}
                  />
                  <Bar dataKey="volume" name="נפח" radius={[2, 2, 0, 0]}
                    fill="#6366f1" opacity={0.6}
                    label={false}
                  />
                  {/* Reference line for avg volume — drawn as a separate line series */}
                  <Line type="monotone" dataKey="avgVol" stroke="#f59e0b" strokeWidth={1} dot={false} strokeDasharray="4 3" name="ממוצע נפח" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center gap-4 mt-1 text-xs text-slate-500">
              <span className="flex items-center gap-1.5"><span className="w-3 h-2 bg-indigo-500/60 rounded inline-block"></span>נפח יומי</span>
              <span className="flex items-center gap-1.5"><span className="w-4 border-t border-dashed border-amber-400 inline-block"></span>ממוצע 20 יום</span>
            </div>
          </div>
        </div>

        {/* ── Technical indicators row ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-xl">
            <div className="flex items-center gap-2 text-slate-400 mb-2"><Activity className="w-4 h-4 text-blue-400" /> מדד כוח יחסי (RSI)</div>
            <div className={`text-2xl font-bold ${stockData.rsi > 70 ? 'text-rose-400' : stockData.rsi < 30 ? 'text-emerald-400' : 'text-white'}`}>{stockData.rsi}</div>
            <div className="text-sm mt-1 text-slate-500">{stockData.rsi > 70 ? 'קניית יתר (Overbought)' : stockData.rsi < 30 ? 'מכירת יתר (Oversold)' : 'מגמה ניטרלית'}</div>
          </div>
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-xl">
            <div className="flex items-center gap-2 text-slate-400 mb-2"><TrendingUp className="w-4 h-4 text-amber-400" /> בטא (Beta)</div>
            <div className="text-2xl font-bold text-white">{stockData.beta}</div>
            <div className="text-sm mt-1 text-slate-500">{stockData.beta > 1 ? 'תנודתית יותר מהשוק' : 'יציבה יחסית לשוק'}</div>
          </div>
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-xl">
            <div className="flex items-center gap-2 text-slate-400 mb-2"><Percent className="w-4 h-4 text-emerald-400" /> תשואה להון (ROE)</div>
            <div className="text-2xl font-bold text-white">{stockData.roe}%</div>
            <div className="text-sm mt-1 text-slate-500">רווחיות על הון בעלי המניות</div>
          </div>
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-xl">
            <div className="flex items-center gap-2 text-slate-400 mb-2"><Scale className="w-4 h-4 text-rose-400" /> חוב להון (D/E)</div>
            <div className="text-2xl font-bold text-white">{stockData.debtToEquity}</div>
            <div className="text-sm mt-1 text-slate-500">{stockData.debtToEquity > 1.5 ? 'סיכון מינוף גבוה' : 'רמת מינוף סבירה'}</div>
          </div>
        </div>

        {/* ── Bottom row: DCF + Insights ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* DCF Calculator */}
          <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 shadow-xl flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Calculator className="w-5 h-5 text-indigo-400" />
                מודל הערכת שווי (DCF)
              </h2>
            </div>

            <div className="bg-slate-800/50 p-4 rounded-lg mb-6 border border-slate-700/50 flex items-start gap-3">
              <BookOpen className="w-5 h-5 text-blue-400 mt-0.5 shrink-0" />
              <p className="text-sm text-slate-300 leading-relaxed">
                <strong className="text-white block mb-1">מה זה DCF ב-60 שניות?</strong>
                תאר לעצמך שאתה קונה מכונה שמייצרת כסף. כמה תהיה מוכן לשלם עליה היום? זה תלוי בכמה כסף היא תייצר <strong>בעתיד</strong>. המודל הזה (Discounted Cash Flow) עושה בדיוק את זה: הוא לוקח את כל הכסף שהחברה צפויה להרוויח בשנים הבאות, ומחשב כמה הכסף הזה שווה <strong>היום</strong>. אם התוצאה (השווי ההוגן) גבוהה ממחיר המניה כרגע - המניה עשויה להיות זולה ("בהנחה").
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-grow">
              <div className="space-y-1 relative group">
                <label className="text-sm text-slate-400 flex items-center gap-1 cursor-help">
                  צמיחה (שנים 1-5) %
                  <Info className="w-3.5 h-3.5 text-slate-500" />
                  <div className="absolute top-full left-0 mt-2 w-64 p-3 bg-slate-800 text-slate-200 text-xs rounded-lg border border-slate-700 shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10 pointer-events-none">
                    <strong className="text-white block mb-1">בכמה החברה תצמח בשנים הקרובות?</strong>
                    זהו אחוז הגידול השנתי הצפוי ברווחים ב-5 השנים הראשונות.<br/><br/>
                    <span className="text-indigo-300">טיפ: טכנולוגיה גדולה 10%-20%, מסורתי 5%-10%.</span>
                  </div>
                </label>
                <div className="relative">
                  <input type="number" value={dcfInputs.growth1_5}
                    onChange={(e) => setDcfInputs({...dcfInputs, growth1_5: e.target.value})}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-indigo-500 transition-colors" />
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">%</div>
                </div>
              </div>

              <div className="space-y-1 relative group">
                <label className="text-sm text-slate-400 flex items-center gap-1 cursor-help">
                  צמיחה (שנים 6-10) %
                  <Info className="w-3.5 h-3.5 text-slate-500" />
                  <div className="absolute top-full left-0 mt-2 w-64 p-3 bg-slate-800 text-slate-200 text-xs rounded-lg border border-slate-700 shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10 pointer-events-none">
                    <strong className="text-white block mb-1">בכמה היא תצמח לאחר מכן?</strong>
                    בד"כ הצמיחה תאט. שים מספר נמוך יותר מהשנים הראשונות.
                  </div>
                </label>
                <div className="relative">
                  <input type="number" value={dcfInputs.growth6_10}
                    onChange={(e) => setDcfInputs({...dcfInputs, growth6_10: e.target.value})}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-indigo-500 transition-colors" />
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">%</div>
                </div>
              </div>

              <div className="space-y-1 relative group">
                <label className="text-sm text-slate-400 flex items-center gap-1 cursor-help">
                  מכפיל טרמינלי (Terminal)
                  <Info className="w-3.5 h-3.5 text-slate-500" />
                  <div className="absolute top-full left-0 mt-2 w-64 p-3 bg-slate-800 text-slate-200 text-xs rounded-lg border border-slate-700 shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10 pointer-events-none">
                    <strong className="text-white block mb-1">בכמה נוכל למכור בעוד 10 שנים?</strong>
                    ממוצע היסטורי: ~15. איכותיות: 15-20. שמרני: 10-12.
                  </div>
                </label>
                <input type="number" value={dcfInputs.terminalMultiple}
                  onChange={(e) => setDcfInputs({...dcfInputs, terminalMultiple: e.target.value})}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-indigo-500 transition-colors" />
              </div>

              <div className="space-y-1 relative group">
                <label className="text-sm text-slate-400 flex items-center gap-1 cursor-help">
                  תשואה מבוקשת (היוון) %
                  <Info className="w-3.5 h-3.5 text-slate-500" />
                  <div className="absolute top-full right-0 mt-2 w-64 p-3 bg-slate-800 text-slate-200 text-xs rounded-lg border border-slate-700 shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10 pointer-events-none">
                    <strong className="text-white block mb-1">כמה רווח אתה דורש?</strong>
                    רוב המשקיעים: 9%-12%. סיכון גבוה = מספר גבוה יותר.
                  </div>
                </label>
                <div className="relative">
                  <input type="number" value={dcfInputs.discountRate}
                    onChange={(e) => setDcfInputs({...dcfInputs, discountRate: e.target.value})}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-indigo-500 transition-colors" />
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">%</div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-800">
              {dcfResult ? (
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div className="text-center sm:text-right">
                    <div className="text-slate-400 text-sm mb-1">שווי הוגן למניה</div>
                    <div className="text-3xl font-bold text-white">${dcfResult.fairValue}</div>
                  </div>
                  <div className="w-px h-12 bg-slate-800 hidden sm:block"></div>
                  <div className="text-center sm:text-right">
                    <div className="text-slate-400 text-sm mb-1">מרווח ביטחון</div>
                    <div className={`text-2xl font-bold flex items-center gap-1 justify-center sm:justify-start ${parseFloat(dcfResult.marginOfSafety) > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {parseFloat(dcfResult.marginOfSafety) > 0 ? <TrendingUp className="w-5 h-5"/> : <TrendingDown className="w-5 h-5"/>}
                      {Math.abs(dcfResult.marginOfSafety)}%
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-slate-500 py-4 flex items-center justify-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  <span>אנא הזן נתונים תקינים לחישוב</span>
                </div>
              )}
            </div>
          </div>

          {/* Insights Panel */}
          <div className="bg-gradient-to-br from-indigo-900/40 to-slate-900 p-6 rounded-xl border border-indigo-500/20 shadow-xl">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Info className="w-5 h-5 text-indigo-400" />
              תובנות אוטומטיות
            </h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3 bg-slate-800/50 rounded-lg">
                <div className={`mt-0.5 ${stockData.peRatio < 15 ? 'text-emerald-400' : stockData.peRatio > 25 ? 'text-rose-400' : 'text-amber-400'}`}>
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">הערכת שווי יחסית (P/E)</h4>
                  <p className="text-sm text-slate-400 mt-1">
                    {stockData.peRatio < 15 ? 'מכפיל הרווח נמוך יחסית (מתחת ל-15), עשוי להצביע על תמחור חסר לעומת השוק.' :
                     stockData.peRatio > 25 ? 'מכפיל הרווח גבוה יחסית (מעל 25), השוק מתמחר צמיחה גבוהה עתידית או שהמניה יקרה.' :
                     'מכפיל הרווח נמצא בטווח הממוצע של השוק.'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-slate-800/50 rounded-lg">
                <div className={`mt-0.5 ${stockData.revGrowth > 10 ? 'text-emerald-400' : stockData.revGrowth > 0 ? 'text-amber-400' : 'text-rose-400'}`}>
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">מנוע צמיחה</h4>
                  <p className="text-sm text-slate-400 mt-1">
                    {stockData.revGrowth > 10 ? 'החברה מציגה צמיחה דו-ספרתית חזקה בהכנסות, סימן חיובי מאוד למשקיעי צמיחה.' :
                     stockData.revGrowth > 0 ? 'צמיחה חיובית אך מתונה בהכנסות. יש לבדוק אם שולי הרווח מפצים על כך.' :
                     'החברה מציגה ירידה בהכנסות. נדרשת בדיקת עומק לסיבות (מחזוריות או בעיה מהותית).'}
                  </p>
                </div>
              </div>

              {/* Screener signal insight */}
              <div className="flex items-start gap-3 p-3 bg-slate-800/50 rounded-lg">
                <div className={`mt-0.5 ${stockData.recentBullishCross ? 'text-emerald-400' : 'text-slate-500'}`}>
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">איתות טכני — MA10 / MA20</h4>
                  <p className="text-sm text-slate-400 mt-1">
                    {stockData.recentBullishCross
                      ? `MA10 חצה כלפי מעלה את MA20 לפני ${stockData.crossDaysAgo} ימים${stockData.volumeRatio >= 1.5 ? ' עם נפח מסחר גבוה — איתות חיובי.' : '.'}`
                      : stockData.ma10 && stockData.ma20 && stockData.ma10 > stockData.ma20
                        ? 'MA10 מעל MA20 — מגמה עולה קיימת, אין חצייה טרייה בחלון של 10 ימים.'
                        : 'MA10 מתחת ל-MA20 — אין מגמה עולה כרגע.'
                    }
                  </p>
                </div>
              </div>

              {/* Volume insight */}
              <div className="flex items-start gap-3 p-3 bg-slate-800/50 rounded-lg">
                <div className={`mt-0.5 ${stockData.volumeRatio >= 1.5 ? 'text-indigo-400' : 'text-slate-500'}`}>
                  <Volume2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm">נפח מסחר</h4>
                  <p className="text-sm text-slate-400 mt-1">
                    {stockData.volumeRatio >= 2
                      ? `נפח גבוה מאוד: ${stockData.volumeRatio.toFixed(1)}× מהממוצע. מצביע על עניין מוסדי אפשרי.`
                      : stockData.volumeRatio >= 1.5
                        ? `נפח מוגבר: ${stockData.volumeRatio.toFixed(1)}× מהממוצע. מאמת תנועות מחיר.`
                        : `נפח רגיל (${stockData.volumeRatio.toFixed(1)}× ממוצע). אין הגברה משמעותית.`
                    }
                  </p>
                </div>
              </div>

              {dcfResult && (
                <div className="flex items-start gap-3 p-3 bg-slate-800/50 rounded-lg">
                  <div className={`mt-0.5 ${parseFloat(dcfResult.marginOfSafety) > 15 ? 'text-emerald-400' : parseFloat(dcfResult.marginOfSafety) > 0 ? 'text-amber-400' : 'text-rose-400'}`}>
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">מסקנת DCF</h4>
                    <p className="text-sm text-slate-400 mt-1">
                      {parseFloat(dcfResult.marginOfSafety) > 15 ? 'על פי המודל, למניה יש מרווח ביטחון מצוין (מעל 15%). נחשבת הזדמנות קנייה.' :
                       parseFloat(dcfResult.marginOfSafety) > 0 ? 'המניה מתומחרת מעט מתחת לשוויה ההוגן. מרווח הביטחון גבולי.' :
                       'המניה נסחרת מעל השווי ההוגן המחושב. ייתכן שתמחור השוק אופטימי מדי.'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 text-xs text-slate-500 text-center border-t border-slate-800 pt-4">
              * הנתונים מבוססים על סימולציה ואינם מהווים ייעוץ השקעות.
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
