import './globals.css';
import 'leaflet/dist/leaflet.css';
import type { Metadata } from 'next';
import Nav from '@/components/Nav';
import { getDb } from '@/lib/store';
import { getEngine, fmtDate } from '@/lib/selectors';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'FirstClub Hyderabad: ClubHouse ops engine', description: 'Daily operating cockpit for a City Operations Head: launches, ClubHouses, the 30-minute promise, riders, inventory, quality, pick floor and Mornings. Demo data.' };

export default async function Root({ children }: { children: React.ReactNode }) {
  const db = await getDb(); const v = getEngine(db);
  const stuck = v.launches.filter(l => l.stuck).length;
  const items: [string, string, (number | string)?][] = [
    ['/launches', 'Launches', stuck ? `${stuck} stuck` : undefined], ['/clubhouses', 'ClubHouses'], ['/promise', 'Promise'],
    ['/inventory', 'Inventory'], ['/riders', 'Riders'], ['/quality', 'Quality'], ['/pick-floor', 'Pick floor'], ['/mornings', 'Mornings'],
    ['/today', 'Today', v.queue.length], ['/patterns', 'Patterns', v.flags.length], ['/issues', 'Issues', v.open.length], ['/outbox', 'Outbox'], ['/how-it-works', 'How it works'],
  ];
  return <html lang="en"><body>
    <header className="top">
      <a className="brand" href="/launches">FirstClub Hyderabad <span>ops</span></a>
      <Nav items={items} />
      <a className="gear" href="/settings" aria-label="Settings">Settings</a>
    </header>
    <main className="main">{children}</main>
    <footer className="foot byline"><span>Built by <b>Piyush Verma</b></span>
      <a className="fbtn" href="https://github.com/builtbypiyush/FRST-HYD-ops" target="_blank" rel="noopener">Code on GitHub</a>
      <a className="fbtn" href="https://piyusshvermaa.notion.site/Piyush-Verma-3babd0d918c680c6973ffff9e4f9c1f3?pvs=32" target="_blank" rel="noopener">My portfolio</a></footer>
    {db.meta.isDemo ? <footer className="foot">Demo data up to {fmtDate(db.meta.seed_as_of)}. ClubHouse points from a public store tracker; every number, person, partner and supplier here is made up. Not FirstClub data, not affiliated.</footer> : null}
  </body></html>;
}
