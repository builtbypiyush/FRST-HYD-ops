import { getDb } from '@/lib/store';
import { getEngine, stageLabel, fmtDate, launchPoints, mapPoints } from '@/lib/selectors';
import { Card, PageHeader, Chip } from '@/components/ui';
import { LaunchMove } from '@/components/Launch';
import MapView from '@/components/MapView';

export const dynamic = 'force-dynamic';
export default async function Launches() {
  const v = getEngine(await getDb()), C = v.C;
  return <>
    <PageHeader eyebrow="B7 · Launches" title="New ClubHouses, site to ramp" sub="In June 2026 StartupTalky reported 24 ClubHouses (3 in Hyderabad), 10 to 15 more planned for Bengaluru and a path to about 50, with about 25 estimated for Hyderabad. It does not pin the timeline down. Either way, launches become a weekly job. Each stage has a day limit; soft launch has a gate." />
    {v.launches.map(l => { const i = C.launchStages.findIndex(s => s.id === l.stage);
      return <Card key={l.id} id={l.id} title={`${l.name}`} sub={`${stageLabel(C, l.stage)} · ${l.days} of ${l.limit} days`}>
        <div className="stages">{C.launchStages.map((s, j) => <div key={s.id} className={j < i ? 'done' : j === i ? `cur ${l.stuck ? 'late' : ''}` : ''}>{s.label}<br /><span className="num">{s.days}d</span></div>)}</div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row">{l.stuck ? <Chip tone="bad">{l.over} days over</Chip> : <Chip tone="good">on time</Chip>}
            <span className="muted" style={{ fontSize: 13 }}>Entered {fmtDate(l.entered)}</span></div>
          <LaunchMove id={l.id} />
        </div>
        <p className="read"><b>Soft-launch gate:</b> {Object.entries(l.gate).map(([k, ok]) => `${{ licences: 'licences in hand', cold_room: 'cold room tested', top_sku: 'top 300 items on shelf', roster: `roster ${C.launchGate.rosterPct * 100}%+`, riders: '3PL riders confirmed for peak' }[k]} ${ok ? 'yes' : 'no'}`).join(' · ')}</p>
      </Card>; })}
    <Card title="Where they sit"><MapView height={340} points={mapPoints(v)} launches={launchPoints(v)} /></Card>
  </>;
}
