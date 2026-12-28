import { mutate } from '@/lib/store';
import { issueUpdate, sendOutbox } from '@/lib/outbox';
import { syncFlags } from '@/lib/alerts';
import { json, nowIST } from '@/lib/api';
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const b = await req.json().catch(() => ({}));
  let ok = false;
  await mutate(async (s, db) => {
    const i = s.issues.find(x => x.id === id); if (!i) return; ok = true; const at = nowIST();
    if (b.action === 'resolve') { i.status = 'resolved'; i.resolvedAt = at; i.note = String(b.note || '').slice(0, 300);
      s.activity.unshift({ at, kind: 'issue', text: `${id} resolved: ${i.note}`, ref: id });
      const u = issueUpdate({ ...db, ...s } as never, id); if (u) await sendOutbox(s, at, { ...u, ref: id }); }
    if (b.action === 'reopen') { i.status = 'open'; i.resolvedAt = undefined; s.activity.unshift({ at, kind: 'issue', text: `${id} reopened`, ref: id }); }
    await syncFlags(s, { ...db, ...s } as never, at);
  });
  return ok ? json({ message: 'Saved' }) : json({ error: 'No such issue' }, 404);
}
