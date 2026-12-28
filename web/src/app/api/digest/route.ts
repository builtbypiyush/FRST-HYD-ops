import { mutate } from '@/lib/store';
import { digest, sendOutbox } from '@/lib/outbox';
import { json, nowIST } from '@/lib/api';
export async function POST() {
  let st = '';
  await mutate(async (s, db) => { const d = digest(db); const r = await sendOutbox(s, nowIST(), { channel: 'slack', to: '#hyd-city-ops', ...d }); st = r.status; });
  return json({ message: st === 'sent' ? 'Digest posted' : 'Digest written to the Outbox (no Slack webhook set)' });
}
