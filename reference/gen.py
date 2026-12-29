"""Deterministic demo data for the FirstClub Hyderabad ClubHouse Ops Engine.

Everything here is FICTIONAL demo data. ClubHouse locations are the 8 points listed by a
third-party store tracker (unverified); names, people, suppliers, riders and every number are invented.
Run:  python3 reference/gen.py  -> web/data/seed/db.seed.json
"""
import json, math, random, datetime as dt, os, sys

SEED = 20261228
R = random.Random(SEED)
AS_OF = dt.date(2026, 12, 27)          # last full day in the data (a Sunday)
DAYS = 21
D0 = AS_OF - dt.timedelta(days=DAYS - 1)
OPEN, CLOSE = 6, 24                    # quick delivery hours (ASSUMPTION)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'web', 'data', 'seed', 'db.seed.json')
GRID = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/swish-planner/data/grid.json'

# ---------------------------------------------------------------- places
CH = [  # id, name, lat, lon, status, opened, base orders/day at maturity, manager
    ('CH01', 'Kondapur', 17.468, 78.353, 'live', '2026-05-20', 560, 'Ravi Teja K'),
    ('CH02', 'Narsingi', 17.394, 78.364, 'live', '2026-05-24', 520, 'Sneha Reddy'),
    ('CH03', 'Jubilee Hills', 17.418, 78.409, 'live', '2026-05-28', 540, 'Arjun Rao'),
    ('CH04', 'Moosapet', 17.476, 78.418, 'ramping', '2026-09-14', 360, 'Pooja Nair'),
    ('CH05', 'Chandanagar', 17.500, 78.337, 'ramping', '2026-10-05', 330, 'Kiran Kumar'),
    ('CH06', 'Nizampet', 17.522, 78.375, 'ramping', '2026-10-19', 310, 'Divya S'),
    ('CH07', 'Tellapur', 17.471, 78.279, 'ramping', '2026-11-09', 260, 'Mahesh Goud'),
    ('CH08', 'Himayatnagar', 17.405, 78.495, 'ramping', '2026-11-23', 220, 'Farah Khan'),
]
LAUNCHES = [  # id, name, lat, lon, stage, entered stage (date), gate fields
    ('L01', 'Gachibowli', 17.440, 78.348, 'stock_in', '2026-12-23',
     dict(licences=True, cold_room=True, top_sku_pct=0.84, roster_pct=0.88, riders_confirmed=True)),
    ('L02', 'Manikonda', 17.405, 78.380, 'licences', '2026-11-28',
     dict(licences=False, cold_room=True, top_sku_pct=0.0, roster_pct=0.55, riders_confirmed=False)),
    ('L03', 'Kokapet', 17.395, 78.333, 'fit_out', '2026-12-12',
     dict(licences=False, cold_room=False, top_sku_pct=0.0, roster_pct=0.0, riders_confirmed=False)),
]
PARTNERS = [('P1', 'Partner A'), ('P2', 'Partner B')]   # fictional 3PLs

CATS = [  # name, n skus, price range, fresh?, temp, shelf days, demand weight
    ('Fruits', 50, (60, 420), True, 'ambient', 4, 1.3),
    ('Vegetables', 55, (25, 160), True, 'ambient', 4, 1.4),
    ('Leafy greens', 20, (20, 70), True, 'chilled', 2, 0.9),
    ('Dairy', 40, (30, 260), True, 'chilled', 7, 1.6),
    ('Bakery', 30, (45, 220), True, 'ambient', 4, 0.9),
    ('Eggs', 10, (70, 160), True, 'chilled', 10, 0.8),
    ('Staples', 90, (60, 650), False, 'ambient', 180, 1.0),
    ('Snacks & drinks', 75, (40, 350), False, 'ambient', 120, 1.0),
    ('Home & personal', 30, (90, 520), False, 'ambient', 365, 0.5),
]
SUPPLIERS = [('S%02d' % i, n) for i, n in enumerate([
    'Deccan Dairy Co', 'Greenfield Farms', 'Kaveri Organics', 'Sunrise Bakers', 'Golconda Grains',
    'Vista Produce', 'Lakeside Eggs', 'Pure Mill', 'Charminar Foods', 'Herb & Leaf',
    'Bluehill Snacks', 'CleanHome Labs', 'Orchard Lane', 'Anantha Agro'], 1)]
