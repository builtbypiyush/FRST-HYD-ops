import defaults from './config.defaults.json';

export type Config = typeof defaults;
export const DEFAULT_CONFIG: Config = defaults;

// Settings > Thresholds stores only what the operator changed; everything else falls back to defaults.
export function configFrom(settings: Record<string, unknown> | undefined): Config {
  const over = (settings && (settings.config as Record<string, unknown>)) || {};
  return deepMerge(structuredClone(defaults), over) as Config;
}
function deepMerge(a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> {
  for (const k of Object.keys(b)) {
    const v = b[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object') a[k] = deepMerge(a[k] as Record<string, unknown>, v as Record<string, unknown>);
    else a[k] = v;
  }
  return a;
}
