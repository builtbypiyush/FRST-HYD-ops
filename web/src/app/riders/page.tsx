import { getDb } from '@/lib/store';
import { getEngine, pct, rs, hh } from '@/lib/selectors';
import { Card, PageHeader, Tile, Explain, Hours } from '@/components/ui';
import { inWin } from '@/lib/data';

export const dynamic = 'force-dynamic';
export default async function Riders() {
  const v = getEngine(await getDb()), C = v.C;
  const byHour = (pid: string) => { const out: { h: number; v: number | null; tip: string }[] = [];
    for (let h = v.db.meta.open; h < v.db.meta.close; h++) { const rs_ = v.D.riderHours.filter(r => r.partner === pid && r.hour === h && inWin(r.date, v.win));
      const q = rs_.reduce((a, r) => a + r.requested, 0), l = rs_.reduce((a, r) => a + r.logged, 0); out.push({ h, v: q ? 1 - l / q : null, tip: `${hh(h)}: ${pct(q ? 1 - l / q : null, 0)} no-show` }); } return out; };
  return <>
    <PageHeader eyebrow="Riders and 3PL · last 7 days" title={(() => { const bad = [...v.riders].sort((a, b) => b.penalty - a.penalty)[0], good = v.riders.find(r => r !== bad); return bad?.penalty ? `${bad.name} is ${bad.ridersShort} ${bad.ridersShort === 1 ? 'rider' : 'riders'} short this week: +${rs(bad.penalty)} to claim.${good && !good.penalty ? ` ${good.name} is above contract.` : ''}` : 'Both partners are above contract this week.'; })()} sub="Two fictional 3PL partners. Where a partner logs in fewer than the contract share of riders it was asked for at a ClubHouse over the week, the gap becomes money to claim at the weekly review." />
    <div className="grid g2" style={{ marginBottom: 16 }}>{v.riders.map(r => <Tile key={r.partner} label={r.name} value={`${pct(r.noShow)} no-show`} tone={v.flags.some(f => f.key.startsWith(`3pl:${r.partner}:`)) || (r.peakNoShow != null && r.peakNoShow >= C.noShowFlag) ? 'bad' : r.peakNoShow != null && r.peakNoShow >= 0.1 ? 'warn' : 'good'}
      sub={`Evening peak ${pct(r.peakNoShow)} no-show · week fill ${pct(r.requested ? r.logged / r.requested : null)} · ${r.ridersShort ? `${r.ridersShort} riders short × ${rs(C.penaltyPerRider)} = +${rs(r.penalty)} to claim` : 'above contract, nothing to claim'} · rider cost ₹${r.costPerOrder} an order`}
      explain={<Explain title="Penalty" formula={`for each ClubHouse, over the last ${C.windowDays} days:\n  fill = riders logged in ÷ riders requested\n  if fill < ${C.slaFill * 100}%: riders short = ceil(requested × ${C.slaFill} − logged)\nto claim = Σ riders short × ₹${C.penaltyPerRider}`}>Contract terms are assumptions, editable in Settings. Rider cost an order = rider-hours × ₹{C.riderHourCost} ÷ orders delivered.</Explain>} />)}</div>
    <Card title="No-show by hour" sub="share of requested riders who did not log in">
      {v.riders.map(r => <div key={r.partner} style={{ marginBottom: 12 }}><b style={{ fontSize: 14 }}>{r.name}</b><Hours label={`${r.name} no-show by hour`} max={0.3} fmt={n => `${Math.round(n * 100)}%`} target={C.noShowFlag} targetLabel={`flag ${Math.round(C.noShowFlag * 100)}%`} rows={byHour(r.partner).map(x => ({ ...x, tone: x.v != null && x.v >= C.noShowFlag ? 'bad' : 'none' }))} /></div>)}
    </Card>
    <Card title="By ClubHouse">
      <div className="tw"><table><thead><tr><th>ClubHouse</th><th>Partner</th><th className="n">Requested</th><th className="n">Logged in</th><th className="n">No-show</th><th className="n">Peak no-show</th><th className="n">Week fill</th><th className="n">Median pickup wait</th><th className="n">To claim</th></tr></thead>
        <tbody>{v.ch.flatMap(h => h.riders.map(r => <tr key={h.id + r.partner}><td>{h.name}</td><td>{r.name}</td><td className="n">{r.requested}</td><td className="n">{r.logged}</td><td className="n">{pct(r.noShow)}</td>
          <td className={`n ${r.peakNoShow != null && r.peakNoShow >= C.noShowFlag ? 'tx-bad' : ''}`}>{pct(r.peakNoShow)}</td><td className={`n ${r.requested && r.logged / r.requested < C.slaFill ? 'tx-bad' : ''}`}>{pct(r.requested ? r.logged / r.requested : null)}</td><td className="n">{r.waitMed}m</td><td className="n">{r.penalty ? `${r.ridersShort} × ${rs(C.penaltyPerRider)} = ${rs(r.penalty)}` : '-'}</td></tr>))}</tbody></table></div>
    </Card>
  </>;
}
