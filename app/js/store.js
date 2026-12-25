// Everything stays on this device, in this app's own storage (rc2-app). Nothing the live app saved is read, changed or deleted.
//   now   the call on the screen with where it was left, what the app learned, and the last models used
//   done  finished calls that can still be put back
(RC => {
  const NAME = 'rc2-app', DAY = 864e5, WEEK = 7 * DAY, me = Math.random().toString(36).slice(2);
  // which device this is, by its screen and not by how it's held
  const phone = () => Math.min(screen.width, screen.height) < 600;
  const device = () => phone() ? 'phone' : /iPad/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 ? 'iPad' : 'device';

  let opening = null, onFull = () => {}, onOther = () => {}, failed = false;
  const db = () => opening = opening || new Promise((ok, no) => {
    const q = indexedDB.open(NAME, 1);
    q.onupgradeneeded = () => { q.result.createObjectStore('now'); q.result.createObjectStore('done', { keyPath: 'id' }); };
    q.onsuccess = () => { const d = q.result; d.onversionchange = () => { d.close(); opening = null; }; d.onclose = () => { opening = null; }; ok(d); };
    q.onerror = () => { opening = null; no(q.error); };
  });
  // one step at a time in the storage; strict means it's on the disk before it counts as saved, so a dead battery loses nothing
  const run = async (box, mode, work) => {
    const d = await db();
    return new Promise((ok, no) => {
      const t = d.transaction(box, mode, { durability: 'strict' }), r = work(t.objectStore(box));
      t.oncomplete = () => ok(r && r.result); t.onabort = t.onerror = () => no(t.error || new Error('not saved'));
    });
  };
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel(NAME) : null;
  if (channel) channel.onmessage = e => { if (e.data.from !== me) onOther(e.data.key); };

  // Every change is written right away. While one is being written the newest waits, and the ones in between are skipped.
  let waiting = {}, busy = null;
  const drain = async () => {
    while (Object.keys(waiting).length) {
      const todo = waiting; waiting = {};
      try {
        await run('now', 'readwrite', s => { for (const k in todo) s.put(JSON.parse(todo[k]), k); });
        if (channel) for (const k in todo) channel.postMessage({ from: me, key: k });
        if (failed) { failed = false; onFull(false); }
      } catch (e) { waiting = { ...todo, ...waiting }; failed = true; onFull(true, e); return false; }
    }
    return true;
  };
  const save = (key, value) => { waiting[key] = JSON.stringify(value); return busy = busy || drain().finally(() => { busy = null; }); };
  const again = () => busy = busy || drain().finally(() => { busy = null; });
  const load = key => run('now', 'readonly', s => s.get(key));

  // Finished calls. On the phone one that was never sent stays until it's sent or deleted; everywhere else they go after 7 days.
  const stale = (x, now) => now - x.at > WEEK && (x.sent || !phone());
  const all = async () => {
    const list = await run('done', 'readonly', s => s.getAll()), now = Date.now(), old = list.filter(x => stale(x, now));
    if (old.length) await run('done', 'readwrite', s => { old.forEach(x => s.delete(x.id)); });
    return list.filter(x => !old.includes(x)).sort((a, b) => b.at - a.at);
  };
  RC.store = {
    save, load, again, device, phone, WEEK, DAY,
    waiting: () => busy || Promise.resolve(true), failed: () => failed,
    done: { all, put: x => run('done', 'readwrite', s => s.put(JSON.parse(JSON.stringify(x)))), take: id => run('done', 'readwrite', s => s.delete(id)) },
    // asks the browser not to clear this app when the device runs low
    keep: () => navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => false),
    on: (full, other) => { onFull = full; onOther = other; }
  };
})(window.RC = window.RC || {});
