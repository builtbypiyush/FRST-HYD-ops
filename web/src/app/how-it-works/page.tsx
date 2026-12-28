import { getDb } from '@/lib/store';
import { getEngine, pct } from '@/lib/selectors';
import { Card, PageHeader } from '@/components/ui';
import { TAXONOMY } from '@/lib/taxonomy';

export const dynamic = 'force-dynamic';
export default async function How() {
  const v = getEngine(await getDb()), C = v.C, H = C.health;
  const box = (x: number, y: number, w: number, t: string, s: string) => <g key={t}><rect x={x} y={y} width={w} height={54} rx={8} fill="var(--surface-card)" stroke="var(--border-moderate)" /><text x={x + 10} y={y + 22} fontSize="13" fontWeight="600" fill="var(--ink-primary)">{t}</text><text x={x + 10} y={y + 40} fontSize="11.5" fill="var(--ink-tertiary)">{s}</text></g>;
  return <>
    <PageHeader eyebrow="How it works" title="What the engine reads, and how it decides" sub="Built for the City Operations Head, Hyderabad role FirstClub posted in Nov-Dec 2026. Every number on every page can be traced to a formula on this page." />
    <Card title="Flow">
      <svg viewBox="0 0 900 200" width="100%" role="img" aria-label="Data flows from orders, stock, riders, shifts and messages into eight blocks, then into the Today queue and the Outbox">
        {[['Orders', 'tap to door, 7 days'], ['Stock and batches', 'sent, sold, written off'], ['Rider hours', 'asked vs logged in'], ['Shifts', 'rostered vs present'], ['Messages', 'customers, leads, 3PL']].map(([t, s], i) => box(10, 4 + i * 38, 170, t, s))}
        <path d="M185 100 H260" stroke="var(--ink-quaternary)" strokeWidth="2" markerEnd="url(#a)" />
        {box(265, 40, 250, 'Engine: 8 blocks', 'promise, riders, inventory, quality,')}
        <text x={275} y={113} fontSize="11.5" fill="var(--ink-tertiary)">pick floor, Mornings, launches, health</text>
        <path d="M520 100 H595" stroke="var(--ink-quaternary)" strokeWidth="2" markerEnd="url(#a)" />
        {box(600, 20, 290, 'Patterns', 'one cause at several ClubHouses')}
        {box(600, 80, 290, 'Today queue', 'strict tiers, top 12, 3 SLA slots')}
        {box(600, 140, 290, 'Outbox', 'digest, alerts, briefs, updates')}
        <defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink-quaternary)" /></marker></defs>
      </svg>
    </Card>
    <div className="grid g2">
      <Card title="Health score" sub="per ClubHouse, last 7 days">
        <table><thead><tr><th>Part</th><th className="n">Weight</th><th className="n">Good</th><th className="n">Bad</th></tr></thead><tbody>
          <tr><td>Under 30 min</td><td className="n">{H.promise.w}</td><td className="n">{pct(H.promise.good, 0)}</td><td className="n">{pct(H.promise.bad, 0)}</td></tr>
          <tr><td>Top 300 items in stock</td><td className="n">{H.availability.w}</td><td className="n">{pct(H.availability.good, 0)}</td><td className="n">{pct(H.availability.bad, 0)}</td></tr>
          <tr><td>Fresh written off</td><td className="n">{H.wastage.w}</td><td className="n">{pct(H.wastage.good, 0)}</td><td className="n">{pct(H.wastage.bad, 0)}</td></tr>
          <tr><td>Quality refunds per 100 orders</td><td className="n">{H.quality.w}</td><td className="n">{H.quality.good}</td><td className="n">{H.quality.bad}</td></tr>
          <tr><td>Orders picked right</td><td className="n">{H.picking.w}</td><td className="n">{pct(H.picking.good, 0)}</td><td className="n">{pct(H.picking.bad, 0)}</td></tr>
        </tbody></table>
        <p className="read">Each part = clamp((value − bad) ÷ (good − bad), 0, 1), times its weight. Green {C.bands.green}+, amber {C.bands.amber}+, red below. Under {C.minOrders} orders: not enough data. All good and bad lines are assumptions, editable in Settings.</p>
      </Card>
      <Card title="Today queue tiers">
        <ol style={{ margin: 0, paddingLeft: 18 }}>
          <li><b>One cause, several ClubHouses:</b> supplier batches, 3PL peaks, over-ordering rules, complaints at 3+ ClubHouses. Ranked by rupees.</li>
          <li><b>The promise:</b> rain spells and ClubHouses under {pct(H.promise.bad, 0)} in 30 minutes.</li>
          <li><b>Stock and SLA:</b> wastage over {pct(H.wastage.bad, 0)}, availability under {pct(H.availability.bad, 0)}, count accuracy under {pct(C.accuracyMin, 0)}, and up to 3 oldest issues past SLA.</li>
          <li><b>People and launches:</b> shifts under {pct(C.shiftFillMin, 0)} filled, launches past their stage limit.</li>
        </ol>
        <p className="read">A big rupee number in a small problem never jumps a tier.</p>
      </Card>
    </div>
    <Card title="Issue types" sub="single source: owner and SLA">
      <table><thead><tr><th>Type</th><th>Owner</th><th className="n">SLA</th></tr></thead><tbody>{Object.entries(TAXONOMY).map(([k, t]) => <tr key={k}><td>{t.label}</td><td>{t.owner}</td><td className="n">{t.slaH}h</td></tr>)}</tbody></table>
      <p className="read">Rules read English, Hinglish and Telugu-English keywords, first match wins. With ANTHROPIC_API_KEY set, an AI reads each message instead and the issue is marked AI with its confidence; rule-read issues say keyword rule and carry no confidence.</p>
    </Card>
    <Card title="What is sourced and what is assumed">
      <table><tbody>
        <tr><td>Under-30 promise, 3PLs, inventory health, quality grading, cold chain, launches</td><td>City Operations Head JD, Hyderabad, iimjobs, Nov-Dec 2026</td></tr>
        <tr><td>₹10 Cr write-offs on ₹53.9 Cr goods, FY26</td><td>Entrackr, Nov 2026</td></tr>
        <tr><td>21 Bengaluru + 3 Hyderabad ClubHouses; path to ~50, Hyderabad ~25 (timeline not pinned down)</td><td>Dealroom, StartupTalky, Jun 2026</td></tr>
        <tr><td>₹1,200 basket, 10 to 11 items</td><td>Founder, Jun 2026</td></tr>
        <tr><td>Last-mile riders from Shadowfax</td><td>Founder, Inc42, Sep 2025 (named partners here are fictional)</td></tr>
        <tr><td>Picker pay ₹17,000 to ₹25,000 a month</td><td>FirstClub job posts, Hafeezpet and Tellapur</td></tr>
        <tr><td>ClubHouse points</td><td>A third-party store tracker; 4 match FirstClub job-post localities. Unverified.</td></tr>
        <tr><td>Everything else: orders, stock, riders, prices, suppliers, people, contract terms, Mornings window</td><td>Assumption and fictional demo data</td></tr>
      </tbody></table>
    </Card>
  </>;
}
