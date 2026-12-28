import { getDb } from '@/lib/store';
import { getEngine } from '@/lib/selectors';
import { Card, PageHeader, Chip } from '@/components/ui';
import { PostButton } from '@/components/Actions';
import Thresholds from '@/components/Thresholds';

export const dynamic = 'force-dynamic';
export default async function Settings() {
  const db = await getDb(); const v = getEngine(db), C = v.C;
  const keys: [string, boolean][] = [['ANTHROPIC_API_KEY', !!process.env.ANTHROPIC_API_KEY], ['SLACK_WEBHOOK_URL', !!process.env.SLACK_WEBHOOK_URL], ['TELEGRAM_BOT_TOKEN + TELEGRAM_ALERT_CHAT_ID', !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_ALERT_CHAT_ID)], ['RESEND_API_KEY + EMAIL_FROM', !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)]];
  const tables = ['orders', 'stock', 'lots', 'rider_hours', 'pick_shifts', 'counts', 'subs', 'drops', 'messages'] as const;
  return <>
    <PageHeader eyebrow="Settings" title="Thresholds, data and setup" />
    <Card title="Thresholds" sub="changes apply everywhere at once"><Thresholds cfg={{ coldDwellMin: C.coldDwellMin, noShowFlag: C.noShowFlag, slaFill: C.slaFill, penaltyPerRider: C.penaltyPerRider, riderHourCost: C.riderHourCost, overOrderRatio: C.overOrderRatio, lotRejectShare: C.lotRejectShare, costRatio: C.costRatio, shiftFillMin: C.shiftFillMin, accuracyMin: C.accuracyMin, pickRateStd: C.pickRateStd }} /></Card>
    <Card title="Data" sub={db.meta.isDemo ? 'demo data' : 'imported'}>
      <div className="tw"><table><thead><tr><th>Table</th><th className="n">Rows</th><th></th></tr></thead>
        <tbody>{tables.map(t => <tr key={t}><td>{t}</td><td className="n">{db[t].rows.length.toLocaleString('en-IN')}</td><td><a className="btn" href={`/api/export/${t}`}>Export CSV</a></td></tr>)}</tbody></table></div>
      <div className="row" style={{ marginTop: 10 }}><PostButton url="/api/reset-demo" confirm="Reset the demo? Issues, Outbox and threshold changes go back to the start.">Reset demo</PostButton>
        <span className="muted" style={{ fontSize: 13 }}>Moves every date so the data ends yesterday, and rebuilds issues from the messages.</span></div>
    </Card>
    <Card title="Setup" sub="optional keys; everything works without them">
      <table><tbody>{keys.map(([k, on]) => <tr key={k}><td className="num">{k}</td><td>{on ? <Chip tone="good">set</Chip> : <Chip>not set</Chip>}</td></tr>)}</tbody></table>
      <p className="read">Without keys: messages are read by keyword rules and every outbound message is kept in the Outbox as not configured.</p>
    </Card>
  </>;
}
