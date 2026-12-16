import { useState } from 'react';
import { CITIES, label, slug } from '../constants.js';

export const inputCls =
  'w-full rounded-md border border-line bg-white px-3 py-2 text-[15px] text-ink placeholder:text-steel/60 focus:border-cobalt focus:outline-none focus:ring-2 focus:ring-cobalt/25';

export function Field({ label: text, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{text}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-steel">{hint}</span>}
    </label>
  );
}

export function Group({ label: text, hint, children }) {
  return (
    <div role="group" aria-label={text}>
      <span className="mb-1 block text-sm font-medium">{text}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-steel">{hint}</span>}
    </div>
  );
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-cobalt text-white hover:bg-cobalt-dark',
    secondary: 'border border-line bg-white text-ink hover:border-steel',
    accept: 'bg-ok text-white hover:bg-ok/90',
    reject: 'border border-bad/40 bg-white text-bad hover:bg-bad/5',
  };
  return (
    <button
      {...props}
      className={`rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
    />
  );
}

const badgeStyles = {
  pending: 'bg-warn/10 text-warn',
  accepted: 'bg-ok/10 text-ok',
  rejected: 'bg-bad/10 text-bad',
  open: 'bg-cobalt/10 text-cobalt',
  matched: 'bg-ok/10 text-ok',
  closed: 'bg-steel/10 text-steel',
  cancelled: 'bg-steel/10 text-steel',
};
export function Badge({ status }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeStyles[status]}`}>{label(status)}</span>;
}

export function Notice({ kind = 'info', children }) {
  if (!children) return null;
  const k = kind === 'error' ? 'border-bad/30 bg-bad/5 text-bad' : kind === 'success' ? 'border-ok/30 bg-ok/5 text-ok' : 'border-cobalt/30 bg-cobalt/5 text-ink';
  return <p role={kind === 'error' ? 'alert' : 'status'} className={`rounded-md border px-3 py-2 text-sm ${k}`}>{children}</p>;
}

export function Empty({ title, children }) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-white/60 px-6 py-10 text-center">
      <p className="font-display text-lg font-semibold">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-steel">{children}</p>
    </div>
  );
}

/* Pick from suggested options or add your own */
export function TagPicker({ options, value, onChange, placeholder }) {
  const [custom, setCustom] = useState('');
  const toggle = (o) => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o]);
  const addCustom = () => {
    const v = slug(custom);
    if (v && !value.includes(v)) onChange([...value, v]);
    setCustom('');
  };
  const all = [...options, ...value.filter((v) => !options.includes(v))];
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {all.map((o) => {
          const on = value.includes(o);
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => toggle(o)}
              className={`rounded-full border px-3 py-1 text-sm transition-colors ${on ? 'border-cobalt bg-cobalt text-white' : 'border-line bg-white hover:border-steel'}`}>
              {label(o)}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2">
        <input className={inputCls} value={custom} placeholder={placeholder} aria-label={placeholder}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }} />
        <Button type="button" variant="secondary" onClick={addCustom}>Add</Button>
      </div>
    </div>
  );
}

/* City preset, browser location, or manual coordinates */
export function LocationField({ value, onChange }) {
  const [geoMsg, setGeoMsg] = useState('');
  const set = (patch) => onChange({ ...value, ...patch });
  const pickCity = (e) => {
    const c = CITIES.find((x) => x.city === e.target.value);
    if (c) set({ city: c.city, lat: c.lat, lng: c.lng });
  };
  const useMine = () => {
    if (!navigator.geolocation) return setGeoMsg('Your browser does not support location.');
    setGeoMsg('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      (p) => { set({ lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) }); setGeoMsg('Location set.'); },
      () => setGeoMsg('Could not get your location. Pick a city or enter coordinates.')
    );
  };
  const num = (k) => (e) => set({ [k]: e.target.value === '' ? '' : Number(e.target.value) });
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="City">
        <select className={inputCls} value={CITIES.some((c) => c.city === value.city) ? value.city : ''} onChange={pickCity}>
          <option value="">Choose a city…</option>
          {CITIES.map((c) => <option key={c.city}>{c.city}</option>)}
        </select>
      </Field>
      <Field label="Address (optional)">
        <input className={inputCls} value={value.address || ''} onChange={(e) => set({ address: e.target.value })} />
      </Field>
      <Field label="Latitude"><input type="number" step="any" className={inputCls} value={value.lat} onChange={num('lat')} /></Field>
      <Field label="Longitude"><input type="number" step="any" className={inputCls} value={value.lng} onChange={num('lng')} /></Field>
      <div className="sm:col-span-2 flex items-center gap-3">
        <Button type="button" variant="secondary" onClick={useMine}>Use my current location</Button>
        <span className="text-xs text-steel" role="status">{geoMsg}</span>
      </div>
    </div>
  );
}

/* The match breakdown: how much of the score came from capacity, location and timing */
export function ScoreBar({ breakdown }) {
  const rows = [['Capacity', 'capacity', 40], ['Location', 'location', 40], ['Timing', 'time', 20]];
  return (
    <div className="grid gap-1.5">
      {rows.map(([name, key, max]) => (
        <div key={key} className="grid grid-cols-[4.5rem_1fr_3rem] items-center gap-2 text-xs">
          <span className="text-steel">{name}</span>
          <div className="h-2 rounded-full bg-line" role="img" aria-label={`${name} ${breakdown[key]} out of ${max}`}>
            <div className="h-2 rounded-full bg-cobalt" style={{ width: `${(breakdown[key] / max) * 100}%` }} />
          </div>
          <span className="text-right tabular-nums">{breakdown[key]}/{max}</span>
        </div>
      ))}
    </div>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div role="tablist" className="mb-6 flex gap-1 border-b border-line">
      {tabs.map(([id, text, count]) => (
        <button key={id} role="tab" aria-selected={active === id} onClick={() => onChange(id)}
          className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${active === id ? 'border-cobalt text-cobalt' : 'border-transparent text-steel hover:text-ink'}`}>
          {text}{count ? <span className="ml-2 rounded-full bg-cobalt px-1.5 py-0.5 text-xs text-white">{count}</span> : null}
        </button>
      ))}
    </div>
  );
}

/* Dropdown of known options, plus 'Other' for typing a new one */
export function OptionSelect({ options, value, onChange }) {
  const [other, setOther] = useState(value !== '' && !options.includes(value));
  return (
    <div className="space-y-2">
      <select className={inputCls} value={other ? '__other__' : value}
        onChange={(e) => {
          if (e.target.value === '__other__') { setOther(true); onChange(''); }
          else { setOther(false); onChange(e.target.value); }
        }}>
        {options.map((o) => <option key={o} value={o}>{label(o)}</option>)}
        <option value="__other__">Other (type your own)…</option>
      </select>
      {other && (
        <input required className={inputCls} aria-label="Custom value" placeholder="e.g. wood-cutting" value={value}
          onChange={(e) => onChange(e.target.value.toLowerCase().replace(/\s+/g, '-'))} />
      )}
    </div>
  );
}
