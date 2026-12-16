import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { MATERIALS, PROCESSES, fmtDate, label, mergeOptions, slug } from '../constants.js';
import { Badge, Button, Empty, Field, Group, LocationField, Notice, OptionSelect, ScoreBar, Tabs, inputCls } from '../components/ui.jsx';

export default function BusinessDashboard() {
  const [tab, setTab] = useState('requirements');
  const [requirements, setRequirements] = useState([]);
  const [requests, setRequests] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [ready, setReady] = useState(false);
  const [opts, setOpts] = useState({ processes: [], materials: [] });
  const [loadError, setLoadError] = useState('');

  const load = () => Promise.all([api('/requirements'), api('/requests')]).then(([a, b]) => { setRequirements(a.requirements); setRequests(b.requests); });
  useEffect(() => {
    Promise.all([load(), api('/options').then(setOpts)]).then(() => setReady(true)).catch((e) => setLoadError(e.message));
  }, []);

  if (loadError) return <Notice kind="error">{loadError}</Notice>;
  if (!ready) return <p className="text-steel">Loading…</p>;

  return (
    <>
      <Tabs active={tab} onChange={setTab} tabs={[['requirements', 'My requirements'], ['new', 'Post a requirement'], ['sent', 'Sent requests']]} />
      {tab === 'requirements' && <Requirements list={requirements} requests={requests} openId={openId} setOpenId={setOpenId} reload={load} goNew={() => setTab('new')} />}
      {tab === 'new' && <NewRequirement processes={mergeOptions(PROCESSES, opts.processes)} materials={mergeOptions(MATERIALS, opts.materials)} onCreated={async (r) => { await load(); setOpenId(r._id); setTab('requirements'); }} />}
      {tab === 'sent' && <Sent requests={requests} />}
    </>
  );
}

function Requirements({ list, requests, openId, setOpenId, reload, goNew }) {
  const [error, setError] = useState('');
  const close = async (id) => {
    try { await api(`/requirements/${id}/close`, { method: 'PATCH' }); await reload(); } catch (e) { setError(e.message); }
  };
  if (!list.length)
    return <Empty title="No requirements yet">Post what you need made and we will list the manufacturers that can deliver it.<span className="mt-3 block"><Button onClick={goNew}>Post a requirement</Button></span></Empty>;
  return (
    <div className="space-y-3">
      <Notice kind="error">{error}</Notice>
      {list.map((r) => (
        <article key={r._id} className="rounded-lg border border-line bg-white">
          <div className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold">{r.title}</h3>
                <p className="text-sm text-steel">{label(r.process)} · {label(r.material)} · {r.quantity} units · due {fmtDate(r.deadline)} · {r.location?.city || 'custom location'}</p>
              </div>
              <Badge status={r.status} />
            </div>
            {r.status !== 'closed' && (
              <div className="mt-4 flex gap-2">
                <Button onClick={() => setOpenId(openId === r._id ? null : r._id)}>{openId === r._id ? 'Hide manufacturers' : 'Find manufacturers'}</Button>
                <Button variant="secondary" onClick={() => close(r._id)}>Close requirement</Button>
              </div>
            )}
          </div>
          {r.status !== 'closed' && openId === r._id && <Matches requirement={r} requests={requests} reload={reload} />}
        </article>
      ))}
    </div>
  );
}

