import { mutate } from '@/lib/store';
import { analyseMessage, toIssue } from '@/lib/ingest';
import { syncFlags } from '@/lib/alerts';
import { TAXONOMY } from '@/lib/taxonomy';
import { json, nowIST } from '@/lib/api';
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const text = String(b.text || '').slice(0, 600).trim(); if (!text) return json({ error: 'Empty message' }, 400);
  const a = await analyseMessage(text);
  let message = 'Read: not an issue, nothing created';
  await mutate(async (s, db) => {
    const at = nowIST(); const ch = db.clubhouses.some(c => c.id === b.ch) ? b.ch : db.clubhouses[0].id;
    s.activity.unshift({ at, kind: 'inbound', text: `${b.from || 'shift_lead'} at ${ch}: ${text}` });
    if (!a.type) return;
    const hour = +at.slice(11, 13) + +at.slice(14, 16) / 60;
    const m = { id: 'MS' + (9000 + s.issues.length), date: db.meta.seed_as_of, hour, from: String(b.from || 'shift_lead'), ch, text, order: '' };
    const is = toIssue(m, a.type, s.issues.length + 1, a.source, a.confidence);
    s.issues.unshift(is);
    message = `${TAXONOMY[a.type].label} issue ${is.id} opened for ${TAXONOMY[a.type].owner}, SLA ${TAXONOMY[a.type].slaH}h (${a.source === 'ai' ? 'AI' : 'keyword rule'})`;
    await syncFlags(s, { ...db, ...s } as never, at);
  });
  return json({ message });
}
