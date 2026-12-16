export const PROCESSES = ['cnc-machining', 'cnc-turning', '3d-printing', 'injection-molding', 'laser-cutting', 'sheet-metal-bending', 'welding', 'casting', 'pcb-assembly'];
export const MATERIALS = ['aluminium', 'mild-steel', 'stainless-steel', 'brass', 'copper', 'abs', 'pla', 'nylon', 'polypropylene', 'wood'];
export const CITIES = [
  { city: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { city: 'Mysuru', lat: 12.2958, lng: 76.6394 },
  { city: 'Tumakuru', lat: 13.3379, lng: 77.1173 },
  { city: 'Mangaluru', lat: 12.9141, lng: 74.856 },
  { city: 'Hubballi', lat: 15.3647, lng: 75.124 },
  { city: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { city: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { city: 'Pune', lat: 18.5204, lng: 73.8567 },
  { city: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
  { city: 'Kochi', lat: 9.9312, lng: 76.2673 },
];
export const label = (s = '') => s.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

// "Wood Cutting" -> "wood-cutting" (same rule as the server)
export const slug = (s = '') =>
  String(s).trim().toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
// default list first, then anything manufacturers have added
export const mergeOptions = (defaults, extra = []) => [...defaults, ...extra.filter((x) => !defaults.includes(x))];
