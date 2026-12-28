import { getDb } from '@/lib/store';
import { getEngine, pct } from '@/lib/selectors';
import { Card, PageHeader, Hours, Explain } from '@/components/ui';
import { inWin } from '@/lib/data';

export const dynamic = 'force-dynamic';
export default async function PickFloor() {
  const v = getEngine(await getDb()), C = v.C;
  // pickers needed by hour = orders × lines ÷ lines a picker does in an hour at this week's rate ÷ 0.85 target busy
  const need = (h: (typeof v.ch)[number]) => { const lph = h.pickfloor.linesPerHour || 1, lines = h.pickfloor.lines / Math.max(1, h.pickfloor.orders);
    return h.promise.byHour.map(r => ({ h: r.h, v: Math.ceil(r.n / C.windowDays * lines / lph / 0.85), tip: '' })).map(r => ({ ...r, tip: `${String(r.h).padStart(2, '0')}:00 needs ${r.v} pickers` })); };
  return <>
    <PageHeader eyebrow="B5 · Pick floor" title="Pickers, accuracy and shifts" sub="Pickers here earn ₹17,000 to ₹25,000 a month (FirstClub job posts, Hafeezpet and Tellapur). Absence shows up first as rider wait, because orders leave late." />
    <Card title="By ClubHouse" sub="last 7 days">
      <div className="tw"><table><thead><tr><th>ClubHouse</th><th className="n">Lines per picker-hour<Explain title="Productivity" formula="Σ lines picked ÷ Σ picker hours on the floor (present × shift hours × 0.92)" /></th><th className="n">Orders picked right</th><th className="n">Substitutions /100</th><th className="n">Shifts filled</th><th className="n">Overtime h</th><th className="n">Avg pick time</th></tr></thead>
        <tbody>{v.ch.map(h => <tr key={h.id}><td>{h.name}</td><td className="n">{h.pickfloor.linesPerHour}</td><td className="n">{pct(h.pickfloor.ordersRight)}</td><td className="n">{h.pickfloor.subsPer100?.toFixed(1)}</td>
          <td className={`n ${h.pickfloor.shiftFill != null && h.pickfloor.shiftFill < C.shiftFillMin ? 'tx-bad' : ''}`}>{pct(h.pickfloor.shiftFill)}</td><td className="n">{h.pickfloor.overtime}</td><td className="n">{h.promise.parts?.pick}m</td></tr>)}</tbody></table></div>
    </Card>
    <div className="grid g2">{v.ch.slice(0, 4).map(h => <Card key={h.id} title={`${h.name}: pickers needed by hour`} sub="at this week's rate, 85% busy">
      <Hours label={`${h.name} pickers needed by hour`} max={Math.max(...need(h).map(r => r.v))} rows={need(h)} /></Card>)}</div>
    <Card title="Shift roster gaps" sub="last 7 days">
      <div className="tw"><table><thead><tr><th>ClubHouse</th><th>Shift</th><th className="n">Rostered</th><th className="n">Present</th><th className="n">Filled</th></tr></thead>
        <tbody>{v.ch.flatMap(h => ['S1', 'S2', 'S3'].map(sid => { const ps = (v.D.shiftsBy.get(h.id) || []).filter(p => p.shift === sid && inWin(p.date, v.win));
          const r = ps.reduce((a, p) => a + p.rostered, 0), p_ = ps.reduce((a, p) => a + p.present, 0);
          return <tr key={h.id + sid}><td>{h.name}</td><td>{{ S1: '06 to 14', S2: '14 to 22', S3: '18 to 24' }[sid]}</td><td className="n">{r}</td><td className="n">{p_}</td><td className={`n ${p_ / r < C.shiftFillMin ? 'tx-bad' : ''}`}>{pct(p_ / r, 0)}</td></tr>; }))}</tbody></table></div>
    </Card>
  </>;
}