function Matches({ requirement, requests, reload }) {
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState('');
  const [composing, setComposing] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setMatches(null);
    api(`/requirements/${requirement._id}/matches`).then((d) => setMatches(d.matches)).catch((e) => setError(e.message));
  }, [requirement._id]);

  const sentTo = (mid) => requests.find((q) => q.requirement?._id === requirement._id && q.manufacturer?._id === mid);

  const send = async (mid) => {
    setError('');
    try {
      await api('/requests', { method: 'POST', body: { requirementId: requirement._id, manufacturerId: mid, message } });
      setComposing(null); setMessage(''); await reload();
    } catch (e) { setError(e.message); }
  };

  return (
    <div className="border-t border-line bg-paper/60 p-5">
      <Notice kind="error">{error}</Notice>
      {matches === null && !error && <p className="text-sm text-steel">Matching…</p>}
      {matches && !matches.length && (
        <Empty title="No manufacturer fits this job yet">A manufacturer needs the same process and material, enough capacity before your deadline, and an open availability window. Try a later deadline or a smaller quantity.</Empty>
      )}
      {matches && matches.length > 0 && <p className="mb-3 text-sm text-steel">{matches.length} manufacturer{matches.length > 1 ? 's' : ''} can deliver this, best match first.</p>}
      <div className="space-y-3">
        {matches?.map((m) => {
          const sent = sentTo(m.manufacturerId);
          return (
            <div key={m.manufacturerId} className="grid gap-4 rounded-lg border border-line bg-white p-4 md:grid-cols-[1fr_16rem]">
              <div>
                <div className="flex items-baseline gap-3">
                  <h4 className="font-display text-lg font-bold">{m.company}</h4>
                  <span className="text-sm text-steel">{m.city || ''} · {m.distanceKm} km away</span>
                </div>
                {m.description && <p className="mt-1 text-sm">{m.description}</p>}
                <p className="mt-2 text-sm text-steel">{m.capacityPerDay} units/day · needs about {m.daysNeeded} day{m.daysNeeded > 1 ? 's' : ''} of the {m.daysAvailable} available before your deadline</p>
                <div className="mt-3">
                  {sent ? <Badge status={sent.status} /> : composing === m.manufacturerId ? (
                    <div className="space-y-2">
                      <textarea rows={2} className={inputCls} placeholder="Add a note (optional)" aria-label="Note to manufacturer" value={message} onChange={(e) => setMessage(e.target.value)} />
                      <div className="flex gap-2"><Button onClick={() => send(m.manufacturerId)}>Send request</Button><Button variant="secondary" onClick={() => setComposing(null)}>Cancel</Button></div>
                    </div>
                  ) : <Button variant="secondary" onClick={() => { setComposing(m.manufacturerId); setMessage(''); }}>Request production</Button>}
                </div>
              </div>
              <div>
                <p className="mb-2 flex items-baseline justify-between"><span className="text-sm font-medium">Match score</span><span className="font-display text-3xl font-extrabold text-cobalt">{m.score}<span className="text-sm font-semibold text-steel">/100</span></span></p>
                <ScoreBar breakdown={m.breakdown} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function NewRequirement({ onCreated, processes, materials }) {
  const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
  const [f, setF] = useState({ title: '', description: '', process: PROCESSES[0], material: MATERIALS[0], quantity: '', deadline: '', location: { city: '', address: '', lat: '', lng: '' } });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const text = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (f.location.lat === '' || f.location.lng === '') return setError('Set the delivery location with a city, your current location, or coordinates.');
    setBusy(true);
    try {
      const d = await api('/requirements', { method: 'POST', body: { ...f, process: slug(f.process), material: slug(f.material), quantity: Number(f.quantity) } });
      onCreated(d.requirement);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-5 rounded-lg border border-line bg-white p-6">
      <div>
        <h2 className="font-display text-2xl font-bold">What do you need made?</h2>
        <p className="text-sm text-steel">We will show manufacturers that can handle it before your deadline.</p>
      </div>
      <Field label="Job title"><input required className={inputCls} placeholder="e.g. 200 aluminium motor brackets" value={f.title} onChange={text('title')} /></Field>
      <Field label="Details (optional)"><textarea rows={2} className={inputCls} value={f.description} onChange={text('description')} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Group label="Process"><OptionSelect options={processes} value={f.process} onChange={(v) => setF((prev) => ({ ...prev, process: v }))} /></Group>
        <Group label="Material"><OptionSelect options={materials} value={f.material} onChange={(v) => setF((prev) => ({ ...prev, material: v }))} /></Group>
        <Field label="Quantity (units)"><input required type="number" min="1" className={inputCls} value={f.quantity} onChange={text('quantity')} /></Field>
        <Field label="Deadline"><input required type="date" min={tomorrow} className={inputCls} value={f.deadline} onChange={text('deadline')} /></Field>
      </div>
      <Group label="Delivery location"><LocationField value={f.location} onChange={(location) => setF({ ...f, location })} /></Group>
      <Notice kind="error">{error}</Notice>
      <Button type="submit" disabled={busy}>{busy ? 'Posting…' : 'Post and find manufacturers'}</Button>
    </form>
  );
}

function Sent({ requests }) {
  if (!requests.length) return <Empty title="No requests sent">Find manufacturers for a requirement and request production. Their replies appear here.</Empty>;
  return (
    <div className="space-y-3">
      {requests.map((r) => (
        <article key={r._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-5">
          <div>
            <h3 className="font-display text-lg font-bold">{r.requirement?.title}</h3>
            <p className="text-sm text-steel">Sent to {r.manufacturer?.company} · sent {fmtDate(r.createdAt)} · match {r.matchScore}/100</p>
            {r.status === 'cancelled' && <p className="mt-1 text-sm text-steel">Cancelled automatically because the requirement was closed or already taken by another manufacturer.</p>}
            {r.status === 'accepted' && <p className="mt-1 text-sm text-ok">Accepted. Contact {r.manufacturer?.name} at {r.manufacturer?.email}{r.manufacturer?.phone ? ` or ${r.manufacturer.phone}` : ''}.</p>}
          </div>
          <Badge status={r.status} />
        </article>
      ))}
    </div>
  );
}
