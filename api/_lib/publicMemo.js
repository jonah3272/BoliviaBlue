// Public values only. Coalesce concurrent misses, evict failures and bound retained keys.
function publicMemo(limit) {
  const entries = new Map();
  return function read(key, ttl, load, usable = Boolean) {
    const previous = entries.get(key);
    if (previous && previous.until > Date.now()) return previous.promise;
    entries.delete(key);
    if (entries.size >= limit) entries.delete(entries.keys().next().value);
    const entry = { until: Date.now() + ttl };
    const forget = () => { if (entries.get(key) === entry) entries.delete(key); };
    entry.promise = Promise.resolve().then(load).then(value => {
      if (!usable(value)) forget();
      return value;
    }).catch(error => { forget(); throw error; });
    entries.set(key, entry);
    return entry.promise;
  };
}
module.exports = { publicMemo };
