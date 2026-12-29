import Link from 'next/link';
import type React from 'react';
import { getDb } from '@/lib/store';
import { getEngine, pct, rs } from '@/lib/selectors';
import { Card, PageHeader, Explain, toneOf } from '@/components/ui';
import type { ShrinkLine } from '@/lib/engine/core';

export const dynamic = 'force-dynamic';

// Where in the day each kind of shrink is found, who finds it, and what it usually means.
const STEPS: { k: 'door' | 'am' | 'mid' | 'damage' | 'pm' | 'refund'; at: string; name: string; who: string; means: string; color: string }[] = [
  { k: 'door', at: 'Each receiving slot', name: 'Rejected at the door', who: 'Inbound QC', means: 'Bruised, wilted, warm or near-date on arrival. It goes back to the supplier on a debit note, so the ClubHouse does not carry it. For a quality-first store this is the price of the promise, and it is shown apart from the loss.', color: 'var(--seq-200)' },
  { k: 'am', at: '06:30', name: 'Opening QC', who: 'Opening shift lead', means: 'Fresh is graded before the doors open; what fails is written off. Loss here points at buying and storage: stock arrived too old, or the cold room let it down overnight.', color: 'var(--seq-400)' },
  { k: 'mid', at: '13:00', name: 'Midday sweep', who: 'Shift lead', means: 'A quick pass on what turns fastest: greens, berries, bakery. It catches what will not make the evening.', color: 'var(--seq-300)' },
  { k: 'damage', at: 'All day', name: 'Floor damage', who: 'Pickers and packers', means: 'Crushed, leaked or dropped while picking and packing. A handling problem.', color: 'var(--seq-700)' },
  { k: 'pm', at: '21:00', name: 'Closing QC', who: 'Closing shift lead', means: 'What will not last the night, and what hits its date. Loss here points at selling: more was sent than sells.', color: 'var(--warn)' },
  { k: 'refund', at: 'After delivery', name: 'Quality refunds', who: 'Customer support', means: 'The customer found it. Costs the full price and some trust.', color: 'var(--bad)' },
];
const GROUPS = ['Fruits & vegetables', 'Dairy & eggs', 'Bakery', 'Others'];
type Inv = ReturnType<typeof getEngine>['ch'][number]['inventory'];
let LINES: Record<string, { good: number; bad: number }> = {};
const SL = (g: string, sub?: string) => (sub && LINES[sub]) || LINES[g] || { good: 0.06, bad: 0.2 };
// money written off above the group's good line: what a fix would actually save
const excess = (g: string, y: ShrinkLine, sub?: string) => y.writtenOff - SL(g, sub).good * y.recv;

function add(a: ShrinkLine | undefined, b: ShrinkLine): ShrinkLine {
  if (!a) return { ...b };
  const o = { ...a }; for (const k of ['door', 'am', 'mid', 'pm', 'damage', 'refund', 'recv', 'writtenOff'] as const) o[k] = a[k] + b[k];
  o.pct = o.recv ? o.writtenOff / o.recv : null; return o;
}

