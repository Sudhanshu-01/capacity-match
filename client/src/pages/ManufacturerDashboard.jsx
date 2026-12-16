import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { MATERIALS, PROCESSES, fmtDate, label, mergeOptions } from '../constants.js';
import { Badge, Button, Empty, Field, Group, LocationField, Notice, Tabs, TagPicker, inputCls } from '../components/ui.jsx';

const blank = { description: '', machines: [], processes: [], materials: [], capacityPerDay: '', availableFrom: '', availableTo: '', location: { city: '', address: '', lat: '', lng: '' } };

export default function ManufacturerDashboard() {
  const [tab, setTab] = useState('requests');
  const [profile, setProfile] = useState(null);
  const [requests, setRequests] = useState([]);
  const [ready, setReady] = useState(false);
  const [opts, setOpts] = useState({ processes: [], materials: [] });
  const [loadError, setLoadError] = useState('');

  const loadRequests = () => api('/requests').then((d) => setRequests(d.requests));

  useEffect(() => {
    Promise.all([api('/manufacturers/me'), api('/requests'), api('/options')]).then(([p, r, o]) => {
      setProfile(p.profile);
      setRequests(r.requests);
      setOpts(o);
      if (!p.profile) setTab('capacity');
      setReady(true);
    }).catch((e) => setLoadError(e.message));
  }, []);

  if (loadError) return <Notice kind="error">{loadError}</Notice>;
  if (!ready) return <p className="text-steel">Loading…</p>;
  const pending = requests.filter((r) => r.status === 'pending').length;

  return (
    <>
      <Tabs active={tab} onChange={setTab} tabs={[['requests', 'Incoming requests', pending], ['capacity', 'My capacity']]} />
      {tab === 'requests' ? <Requests requests={requests} reload={loadRequests} hasProfile={!!profile} goProfile={() => setTab('capacity')} /> : <ProfileForm profile={profile} processes={mergeOptions(PROCESSES, opts.processes)} materials={mergeOptions(MATERIALS, opts.materials)} onSaved={(p) => { setProfile(p); setTab('requests'); }} />}
    </>
  );
}

function Requests({ requests, reload, hasProfile, goProfile }) {
  const [error, setError] = useState('');
  const respond = async (id, status) => {
    setError('');
    try { await api(`/requests/${id}/respond`, { method: 'PATCH', body: { status } }); await reload(); }
    catch (e) { setError(e.message); }
  };
  if (!requests.length)
    return (
      <Empty title="No requests yet">
        {hasProfile ? 'When a business picks you from its match list, the request shows up here.' : 'Add your capacity first so businesses can find you.'}
        {!hasProfile && <span className="mt-3 block"><Button onClick={goProfile}>Add my capacity</Button></span>}
      </Empty>
    );
  return (
    <div className="space-y-3">
      <Notice kind="error">{error}</Notice>
      {requests.map((r) => (
        <article key={r._id} className="rounded-lg border border-line bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold">{r.requirement?.title}</h3>
              <p className="text-sm text-steel">from {r.business?.company} · {r.business?.name}</p>
            </div>
            <Badge status={r.status} />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div><dt className="text-steel">Process</dt><dd className="font-medium">{label(r.requirement?.process)}</dd></div>
            <div><dt className="text-steel">Material</dt><dd className="font-medium">{label(r.requirement?.material)}</dd></div>
            <div><dt className="text-steel">Quantity</dt><dd className="font-medium">{r.requirement?.quantity} units</dd></div>
            <div><dt className="text-steel">Deadline</dt><dd className="font-medium">{fmtDate(r.requirement?.deadline)}</dd></div>
          </dl>
          {r.message && <p className="mt-3 rounded-md bg-paper px-3 py-2 text-sm">“{r.message}”</p>}
          <p className="mt-3 text-sm text-steel">Match score {r.matchScore}/100 · Contact {r.business?.email}{r.business?.phone ? ` · ${r.business.phone}` : ''}</p>
          {r.status === 'pending' && (
            <div className="mt-4 flex gap-2">
              <Button variant="accept" onClick={() => respond(r._id, 'accepted')}>Accept request</Button>
              <Button variant="reject" onClick={() => respond(r._id, 'rejected')}>Decline</Button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

function ProfileForm({ profile, onSaved, processes, materials }) {
  const [f, setF] = useState(() => profile
    ? { ...blank, ...profile, availableFrom: profile.availableFrom?.slice(0, 10), availableTo: profile.availableTo?.slice(0, 10), location: { ...blank.location, ...profile.location } }
    : blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const text = (k) => (e) => set(k)(e.target.value);

  const setMachine = (i, patch) => set('machines')(f.machines.map((m, j) => (j === i ? { ...m, ...patch } : m)));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!f.processes.length || !f.materials.length) return setError('Choose at least one process and one material.');
    if (f.location.lat === '' || f.location.lng === '') return setError('Set your location with a city, your current location, or coordinates.');
    setBusy(true);
    try {
      const d = await api('/manufacturers/me', { method: 'PUT', body: { ...f, capacityPerDay: Number(f.capacityPerDay), machines: f.machines.filter((m) => m.name) } });
      onSaved(d.profile);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-6 rounded-lg border border-line bg-white p-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Your spare capacity</h2>
        <p className="text-sm text-steel">Businesses are matched to you using exactly these details.</p>
      </div>
      <Field label="About your workshop (optional)"><textarea rows={2} className={inputCls} value={f.description || ''} onChange={text('description')} /></Field>
      <Group label="Processes you offer"><TagPicker options={processes} value={f.processes} onChange={set('processes')} placeholder="Add another process" /></Group>
      <Group label="Materials you work with"><TagPicker options={materials} value={f.materials} onChange={set('materials')} placeholder="Add another material" /></Group>

      <Group label="Machines (optional)">
        <div className="space-y-2">
          {f.machines.map((m, i) => (
            <div key={i} className="flex gap-2">
              <input className={inputCls} placeholder="Machine, e.g. Haas VF-2" aria-label="Machine name" value={m.name || ''} onChange={(e) => setMachine(i, { name: e.target.value })} />
              <select className={inputCls} aria-label="Machine process" value={m.process || ''} onChange={(e) => setMachine(i, { process: e.target.value })}>
                <option value="">Process…</option>
                {processes.map((p) => <option key={p} value={p}>{label(p)}</option>)}
              </select>
              <Button type="button" variant="secondary" onClick={() => set('machines')(f.machines.filter((_, j) => j !== i))}>Remove</Button>
            </div>
          ))}
          <Button type="button" variant="secondary" onClick={() => set('machines')([...f.machines, { name: '', process: '' }])}>Add a machine</Button>
        </div>
      </Group>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Capacity per day (units)"><input required type="number" min="1" className={inputCls} value={f.capacityPerDay} onChange={text('capacityPerDay')} /></Field>
        <Field label="Available from"><input required type="date" className={inputCls} value={f.availableFrom} onChange={text('availableFrom')} /></Field>
        <Field label="Available until"><input required type="date" min={f.availableFrom} className={inputCls} value={f.availableTo} onChange={text('availableTo')} /></Field>
      </div>

      <Group label="Workshop location"><LocationField value={f.location} onChange={set('location')} /></Group>

      <Notice kind="error">{error}</Notice>
      <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save capacity'}</Button>
    </form>
  );
}
