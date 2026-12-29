import { getDb } from '@/lib/store';
import { getEngine, pct } from '@/lib/selectors';
import { Card, PageHeader } from '@/components/ui';
import { TAXONOMY } from '@/lib/taxonomy';

export const dynamic = 'force-dynamic';
export default async function How() {
  const v = getEngine(await getDb()), C = v.C, H = C.health;
  const box = (x: number, y: number, w: number, t: string, s: string) => <g key={t}><rect x={x} y={y} width={w} height={54} rx={8} fill="var(--surface-card)" stroke="var(--border-moderate)" /><text x={x + 10} y={y + 22} fontSize="13" fontWeight="600" fill="var(--ink-primary)">{t}</text><text x={x + 10} y={y + 40} fontSize="11.5" fill="var(--ink-tertiary)">{s}</text></g>;
  return <>
    <PageHeader eyebrow="How it works" title="What it reads, and how it decides" sub="Piyush Verma built this for the City Operations Head, Hyderabad role FirstClub posted in Nov-Dec 2026. Every number on every page traces to a formula on this page." />
    <Card title="Flow">
      <div className="flow">
        <div>{[['Orders', 'tap to door, 7 days'], ['Stock and batches', 'sent, sold, written off'], ['Rider hours', 'asked for vs logged in'], ['Shifts', 'rostered vs present'], ['Messages', 'customers, shift leads, 3PLs']].map(([t, x]) => <div key={t} className="fb"><b>{t}</b><span>{x}</span></div>)}</div>
        <i aria-hidden>→</i>
        <div><div className="fb big"><b>Engine</b><span>launches, promise, riders, inventory, quality, pick floor, Mornings, health. Pure maths, matched against a Python copy.</span></div></div>
        <i aria-hidden>→</i>
        <div>{[['Patterns', 'one cause at 3+ ClubHouses; one item over-sent at 2+'], ['Today', 'strict tiers, top 12, 3 overdue slots'], ['Outbox', 'digest, alerts, briefs, customer updates']].map(([t, x]) => <div key={t} className="fb"><b>{t}</b><span>{x}</span></div>)}</div>
      </div>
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
          <li><b>One cause at 3 or more ClubHouses:</b> food safety first (cold rooms, then a bad supplier batch), then riders (a 3PL's evening). Order inside the tier is by kind, not rupees, because food safety comes before money.</li>
          <li><b>The promise:</b> rain spells where a ClubHouse fell under {pct(C.rainBreachOn30, 0)} over the whole spell, and ClubHouses under {pct(H.promise.bad, 0)} for the week.</li>
          <li><b>Stock and SLA:</b> wastage over {pct(H.wastage.bad, 0)}, availability under {pct(H.availability.bad, 0)}, count accuracy under {pct(C.accuracyMin, 0)}, one item over-sent at 2+ ClubHouses, and up to 3 issues furthest past their SLA.</li>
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
