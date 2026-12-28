import { describe, it, expect } from 'vitest';
import { classify } from '../src/lib/ingest';
const cases: [string, string | null][] = [
  ['Riders nahi aa rahe Kondapur pe, 15 orders waiting', 'rider_shortage'],
  ['Partner B: 4 riders short at Nizampet for 7 to 9 pm slot', 'rider_shortage'],
  ['Paneer kharab tha, bilkul khatta. O012345', 'quality_dairy'],
  ['Narsingi: paneer lot from Deccan Dairy looks swollen, holding it', 'supplier_lot'],
  ['Milk was warm when it arrived, O000123', 'cold_chain'],
  ['Spinach was yellow and wilted, O000123', 'quality_produce'],
  ['Item missing in O000123, coriander nahi aaya', 'missing_item'],
  ['Got brown eggs instead of farm eggs, O000123', 'wrong_item'],
  ['My 6am delivery came at 8:40, missed school tiffin', 'mornings_missed'],
  ['Himayatnagar: cold room compressor tripping again', 'facility'],
  ['Delivery bahut late hai, O000123 kab aayega?', 'late_delivery'],
  ['Kondapur: A2 milk 1L out since 8 am', 'stockout'],
  ['Loved the persimmons, thank you!', null],
];
describe('keyword rules', () => { for (const [t, want] of cases) it(t, () => expect(classify(t).type).toBe(want)); });
