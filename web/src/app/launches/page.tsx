import Link from 'next/link';
import { getDb } from '@/lib/store';
import { getEngine, stageLabel, fmtDate, launchPoints, mapPoints, pct } from '@/lib/selectors';
import { LaunchMove } from '@/components/Launch';
import MapView from '@/components/MapView';
import { Atlas, Item, KV } from '@/components/Atlas';

export const dynamic = 'force-dynamic';
export default async function Launches({ searchParams }: { searchParams: Promise<{ l?: string }> }) {
  const { l: sel } = await searchParams;
  const v = getEngine(await getDb()), C = v.C, G = C.launchGate;
  const GATE: Record<string, string> = { licences: 'FSSAI and trade licences in hand', cold_room: 'Cold room tested', top_sku: `Top 300 items on shelf (need ${pct(G.topSkuPct, 0)})`, roster: `Roster at ${pct(G.rosterPct, 0)} or more`, riders: '3PL riders confirmed for peak' };
  const L = v.launches.map(l => ({ ...l, i: C.launchStages.findIndex(s => s.id === l.stage), fails: Object.entries(l.gate).filter(([, ok]) => !ok).map(([k]) => k) }));
  const stuck = L.filter(l => l.stuck), first = sel || stuck[0]?.id || L[0]?.id;
  // the headline is what a city head would say in standup
  const line = (l: (typeof L)[number]) => l.stuck ? `${l.name} is ${l.over} days over at the ${stageLabel(C, l.stage)} stage`
    : l.fails.includes('top_sku') && l.i >= C.launchStages.findIndex(s => s.id === 'stock_in') ? `${l.name} can't soft-launch yet: ${pct(l.gate && (v.db.launches.find(x => x.id === l.id)!.gate.top_sku_pct), 0)} of top items on shelf`
    : `${l.name} is on time at the ${stageLabel(C, l.stage)} stage`;
  const head = L.length ? `${line(stuck[0] || L[0])}.` : 'No launches in progress.';
  return <Atlas map={<MapView points={mapPoints(v)} launches={launchPoints(v)} legend="Solid markers: live ClubHouses, coloured by health. Dashed: launches. Tap one to open it in the list." />}>
    <h1>{head}</h1>
    <p className="lede">{L.length} ClubHouses in launch, {v.ch.length} live. Each stage has a day limit, and nothing soft-launches until the gate is green. FirstClub has talked about a path to roughly 50 ClubHouses (StartupTalky, Jun 2026), so this list turns into a weekly job.</p>
    <div className="by pin"><b>Piyush Verma built this</b> for your Hyderabad City Operations Head role. At Zomato Hyperpure I launched Mysore from zero and cut last-mile cost 30% in thin areas; at Amazon Fresh I ran Greater Noida and Ghaziabad with a team of 45. I'd like to run this one for real. 20 minutes this week? <a href="https://github.com/builtbypiyush/FRST-HYD-ops">See the code</a></div>
    {L.map(l => <Item key={l.id} id={l.id} code={l.id} open={l.id === first} dot={l.stuck ? 'bad' : l.fails.length && l.i >= 4 ? 'warn' : 'none'}
      title={l.name} sub={`${stageLabel(C, l.stage)} · day ${l.days} of ${l.limit}`} k={l.stuck ? <span className="tx-bad">{l.over}d over</span> : 'on time'}>
      <p className="why">{line(l)}.{l.fails.length ? ` ${l.fails.length} of 5 gate checks not met.` : ' Gate is green.'}</p>
      <ol className="steps">{C.launchStages.map((s, j) => <li key={s.id} className={j < l.i ? 'done' : j === l.i ? `cur ${l.stuck ? 'late' : ''}` : ''}>{s.label}<span>{s.days}d</span></li>)}</ol>
      <div className="side-h">Soft-launch gate</div>
      <ul className="gate">{Object.entries(l.gate).map(([k, ok]) => <li key={k} className={ok ? 'ok' : 'no'}>{GATE[k]}</li>)}</ul>
      <KV rows={[['Stage entered', fmtDate(l.entered)], ['Days in stage', `${l.days} of ${l.limit}`]]} />
      <LaunchMove id={l.id} />
    </Item>)}
    <div className="side-h">Live ClubHouses</div>
    <p className="read" style={{ fontSize: 13.5 }}>{v.ch.map(c => c.name).join(', ')}. <Link className="more" href="/clubhouses" prefetch={false}>Open ClubHouses</Link></p>
  </Atlas>;
}
