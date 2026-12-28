import { getDb } from '@/lib/store';
import { Card, PageHeader, Chip } from '@/components/ui';

export const dynamic = 'force-dynamic';
export default async function Outbox() {
  const db = await getDb();
  return <>
    <PageHeader eyebrow="Outbox" title="Everything that went out, or would have" sub="Digests, alerts, briefs and customer updates. Without Slack, Telegram or email keys, messages are kept here as not configured: what you see is exactly what would have been sent." />
    <Card title="Messages" sub={`${db.outbox.length}`}>
      {db.outbox.length ? db.outbox.slice(0, 60).map(o => <div key={o.id} style={{ borderBottom: '1px solid var(--border-subtle)', padding: '10px 0' }}>
        <div className="row"><b>{o.subject}</b><Chip tone={o.status === 'sent' ? 'good' : o.status === 'failed' ? 'bad' : 'none'}>{o.status.replace('_', ' ')}</Chip><span className="muted num" style={{ fontSize: 12 }}>{o.at.replace('T', ' ')} · {o.channel} · {o.to}</span></div>
        <pre className="msg">{o.body}</pre></div>) : <p className="muted">Nothing yet. Send the digest from Today, or a brief from a pattern.</p>}
    </Card>
    <Card title="Activity">
      <table><tbody>{db.activity.slice(0, 40).map((a, i) => <tr key={i}><td className="num muted" style={{ whiteSpace: 'nowrap' }}>{a.at.replace('T', ' ')}</td><td>{a.kind}</td><td>{a.text}</td></tr>)}</tbody></table>
    </Card>
  </>;
}
