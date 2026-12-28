// Flag state machine: a key that newly qualifies becomes `new` and alerts once; one that stops qualifying is `cleared`
// (record kept); one that qualifies again goes back to `new`. Called after writes, never while a page renders.
import type { Db } from './data';
import { getEngine } from './selectors';
import { sendOutbox } from './outbox';

export async function syncFlags(state: { flags: Db['flags']; outbox: Db['outbox']; activity: Db['activity'] }, db: Db, at: string, alert = true) {
  const v = getEngine(db), live = new Set(v.flags.map(f => f.key));
  for (const f of state.flags) if (!live.has(f.key) && f.status !== 'cleared') { f.status = 'cleared'; f.lastAt = at; }
  for (const f of v.flags) {
    const rec = state.flags.find(r => r.key === f.key);
    if (!rec) state.flags.push({ key: f.key, status: 'new', firstAt: at, lastAt: at, alerted: false });
    else if (rec.status === 'cleared') { rec.status = 'new'; rec.lastAt = at; rec.alerted = false; }
  }
  if (!alert) { for (const r of state.flags) r.alerted = true; return; }
  for (const r of state.flags) if (r.status === 'new' && !r.alerted) {
    const f = v.flags.find(x => x.key === r.key)!;
    await sendOutbox(state, at, { channel: 'slack', to: '#hyd-city-ops', subject: `New: ${f.title}`, body: `${f.why.join('\n')}\nOpen: /patterns/${encodeURIComponent(f.key)}`, ref: f.key });
    r.alerted = true;
  }
}
