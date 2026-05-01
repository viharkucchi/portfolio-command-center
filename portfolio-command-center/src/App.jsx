import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocalStorage, useSettings, usePortfolio, fetchPrice } from './hooks';
import { PORTFOLIO, WATCHLIST, MACRO_RISKS, POSITION_RULES } from './data/portfolio';
import { CATALYSTS } from './data/catalysts';
import { CPU_NAMES } from './data/cpuResearch';

// ─── COLOR PALETTE ────────────────────────────────────────────────────────────
const C = {
  navy:      '#0A0F1E',
  navyMid:   '#0D1B2A',
  navyLight: '#1B2B4B',
  gold:      '#C9A84C',
  goldLight: '#E8C97A',
  purple:    '#7C3AED',
  purpleLight:'#A78BFA',
  white:     '#FFFFFF',
  grayLight: '#B0B8C8',
  grayMid:   '#4A5568',
  red:       '#EF4444',
  green:     '#10B981',
  orange:    '#F97316',
  blue:      '#3B82F6',
};

// ─── WAVE CONFIG ──────────────────────────────────────────────────────────────
const WAVES = [
  { label: 'Perception AI',  color: C.blue },
  { label: 'Generative AI',  color: C.purple },
  { label: 'Agentic AI',     color: C.orange },
  { label: 'Physical AI',    color: C.green },
];
const waveColor = (wave) => {
  if (!wave) return C.grayMid;
  if (wave.includes('Perception')) return C.blue;
  if (wave.includes('Generative')) return C.purple;
  if (wave.includes('Agentic')) return C.orange;
  if (wave.includes('Physical')) return C.green;
  return C.grayMid;
};

// ─── SMALL UTILITIES ─────────────────────────────────────────────────────────
const usd = (n) => `$${parseFloat(n).toLocaleString(undefined, { minimumFractionDigits: 0 })}`;
const TABS = ['Portfolio', 'Supply Chain', 'CPU Research', 'Catalysts', 'Stress Test'];

// ─── SETTINGS PANEL ──────────────────────────────────────────────────────────
function SettingsPanel({ open, onClose, settings, updateSetting }) {
  if (!open) return null;
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(10,15,30,0.85)', display: 'flex',
      alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        background: C.navyMid, border: `1px solid ${C.gold}`,
        borderRadius: 12, padding: 32, width: 440, maxWidth: '94vw',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <span style={{ color: C.goldLight, fontWeight: 700, fontSize: 16, letterSpacing: 1 }}>SETTINGS</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: C.grayLight, fontSize: 20, cursor: 'pointer' }}>✕</button>
        </div>
        {[
          { key: 'anthropicKey', label: 'Anthropic API Key', placeholder: 'sk-ant-api03-...' },
          { key: 'alphaVantageKey', label: 'Alpha Vantage API Key', placeholder: 'Your AV key' },
        ].map(({ key, label, placeholder }) => (
          <div key={key} style={{ marginBottom: 20 }}>
            <label style={{ color: C.grayLight, fontSize: 12, display: 'block', marginBottom: 6 }}>{label}</label>
            <input
              type="password"
              value={settings[key] || ''}
              placeholder={placeholder}
              onChange={e => updateSetting(key, e.target.value)}
              style={{
                width: '100%', padding: '10px 14px', borderRadius: 6,
                background: C.navy, border: `1px solid ${C.grayMid}`,
                color: C.white, fontSize: 13, boxSizing: 'border-box',
              }}
            />
          </div>
        ))}
        <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
          {[
            { key: 'darkMode', label: 'Dark Mode' },
            { key: 'showDisclaimer', label: 'Show Disclaimer' },
          ].map(({ key, label }) => (
            <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', color: C.grayLight, fontSize: 13 }}>
              <input type="checkbox" checked={!!settings[key]} onChange={e => updateSetting(key, e.target.checked)}
                style={{ accentColor: C.gold }} />
              {label}
            </label>
          ))}
        </div>
        <p style={{ color: C.grayMid, fontSize: 11, marginTop: 20 }}>
          Keys save to your browser only. They never leave your device.
        </p>
        <button onClick={onClose} style={{
          marginTop: 12, width: '100%', padding: '10px 0',
          background: C.gold, color: C.navy, border: 'none',
          borderRadius: 6, fontWeight: 700, fontSize: 14, cursor: 'pointer',
        }}>Save & Close</button>
      </div>
    </div>
  );
}

