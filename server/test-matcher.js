const { matchRequirement } = require('./services/matcher');
const day = 864e5, now = Date.now();
const mk = (name, o) => ({ name, processes: ['cnc'], materials: ['aluminium'], capacityPerDay: 50,
  availableFrom: new Date(now - day), availableTo: new Date(now + 30 * day),
  location: { lat: 12.9716, lng: 77.5946 }, ...o });
const req = { process: 'cnc', material: 'aluminium', quantity: 200,
  deadline: new Date(now + 10 * day), location: { lat: 12.9716, lng: 77.5946 } };
const profiles = [
  mk('Near, good capacity'),
  mk('Far away (Chennai)', { location: { lat: 13.0827, lng: 80.2707 } }),
  mk('Wrong material', { materials: ['steel'] }),
  mk('Too little capacity', { capacityPerDay: 5 }),
  mk('Busy until after deadline', { availableFrom: new Date(now + 20 * day) }),
];
const out = matchRequirement(req, profiles);
console.log(out.map(m => `${m.profile.name}: ${m.result.score} (${m.result.distanceKm} km)`));

// spelling / case differences must still match
const odd = matchRequirement({ ...req, process: 'Wood Cutting', material: 'ALUMINIUM' },
  [mk('Hyphenated', { processes: ['wood-cutting'] })]);
console.log('normalised match:', odd.length === 1 ? 'OK' : 'FAIL');
