"""Python port of every formula in SPEC.md. The TypeScript engine must match this output
(reference/acceptance.json) at now = seed_as_of. Change a formula here first, then in TS.
Run: python3 reference/engine_reference.py
"""
import json, math, os, datetime as dt
from statistics import median

HERE = os.path.dirname(os.path.abspath(__file__))
DB = json.load(open(os.path.join(HERE, '..', 'web', 'data', 'seed', 'db.seed.json')))
CFG = json.load(open(os.path.join(HERE, '..', 'web', 'src', 'lib', 'config.defaults.json')))

def table(name):
    t = DB[name]; c = t['cols']
    return [dict(zip(c, r)) for r in t['rows']]

AS_OF = dt.date.fromisoformat(DB['meta']['seed_as_of'])
W = CFG['windowDays']
def in_win(d, days=W, end=AS_OF):
    x = dt.date.fromisoformat(d); return (end - dt.timedelta(days=days - 1)) <= x <= end
def prev_win(d): return in_win(d, W, AS_OF - dt.timedelta(days=W))

ORD = table('orders'); STK = table('stock'); LOTS = table('lots'); CNT = table('counts')
RH = table('rider_hours'); PS = table('pick_shifts'); DROPS = table('drops'); SUBS = table('subs')
SKU = {s['id']: s for s in DB['skus']}
CHS = DB['clubhouses']
OPEN, CLOSE = DB['meta']['open'], DB['meta']['close']
COST = CFG['costRatio']
RAIN = {(d, h) for d, h in DB['meta']['rain']}

def total(o): return o['pick'] + o['qc'] + o['wait'] + o['ride'] + o['door']
def r4(x): return None if x is None else round(x, 4)
def r1(x): return None if x is None else round(x, 1)
def comp(v, good, bad):
    if v is None: return None
    return max(0.0, min(1.0, (v - bad) / (good - bad)))
def pct(vals, q):
    if not vals: return None
    s = sorted(vals); k = (len(s) - 1) * q; f = math.floor(k); c = math.ceil(k)
    return s[f] + (s[c] - s[f]) * (k - f)

