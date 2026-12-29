import Link from 'next/link';
import { getDb } from '@/lib/store';
import { getEngine, rs } from '@/lib/selectors';
import { Card, PageHeader, Chip } from '@/components/ui';
import { TAXONOMY, type IssueType } from '@/lib/taxonomy';

export const dynamic = 'force-dynamic';
export default async function Patterns() {
  const v = getEngine(await getDb());
  const watching = v.msgClusters.filter(c => c.watching);
  const rec = (k: string) => v.db.flags.find(f => f.key === k);
  return <>
    <PageHeader eyebrow="Patterns" title={v.flags.length ? `${v.flags.length} problems are showing up in more than one ClubHouse.` : 'Nothing is crossing ClubHouses this week.'} sub="One cause showing up in several places: a supplier batch, a 3PL's evening shift, a replenishment rule, a rain spell, or the same complaint at three or more ClubHouses." />
    <Card title="Raised" sub={`${v.flags.length}`}>
      <ol className="q">{v.flags.map((f, i) => <li key={f.key}><span className="rk">{i + 1}</span>
        <div className="tt"><Chip tone={f.tier === 1 ? 'bad' : 'warn'}>{f.kind}</Chip> <Link href={`/patterns/${encodeURIComponent(f.key)}`} prefetch={false}>{f.title}</Link>
          <div className="meta">{f.chs.map(v.chName).join(', ')} · owner {f.owner}{rec(f.key)?.status === 'new' ? ' · new' : ''}</div></div>
        <div className="stake">{f.rs ? rs(f.rs) : `${f.chs.length} CH`}</div></li>)}</ol>
    </Card>
    <Card title="Watching" sub="same complaint at 2 or more ClubHouses, not yet 3 ClubHouses and 5 issues">
      {watching.length ? <table><tbody>{watching.map(c => <tr key={c.key}><td>{TAXONOMY[c.type as IssueType].label}</td><td>{c.chs.map(v.chName).join(', ')}</td><td className="n">{c.issues.length} open</td></tr>)}</tbody></table> : <p className="muted">Nothing at two ClubHouses right now.</p>}
    </Card>
  </>;
}
