'use client';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';

// Every write goes through an API route; the page re-reads after.
export function PostButton({ url, body, children, primary, confirm: ask, done }: { url: string; body?: unknown; children: ReactNode; primary?: boolean; confirm?: string; done?: string }) {
  const r = useRouter(); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
  return <span className="row">
    <button className={`btn ${primary ? 'pri' : ''}`} disabled={busy} onClick={async () => {
      if (ask && !window.confirm(ask)) return;
      setBusy(true); setMsg('');
      try { const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
        const j = await res.json().catch(() => ({})); setMsg(res.ok ? (j.message || done || 'Done') : (j.error || 'Failed')); r.refresh(); }
      finally { setBusy(false); }
    }}>{busy ? 'Working…' : children}</button>
    {msg ? <span className="muted" role="status" style={{ fontSize: 13 }}>{msg}</span> : null}
  </span>;
}

export function ResolveIssue({ id }: { id: string }) {
  const r = useRouter(); const [note, setNote] = useState(''); const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false);
  if (!open) return <button className="btn" onClick={() => setOpen(true)}>Resolve</button>;
  return <span className="row">
    <input type="text" placeholder="What was done" value={note} onChange={e => setNote(e.target.value)} aria-label="Resolution note" />
    <button className="btn pri" disabled={busy || !note.trim()} onClick={async () => { setBusy(true);
      await fetch(`/api/issues/${id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'resolve', note }) });
      setBusy(false); setOpen(false); r.refresh(); }}>Resolve and update</button>
  </span>;
}

export function NewMessage({ clubhouses }: { clubhouses: { id: string; name: string }[] }) {
  const r = useRouter(); const [text, setText] = useState(''); const [ch, setCh] = useState(clubhouses[0]?.id); const [from, setFrom] = useState('shift_lead'); const [out, setOut] = useState('');
  return <div>
    <div className="fields">
      <label>ClubHouse<select value={ch} onChange={e => setCh(e.target.value)}>{clubhouses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>From<select value={from} onChange={e => setFrom(e.target.value)}><option value="shift_lead">Shift lead</option><option value="customer">Customer</option><option value="3pl_hub">3PL hub</option></select></label>
    </div>
    <label className="muted" style={{ display: 'block', marginTop: 10, fontSize: 13 }}>Message (English, Hinglish or Telugu-English)
      <textarea value={text} onChange={e => setText(e.target.value)} placeholder="e.g. Riders nahi aa rahe, 15 orders waiting" /></label>
    <div className="row" style={{ marginTop: 8 }}>
      <button className="btn pri" disabled={!text.trim()} onClick={async () => {
        const res = await fetch('/api/messages', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, ch, from }) });
        const j = await res.json(); setOut(j.message || j.error); setText(''); r.refresh(); }}>Read it</button>
      {out ? <span className="muted" role="status">{out}</span> : null}
    </div>
  </div>;
}
