import './globals.css';
import 'leaflet/dist/leaflet.css';
import type { Metadata } from 'next';
import Nav from '@/components/Nav';
import { getDb } from '@/lib/store';
import { getEngine, fmtDate } from '@/lib/selectors';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'FirstClub Hyderabad: ClubHouse ops engine', description: 'Daily operating cockpit for a City Operations Head: promise, riders, inventory, quality, pick floor, Mornings and launches. Demo data.' };

export default async function Root({ children }: { children: React.ReactNode }) {
  const db = await getDb(); const v = getEngine(db);
  const groups: [string, [string, string, (number | string)?][]][] = [
    ['RUN THE DAY', [['/', 'Today', v.queue.length], ['/patterns', 'Patterns', v.flags.length], ['/issues', 'Issues', v.open.length], ['/outbox', 'Outbox']]],
    ['CLUBHOUSES', [['/clubhouses', 'ClubHouses', db.clubhouses.length], ['/promise', 'Promise'], ['/riders', 'Riders and 3PL'], ['/inventory', 'Inventory'], ['/quality', 'Quality'], ['/pick-floor', 'Pick floor'], ['/mornings', 'Mornings']]],
    ['GROW', [['/launches', 'Launches', db.launches.length]]],
    ['ABOUT', [['/how-it-works', 'How it works'], ['/settings', 'Settings']]],
  ];
  return <html lang="en"><body>
    <div className="shell">
      <aside className="side">
        <div className="brand">FIRSTCLUB · HYDERABAD<b>ClubHouse ops</b></div>
        <Nav groups={groups} />
        {db.meta.isDemo ? <div className="demo"><b>Demo data.</b> Fictional numbers, people and suppliers, up to {fmtDate(db.meta.seed_as_of)}. ClubHouse points from a public store tracker. Not FirstClub data, not affiliated.</div> : null}
      </aside>
      <main className="main">{children}</main>
    </div>
  </body></html>;
}
