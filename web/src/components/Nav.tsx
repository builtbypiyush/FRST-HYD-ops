'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Item = [href: string, label: string, count?: number | string];
export default function Nav({ groups }: { groups: [string, Item[]][] }) {
  const p = usePathname();
  const cur = (h: string) => (h === '/' ? p === '/' : p === h || p.startsWith(h + '/'));
  return <nav aria-label="Sections">{groups.map(([g, items]) => <div key={g} style={{ display: 'contents' }}>
    <div className="grp">{g}</div>
    {items.map(([h, l, c]) => <Link key={h} href={h} prefetch={false} aria-current={cur(h) ? 'page' : undefined}>{l}{c != null && c !== 0 ? <span className="cnt">{c}</span> : null}</Link>)}
  </div>)}</nav>;
}
