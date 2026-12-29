'use client';
// Hyderabad base map (HYD-geodb, Sandbar style) with ClubHouses, launches and delivered streets on top.
import { useEffect, useRef, useState } from 'react';

type Pt = { id: string; name: string; lat: number; lon: number; band: string | null; label: string; href: string };
type Cell = { lat: number; lon: number; v: number; n: number };
type Api = { map: import('leaflet').Map; isDark: () => boolean };

declare global { interface Window { L: typeof import('leaflet'); BLRMap: { create: (o: Record<string, unknown>) => Api } } }

function loadScript(src: string) {
  return new Promise<void>((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) { const t = setInterval(() => { if (window.BLRMap) { clearInterval(t); res(); } }, 50); return; }
    const s = document.createElement('script'); s.src = src; s.onload = () => res(); s.onerror = rej; document.head.appendChild(s); });
}

export default function MapView({ points, launches = [], cells = [], legend, height, lines = [0.9, 0.85] }: { points: Pt[]; launches?: Pt[]; cells?: Cell[]; legend?: string; height?: number; lines?: [number, number] }) {
  const el = useRef<HTMLDivElement>(null); const [msg, setMsg] = useState('Loading map…');
  useEffect(() => {
    let dead = false, api: Api | null = null;
    (async () => {
      const L = (await import('leaflet')).default; window.L = L;
      await loadScript('/map/map-core.js');
      if (dead || !el.current) return;
      api = window.BLRMap.create({ el: el.current, base: '/map/data/',
        layers: { micro: { on: false }, areas: { on: false }, corp: { on: false }, wards: { on: false }, pins: { on: false }, com: { on: false }, places: { on: true }, lm: { on: false } },
        onProgress: (b: number) => setMsg(`Loading map… ${(b / 1048576).toFixed(1)} MB`), onError: () => setMsg('Map data could not load'),
        onReady: (a: Api) => {
          if (dead) return;   // React may have unmounted this map while the data was loading
          setMsg('');
          const m = a.map, rd = L.canvas({ pane: 'hex' });
          // the side panel and fonts settle after the map is built; redraw when the box changes size
          if (el.current && 'ResizeObserver' in window) { const ro = new ResizeObserver(() => { if (!dead) m.invalidateSize(); }); ro.observe(el.current); m.on('unload', () => ro.disconnect()); }
          const col = (v: number) => (v >= lines[0] ? 'var(--good)' : v > lines[1] ? 'var(--warn)' : 'var(--bad)');
          const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v.slice(4, -1)).trim() || '#888';
          for (const c of cells) L.circleMarker([c.lat, c.lon], { renderer: rd, radius: Math.min(7, 2.5 + Math.sqrt(c.n) / 2.5), stroke: false, fillColor: css(col(c.v)), fillOpacity: 0.55 })
            .bindTooltip(`${Math.round(c.v * 100)}% under 30 min · ${c.n} orders`).addTo(m);
          const all: [number, number][] = [];
          for (const p of points) {
            all.push([p.lat, p.lon]);
            L.marker([p.lat, p.lon], { pane: 'store', icon: L.divIcon({ className: '', html: `<a class="chm ${p.band || ''}" href="${p.href}" aria-label="${p.name}">${p.label}</a>`, iconSize: [36, 24], iconAnchor: [18, 12] }) })
              .bindTooltip(p.name, { direction: 'top', offset: [0, -12] }).addTo(m);
          }
          for (const p of launches) { all.push([p.lat, p.lon]);
            L.marker([p.lat, p.lon], { pane: 'store', icon: L.divIcon({ className: '', html: `<a class="chm launch" href="${p.href}" aria-label="${p.name} launch">${p.label}</a>`, iconSize: [36, 24], iconAnchor: [18, 12] }) })
              .bindTooltip(`${p.name}: launch`, { direction: 'top', offset: [0, -12] }).addTo(m); }
          el.current?.addEventListener('click', ev => {
            const a = (ev.target as HTMLElement).closest('a.chm') as HTMLAnchorElement | null; if (!a) return;
            const id = a.getAttribute('href')?.split('#')[1], row = id ? document.getElementById(id) : null;
            if (!row || row.tagName !== 'DETAILS') return;
            ev.preventDefault(); (row as HTMLDetailsElement).open = true;
            row.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); history.replaceState(null, '', a.getAttribute('href')!);
          });
          (a as unknown as { setAvoid?: (p: [number, number][]) => void }).setAvoid?.(all);
          if (all.length) setTimeout(() => { if (dead) return; m.stop(); m.options.zoomSnap = 0.25; m.invalidateSize(); m.fitBounds(L.latLngBounds(all).pad(all.length > 1 ? 0.04 : 2), { maxZoom: 14, animate: false }); (el.current as HTMLDivElement & { _z?: number })._z = m.getZoom(); }, 350);
        } });
    })().catch(() => setMsg('Map could not load'));
    return () => { dead = true; try { api?.map.remove(); } catch { /* already gone */ } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);   // built once per mount; props come from the server and do not change
  // data-map lets a static copy of the page redraw the same map without React
  return <div data-map={JSON.stringify({ points, launches, cells, lines })}><div ref={el} className="mapbox" style={height ? { height } : undefined}>{msg ? <div className="load">{msg}</div> : null}</div>
    {legend ? <p className="read" style={{ fontSize: 13 }}>{legend}</p> : null}</div>;
}
