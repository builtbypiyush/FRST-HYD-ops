import Link from 'next/link';
import { getDb } from '@/lib/store';
import { getEngine, fmtDate } from '@/lib/selectors';
import { Card, PageHeader, Chip } from '@/components/ui';
import { ResolveIssue, NewMessage, PostButton } from '@/components/Actions';
import { TAXONOMY, type IssueType } from '@/lib/taxonomy';

export const dynamic = 'force-dynamic';
export default async function Issues({ searchParams }: { searchParams: Promise<{ ch?: string; status?: string; type?: string; id?: string }> }) {
  const sp = await searchParams; const v = getEngine(await getDb());
  const status = sp.status === 'resolved' ? 'resolved' : sp.status === 'all' ? 'all' : 'open';
  let list = v.issues.filter(i => (status === 'all' || i.status === status) && (!sp.ch || i.ch === sp.ch) && (!sp.type || i.type === sp.type) && (!sp.id || i.id === sp.id));
  list = list.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const q = (o: Record<string, string | undefined>) => '/issues?' + new URLSearchParams(Object.entries({ ch: sp.ch, status: sp.status, type: sp.type, ...o }).filter(([, x]) => x) as [string, string][]).toString();
  return <>
    <PageHeader eyebrow="Issue radar" title={`${v.open.length} open, ${v.breached.length} past SLA`} sub="Messages from customers, shift leads and 3PL hubs become typed issues with an owner and an SLA. Keyword rules work with no AI key; with one, an AI reads them and the issue says so." />
    <Card title="Read a new message">
      <NewMessage clubhouses={v.db.clubhouses} />
    </Card>
    <Card title="Issues" sub={`${list.length} shown`}>
      <div className="row" style={{ marginBottom: 10 }}>
        <div className="seg">{['open', 'resolved', 'all'].map(s => <Link key={s} href={q({ status: s === 'open' ? undefined : s, id: undefined })} prefetch={false} aria-current={status === s ? 'true' : undefined}>{s}</Link>)}</div>
        <div className="seg">{[['', 'All'], ...v.db.clubhouses.map(c => [c.id, c.name])].map(([id, n]) => <Link key={id} href={q({ ch: id || undefined, id: undefined })} prefetch={false} aria-current={(sp.ch || '') === id ? 'true' : undefined}>{n}</Link>)}</div>
        <a className="btn" href="/api/export/issues">Export CSV</a>
      </div>
      <div className="tw"><table><thead><tr><th>Issue</th><th>Type and owner</th><th>ClubHouse</th><th>Message</th><th className="n">Open</th><th></th></tr></thead>
        <tbody>{list.slice(0, 80).map(i => { const h = v.hoursOpen(i), over = i.status === 'open' && h > i.slaH, t = TAXONOMY[i.type as IssueType];
          return <tr key={i.id}><td className="num">{i.id}<div className="muted" style={{ fontSize: 12 }}>{fmtDate(i.createdAt.slice(0, 10))} {i.createdAt.slice(11)}</div></td>
            <td><Link href={q({ type: i.type, id: undefined })} prefetch={false}>{t.label}</Link><div className="muted" style={{ fontSize: 12 }}>{i.owner} · SLA {i.slaH}h · {i.source === 'ai' ? `AI ${i.confidence != null ? Math.round(i.confidence * 100) + '%' : ''}` : 'keyword rule'}</div></td>
            <td>{v.chName(i.ch)}</td><td>{i.summary}{i.note ? <div className="muted" style={{ fontSize: 12 }}>Done: {i.note}</div> : null}</td>
            <td className="n">{i.status === 'open' ? <Chip tone={over ? 'bad' : h > i.slaH * 0.7 ? 'warn' : 'good'}>{Math.round(h)}h</Chip> : <Chip plain>closed</Chip>}</td>
            <td>{i.status === 'open' ? <ResolveIssue id={i.id} /> : <PostButton url={`/api/issues/${i.id}`} body={{ action: 'reopen' }}>Reopen</PostButton>}</td></tr>; })}</tbody></table></div>
      {list.length > 80 ? <p className="muted">Showing 80 of {list.length}. Filter by ClubHouse or type.</p> : null}
    </Card>
  </>;
}
