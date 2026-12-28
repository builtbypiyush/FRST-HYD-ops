'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
export function LaunchMove({ id }: { id: string }) {
  const r = useRouter(); const [msg, setMsg] = useState(''); const [ov, setOv] = useState(''); const [need, setNeed] = useState(false);
  return <span className="row">
    {need ? <input type="text" placeholder="Override reason" value={ov} onChange={e => setOv(e.target.value)} aria-label="Override reason" /> : null}
    <button className="btn" onClick={async () => {
      const res = await fetch(`/api/launches/${id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ override: ov || undefined }) });
      const j = await res.json(); setMsg(j.message || j.error); if (!res.ok) setNeed(true); else { setNeed(false); setOv(''); r.refresh(); } }}>Move to next stage</button>
    {msg ? <span className="muted" role="status" style={{ fontSize: 13 }}>{msg}</span> : null}
  </span>;
}
