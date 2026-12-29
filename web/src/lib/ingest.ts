// Message -> typed issue. Keyword rules (English, Hinglish, Telugu-English) always work; an AI path
// (ANTHROPIC_API_KEY) can replace them and returns the same shape. Rules never invent a confidence.
import type { Db, Issue, Message } from './data';
import { addDays } from './data';
import { TAXONOMY, type IssueType } from './taxonomy';

type Rule = [IssueType, RegExp];
// ordered: first hit wins
export const RULES: Rule[] = [
  ['supplier_lot', /(lot|batch).*(reject|swollen|holding|khatta)|(reject|holding).*(lot|batch)|rejected at qc/i],
  ['rider_shortage', /riders? (short|kam|nahi)|riders sheltering|orders waiting|no-shows?|only \d+ riders|cannot cover|rider wait over/i],
  ['facility', /compressor|dg set|power cut|chiller|door seal|cold room/i],
  ['cold_chain', /\bwarm\b|melted|cold bag|not cold/i],
  ['quality_dairy', /paneer|milk curdled|curd.*(sour|khatta)|khatta|sour/i],
  ['quality_produce', /wilted|yellow|black inside|squashed|rotten|bruised|kharab/i],
  ['mornings_missed', /mornings|6 ?am|skipped/i],
  ['missing_item', /missing|not in the bag|nahi aaya/i],
  ['wrong_item', /wrong|instead of/i],
  ['rider_behaviour', /rude|did not call|left (the bag )?at/i],
  ['stockout', /out since|sold out|no \w+ since|out of stock/i],
  ['late_delivery', /late|not here|still not|kab aayega|eta/i],
];
const ORDER_RE = /\bO\d{6}\b/;
export function classify(text: string): { type: IssueType | null; rule: number | null } {
  for (let i = 0; i < RULES.length; i++) if (RULES[i][1].test(text)) return { type: RULES[i][0], rule: i };
  return { type: null, rule: null };
}

export function toIssue(m: Message, type: IssueType, n: number, source: 'rule' | 'ai' = 'rule', confidence: number | null = null): Issue {
  const t = TAXONOMY[type];
  const hh = Math.floor(m.hour), mm = Math.round((m.hour - hh) * 60);
  return { id: 'IS' + String(n).padStart(4, '0'), msg: m.id, type, ch: m.ch, owner: t.owner, slaH: t.slaH, status: 'open', source, confidence,
    createdAt: `${m.date}T${String(hh).padStart(2, '0')}:${String(Math.min(59, mm)).padStart(2, '0')}`, order: m.order || (m.text.match(ORDER_RE)?.[0] ?? undefined), summary: m.text };
}

// Seed: classify every message; anything older than 3 days was closed in its shift (deterministic, demo only)
export function seedIssues(db: Db): Issue[] {
  const cols = db.messages.cols, asOf = db.meta.seed_as_of, cutoff = addDays(asOf, -2);
  const out: Issue[] = [];
  for (const r of db.messages.rows) {
    const m = Object.fromEntries(cols.map((c, i) => [c, r[i]])) as Message;
    const { type } = classify(m.text);
    if (!type) continue;
    const is = toIssue(m, type, out.length + 1);
    const h = [...m.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 100;
    // demo: most issues older than today were closed in their shift; a few stay open past SLA
    // today's cold-room reports stay open: they are the live food-safety story in the demo
    const coldToday = m.date === asOf && /cold room|chiller|compressor/i.test(m.text);
    if (!coldToday && (m.date < cutoff || (m.date < asOf && h < 88) || (m.date === asOf && h < 30))) { is.status = 'resolved'; is.resolvedAt = is.createdAt; is.note = 'Closed in shift (demo)'; }
    // a late order from a past day has been delivered or cancelled by now: what is left is the customer recovery
    else if (type === 'late_delivery' && m.date < asOf) { is.status = 'resolved'; is.resolvedAt = is.createdAt; is.note = 'Order delivered; apology credit sent (demo)'; }
    out.push(is);
  }
  return out;
}

// ---- optional AI path
const MODEL_FAST = process.env.AI_MODEL_FAST || 'claude-haiku-5-5';
export async function analyseMessage(text: string): Promise<{ type: IssueType | null; source: 'rule' | 'ai'; confidence: number | null; summary: string }> {
  const rule = classify(text);
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { type: rule.type, source: 'rule', confidence: null, summary: text };
  const types = Object.keys(TAXONOMY).join(', ');
  const sys = `You triage messages for a grocery ClubHouse operations team in Hyderabad. Messages may be English, Hinglish or Telugu-English. Types: ${types}, or none. Respond with only a single JSON object: {"type": string|null, "confidence": number 0..1, "summary": string under 15 words}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: MODEL_FAST, max_tokens: 200, system: sys, messages: [{ role: 'user', content: text }] }) });
      const j = await res.json(); const raw = (j.content?.[0]?.text || '').replace(/```(json)?/g, '').trim();
      const o = JSON.parse(raw);
      const t = o.type && o.type in TAXONOMY ? (o.type as IssueType) : null;
      return { type: t, source: 'ai', confidence: typeof o.confidence === 'number' ? o.confidence : null, summary: o.summary || text };
    } catch { /* retry once, then fall back */ }
  }
  return { type: rule.type, source: 'rule', confidence: null, summary: text };
}
