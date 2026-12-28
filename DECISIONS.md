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
