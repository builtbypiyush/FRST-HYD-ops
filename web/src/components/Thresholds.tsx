'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
const LABEL: Record<string, string> = { pickRateStd: 'Standard pick rate, lines a picker-hour', coldDwellMin: 'Cold chain limit, minutes', noShowFlag: '3PL no-show flag (share)', slaFill: '3PL SLA fill rate (share)', penaltyPerRider: 'Penalty per missing rider, ₹', riderHourCost: 'Rider-hour cost, ₹',
  overOrderRatio: 'Over-order: sent vs sold', lotRejectShare: 'Batch reject share to flag', costRatio: 'Cost as share of price', shiftFillMin: 'Shift fill floor (share)', accuracyMin: 'Count accuracy floor (share)' };
export default function Thresholds({ cfg }: { cfg: Record<string, number> }) {
  const r = useRouter(); const [v, setV] = useState(cfg); const [msg, setMsg] = useState('');
  return <div>
    <div className="fields">{Object.keys(cfg).map(k => <label key={k}>{LABEL[k] || k}<input type="number" step="any" value={v[k]} onChange={e => setV({ ...v, [k]: Number(e.target.value) })} /></label>)}</div>
    <div className="row" style={{ marginTop: 10 }}>
      <button className="btn pri" onClick={async () => { await fetch('/api/settings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ config: v }) }); setMsg('Saved'); r.refresh(); }}>Save thresholds</button>
      <button className="btn" onClick={async () => { await fetch('/api/settings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reset: true }) }); setMsg('Back to defaults'); r.refresh(); }}>Defaults</button>
      {msg ? <span className="muted" role="status">{msg}</span> : null}
    </div>
  </div>;
}