// ─── POSITION CARD ────────────────────────────────────────────────────────────
function PositionCard({ pos, onUpdate, onArchive, onToggleTranche, avKey, onPromoteToExplorer }) {
  const [expanded, setExpanded] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [livePrice, setLivePrice] = useState(null);
  const [showOptions, setShowOptions] = useState(false);
  const [draft, setDraft] = useState({ ...pos });

  useEffect(() => {
    if (avKey && avKey.length > 5) {
      fetchPrice(pos.ticker, avKey).then(setLivePrice);
    }
  }, [pos.ticker, avKey]);

  const sleeveColor = pos.sleeve === 'underdog' ? C.gold : C.purpleLight;
  const ringStyle = pos.conviction === 'core'
    ? { border: `2px solid ${C.gold}` }
    : pos.conviction === 'satellite'
    ? { border: `1.5px solid ${C.purple}` }
    : { border: `1px solid ${C.grayMid}` };

  const trancheTotal = pos.tranches.reduce((a, b) => a + b, 0);
  const tranchePcts = [40, 35, 25];
  const deployedPct = pos.tranches.reduce((acc, done, i) => acc + (done ? tranchePcts[i] : 0), 0);

  return (
    <div style={{
      ...ringStyle,
      background: C.navyMid, borderRadius: 10, padding: '16px 18px',
      marginBottom: 12, position: 'relative',
    }}>
      {/* Header row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ color: C.white, fontWeight: 800, fontSize: 18, fontFamily: 'monospace' }}>{pos.ticker}</span>
            <span style={{ background: sleeveColor, color: C.navy, fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 99 }}>
              {pos.sleeve === 'underdog' ? 'UNDERDOG' : 'LEADER'}
            </span>
            <span style={{ background: waveColor(pos.wave), color: C.white, fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 99, opacity: 0.9 }}>
              {pos.wave}
            </span>
            <span style={{ color: C.grayLight, fontSize: 10, background: C.navy, padding: '2px 7px', borderRadius: 99 }}>
              {pos.conviction?.toUpperCase()}
            </span>
            {pos.liquidityFlag && (
              <span style={{ color: C.orange, fontSize: 10, fontWeight: 700 }}>⚠ PINK SHEET</span>
            )}
          </div>
          <div style={{ color: C.grayLight, fontSize: 12, marginTop: 4 }}>{pos.name}</div>
          <div style={{ color: C.grayLight, fontSize: 11, marginTop: 2 }}>{pos.layer} · {pos.horizon}</div>
        </div>
        <div style={{ textAlign: 'right', minWidth: 90 }}>
          {livePrice ? (
            <>
              <div style={{ color: C.white, fontWeight: 700, fontSize: 16, fontFamily: 'monospace' }}>${livePrice.price}</div>
              <div style={{ color: parseFloat(livePrice.change) >= 0 ? C.green : C.red, fontSize: 12 }}>
                {parseFloat(livePrice.change) >= 0 ? '▲' : '▼'} {Math.abs(livePrice.changePct)}%
              </div>
            </>
          ) : (
            <div style={{ color: C.orange, fontSize: 11 }}>⚠ UNVERIFIED</div>
          )}
          <div style={{ color: C.goldLight, fontSize: 12, fontWeight: 700, marginTop: 4 }}>{usd(pos.allocation)}</div>
        </div>
      </div>

      {/* DCA Tranche tracker */}
      <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ color: C.grayLight, fontSize: 11 }}>DCA:</span>
        {tranchePcts.map((pct, i) => (
          <button key={i} onClick={() => onToggleTranche(pos.ticker, i)} style={{
            background: pos.tranches[i] ? C.green : C.navyLight,
            color: pos.tranches[i] ? C.navy : C.grayLight,
            border: `1px solid ${pos.tranches[i] ? C.green : C.grayMid}`,
            borderRadius: 6, padding: '3px 10px', fontSize: 11,
            cursor: 'pointer', fontWeight: pos.tranches[i] ? 700 : 400,
            transition: 'all 0.15s',
          }}>
            T{i+1} {pct}% {pos.tranches[i] ? '✓' : ''}
          </button>
        ))}
        <span style={{ color: C.grayLight, fontSize: 11 }}>{deployedPct}% deployed</span>
      </div>

      {/* Entry ref field */}
      <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ color: C.grayLight, fontSize: 11 }}>Entry ref:</span>
        <input
          value={pos.entryRef || ''}
          onChange={e => onUpdate(pos.ticker, { entryRef: e.target.value })}
          placeholder="Record verified entry price"
          style={{
            background: C.navy, border: `1px solid ${C.grayMid}`, borderRadius: 4,
            color: C.white, fontSize: 11, padding: '3px 8px', width: 160,
          }}
        />
      </div>

      {/* Expand/collapse toggle */}
      <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
        <button onClick={() => setExpanded(e => !e)} style={{
          background: 'none', border: `1px solid ${C.grayMid}`, color: C.grayLight,
          borderRadius: 5, padding: '3px 10px', fontSize: 11, cursor: 'pointer',
        }}>{expanded ? 'Collapse ↑' : 'Expand ↓'}</button>
        <button onClick={() => setShowOptions(o => !o)} style={{
          background: 'none', border: `1px solid ${C.grayMid}`, color: C.grayLight,
          borderRadius: 5, padding: '3px 10px', fontSize: 11, cursor: 'pointer',
        }}>Options {showOptions ? '↑' : '↓'}</button>
        <button onClick={() => onArchive(pos.ticker)} style={{
          background: 'none', border: `1px solid ${C.red}30`, color: C.red,
          borderRadius: 5, padding: '3px 10px', fontSize: 11, cursor: 'pointer',
        }}>Archive</button>
      </div>

      {/* Expanded thesis section */}
      {expanded && (
        <div style={{ marginTop: 14, borderTop: `1px solid ${C.grayMid}30`, paddingTop: 12 }}>
          <div style={{ marginBottom: 10 }}>
            <div style={{ color: C.goldLight, fontSize: 11, fontWeight: 700, marginBottom: 4 }}>THESIS</div>
            {editMode ? (
              <textarea value={draft.thesis} onChange={e => setDraft(d => ({ ...d, thesis: e.target.value }))}
                style={{ width: '100%', background: C.navy, border: `1px solid ${C.grayMid}`, color: C.white, borderRadius: 5, padding: 8, fontSize: 12, resize: 'vertical', minHeight: 60, boxSizing: 'border-box' }} />
            ) : (
              <p style={{ color: C.grayLight, fontSize: 12, lineHeight: 1.6, margin: 0 }}>{pos.thesis}</p>
            )}
          </div>
          <div style={{ marginBottom: 10 }}>
            <div style={{ color: C.goldLight, fontSize: 11, fontWeight: 700, marginBottom: 4 }}>CATALYST</div>
            <p style={{ color: C.grayLight, fontSize: 12, lineHeight: 1.5, margin: 0 }}>{pos.catalyst}</p>
          </div>
          <div style={{ marginBottom: 10 }}>
            <div style={{ color: C.red, fontSize: 11, fontWeight: 700, marginBottom: 4 }}>KILL SWITCH</div>
            {editMode ? (
              <textarea value={draft.killSwitch} onChange={e => setDraft(d => ({ ...d, killSwitch: e.target.value }))}
                style={{ width: '100%', background: C.navy, border: `1px solid ${C.grayMid}`, color: C.white, borderRadius: 5, padding: 8, fontSize: 12, resize: 'vertical', minHeight: 40, boxSizing: 'border-box' }} />
            ) : (
              <p style={{ color: '#FCA5A5', fontSize: 12, lineHeight: 1.5, margin: 0 }}>{pos.killSwitch}</p>
            )}
          </div>
          {/* Notes */}
          <div>
            <div style={{ color: C.goldLight, fontSize: 11, fontWeight: 700, marginBottom: 4 }}>NOTES</div>
            <textarea
              value={pos.notes || ''}
              onChange={e => onUpdate(pos.ticker, { notes: e.target.value })}
              placeholder="Personal notes..."
              style={{ width: '100%', background: C.navy, border: `1px solid ${C.grayMid}`, color: C.white, borderRadius: 5, padding: 8, fontSize: 12, resize: 'vertical', minHeight: 40, boxSizing: 'border-box' }}
            />
          </div>
          {/* Edit controls */}
          {editMode ? (
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button onClick={() => { onUpdate(pos.ticker, draft); setEditMode(false); }} style={{
                background: C.gold, color: C.navy, border: 'none', borderRadius: 5,
                padding: '5px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
              }}>Save Changes</button>
              <button onClick={() => { setDraft({ ...pos }); setEditMode(false); }} style={{
                background: 'none', border: `1px solid ${C.grayMid}`, color: C.grayLight,
                borderRadius: 5, padding: '5px 14px', fontSize: 12, cursor: 'pointer',
              }}>Cancel</button>
            </div>
          ) : (
            <button onClick={() => setEditMode(true)} style={{
              marginTop: 10, background: 'none', border: `1px solid ${C.gold}50`,
              color: C.gold, borderRadius: 5, padding: '4px 12px', fontSize: 11, cursor: 'pointer',
            }}>✎ Edit Fields</button>
          )}
        </div>
      )}

      {/* Options panel */}
      {showOptions && (
        <div style={{ marginTop: 12, background: C.navyLight, borderRadius: 8, padding: '12px 14px', borderLeft: `3px solid ${pos.gexFlag ? C.orange : C.green}` }}>
          <div style={{ color: C.goldLight, fontSize: 11, fontWeight: 700, marginBottom: 6 }}>
            OPTIONS INSTRUMENT — Bucket {pos.optionsBucket}
          </div>
          <p style={{ color: C.grayLight, fontSize: 12, lineHeight: 1.6, margin: 0 }}>{pos.optionsNote}</p>
          {pos.gexFlag && (
            <div style={{ marginTop: 8, color: C.orange, fontSize: 11, fontWeight: 600 }}>
              ⚠ CHECK GEX SCANNER — Dealer positioning material for {pos.ticker}
            </div>
          )}
          {!pos.gexFlag && (
            <div style={{ marginTop: 8, color: C.green, fontSize: 11 }}>
              ✓ GEX not a material factor for this name
            </div>
          )}
          <div style={{ color: C.grayMid, fontSize: 10, marginTop: 6 }}>
            Stop loss rules: Satellite — review at {pos.stopLoss.review}%, cut at {pos.stopLoss.cut}%
          </div>
        </div>
      )}
    </div>
  );
}

