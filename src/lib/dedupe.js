// Placeholder: prevent resending the same listing.
export function keyFor(listing) {
  return `${listing.company}|${listing.role}|${listing.url}`;
}
const seen = new Set();
export function isSeen(key) { return seen.has(key); }
export function markSeen(key) { seen.add(key); }
export function clearSeen() { seen.clear(); }
