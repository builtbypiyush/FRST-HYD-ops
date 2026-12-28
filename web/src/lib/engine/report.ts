// The same shape the Python reference writes to acceptance.json.
import * as E from './core';
import type { Ctx } from './core';

export function report(x: Ctx) {
  const chs: Record<string, unknown> = {};
  for (const c of x.D.db.clubhouses) {
    chs[c.id] = {
      promise: E.promise(x, c.id), rain: E.rainReport(x, c.id), riders: E.riders(x, c.id), inventory: E.inventory(x, c.id),
      quality: E.quality(x, c.id), pickfloor: E.pickfloor(x, c.id),
      mornings: { history: E.morningsHistory(x, c.id), plan: Object.fromEntries(Object.keys(x.C.mornings.windows).map(w => [w, E.morningsPlan(x, c.id, w)])) },
      health: E.health(x, c.id),
    };
  }
  return { asOf: x.asOf, clubhouses: chs, riders: E.riders(x), suppliers: E.suppliers(x),
    flags: { lots: E.lotFlags(x), partners: E.partnerFlags(x), overOrder: E.overOrderFlags(x), rain: E.rainFlags(x) },
    launches: x.D.db.launches.map(l => E.launch(x, l)), today: E.today(x) };
}