// ─── TAB 1: PORTFOLIO DASHBOARD ───────────────────────────────────────────────
function PortfolioDashboard({ portfolioHook, avKey }) {
  const { positions, watchlist, archived, updatePosition, toggleTranche, archivePosition, restorePosition, addPosition, addToWatchlist, removeFromWatchlist } = portfolioHook;
  const [activeSleeveFilter, setActiveSleeveFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [newTicker, setNewTicker] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const anthropicKey = localStorage.getItem('pcc_settings') ? JSON.parse(localStorage.getItem('pcc_settings')).anthropicKey : '';

  const filtered = positions.filter(p => activeSleeveFilter === 'all' || p.sleeve === activeSleeveFilter);
  const underdogTotal = positions.filter(p => p.sleeve === 'underdog').reduce((a, p) => a + p.allocation, 0);
  const leaderTotal = positions.filter(p => p.sleeve === 'leader').reduce((a, p) => a + p.allocation, 0);
  const totalDeployed = positions.reduce((a, p) => {
    const pcts = [40, 35, 25];
    return a + p.tranches.reduce((acc, done, i) => acc + (done ? p.allocation * pcts[i] / 100 : 0), 0);
  }, 0);

  const handleAddPosition = async () => {
    if (!newTicker.trim()) return;
    setAddLoading(true);
    try {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': anthropicKey, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 800,
          system: 'You are a senior AI infrastructure investment analyst. Return ONLY valid JSON — no markdown, no preamble.',
          messages: [{ role: 'user', content: `Research ${newTicker.trim().toUpperCase()} and return this JSON: {"ticker":"","name":"","sleeve":"underdog","wave":"","layer":"","horizon":"","thesis":"","catalyst":"","killSwitch":"","conviction":"satellite","allocation":4000,"optionsBucket":"D","optionsNote":"","gexFlag":false,"liquidityFlag":false}` }],
        }),
      });
      const data = await resp.json();
      const text = data.content?.[0]?.text || '{}';
      const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
      addPosition({ ...parsed, tranches: [false, false, false], entryRef: '', notes: '', stopLoss: { review: -25, cut: -35 } });
      setNewTicker('');
      setShowAddModal(false);
    } catch (e) {
      alert('Could not research this ticker. Check your Anthropic API key in Settings.');
    }
    setAddLoading(false);
  };

  return (
    <div>
      {/* Summary bar */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 20 }}>
        {[
          { label: 'Total Portfolio', value: usd(underdogTotal + leaderTotal), color: C.white },
          { label: 'Underdog Sleeve', value: usd(underdogTotal), color: C.gold },
          { label: 'Leader Sleeve', value: usd(leaderTotal), color: C.purpleLight },
          { label: 'Deployed (tranches)', value: usd(totalDeployed), color: C.green },
          { label: 'Positions', value: positions.length, color: C.grayLight },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ background: C.navyMid, borderRadius: 8, padding: '12px 18px', flex: '1 1 130px', minWidth: 120 }}>
            <div style={{ color: C.grayLight, fontSize: 10, marginBottom: 4 }}>{label}</div>
            <div style={{ color, fontWeight: 700, fontSize: 18, fontFamily: 'monospace' }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Filter + Add */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        {['all', 'underdog', 'leader'].map(f => (
          <button key={f} onClick={() => setActiveSleeveFilter(f)} style={{
            background: activeSleeveFilter === f ? (f === 'leader' ? C.purple : f === 'underdog' ? C.gold : C.navyLight) : C.navyMid,
            color: activeSleeveFilter === f ? (f === 'all' ? C.white : C.navy) : C.grayLight,
            border: 'none', borderRadius: 6, padding: '6px 14px', fontSize: 12,
            cursor: 'pointer', fontWeight: activeSleeveFilter === f ? 700 : 400, textTransform: 'capitalize',
          }}>{f === 'all' ? 'All Positions' : f === 'underdog' ? 'Underdog' : 'Leader'}</button>
        ))}
        <button onClick={() => setShowAddModal(true)} style={{
          marginLeft: 'auto', background: C.gold, color: C.navy, border: 'none',
          borderRadius: 6, padding: '6px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
        }}>+ Add Position</button>
      </div>

      {/* Position cards */}
      {filtered.map(pos => (
        <PositionCard
          key={pos.ticker}
          pos={pos}
          avKey={avKey}
          onUpdate={updatePosition}
          onArchive={archivePosition}
          onToggleTranche={toggleTranche}
        />
      ))}

      {/* Position Management Rules */}
      <div style={{ marginTop: 20, background: C.navyMid, borderRadius: 10, padding: '14px 18px', borderLeft: `3px solid ${C.gold}` }}>
        <div style={{ color: C.goldLight, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>POSITION MANAGEMENT RULES</div>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
          {[
            { label: 'Satellite stop', val: 'Review −25% / Cut −35%' },
            { label: 'Core stop', val: 'Review −35% / Cut −45%' },
            { label: 'Trim trigger', val: 'Any position >30% → trim to 25%' },
            { label: 'Rebalance', val: 'Quarterly' },
            { label: 'Thesis review', val: 'Quarterly — 2× No = exit' },
            { label: 'Catalyst review', val: 'Monthly' },
          ].map(({ label, val }) => (
            <div key={label} style={{ flex: '1 1 180px' }}>
              <div style={{ color: C.grayMid, fontSize: 10 }}>{label}</div>
              <div style={{ color: C.grayLight, fontSize: 12 }}>{val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Watchlist */}
      {watchlist.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={{ color: C.goldLight, fontSize: 13, fontWeight: 700, marginBottom: 10 }}>WATCHLIST — Monitoring for Re-entry</div>
          {watchlist.map(w => (
            <div key={w.ticker} style={{ background: C.navyMid, borderRadius: 8, padding: '12px 16px', marginBottom: 8, border: `1px solid ${C.grayMid}30` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: C.white, fontWeight: 700, fontFamily: 'monospace' }}>{w.ticker}</span>
                <span style={{ color: C.grayMid, fontSize: 10 }}>Added {w.addedDate}</span>
              </div>
              <p style={{ color: C.grayLight, fontSize: 12, margin: '6px 0 4px' }}>{w.reason}</p>
              <div style={{ color: C.green, fontSize: 11 }}>Trigger: {w.trigger}</div>
              <div style={{ color: C.gold, fontSize: 11 }}>Decision: {w.decision}</div>
              <button onClick={() => removeFromWatchlist(w.ticker)} style={{
                marginTop: 6, background: 'none', border: `1px solid ${C.grayMid}50`,
                color: C.grayMid, borderRadius: 4, padding: '2px 10px', fontSize: 10, cursor: 'pointer',
              }}>Remove</button>
            </div>
          ))}
        </div>
      )}

      {/* Archived positions */}
      {archived.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <button onClick={() => setShowArchived(a => !a)} style={{
            background: 'none', border: `1px solid ${C.grayMid}`, color: C.grayLight,
            borderRadius: 6, padding: '5px 14px', fontSize: 12, cursor: 'pointer',
          }}>
            {showArchived ? '▲' : '▼'} Archived Positions ({archived.length})
          </button>
          {showArchived && archived.map(pos => (
            <div key={pos.ticker} style={{ background: C.navyMid, borderRadius: 8, padding: '12px 16px', marginTop: 8, opacity: 0.6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: C.white, fontFamily: 'monospace', fontWeight: 700 }}>{pos.ticker} — {pos.name}</span>
                <button onClick={() => restorePosition(pos.ticker)} style={{
                  background: C.gold, color: C.navy, border: 'none', borderRadius: 4,
                  padding: '3px 10px', fontSize: 11, fontWeight: 700, cursor: 'pointer',
                }}>Restore</button>
              </div>
              <p style={{ color: C.grayLight, fontSize: 11, margin: '6px 0 0' }}>Archived {new Date(pos.archivedDate).toLocaleDateString()}</p>
            </div>
          ))}
        </div>
      )}

      {/* Add Position Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(10,15,30,0.85)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: C.navyMid, border: `1px solid ${C.gold}`, borderRadius: 12, padding: 28, width: 380, maxWidth: '94vw' }}>
            <div style={{ color: C.goldLight, fontWeight: 700, fontSize: 15, marginBottom: 16 }}>Add New Position</div>
            <input
              value={newTicker}
              onChange={e => setNewTicker(e.target.value.toUpperCase())}
              placeholder="Enter ticker (e.g. NVDA)"
              style={{ width: '100%', padding: '10px 14px', borderRadius: 6, background: C.navy, border: `1px solid ${C.grayMid}`, color: C.white, fontSize: 14, boxSizing: 'border-box', marginBottom: 16 }}
            />
            <p style={{ color: C.grayLight, fontSize: 12, marginBottom: 16 }}>
              Claude will research this ticker and pre-fill the thesis, wave, conviction tier, and kill switch. You can edit everything after.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={handleAddPosition} disabled={addLoading || !newTicker} style={{
                flex: 1, background: C.gold, color: C.navy, border: 'none',
                borderRadius: 6, padding: '10px 0', fontWeight: 700, fontSize: 13, cursor: addLoading ? 'wait' : 'pointer', opacity: addLoading ? 0.7 : 1,
              }}>{addLoading ? 'Researching...' : 'Research & Add'}</button>
              <button onClick={() => setShowAddModal(false)} style={{
                background: 'none', border: `1px solid ${C.grayMid}`, color: C.grayLight,
                borderRadius: 6, padding: '10px 14px', fontSize: 13, cursor: 'pointer',
              }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── TAB 2: SUPPLY CHAIN EXPLORER ─────────────────────────────────────────────
function SupplyChainExplorer({ anthropicKey, avKey, onAddToPortfolio, onAddToWatchlist }) {
  const [query, setQuery] = useState('');
  const [webSearch, setWebSearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [showThesis, setShowThesis] = useState(false);
  const cacheRef = useRef(new Map());
  const PORTFOLIO_TICKERS = PORTFOLIO.map(p => p.ticker);

  const activeWave = result?.center?.wave || null;

  const callClaude = async (q) => {
    const cacheKey = q + (webSearch ? '-ws' : '');
    const cached = cacheRef.current.get(cacheKey);
    if (cached && Date.now() - cached.ts < 5 * 60 * 1000) return cached.data;

    const tools = webSearch ? [{ type: 'web_search_20250305', name: 'web_search' }] : undefined;
    const headers = {
      'Content-Type': 'application/json',
      'x-api-key': anthropicKey,
      'anthropic-version': '2023-06-01',
    };
    if (webSearch) headers['anthropic-beta'] = 'web-search-2025-03-05';

    const body = {
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      system: `You are a senior AI infrastructure investment analyst specializing in Jensen Huang's four-wave AI framework (Perception → Generative → Agentic → Physical AI).
Portfolio tickers: UNDERDOG: AMKR,MP,ALAB,LITE,COHR,AAOI,CIEN,MRVL,BE,HUBB,MOD,MOG.A,TER | LEADER: GOOGL,TSLA,CRM,CRWD,KTOS,HYMTF
Return ONLY valid JSON. No markdown. No preamble.
{"center":{"ticker":"AMD","name":"","description":"","wave":"Generative AI","sleeve":null,"in_portfolio":false,"wave_context":"","top_conviction":"","catalyst":""},"left":[{"ticker":"","name":"","description":"","wave":"","sleeve":null,"in_portfolio":false,"conviction":2,"relationship":"","catalyst":""}],"right":[{"ticker":"","name":"","description":"","wave":"","sleeve":null,"in_portfolio":false,"conviction":2,"relationship":"","catalyst":""}]}
Left = Suppliers/Picks-and-Shovels. Right = End Users/Deployers. Prioritize tier-2 and tier-3 underdogs on the left. 4–6 nodes per side.`,
      messages: [{ role: 'user', content: `Map the supply chain for: ${q}` }],
    };
    if (tools) body.tools = tools;

    const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(body) });
    const data = await res.json();
    const text = data.content?.filter(b => b.type === 'text').map(b => b.text).join('') || '';
    const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
    // Enforce portfolio badges client-side
    const enforce = (node) => ({ ...node, in_portfolio: PORTFOLIO_TICKERS.includes(node.ticker) });
    parsed.center = enforce(parsed.center);
    parsed.left = parsed.left.map(enforce);
    parsed.right = parsed.right.map(enforce);
    cacheRef.current.set(cacheKey, { data: parsed, ts: Date.now() });
    return parsed;
  };

  const runSearch = async (q) => {
    if (!q.trim()) return;
    if (!anthropicKey) { setError('Add your Anthropic API key in Settings (gear icon).'); return; }
    setLoading(true); setError('');
    try {
      const data = await callClaude(q);
      setResult(data);
      setBreadcrumbs(prev => {
        const updated = [...prev.filter(b => b !== q), q].slice(-6);
        return updated;
      });
      // Fetch prices in parallel with stagger
      const allNodes = [data.center, ...data.left, ...data.right].filter(n => n.ticker && n.ticker !== 'null');
      if (avKey) {
        allNodes.forEach((node, i) => {
          setTimeout(() => {
            fetchPrice(node.ticker, avKey).then(price => {
              if (price) setResult(prev => {
                if (!prev) return prev;
                const updateNode = (n) => n.ticker === node.ticker ? { ...n, livePrice: price } : n;
                return {
                  center: updateNode(prev.center),
                  left: prev.left.map(updateNode),
                  right: prev.right.map(updateNode),
                };
              });
            });
          }, i * 250);
        });
      }
    } catch (e) {
      setError('Could not map this supply chain. Check your API key or try again.');
    }
    setLoading(false);
  };

  const NodeCard = ({ node, isCenter }) => {
    if (!node) return null;
    const isTheme = !node.ticker || node.ticker === 'null';
    const convBorder = node.conviction === 3 ? `2px solid ${C.gold}` : node.conviction === 2 ? `1.5px solid ${C.purple}` : `1px solid ${C.grayMid}`;
    return (
      <div onClick={() => !isCenter && !isTheme && runSearch(node.ticker)} style={{
        background: isCenter ? C.navyLight : C.navyMid,
        border: convBorder, borderRadius: 10,
        padding: isCenter ? '20px 22px' : '14px 16px',
        marginBottom: 10, cursor: isCenter ? 'default' : 'pointer',
        transition: 'transform 0.15s',
        minWidth: isCenter ? 200 : 150,
      }}>
        {node.in_portfolio && <div style={{ color: C.green, fontSize: 10, fontWeight: 700, marginBottom: 4 }}>✓ IN PORTFOLIO</div>}
        {node.livePrice ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <span style={{ color: C.white, fontWeight: 800, fontSize: isCenter ? 22 : 16, fontFamily: 'monospace' }}>
              {isTheme ? node.name : node.ticker}
            </span>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: C.white, fontSize: 13, fontFamily: 'monospace' }}>${node.livePrice.price}</div>
              <div style={{ color: parseFloat(node.livePrice.change) >= 0 ? C.green : C.red, fontSize: 11 }}>
                {parseFloat(node.livePrice.change) >= 0 ? '▲' : '▼'} {Math.abs(node.livePrice.changePct)}%
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: C.white, fontWeight: 800, fontSize: isCenter ? 22 : 16, fontFamily: 'monospace' }}>
              {isTheme ? node.name : node.ticker}
            </span>
            {!isTheme && <span style={{ color: C.orange, fontSize: 10 }}>⚠ UNVERIFIED</span>}
          </div>
        )}
        {!isTheme && <div style={{ color: C.grayLight, fontSize: 11, marginTop: 2 }}>{node.name}</div>}
        <div style={{ color: C.grayLight, fontSize: 11, marginTop: 4 }}>{node.description}</div>
        <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ background: waveColor(node.wave), color: C.white, fontSize: 9, padding: '2px 6px', borderRadius: 99, opacity: 0.9 }}>{node.wave}</span>
          {node.sleeve && <span style={{ background: node.sleeve === 'underdog' ? C.gold : C.purple, color: C.navy, fontSize: 9, padding: '2px 6px', borderRadius: 99, fontWeight: 700 }}>{node.sleeve.toUpperCase()}</span>}
          {node.relationship && <span style={{ color: C.grayMid, fontSize: 9 }}>{node.relationship}</span>}
        </div>
        {isCenter && node.wave_context && (
          <p style={{ color: C.grayLight, fontSize: 12, marginTop: 10, lineHeight: 1.6 }}>{node.wave_context}</p>
        )}
        {isCenter && node.top_conviction && (
          <div style={{ marginTop: 10, background: C.navyMid, borderRadius: 6, padding: '8px 10px', borderLeft: `3px solid ${C.gold}` }}>
            <div style={{ color: C.gold, fontSize: 10, fontWeight: 700 }}>TOP CONVICTION UNDERDOG</div>
            <div style={{ color: C.white, fontSize: 12, marginTop: 4 }}>{node.top_conviction}</div>
          </div>
        )}
        {node.catalyst && (
          <div style={{ marginTop: 8, color: C.grayMid, fontSize: 10, fontStyle: 'italic' }}>📅 {node.catalyst}</div>
        )}
        {!isCenter && !isTheme && (
          <div style={{ marginTop: 8, display: 'flex', gap: 6 }}>
            <button onClick={e => { e.stopPropagation(); onAddToPortfolio(node.ticker); }} style={{
              background: 'none', border: `1px solid ${C.gold}50`, color: C.gold,
              borderRadius: 4, padding: '2px 8px', fontSize: 9, cursor: 'pointer',
            }}>+ Portfolio</button>
            <button onClick={e => { e.stopPropagation(); onAddToWatchlist({ ticker: node.ticker, name: node.name, reason: node.description, targetEntry: '', trigger: 'Manual add from Explorer', decision: 'Monitor', addedDate: new Date().toLocaleDateString() }); }} style={{
              background: 'none', border: `1px solid ${C.grayMid}50`, color: C.grayLight,
              borderRadius: 4, padding: '2px 8px', fontSize: 9, cursor: 'pointer',
            }}>+ Watch</button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      {/* Thesis Foundation */}
      <div style={{ marginBottom: 16 }}>
        <button onClick={() => setShowThesis(t => !t)} style={{
          background: C.navyMid, border: `1px solid ${C.gold}50`, color: C.goldLight,
          borderRadius: 6, padding: '6px 14px', fontSize: 12, cursor: 'pointer',
        }}>
          {showThesis ? '▲ Hide' : '▼ Show'} Thesis Foundation (Jensen's 4-Wave Framework)
        </button>
        {showThesis && (
          <div style={{ marginTop: 10, background: C.navyMid, borderRadius: 10, padding: '16px 18px' }}>
            <div style={{ color: C.goldLight, fontSize: 13, fontWeight: 700, marginBottom: 12 }}>The Money Flow Thesis</div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
              {['GPUs', 'Electricity', 'Memory', 'Photonics', 'Server CPUs'].map((label, i) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ background: C.navyLight, border: `1px solid ${C.gold}`, borderRadius: 6, padding: '8px 14px', color: C.white, fontSize: 12, fontWeight: 600 }}>{label}</div>
                  {i < 4 && <span style={{ color: C.gold, fontSize: 18 }}>→</span>}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <div style={{ color: C.goldLight, fontSize: 12, fontWeight: 700, width: '100%', marginBottom: 4 }}>6-Layer CPU Supply Chain</div>
              {['1. Design', '2. EDA Software', '3. Packaging', '4. PCB Substrates', '5. Memory', '6. Power'].map((layer, i) => (
                <div key={layer} style={{ background: C.navyLight, border: `1px solid ${C.grayMid}`, borderRadius: 5, padding: '5px 10px', color: C.grayLight, fontSize: 11 }}>{layer}</div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
              <div>
                <div style={{ color: C.goldLight, fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Server CPU Market Share (Unit)</div>
                <div style={{ color: C.grayLight, fontSize: 12 }}>Intel Xeon: ~71.2% · AMD EPYC: ~28.8%</div>
              </div>
              <div>
                <div style={{ color: C.goldLight, fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Server CPU Market Share (Revenue)</div>
                <div style={{ color: C.grayLight, fontSize: 12 }}>Intel Xeon: ~58.7% · AMD EPYC: ~41.3%</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Wave progress bar */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
        {WAVES.map(w => (
          <div key={w.label} style={{
            flex: 1, padding: '6px 10px', borderRadius: 6, textAlign: 'center',
            background: activeWave?.includes(w.label.split(' ')[0]) ? w.color : C.navyMid,
            border: `1px solid ${activeWave?.includes(w.label.split(' ')[0]) ? w.color : C.grayMid}`,
            color: activeWave?.includes(w.label.split(' ')[0]) ? C.white : C.grayMid,
            fontSize: 11, fontWeight: activeWave?.includes(w.label.split(' ')[0]) ? 700 : 400,
            transition: 'all 0.2s',
          }}>{w.label}</div>
        ))}
      </div>

      {/* Search bar */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && runSearch(query)}
          placeholder="Enter ticker (AMD) or theme (Physical AI)"
          style={{ flex: 1, minWidth: 200, padding: '10px 14px', borderRadius: 6, background: C.navyMid, border: `1px solid ${C.grayMid}`, color: C.white, fontSize: 13 }}
        />
        <button onClick={() => runSearch(query)} disabled={loading} style={{
          background: C.gold, color: C.navy, border: 'none', borderRadius: 6,
          padding: '10px 20px', fontWeight: 700, fontSize: 13, cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.7 : 1,
        }}>{loading ? 'Mapping...' : 'MAP →'}</button>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, color: C.grayLight, fontSize: 12, cursor: 'pointer' }}>
          <input type="checkbox" checked={webSearch} onChange={e => setWebSearch(e.target.checked)} style={{ accentColor: C.gold }} />
          Web Search
        </label>
      </div>
      {error && <div style={{ color: C.red, fontSize: 12, marginBottom: 10 }}>{error}</div>}

      {/* Breadcrumbs */}
      {breadcrumbs.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
          {breadcrumbs.map((b, i) => (
            <button key={i} onClick={() => { setQuery(b); runSearch(b); }} style={{
              background: /^[A-Z]{1,5}$/.test(b) ? C.navy : C.navyLight,
              border: `1px solid ${/^[A-Z]{1,5}$/.test(b) ? C.gold : C.purple}`,
              color: /^[A-Z]{1,5}$/.test(b) ? C.gold : C.purpleLight,
              borderRadius: 99, padding: '3px 12px', fontSize: 11, cursor: 'pointer',
            }}>{b}</button>
          ))}
        </div>
      )}

      {/* 3-Column layout */}
      {loading ? (
        <div style={{ display: 'flex', gap: 12 }}>
          {['Suppliers', 'Subject', 'Deployers'].map(col => (
            <div key={col} style={{ flex: col === 'Subject' ? 1.4 : 1 }}>
              <div style={{ color: C.grayMid, fontSize: 11, marginBottom: 8 }}>{col}</div>
              {[...Array(5)].map((_, i) => (
                <div key={i} style={{ background: C.navyMid, borderRadius: 8, height: 90, marginBottom: 10, opacity: 0.4 + i * 0.1, animation: 'pulse 1.5s infinite' }} />
              ))}
            </div>
          ))}
        </div>
      ) : result ? (
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ color: C.grayLight, fontSize: 11, fontWeight: 600, marginBottom: 8 }}>Suppliers & Picks-and-Shovels</div>
            {result.left?.map(n => <NodeCard key={n.ticker} node={n} />)}
          </div>
          <div style={{ flex: 1.4, minWidth: 200 }}>
            <div style={{ color: C.grayLight, fontSize: 11, fontWeight: 600, marginBottom: 8, textAlign: 'center' }}>
              {result.center?.name || result.center?.ticker}
            </div>
            <NodeCard node={result.center} isCenter />
          </div>
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ color: C.grayLight, fontSize: 11, fontWeight: 600, marginBottom: 8 }}>End Users & Deployers</div>
            {result.right?.map(n => <NodeCard key={n.ticker} node={n} />)}
          </div>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: C.grayMid, fontSize: 14 }}>
          Search a ticker or AI theme to map its supply chain
        </div>
      )}
    </div>
  );
}

// ─── TAB 3: CPU RESEARCH TABLE ─────────────────────────────────────────────────
function CpuResearchTable({ onAddToPortfolio, onAddToWatchlist }) {
  const [convFilter, setConvFilter] = useState(['HIGH', 'MED', 'SPEC']);
  const [layerFilter, setLayerFilter] = useState('all');
  const [sortCol, setSortCol] = useState('conviction');
  const [sortAsc, setSortAsc] = useState(false);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);

  const allLayers = [...new Set(CPU_NAMES.map(n => n.layer))];
  const convOrder = { HIGH: 3, MED: 2, SPEC: 1 };

  const filtered = CPU_NAMES
    .filter(n => convFilter.includes(n.conviction))
    .filter(n => layerFilter === 'all' || n.layer === layerFilter)
    .filter(n => !search || n.ticker.includes(search.toUpperCase()) || n.name.toLowerCase().includes(search.toLowerCase()) || n.layer.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      let va = sortCol === 'conviction' ? convOrder[a.conviction] : a[sortCol];
      let vb = sortCol === 'conviction' ? convOrder[b.conviction] : b[sortCol];
      return sortAsc ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1);
    });

  const SortTh = ({ col, label }) => (
    <th onClick={() => { setSortAsc(s => sortCol === col ? !s : false); setSortCol(col); }}
      style={{ padding: '8px 10px', textAlign: 'left', color: sortCol === col ? C.gold : C.grayLight, fontSize: 11, fontWeight: 600, cursor: 'pointer', background: C.navyMid, borderBottom: `1px solid ${C.grayMid}`, whiteSpace: 'nowrap' }}>
      {label} {sortCol === col ? (sortAsc ? '↑' : '↓') : ''}
    </th>
  );

  return (
    <div>
      <div style={{ color: C.grayMid, fontSize: 11, marginBottom: 12 }}>
        CPU/Server Phase Playbook · 26 names · Prices as of April 17, 2026 close — verify before trading
      </div>
      {/* Controls */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>
        {['HIGH', 'MED', 'SPEC'].map(c => (
          <button key={c} onClick={() => setConvFilter(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c])} style={{
            background: convFilter.includes(c) ? (c === 'HIGH' ? '#16A34A' : c === 'MED' ? C.gold : C.purple) : C.navyMid,
            color: convFilter.includes(c) ? C.navy : C.grayLight,
            border: 'none', borderRadius: 5, padding: '5px 12px', fontSize: 11, fontWeight: 600, cursor: 'pointer',
          }}>{c}</button>
        ))}
        <select value={layerFilter} onChange={e => setLayerFilter(e.target.value)} style={{
          background: C.navyMid, border: `1px solid ${C.grayMid}`, color: C.grayLight,
          borderRadius: 5, padding: '5px 10px', fontSize: 11,
        }}>
          <option value="all">All Layers</option>
          {allLayers.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." style={{
          background: C.navyMid, border: `1px solid ${C.grayMid}`, color: C.white,
          borderRadius: 5, padding: '5px 10px', fontSize: 11,
        }} />
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr>
              <SortTh col="ticker" label="Ticker" />
              <SortTh col="name" label="Company" />
              <SortTh col="layer" label="Layer" />
              <SortTh col="conviction" label="Conviction" />
              <th style={{ padding: '8px 10px', color: C.grayLight, fontSize: 11, background: C.navyMid, borderBottom: `1px solid ${C.grayMid}` }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((n, i) => (
              <>
                <tr key={n.ticker} onClick={() => setExpanded(expanded === n.ticker ? null : n.ticker)} style={{
                  background: i % 2 === 0 ? C.navy : C.navyMid, cursor: 'pointer',
                  borderBottom: `1px solid ${C.grayMid}20`,
                }}>
                  <td style={{ padding: '10px 10px', color: C.white, fontWeight: 700, fontFamily: 'monospace' }}>{n.ticker}</td>
                  <td style={{ padding: '10px 10px', color: C.grayLight }}>{n.name}</td>
                  <td style={{ padding: '10px 10px' }}>
                    <span style={{ background: C.navyLight, color: C.grayLight, fontSize: 10, padding: '2px 8px', borderRadius: 99 }}>{n.layer}</span>
                  </td>
                  <td style={{ padding: '10px 10px' }}>
                    <span style={{ color: n.conviction === 'HIGH' ? C.green : n.conviction === 'MED' ? C.gold : C.purpleLight, fontWeight: 700, fontSize: 11 }}>{n.conviction}</span>
                  </td>
                  <td style={{ padding: '10px 10px' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button onClick={e => { e.stopPropagation(); onAddToPortfolio(n.ticker); }} style={{
                        background: 'none', border: `1px solid ${C.gold}50`, color: C.gold,
                        borderRadius: 4, padding: '2px 8px', fontSize: 10, cursor: 'pointer',
                      }}>+ Portfolio</button>
                      <button onClick={e => { e.stopPropagation(); onAddToWatchlist({ ticker: n.ticker, name: n.name, reason: n.thesis?.slice(0, 80), targetEntry: '', trigger: 'Manual add from CPU Table', decision: 'Monitor', addedDate: new Date().toLocaleDateString() }); }} style={{
                        background: 'none', border: `1px solid ${C.grayMid}50`, color: C.grayLight,
                        borderRadius: 4, padding: '2px 8px', fontSize: 10, cursor: 'pointer',
                      }}>+ Watch</button>
                    </div>
                  </td>
                </tr>
                {expanded === n.ticker && (
                  <tr key={`${n.ticker}-expanded`}>
                    <td colSpan={5} style={{ background: C.navyLight, padding: '16px 20px' }}>
                      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                        {[
                          { label: 'Thesis', val: n.thesis },
                          { label: 'Catalysts', val: n.catalysts },
                          { label: 'Moat / Edge', val: n.moat },
                          { label: 'Upside Scenario', val: n.upside },
                        ].map(({ label, val }) => (
                          <div key={label} style={{ flex: '1 1 200px' }}>
                            <div style={{ color: C.goldLight, fontSize: 10, fontWeight: 700, marginBottom: 4 }}>{label.toUpperCase()}</div>
                            <p style={{ color: C.grayLight, fontSize: 12, lineHeight: 1.6, margin: 0 }}>{val}</p>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── TAB 4: CATALYST CALENDAR ─────────────────────────────────────────────────
function CatalystCalendar() {
  const [selected, setSelected] = useState(null);
  const [sleeveFilter, setSleeveFilter] = useState('all');
  const today = new Date();

  const filtered = CATALYSTS.filter(c => sleeveFilter === 'all' || c.sleeve === sleeveFilter || c.sleeve === 'both');
  const sorted = [...filtered].sort((a, b) => new Date(a.date) - new Date(b.date));

  const impactColor = { HIGH: C.red, MED: C.gold, MON: C.green };
  const typeColor = { EARNINGS: C.purpleLight, CATALYST: C.gold, INDUSTRY: C.blue, MACRO: C.orange };

  return (
    <div>
      <div style={{ color: C.orange, fontSize: 11, marginBottom: 12, fontWeight: 600 }}>
        ⚠ Earnings dates estimated from historical cadence. Always verify on each company's IR page before sizing trades around them.
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {['all', 'underdog', 'leader'].map(f => (
          <button key={f} onClick={() => setSleeveFilter(f)} style={{
            background: sleeveFilter === f ? (f === 'leader' ? C.purple : f === 'underdog' ? C.gold : C.navyLight) : C.navyMid,
            color: sleeveFilter === f ? (f === 'all' ? C.white : C.navy) : C.grayLight,
            border: 'none', borderRadius: 6, padding: '5px 12px', fontSize: 11,
            cursor: 'pointer', fontWeight: sleeveFilter === f ? 700 : 400, textTransform: 'capitalize',
          }}>{f === 'all' ? 'All Events' : f === 'underdog' ? 'Underdog' : 'Leader'}</button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {Object.entries(typeColor).map(([type, color]) => (
          <span key={type} style={{ color, fontSize: 10, fontWeight: 700 }}>■ {type}</span>
        ))}
        <span style={{ color: C.grayMid, fontSize: 10 }}>■ PAST</span>
      </div>

      {/* Timeline grid */}
      <div style={{ overflowX: 'auto' }}>
        {sorted.map((ev, i) => {
          const isPast = new Date(ev.date) < today;
          const isSelected = selected === i;
          return (
            <div key={i}>
              <div onClick={() => setSelected(isSelected ? null : i)} style={{
                display: 'flex', gap: 12, alignItems: 'flex-start', cursor: 'pointer',
                padding: '10px 14px', borderRadius: 8, marginBottom: 4,
                background: isSelected ? C.navyLight : 'transparent',
                opacity: isPast ? 0.45 : 1,
                borderLeft: `3px solid ${isPast ? C.grayMid : impactColor[ev.impact] || C.grayMid}`,
                transition: 'background 0.15s',
              }}>
                <div style={{ minWidth: 90, color: C.grayLight, fontSize: 11, fontFamily: 'monospace' }}>
                  {new Date(ev.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
                </div>
                <div style={{ minWidth: 60, color: typeColor[ev.type] || C.grayLight, fontSize: 10, fontWeight: 700 }}>
                  {ev.type}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: C.white, fontSize: 12, fontWeight: 600 }}>{ev.title}</div>
                  {isSelected && <p style={{ color: C.grayLight, fontSize: 12, lineHeight: 1.6, margin: '8px 0 4px' }}>{ev.desc}</p>}
                  {isSelected && ev.affects?.length > 0 && (
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                      <span style={{ color: C.grayMid, fontSize: 10 }}>Affects:</span>
                      {ev.affects.map(t => (
                        <span key={t} style={{ background: C.navyMid, border: `1px solid ${C.grayMid}`, color: C.white, fontSize: 10, padding: '1px 6px', borderRadius: 4, fontFamily: 'monospace' }}>{t}</span>
                      ))}
                    </div>
                  )}
                </div>
                <div style={{ minWidth: 40, color: impactColor[ev.impact] || C.grayMid, fontSize: 10, fontWeight: 700, textAlign: 'right' }}>
                  {ev.impact}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── TAB 5: STRESS TEST ───────────────────────────────────────────────────────
function StressTest({ positions }) {
  const [activeScenario, setActiveScenario] = useState(null);

  const scenarios = [
    {
      id: 'nvda', label: 'NVDA Stumble', icon: '📉',
      desc: 'NVIDIA misses or guides down. Full portfolio takes a hit regardless of individual fundamentals. Single-stock AI beta risk masquerading as diversification.',
      highImpact: ['AMKR','ALAB','LITE','COHR','AAOI','CIEN','MRVL','MOD'],
      lowImpact: ['MP','MOG.A','BE','HUBB','KTOS','HYMTF'],
      drawdown: '-15% to -25% portfolio',
    },
    {
      id: 'cowos', label: 'CoWoS Oversupply', icon: '📦',
      desc: 'TSMC CoWoS oversupply by late 2026. AMKR China hedge premium compresses. Advanced packaging demand fails to absorb supply additions.',
      highImpact: ['AMKR'],
      lowImpact: ['MP','GOOGL','TSLA','CRM','CRWD','KTOS'],
      drawdown: '-8% to -15% portfolio',
    },
    {
      id: 'rareearth', label: 'China Rare Earth Dump', icon: '⚗️',
      desc: 'China dumps rare earths politically, collapsing MP Materials economics. Humanoid robot timeline risk amplifier.',
      highImpact: ['MP','MOG.A'],
      lowImpact: ['AMKR','ALAB','CRWD','KTOS','GOOGL'],
      drawdown: '-6% to -12% portfolio',
    },
    {
      id: 'rates', label: 'Rate Shock (10Y > 5%)', icon: '📈',
      desc: '10-year yield surges above 5%. Duration risk crushes high-multiple growth names. Leader sleeve hit hardest. AI infrastructure names hold better due to earnings visibility.',
      highImpact: ['GOOGL','TSLA','CRM','CRWD','ALAB'],
      lowImpact: ['MP','HUBB','MOD','BE','TER'],
      drawdown: '-12% to -20% portfolio',
    },
    {
      id: 'inference', label: 'Inference Commoditization', icon: '🤖',
      desc: 'Open-source models converge faster than expected. Scale-wins narrative cracks. Packaging and memory thesis hurt more than robotics and power.',
      highImpact: ['AMKR','ALAB','MRVL','LITE','COHR'],
      lowImpact: ['MP','KTOS','HYMTF','MOG.A','BE'],
      drawdown: '-10% to -18% portfolio',
    },
  ];

  const scenario = scenarios.find(s => s.id === activeScenario);

  return (
    <div>
      <div style={{ color: C.grayLight, fontSize: 12, marginBottom: 16, lineHeight: 1.6 }}>
        Five named scenarios derived from the eight documented macro risk flags. Select a scenario to see portfolio sensitivity. Sensitivity ratings are research-based estimates, not guarantees.
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
        {scenarios.map(s => (
          <button key={s.id} onClick={() => setActiveScenario(activeScenario === s.id ? null : s.id)} style={{
            background: activeScenario === s.id ? C.red : C.navyMid,
            color: C.white, border: `1px solid ${activeScenario === s.id ? C.red : C.grayMid}`,
            borderRadius: 8, padding: '10px 16px', fontSize: 12, cursor: 'pointer',
            fontWeight: activeScenario === s.id ? 700 : 400,
          }}>{s.icon} {s.label}</button>
        ))}
      </div>

      {scenario && (
        <div>
          <div style={{ background: C.navyMid, borderRadius: 10, padding: '16px 20px', marginBottom: 16, borderLeft: `4px solid ${C.red}` }}>
            <div style={{ color: C.red, fontWeight: 700, fontSize: 14, marginBottom: 8 }}>{scenario.icon} {scenario.label}</div>
            <p style={{ color: C.grayLight, fontSize: 13, lineHeight: 1.6, margin: '0 0 10px' }}>{scenario.desc}</p>
            <div style={{ color: C.orange, fontWeight: 700, fontSize: 13 }}>Estimated Portfolio Impact: {scenario.drawdown}</div>
          </div>

          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 240 }}>
              <div style={{ color: C.red, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>High Sensitivity — Dims</div>
              {positions.filter(p => scenario.highImpact.includes(p.ticker)).map(p => (
                <div key={p.ticker} style={{ background: `${C.red}15`, border: `1px solid ${C.red}30`, borderRadius: 7, padding: '10px 14px', marginBottom: 8, opacity: 0.6 }}>
                  <span style={{ color: C.white, fontFamily: 'monospace', fontWeight: 700 }}>{p.ticker}</span>
                  <span style={{ color: C.grayLight, fontSize: 11, marginLeft: 8 }}>{p.name}</span>
                  <div style={{ color: C.red, fontSize: 10, marginTop: 4 }}>{usd(p.allocation)} at risk in this scenario</div>
                </div>
              ))}
            </div>
            <div style={{ flex: 1, minWidth: 240 }}>
              <div style={{ color: C.green, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Lower Sensitivity — Holds</div>
              {positions.filter(p => scenario.lowImpact.includes(p.ticker)).map(p => (
                <div key={p.ticker} style={{ background: `${C.green}10`, border: `1px solid ${C.green}30`, borderRadius: 7, padding: '10px 14px', marginBottom: 8 }}>
                  <span style={{ color: C.white, fontFamily: 'monospace', fontWeight: 700 }}>{p.ticker}</span>
                  <span style={{ color: C.grayLight, fontSize: 11, marginLeft: 8 }}>{p.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {!scenario && (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: C.grayMid }}>
          Select a scenario above to see portfolio sensitivity analysis
        </div>
      )}
    </div>
  );
}

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { settings, updateSetting } = useSettings();
  const portfolioHook = usePortfolio();
  const { positions, addPosition, addToWatchlist } = portfolioHook;

  const avKey = settings.alphaVantageKey || '';
  const anthropicKey = settings.anthropicKey || '';

  const handleAddToPortfolio = (ticker) => {
    setActiveTab(0);
    setTimeout(() => {
      const modal = document.getElementById('add-position-modal');
      if (modal) modal.click();
    }, 100);
    alert(`Switch to Portfolio tab → click "+ Add Position" → type ${ticker}`);
  };

  return (
    <div style={{
      background: C.navy, minHeight: '100vh', color: C.white,
      fontFamily: "'IBM Plex Mono', 'SF Mono', 'Cascadia Code', monospace",
    }}>
      {/* Top navigation */}
      <div style={{ background: C.navyMid, borderBottom: `1px solid ${C.grayMid}30`, padding: '0 20px', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', maxWidth: 1400, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <span style={{ color: C.gold, fontWeight: 800, fontSize: 15, letterSpacing: 2, padding: '12px 0' }}>
              PCC
            </span>
            <span style={{ color: C.grayMid, fontSize: 11 }}>Portfolio Command Center</span>
          </div>
          <div style={{ display: 'flex', gap: 2 }}>
            {TABS.map((tab, i) => (
              <button key={tab} onClick={() => setActiveTab(i)} style={{
                background: 'none', border: 'none', color: activeTab === i ? C.gold : C.grayMid,
                padding: '14px 14px', fontSize: 12, cursor: 'pointer', fontWeight: activeTab === i ? 700 : 400,
                borderBottom: activeTab === i ? `2px solid ${C.gold}` : '2px solid transparent',
                transition: 'all 0.15s', fontFamily: 'inherit',
              }}>{tab}</button>
            ))}
          </div>
          <button onClick={() => setSettingsOpen(true)} style={{
            background: 'none', border: `1px solid ${C.grayMid}`, color: C.grayLight,
            borderRadius: 6, padding: '6px 10px', cursor: 'pointer', fontSize: 14,
          }}>⚙</button>
        </div>
      </div>

      {/* Main content */}
      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '24px 20px' }}>
        {activeTab === 0 && <PortfolioDashboard portfolioHook={portfolioHook} avKey={avKey} />}
        {activeTab === 1 && (
          <SupplyChainExplorer
            anthropicKey={anthropicKey}
            avKey={avKey}
            onAddToPortfolio={handleAddToPortfolio}
            onAddToWatchlist={addToWatchlist}
          />
        )}
        {activeTab === 2 && (
          <CpuResearchTable
            onAddToPortfolio={handleAddToPortfolio}
            onAddToWatchlist={addToWatchlist}
          />
        )}
        {activeTab === 3 && <CatalystCalendar />}
        {activeTab === 4 && <StressTest positions={positions} />}
      </div>

      {/* Disclaimer footer */}
      {settings.showDisclaimer && (
        <div style={{ borderTop: `1px solid ${C.grayMid}20`, padding: '12px 20px', textAlign: 'center', color: C.grayMid, fontSize: 10 }}>
          Research only — not investment advice. Verify all earnings dates and prices before trading. Aurora Equity Research · Portfolio Command Center · 2026
        </div>
      )}

      {/* Settings panel */}
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} settings={settings} updateSetting={updateSetting} />
    </div>
  );
}
