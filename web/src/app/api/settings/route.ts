import { mutate } from '@/lib/store';
import { syncFlags } from '@/lib/alerts';
import { json, nowIST } from '@/lib/api';
// merges threshold overrides; `reset: true` clears them
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  await mutate(async (s, db) => {
    s.settings = b.reset ? {} : { ...s.settings, config: { ...((s.settings.config as object) || {}), ...(b.config || {}) } };
    s.activity.unshift({ at: nowIST(), kind: 'settings', text: b.reset ? 'Thresholds reset to defaults' : `Thresholds changed: ${Object.keys(b.config || {}).join(', ')}` });
    await syncFlags(s, { ...db, ...s } as never, nowIST());
  });
  return json({ message: 'Saved' });
}
