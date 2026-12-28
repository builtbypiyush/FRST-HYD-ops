import { mutate } from '@/lib/store';
import { flagBrief, sendOutbox } from '@/lib/outbox';
import { json, nowIST } from '@/lib/api';
export async function POST(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key); let st = '';
  await mutate(async (s, db) => { const b = flagBrief({ ...db, ...s } as never, key); if (!b) return; const r = await sendOutbox(s, nowIST(), { ...b, ref: key }); st = r.status; });
  return st ? json({ message: st === 'sent' ? 'Brief sent' : 'Brief written to the Outbox (channel not configured)' }) : json({ error: 'Flag not live' }, 404);
}
