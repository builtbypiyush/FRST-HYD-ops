import { getDb } from '@/lib/store';
const TABLES = ['orders', 'rider_hours', 'pick_shifts', 'stock', 'lots', 'counts', 'subs', 'drops', 'messages'] as const;
export async function GET(_: Request, { params }: { params: Promise<{ table: string }> }) {
  const { table } = await params; const db = await getDb();
  if (!(TABLES as readonly string[]).includes(table)) {
    if (table === 'issues') { const c = ['id', 'type', 'ch', 'owner', 'slaH', 'createdAt', 'status', 'resolvedAt', 'note', 'source', 'summary'];
      return csv(table, c, db.issues.map(i => c.map(k => (i as Record<string, unknown>)[k]))); }
    return new Response('Unknown table', { status: 404 });
  }
  const t = db[table as (typeof TABLES)[number]];
  return csv(table, t.cols, t.rows);
}
function csv(name: string, cols: string[], rows: unknown[][]) {
  const esc = (v: unknown) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return new Response([cols.join(','), ...rows.map(r => r.map(esc).join(','))].join('\n'), { headers: { 'content-type': 'text/csv', 'content-disposition': `attachment; filename="${name}.csv"` } });
}
