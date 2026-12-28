import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/lib/store';
import { getEngine, rs } from '@/lib/selectors';
import { flagBrief } from '@/lib/outbox';
import { Card, PageHeader, Chip } from '@/components/ui';
import { PostButton } from '@/components/Actions';

export const dynamic = 'force-dynamic';
export default async function Pattern({ params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key); const db = await getDb(); const v = getEngine(db);
  const f = v.flags.find(x => x.key === key); if (!f) notFound();
  const brief = flagBrief(db, key)!;
  const ev = v.issues.filter(i => f.evidence.includes(i.id));
  return <>
    <PageHeader eyebrow={`Pattern · ${f.kind} · owner ${f.owner}`} title={f.title} sub={<>{f.chs.map(c => <Chip key={c} tone="bad">{v.chName(c)}</Chip>)} {f.rs ? <b className="num" style={{ marginLeft: 6 }}>{f.rsKind === 'recover' ? `+${rs(f.rs)} to claim` : `${rs(f.rs)} lost`}</b> : null}</>} />
    <div className="grid g2">
      <Card title="Why it was raised"><ul style={{ margin: 0, paddingLeft: 18 }}>{f.why.map((w, i) => <li key={i}>{w}</li>)}</ul></Card>
      <Card title="Evidence" sub={`${f.evidence.length}`}>
        {ev.length ? <table><tbody>{ev.map(i => <tr key={i.id}><td className="num muted">{i.id}</td><td>{v.chName(i.ch)}</td><td>{i.summary}</td></tr>)}</tbody></table> : null}
        {f.evidence.filter(e => e.startsWith('LT')).length ? <p className="read">Rejected batches: <span className="num">{f.evidence.filter(e => e.startsWith('LT')).join(', ')}</span></p> : null}
        {!f.evidence.length ? <p className="muted">From the engine's data only.</p> : null}
      </Card>
    </div>
    <Card title="Brief" sub={`${brief.channel} to ${brief.to}`}>
      <pre className="msg">{brief.body}</pre>
      <div className="row" style={{ marginTop: 10 }}><PostButton url={`/api/flags/${encodeURIComponent(key)}`} primary>Send brief</PostButton><Link href="/outbox" className="btn">Outbox</Link></div>
      <p className="read">Template draft. With no channel keys set it lands in the Outbox exactly as it would have been sent.</p>
    </Card>
  </>;
}
