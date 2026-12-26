// Everything stays on this device, in this app's own storage. Nothing the live app saved is read, changed or deleted.
//   rc2-app     now      the call on the screen with where it was left, what the app learned, the last models used, and this device's name
//               done     finished calls that can still be put back
//   rc2-photos  photos   each photo twice, its bigger copy under its name and the small one under name.s
//               lessons  what was fixed on a plate, for training the reader
//               spare    room that's kept for the call
// The photos are kept apart from the call, so nothing that goes wrong with a photo can reach the call. It also means a call saved by
// Version 1 opens as it is.
(RC => {
  const DAY = 864e5, WEEK = 7 * DAY, me = Math.random().toString(36).slice(2);
  // which device this is, by its screen and not by how it's held
  const phone = () => Math.min(screen.width, screen.height) < 600;
  const device = () => phone() ? 'phone' : /iPad/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 ? 'iPad' : 'device';

  // one step at a time in the storage; strict means it's on the disk before it counts as saved, so a dead battery loses nothing
  const base = (name, make) => {
    let opening = null;
    const db = () => {
      if (opening) return opening;
      opening = new Promise((ok, no) => {
        const q = indexedDB.open(name, 1);
        q.onupgradeneeded = () => make(q.result);
        q.onsuccess = () => { const d = q.result; d.onversionchange = () => { d.close(); opening = null; }; d.onclose = () => { opening = null; }; ok(d); };
        q.onerror = () => no(q.error);
      });
      opening.catch(() => { opening = null; });
      return opening;
    };
    return async (box, mode, work) => {
      const d = await db();
      return new Promise((ok, no) => {
        const t = d.transaction(box, mode, { durability: 'strict' }), r = work(t.objectStore(box));
        t.oncomplete = () => ok(r && r.result); t.onabort = t.onerror = () => no(t.error || new Error('not saved'));
      });
    };
  };
  const run = base('rc2-app', d => { d.createObjectStore('now'); d.createObjectStore('done', { keyPath: 'id' }); });
  const pics = base('rc2-photos', d => { d.createObjectStore('photos'); d.createObjectStore('lessons', { keyPath: 'id' }); d.createObjectStore('spare'); });

  // Room for the call. A page can't find out how much is really left: Chrome always answers 10 GB more than what's used. So before a photo
  // or a lesson goes in, SPARE bytes are taken up, and without room for those the photo doesn't go in either. When the call can't be saved
  // because the device is full, they're let go and it's saved in the room that gives. Chrome can go on counting what it just refused or
  // took out, and then it refuses everything. Emptying 'spare' again makes it count anew, also when there's nothing in it. So that's done
  // before every new try, and there are a few of those before it's said that there's no room.
  const SPARE = 8 * 1048576, kept = () => pics('spare', 'readonly', s => s.count());
  const hold = async () => {
    if (await kept()) return;
    const b = new Uint8Array(SPARE); for (let i = 0; i < SPARE; i += 65536) crypto.getRandomValues(b.subarray(i, i + 65536));
    await pics('spare', 'readwrite', s => s.put(b.buffer, 1));
  };
  const letGo = () => pics('spare', 'readwrite', s => s.clear()).catch(() => {});
  const sure = async work => {
    for (const ms of [0, 150, 500, 1500]) { try { return await work(); } catch (e) { if (e.name !== 'QuotaExceededError') throw e; } await letGo(); await new Promise(ok => setTimeout(ok, ms)); }
    return work();
  };

  let onFull = () => {}, failed = false;
  // Every change is written right away. While one is being written the newest waits, and the ones in between are skipped.
  let waiting = {}, busy = null;
  const drain = async () => {
    while (Object.keys(waiting).length) {
      const todo = waiting; waiting = {};
      try {
        await sure(() => run('now', 'readwrite', s => { for (const k in todo) s.put(JSON.parse(todo[k]), k); }));
        if (failed) { failed = false; onFull(false); }
      } catch (e) { waiting = { ...todo, ...waiting }; if (!failed) { failed = true; onFull(true, e); } return false; }
    }
    return true;
  };
  const save = (key, value) => { waiting[key] = JSON.stringify(value); return busy = busy || drain().finally(() => { busy = null; }); };
  const load = key => run('now', 'readonly', s => s.get(key));

  // Finished calls. On the phone one that was never sent stays until it's sent or deleted; everywhere else they go after 7 days.
  const stale = (x, now) => now - x.at > WEEK && (x.sent || !phone());
  const all = async () => {
    const list = await run('done', 'readonly', s => s.getAll()), now = Date.now(), old = list.filter(x => stale(x, now));
    if (old.length) await run('done', 'readwrite', s => { old.forEach(x => s.delete(x.id)); });
    return list.filter(x => !old.includes(x)).map(x => ({ ...x, call: RC.older.saved(x.call) })).sort((a, b) => b.at - a.at);
  };
  RC.store = {
    me, save, load, device, phone, hold, WEEK, DAY,
    waiting: () => busy || Promise.resolve(!failed), failed: () => failed,
    photos: { put: list => pics('photos', 'readwrite', s => { for (const [k, v] of list) s.put(v, k); }), get: k => pics('photos', 'readonly', s => s.get(k)), names: () => pics('photos', 'readonly', s => s.getAllKeys()), drop: list => pics('photos', 'readwrite', s => { list.forEach(k => s.delete(k)); }) },
    lessons: { put: list => pics('lessons', 'readwrite', s => { list.forEach(x => s.put(x)); }), all: () => pics('lessons', 'readonly', s => s.getAll()), count: () => pics('lessons', 'readonly', s => s.count()), clear: () => pics('lessons', 'readwrite', s => s.clear()) },
    done: { all, put: x => sure(() => run('done', 'readwrite', s => s.put(JSON.parse(JSON.stringify(x))))), take: id => run('done', 'readwrite', s => s.delete(id)) },
    // asks the browser not to clear this app when the device runs low
    keep: () => navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => false),
    on: full => { onFull = full; }
  };
})(window.RC = window.RC || {});
