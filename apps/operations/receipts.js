// Simulated acknowledgements belong to one tab. Rewinding hides later receipts.
const key = 'signal:receipts';
let receipts = new Map();
function restore() {
  try {
    receipts = new Map(JSON.parse(sessionStorage.getItem(key) || '[]'));
  } catch { /* Storage is optional. Keep the in-memory queue. */ }
}
restore();
window.addEventListener('pageshow', event => { if (event.persisted) restore(); });

export function receipt(id, cutoff) {
  const time = receipts.get(id);
  return typeof time === 'string' && /^10:(05|08|09|10)$/.test(time) && time <= cutoff ? time : null;
}
export function acknowledge(id, time) {
  receipts.set(id, time);
  try { sessionStorage.setItem(key, JSON.stringify([...receipts])); } catch { /* In memory only. */ }
}
export function resetReceipts() {
  receipts.clear();
  try { sessionStorage.removeItem(key); } catch { /* In memory only. */ }
}
