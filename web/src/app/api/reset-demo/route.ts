import { resetDemo, mutate } from '@/lib/store';
import { syncFlags } from '@/lib/alerts';
import { json, nowIST } from '@/lib/api';
export async function POST() {
  await resetDemo(nowIST().slice(0, 10));
  await mutate(async (s, db) => { await syncFlags(s, { ...db, ...s } as never, nowIST(), false); });
  return json({ message: 'Demo reset: dates moved so the data ends yesterday' });
}
