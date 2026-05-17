import React, { useState, useEffect, useRef } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer, Legend,
  BarChart, Bar, ReferenceLine,
} from 'recharts';
import {
  Search, TrendingUp, AlertCircle, DollarSign, Calculator,
  BarChart3, Info, Activity, Percent, Scale, TrendingDown,
  BookOpen, Radar, RefreshCw, Zap, Volume2, ChevronRight,
  Flame, Briefcase, Plus, Trash2, Camera, X, Upload,
} from 'lucide-react';

// ── DESIGN TOKENS ─────────────────────────────────────────
const T = {
  bg:        '#000000',
  card:      '#0f0f0f',
  cardAlt:   '#161616',
  border:    '#2a2a2a',
  borderRed: '#c41e3a',
  red:       '#e63946',
  redBright: '#ff1744',
  redGlow:   'rgba(230,57,70,0.22)',
  white:     '#ffffff',
  muted:     '#888888',
  dim:       '#444444',
  green:     '#4caf50',
};

// ── SCREENER TICKER LIST ──────────────────────────────────
const SCREENER_TICKERS = [
  'AAPL','MSFT','NVDA','TSLA','GOOGL','AMZN','META','AMD','PLTR','MU',
  'INTC','ORCL','CRM','NFLX','ADBE','AVGO','QCOM','ARM','SNOW','SOFI',
  'RIVN','LCID','COIN','HOOD','RBLX','UBER','LYFT','ABNB','SHOP','SQ',
  'PYPL','ROKU','TWLO','ZM','DOCU','DDOG','NET','CRWD','PANW','OKTA',
  'CVX','XOM','BA','GE','F','GM','DIS','NKLA','SPCE','NIO',
];

// ── MOCK DATA GENERATOR ───────────────────────────────────
const generateMockData = (ticker) => {
  const sum = ticker.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  let seed = sum * 31 + ticker.length * 17;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) & 0xffffffff;
    return (seed >>> 0) / 0xffffffff;
  };

  const basePrice    = (sum % 200) + 50;
  const peRatio      = ((sum % 40) + 8).toFixed(1);
  const revGrowth    = ((sum % 30) - 5).toFixed(1);
  const grossMargin  = (sum % 50) + 20;
  const sharesOut    = (sum % 1000) + 500;
  const currentFcf   = ((basePrice * sharesOut * 0.05) / 1000).toFixed(2);
  const rsi          = (30 + (sum % 50)).toFixed(1);
  const beta         = (0.5 + (sum % 150) / 100).toFixed(2);
  const roe          = ((sum % 30) + 5).toFixed(1);
  const debtToEquity = ((sum % 200) / 100).toFixed(2);
  const avgVolume    = ((sum % 50) + 10) * 1_000_000;

  const daysOfHistory = 200;
  const full = [];
  let cp = basePrice * 0.8;

  for (let i = daysOfHistory; i >= 0; i--) {
    const vol = (sum % 5) + 1;
    cp *= 1 + ((rand() - 0.45) * (vol / 100));
    const r = rand();
    const vm = r > 0.8 ? 1.5 + rand() * 1.5 : 0.3 + rand() * 1.2;
    full.push({ price: Number(cp.toFixed(2)), volume: Math.round(avgVolume * vm) });
  }

  const chartData  = [];
  const displayDays = 60;
  let recentBullishCross = false, crossDaysAgo = null;
  let crossPrice = null, crossVolume = null, crossVolumeRatio = null;

  for (let i = daysOfHistory - displayDays; i <= daysOfHistory; i++) {
    const calcMA = (d) => {
      if (i < d) return null;
      let s = 0; for (let j = 0; j < d; j++) s += full[i-j].price;
      return Number((s/d).toFixed(2));
    };
    const calcAvgVol = (d) => {
      if (i < d) return null;
      let s = 0; for (let j = 0; j < d; j++) s += full[i-j].volume;
      return Math.round(s/d);
    };
    const date = new Date();
    date.setDate(date.getDate() - (daysOfHistory - i));
    const avgVol = calcAvgVol(20);

    const point = {
      date:    date.toLocaleDateString('he-IL', { month:'short', day:'numeric' }),
      daysAgo: daysOfHistory - i,
      price:   full[i].price,
      volume:  full[i].volume,
      avgVol,
      ma10:    calcMA(10),
      ma20:    calcMA(20),
      ma50:    calcMA(50),
      ma150:   calcMA(150),
    };
    chartData.push(point);

    if (chartData.length > 1) {
      const prev = chartData[chartData.length-2];
      const curr = chartData[chartData.length-1];
      if (prev.ma10 != null && prev.ma20 != null && curr.ma10 != null && curr.ma20 != null) {
        if (prev.ma10 <= prev.ma20 && curr.ma10 > curr.ma20) {
          curr.bullishCross = curr.price;
          const db = daysOfHistory - i;
          if (db <= 10) {
            recentBullishCross = true; crossDaysAgo = db;
            crossPrice = curr.price; crossVolume = curr.volume;
            crossVolumeRatio = curr.volume / (avgVol || avgVolume);
          }
        }
        if (prev.ma10 >= prev.ma20 && curr.ma10 < curr.ma20) curr.bearishCross = curr.price;
      }
    }
  }

  const latest      = chartData[chartData.length-1];
  const volumeRatio = latest.volume / (latest.avgVol || avgVolume);
  const tripleStack = !!(latest.ma10 && latest.ma20 && latest.ma50 &&
    latest.ma10 > latest.ma20 && latest.ma20 > latest.ma50);

  return {
    ticker: ticker.toUpperCase(), companyName: `${ticker.toUpperCase()} Corp`,
    price: latest.price, peRatio, revGrowth, grossMargin,
    marketCap: ((latest.price * sharesOut) / 1000).toFixed(2),
    sharesOut, fcf: currentFcf, rsi, beta, roe, debtToEquity,
    avgVolume, latestVolume: latest.volume, volumeRatio,
    recentBullishCross, crossDaysAgo, crossPrice, crossVolume, crossVolumeRatio,
    tripleStack, ma10: latest.ma10, ma20: latest.ma20, ma50: latest.ma50,
    chartData,
  };
};

// ── HELPERS ───────────────────────────────────────────────
const fmtVol = (n) =>
  n >= 1_000_000 ? `${(n/1_000_000).toFixed(1)}M` :
  n >= 1_000     ? `${(n/1_000).toFixed(0)}K`      : String(n);

const fmtPct = (n, plus = true) =>
  `${plus && n > 0 ? '+' : ''}${n.toFixed(2)}%`;

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'#161616', border:'1px solid #2a2a2a', padding:'10px 14px',
      fontFamily:'Fira Code, monospace', fontSize:11 }}>
      <p style={{ color:'#888', marginBottom:6 }}>{label}</p>
      {payload.map(p => p.value != null && (
        <p key={p.name} style={{ color: p.color || '#fff', margin:'2px 0' }}>
          {p.name}: {p.value > 10000 ? fmtVol(p.value) : `$${Number(p.value).toFixed(2)}`}
        </p>
      ))}
    </div>
  );
};

