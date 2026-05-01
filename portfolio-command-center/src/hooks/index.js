// ─── useLocalStorage hook ─────────────────────────────────────────────────────
import { useState, useEffect } from 'react';

export function useLocalStorage(key, defaultValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored !== null ? JSON.parse(stored) : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch { /* storage full or private mode */ }
  }, [key, value]);

  return [value, setValue];
}

// ─── useSettings hook ─────────────────────────────────────────────────────────
export function useSettings() {
  const [settings, setSettings] = useLocalStorage('pcc_settings', {
    anthropicKey: '',
    alphaVantageKey: '',
    darkMode: true,
    showDisclaimer: true,
  });

  const updateSetting = (key, val) =>
    setSettings(prev => ({ ...prev, [key]: val }));

  return { settings, updateSetting };
}

// ─── usePortfolio hook ────────────────────────────────────────────────────────
import { PORTFOLIO, WATCHLIST } from '../data/portfolio';

export function usePortfolio() {
  const [positions, setPositions] = useLocalStorage('pcc_positions', PORTFOLIO);
  const [watchlist, setWatchlist] = useLocalStorage('pcc_watchlist', WATCHLIST);
  const [archived, setArchived] = useLocalStorage('pcc_archived', []);

  const updatePosition = (ticker, updates) => {
    setPositions(prev =>
      prev.map(p => p.ticker === ticker ? { ...p, ...updates } : p)
    );
  };

  const toggleTranche = (ticker, idx) => {
    setPositions(prev =>
      prev.map(p => {
        if (p.ticker !== ticker) return p;
        const tranches = [...p.tranches];
        tranches[idx] = !tranches[idx];
        return { ...p, tranches };
      })
    );
  };

  const archivePosition = (ticker) => {
    const pos = positions.find(p => p.ticker === ticker);
    if (!pos) return;
    setArchived(prev => [...prev, { ...pos, archivedDate: new Date().toISOString() }]);
    setPositions(prev => prev.filter(p => p.ticker !== ticker));
  };

  const restorePosition = (ticker) => {
    const pos = archived.find(p => p.ticker === ticker);
    if (!pos) return;
    const { archivedDate, ...rest } = pos;
    setPositions(prev => [...prev, rest]);
    setArchived(prev => prev.filter(p => p.ticker !== ticker));
  };

  const addPosition = (newPos) => {
    setPositions(prev => [...prev, newPos]);
  };

  const addToWatchlist = (item) => {
    setWatchlist(prev => [...prev, item]);
  };

  const removeFromWatchlist = (ticker) => {
    setWatchlist(prev => prev.filter(w => w.ticker !== ticker));
  };

  return {
    positions,
    watchlist,
    archived,
    updatePosition,
    toggleTranche,
    archivePosition,
    restorePosition,
    addPosition,
    addToWatchlist,
    removeFromWatchlist,
  };
}

// ─── useAlphaVantage price cache ──────────────────────────────────────────────
const priceCache = new Map();
const PRICE_TTL = 5 * 60 * 1000; // 5 minutes

export async function fetchPrice(ticker, avKey) {
  if (!avKey || avKey === '') return null;
  const cached = priceCache.get(ticker);
  if (cached && Date.now() - cached.ts < PRICE_TTL) return cached.data;

  await new Promise(r => setTimeout(r, 250)); // stagger to avoid rate limits
  try {
    const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${ticker}&apikey=${avKey}`;
    const res = await fetch(url);
    const json = await res.json();
    const q = json['Global Quote'];
    if (!q || !q['05. price']) return null;
    const data = {
      price: parseFloat(q['05. price']).toFixed(2),
      change: parseFloat(q['09. change']).toFixed(2),
      changePct: parseFloat(q['10. change percent']).toFixed(2),
    };
    priceCache.set(ticker, { data, ts: Date.now() });
    return data;
  } catch {
    return null;
  }
}
