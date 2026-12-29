# Decisions

Every judgement call and deviation from `firstclub/01-ops-engine-brief-and-spec.md`, with the reason.

## Data and facts

1. **All ClubHouse, partner, supplier and people names are fictional.** ClubHouse coordinates come from one public store tracker that could not be verified; 4 of the 8 match localities in FirstClub job posts (Hafeezpet, Tellapur, Moosapet, Narsingi). The UI says this on every page.
2. **Mornings window defaults to 6 to 8 am, not 4 to 6.** The only source for 4 to 6 is one Play Store review; FirstClub publishes no window. All three windows are a toggle.
3. **3PL partners are "Partner A" and "Partner B".** Inc42 (Sep 2025) named Shadowfax as the rider supplier; the current JD says "3PLs". Naming a real 3PL in a demo with invented no-show numbers would be unfair to them.
4. **Contract terms are assumptions:** 92% fill rate, ₹300 a missing rider, ₹140 a rider-hour. Editable in Settings.
5. **Cost ratio 72% of price** turns lost sales and write-offs into rupees at cost. FY26 materials ÷ revenue is 84% (₹53.9 Cr ÷ ₹64 Cr), but that includes a loss-making growth year; 72% is an assumed steady-state gross margin of 28%.

## Formulas

6. **Picking score uses orders picked right (good 99%, bad 96%),** not order lines (spec said 99.5 / 97% on lines). An order with one wrong item is the customer's experience; line accuracy flatters a 10 to 11 item basket.
7. **Rider-short gap is averaged over the bad days only.** Averaged over all 7 days it rounded to 0 and hid the problem.
8. **Rounding follows Python (banker's rounding on exact ties).** The TS engine is tested against `reference/acceptance.json`; `pyRound` reads the exact binary value so 22.15 and 20.25 round the way Python does.
9. **Supplier batch flag needs at least 5 rejected units** as well as 25%+ rejected, so one bad pack in a 3-unit lot does not raise a city-wide flag.
10. **Complaint patterns need 3+ ClubHouses and 5+ issues in 7 days,** and issues already explained by a data flag (paneer batch, Partner B, rain) are left out. Looser rules turned noise into patterns.
11. **Rain is one flag per spell,** listing every ClubHouse under 75% in 30 min, not one flag per ClubHouse.
12. **Today queue reserves 3 slots for the most overdue issues** (hours past SLA, not age), placed after the promise tiers and skipping issues already listed as evidence on a pattern.

## Review round 1 (fresh reviewer, 7 findings, all fixed)

20. **3PL penalty is measured per partner, per ClubHouse, for the week,** not per ClubHouse-hour. Per hour, one no-show out of 5 riders was 80% fill, so the 92% contract had no tolerance and the good partner owed ₹81,600. Now Partner A owes ₹0 and Partner B 118 riders × ₹300 = ₹35,400. Shown as money to claim, not as a loss.
21. **Tier 1 means one cause at 3+ ClubHouses.** Inside it, food safety first, then riders, then stock. Leafy greens over-ordering (2 ClubHouses) moved to tier 3. The paneer lot now counts quality refunds at price as well as rejected units at cost.
22. **Late-delivery issues from past days are closed in the seed** with the apology credit noted: the order has long since been delivered.
23. **Rain table shows the whole-spell figure the flag uses,** next to the hourly ones, so headline, table and Outbox alert agree.
24. **Missed Mornings drops carry a cause only when late;** the cause total now equals late drops. Subscriber counts vary by locality. The clash tile became "shared with quick delivery": hours of overlap and quick orders landing in them.
25. **One under-30 colour scale everywhere** (green 90%+, red at 85% or below), separate from the health score lines (95/80). Health bands are green 80+, amber 70+, red below, so Nizampet and Tellapur show red.
26. **Pickers needed use a standard 90 lines a picker-hour** (assumption) instead of this week's realised rate, which made need exceed presence by construction. Charts show the four ClubHouses with the most short hours.
27. **Copy:** the 18.6% is labelled as our calculation from Entrackr's two numbers; the StartupTalky timeline is stated as the article gives it, without a firm six-month claim.

## Rework round (PV feedback, 29 Dec)

28. **Launches is the front page,** then ClubHouses, then Promise. Hyderabad is heading from 8 to about 25 ClubHouses, so what opens next is the first question of the day. Today's queue moved to /today.
29. **Map-first layout** on Launches, ClubHouses and Promise: the map takes about 70% of the width, places sit beside it as collapsible rows, sorted weakest first. Markers open their row. Top bar replaces the sidebar to give the map the width.
30. **Titles are findings,** computed from the data ("Nizampet and Tellapur are in the red..."), not section names. Boxes, shadows and uppercase labels are gone; sections are separated by a hairline.
31. **Shrink is split by the step where it is found:** rejected at the door (charged back to the supplier, shown but not counted as the ClubHouse's loss), morning check (overnight decay), floor damage, evening check (won't last the night or hits its date), quality refunds (at price, not cost), and the weekly count gap (kept separate from write-offs). The generator splits each fresh write-off between the morning and evening checks by a fixed share per category (greens 60% morning, dairy 20%), so no random draws changed and every other number stayed put.
32. **Four category groups:** fruits and vegetables, dairy and eggs, bakery, and Others (staples, snacks and drinks, personal and home care). No meat: nothing found shows FirstClub selling it. Each group has its own good and bad line, and subcategories are ranked by money lost above the line, because a leafy green and a bag of rice do not age the same way.
33. **Fresh write-off % now uses what passed inbound QC as the base** (sent minus rejected at the door), and excludes door rejects from the loss. Health scores moved slightly as a result.
34. Three fresh checks a day, not two: opening QC 06:30, midday sweep 13:00, closing QC 21:00, plus a weekly cycle count. The midday sweep covers what turns fastest (greens, berries, bakery). Check times and split come from the shrinkage research in reference notes; in the seed each category's expiry write-off is split by fixed shares (AM_SHARE, MID_SHARE in gen.py).
35. Each group is judged against its own line, set at the low end of what mature grocers run: FnV 8%, leafy greens and herbs 15%, dairy and eggs 3%, bakery 6%, others 0.5%. Ranking inside a group is by rupees above the line (written off minus line times arrived), so a big cheap loss can outrank a high percentage on a small base.
36. Reading the step: loss found at opening QC points at buying and storage (stock arrived too old, or the cold room let it down overnight); loss at closing QC points at selling (more was sent than sells). This is the reasoning line on each ClubHouse.
37. Dairy recalibrated: shelf life 7 days and a tighter order multiplier (1.03 against 1.08 for the rest), because 7% dairy write-off is not believable for a subscription milk business. Bakery shelf life 4 days. The RNG stream moved as a result: stories are unchanged, values changed (leafy over-order now Rs 54,973, paneer lot Rs 6,475).
38. Benchmark shown is Blinkit's reported ~1.8% of order value lost to expiry, damage, theft and transit (Q1 FY27 shareholder letter, via Inc42 and Entrackr). It is all categories and a far bigger network, so it is context, not a target.
39. Cold-room rule: facility or cold-chain issues whose text names a cold room, chiller or compressor cluster as one pattern. At 3+ ClubHouses with 3+ open issues it is systemic and goes first in Today, above lots and 3PL, because it is food safety. Seed adds two cold-room reports on the last morning (no random draws) and keeps today's cold-room reports open, so the story shows.
40. Byline and ask: the Launches page carries who built this and a 20-minute ask; every page footer carries the byline and code link. No claim about FirstClub that is not sourced; launch count framed as what FirstClub has talked about publicly (StartupTalky, Jun 2026).
41. Phone: category rows show four columns (name, arrived, written off, %); the per-step split is desktop only. Wide tables scroll sideways inside their card.
42. Review round 2 (fresh reviewer as FirstClub's founder): the pitch and ask now sit under the Launches headline, not below the fold; one written-off figure everywhere (opening + midday + closing + damage), refunds shown apart; 'ramping' shown as 'opened <date>, still below target' so it no longer reads as a launch past its ramp limit; pattern and tier rules on How it works now match the code (over-sending one item flags at 2+ ClubHouses, tier 1 ordered cold rooms, batches, 3PL); every queue row's first reason says why it ranks there; place names draw at fractional zoom and stay off markers; the 18.6% and Blinkit comparison removed from the lede (different bases), Blinkit kept as a footnote with its base stated. Rejected: cutting the How it works source table, which already cites each claim the reviewer called unsourced.

## Known gaps

- Mornings window switch moves route time, cost and overlap, not riders: every window is 2 hours and all routes fit. A real lever would be letting 4 to 6 am riders roll into the 6 am quick shift.
- Write-off by category can differ from the total by ₹1 (per-row rounding).
- Not every table cell has an (i); tiles and formulas do.

## Demo story

13. Rain on 22 Dec hits Jubilee Hills hardest; five ClubHouses fall under 75%. Earlier calibration had all eight failing, which made rain the only story.
14. Paneer: only the SKU "Paneer 200g", one lot each at Kondapur, Jubilee Hills and Chandanagar two days before the data ends.
15. Seeded issues: anything older than 2 days is resolved, plus most of the previous day's, leaving 13 open of which 9 past SLA. Earlier settings left 32 open, which read as a team that never closes anything.

## Build

16. **Netlify, not Vercel + Supabase.** PV's other planners are on Netlify; the mutable state (issues, flags, outbox, settings, launches) sits in Netlify Blobs. The big tables (65k orders, 67k stock rows) are read-only from the seed file, so they never need a database.
17. **CSV export only, no import.** Import matters when a real team plugs in its own data; for a demo it is a large surface with no viewer benefit.
18. **React strict mode off.** The base map loads ~4 MB asynchronously; the dev double-mount added layers to a removed Leaflet map. Production does not double-mount, so nothing is lost.
19. **AI is optional.** With `ANTHROPIC_API_KEY` set, new messages are classified by `claude-haiku-5-5` (override with `AI_MODEL_FAST`); without it, keyword rules in English, Hinglish and Telugu-English. Briefs and customer updates are templates either way.
