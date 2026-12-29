import Link from 'next/link';
import { getDb } from '@/lib/store';
import { getEngine, rs, pct, fmtDate } from '@/lib/selectors';
import { Tile, Card, PageHeader, Explain, BandChip, Chip, toneOf } from '@/components/ui';
import { PostButton } from '@/components/Actions';

export const dynamic = 'force-dynamic';
export default async function Today() {
  const v = getEngine(await getDb()), c = v.city, C = v.C;
  return <>
    <PageHeader eyebrow={`Today · data to ${fmtDate(v.asOf)}`} title={v.queue.length ? `${v.queue.length} things need you today, starting with ${v.queue[0].title.replace(/: /, ', ')}.` : 'Nothing needs you today.'}
      sub="Ranked in strict tiers: anything hitting several ClubHouses at once comes first, then the promise, then stock and wastage, then people and launches."
      right={<PostButton url="/api/digest" primary done="Digest written to the Outbox">Send 06:30 digest</PostButton>} />
    <div className="grid g4" style={{ marginBottom: 16 }}>
      <Tile label="Orders a day" value={c.ordersPerDay.toLocaleString('en-IN')} sub={`${v.ch.length} ClubHouses, ${c.orders7.toLocaleString('en-IN')} in ${C.windowDays} days`} />
      <Tile label="Under 30 min" value={pct(c.on30)} tone={toneOf('higher', c.on30, C.on30Tone.good, C.on30Tone.bad)} sub="The promise on the app"
        explain={<Explain title="Share under 30 minutes" formula={`orders delivered in 30 min or less ÷ all orders\n= weighted by orders across ClubHouses`}>From tap to door: pick, QC and pack, rider wait, ride, gate and door.</Explain>} />
      <Tile label="Fresh thrown away" value={pct(c.writeOffPct)} tone={toneOf('lower', c.writeOffPct, C.health.wastage.good, C.health.wastage.bad)} sub={`${rs(c.writtenOff)} written off this week, plus ${rs(c.refunds)} refunded`}
        explain={<Explain title="Write-off share" formula={`fresh stock written off at opening QC, midday sweep, closing QC and floor damage, at cost\n÷ fresh stock that passed inbound QC, at cost\n\nRefunds are at price and shown apart; door rejects go back to the supplier`}>FirstClub wrote off ₹10 Cr of goods in FY26 against ₹53.9 Cr of materials (Entrackr, Nov 2026): about 18.6% by our calculation. Cost = {C.costRatio * 100}% of selling price (assumption).</Explain>} />
      <Tile label="Issues open" value={c.openIssues} tone={c.breached ? 'bad' : 'good'} sub={`${c.breached} past SLA · +${rs(c.penalty)} to claim from 3PLs`} />
    </div>
    <Card title="Queue" sub={`${v.queue.length} items`}>
      <ol className="q">{v.queue.map((q, i) => <li key={q.key}>
        <span className="rk">{i + 1}</span>
        <div className="tt"><Link href={q.href} prefetch={false}>{q.title}</Link>
          <div className="meta">{'sla' in q && q.sla ? 'Kept slot: most overdue issue' : `Tier ${q.tier}: ${['', 'hits several ClubHouses', 'the promise', 'stock and wastage', 'people and launches'][q.tier]}`}</div>
          {q.why.length ? <details><summary>Why ranked here</summary><ul>{q.why.map((w, j) => <li key={j}>{w}</li>)}</ul></details> : null}</div>
        <div className="stake">{q.stake}</div>
      </li>)}</ol>
    </Card>
    <Card title="ClubHouses" sub="7-day health">
      <div className="tw"><table><thead><tr><th>ClubHouse</th><th>Health</th><th className="n">Orders a day</th><th className="n">Under 30</th><th className="n">In stock</th><th className="n">Wastage</th><th className="n">Refunds /100</th><th className="n">Picked right</th></tr></thead>
        <tbody>{v.ch.map(h => <tr key={h.id}><td><Link href={`/clubhouses/${h.id}`} prefetch={false}>{h.name}</Link> <span className="muted">{h.status === 'ramping' ? 'below target' : ''}</span></td>
          <td><BandChip band={h.health.band} score={h.health.score} /></td><td className="n">{h.ordersPerDay}</td>
          <td className={`n tx-${toneOf('higher', h.promise.on30, C.on30Tone.good, C.on30Tone.bad)}`}>{pct(h.promise.on30)}</td>
          <td className="n">{pct(h.inventory.availability)}</td><td className={`n tx-${toneOf('lower', h.inventory.writeOffPct, C.health.wastage.good, C.health.wastage.bad)}`}>{pct(h.inventory.writeOffPct)}</td>
          <td className="n">{h.quality.refundsPer100?.toFixed(2) ?? '—'}</td><td className="n">{pct(h.pickfloor.ordersRight)}</td></tr>)}</tbody></table></div>
      <p className="read">Health = 30 promise + 20 in stock + 20 wastage + 15 quality refunds + 15 picked right. <Link href="/how-it-works">How it works</Link></p>
    </Card>
    {v.flags.length === 0 ? <Chip tone="good">No cross-ClubHouse problems this week</Chip> : null}
  </>;
}