export default async function Inventory({ searchParams }: { searchParams: Promise<{ ch?: string }> }) {
  const sp = await searchParams; const v = getEngine(await getDb()), C = v.C, H = C.health;
  LINES = C.shrinkLines;
  const sel = v.ch.find(c => c.id === sp.ch) || null;
  const list = sel ? [sel] : v.ch;
  // roll groups and subcategories up across the ClubHouses in view
  const G: Record<string, ShrinkLine & { subs: Record<string, ShrinkLine> }> = {};
  for (const h of list) for (const [g, x] of Object.entries(h.inventory.byGroup)) {
    const cur = G[g]; const subs = { ...(cur?.subs || {}) };
    for (const [s, y] of Object.entries(x.subs)) subs[s] = add(subs[s], y);
    G[g] = { ...add(cur, x), subs };
  }
  const step: Record<string, number> = { door: 0, am: 0, mid: 0, pm: 0, damage: 0, refund: 0 };
  for (const h of list) for (const k of Object.keys(step)) step[k] += h.inventory.byCause[k];
  const own = step.am + step.mid + step.pm + step.damage + step.refund;
  const fresh = list.reduce((a, h) => a + h.inventory.woFreshRs, 0) / (list.reduce((a, h) => a + h.inventory.sentFreshRs, 0) || 1);
  const shrink = list.reduce((a, h) => a + h.inventory.shrink, 0), lost = list.reduce((a, h) => a + h.inventory.lostSales, 0);
  const topStep = STEPS.filter(s => s.k !== 'door' && s.k !== 'refund').sort((a, b) => step[b.k] - step[a.k])[0];
  const allSubs = Object.entries(G).flatMap(([g, x]) => Object.entries(x.subs).map(([s, y]) => ({ g, s, ...y }))).filter(x => x.g !== 'Others').sort((a, b) => excess(b.g, b, b.s) - excess(a.g, a, a.s));
  const worstSub = allSubs[0];
  const over = list.flatMap(h => h.inventory.overOrder.map(o => ({ ...o, ch: h }))).sort((a, b) => b.woRs - a.woRs);
  const where = sel ? sel.name : 'Hyderabad';
  const wo = step.am + step.mid + step.pm + step.damage;
  const head = `${where} wrote off ${rs(wo)} of stock this week. ${topStep.name} finds ${pct(step[topStep.k] / (wo || 1), 0)} of it${worstSub ? `, and ${worstSub.s.toLowerCase()} lose the most above their line` : ''}.`;

  return <>
    <PageHeader eyebrow={`Inventory and shrinkage · last ${C.windowDays} days`} title={head}
      sub={<>Fresh write-off is {pct(fresh)} of what arrived, at cost, plus {rs(step.refund)} refunded to customers. FirstClub's FY26 accounts show ₹10 Cr of goods written off for quality or expiry (Entrackr, Nov 2026), in a launch year. It is the biggest cost line a city team can move, so this page splits it by when it is found.</>}
      right={<div className="seg">{[['', 'All'], ...v.ch.map(c => [c.id, c.name])].map(([id, n]) => <Link key={id} href={id ? `/inventory?ch=${id}` : '/inventory'} prefetch={false} aria-current={(sp.ch || '') === id ? 'true' : undefined}>{n}</Link>)}</div>} />

    <Card title="When it is found" sub="in the order a ClubHouse day runs; money is this week at cost, refunds at price">
      <ol className="day">{STEPS.map(s => { const x = step[s.k], share = s.k === 'door' || s.k === 'refund' ? null : x / (wo || 1);
        return <li key={s.k} className={s.k === 'door' ? 'off' : ''}>
          <div className="at">{s.at}</div>
          <div><b>{s.name}</b> <span className="muted">· {s.who}</span>
            <div className="bar" style={{ marginTop: 6 }}><i style={{ width: `${Math.max(1.5, (x / (Math.max(...Object.values(step)) || 1)) * 100)}%`, background: s.color }} /></div>
            <p className="read" style={{ marginTop: 6, fontSize: 13.5 }}>{s.means}</p></div>
          <div className="amt num">{rs(x)}<small>{s.k === 'door' ? 'charged back' : s.k === 'refund' ? 'refunded' : `${pct(share, 0)} of write-off`}</small></div>
        </li>; })}
        <li><div className="at">Sunday night</div><div><b>Cycle count</b> <span className="muted">· Inventory controller</span>
          <p className="read" style={{ marginTop: 6, fontSize: 13.5 }}>The system says it is there, the shelf says it is not. Theft, receiving errors or wrong picks. Here a fifth of items is counted each week; a mature store counts fresh and high-value items daily. Tracked apart from write-offs.</p></div>
          <div className="amt num">{rs(shrink)}<small>count gap</small></div></li>
      </ol>
    </Card>

    <Card title="By category" sub="three groups carry almost all of it; packaged goods sit in Others">
      <div className="cats">
        <div className="crow head"><span>Category</span><span className="n">Arrived</span><span className="n">Written off</span><span className="n">% of arrived</span><span className="n hide-m">Opening</span><span className="n hide-m">Midday</span><span className="n hide-m">Closing</span><span className="n hide-m">Damage</span><span className="n hide-m">Refunds</span></div>
        {GROUPS.filter(g => G[g]).map(g => { const x = G[g], L = SL(g);
          const row = (name: React.ReactNode, y: ShrinkLine, cls = '', sub?: string) => <div className={`crow ${cls}`}><span>{name}</span><span className="n">{rs(y.recv)}</span><span className="n">{rs(y.writtenOff)}</span>
            <span className={`n tx-${toneOf('lower', y.pct, SL(g, sub).good, SL(g, sub).bad)}`}>{pct(y.pct)}</span><span className="n hide-m">{rs(y.am)}</span><span className="n hide-m">{rs(y.mid)}</span><span className="n hide-m">{rs(y.pm)}</span><span className="n hide-m">{rs(y.damage)}</span><span className="n hide-m">{rs(y.refund)}</span></div>;
          return <details key={g} className="cgrp" open={g === GROUPS[0]}>
            <summary>{row(<><b>{g}</b> <small className="muted">{Object.keys(x.subs).length} subcategories · good under {pct(L.good, L.good < 0.01 ? 1 : 0)}</small></>, x, 'grp')}</summary>
            {Object.entries(x.subs).sort((a, b) => excess(g, b[1], b[0]) - excess(g, a[1], a[0])).map(([s, y]) => <div key={s}>{row(LINES[s] ? <>{s} <small className="muted">line {pct(LINES[s].good, 0)}</small></> : s, y, 'sub', s)}</div>)}
          </details>; })}
      </div>
      <div className="read" style={{ fontSize: 13 }}>Arrived is what passed inbound QC, at cost. Written off is opening QC + midday sweep + closing QC + floor damage. Each group is judged against its own line (leafy greens get their own), set at the low end of what mature grocers run (for context only: Blinkit reports about 1.8% of order value lost across all categories, a different base from cost of fresh stock), because a leafy green and a bag of rice do not age the same way. Subcategories are sorted by money lost above that line. Others is staples, snacks and drinks, and personal and home care.<Explain title="Written off %" formula={'(opening + midday + closing + damage) ÷ (sent − rejected at the door)\nall at cost, ' + C.costRatio * 100 + '% of price (assumption)'} /></div>
    </Card>

    {!sel ? <Card title="ClubHouse by ClubHouse" sub="what the numbers say, and what to fix first">
      {[...v.ch].sort((a, b) => (b.inventory.writeOffPct ?? 0) - (a.inventory.writeOffPct ?? 0)).map(h => <details key={h.id} className="item">
        <summary><i className={`dot ${toneOf('lower', h.inventory.writeOffPct, H.wastage.good, H.wastage.bad)}`} /><span><b>{h.name}</b><small>{reason(h.inventory, C, v)[0]}</small></span>
          <span className="k">{pct(h.inventory.writeOffPct)}<small>of fresh</small></span></summary>
        <div className="body">
          <ul className="why" style={{ paddingLeft: 18 }}>{reason(h.inventory, C, v).map((r, i) => <li key={i}>{r}</li>)}</ul>
          <Link className="more" href={`/inventory?ch=${h.id}`} prefetch={false}>{h.name} in detail</Link>
        </div></details>)}
    </Card> : <Card title={`What to fix at ${sel.name}`}><ul className="why" style={{ paddingLeft: 18 }}>{reason(sel.inventory, C, v).map((r, i) => <li key={i}>{r}</li>)}</ul></Card>}

    <div className="grid g2">
      <Card title="Sent more than sells" sub={`fresh items sent at over ${C.overOrderRatio}x sales on ${C.overOrderDays}+ of ${C.windowDays} days`}>
        {over.length ? <div className="tw"><table><thead><tr><th>Item</th><th className="hide-m">ClubHouse</th><th className="n">Sent a day</th><th className="n">Sold a day</th><th className="n">Thrown away</th></tr></thead>
          <tbody>{over.slice(0, 12).map(o => <tr key={o.ch.id + o.sku}><td>{v.sku(o.sku).name}<span className="mob muted"> · {o.ch.name}</span></td><td className="hide-m">{o.ch.name}</td><td className="n">{o.sent}</td><td className="n">{o.sold}</td><td className="n">{rs(o.woRs)}</td></tr>)}</tbody></table></div> : <p className="muted">Nothing over-sent this week.</p>}
      </Card>
      <Card title="Out of stock instead" sub="the other side of the same indent">
        <p className="read">Lost sales on items that ran out: <b>{rs(lost)}</b> at price. A ClubHouse with low wastage and high lost sales is sending too little, not too much. Fix both from the same order sheet.</p>
        <div className="tw"><table><tbody>{[...list].sort((a, b) => b.inventory.lostSales - a.inventory.lostSales).slice(0, 4).map(h => <tr key={h.id}><td>{h.name}</td><td className="n">{rs(h.inventory.lostSales)} lost</td><td className="n">{pct(h.inventory.availability)} in stock</td></tr>)}</tbody></table></div>
      </Card>
    </div>
  </>;
}

// Plain-language read of one ClubHouse's shrink: which step, which category, what it points to.
function reason(i: Inv, C: ReturnType<typeof getEngine>['C'], v: ReturnType<typeof getEngine>): string[] {
  const out: string[] = [];
  const own = i.byCause.am + i.byCause.mid + i.byCause.pm + i.byCause.damage || 1;
  const subs = Object.entries(i.byGroup).filter(([g]) => g !== 'Others').flatMap(([g, x]) => Object.entries(x.subs).map(([s, y]) => [s, y, g] as const)).sort((a, b) => excess(b[2], b[1], b[0]) - excess(a[2], a[1], a[0]));
  const [sn, sx, sg] = subs[0] || ['', null, ''];
  if (sx) out.push(`${sn}: ${pct(sx.pct)} of what arrived thrown away against a line of ${pct(SL(sg, sn).good, SL(sg, sn).good < 0.01 ? 1 : 0)}. ${rs(Math.max(0, excess(sg, sx, sn)))} a week above it.`);
  if (i.overOrder.length) { const o = i.overOrder[0]; out.push(`${i.overOrder.length} fresh item${i.overOrder.length > 1 ? 's' : ''} sent well above sales, led by ${v.sku(o.sku).name} (${o.sent} sent, ${o.sold} sold a day). Cut the indent before anything else.`); }
  if (i.byCause.am / own > 0.35) out.push(`Opening QC finds ${pct(i.byCause.am / own, 0)} of the loss. That is a buying and storage problem: check the cold-room logs and how much life stock has left when it arrives.`);
  else if (i.byCause.pm / own > 0.6 && !i.overOrder.length) out.push(`Closing QC finds ${pct(i.byCause.pm / own, 0)} of the loss with nothing obviously over-sent. Look at the date mix on arrival: stock may be reaching the ClubHouse with too little life left.`);
  if (i.byCause.damage / own > 0.05) out.push(`Floor damage is ${pct(i.byCause.damage / own, 0)} of the loss. Watch heavy-over-light packing and drop points.`);
  if (i.accuracy != null && i.accuracy < C.accuracyMin) out.push(`Count accuracy is ${pct(i.accuracy)}, below ${pct(C.accuracyMin, 0)}: ${rs(i.shrink)} missing at the weekly count. Count the same items daily for a week to find out whether it is receiving or theft.`);
  if (i.lostSales > i.wastage * 0.8) out.push(`Lost sales (${rs(i.lostSales)}) are close to or above write-offs. This ClubHouse is under-sent: raise par levels on its top sellers.`);
  if (out.length < 2) out.push('No single fix stands out this week. Keep the evening check honest and the indent tight.');
  return out;
}
