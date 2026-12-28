import { mutate } from '@/lib/store';
import { DEFAULT_CONFIG } from '@/lib/config';
import { json, nowIST } from '@/lib/api';
// move a launch to the next stage; moving into soft launch with a failing gate needs an override reason
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const b = await req.json().catch(() => ({}));
  let err = '', msg = '';
  await mutate(async (s, db) => {
    const l = s.launches.find(x => x.id === id); if (!l) { err = 'No such launch'; return; }
    const st = DEFAULT_CONFIG.launchStages, i = st.findIndex(x => x.id === l.stage), next = st[i + 1]; if (!next) { err = 'Already at the last stage'; return; }
    const g = l.gate, G = DEFAULT_CONFIG.launchGate;
    const fails = [!g.licences && 'licences', !g.cold_room && 'cold room', g.top_sku_pct < G.topSkuPct && 'top items on shelf', g.roster_pct < G.rosterPct && 'roster', !g.riders_confirmed && 'riders'].filter(Boolean);
    if (next.id === 'soft_launch' && fails.length && !String(b.override || '').trim()) { err = `Gate failing: ${fails.join(', ')}. Give an override reason.`; return; }
    if (l.stage === 'licences' && !g.licences && !b.override) { err = 'Licences not in hand. Give an override reason.'; return; }
    (l.history ||= []).push({ stage: l.stage, at: db.meta.seed_as_of, note: b.override || undefined });
    l.stage = next.id; l.entered = db.meta.seed_as_of; msg = `Moved to ${next.label}`;
    s.activity.unshift({ at: nowIST(), kind: 'launch', text: `${l.name}: ${msg}${b.override ? ` (override: ${b.override})` : ''}`, ref: id });
  });
  return err ? json({ error: err }, 400) : json({ message: msg });
}
