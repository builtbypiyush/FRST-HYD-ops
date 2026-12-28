import type { ReactNode } from 'react';

export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'none';
// one place that maps every engine band to a tone
export function toneOf(kind: 'band' | 'higher' | 'lower', v: number | string | null | undefined, good?: number, bad?: number): Tone {
  if (v == null) return 'none';
  if (kind === 'band') return v === 'green' ? 'good' : v === 'amber' ? 'warn' : v === 'red' ? 'bad' : 'none';
  const x = Number(v);
  if (kind === 'higher') return x >= good! ? 'good' : x <= bad! ? 'bad' : 'warn';
  return x <= good! ? 'good' : x >= bad! ? 'bad' : 'warn';
}
const BAND_WORD: Record<string, string> = { good: 'green', warn: 'amber', bad: 'red' };
export function Chip({ tone = 'none', children, plain }: { tone?: Tone; children: ReactNode; plain?: boolean }) {
  return <span className={`chip ${tone !== 'none' ? 't-' + tone : ''} ${plain ? 'plain' : ''}`}>{children}</span>;
}
export function BandChip({ band, score }: { band: string | null; score: number | null }) {
  if (band == null) return <Chip>Not enough data</Chip>;
  const t = toneOf('band', band);
  return <Chip tone={t}>{BAND_WORD[t]}, {score}</Chip>;
}
export function Explain({ title, formula, children }: { title: string; formula?: string; children?: ReactNode }) {
  return <details className="ex"><summary aria-label={`How ${title} is worked out`}>i</summary>
    <div className="pop"><b>{title}</b>{children ? <div>{children}</div> : null}{formula ? <code>{formula}</code> : null}</div></details>;
}
export function Tile({ label, value, sub, explain, tone }: { label: string; value: ReactNode; sub?: ReactNode; explain?: ReactNode; tone?: Tone }) {
  return <div className="tile"><div className="l">{label}{explain}</div><div className={`v ${tone && tone !== 'none' ? 'tx-' + tone : ''}`}>{value}</div>{sub ? <div className="s">{sub}</div> : null}</div>;
}
export function Card({ title, sub, children, id }: { title?: ReactNode; sub?: ReactNode; children: ReactNode; id?: string }) {
  return <section className="card" id={id}>{title ? <h2>{title}{sub ? <small>{sub}</small> : null}</h2> : null}{children}</section>;
}
export function PageHeader({ eyebrow, title, sub, right }: { eyebrow: string; title: string; sub?: ReactNode; right?: ReactNode }) {
  return <header className="ph"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{sub ? <p>{sub}</p> : null}</div>{right ? <div>{right}</div> : null}</header>;
}
export function Bar({ parts }: { parts: { v: number; color: string; label?: string }[] }) {
  const t = parts.reduce((a, p) => a + p.v, 0) || 1;
  return <div className="bar" role="img" aria-label={parts.map(p => `${p.label || ''} ${Math.round(p.v / t * 100)}%`).join(', ')}>{parts.map((p, i) => <i key={i} style={{ width: `${p.v / t * 100}%`, background: p.color }} />)}</div>;
}
export function Hours({ rows, max, min = 0, color, label, fmt, target, targetLabel, values }: { rows: { h: number; v: number | null; tip: string; tone?: Tone }[]; max: number; min?: number; color?: string; label: string;
  fmt?: (n: number) => string; target?: number; targetLabel?: string; values?: boolean }) {
  const f = fmt || ((n: number) => String(Math.round(n * 10) / 10)), span = (max - min) || 1;
  const ht = (v: number) => Math.max(3, Math.min(100, (v - min) / span * 100));
  return <div role="img" aria-label={label} className="hrs">
    <div className="hrs-y"><span>{f(max)}</span><span>{f(min)}</span></div>
    <div className="hrs-p">
      <div className="hours">{rows.map(r => <div key={r.h} title={r.tip} style={{ height: `${r.v == null ? 2 : ht(r.v)}%`, background: r.tone && r.tone !== 'none' ? `var(--${r.tone})` : color || 'var(--seq-400)', opacity: r.v == null ? 0.3 : 1 }}>
        {values && r.v != null ? <b>{f(r.v)}</b> : null}</div>)}
        {target != null ? <i className="hrs-t" style={{ bottom: `${ht(target)}%` }}><span>{targetLabel || f(target)}</span></i> : null}</div>
      <div className="hours-l">{rows.map(r => <span key={r.h}>{r.h % 3 === 0 ? String(r.h % 24).padStart(2, '0') : ''}</span>)}</div>
    </div>
  </div>;
}
export const PARTS: [string, string, string][] = [['pick', 'Pick', 'var(--seq-300)'], ['qc', 'QC and pack', 'var(--seq-200)'], ['wait', 'Rider wait', 'var(--warn)'], ['ride', 'Ride', 'var(--seq-500)'], ['door', 'Gate and door', 'var(--seq-700)']];
export function SplitLegend() {
  return <div className="legend">{PARTS.map(([k, l, c]) => <span key={k}><i style={{ background: c }} />{l}</span>)}</div>;
}
export function TimeSplit({ parts, compact }: { parts: Record<string, number> | null; compact?: boolean }) {
  if (!parts) return <p className="muted">Not enough data</p>;
  const t = Object.values(parts).reduce((a, b) => a + b, 0);
  return <div><div className="stack">{PARTS.map(([k, l, c]) => <span key={k} title={`${l} ${parts[k]} min`} style={{ width: `${parts[k] / t * 100}%`, background: c }}>{parts[k] / t > 0.09 ? parts[k] : ''}</span>)}</div>
    {compact ? <div className="split-n">{PARTS.map(([k]) => parts[k]).join(' · ')} min</div> : null}
    {compact ? null : <div className="legend">{PARTS.map(([k, l, c]) => <span key={k}><i style={{ background: c }} />{l} {parts[k]} min</span>)}</div>}</div>;
}
