// Single source of truth for issue types, owning team and SLA hours.
export const TAXONOMY = {
  late_delivery:   { label: 'Late delivery', owner: 'Last mile', slaH: 4 },
  missing_item:    { label: 'Missing item', owner: 'Pick floor', slaH: 24 },
  wrong_item:      { label: 'Wrong item', owner: 'Pick floor', slaH: 24 },
  quality_produce: { label: 'Produce quality', owner: 'Quality', slaH: 24 },
  quality_dairy:   { label: 'Dairy quality', owner: 'Quality', slaH: 12 },
  cold_chain:      { label: 'Cold chain', owner: 'Quality', slaH: 12 },
  supplier_lot:    { label: 'Supplier batch', owner: 'Quality', slaH: 12 },
  rider_behaviour: { label: 'Rider conduct', owner: '3PL', slaH: 24 },
  rider_shortage:  { label: 'Riders short', owner: '3PL', slaH: 2 },
  stockout:        { label: 'Out of stock', owner: 'Inventory', slaH: 24 },
  mornings_missed: { label: 'Mornings missed', owner: 'Mornings', slaH: 12 },
  facility:        { label: 'Facility', owner: 'Facility vendor', slaH: 48 },
} as const;
export type IssueType = keyof typeof TAXONOMY;
export const NEVER_SYSTEMIC: IssueType[] = ['rider_behaviour'];