CAT_SUP = {'Fruits': ['S06', 'S13'], 'Vegetables': ['S02', 'S06', 'S14'], 'Leafy greens': ['S10', 'S02'],
           'Dairy': ['S01', 'S03'], 'Bakery': ['S04'], 'Eggs': ['S07'], 'Staples': ['S05', 'S08', 'S09'],
           'Snacks & drinks': ['S11', 'S09'], 'Home & personal': ['S12']}

NAMES = {
    'Fruits': ['Shimla apple', 'Kinnaur apple', 'Robusta banana', 'Yelakki banana', 'Avocado Hass', 'Persimmon', 'Kiwi', 'Pomegranate', 'Papaya', 'Pear', 'Dragon fruit', 'Guava', 'Orange Nagpur', 'Mosambi', 'Grapes green', 'Grapes black', 'Blueberry', 'Strawberry', 'Muskmelon', 'Watermelon'],
    'Vegetables': ['Tomato', 'Onion', 'Potato', 'Carrot', 'Beans', 'Capsicum', 'Cucumber', 'Bottle gourd', 'Brinjal', 'Okra', 'Cauliflower', 'Broccoli', 'Zucchini', 'Ginger', 'Garlic', 'Green chilli', 'Sweet corn', 'Mushroom', 'Beetroot', 'Pumpkin'],
    'Leafy greens': ['Spinach', 'Coriander', 'Mint', 'Methi', 'Lettuce iceberg', 'Kale', 'Curry leaves', 'Spring onion', 'Gongura', 'Amaranth'],
    'Dairy': ['A2 cow milk 500ml', 'A2 cow milk 1L', 'Buffalo milk 500ml', 'Curd 400g', 'Greek yogurt', 'Paneer 200g', 'Malai paneer 200g', 'Butter 100g', 'Ghee 500ml', 'Buttermilk', 'Cheese slices', 'Mozzarella', 'Fresh cream', 'Lassi'],
    'Bakery': ['Sourdough loaf', 'Whole wheat bread', 'Multigrain bread', 'Pav', 'Croissant', 'Bagel', 'Brioche buns', 'Focaccia', 'Rusk', 'Cookies oat'],
    'Eggs': ['Farm eggs 6', 'Farm eggs 12', 'Brown eggs 6', 'Free range eggs 6'],
    'Staples': ['Sona masoori rice 5kg', 'Basmati rice 1kg', 'Stone-ground atta 5kg', 'Toor dal 1kg', 'Moong dal 1kg', 'Chana dal 1kg', 'Groundnut oil 1L', 'Sesame oil 1L', 'Jaggery 1kg', 'Rock salt', 'Ragi flour', 'Jowar flour', 'Poha', 'Rava', 'Turmeric', 'Chilli powder', 'Coriander powder', 'Honey 500g'],
    'Snacks & drinks': ['Makhana', 'Millet chips', 'Trail mix', 'Dark chocolate', 'Peanut butter', 'Granola', 'Cold-pressed juice', 'Coconut water', 'Kombucha', 'Green tea', 'Filter coffee', 'Muesli', 'Protein bar', 'Khakhra'],
    'Home & personal': ['Dish wash gel', 'Floor cleaner', 'Laundry liquid', 'Hand wash', 'Shampoo', 'Body wash', 'Toothpaste', 'Bamboo toothbrush'],
}
COST_RATIO = 0.72   # cost of goods as a share of selling price (ASSUMPTION)

# hour curve, share of the day's quick orders by hour 06..23 (ASSUMPTION from Dec research)
HOURW = [3.5, 4.5, 6.0, 6.5, 6.0, 5.5, 4.0, 3.5, 3.0, 3.5, 5.0, 7.0, 9.5, 10.5, 10.0, 6.0, 3.5, 2.5]
assert len(HOURW) == CLOSE - OPEN
HOURW = [w / sum(HOURW) for w in HOURW]
KMH = {6: 30, 7: 28, 8: 23, 9: 22, 10: 24, 11: 25, 12: 25, 13: 25, 14: 25, 15: 24, 16: 23, 17: 21,
       18: 20, 19: 20, 20: 21, 21: 23, 22: 26, 23: 28}   # two-wheeler km/h by hour (TomTom Hyderabad car speeds x ~1.3 plus off-peak, ASSUMPTION)

def hav(a, b, c, d):
    p = math.pi / 180
    x = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))

def lognorm(med, sig):
    return med * math.exp(R.gauss(0, sig))

