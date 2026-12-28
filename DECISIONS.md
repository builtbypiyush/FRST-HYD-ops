# Decisions

Every judgement call and deviation from `firstclub/01-ops-engine-brief-and-spec.md`, with the reason.

## Data and facts

1. **All ClubHouse, partner, supplier and people names are fictional.** ClubHouse coordinates come from one public store tracker that could not be verified; 4 of the 8 match localities in FirstClub job posts (Hafeezpet, Tellapur, Moosapet, Narsingi). The UI says this on every page.
2. **Mornings window defaults to 6 to 8 am, not 4 to 6.** The only source for 4 to 6 is one Play Store review; FirstClub publishes no window. All three windows are a toggle.
3. **3PL partners are "Partner A" and "Partner B".** Inc42 (Sep 2025) named Shadowfax as the rider supplier; the current JD says "3PLs". Naming a real 3PL in a demo with invented no-show numbers would be unfair to them.
4. **Contract terms are assumptions:** 92% fill rate, ₹300 per short rider-slot, ₹140 a rider-hour. Editable in Settings.
5. **Cost ratio 72% of price** turns lost sales and write-offs into rupees at cost. FY26 materials ÷ revenue is 84% (₹53.9 Cr ÷ ₹64 Cr), but that includes a loss-making growth year; 72% is an assumed steady-state gross margin of 28%.

## Formulas

6. **Picking score uses orders picked right (good 99%, bad 96%),** not order lines (spec said 99.5 / 97% on lines). An order with one wrong item is the customer's experience; line accuracy flatters a 10 to 11 item basket.
7. **Rider-short gap is averaged over the bad days only.** Averaged over all 7 days it rounded to 0 and hid the problem.
8. **Rounding follows Python (banker's rounding on exact ties).** The TS engine is tested against `reference/acceptance.json`; `pyRound` reads the exact binary value so 22.15 and 20.25 round the way Python does.
9. **Supplier batch flag needs at least 5 rejected units** as well as 25%+ rejected, so one bad pack in a 3-unit lot does not raise a city-wide flag.
10. **Complaint patterns need 3+ ClubHouses and 5+ issues in 7 days,** and issues already explained by a data flag (paneer batch, Partner B, rain) are left out. Looser rules turned noise into patterns.
11. **Rain is one flag per spell,** listing every ClubHouse under 75% in 30 min, not one flag per ClubHouse.
12. **Today queue reserves 3 slots for the oldest issues past SLA,** skipping issues already listed as evidence on a pattern, so the same paneer complaint does not appear twice.

## Demo story

13. Rain on 22 Dec hits Jubilee Hills hardest; five ClubHouses fall under 75%. Earlier calibration had all eight failing, which made rain the only story.
14. Paneer: only the SKU "Paneer 200g", one lot each at Kondapur, Jubilee Hills and Chandanagar two days before the data ends.
15. Seeded issues: anything older than 2 days is resolved, plus most of the previous day's, leaving 13 open of which 9 past SLA. Earlier settings left 32 open, which read as a team that never closes anything.

## Build

16. **Netlify, not Vercel + Supabase.** PV's other planners are on Netlify; the mutable state (issues, flags, outbox, settings, launches) sits in Netlify Blobs. The big tables (65k orders, 67k stock rows) are read-only from the seed file, so they never need a database.
17. **CSV export only, no import.** Import matters when a real team plugs in its own data; for a demo it is a large surface with no viewer benefit.
18. **React strict mode off.** The base map loads ~4 MB asynchronously; the dev double-mount added layers to a removed Leaflet map. Production does not double-mount, so nothing is lost.
19. **AI is optional.** With `ANTHROPIC_API_KEY` set, new messages are classified by `claude-haiku-5-5` (override with `AI_MODEL_FAST`); without it, keyword rules in English, Hinglish and Telugu-English. Briefs and customer updates are templates either way.