# ---------------------------------------------------------------- B1 promise
def promise(ch, win=in_win):
    os_ = [o for o in ORD if o['ch'] == ch and win(o['date'])]
    n = len(os_)
    if n < CFG['minOrders']: return dict(n=n, on30=None)
    T = [total(o) for o in os_]
    parts = {k: sum(o[k] for o in os_) / n for k in ('pick', 'qc', 'wait', 'ride', 'door')}
    byh = []
    for h in range(OPEN, CLOSE):
        hs = [o for o in os_ if int(o['min'] // 60) == h]
        byh.append(dict(h=h, n=len(hs), on30=r4(sum(1 for o in hs if total(o) <= 30) / len(hs)) if hs else None,
                        wait=r1(sum(o['wait'] for o in hs) / len(hs)) if hs else None))
    # rider-short hours: median rider wait >= threshold on >= minDays of the window
    short = []
    for h in range(OPEN, CLOSE):
        days = sorted({o['date'] for o in os_})
        bad = []
        for d in days:
            ws = [o['wait'] for o in os_ if o['date'] == d and int(o['min'] // 60) == h]
            if len(ws) >= 3 and median(ws) >= CFG['riderShortWaitMin']: bad.append(d)
        if len(bad) >= CFG['riderShortDays']:
            # riders needed on the bad days: orders x cycle / 60 / batch factor, against riders who logged in
            needs, logs = [], []
            for d in bad:
                hs = [o for o in os_ if o['date'] == d and int(o['min'] // 60) == h]
                cyc = 2 * sum(o['ride'] for o in hs) / len(hs) + sum(o['door'] for o in hs) / len(hs) + CFG['handoverMin']
                needs.append(len(hs) * cyc / 60 / CFG['batchFactor'])
                logs.append(sum(r['logged'] for r in RH if r['ch'] == ch and r['hour'] == h and r['date'] == d))
            need = sum(needs) / len(bad); logged = sum(logs) / len(bad)
            short.append(dict(h=h, days=len(bad), need=r1(need), logged=r1(logged), gap=math.ceil(max(0, need - logged))))
    return dict(n=n, on30=r4(sum(1 for t in T if t <= 30) / n), onEta=r4(sum(1 for o, t in zip(os_, T) if t <= o['eta']) / n),
                p50=r1(pct(T, 0.5)), p90=r1(pct(T, 0.9)), parts={k: r1(v) for k, v in parts.items()}, byHour=byh, short=short)

def rain_report(ch):
    out = []
    for d, h in sorted(RAIN):
        if not in_win(d): continue
        hs = [o for o in ORD if o['ch'] == ch and o['date'] == d and int(o['min'] // 60) == h]
        if not hs: continue
        out.append(dict(date=d, h=h, n=len(hs), on30=r4(sum(1 for o in hs if total(o) <= 30) / len(hs)),
                        wait=r1(sum(o['wait'] for o in hs) / len(hs))))
    return out

# ---------------------------------------------------------------- B2 riders and 3PL
def riders(ch=None):
    out = []
    for p in DB['partners']:
        rs = [r for r in RH if r['partner'] == p['id'] and (ch is None or r['ch'] == ch) and in_win(r['date'])]
        req = sum(r['requested'] for r in rs); lg = sum(r['logged'] for r in rs)
        pk = [r for r in rs if CFG['peakFrom'] <= r['hour'] <= CFG['peakTo']]
        preq = sum(r['requested'] for r in pk); plg = sum(r['logged'] for r in pk)
        # contract fill is measured per ClubHouse for the week: riders short = ceil(requested x fill - logged) where below
        short = 0
        for c in CHS:
            cr = [r for r in rs if r['ch'] == c['id']]
            q = sum(r['requested'] for r in cr); l = sum(r['logged'] for r in cr)
            if q and l < q * CFG['slaFill']: short += math.ceil(q * CFG['slaFill'] - l)
        penalty = short * CFG['penaltyPerRider']
        os_ = [o for o in ORD if o['partner'] == p['id'] and (ch is None or o['ch'] == ch) and in_win(o['date'])]
        cost = lg * CFG['riderHourCost']
        out.append(dict(partner=p['id'], requested=req, logged=lg, noShow=r4(1 - lg / req) if req else None,
                        peakNoShow=r4(1 - plg / preq) if preq else None, ridersShort=short, penalty=penalty,
                        orders=len(os_), waitMed=r1(median([o['wait'] for o in os_])) if os_ else None,
                        costPerOrder=r1(cost / len(os_)) if os_ else None))
    return out

# ---------------------------------------------------------------- B3 inventory
CITY_POP = {}
for r in STK: CITY_POP[r['sku']] = CITY_POP.get(r['sku'], 0) + r['demand']
def inventory(ch, win=in_win):
    rs = [r for r in STK if r['ch'] == ch and win(r['date'])]
    hours = CLOSE - OPEN
    top = [r for r in rs if SKU[r['sku']]['top']]
    den = sum(hours * (CITY_POP[r['sku']] + 1) for r in top)
    num = sum((hours - r['stockout_h']) * (CITY_POP[r['sku']] + 1) for r in top)
    lost = sum((r['demand'] - r['sold']) * SKU[r['sku']]['price'] for r in rs)
    # Shrink by the step where it is found. Rejected at the door is charged back to the supplier, so it is shown
    # but not counted as the ClubHouse's loss. Morning check, evening check and floor damage are written off at cost;
    # quality refunds cost the selling price.
    STEPS = ('door', 'am', 'mid', 'pm', 'damage', 'refund')
    def blank(): return {k: 0.0 for k in STEPS + ('recv',)}
    causes = blank(); groups = {}
    sent_f = 0.0; wo_f = 0.0
    for r in rs:
        sk = SKU[r['sku']]; p = sk['price'] * COST
        v = dict(door=r['wo_qc'] * p, am=r['wo_am'] * p, mid=r['wo_mid'] * p, pm=r['wo_pm'] * p, damage=r['wo_damage'] * p, refund=r['wo_quality'] * sk['price'],
                 recv=(r['sent'] - r['wo_qc']) * p)
        g = groups.setdefault(sk['group'], dict(blank(), subs={}))
        sb = g['subs'].setdefault(sk['sub'], blank())
        for k in v: causes[k] += v[k]; g[k] += v[k]; sb[k] += v[k]
        if sk['fresh']:
            sent_f += v['recv']; wo_f += v['am'] + v['mid'] + v['pm'] + v['damage']
    def fin(d):
        out = {k: round(d[k]) for k in STEPS + ('recv',)}
        lost = d['am'] + d['mid'] + d['pm'] + d['damage']
        out['writtenOff'] = round(lost); out['pct'] = r4(lost / d['recv']) if d['recv'] else None
        return out
    bygroup = {k: dict(fin(g), subs={sk: fin(sv) for sk, sv in sorted(g['subs'].items())}) for k, g in sorted(groups.items())}
    # over-order: fresh SKU sent > ratio x sold on >= N days, avg sent >= min
    over = []
    by = {}
    for r in rs:
        if SKU[r['sku']]['fresh']: by.setdefault(r['sku'], []).append(r)
    for k, v in sorted(by.items()):
        days = sum(1 for r in v if r['sent'] > CFG['overOrderRatio'] * max(r['sold'], 1))
        avg = sum(r['sent'] for r in v) / len(v)
        if days >= CFG['overOrderDays'] and avg >= CFG['overOrderMinUnits']:
            wo = sum((r['wo_am'] + r['wo_mid'] + r['wo_pm']) * SKU[k]['price'] * COST for r in v)
            over.append(dict(sku=k, days=days, sent=r1(avg), sold=r1(sum(r['sold'] for r in v) / len(v)), woRs=round(wo)))
    cs = [c for c in CNT if c['ch'] == ch and win(c['date'])]
    sysq = sum(c['system'] for c in cs)
    acc = 1 - sum(abs(c['system'] - c['counted']) for c in cs) / sysq if sysq else None
    shrink = sum(max(0, c['system'] - c['counted']) * SKU[c['sku']]['price'] * COST for c in cs)
    return dict(availability=r4(num / den) if den else None, lostSales=round(lost),
                wastage=round(causes['am'] + causes['mid'] + causes['pm'] + causes['damage'] + causes['refund']),
                byCause={k: round(causes[k]) for k in STEPS}, byGroup=bygroup,
                writeOffPct=r4(wo_f / sent_f) if sent_f else None, overOrder=over, accuracy=r4(acc), shrink=round(shrink))

# ---------------------------------------------------------------- B4 quality
def lot_flags():
    rs = [l for l in LOTS if in_win(l['date']) and l['qty'] > 0 and l['rejected'] >= CFG['lotMinRejected'] and l['rejected'] / l['qty'] >= CFG['lotRejectShare']]
    groups = {}
    for l in rs: groups.setdefault((l['sup'], l['sku']), []).append(l)
    out = []
    for (sup, sku), ls in sorted(groups.items()):
        ls.sort(key=lambda l: l['date'])
        chs = sorted({l['ch'] for l in ls})
        span = (dt.date.fromisoformat(ls[-1]['date']) - dt.date.fromisoformat(ls[0]['date'])).days
        if len(chs) >= CFG['lotFlagClubhouses'] and span <= CFG['lotFlagDays']:
            units = sum(l['rejected'] for l in ls)
            refunds = sum(r['wo_quality'] for r in STK if r['sku'] == sku and r['ch'] in chs and ls[0]['date'] <= r['date'] and in_win(r['date']))
            rej_rs = round(units * SKU[sku]['price'] * COST); ref_rs = round(refunds * SKU[sku]['price'])
            out.append(dict(key=f'lot:{sup}:{sku}', sup=sup, sku=sku, chs=chs, rejected=units, qty=sum(l['qty'] for l in ls),
                            refunds=refunds, rejectedRs=rej_rs, refundRs=ref_rs, rs=rej_rs + ref_rs))
    return out

def quality(ch):
    os_ = [o for o in ORD if o['ch'] == ch and in_win(o['date'])]
    chilled = [o for o in os_ if o['chilled']]
    breach = sum(1 for o in chilled if o['dwell'] > CFG['coldDwellMin'])
    rs = [r for r in STK if r['ch'] == ch and in_win(r['date'])]
    refunds = sum(r['wo_quality'] for r in rs)
    ls = [l for l in LOTS if l['ch'] == ch and in_win(l['date'])]
    q = sum(l['qty'] for l in ls); rj = sum(l['rejected'] for l in ls)
    return dict(coldBreach=r4(breach / len(chilled)) if chilled else None, refundsPer100=r4(refunds / len(os_) * 100) if os_ else None,
                qcReject=r4(rj / q) if q else None)

def suppliers():
    out = []
    for s in DB['suppliers']:
        ls = [l for l in LOTS if l['sup'] == s['id'] and in_win(l['date'])]
        q = sum(l['qty'] for l in ls)
        if q: out.append(dict(sup=s['id'], lots=len(ls), qty=q, rejected=sum(l['rejected'] for l in ls),
                              rate=r4(sum(l['rejected'] for l in ls) / q)))
    return out

# ---------------------------------------------------------------- B5 pick floor
def pickfloor(ch):
    os_ = [o for o in ORD if o['ch'] == ch and in_win(o['date'])]
    ps = [p for p in PS if p['ch'] == ch and in_win(p['date'])]
    hrs = sum(p['picker_hours'] for p in ps)
    lines = sum(o['lines'] for o in os_)
    bad = sum(1 for o in os_ if o['missing'] or o['wrong'])
    return dict(linesPerHour=r1(lines / hrs) if hrs else None, ordersRight=r4(1 - bad / len(os_)) if os_ else None,
                shiftFill=r4(sum(p['present'] for p in ps) / sum(p['rostered'] for p in ps)) if ps else None,
                overtime=r1(sum(p['overtime'] for p in ps)), subsPer100=r4(sum(o['subbed'] for o in os_) / len(os_) * 100) if os_ else None)

# ---------------------------------------------------------------- B6 Mornings
def mornings_history(ch):
    ds = [d for d in DROPS if d['ch'] == ch and in_win(d['date'])]
    if not ds: return dict(drops=0, onTime=None, causes={})
    causes = {}
    for d in ds:
        if d['cause']: causes[d['cause']] = causes.get(d['cause'], 0) + 1
    return dict(drops=len(ds), onTime=r4(sum(1 for d in ds if d['at'] <= d['slot_end']) / len(ds)), causes=causes)

def mornings_plan(ch, window):
    wcfg = CFG['mornings']['windows'][window]
    subs = [s for s in SUBS if s['ch'] == ch]
    n = round(len(subs) * CFG['mornings']['activeShare'])
    if n == 0: return dict(drops=0, riders=0, routes=0)
    km_avg = sum(s['km'] for s in subs) / len(subs)
    cap = CFG['mornings']['dropsPerRoute']
    routes = math.ceil(n / cap)
    per = n / routes
    t = (2 * km_avg + per * CFG['mornings']['kmBetweenDrops']) / wcfg['kmh'] * 60 + per * wcfg['doorMin']
    win_min = (wcfg['to'] - wcfg['from']) * 60
    trips = max(1, math.ceil(t / win_min))
    riders = routes * trips
    overlapH = max(0, wcfg['to'] - max(wcfg['from'], CFG['quickOpen']))
    overlap = riders if overlapH else 0
    return dict(drops=n, routes=routes, routeMin=r1(t), riders=riders, overlap=overlap, overlapH=overlapH,
                fits=t <= win_min, costPerDrop=r1(riders * CFG['mornings']['riderShiftCost'] / n))

# ---------------------------------------------------------------- B7 launches
STAGES = CFG['launchStages']
def launch(l):
    days = (AS_OF - dt.date.fromisoformat(l['entered'])).days
    lim = next(s['days'] for s in STAGES if s['id'] == l['stage'])
    g = l['gate']; G = CFG['launchGate']
    checks = dict(licences=g['licences'], cold_room=g['cold_room'], top_sku=g['top_sku_pct'] >= G['topSkuPct'],
                  roster=g['roster_pct'] >= G['rosterPct'], riders=g['riders_confirmed'])
    return dict(id=l['id'], stage=l['stage'], days=days, limit=lim, over=max(0, days - lim), stuck=days > lim,
                gate=checks, gatePass=all(checks.values()))

# ---------------------------------------------------------------- health
def health(ch):
    p = promise(ch); inv = inventory(ch); q = quality(ch); pf = pickfloor(ch)
    if p['on30'] is None: return dict(score=None)
    H = CFG['health']
    comps = dict(promise=comp(p['on30'], H['promise']['good'], H['promise']['bad']),
                 availability=comp(inv['availability'], H['availability']['good'], H['availability']['bad']),
                 wastage=comp(inv['writeOffPct'], H['wastage']['good'], H['wastage']['bad']),
                 quality=comp(q['refundsPer100'], H['quality']['good'], H['quality']['bad']),
                 picking=comp(pf['ordersRight'], H['picking']['good'], H['picking']['bad']))
    score = sum(comps[k] * H[k]['w'] for k in comps)
    band = 'green' if score >= CFG['bands']['green'] else ('amber' if score >= CFG['bands']['amber'] else 'red')
    return dict(score=r1(score), band=band, comps={k: r4(v) for k, v in comps.items()})

# ---------------------------------------------------------------- flags and Today
def partner_flags():
    out = []
    for p in DB['partners']:
        hit = []
        for c in CHS:
            days = 0
            for i in range(W):
                d = (AS_OF - dt.timedelta(days=i)).isoformat()
                rs = [r for r in RH if r['ch'] == c['id'] and r['partner'] == p['id'] and r['date'] == d and CFG['peakFrom'] <= r['hour'] <= CFG['peakTo']]
                q = sum(r['requested'] for r in rs); l = sum(r['logged'] for r in rs)
                if q and 1 - l / q >= CFG['noShowFlag']: days += 1
            if days >= CFG['noShowFlagDays']: hit.append(c['id'])
        if len(hit) >= 2:
            out.append(dict(key=f'3pl:{p["id"]}:peak', partner=p['id'], chs=hit))
    return out

def overorder_flags():
    cats = {}
    for c in CHS:
        for o in inventory(c['id'])['overOrder']:
            cats.setdefault(SKU[o['sku']]['cat'], {}).setdefault(c['id'], 0)
            cats[SKU[o['sku']]['cat']][c['id']] += o['woRs']
    out = []
    for cat, m in sorted(cats.items()):
        chs = sorted(k for k, v in m.items() if v >= CFG['overOrderFlagRs'])
        if len(chs) >= 2: out.append(dict(key=f'over:{cat}', cat=cat, chs=chs, rs=sum(m[k] for k in chs)))
    return out

def rain_flags():
    # one flag per rain spell, listing every ClubHouse that fell under the line during it
    out = []
    spells = sorted({d for d, h in RAIN if in_win(d)})
    for d in spells:
        chs = []
        for c in CHS:
            rr = [x for x in rain_report(c['id']) if x['date'] == d]
            n = sum(x['n'] for x in rr)
            if n:
                on = sum(x['on30'] * x['n'] for x in rr) / n
                if on < CFG['rainBreachOn30']: chs.append(dict(ch=c['id'], on30=r4(on), n=n))
        if chs: out.append(dict(key=f'rain:{d}', date=d, chs=chs))
    return out

def today():
    rows = []
    # tier 1 = one cause at 3+ ClubHouses; inside it food safety first, then riders, then stock
    for f in lot_flags(): rows.append(dict(tier=1 if len(f['chs']) >= 3 else 3, cls=0, key=f['key'], rs=f['rs']))
    for f in partner_flags(): rows.append(dict(tier=1 if len(f['chs']) >= 3 else 2, cls=1, key=f['key'], rs=0))
    for f in overorder_flags(): rows.append(dict(tier=1 if len(f['chs']) >= 3 else 3, cls=2, key=f['key'], rs=f['rs']))
    for f in rain_flags(): rows.append(dict(tier=2, cls=0, key=f['key'], rs=0))
    for c in CHS:
        p = promise(c['id'])
        if p['on30'] is not None and p['on30'] < CFG['health']['promise']['bad']: rows.append(dict(tier=2, key=f'promise:{c["id"]}', rs=0))
        inv = inventory(c['id'])
        if inv['writeOffPct'] is not None and inv['writeOffPct'] > CFG['health']['wastage']['bad']: rows.append(dict(tier=3, key=f'wastage:{c["id"]}', rs=inv['wastage']))
        if inv['availability'] is not None and inv['availability'] < CFG['health']['availability']['bad']: rows.append(dict(tier=3, key=f'avail:{c["id"]}', rs=inv['lostSales']))
        if inv['accuracy'] is not None and inv['accuracy'] < CFG['accuracyMin']: rows.append(dict(tier=3, key=f'shrink:{c["id"]}', rs=inv['shrink']))
        pf = pickfloor(c['id'])
        if pf['shiftFill'] is not None and pf['shiftFill'] < CFG['shiftFillMin']: rows.append(dict(tier=4, key=f'people:{c["id"]}', rs=0))
    for l in DB['launches']:
        x = launch(l)
        if x['stuck']: rows.append(dict(tier=4, key=f'launch:{l["id"]}', rs=0, over=x['over']))
    rows.sort(key=lambda r: (r['tier'], r.get('cls', 9), -r['rs'], -r.get('over', 0), r['key']))
    return rows

out = dict(asOf=AS_OF.isoformat(), clubhouses={}, riders=riders(), suppliers=suppliers(),
           flags=dict(lots=lot_flags(), partners=partner_flags(), overOrder=overorder_flags(), rain=rain_flags()),
           launches=[launch(l) for l in DB['launches']], today=today())
for c in CHS:
    out['clubhouses'][c['id']] = dict(promise=promise(c['id']), rain=rain_report(c['id']), riders=riders(c['id']),
                                      inventory=inventory(c['id']), quality=quality(c['id']), pickfloor=pickfloor(c['id']),
                                      mornings=dict(history=mornings_history(c['id']),
                                                    plan={w: mornings_plan(c['id'], w) for w in CFG['mornings']['windows']}),
                                      health=health(c['id']))
json.dump(out, open(os.path.join(HERE, 'acceptance.json'), 'w'), indent=1)
for k, v in out['clubhouses'].items():
    p, i, h = v['promise'], v['inventory'], v['health']
    print(k, 'n', p['n'], 'on30', p['on30'], 'p90', p['p90'], 'parts', p['parts'], 'short', [(s['h'], s['gap']) for s in p['short']])
    print('   avail', i['availability'], 'wo%', i['writeOffPct'], 'wastage', i['wastage'], i['byCause'], 'lost', i['lostSales'], 'acc', i['accuracy'], 'over', [o['sku'] for o in i['overOrder']])
    print('   q', v['quality'], 'pf', v['pickfloor'], 'health', h)
    print('   mornings', v['mornings']['history'], {w: (x['riders'], x['routeMin'], x['overlap']) for w, x in v['mornings']['plan'].items()})
print('riders', out['riders']); print('flags', json.dumps(out['flags'])[:900]); print('launches', out['launches']); print('today', out['today'])