def pois(lam):
    if lam > 60:
        return max(0, int(round(R.gauss(lam, math.sqrt(lam)))))
    L, k, p = math.exp(-lam), 0, 1.0
    while True:
        p *= R.random()
        if p <= L: return k
        k += 1

# ---------------------------------------------------------------- grid cells per ClubHouse
G = json.load(open(GRID))
F = G['fields']; I = {k: i for i, k in enumerate(F)}
cells = G['cells']
catch = {}
for c in CH:
    near = []
    for j, x in enumerate(cells):
        d = hav(c[2], c[3], x[0], x[1])
        if d <= 3.6 and (x[I['home_m2']] + x[I['work_m2']]) > 0 and x[I['snap_m']] < 250:
            circ = sum(x[I['circ6x100']]) / 600.0
            near.append((j, d, (x[I['home_m2']] + 0.3 * x[I['work_m2']]) * math.exp(-d / 1.6), min(circ, 1.7), x[I['micro']]))
    catch[c[0]] = near
used_cells = sorted({j for v in catch.values() for j, *_ in v})
cell_out = [[round(cells[j][0], 5), round(cells[j][1], 5), G['micros'][cells[j][I['micro']]] if cells[j][I['micro']] is not None else ''] for j in used_cells]
cell_ix = {j: k for k, j in enumerate(used_cells)}

def pick_cell(chid):
    v = catch[chid]
    tot = sum(w for _, _, w, _, _ in v)
    r = R.random() * tot
    for j, d, w, circ, _ in v:
        r -= w
        if r <= 0: return j, d, circ
    j, d, w, circ, _ = v[-1]; return j, d, circ

