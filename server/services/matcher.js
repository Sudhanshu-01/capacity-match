const { distanceKm } = require('../utils/geo');
const { slug } = require('../utils/normalize');

const DAY = 24 * 60 * 60 * 1000;
const MAX_RADIUS_KM = 100; // beyond this, the location score is 0
const startOfDay = (d) => { const t = new Date(d); t.setUTCHours(0, 0, 0, 0); return t.getTime(); };
const endOfDay = (d) => { const t = new Date(d); t.setUTCHours(23, 59, 59, 999); return t.getTime(); };

/**
 * Rule-based matching.
 *  Hard rules (must pass, otherwise manufacturer is excluded):
 *    1. supports the required process
 *    2. supports the required material
 *    3. availability window overlaps [today, deadline]
 *    4. capacityPerDay * usable days >= quantity
 *  Scoring (0-100) for those who pass:
 *    capacity headroom 40 + location 40 + time buffer 20
 */
function evaluate(requirement, profile, now = new Date()) {
  const reasons = [];
  const process = slug(requirement.process);
  const material = slug(requirement.material);

  if (!profile.processes.map(slug).includes(process)) reasons.push('Process not supported');
  if (!profile.materials.map(slug).includes(material)) reasons.push('Material not supported');

  // dates are whole days: from the start of availableFrom to the end of availableTo / deadline
  const start = Math.max(now.getTime(), startOfDay(profile.availableFrom));
  const end = Math.min(endOfDay(requirement.deadline), endOfDay(profile.availableTo));
  if (end < start) reasons.push('Not available before the deadline');

  const daysAvailable = end >= start ? Math.floor((end - start) / DAY) + 1 : 0;
  const totalCapacity = profile.capacityPerDay * daysAvailable;
  if (daysAvailable > 0 && totalCapacity < requirement.quantity)
    reasons.push('Insufficient capacity before the deadline');

  if (reasons.length) return { eligible: false, reasons };

  const km = distanceKm(
    requirement.location.lat, requirement.location.lng,
    profile.location.lat, profile.location.lng
  );
  const daysNeeded = Math.ceil(requirement.quantity / profile.capacityPerDay);

  const capacityScore = (Math.min(totalCapacity / requirement.quantity, 3) / 3) * 40;
  const locationScore = Math.max(0, 1 - km / MAX_RADIUS_KM) * 40;
  const timeScore = Math.max(0, (daysAvailable - daysNeeded) / daysAvailable) * 20;

  return {
    eligible: true,
    score: Math.round(capacityScore + locationScore + timeScore),
    distanceKm: Math.round(km * 10) / 10,
    daysNeeded,
    daysAvailable,
    breakdown: {
      capacity: Math.round(capacityScore),
      location: Math.round(locationScore),
      time: Math.round(timeScore),
    },
  };
}

function matchRequirement(requirement, profiles, now = new Date()) {
  return profiles
    .map((p) => ({ profile: p, result: evaluate(requirement, p, now) }))
    .filter((m) => m.result.eligible)
    .sort((a, b) => b.result.score - a.result.score);
}

module.exports = { evaluate, matchRequirement };