const MIN_VOLUME_RATIO = 1.0;

// ── SHARED INPUT STYLE ────────────────────────────────────
const inputStyle = {
  background: '#161616', border: '1px solid #2a2a2a', color: '#fff',
  padding: '8px 12px', fontFamily: 'Fira Code, monospace', fontSize:12,
  outline: 'none', width: '100%',
};

// ── APP ───────────────────────────────────────────────────
export default function App() {
  const [searchInput,   setSearchInput]   = useState('');
  const [currentTicker, setCurrentTicker] = useState('AAPL');
  const [stockData,     setStockData]     = useState(null);
  const [loading,       setLoading]       = useState(true);

  const [dcfInputs, setDcfInputs] = useState({
    growth1_5:'15', growth6_10:'8', terminalMultiple:'15', discountRate:'10',
  });
  const [dcfResult, setDcfResult] = useState(null);

  // ── Screener ──
  const [screenerResults,  setScreenerResults]  = useState([]);
  const [screenerRunning,  setScreenerRunning]  = useState(false);
  const [screenerDone,     setScreenerDone]     = useState(false);
  const [screenerProgress, setScreenerProgress] = useState(0);

  // ── Portfolio ──
  const [portfolio, setPortfolio] = useState(() => {
    try { return JSON.parse(localStorage.getItem('roeesPortfolio') || '[]'); }
    catch { return []; }
  });
  const [showPortfolio, setShowPortfolio] = useState(false);
  const [portfolioView, setPortfolioView] = useState('list'); // 'list'|'add'|'shot'
  const [newPos, setNewPos] = useState({ ticker:'', buyPrice:'', buyDate:'', shares:'' });
  const [shotImg, setShotImg] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('roeesPortfolio', JSON.stringify(portfolio));
  }, [portfolio]);

  // ── Load stock ──
  useEffect(() => {
    setLoading(true);
    setTimeout(() => { setStockData(generateMockData(currentTicker)); setLoading(false); }, 300);
  }, [currentTicker]);

  // ── DCF ──
  useEffect(() => {
    if (!stockData) return;
    try {
      const fcf = parseFloat(stockData.fcf), g1 = parseFloat(dcfInputs.growth1_5)/100,
            g2 = parseFloat(dcfInputs.growth6_10)/100, tm = parseFloat(dcfInputs.terminalMultiple),
            dr = parseFloat(dcfInputs.discountRate)/100, sh = parseFloat(stockData.sharesOut);
      if ([fcf,g1,g2,tm,dr,sh].some(isNaN)) { setDcfResult(null); return; }
      let pv = 0, pf = fcf;
      for (let i=1;i<=5;i++)  { pf*=(1+g1); pv+=pf/Math.pow(1+dr,i); }
      for (let i=6;i<=10;i++) { pf*=(1+g2); pv+=pf/Math.pow(1+dr,i); }
      const fair = ((pv + (pf*tm)/Math.pow(1+dr,10))*1000)/sh;
      setDcfResult({ fairValue: fair.toFixed(2),
        marginOfSafety: (((fair-stockData.price)/fair)*100).toFixed(1) });
    } catch { setDcfResult(null); }
  }, [dcfInputs, stockData]);

  // ── Portfolio helpers ──
  const openAdd = () => {
    const today = new Date().toISOString().split('T')[0];
    setNewPos({ ticker: currentTicker, buyPrice:'', buyDate: today, shares:'' });
    setShotImg(null); setPortfolioView('add');
  };
  const openShot = () => {
    const today = new Date().toISOString().split('T')[0];
    setNewPos({ ticker: currentTicker, buyPrice:'', buyDate: today, shares:'' });
    setShotImg(null); setPortfolioView('shot');
  };
  const addPosition = () => {
    if (!newPos.ticker || !newPos.buyPrice) return;
    setPortfolio(p => {
      const filtered = p.filter(x => x.ticker !== newPos.ticker.toUpperCase());
      return [...filtered, {
        id: Date.now(),
        ticker: newPos.ticker.toUpperCase(),
        buyPrice: parseFloat(newPos.buyPrice),
        buyDate: newPos.buyDate,
        shares: parseFloat(newPos.shares) || 0,
      }];
    });
    setPortfolioView('list'); setShotImg(null);
  };
  const removePosition = (id) => setPortfolio(p => p.filter(x => x.id !== id));

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setShotImg(ev.target.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // ── Screener runner ──
  const handleRunScreener = () => {
    setScreenerRunning(true); setScreenerDone(false);
    setScreenerResults([]); setScreenerProgress(0);
    const total = SCREENER_TICKERS.length, batchSz = 5;
    let processed = 0;
    const tripleFound = [], crossFound = [];
    const processNext = () => {
      SCREENER_TICKERS.slice(processed, processed + batchSz).forEach(t => {
        const d = generateMockData(t);
        if (d.tripleStack) tripleFound.push(d);
        else if (d.recentBullishCross && (d.crossVolumeRatio||0) >= MIN_VOLUME_RATIO) crossFound.push(d);
      });
      processed += batchSz;
      setScreenerProgress(Math.round((processed/total)*100));
      if (processed < total) { setTimeout(processNext, 30); }
      else {
        tripleFound.sort((a,b) => b.ma10-a.ma10);
        crossFound.sort((a,b) => a.crossDaysAgo-b.crossDaysAgo||(b.crossVolumeRatio||0)-(a.crossVolumeRatio||0));
        setScreenerResults([...tripleFound, ...crossFound]);
        setScreenerRunning(false); setScreenerDone(true);
      }
    };
    setTimeout(processNext, 60);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchInput.trim()) setCurrentTicker(searchInput.trim().toUpperCase());
  };

  if (loading || !stockData) {
    return (
      <div style={{ minHeight:'100vh', background:'#000', display:'flex', alignItems:'center',
        justifyContent:'center', fontFamily:'Fira Code, monospace' }}>
        <span style={{ color: T.red, letterSpacing:4, fontSize:13 }}>LOADING...</span>
      </div>
    );
  }

  // ── Portfolio computations ──
  const myPosition   = portfolio.find(p => p.ticker === stockData.ticker);
  const pnlPct       = myPosition ? ((stockData.price - myPosition.buyPrice) / myPosition.buyPrice * 100) : 0;
  const pnlDollar    = myPosition ? (stockData.price - myPosition.buyPrice) * (myPosition.shares || 1) : 0;
  const todayMs      = Date.now();
  const buyDateObj   = myPosition?.buyDate ? new Date(myPosition.buyDate) : null;
  const daysAgoBuy   = buyDateObj ? Math.round((todayMs - buyDateObj) / 86400000) : -1;
  const buyChartPt   = daysAgoBuy >= 0 && daysAgoBuy <= 60
    ? stockData.chartData.find(d => d.daysAgo === daysAgoBuy) : null;

  // Chart data with buy-marker injected
  const chartDataWithBuy = stockData.chartData.map(d => ({
    ...d,
    buyMark: myPosition && buyChartPt && d.daysAgo === daysAgoBuy ? myPosition.buyPrice : null,
  }));

  // Portfolio stats for panel
  const portfolioStats = portfolio.map(p => {
    const cur = generateMockData(p.ticker).price;
    const invested = p.buyPrice * (p.shares || 1);
    const current  = cur * (p.shares || 1);
    return { ...p, currentPrice: cur, pnlDollar: current - invested,
      pnlPct: (cur - p.buyPrice) / p.buyPrice * 100, invested, current };
  });
  const totalInvested  = portfolioStats.reduce((s, p) => s + p.invested, 0);
  const totalCurrent   = portfolioStats.reduce((s, p) => s + p.current, 0);
  const totalPnlPct    = totalInvested > 0 ? (totalCurrent - totalInvested) / totalInvested * 100 : 0;

  const tripleStackActive = stockData.tripleStack;
  const glowStyle = tripleStackActive
    ? { border:`1px solid ${T.borderRed}`, boxShadow:`0 0 24px ${T.redGlow}` }
    : { border:`1px solid ${T.border}` };

  // ── RENDER ────────────────────────────────────────────
  return (
    <div dir="rtl" style={{ minHeight:'100vh', background:T.bg, color:T.white,
      fontFamily:'Fira Code, Fira Sans, monospace', padding:'24px' }}>

      <style>{`
        * { box-sizing:border-box; margin:0; padding:0; }
        body, #root { background:#000; }
        input::placeholder { color:#444; }
        input[type=number]::-webkit-inner-spin-button { opacity:.3; }
        input[type=date]::-webkit-calendar-picker-indicator { filter: invert(0.5); }
        ::-webkit-scrollbar { width:5px; height:5px; }
        ::-webkit-scrollbar-track { background:#000; }
        ::-webkit-scrollbar-thumb { background:#2a2a2a; }
        ::-webkit-scrollbar-thumb:hover { background:#c41e3a; }
        @keyframes spin { to { transform:rotate(360deg); } }
        @keyframes pulse {
          0%,100% { box-shadow:0 0 10px rgba(230,57,70,.4); }
          50%      { box-shadow:0 0 26px rgba(230,57,70,.85); }
        }
        @keyframes fadein { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:translateY(0); } }
        .animate-fadein { animation: fadein 0.25s ease forwards; }
        button:focus-visible { outline: 2px solid #e63946; outline-offset: 2px; }
      `}</style>

      <div style={{ maxWidth:1340, margin:'0 auto', display:'flex', flexDirection:'column', gap:18 }}>

        {/* ══ HEADER ════════════════════════════════════ */}
        <div style={{ display:'flex', flexWrap:'wrap', alignItems:'center',
          justifyContent:'space-between', gap:14,
          borderBottom:`2px solid ${T.borderRed}`, paddingBottom:18 }}>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <Flame size={26} color={T.redBright} />
              <h1 style={{ fontSize:24, fontWeight:700, letterSpacing:2, textTransform:'uppercase' }}>
                Roee's Screener <span style={{ color:T.red }}>2026</span>
              </h1>
            </div>
            <p style={{ color:T.muted, fontSize:10, letterSpacing:3, marginTop:4, textTransform:'uppercase' }}>
              Advanced Stock Analysis · Tom Nash Inspired
            </p>
          </div>

          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            {/* Portfolio toggle */}
            <button
              onClick={() => setShowPortfolio(v => !v)}
              style={{
                display:'flex', alignItems:'center', gap:8,
                background: showPortfolio ? T.red : 'transparent',
                border:`1px solid ${showPortfolio ? T.red : T.border}`,
                color: showPortfolio ? T.white : T.muted,
                padding:'9px 16px', cursor:'pointer',
                fontFamily:'Fira Code, monospace', fontSize:11,
                letterSpacing:2, textTransform:'uppercase', transition:'all 150ms',
              }}
            >
              <Briefcase size={13}/>
              MY PORTFOLIO
              {portfolio.length > 0 && (
                <span style={{ background:T.red, color:T.white, borderRadius:'50%',
                  width:17, height:17, fontSize:9, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  {portfolio.length}
                </span>
              )}
            </button>

            {/* Search */}
            <form onSubmit={handleSearch} style={{ display:'flex' }}>
              <input
                type="text" placeholder="TICKER... (TSLA)"
                value={searchInput} onChange={e => setSearchInput(e.target.value)}
                style={{ ...inputStyle, width:180, borderRight:'none' }}
              />
              <button type="submit" style={{ background:T.red, border:'none', color:T.white,
                padding:'9px 14px', cursor:'pointer', display:'flex', alignItems:'center' }}>
                <Search size={15}/>
              </button>
            </form>
          </div>
        </div>

        {/* ══ PORTFOLIO PANEL ═══════════════════════════ */}
        {showPortfolio && (
          <div className="animate-fadein" style={{ background:T.card, border:`1px solid ${T.borderRed}`,
            boxShadow:`0 0 20px ${T.redGlow}` }}>

            {/* Panel header */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between',
              padding:'14px 20px', borderBottom:`1px solid ${T.border}` }}>
              <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                <Briefcase size={16} color={T.red}/>
                <span style={{ fontWeight:700, fontSize:13, letterSpacing:2, textTransform:'uppercase' }}>
                  My Portfolio
                </span>
                {portfolio.length > 0 && (
                  <span style={{ fontSize:11, color:T.muted }}>
                    · {portfolio.length} positions ·{' '}
                    <span style={{ color: totalPnlPct >= 0 ? T.green : T.red, fontWeight:700 }}>
                      {fmtPct(totalPnlPct)}
                    </span>
                    {' '}total P&L
                  </span>
                )}
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <button onClick={openAdd}
                  style={{ display:'flex', alignItems:'center', gap:6, background:T.red,
                    border:'none', color:T.white, padding:'7px 14px', cursor:'pointer',
                    fontFamily:'Fira Code, monospace', fontSize:11, letterSpacing:1, textTransform:'uppercase' }}>
                  <Plus size={12}/> ADD POSITION
                </button>
                <button onClick={openShot}
                  style={{ display:'flex', alignItems:'center', gap:6, background:'transparent',
                    border:`1px solid ${T.border}`, color:T.muted, padding:'7px 14px', cursor:'pointer',
                    fontFamily:'Fira Code, monospace', fontSize:11, letterSpacing:1, textTransform:'uppercase',
                    transition:'all 150ms' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = T.red; e.currentTarget.style.color = T.white; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.muted; }}>
                  <Camera size={12}/> FROM SCREENSHOT
                </button>
                <button onClick={() => setShowPortfolio(false)}
                  style={{ background:'transparent', border:`1px solid ${T.border}`, color:T.muted,
                    padding:'7px 10px', cursor:'pointer', transition:'all 150ms' }}
                  onMouseEnter={e => e.currentTarget.style.color = T.white}
                  onMouseLeave={e => e.currentTarget.style.color = T.muted}>
                  <X size={14}/>
                </button>
              </div>
            </div>

            <div style={{ padding:'16px 20px', display:'flex', gap:20, flexWrap:'wrap' }}>

              {/* Positions table */}
              <div style={{ flex:'1 1 0', minWidth:0 }}>
                {portfolio.length === 0 ? (
                  <div style={{ color:T.dim, fontSize:11, letterSpacing:2, textAlign:'center', padding:'24px 0' }}>
                    NO POSITIONS — ADD YOUR FIRST HOLDING
                  </div>
                ) : (
                  <div style={{ overflowX:'auto' }}>
                    <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12,
                      fontFamily:'Fira Code, monospace' }}>
                      <thead>
                        <tr style={{ borderBottom:`1px solid ${T.border}` }}>
                          {['TICKER','ENTRY','DATE','SHARES','CURRENT','P&L %','P&L $',''].map(h => (
                            <th key={h} style={{ padding:'6px 10px', textAlign:'right', color:T.dim,
                              fontSize:9, fontWeight:600, letterSpacing:2, textTransform:'uppercase' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {portfolioStats.map(p => (
                          <tr key={p.id}
                            onClick={() => setCurrentTicker(p.ticker)}
                            style={{ borderBottom:`1px solid ${T.border}`, cursor:'pointer',
                              background: currentTicker === p.ticker ? 'rgba(230,57,70,0.06)' : 'transparent',
                              transition:'background 150ms' }}
                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                            onMouseLeave={e => e.currentTarget.style.background =
                              currentTicker === p.ticker ? 'rgba(230,57,70,0.06)' : 'transparent'}>
                            <td style={{ padding:'9px 10px', fontWeight:700, color:T.white }}>{p.ticker}</td>
                            <td style={{ padding:'9px 10px', color:T.muted }}>${p.buyPrice.toFixed(2)}</td>
                            <td style={{ padding:'9px 10px', color:T.dim, fontSize:11 }}>{p.buyDate || '—'}</td>
                            <td style={{ padding:'9px 10px', color:T.muted }}>{p.shares || 1}</td>
                            <td style={{ padding:'9px 10px', color:T.white }}>${p.currentPrice.toFixed(2)}</td>
                            <td style={{ padding:'9px 10px', fontWeight:700,
                              color: p.pnlPct >= 0 ? T.green : T.red }}>
                              {fmtPct(p.pnlPct)}
                            </td>
                            <td style={{ padding:'9px 10px',
                              color: p.pnlDollar >= 0 ? T.green : T.red }}>
                              {p.pnlDollar >= 0 ? '+' : ''}${p.pnlDollar.toFixed(2)}
                            </td>
                            <td style={{ padding:'9px 10px' }}>
                              <button onClick={e => { e.stopPropagation(); removePosition(p.id); }}
                                style={{ background:'transparent', border:'none', color:T.dim,
                                  cursor:'pointer', padding:'2px 4px', transition:'color 150ms' }}
                                onMouseEnter={e => e.currentTarget.style.color = T.red}
                                onMouseLeave={e => e.currentTarget.style.color = T.dim}>
                                <Trash2 size={13}/>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Add form / Screenshot form */}
              {(portfolioView === 'add' || portfolioView === 'shot') && (
                <div className="animate-fadein"
                  style={{ width: portfolioView === 'shot' ? '100%' : 280,
                    borderTop: portfolioView === 'shot' ? `1px solid ${T.border}` : 'none',
                    paddingTop: portfolioView === 'shot' ? 16 : 0 }}>

                  {portfolioView === 'shot' && (
                    <div style={{ display:'flex', flexWrap:'wrap', gap:20, marginBottom:16 }}>
                      {/* Screenshot upload area */}
                      <div
                        onClick={() => fileRef.current?.click()}
                        style={{ flex:'1 1 260px', minHeight:160,
                          border:`2px dashed ${shotImg ? T.borderRed : T.dim}`,
                          display:'flex', flexDirection:'column', alignItems:'center',
                          justifyContent:'center', cursor:'pointer', gap:10,
                          background: shotImg ? 'transparent' : T.cardAlt,
                          padding:8, transition:'border-color 150ms', position:'relative' }}>
                        {shotImg ? (
                          <img src={shotImg} alt="portfolio screenshot"
                            style={{ maxWidth:'100%', maxHeight:200, objectFit:'contain' }}/>
                        ) : (
                          <>
                            <Upload size={28} color={T.dim}/>
                            <span style={{ color:T.dim, fontSize:11, letterSpacing:2, textTransform:'uppercase' }}>
                              CLICK TO UPLOAD SCREENSHOT
                            </span>
                            <span style={{ color:T.dim, fontSize:9, letterSpacing:1 }}>
                              PNG · JPG · WEBP
                            </span>
                          </>
                        )}
                      </div>
                      <input ref={fileRef} type="file" accept="image/*"
                        style={{ display:'none' }} onChange={handleFileUpload}/>

                      {shotImg && (
                        <div style={{ color:T.muted, fontSize:10, letterSpacing:1, lineHeight:1.7,
                          flex:'0 0 auto', maxWidth:220, alignSelf:'center' }}>
                          <div style={{ color:T.white, fontWeight:700, marginBottom:6, fontSize:11 }}>
                            Screenshot uploaded ✓
                          </div>
                          Enter position details from the screenshot in the form below.
                          Auto-parsing is not available in client mode.
                        </div>
                      )}
                    </div>
                  )}

                  {/* Form */}
                  <div style={{ background:T.cardAlt, border:`1px solid ${T.border}`, padding:16 }}>
                    <div style={{ fontSize:10, color:T.dim, letterSpacing:2, marginBottom:12, textTransform:'uppercase' }}>
                      {portfolioView === 'shot' ? 'Enter Position from Screenshot' : 'Add Position'}
                    </div>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                      {[
                        { key:'ticker',   label:'TICKER',     type:'text',   ph:'AAPL' },
                        { key:'buyPrice', label:'BUY PRICE',  type:'number', ph:'150.00' },
                        { key:'buyDate',  label:'BUY DATE',   type:'date',   ph:'' },
                        { key:'shares',   label:'SHARES',     type:'number', ph:'10' },
                      ].map(({ key, label, type, ph }) => (
                        <div key={key}>
                          <div style={{ fontSize:9, color:T.dim, letterSpacing:2, marginBottom:5 }}>{label}</div>
                          <input
                            type={type} placeholder={ph}
                            value={newPos[key]}
                            onChange={e => setNewPos(p => ({ ...p, [key]: e.target.value }))}
                            style={{ ...inputStyle, textTransform: key==='ticker' ? 'uppercase' : 'none' }}
                          />
                        </div>
                      ))}
                    </div>
                    <div style={{ display:'flex', gap:8, marginTop:12 }}>
                      <button onClick={addPosition}
                        style={{ flex:1, background:T.red, border:'none', color:T.white,
                          padding:'9px 0', cursor:'pointer', fontFamily:'Fira Code, monospace',
                          fontSize:11, fontWeight:700, letterSpacing:2, textTransform:'uppercase' }}>
                        SAVE TO PORTFOLIO
                      </button>
                      <button onClick={() => { setPortfolioView('list'); setShotImg(null); }}
                        style={{ background:'transparent', border:`1px solid ${T.border}`,
                          color:T.muted, padding:'9px 12px', cursor:'pointer' }}>
                        <X size={13}/>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══ SCREENER PANEL ════════════════════════════ */}
        <div style={{ background:T.card, border:`1px solid ${T.border}` }}>
          <div style={{ display:'flex', flexWrap:'wrap', alignItems:'center',
            justifyContent:'space-between', gap:12, padding:'16px 22px',
            borderBottom:`1px solid ${T.border}` }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <Radar size={18} color={T.red}/>
              <div>
                <div style={{ fontWeight:700, fontSize:13, letterSpacing:2, textTransform:'uppercase' }}>
                  MA Crossover Screener
                </div>
                <div style={{ fontSize:10, color:T.muted, marginTop:3, letterSpacing:1 }}>
                  {SCREENER_TICKERS.length} stocks ·{' '}
                  <span style={{ color:T.redBright }}>TRIPLE STACK</span> (MA10›MA20›MA50) +
                  {' '}Bullish cross with volume
                </div>
              </div>
            </div>
            <button onClick={handleRunScreener} disabled={screenerRunning}
              style={{ display:'flex', alignItems:'center', gap:8,
                background: screenerRunning ? T.cardAlt : T.red,
                border:`1px solid ${screenerRunning ? T.border : T.red}`,
                color: screenerRunning ? T.muted : T.white,
                fontFamily:'Fira Code, monospace', fontWeight:700, fontSize:11,
                padding:'9px 20px', cursor: screenerRunning ? 'not-allowed' : 'pointer',
                letterSpacing:2, textTransform:'uppercase', transition:'all 150ms' }}>
              {screenerRunning
                ? <RefreshCw size={13} style={{ animation:'spin 1s linear infinite' }}/>
                : <Zap size={13}/>}
              {screenerRunning ? `SCANNING ${screenerProgress}%` : 'RUN SCAN'}
            </button>
          </div>

          {screenerRunning && (
            <div style={{ height:2, background:T.cardAlt }}>
              <div style={{ height:'100%', background:T.red, width:`${screenerProgress}%`, transition:'width 80ms' }}/>
            </div>
          )}

          {screenerDone && screenerResults.length > 0 && (
            <div style={{ padding:'16px 22px' }}>
              <div style={{ fontSize:10, color:T.muted, marginBottom:12, letterSpacing:1 }}>
                <span style={{ color:T.redBright, fontWeight:700 }}>{screenerResults.length}</span> SIGNALS ·{' '}
                <span style={{ color:T.red }}>{screenerResults.filter(r=>r.tripleStack).length} TRIPLE STACK</span>
                {' '}· {screenerResults.filter(r=>!r.tripleStack).length} CROSSOVER
              </div>
              <div style={{ overflowX:'auto' }}>
                <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12,
                  fontFamily:'Fira Code, monospace' }}>
                  <thead>
                    <tr style={{ borderBottom:`1px solid ${T.border}` }}>
                      {['SIGNAL','TICKER','PRICE','MA10','MA20','MA50','SPREAD','VOL','CROSS',''].map(h => (
                        <th key={h} style={{ padding:'7px 10px', textAlign:'right', color:T.dim,
                          fontSize:9, fontWeight:600, letterSpacing:2, textTransform:'uppercase' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {screenerResults.map(s => {
                      const spread = s.ma10 && s.ma20
                        ? (((s.ma10-s.ma20)/s.ma20)*100).toFixed(2) : '—';
                      const isTriple = s.tripleStack;
                      return (
                        <tr key={s.ticker}
                          onClick={() => { setCurrentTicker(s.ticker); window.scrollTo({top:0,behavior:'smooth'}); }}
                          style={{ borderBottom:`1px solid ${T.border}`,
                            background: isTriple ? 'rgba(230,57,70,0.06)' : 'transparent',
                            cursor:'pointer', transition:'background 150ms',
                            boxShadow: isTriple ? `inset 3px 0 0 ${T.red}` : 'none' }}
                          onMouseEnter={e => e.currentTarget.style.background = isTriple ? 'rgba(230,57,70,0.12)' : 'rgba(255,255,255,0.03)'}
                          onMouseLeave={e => e.currentTarget.style.background = isTriple ? 'rgba(230,57,70,0.06)' : 'transparent'}>
                          <td style={{ padding:'9px 10px' }}>
                            {isTriple
                              ? <span style={{ background:T.red, color:T.white, fontSize:9, fontWeight:700,
                                  padding:'3px 7px', letterSpacing:1.5,
                                  boxShadow:`0 0 10px ${T.redGlow}`, animation:'pulse 2.5s infinite' }}>
                                  ▲ TRIPLE STACK
                                </span>
                              : <span style={{ border:`1px solid ${T.dim}`, color:T.dim, fontSize:9,
                                  fontWeight:600, padding:'3px 7px', letterSpacing:1.5 }}>
                                  MA CROSS
                                </span>}
                          </td>
                          <td style={{ padding:'9px 10px', fontWeight:700, fontSize:14,
                            color: isTriple ? T.redBright : T.white }}>{s.ticker}</td>
                          <td style={{ padding:'9px 10px', color:T.white }}>${s.price.toFixed(2)}</td>
                          <td style={{ padding:'9px 10px', color:T.redBright }}>${s.ma10?.toFixed(2)}</td>
                          <td style={{ padding:'9px 10px', color:'#ff8a80' }}>${s.ma20?.toFixed(2)}</td>
                          <td style={{ padding:'9px 10px', color:T.muted }}>{s.ma50 ? `$${s.ma50.toFixed(2)}` : '—'}</td>
                          <td style={{ padding:'9px 10px', color:T.green, fontWeight:700 }}>+{spread}%</td>
                          <td style={{ padding:'9px 10px' }}>
                            <div style={{ display:'flex', alignItems:'center', gap:6, justifyContent:'flex-end' }}>
                              <div style={{ width:40, height:3, background:T.border }}>
                                <div style={{ height:'100%', background:T.red,
                                  width:`${Math.min(100,((s.crossVolumeRatio||s.volumeRatio||1)/3)*100)}%` }}/>
                              </div>
                              <span style={{ color:T.muted, fontSize:11 }}>
                                {((s.crossVolumeRatio||s.volumeRatio||0)).toFixed(1)}×
                              </span>
                            </div>
                          </td>
                          <td style={{ padding:'9px 10px', fontSize:10,
                            color: s.crossDaysAgo === 0 ? T.redBright : s.crossDaysAgo <= 3 ? T.red : T.muted }}>
                            {s.recentBullishCross
                              ? (s.crossDaysAgo === 0 ? 'TODAY' : `${s.crossDaysAgo}D AGO`)
                              : 'SUSTAINED'}
                          </td>
                          <td style={{ padding:'9px 10px' }}>
                            <button
                              onClick={e => { e.stopPropagation(); setCurrentTicker(s.ticker); window.scrollTo({top:0,behavior:'smooth'}); }}
                              style={{ background:'transparent', border:`1px solid ${T.border}`,
                                color:T.muted, cursor:'pointer', padding:'4px 8px', fontSize:9,
                                fontFamily:'Fira Code, monospace', letterSpacing:1,
                                display:'flex', alignItems:'center', gap:3, transition:'all 150ms' }}
                              onMouseEnter={e => { e.currentTarget.style.borderColor = T.red; e.currentTarget.style.color = T.white; }}
                              onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.muted; }}>
                              OPEN <ChevronRight size={9}/>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {screenerDone && screenerResults.length === 0 && (
            <div style={{ padding:40, textAlign:'center', color:T.dim, fontSize:11, letterSpacing:3 }}>
              NO SIGNALS DETECTED
            </div>
          )}

          {!screenerRunning && !screenerDone && (
            <div style={{ padding:40, textAlign:'center', color:T.dim, fontSize:11, letterSpacing:3 }}>
              <Radar size={30} color={T.border} style={{ marginBottom:12 }}/>
              <div>PRESS RUN SCAN TO DETECT SIGNALS</div>
            </div>
          )}
        </div>

        {/* ══ TICKER — INFO + CHART ═══════════════════ */}
        <div style={{ display:'grid', gridTemplateColumns:'320px 1fr', gap:18 }}>

          {/* Info card */}
          <div style={{ background:T.card, padding:22, ...glowStyle, transition:'box-shadow .3s' }}>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:4 }}>
              <span style={{ fontSize:30, fontWeight:700 }}>{stockData.ticker}</span>
              {tripleStackActive && (
                <span style={{ background:T.red, color:T.white, fontSize:9, fontWeight:700,
                  padding:'4px 8px', letterSpacing:2, textTransform:'uppercase',
                  animation:'pulse 2.5s infinite' }}>
                  ▲ TRIPLE STACK
                </span>
              )}
            </div>
            <div style={{ color:T.muted, fontSize:10, letterSpacing:1, marginBottom:16 }}>{stockData.companyName}</div>
            <div style={{ fontSize:42, fontWeight:700, letterSpacing:-1, marginBottom:20 }}>
              ${stockData.price.toFixed(2)}
            </div>

            {/* My position badge */}
            {myPosition && (
              <div style={{ marginBottom:16, padding:'12px 14px',
                background: pnlPct >= 0 ? 'rgba(76,175,80,0.08)' : 'rgba(230,57,70,0.08)',
                border:`1px solid ${pnlPct >= 0 ? T.green : T.red}` }}>
                <div style={{ fontSize:9, color:T.dim, letterSpacing:2, marginBottom:8 }}>MY POSITION</div>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end' }}>
                  <div>
                    <div style={{ fontSize:11, color:T.muted }}>{myPosition.shares || 1} shares</div>
                    <div style={{ fontSize:11, color:T.muted }}>@ ${myPosition.buyPrice.toFixed(2)}</div>
                    {myPosition.buyDate && (
                      <div style={{ fontSize:10, color:T.dim, marginTop:2 }}>{myPosition.buyDate}</div>
                    )}
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <div style={{ fontSize:20, fontWeight:700,
                      color: pnlPct >= 0 ? T.green : T.red }}>
                      {fmtPct(pnlPct)}
                    </div>
                    <div style={{ fontSize:11, color: pnlPct >= 0 ? T.green : T.red }}>
                      {pnlDollar >= 0 ? '+' : ''}${pnlDollar.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {[
              { icon:<DollarSign size={12}/>, label:'MARKET CAP',    val:`${stockData.marketCap}B`,        clr:T.white },
              { icon:<BarChart3 size={12}/>,  label:'P/E RATIO',     val:stockData.peRatio,                clr: stockData.peRatio > 25 ? T.red : T.green },
              { icon:<TrendingUp size={12}/>, label:'REV GROWTH',    val:`${stockData.revGrowth}%`,        clr: stockData.revGrowth > 0 ? T.green : T.red },
              { icon:<Activity size={12}/>,   label:'GROSS MARGIN',  val:`${stockData.grossMargin}%`,      clr:T.white },
              { icon:<Volume2 size={12}/>,    label:'VOL RATIO',     val:`${stockData.volumeRatio.toFixed(1)}× (${fmtVol(stockData.latestVolume)})`, clr: stockData.volumeRatio >= 1.5 ? T.red : T.muted },
            ].map(({ icon, label, val, clr }) => (
              <div key={label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                padding:'9px 0', borderBottom:`1px solid ${T.border}` }}>
                <span style={{ color:T.dim, fontSize:9, letterSpacing:2, display:'flex', alignItems:'center', gap:5 }}>
                  {icon}{label}
                </span>
                <span style={{ color:clr, fontSize:12, fontWeight:600 }}>{val}</span>
              </div>
            ))}

            {/* MA stack status */}
            <div style={{ marginTop:14, padding:'10px 12px',
              background: tripleStackActive ? 'rgba(230,57,70,0.07)' : T.cardAlt,
              border:`1px solid ${tripleStackActive ? T.borderRed : T.border}` }}>
              <div style={{ fontSize:9, color:T.dim, letterSpacing:2, marginBottom:8 }}>MA STACK</div>
              {[
                { a:'MA10', av:stockData.ma10, b:'MA20', bv:stockData.ma20 },
                { a:'MA20', av:stockData.ma20, b:'MA50', bv:stockData.ma50 },
              ].map(({ a, av, b, bv }) => {
                const ok = av && bv && av > bv;
                return (
                  <div key={a} style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                    <span style={{ fontSize:10, color:T.muted }}>{a} › {b}</span>
                    <span style={{ fontSize:10, color: ok ? T.red : T.dim, fontWeight: ok ? 700 : 400 }}>
                      {av && bv ? `$${av.toFixed(0)} ${ok?'›':'‹'} $${bv.toFixed(0)} ${ok?'✓':'✗'}` : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chart */}
          <div style={{ background:T.card, padding:20, ...glowStyle }}>
            <div style={{ fontSize:10, fontWeight:700, letterSpacing:3, textTransform:'uppercase',
              marginBottom:14, color:T.muted, display:'flex', alignItems:'center', gap:8 }}>
              <TrendingUp size={13} color={T.red}/>
              PRICE · MOVING AVERAGES
              {tripleStackActive && <span style={{ color:T.red }}>· ▲ TRIPLE STACK ACTIVE</span>}
              {myPosition && <span style={{ color: pnlPct >= 0 ? T.green : T.red }}>
                · MY BUY ${myPosition.buyPrice.toFixed(2)} ({fmtPct(pnlPct)})
              </span>}
            </div>

            <div style={{ height:250 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartDataWithBuy} margin={{ top:5, right:12, bottom:5, left:0 }}>
                  <CartesianGrid strokeDasharray="2 5" stroke="#1a1a1a" vertical={false}/>
                  <XAxis dataKey="date" stroke={T.dim} fontSize={10} tickMargin={8}
                    tick={{ fontFamily:'Fira Code, monospace' }}/>
                  <YAxis stroke={T.dim} fontSize={10} domain={['auto','auto']}
                    tickFormatter={v=>`$${v}`} orientation="right"
                    tick={{ fontFamily:'Fira Code, monospace' }}/>
                  <RechartsTooltip content={<ChartTooltip/>}/>
                  <Legend verticalAlign="top" height={30}
                    wrapperStyle={{ fontSize:10, fontFamily:'Fira Code, monospace', letterSpacing:1 }}/>

                  {/* Buy price horizontal reference line */}
                  {myPosition && (
                    <ReferenceLine y={myPosition.buyPrice}
                      stroke={pnlPct >= 0 ? T.green : T.red}
                      strokeDasharray="5 3" strokeWidth={1.5}
                      label={{ value:`BUY $${myPosition.buyPrice.toFixed(2)} (${fmtPct(pnlPct)})`,
                        position:'insideTopRight', fill: pnlPct >= 0 ? T.green : T.red,
                        fontSize:9, fontFamily:'Fira Code, monospace' }}/>
                  )}

                  {/* Buy date vertical reference line */}
                  {myPosition && buyChartPt && (
                    <ReferenceLine x={buyChartPt.date}
                      stroke="rgba(255,255,255,0.35)" strokeDasharray="4 4" strokeWidth={1}
                      label={{ value:'▼ BUY DATE', position:'top', fill:T.white,
                        fontSize:8, fontFamily:'Fira Code, monospace' }}/>
                  )}

                  {/* MA50 glow line when triple stack active */}
                  {tripleStackActive && stockData.ma50 && (
                    <ReferenceLine y={stockData.ma50} stroke={T.red} strokeOpacity={0.15} strokeWidth={8}/>
                  )}

                  <Line name="PRICE" type="monotone" dataKey="price" stroke={T.white} strokeWidth={2.5} dot={false}
                    activeDot={{ r:5, fill:T.white, stroke:T.red, strokeWidth:2 }}/>
                  <Line name="MA10"  type="monotone" dataKey="ma10"  stroke={T.redBright} strokeWidth={1.5} dot={false}/>
                  <Line name="MA20"  type="monotone" dataKey="ma20"  stroke="#ff8a80"    strokeWidth={1.5} dot={false}/>
                  <Line name="MA50"  type="monotone" dataKey="ma50"  stroke={T.muted}    strokeWidth={1.5} dot={false} strokeDasharray="5 3"/>
                  <Line name="MA150" type="monotone" dataKey="ma150" stroke={T.dim}      strokeWidth={1}   dot={false} strokeDasharray="3 5"/>

                  {/* Crossover signal dots */}
                  <Line name="▲ BULL" type="monotone" dataKey="bullishCross" stroke="none"
                    dot={{ r:7, fill:T.green, stroke:'#000', strokeWidth:2, filter:`drop-shadow(0 0 5px ${T.green})` }} activeDot={false}/>
                  <Line name="▼ BEAR" type="monotone" dataKey="bearishCross" stroke="none"
                    dot={{ r:7, fill:T.red, stroke:'#000', strokeWidth:2, filter:`drop-shadow(0 0 5px ${T.red})` }} activeDot={false}/>

                  {/* Buy price marker dot */}
                  {myPosition && (
                    <Line name={`📌 MY BUY`} type="monotone" dataKey="buyMark" stroke="none"
                      dot={{ r:8, fill: pnlPct >= 0 ? T.green : T.red, stroke:'#fff', strokeWidth:2,
                        filter:`drop-shadow(0 0 8px ${pnlPct >= 0 ? T.green : T.red})` }} activeDot={false}/>
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Volume mini-chart */}
            <div style={{ height:55, marginTop:4 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stockData.chartData} margin={{ top:0, right:12, bottom:0, left:0 }}>
                  <YAxis hide domain={['auto','auto']}/>
                  <XAxis dataKey="date" hide/>
                  <RechartsTooltip content={<ChartTooltip/>}/>
                  <Bar dataKey="volume" name="VOLUME" fill={T.red} opacity={0.5} radius={[1,1,0,0]}/>
                  <Line type="monotone" dataKey="avgVol" stroke="#ff8a80"
                    strokeWidth={1} dot={false} strokeDasharray="3 3" name="AVG VOL"/>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display:'flex', gap:18, fontSize:9, color:T.dim, letterSpacing:2, marginTop:6 }}>
              <span>█ VOLUME</span><span>--- 20D AVG</span>
            </div>
          </div>
        </div>

        {/* ══ TECHNICAL INDICATORS ══════════════════════ */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
          {[
            { icon:<Activity size={13} color={T.red}/>, label:'RSI (14)',
              val:stockData.rsi, sub: stockData.rsi > 70 ? 'OVERBOUGHT' : stockData.rsi < 30 ? 'OVERSOLD' : 'NEUTRAL',
              clr: stockData.rsi > 70 ? T.red : stockData.rsi < 30 ? T.green : T.white },
            { icon:<TrendingUp size={13} color={T.red}/>, label:'BETA',
              val:stockData.beta, sub: stockData.beta > 1 ? 'HIGH VOLATILITY' : 'STABLE', clr:T.white },
            { icon:<Percent size={13} color={T.red}/>, label:'ROE',
              val:`${stockData.roe}%`, sub:'RETURN ON EQUITY', clr:T.white },
            { icon:<Scale size={13} color={T.red}/>, label:'DEBT/EQUITY',
              val:stockData.debtToEquity,
              sub: stockData.debtToEquity > 1.5 ? 'HIGH LEVERAGE' : 'MODERATE',
              clr: stockData.debtToEquity > 1.5 ? T.red : T.white },
          ].map(({ icon, label, val, sub, clr }) => (
            <div key={label} style={{ background:T.card, border:`1px solid ${T.border}`, padding:16 }}>
              <div style={{ display:'flex', alignItems:'center', gap:6, color:T.dim,
                fontSize:9, letterSpacing:2, marginBottom:10 }}>{icon}{label}</div>
              <div style={{ fontSize:28, fontWeight:700, color:clr, marginBottom:4 }}>{val}</div>
              <div style={{ fontSize:9, color:T.dim, letterSpacing:2 }}>{sub}</div>
            </div>
          ))}
        </div>

        {/* ══ DCF + INSIGHTS ════════════════════════════ */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:18 }}>

          {/* DCF */}
          <div style={{ background:T.card, border:`1px solid ${T.border}`, padding:22 }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:18,
              borderBottom:`1px solid ${T.border}`, paddingBottom:14 }}>
              <Calculator size={15} color={T.red}/>
              <span style={{ fontWeight:700, fontSize:12, letterSpacing:3, textTransform:'uppercase' }}>
                DCF Valuation Model
              </span>
            </div>
            <div style={{ background:T.cardAlt, border:`1px solid ${T.border}`, padding:'10px 14px',
              marginBottom:18, fontSize:11, color:T.muted, lineHeight:1.7 }}>
              <span style={{ color:T.white, fontWeight:700 }}>DCF בקצרה: </span>
              כמה שווה היום כל הכסף שהחברה תייצר בעתיד?
              אם השווי ההוגן גבוה ממחיר השוק — המניה בהנחה.
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:18 }}>
              {[
                { key:'growth1_5',        label:'GROWTH YR 1-5 %',  suffix:'%' },
                { key:'growth6_10',       label:'GROWTH YR 6-10 %', suffix:'%' },
                { key:'terminalMultiple', label:'TERMINAL MULT',     suffix:''  },
                { key:'discountRate',     label:'DISCOUNT RATE %',   suffix:'%' },
              ].map(({ key, label, suffix }) => (
                <div key={key}>
                  <div style={{ fontSize:9, color:T.dim, letterSpacing:2, marginBottom:6 }}>{label}</div>
                  <div style={{ display:'flex', border:`1px solid ${T.border}`, background:T.cardAlt }}>
                    <input type="number" value={dcfInputs[key]}
                      onChange={e => setDcfInputs(p => ({ ...p, [key]: e.target.value }))}
                      style={{ flex:1, background:'transparent', border:'none', color:T.white,
                        padding:'8px 10px', fontFamily:'Fira Code, monospace', fontSize:13, outline:'none' }}/>
                    {suffix && <span style={{ color:T.dim, padding:'0 10px', fontSize:12, alignSelf:'center' }}>{suffix}</span>}
                  </div>
                </div>
              ))}
            </div>
            {dcfResult ? (
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20,
                borderTop:`1px solid ${T.border}`, paddingTop:16 }}>
                <div>
                  <div style={{ fontSize:9, color:T.dim, letterSpacing:2, marginBottom:6 }}>FAIR VALUE / SHARE</div>
                  <div style={{ fontSize:32, fontWeight:700 }}>${dcfResult.fairValue}</div>
                </div>
                <div>
                  <div style={{ fontSize:9, color:T.dim, letterSpacing:2, marginBottom:6 }}>MARGIN OF SAFETY</div>
                  <div style={{ fontSize:28, fontWeight:700,
                    color: parseFloat(dcfResult.marginOfSafety) > 0 ? T.green : T.red,
                    display:'flex', alignItems:'center', gap:6 }}>
                    {parseFloat(dcfResult.marginOfSafety) > 0
                      ? <TrendingUp size={18}/> : <TrendingDown size={18}/>}
                    {Math.abs(dcfResult.marginOfSafety)}%
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ color:T.dim, fontSize:11, letterSpacing:2, textAlign:'center', padding:16 }}>
                ENTER VALID INPUTS
              </div>
            )}
          </div>

          {/* Insights */}
          <div style={{ background:T.card, padding:22, ...glowStyle }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:18,
              borderBottom:`1px solid ${T.border}`, paddingBottom:14 }}>
              <Info size={15} color={T.red}/>
              <span style={{ fontWeight:700, fontSize:12, letterSpacing:3, textTransform:'uppercase' }}>Auto Insights</span>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {tripleStackActive && (
                <div style={{ padding:'10px 14px', background:'rgba(230,57,70,0.08)',
                  border:`1px solid ${T.red}`, boxShadow:`0 0 14px ${T.redGlow}` }}>
                  <div style={{ fontSize:10, fontWeight:700, color:T.redBright, letterSpacing:2, marginBottom:4 }}>
                    ▲ TRIPLE STACK TREND
                  </div>
                  <div style={{ fontSize:11, color:T.muted, lineHeight:1.6 }}>
                    MA10 ({stockData.ma10?.toFixed(2)}) › MA20 ({stockData.ma20?.toFixed(2)}) › MA50 ({stockData.ma50?.toFixed(2)})
                    — מומנטום עולה בשלושה טווחי זמן. איתות מגמה חזק.
                  </div>
                </div>
              )}
              {myPosition && (
                <div style={{ padding:'10px 14px', background: pnlPct >= 0 ? 'rgba(76,175,80,0.06)' : 'rgba(230,57,70,0.06)',
                  border:`1px solid ${pnlPct >= 0 ? T.green : T.red}` }}>
                  <div style={{ fontSize:10, fontWeight:700,
                    color: pnlPct >= 0 ? T.green : T.red, letterSpacing:2, marginBottom:4 }}>
                    MY POSITION · {fmtPct(pnlPct)}
                  </div>
                  <div style={{ fontSize:11, color:T.muted, lineHeight:1.6 }}>
                    קנית {myPosition.shares||1} מניות ב-${myPosition.buyPrice.toFixed(2)}
                    {myPosition.buyDate ? ` ב-${myPosition.buyDate}` : ''}.
                    {' '}מחיר נוכחי ${stockData.price.toFixed(2)} · רווח/הפסד: ${pnlDollar.toFixed(2)}.
                  </div>
                </div>
              )}
              {[
                { label:'P/E RATIO', alert: stockData.peRatio > 25,
                  text: stockData.peRatio < 15 ? `P/E נמוך (${stockData.peRatio}) — תמחור חסר אפשרי.`
                    : stockData.peRatio > 25 ? `P/E גבוה (${stockData.peRatio}) — השוק מתמחר צמיחה גבוהה.`
                    : `P/E ממוצע שוק (${stockData.peRatio}).` },
                { label:'REVENUE GROWTH', alert: stockData.revGrowth < 0,
                  text: stockData.revGrowth > 10 ? `צמיחה דו-ספרתית (${stockData.revGrowth}%) — מומנטום חיובי.`
                    : stockData.revGrowth > 0 ? `צמיחה מתונה (${stockData.revGrowth}%).`
                    : `ירידה בהכנסות (${stockData.revGrowth}%) — בדוק סיבה.` },
                { label:'MA SIGNAL', alert:false,
                  text: stockData.recentBullishCross
                    ? `MA10 חצה מעלה את MA20 לפני ${stockData.crossDaysAgo} ימים.`
                    : stockData.ma10 && stockData.ma20 && stockData.ma10 > stockData.ma20
                    ? 'MA10 מעל MA20 — מגמה עולה.' : 'MA10 מתחת MA20 — אין מגמה עולה.' },
                ...(dcfResult ? [{ label:'DCF VERDICT', alert: parseFloat(dcfResult.marginOfSafety) < 0,
                  text: parseFloat(dcfResult.marginOfSafety) > 15
                    ? `מרווח ביטחון מצוין (${dcfResult.marginOfSafety}%) — הזדמנות לפי המודל.`
                    : parseFloat(dcfResult.marginOfSafety) > 0
                    ? `מרווח ביטחון גבולי (${dcfResult.marginOfSafety}%).`
                    : `נסחרת מעל השווי ההוגן (${dcfResult.marginOfSafety}%).` }] : []),
              ].map(({ label, text, alert }) => (
                <div key={label} style={{ padding:'9px 12px', background:T.cardAlt,
                  border:`1px solid ${alert ? T.borderRed : T.border}`,
                  display:'flex', gap:10, alignItems:'flex-start' }}>
                  <AlertCircle size={13} color={alert ? T.red : T.dim} style={{ marginTop:1, flexShrink:0 }}/>
                  <div>
                    <div style={{ fontSize:9, color: alert ? T.red : T.dim, letterSpacing:2, marginBottom:3 }}>{label}</div>
                    <div style={{ fontSize:11, color:T.muted, lineHeight:1.6 }}>{text}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop:14, paddingTop:10, borderTop:`1px solid ${T.border}`,
              fontSize:9, color:T.dim, letterSpacing:1, textAlign:'center' }}>
              * SIMULATED DATA · NOT INVESTMENT ADVICE
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