# ---------------------------------------------------------------- SKUs
skus = []
for cat, n, (lo, hi), fresh, temp, shelf, w in CATS:
    base = NAMES[cat]
    for k in range(n):
        nm = base[k % len(base)] + ('' if k < len(base) else ' ' + ['premium', 'organic', 'family pack', 'small'][(k // len(base) - 1) % 4])
        price = round(math.exp(R.uniform(math.log(lo), math.log(hi))))
        pop = w * (1.0 / (1 + k)) ** 0.75
        skus.append(dict(id='K%03d' % (len(skus) + 1), name=nm, cat=cat, price=price, fresh=fresh, temp=temp,
                         shelf=shelf, sup=R.choice(CAT_SUP[cat]), pop=pop))
# Shrink is reported in four groups. Three carry almost all of it (fruit and veg, dairy and eggs, bakery);
# everything packaged sits in Others. Each SKU also gets a subcategory for the drill-down.
GROUP = {'Fruits': 'Fruits & vegetables', 'Vegetables': 'Fruits & vegetables', 'Leafy greens': 'Fruits & vegetables',
         'Dairy': 'Dairy & eggs', 'Eggs': 'Dairy & eggs', 'Bakery': 'Bakery',
         'Staples': 'Others', 'Snacks & drinks': 'Others', 'Home & personal': 'Others'}
def subcat(cat, name):
    n = name.lower()
    if cat == 'Leafy greens': return 'Leafy greens & herbs'
    if cat == 'Fruits': return 'Berries & exotic' if any(w in n for w in ('berry', 'avocado', 'kiwi', 'dragon', 'persimmon')) else 'Fruits'
    if cat == 'Vegetables': return 'Mushroom & salad veg' if any(w in n for w in ('mushroom', 'zucchini', 'broccoli', 'cucumber')) else 'Vegetables'
    if cat == 'Dairy':
        if 'milk' in n or 'buttermilk' in n or 'lassi' in n: return 'Milk & milk drinks'
        if 'curd' in n or 'yogurt' in n: return 'Curd & yogurt'
        if 'paneer' in n or 'cheese' in n or 'mozzarella' in n: return 'Paneer & cheese'
        return 'Butter, ghee & cream'
    if cat == 'Eggs': return 'Eggs'
    if cat == 'Bakery':
        if any(w in n for w in ('croissant', 'focaccia', 'brioche')): return 'Pastry & speciality'
        if any(w in n for w in ('rusk', 'cookies')): return 'Rusk & cookies'
        if any(w in n for w in ('pav', 'bagel')): return 'Buns & pav'
        return 'Breads'
    return {'Staples': 'Staples', 'Snacks & drinks': 'Snacks & drinks', 'Home & personal': 'Personal & home care'}[cat]
for s in skus: s['group'] = GROUP[s['cat']]; s['sub'] = subcat(s['cat'], s['name'])
# Where spoilage is found: opening QC at 06:30 (overnight decay), the 13:00 sweep of fast-turning fresh (greens, berries,
# bakery), or closing QC at 21:00 (won't last the night, or hits its date). HYPOTHESIS, tuned to how each kind of item
# fails: greens wilt overnight, dairy runs out of date. No operator publishes these splits.
AM_SHARE = {'Leafy greens': 0.5, 'Fruits': 0.4, 'Vegetables': 0.45, 'Dairy': 0.2, 'Eggs': 0.35, 'Bakery': 0.3}
MID_SHARE = {'Leafy greens': 0.2, 'Fruits': 0.15, 'Vegetables': 0.1, 'Dairy': 0.05, 'Eggs': 0.0, 'Bakery': 0.25}

# Paneer gets a named supplier for the story
PANEER = next(s['id'] for s in skus if s['name'] == 'Paneer 200g')
for s in skus:
    if s['id'] == PANEER: s['sup'] = 'S01'
totpop = sum(s['pop'] for s in skus)
top300 = set(s['id'] for s in sorted(skus, key=lambda s: -s['pop'])[:300])

# ---------------------------------------------------------------- calendar and events
days = [D0 + dt.timedelta(days=i) for i in range(DAYS)]
RAIN = {(dt.date(2026, 12, 22), h) for h in (18, 19, 20)}          # unseasonal evening shower
XMAS = dt.date(2026, 12, 24)                                        # Christmas eve evening rush
P2_NOSHOW_FROM = AS_OF - dt.timedelta(days=6)                        # Partner B no-shows, last 7 days
PANEER_DAY = AS_OF - dt.timedelta(days=2)                            # bad paneer lot arrives
GREENS_OVER = {'CH02', 'CH07'}                                       # leafy greens over-ordered

def ramp(c, d):
    opened = dt.date.fromisoformat(c[5])
    age = (d - opened).days
    return min(1.0, 0.45 + 0.55 * age / 75.0) if age >= 0 else 0.0

def day_mult(d):
    m = 1.12 if d.weekday() >= 5 else 1.0
    return m * (1 + 0.004 * (d - D0).days)

# ---------------------------------------------------------------- riders and shifts
riders = []
for c in CH:
    for pid, _ in PARTNERS:
        for k in range(12 if pid == 'P1' else 8):
            riders.append(dict(id='R%03d' % (len(riders) + 1), ch=c[0], partner=pid))

orders = []          # columnar later
rider_hours = []     # ch, date, hour, partner, requested, logged_in
pick_shifts = []     # ch, date, shift, rostered, present, picker_hours, overtime_h
SHIFTS = [('S1', 6, 14), ('S2', 14, 22), ('S3', 18, 24)]
PICK_LPM = 1.9       # lines picked per picker-minute (ASSUMPTION ~114 lines an hour)
oid = 0
for d in days:
    for c in CH:
        chid = c[0]
        n_day = pois(c[6] * ramp(c, d) * day_mult(d))
        if n_day == 0: continue
        # hourly orders
        hw = HOURW[:]
        if d == XMAS:
            for h in (18, 19, 20, 21): hw[h - OPEN] *= 1.5
        if (d, 18) in RAIN and chid == 'CH03':
            for h in (18, 19, 20): hw[h - OPEN] *= 1.35
        s = sum(hw); hw = [x / s * (1.08 if d == XMAS else 1.0) for x in hw]
        per_h = [pois(n_day * x) for x in hw]
        # pickers: rostered per shift from the planned day, present with absence
        plan = c[6] * ramp(c, d) * day_mult(d)
        for sid, a, b in SHIFTS:
            share = sum(HOURW[h - OPEN] for h in range(a, b))
            need = plan * share * 10.6 / (PICK_LPM * 60 * (b - a)) / 0.75
            rost = max(2, math.ceil(need))
            absent = sum(1 for _ in range(rost) if R.random() < (0.08 if chid != 'CH06' else 0.17))
            present = rost - absent
            ot = round(max(0, R.gauss(0.6 if absent else 0.1, 0.4)), 1)
            pick_shifts.append([chid, d.isoformat(), sid, rost, present, round(present * (b - a) * 0.92, 1), ot])
        for h in range(OPEN, CLOSE):
            n = per_h[h - OPEN]
            # riders: requested from plan, logged in with no-shows
            exp_orders = plan * HOURW[h - OPEN]
            cycle = 27 + (6 if h in (18, 19, 20) else 0)
            need = max(2, math.ceil(exp_orders * cycle / 60 / 1.3))
            req = {'P1': math.ceil(need * 0.6), 'P2': need - math.ceil(need * 0.6)}
            logged = {}
            for pid in ('P1', 'P2'):
                ns = 0.05 if pid == 'P1' else 0.07
                if pid == 'P2' and d >= P2_NOSHOW_FROM and 19 <= h <= 21 and chid in ('CH05', 'CH06', 'CH01'):
                    ns = 0.45
                if (d, h) in RAIN: ns += 0.08 if chid != 'CH03' else 0.2
                logged[pid] = sum(1 for _ in range(req[pid]) if R.random() > ns)
                rider_hours.append([chid, d.isoformat(), h, pid, req[pid], logged[pid]])
            avail = max(0.5, (logged['P1'] + logged['P2']) * 60 * 1.3 / cycle)
            util = n / avail
            pickers = None
            for sid, a, b in SHIFTS:
                if a <= h < b:
                    ps = [p for p in pick_shifts if p[0] == chid and p[1] == d.isoformat() and p[2] == sid][0]
                    pickers = (pickers or 0) + ps[4]
            pick_util = n * 10.6 / max(1, pickers * PICK_LPM * 60 * 0.92)
            for _ in range(n):
                oid += 1
                minute = h * 60 + R.random() * 60
                cell, dk, circ = pick_cell(chid)
                road = dk * circ + 0.25
                lines = max(1, int(round(R.gauss(10.6, 3.2))))
                value = round(lines * lognorm(112, 0.25))
                pick = lines / PICK_LPM * lognorm(1, 0.2) + max(0, (pick_util - 0.75)) * 9 * R.random()
                qc = lognorm(1.4, 0.3)
                rain = (d, h) in RAIN
                wait = lognorm(2.2, 0.45) + max(0, util - 0.8) * 14 * R.random() + ((7 if chid == 'CH03' else 2) if rain else 0) * R.random()
                kmh = KMH[h] * ((0.72 if chid == 'CH03' else 0.88) if rain else 1.0)
                ride = road / kmh * 60 * lognorm(1, 0.15)
                door = lognorm(2.4 if R.random() < 0.7 else 1.2, 0.35)
                total = pick + qc + wait + ride + door
                partner = 'P1' if R.random() < 0.62 else 'P2'
                eta = 20 if road < 2 else (25 if road < 3.2 else 30)
                if rain or util > 1.05: eta += 5
                chilled = R.random() < 0.55
                dwell = (qc + wait + ride + door + lognorm(3, 0.5)) if chilled else 0
                miss = 1 if R.random() < 0.012 * (1.6 if chid == 'CH06' else 1) else 0
                wrong = 1 if R.random() < 0.005 else 0
                subbed = 1 if R.random() < 0.03 else 0
                orders.append(['O%06d' % oid, chid, d.isoformat(), round(minute, 1), cell_ix[cell], round(road, 2),
                               lines, value, partner, round(pick, 1), round(qc, 1), round(wait, 1), round(ride, 1),
                               round(door, 1), eta, 1 if rain else 0, 1 if chilled else 0, round(dwell, 1),
                               miss, wrong, subbed])

# ---------------------------------------------------------------- stock, wastage, lots, counts
stock = []      # ch, date, sku, demand, sent, sold, stockout_h, wo_qc (rejected at the door), wo_am (opening QC), wo_mid (13:00 sweep), wo_pm (closing QC), wo_damage, wo_quality (customer refund)
lots = []       # lot, supplier, sku, ch, date, qty, rejected, reason
counts = []     # ch, date, sku, system_qty, counted_qty
lot_n = 0
orders_by = {}
for o in orders: orders_by[(o[1], o[2])] = orders_by.get((o[1], o[2]), 0) + 1
for c in CH:
    chid = c[0]
    on_hand = {s['id']: 0.0 for s in skus}
    for d in days:
        n_ord = orders_by.get((chid, d.isoformat()), 0)
        plan = c[6] * ramp(c, d) * day_mult(d)
        for s in skus:
            rate = n_ord * 10.6 * s['pop'] / totpop
            fc = plan * 10.6 * s['pop'] / totpop
            demand = pois(rate)
            if s['fresh']:
                mult = 1.03 if s['cat'] in ('Dairy', 'Eggs') else 1.08   # dairy is ordered tighter: dated stock, steady demand
                if s['cat'] == 'Leafy greens' and chid in GREENS_OVER: mult = 1.65
                sent = int(round(fc * mult + R.gauss(0, 0.6)))
                sent = max(0, sent)
            else:
                par = fc * 4
                sent = int(max(0, round(par - on_hand[s['id']]))) if on_hand[s['id']] < fc * 1.5 else 0
            rej = 0; reason = ''
            story = s['id'] == PANEER and d == PANEER_DAY and chid in ('CH01', 'CH03', 'CH05')
            if sent > 0 and (story or R.random() < (0.35 if s['fresh'] else 0.05)):
                lot_n += 1
                bad = 0.02 if s['fresh'] else 0.0
                if story:
                    sent = max(sent, 12)
                    bad = 0.62; reason = 'sour smell, swollen pack'
                rej = sum(1 for _ in range(sent) if R.random() < bad)
                if rej and not reason: reason = R.choice(['bruised', 'past best-by on arrival', 'temperature on arrival', 'wilted'] if s['fresh'] else ['damaged carton'])
                lots.append(['LT%05d' % lot_n, s['sup'], s['id'], chid, d.isoformat(), sent, rej, reason])
            good_in = sent - rej
            avail = on_hand[s['id']] + good_in
            sold = min(demand, int(avail))
            so_h = 0.0
            if demand > avail and demand > 0:
                so_h = round((1 - avail / demand) * (CLOSE - OPEN) * R.uniform(0.6, 1.0), 1)
            left = avail - sold
            wo_exp = 0; wo_dmg = 0; wo_q = 0
            if s['fresh']:
                spoil = min(1.0, 0.8 / s['shelf'] * (1.4 if s['cat'] == 'Leafy greens' else 1.0))
                wo_exp = int(round(left * spoil * R.uniform(0.7, 1.0)))
                left -= wo_exp
            else:
                wo_exp = 1 if left > 0 and R.random() < 0.004 else 0
                left -= wo_exp
            if left > 0 and R.random() < 0.02: wo_dmg = 1; left -= 1
            if sold > 0 and R.random() < (0.012 if s['fresh'] else 0.002): wo_q = 1
            if story:
                wo_q = max(wo_q, 3)
            on_hand[s['id']] = max(0.0, left)
            wo_am = int(round(wo_exp * AM_SHARE.get(s['cat'], 0.0)))      # deterministic split, no extra random draws
            wo_mid = min(wo_exp - wo_am, int(round(wo_exp * MID_SHARE.get(s['cat'], 0.0))))
            stock.append([chid, d.isoformat(), s['id'], demand, sent, sold, so_h, rej, wo_am, wo_mid, wo_exp - wo_am - wo_mid, wo_dmg, wo_q])
        if d.weekday() == 6:   # weekly cycle count of 20% of SKUs, on Sunday night
            for s in R.sample(skus, 80):
                sysq = round(on_hand[s['id']])
                shrink = 0.06 if chid == 'CH04' else 0.015
                cnt = max(0, sysq - (1 if R.random() < shrink * max(1, sysq) else 0) - (1 if R.random() < 0.01 else 0))
                counts.append([chid, d.isoformat(), s['id'], sysq, cnt])

# ---------------------------------------------------------------- Mornings
subs = []        # subscription households per ClubHouse with a cell and drop size
for c in CH:
    # households on Mornings differ by locality: gated-community belts subscribe more
    dens = {'CH01': 1.15, 'CH02': 0.9, 'CH03': 1.05, 'CH04': 0.85, 'CH05': 1.1, 'CH06': 0.8, 'CH07': 1.2, 'CH08': 0.75}[c[0]]
    n = int(140 * dens * ramp(c, AS_OF)) if c[4] == 'live' else int(70 * dens * ramp(c, AS_OF))
    for k in range(n):
        cell, dk, circ = pick_cell(c[0])
        subs.append(['M%04d' % (len(subs) + 1), c[0], cell_ix[cell], round(dk * circ + 0.25, 2), R.choice([1, 1, 2, 2, 3])])
drops = []       # ch, date, sub, slot_end_min, delivered_min (minutes after midnight), cause
for d in days:
    for sb in subs:
        if R.random() < 0.18: continue   # skipped day
        late = R.random()
        cause = ''
        if late < 0.03: cause = 'stock not at ClubHouse'
        elif late < 0.055: cause = 'rider late'
        elif late < 0.065: cause = 'address or gate'
        # a missed drop lands after the slot ends; an on-time one anywhere inside the slot
        dm = 8 * 60 + 3 + R.random() * 42 if cause else 6 * 60 + R.random() * 118
        drops.append([sb[1], d.isoformat(), sb[0], 8 * 60, round(dm), cause])

# ---------------------------------------------------------------- messages
TPL = [
    ('late_delivery', 'customer', ['Order {o} still not here, it has been 45 min', 'Delivery bahut late hai, {o} kab aayega?', 'ETA showed 25 min, now 50. Order {o}']),
    ('missing_item', 'customer', ['Paid for curd but not in the bag. {o}', 'Item missing in {o}, coriander nahi aaya', '2 items missing from order {o}']),
    ('wrong_item', 'customer', ['Got brown eggs instead of farm eggs, {o}', 'Wrong bread delivered in {o}']),
    ('quality_produce', 'customer', ['Spinach was yellow and wilted, {o}', 'Avocado completely black inside. Order {o}', 'Tomatoes were squashed, {o}']),
    ('quality_dairy', 'customer', ['Paneer smelled sour, pack was swollen. {o}', 'Paneer kharab tha, bilkul khatta. {o}', 'Milk curdled on boiling, {o}']),
    ('cold_chain', 'customer', ['Milk was warm when it arrived, {o}', 'Butter came melted, cold bag not used. {o}']),
    ('rider_behaviour', 'customer', ['Rider was rude and left the bag at the gate. {o}', 'Delivery boy did not call, left at security']),
    ('rider_shortage', '3pl_hub', ['{p}: 4 riders short at {ch} for 7 to 9 pm slot', '{p} hub: aaj evening riders kam hain {ch} pe', '{p}: cannot cover {ch} 8 pm peak, 3 no-shows']),
    ('rider_shortage', 'shift_lead', ['{ch}: 12 orders waiting, only 3 riders on ground', 'Riders nahi aa rahe {ch} pe, orders pile up', '{ch} evening: rider wait over 15 min']),
    ('stockout', 'shift_lead', ['{ch}: A2 milk 1L out since 8 am', '{ch}: no avocados since morning run', 'Sourdough sold out by 10 at {ch}']),
    ('supplier_lot', 'shift_lead', ['{ch}: paneer lot from Deccan Dairy looks swollen, holding it', 'Paneer batch rejected at QC {ch}, khatta smell', '{ch}: Deccan Dairy paneer 40% rejected today']),
    ('mornings_missed', 'customer', ['Mornings milk did not come today', 'My 6am delivery came at 8:40, missed school tiffin', 'Mornings order skipped without message']),
    ('facility', 'shift_lead', ['{ch}: cold room compressor tripping again', '{ch} DG set not starting, power cut 20 min', '{ch}: chiller door seal broken']),
    ('none', 'customer', ['Loved the persimmons, thank you!', 'Super fresh veggies today', 'Great service as always']),
]
msgs = []
mi = 0
order_ids_by = {}
for o in orders: order_ids_by.setdefault((o[1], o[2]), []).append(o[0])
for d in days:
    for c in CH:
        k = pois(1.6 * ramp(c, d))
        for _ in range(k):
            typ, src, texts = R.choice(TPL[:7] + TPL[9:10] + TPL[11:14] + TPL[13:14] * 2)
            if typ == 'quality_dairy' and R.random() < 0.7: typ, src, texts = TPL[3]
            ids = order_ids_by.get((c[0], d.isoformat()), ['O000000'])
            o = R.choice(ids)
            t = R.choice(texts).format(o=o, ch=c[1], p='Partner B')
            mi += 1
            msgs.append(['MS%04d' % mi, d.isoformat(), round(R.uniform(7, 23), 2), src, c[0], t, o if '{o}' in ''.join(texts) else ''])
# story messages
for chid in ('CH01', 'CH03', 'CH05'):
    nm = [c[1] for c in CH if c[0] == chid][0]
    mi += 1; msgs.append(['MS%04d' % mi, PANEER_DAY.isoformat(), 9.3, 'shift_lead', chid, f'{nm}: paneer lot from Deccan Dairy looks swollen, holding it', ''])
    for _ in range(2):
        o = R.choice(order_ids_by[(chid, PANEER_DAY.isoformat())])
        mi += 1; msgs.append(['MS%04d' % mi, PANEER_DAY.isoformat(), round(R.uniform(12, 21), 2), 'customer', chid, f'Paneer smelled sour, pack was swollen. {o}', o])
for d in days[-7:]:
    for chid in ('CH05', 'CH06'):
        nm = [c[1] for c in CH if c[0] == chid][0]
        if R.random() < 0.8:
            mi += 1; msgs.append(['MS%04d' % mi, d.isoformat(), round(R.uniform(19, 21), 2), '3pl_hub', chid, f'Partner B: 4 riders short at {nm} for 7 to 9 pm slot', ''])
mi += 1; msgs.append(['MS%04d' % mi, '2026-12-22', 19.4, 'shift_lead', 'CH03', 'Jubilee Hills: heavy shower, riders sheltering, 20 orders waiting', ''])
# story: one chiller vendor's compressors failing at three ClubHouses on the last morning (no random draws, so nothing else moves)
mi += 1; msgs.append(['MS%04d' % mi, AS_OF.isoformat(), 10.2, 'shift_lead', 'CH08', 'Himayatnagar: cold room compressor tripping again', ''])
mi += 1; msgs.append(['MS%04d' % mi, AS_OF.isoformat(), 11.1, 'shift_lead', 'CH03', 'Jubilee Hills: cold room at 9 degrees since morning, compressor tripping', ''])
mi += 1; msgs.append(['MS%04d' % mi, AS_OF.isoformat(), 12.4, 'shift_lead', 'CH06', 'Nizampet: dairy chiller not cooling, moved milk to the walk-in', ''])
msgs.sort(key=lambda m: (m[1], m[2]))

# ---------------------------------------------------------------- write
def cols(names, rows): return {'cols': names, 'rows': rows}
db = {
    'meta': {'seed_as_of': AS_OF.isoformat(), 'days': DAYS, 'from': D0.isoformat(), 'isDemo': True, 'city': 'Hyderabad',
             'open': OPEN, 'close': CLOSE, 'rain': sorted([[d.isoformat(), h] for d, h in RAIN]), 'seed': SEED,
             'note': 'FICTIONAL demo data. Locations from a third-party tracker, unverified. Not FirstClub data.'},
    'clubhouses': [dict(id=c[0], name=c[1], lat=c[2], lon=c[3], status=c[4], opened=c[5], target=c[6], manager=c[7]) for c in CH],
    'launches': [dict(id=l[0], name=l[1], lat=l[2], lon=l[3], stage=l[4], entered=l[5], gate=l[6]) for l in LAUNCHES],
    'partners': [dict(id=p, name=n) for p, n in PARTNERS],
    'suppliers': [dict(id=s, name=n) for s, n in SUPPLIERS],
    'skus': [dict(id=s['id'], name=s['name'], cat=s['cat'], price=s['price'], fresh=s['fresh'], temp=s['temp'], shelf=s['shelf'], sup=s['sup'], group=s['group'], sub=s['sub'], top=s['id'] in top300) for s in skus],
    'cells': cell_out,
    'orders': cols(['id', 'ch', 'date', 'min', 'cell', 'km', 'lines', 'value', 'partner', 'pick', 'qc', 'wait', 'ride', 'door', 'eta', 'rain', 'chilled', 'dwell', 'missing', 'wrong', 'subbed'], orders),
    'rider_hours': cols(['ch', 'date', 'hour', 'partner', 'requested', 'logged'], rider_hours),
    'pick_shifts': cols(['ch', 'date', 'shift', 'rostered', 'present', 'picker_hours', 'overtime'], pick_shifts),
    'stock': cols(['ch', 'date', 'sku', 'demand', 'sent', 'sold', 'stockout_h', 'wo_qc', 'wo_am', 'wo_mid', 'wo_pm', 'wo_damage', 'wo_quality'], stock),
    'lots': cols(['lot', 'sup', 'sku', 'ch', 'date', 'qty', 'rejected', 'reason'], lots),
    'counts': cols(['ch', 'date', 'sku', 'system', 'counted'], counts),
    'subs': cols(['id', 'ch', 'cell', 'km', 'items'], subs),
    'drops': cols(['ch', 'date', 'sub', 'slot_end', 'at', 'cause'], drops),
    'messages': cols(['id', 'date', 'hour', 'from', 'ch', 'text', 'order'], msgs),
    'issues': [], 'flags': [], 'outbox': [], 'activity': [], 'settings': {},
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(db, open(OUT, 'w'), separators=(',', ':'))
print('orders', len(orders), 'stock rows', len(stock), 'lots', len(lots), 'drops', len(drops), 'msgs', len(msgs),
      'cells', len(cell_out), 'MB', round(os.path.getsize(OUT) / 1e6, 1))
