import { getDb } from '@/lib/store';
import { getEngine, pct } from '@/lib/selectors';
import { Card, PageHeader, Hours, Explain } from '@/components/ui';
import { inWin } from '@/lib/data';

export const dynamic = 'force-dynamic';
export default async function PickFloor() {
  const v = getEngine(await getDb()), C = v.C;
  // pickers needed by hour = lines in that hour ÷ a standard pick rate (assumption, Settings); present = pickers on shifts covering that hour, average day
  const SH: Record<string, [number, number]> = { S1: [6, 14], S2: [14, 22], S3: [18, 24] };
  const need = (h: (typeof v.ch)[number]) => { const lph = C.pickRateStd, lines = h.pickfloor.lines / Math.max(1, h.pickfloor.orders);
    const ps = (v.D.shiftsBy.get(h.id) || []).filter(p => inWin(p.date, v.win));
    return h.promise.byHour.map(r => { const n = Math.ceil(r.n / C.windowDays * lines / lph);
      const pr = ps.filter(p => SH[p.shift][0] <= r.h && r.h < SH[p.shift][1]).reduce((a, p) => a + p.present, 0) / C.windowDays;
      return { h: r.h, v: n, present: pr, tone: (pr < n ? 'bad' : 'none') as 'bad' | 'none', tip: `${String(r.h).padStart(2, '0')}:00 needs ${n} pickers, ${pr.toFixed(1)} present on average` }; }); };
  const gaps = v.ch.map(h => ({ h, rows: need(h) })).map(x => ({ ...x, short: x.rows.filter(r => r.present < r.v).length })).sort((a, b) => b.short - a.short || (a.h.pickfloor.shiftFill || 1) - (b.h.pickfloor.shiftFill || 1)).slice(0, 4);
  return <>
    <PageHeader eyebrow="Pick floor · last 7 days" title={gaps[0]?.short ? `${gaps[0].h.name} is short of pickers in ${gaps[0].short} hours of the day, with shifts ${pct(gaps[0].h.pickfloor.shiftFill, 0)} filled.` : 'Every ClubHouse has enough pickers in every hour.'} sub="Pickers here earn ₹17,000 to ₹25,000 a month (FirstClub job posts, Hafeezpet and Tellapur). Absence shows up first as rider wait, because orders leave late." />
    <Card title="By ClubHouse" sub="last 7 days">
      <div className="tw"><table><thead><tr><th>ClubHouse</th><th className="n">Lines per picker-hour<Explain title="Productivity" formula="Σ lines picked ÷ Σ picker hours on the floor (present × shift hours × 0.92)" /></th><th className="n">Orders picked right</th><th className="n">Substitutions /100</th><th className="n">Shifts filled</th><th className="n">Overtime h</th><th className="n">Avg pick time</th></tr></thead>
        <tbody>{v.ch.map(h => <tr key={h.id}><td>{h.name}</td><td className="n">{h.pickfloor.linesPerHour}</td><td className="n">{pct(h.pickfloor.ordersRight)}</td><td className="n">{h.pickfloor.subsPer100?.toFixed(1)}</td>
          <td className={`n ${h.pickfloor.shiftFill != null && h.pickfloor.shiftFill < C.shiftFillMin ? 'tx-bad' : ''}`}>{pct(h.pickfloor.shiftFill)}</td><td className="n">{h.pickfloor.overtime}</td><td className="n">{h.promise.parts?.pick}m</td></tr>)}</tbody></table></div>
    </Card>
    <div className="grid g2">{gaps.map(({ h, rows, short }) => <Card key={h.id} title={`${h.name}: pickers needed by hour`} sub={short ? `${short} hours short of pickers` : 'enough pickers in every hour'}>
      <Hours label={`${h.name} pickers needed by hour`} max={Math.max(...rows.map(r => Math.max(r.v, r.present)))} fmt={n => String(Math.round(n))} values rows={rows} />
      <p className="read" style={{ fontSize: 13 }}>Bar = pickers needed at a standard {C.pickRateStd} lines a picker-hour (assumption). Red = fewer present than needed on an average day. Shifts filled {pct(h.pickfloor.shiftFill, 0)}.</p></Card>)}</div>
    <Card title="Shift roster gaps" sub="last 7 days">
      <div className="tw"><table><thead><tr><th>ClubHouse</th><th>Shift</th><th className="n">Rostered</th><th className="n">Present</th><th className="n">Filled</th></tr></thead>
        <tbody>{v.ch.flatMap(h => ['S1', 'S2', 'S3'].map(sid => { const ps = (v.D.shiftsBy.get(h.id) || []).filter(p => p.shift === sid && inWin(p.date, v.win));
          const r = ps.reduce((a, p) => a + p.rostered, 0), p_ = ps.reduce((a, p) => a + p.present, 0);
          return <tr key={h.id + sid}><td>{h.name}</td><td>{{ S1: '06 to 14', S2: '14 to 22', S3: '18 to 24' }[sid]}</td><td className="n">{r}</td><td className="n">{p_}</td><td className={`n ${p_ / r < C.shiftFillMin ? 'tx-bad' : ''}`}>{pct(p_ / r, 0)}</td></tr>; }))}</tbody></table></div>
    </Card>
  </>;
}
