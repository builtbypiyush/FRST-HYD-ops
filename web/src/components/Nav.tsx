'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Item = [href: string, label: string, count?: number | string];
export default function Nav({ items }: { items: Item[] }) {
  const p = usePathname();
  const cur = (h: string) => p === h || p.startsWith(h + '/');
  return <nav aria-label="Sections">{items.map(([h, l, c], i) => <Link key={h} href={h} prefetch={false} className={i === 8 ? 'gap' : undefined} aria-current={cur(h) ? 'page' : undefined}>{l}{c != null && c !== 0 ? <span className="cnt">{c}</span> : null}</Link>)}</nav>;
}
