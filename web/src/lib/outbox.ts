// Every outbound message goes through here: try the channel, then record sent / failed / not_configured.
// not_configured is the demo path: the Outbox shows exactly what would have gone out.
import type { Db, OutboxRow } from './data';
import { getEngine, rs, pct, hh } from './selectors';
import { TAXONOMY, type IssueType } from './taxonomy';

type Req = { channel: OutboxRow['channel']; to: string; subject: string; body: string; ref?: string };

async function deliver(r: Req): Promise<{ status: OutboxRow['status']; error?: string }> {
  try {
    if (r.channel === 'slack') {
      const url = process.env.SLACK_WEBHOOK_URL; if (!url) return { status: 'not_configured' };
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: `*${r.subject}*\n${r.body}` }) });
      return res.ok ? { status: 'sent' } : { status: 'failed', error: `Slack ${res.status}` };
    }
    if (r.channel === 'telegram' || r.channel === 'whatsapp') {
      const tok = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_ALERT_CHAT_ID; if (!tok || !chat) return { status: 'not_configured' };
      const res = await fetch(`https://api.telegram.org/bot${tok}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: `${r.subject}\n\n${r.body}` }) });
      return res.ok ? { status: 'sent' } : { status: 'failed', error: `Telegram ${res.status}` };
    }
    if (r.channel === 'email') {
      const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM; if (!key || !from || !r.to.includes('@')) return { status: 'not_configured' };
      const res = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ from, to: r.to, subject: r.subject, text: r.body }) });
      return res.ok ? { status: 'sent' } : { status: 'failed', error: `Email ${res.status}` };
    }
  } catch (e) { return { status: 'failed', error: String(e) }; }
  return { status: 'not_configured' };
}

export async function sendOutbox(state: { outbox: OutboxRow[]; activity: Db['activity'] }, at: string, r: Req) {
  const out = await deliver(r);
  const row: OutboxRow = { id: 'OB' + String(state.outbox.length + 1).padStart(4, '0'), at, ...r, ...out };
  state.outbox.unshift(row);
  state.activity.unshift({ at, kind: 'outbox', text: `${r.channel} to ${r.to}: ${r.subject} (${out.status.replace('_', ' ')})`, ref: row.id });
  return row;
}

// ---- message builders (templates; same headings whatever the channel)
export function digest(db: Db) {
  const v = getEngine(db), c = v.city;
  const lines = [
    `Hyderabad, ${v.asOf}. Last ${v.C.windowDays} days: ${c.ordersPerDay.toLocaleString('en-IN')} orders a day, ${pct(c.on30, 0)} under 30 min, ${pct(c.writeOffPct)} of fresh stock thrown away (${rs(c.wastage)}).`,
    '', 'Top of the queue:',
    ...v.queue.slice(0, 6).map((q, i) => `${i + 1}. ${q.title} (${q.stake})`),
    '', 'ClubHouses:',
    ...v.ch.map(h => `- ${h.name}: health ${h.health.score ?? 'n/a'} (${h.health.band ?? 'not enough data'}), ${pct(h.promise.on30, 0)} under 30, ${pct(h.inventory.writeOffPct)} wastage`),
    '', `${c.openIssues} issues open, ${c.breached} past SLA.`,
  ];
  return { subject: `Hyderabad ops digest, ${v.asOf}`, body: lines.join('\n') };
}
export function flagBrief(db: Db, key: string) {
  const v = getEngine(db), f = v.flags.find(x => x.key === key);
  if (!f) return null;
  const to = f.kind === '3PL' ? 'partner-ops@3pl.example' : f.kind === 'Supplier batch' ? 'qa@supplier.example' : 'city-ops';
  const body = [`What: ${f.title}`, `Where: ${f.chs.map(v.chName).join(', ')}`, f.rs ? `At stake: ${rs(f.rs)} (${f.rsKind})` : '', '', 'Why this was raised:', ...f.why.map(w => `- ${w}`),
    '', 'Ask:', f.kind === '3PL' ? '- Confirm riders for 19:00 to 22:00 at the ClubHouses above from tonight, and the SLA credit for last week.' :
      f.kind === 'Supplier batch' ? '- Hold this lot everywhere, send the lot test report, and replace the stock by tomorrow first run.' :
      f.kind === 'Over-ordering' ? '- Reset the par levels for this category at the ClubHouses above to the last 14 days of sales.' : '- Owner to reply with a fix and a date.',
    '', `Evidence: ${f.evidence.slice(0, 12).join(', ') || 'engine data only'}`].filter(l => l !== '');
  return { to, subject: `${f.kind}: ${f.title}`, body: body.join('\n'), channel: (f.kind === '3PL' || f.kind === 'Supplier batch' ? 'email' : 'slack') as OutboxRow['channel'] };
}
export function issueUpdate(db: Db, id: string) {
  const v = getEngine(db), i = v.issues.find(x => x.id === id); if (!i) return null;
  const t = TAXONOMY[i.type as IssueType];
  return { channel: 'whatsapp' as const, to: i.order ? `customer of ${i.order}` : `${v.chName(i.ch)} shift lead`, subject: `${t.label} resolved`,
    body: i.order ? `Hi, this is FirstClub ${v.chName(i.ch)}. We have sorted your ${t.label.toLowerCase()} on order ${i.order}${i.note ? `: ${i.note}` : ''}. Sorry for the trouble.` : `${t.label} at ${v.chName(i.ch)} marked resolved${i.note ? `: ${i.note}` : ''}.` };
}
export { hh };
